-- 012: estrutura inicial de categorias da Farias (somente categorias; nenhum produto é criado).
-- Tudo pode ser renomeado, reordenado, desativado ou excluído pelo painel. Idempotente.
-- "Medicamentos e outros" entra DESATIVADA: ative no painel apenas se a loja comercializar.
with l as (select id from lojas where slug = 'farias'),
pais(slug, nome, descricao, ordem, ativo) as (values
  ('racoes-caes', 'Rações para cães', 'Alimentação completa para cães de todas as idades e portes.', 1, true),
  ('racoes-gatos', 'Rações para gatos', 'Rações secas e úmidas para filhotes, adultos e castrados.', 2, true),
  ('racoes-por-quilo', 'Rações por quilo', 'Compre a granel, na quantidade exata que você precisa.', 3, true),
  ('petiscos', 'Petiscos', 'Bifinhos, ossinhos e recompensas para o dia a dia.', 4, true),
  ('acessorios', 'Acessórios', 'Comedouros, coleiras, camas, brinquedos e mais.', 5, true),
  ('higiene-cuidados', 'Higiene e cuidados', 'Areias, tapetes, shampoos e cuidados essenciais.', 6, true),
  ('medicamentos-outros', 'Medicamentos e outros', 'Antipulgas, vermífugos e outros produtos.', 7, false))
insert into categorias (loja_id, nome, slug, descricao, ordem, ativo)
select l.id, p.nome, p.slug, p.descricao, p.ordem, p.ativo from l, pais p
on conflict (loja_id, slug) do nothing;

with l as (select id from lojas where slug = 'farias'),
filhas(pai, slug, nome, ordem) as (values
  ('racoes-caes', 'racoes-caes-filhotes', 'Ração para filhotes', 1),
  ('racoes-caes', 'racoes-caes-adultos', 'Ração para adultos', 2),
  ('racoes-caes', 'racoes-caes-idosos', 'Ração para idosos', 3),
  ('racoes-caes', 'racoes-caes-premium', 'Ração premium', 4),
  ('racoes-caes', 'racoes-caes-especial', 'Ração especial', 5),
  ('racoes-gatos', 'racoes-gatos-filhotes', 'Ração para filhotes', 1),
  ('racoes-gatos', 'racoes-gatos-adultos', 'Ração para adultos', 2),
  ('racoes-gatos', 'racoes-gatos-castrados', 'Ração para castrados', 3),
  ('racoes-gatos', 'racoes-gatos-especificas', 'Necessidades específicas', 4))
insert into categorias (loja_id, parent_id, nome, slug, ordem)
select l.id, c.id, f.nome, f.slug, f.ordem
from l, filhas f join categorias c on c.slug = f.pai
where c.loja_id = l.id
on conflict (loja_id, slug) do nothing;
