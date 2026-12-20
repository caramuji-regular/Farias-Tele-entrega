// Arquitetura de pagamentos. Hoje só existem formas "manuais": o pedido é registrado e a cobrança
// acontece na entrega ou é combinada com a loja (PIX). NENHUM pagamento é processado ou simulado aqui.
//
// Para integrar um gateway (ex.: Mercado Pago, Pagar.me, Stripe) no futuro:
// 1. Crie um provedor com a interface abaixo em ./provedores/<nome>.js.
// 2. A criação da cobrança DEVE acontecer no servidor (Supabase Edge Function) com a chave secreta
//    guardada em secrets do Supabase — nunca no navegador. O front só recebe a URL/QR de pagamento.
// 3. A confirmação chega por webhook na Edge Function, que marca pagamentos.status = 'pago'
//    (a tabela já tem as colunas mp_payment_id e pago_em) e avança o pedido.
// 4. Ative a forma 'online' em formas_pagamento_loja pelo painel.
//
// interface ProvedorPagamento {
//   id: string;                                   // ex.: 'mercadopago'
//   iniciar(pedido: { id, numero, total }): Promise<{ url?: string, qrCode?: string }>;
// }

export const FORMAS_MANUAIS = ['pix', 'dinheiro_entrega', 'credito_entrega', 'debito_entrega'];

const provedores = {}; // registrar provedores online aqui quando existirem

export const pagamentoOnlineDisponivel = () => Object.keys(provedores).length > 0;

export async function iniciarPagamentoOnline(pedido, provedorId) {
  const p = provedores[provedorId];
  if (!p) throw new Error('pagamento_online_indisponivel');
  return p.iniciar(pedido);
}

// Instruções exibidas ao cliente após o pedido, por forma de pagamento.
export const INSTRUCOES = {
  pix: 'A loja vai enviar a chave PIX pelo WhatsApp para você concluir o pagamento.',
  dinheiro_entrega: 'Pague em dinheiro no momento da entrega ou retirada.',
  credito_entrega: 'Pague com cartão de crédito na entrega ou retirada (maquininha).',
  debito_entrega: 'Pague com cartão de débito na entrega ou retirada (maquininha).',
};
