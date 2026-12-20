-- Relatorio de vendas do painel. Considera pedidos nao cancelados (mesma regra do resumo do painel).
create or replace function relatorio_vendas(p_ini date, p_fim date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l uuid := minha_loja(); r jsonb;
begin
  if l is null then raise exception 'sem_acesso'; end if;
  if p_ini is null or p_fim is null or p_fim < p_ini or p_fim - p_ini > 366 then raise exception 'periodo_invalido'; end if;
  with base as (
    select p.*, (p.criado_em at time zone 'America/Sao_Paulo')::date as dia from pedidos p
    where p.loja_id = l and (p.criado_em at time zone 'America/Sao_Paulo')::date between p_ini and p_fim),
  ok as (select * from base where status <> 'cancelado')
  select jsonb_build_object(
    'resumo', jsonb_build_object(
      'pedidos', (select count(*) from ok), 'faturamento', (select coalesce(sum(total), 0) from ok),
      'ticket_medio', (select coalesce(round(avg(total), 2), 0) from ok), 'descontos', (select coalesce(sum(desconto), 0) from ok),
      'taxas_entrega', (select coalesce(sum(taxa_entrega), 0) from ok), 'cancelados', (select count(*) from base where status = 'cancelado'),
      'clientes', (select count(distinct cliente_id) from ok)),
    'por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', d, 'pedidos', coalesce(v.n, 0), 'total', coalesce(v.t, 0)) order by d), '[]'::jsonb)
                from generate_series(p_ini, p_fim, interval '1 day') g(d)
                left join (select dia, count(*) n, sum(total) t from ok group by dia) v on v.dia = g.d::date),
    'por_forma', (select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) from (
                select coalesce(forma_pagamento::text, 'nao_informada') as forma, count(*) pedidos, sum(total) total from ok group by 1) x),
    'por_regiao', (select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) from (
                select case when o.tipo_entrega = 'retirada' then 'Retirada na loja' else coalesce(b.nome, 'Sem regiao') end as regiao, count(*) pedidos, sum(o.total) total
                from ok o left join bairros_entrega b on b.id = o.bairro_id group by 1) x),
    'por_status', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select status, count(*) pedidos from base group by status) x),
    'produtos', (select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) from (
                select i.nome, sum(i.quantidade) quantidade, sum(i.total) total from itens_pedido i join ok o on o.id = i.pedido_id group by i.nome order by sum(i.total) desc limit 100) x)
  ) into r;
  return r;
end $$;
revoke all on function relatorio_vendas from public;
grant execute on function relatorio_vendas to authenticated;
