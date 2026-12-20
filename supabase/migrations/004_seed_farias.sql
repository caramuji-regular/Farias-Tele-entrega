-- Dados informados pelo dono (prints do Instagram). Itens marcados CONFIRMAR ainda precisam de validacao.
insert into lojas (id, slug, nome) values ('00000000-0000-0000-0000-0000000000f1', 'farias', 'Farias Tele Rações');
insert into configuracoes_loja (loja_id, horario_funcionamento, redes_sociais, pedido_minimo) values
 ('00000000-0000-0000-0000-0000000000f1',
  E'Segunda a sexta: 9h às 12h e 13h30 às 19h30\nSábados: 9h às 12h e 14h às 18h\nDomingos e feriados: fechado',
  '{"instagram":"fariasteleracoes"}', 0); -- pedido minimo, WhatsApp e enderecos das lojas 01 e 02: CONFIRMAR
insert into bairros_entrega (loja_id, nome, taxa, prazo_min, janela_entrega) values
 ('00000000-0000-0000-0000-0000000000f1', 'Canela', 0, 120, 'Segunda a sábado, o dia todo'),
 ('00000000-0000-0000-0000-0000000000f1', 'Gramado', 0, 120, 'Segunda a sexta às 16h; sábado às 14h'),
 ('00000000-0000-0000-0000-0000000000f1', 'Três Coroas', 0, 240, 'Terça, quinta e sábado, pela manhã'),
 ('00000000-0000-0000-0000-0000000000f1', 'Igrejinha', 0, 240, 'Terça, quinta e sábado, pela manhã'),
 ('00000000-0000-0000-0000-0000000000f1', 'Taquara', 0, 240, 'Terça, quinta e sábado, pela manhã');
-- taxa 0 = "tele-entrega grátis" da bio (a lista da bio aparece cortada: CONFIRMAR quais regioes sao gratis).
insert into formas_pagamento_loja (loja_id, forma) select '00000000-0000-0000-0000-0000000000f1', f from unnest(enum_range(null::forma_pagamento)) f
 where f <> 'online'; -- online fica desligado ate existir a integracao com Mercado Pago
