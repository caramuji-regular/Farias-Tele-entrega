-- Painel administrativo: funcoes seguras para estoque, pedidos, resumo e nome da loja. Rode depois de 005.
-- Primeiro acesso: crie o usuario em Authentication > Users e vincule a loja:
--   insert into usuarios (id, loja_id, papel, nome) values ('<uuid do usuario>', '<uuid da loja>', 'admin', 'Nome');

alter table lojas add constraint slug_reservado check (slug not in ('admin', 'api'));
alter table pagamentos drop constraint if exists pagamentos_status_check;
alter table pagamentos add constraint pagamentos_status_check check (status in ('pendente','pago','falhou','cancelado'));

create or replace function garantir_estoque(p_produto uuid, p_variacao uuid, p_minimo numeric default 0)
returns uuid language plpgsql security definer set search_path = public as $$
declare pr produtos; v_id uuid;
begin
  select * into pr from produtos where id = p_produto and loja_id = minha_loja();
  if not found then raise exception 'produto_nao_encontrado'; end if;
  if pr.tipo_venda = 'embalagem' then
    if p_variacao is null or not exists (select 1 from variacoes_produtos where id = p_variacao and produto_id = p_produto) then
      raise exception 'variacao_invalida'; end if;
  elsif p_variacao is not null then raise exception 'variacao_invalida'; end if;
  if coalesce(p_minimo, 0) < 0 then raise exception 'minimo_invalido'; end if;
  select id into v_id from estoque where produto_id = p_produto and variacao_id is not distinct from p_variacao;
  if found then update estoque set minimo = coalesce(p_minimo, 0) where id = v_id;
  else insert into estoque (loja_id, produto_id, variacao_id, quantidade, minimo) values (pr.loja_id, p_produto, p_variacao, 0, coalesce(p_minimo, 0)) returning id into v_id;
  end if;
  return v_id;
end $$;

