import { rpc } from '../integrations/supabase/client';

export const validarCupom = (slug, codigo, subtotal) => rpc('validar_cupom', { p_loja_slug: slug, p_codigo: codigo, p_subtotal: subtotal });

// Toda a validação de preço, estoque, frete e cupom é refeita no servidor (função criar_pedido).
export const criarPedido = ({ slug, chave, cliente, entrega, itens, pagamento, cupom }) => rpc('criar_pedido', {
  p_loja_slug: slug, p_chave: chave, p_cliente: cliente, p_entrega: entrega,
  p_itens: itens, p_pagamento: pagamento, p_cupom: cupom || null,
});

export const consultarPedido = (slug, numero, telefone) => rpc('consultar_pedido', { p_loja_slug: slug, p_numero: numero, p_telefone: telefone });
