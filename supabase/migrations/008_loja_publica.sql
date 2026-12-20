-- Vitrine: ranking publico de mais vendidos, sem expor pedidos, clientes ou valores.
create or replace function mais_vendidos_publico(p_loja_slug text, p_limite int default 8)
returns table (produto_id uuid) language sql stable security definer set search_path = public as $$
  select i.produto_id
  from itens_pedido i
  join pedidos p on p.id = i.pedido_id
  join lojas l on l.id = p.loja_id and l.slug = p_loja_slug and l.ativa
  join produtos pr on pr.id = i.produto_id and pr.ativo
  where p.status <> 'cancelado' and p.criado_em > now() - interval '90 days'
  group by i.produto_id
  order by count(distinct p.id) desc, sum(i.total) desc
  limit least(greatest(coalesce(p_limite, 8), 1), 24)
$$;
revoke all on function mais_vendidos_publico from public;
grant execute on function mais_vendidos_publico to anon, authenticated;
