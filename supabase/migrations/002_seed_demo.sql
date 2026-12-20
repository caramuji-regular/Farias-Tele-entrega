-- DADOS DEMONSTRATIVOS (apenas prototipagem). Nao sao dados reais de nenhuma loja.
insert into lojas (id, slug, nome) values ('00000000-0000-0000-0000-0000000000a1', 'demo', 'Loja Demo');
insert into configuracoes_loja (loja_id, pedido_minimo) values ('00000000-0000-0000-0000-0000000000a1', 30);
insert into marcas (id, loja_id, nome, slug) values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', 'Golden', 'golden');
insert into produtos (id, loja_id, marca_id, nome, descricao, animal, tipo_venda, preco_por_kg, qtd_minima_kg, incremento_kg) values
 ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1', 'Ração a granel (demo)', 'Venda fracionada por quilo.', 'Cães', 'fracionado', 12.90, 1, 0.5);
insert into produtos (id, loja_id, marca_id, nome, descricao, animal, tipo_venda) values
 ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1', 'Ração Premium Adultos (demo)', 'Venda por embalagem fechada.', 'Cães', 'embalagem');
insert into variacoes_produtos (id, loja_id, produto_id, rotulo, peso_kg, preco) values
 ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', '3 kg', 3, 49.90),
 ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', '15 kg', 15, 189.90);
insert into estoque (loja_id, produto_id, variacao_id, quantidade, minimo) values
 ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', null, 80, 10),
 ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000c1', 12, 3),
 ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000c2', 4, 1);
insert into bairros_entrega (loja_id, nome, taxa, prazo_min) values ('00000000-0000-0000-0000-0000000000a1', 'Centro', 6.00, 45);
