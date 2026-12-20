-- Permissoes de tabela (alem das politicas RLS, que continuam valendo linha a linha).
-- Projetos novos do Supabase nao concedem acesso por padrao; aqui damos o minimo necessario e removemos o resto.
revoke all on all tables in schema public from anon, authenticated;

-- Vitrine (anonimo): so leitura das tabelas de catalogo; as politicas publicas filtram por ativo.
grant select on lojas, configuracoes_loja, banners, categorias, marcas, produtos, variacoes_produtos, bairros_entrega, formas_pagamento_loja to anon;
grant select on v_disponibilidade to anon, authenticated;

-- Painel (usuario logado): leitura; as politicas "equipe_*" limitam tudo a propria loja.
grant select on lojas, usuarios, configuracoes_loja, banners, categorias, marcas, produtos, variacoes_produtos, estoque,
  clientes, enderecos, bairros_entrega, pedidos, itens_pedido, movimentacoes_estoque, pagamentos,
  formas_pagamento_loja, entregadores, cupons to authenticated;
-- Escrita direta so onde existe politica "for all". Pedidos, estoque e pagamentos mudam apenas pelas funcoes.
grant insert, update, delete on configuracoes_loja, banners, categorias, marcas, produtos, variacoes_produtos,
  clientes, enderecos, bairros_entrega, formas_pagamento_loja, entregadores, cupons to authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