create or replace function atribuir_entregador(p_pedido uuid, p_entregador uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_entregador is not null and not exists (select 1 from entregadores where id = p_entregador and loja_id = minha_loja() and ativo) then
    raise exception 'entregador_invalido'; end if;
  update pedidos set entregador_id = p_entregador where id = p_pedido and loja_id = minha_loja();
  if not found then raise exception 'pedido_nao_encontrado'; end if;
end $$;

create or replace function atualizar_nome_loja(p_nome text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'nome_invalido'; end if;
  if not exists (select 1 from usuarios where id = auth.uid() and papel = 'admin') then raise exception 'sem_permissao'; end if;
  update lojas set nome = trim(p_nome) where id = minha_loja();
end $$;

-- mesma regra de estoque de antes, agora tambem mantendo o pagamento coerente com o pedido
create or replace function atualizar_status_pedido(p_pedido uuid, p_status status_pedido)
returns void language plpgsql security definer set search_path = public as $$
declare
  ped pedidos; it itens_pedido; est estoque;
  ordem text[] := array['recebido','pagamento_pendente','pagamento_confirmado','em_preparacao','saiu_para_entrega','entregue'];
begin
  select * into ped from pedidos where id = p_pedido and loja_id = minha_loja() for update;
  if not found then raise exception 'pedido_nao_encontrado'; end if;
  if ped.status in ('entregue','cancelado') then raise exception 'pedido_encerrado'; end if;
  if p_status <> 'cancelado' and array_position(ordem, p_status::text) <= array_position(ordem, ped.status::text) then
    raise exception 'transicao_invalida'; end if;
  if (ped.status = 'recebido' and p_status <> 'cancelado') or (ped.status <> 'recebido' and p_status = 'cancelado') then
    for it in select * from itens_pedido where pedido_id = ped.id loop
      select * into est from estoque where case when it.variacao_id is not null then variacao_id = it.variacao_id
        else produto_id = it.produto_id and variacao_id is null end for update;
      if not found then raise exception 'estoque_nao_cadastrado'; end if;
      if p_status = 'cancelado' then
        update estoque set quantidade = quantidade + it.quantidade where id = est.id;
        insert into movimentacoes_estoque (loja_id, estoque_id, pedido_id, tipo, quantidade, motivo)
          values (ped.loja_id, est.id, ped.id, 'estorno', it.quantidade, 'pedido cancelado');
      else
        if est.quantidade < it.quantidade then raise exception 'estoque_insuficiente'; end if;
        update estoque set quantidade = quantidade - it.quantidade where id = est.id;
        insert into movimentacoes_estoque (loja_id, estoque_id, pedido_id, tipo, quantidade, motivo)
          values (ped.loja_id, est.id, ped.id, 'saida', -it.quantidade, 'pedido confirmado');
      end if;
    end loop;
  end if;
  update pedidos set status = p_status where id = ped.id;
  if p_status in ('pagamento_confirmado', 'entregue') then
    update pagamentos set status = 'pago', pago_em = now() where pedido_id = ped.id and status = 'pendente';
  elsif p_status = 'cancelado' then
    update pagamentos set status = 'cancelado' where pedido_id = ped.id and status = 'pendente';
  end if;
end $$;

-- Resumo do painel. Faturamento = pedidos nao cancelados; pendentes = aguardando acao da loja.
create or replace function resumo_painel(p_dias int default 14)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l uuid := minha_loja(); hoje date := (now() at time zone 'America/Sao_Paulo')::date; ini date; r jsonb;
begin
  if l is null then raise exception 'sem_acesso'; end if;
  p_dias := greatest(1, least(coalesce(p_dias, 14), 365));
  ini := hoje - (p_dias - 1);
  select jsonb_build_object(
    'faturamento_hoje', (select coalesce(sum(total), 0) from pedidos where loja_id = l and status <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date = hoje),
    'faturamento_mes', (select coalesce(sum(total), 0) from pedidos where loja_id = l and status <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date >= date_trunc('month', hoje)::date),
    'faturamento_periodo', (select coalesce(sum(total), 0) from pedidos where loja_id = l and status <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date >= ini),
    'pedidos_periodo', (select count(*) from pedidos where loja_id = l and status <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date >= ini),
    'ticket_medio', (select coalesce(round(avg(total), 2), 0) from pedidos where loja_id = l and status <> 'cancelado' and (criado_em at time zone 'America/Sao_Paulo')::date >= ini),
    'pendentes', (select count(*) from pedidos where loja_id = l and status in ('recebido', 'pagamento_pendente')),
    'em_andamento', (select count(*) from pedidos where loja_id = l and status in ('pagamento_confirmado', 'em_preparacao', 'saiu_para_entrega')),
    'produtos_ativos', (select count(*) from produtos where loja_id = l and ativo),
    'vendas_por_dia', (select jsonb_agg(jsonb_build_object('dia', d, 'total', coalesce(v.t, 0), 'pedidos', coalesce(v.n, 0)) order by d)
        from generate_series(ini, hoje, interval '1 day') g(d)
        left join (select (criado_em at time zone 'America/Sao_Paulo')::date dia, sum(total) t, count(*) n from pedidos
                   where loja_id = l and status <> 'cancelado' group by 1) v on v.dia = g.d::date),
    'mais_vendidos', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select i.nome, sum(i.quantidade) quantidade, sum(i.total) total from itens_pedido i join pedidos p on p.id = i.pedido_id
        where p.loja_id = l and p.status <> 'cancelado' and (p.criado_em at time zone 'America/Sao_Paulo')::date >= ini
        group by i.nome order by sum(i.total) desc limit 5) x),
    'estoque_baixo', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select pr.nome || coalesce(' ' || v.rotulo, '') as nome, e.quantidade, e.minimo from estoque e
        join produtos pr on pr.id = e.produto_id left join variacoes_produtos v on v.id = e.variacao_id
        where e.loja_id = l and pr.ativo and e.quantidade <= e.minimo order by e.quantidade limit 10) x)
  ) into r;
  return r;
end $$;

revoke all on function garantir_estoque, atribuir_entregador, atualizar_nome_loja, resumo_painel from public;
grant execute on function garantir_estoque, atribuir_entregador, atualizar_nome_loja, resumo_painel to authenticated;

-- Ajuste de estoque com erro legivel quando o saldo ficaria negativo.
create or replace function ajustar_estoque(p_estoque uuid, p_delta numeric, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare est estoque;
begin
  select * into est from estoque where id = p_estoque and loja_id = minha_loja() for update;
  if not found then raise exception 'estoque_nao_encontrado'; end if;
  if est.quantidade + p_delta < 0 then raise exception 'estoque_insuficiente'; end if;
  update estoque set quantidade = quantidade + p_delta where id = est.id;
  insert into movimentacoes_estoque (loja_id, estoque_id, tipo, quantidade, motivo) values (est.loja_id, est.id, 'ajuste', p_delta, p_motivo);
end $$;
revoke all on function ajustar_estoque from public;
grant execute on function ajustar_estoque to authenticated;
