-- 013: disponibilidade pública por função (substitui a view SECURITY DEFINER apontada pelo linter do Supabase)
-- e indicadores do painel (totais de produtos e pedidos, produtos sem estoque).

-- Vitrine: só diz SE há estoque, nunca a quantidade. Uma loja por chamada.
create or replace function disponibilidade_publica(p_loja uuid)
returns table (produto_id uuid, variacao_id uuid, disponivel boolean)
language sql stable security definer set search_path = public as $$
  select e.produto_id, e.variacao_id, e.quantidade > 0
  from estoque e join lojas l on l.id = e.loja_id and l.ativa
  join produtos p on p.id = e.produto_id and p.ativo
  where e.loja_id = p_loja
$$;
revoke all on function disponibilidade_publica from public;
grant execute on function disponibilidade_publica to anon, authenticated;

revoke all on v_disponibilidade from anon, authenticated;
drop view if exists v_disponibilidade;

-- Indicadores do painel. "Sem estoque" = produto ativo que não tem nenhuma opção com saldo.
create or replace function indicadores_painel()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l uuid := minha_loja();
begin
  if l is null then raise exception 'sem_acesso'; end if;
  return jsonb_build_object(
    'produtos_total', (select count(*) from produtos where loja_id = l),
    'produtos_ativos', (select count(*) from produtos where loja_id = l and ativo),
    'produtos_sem_estoque', (select count(*) from produtos p where p.loja_id = l and p.ativo and not exists (
        select 1 from estoque e
        left join variacoes_produtos v on v.id = e.variacao_id
        where e.produto_id = p.id and e.quantidade > 0 and (e.variacao_id is null or v.ativo))),
    'pedidos_total', (select count(*) from pedidos where loja_id = l),
    'pedidos_pendentes', (select count(*) from pedidos where loja_id = l and status in ('recebido', 'pagamento_pendente')),
    'pedidos_andamento', (select count(*) from pedidos where loja_id = l and status in ('pagamento_confirmado', 'em_preparacao', 'saiu_para_entrega')),
    'pedidos_concluidos', (select count(*) from pedidos where loja_id = l and status = 'entregue'),
    'pedidos_cancelados', (select count(*) from pedidos where loja_id = l and status = 'cancelado'));
end $$;
revoke all on function indicadores_painel from public;
grant execute on function indicadores_painel to authenticated;

-- minha_loja() só faz sentido para usuário logado
revoke execute on function minha_loja from public, anon;
grant execute on function minha_loja to authenticated;
