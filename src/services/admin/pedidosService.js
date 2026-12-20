import { ok, rpc, supabase } from '../../integrations/supabase/client';

export const atualizarStatus = (pedido, status) => rpc('atualizar_status_pedido', { p_pedido: pedido, p_status: status });
export const atribuirEntregador = (pedido, entregador) => rpc('atribuir_entregador', { p_pedido: pedido, p_entregador: entregador });

export async function listarPedidos(lojaId, { status, limite = 200 } = {}) {
  let q = supabase.from('pedidos')
    .select('id, numero, status, total, tipo_entrega, forma_pagamento, criado_em, clientes(nome, telefone), enderecos(bairro, cidade)')
    .eq('loja_id', lojaId).order('criado_em', { ascending: false }).limit(limite);
  if (status === 'abertos') q = q.not('status', 'in', '(entregue,cancelado)');
  else if (status) q = q.eq('status', status);
  return ok(await q);
}

export async function obterPedido(lojaId, id) {
  const [pedido, itens] = await Promise.all([
    supabase.from('pedidos')
      .select('*, clientes(nome, telefone), enderecos(rua, numero, bairro, cidade, complemento, referencia), bairros_entrega(nome), pagamentos(status, valor, pago_em), cupons(codigo)')
      .eq('loja_id', lojaId).eq('id', id).single().then(ok),
    supabase.from('itens_pedido').select('id, nome, tipo_venda, preco_unitario, quantidade, total, produto_id').eq('loja_id', lojaId).eq('pedido_id', id).then(ok),
  ]);
  return { ...pedido, itens };
}
