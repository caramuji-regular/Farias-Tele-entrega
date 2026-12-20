// Etapas do pedido (ordem do banco). "saiu_para_entrega" é o "Enviado"; "entregue" é o "Concluído".
export const ETAPAS = [
  ['recebido', 'Recebido'],
  ['pagamento_pendente', 'Aguardando pagamento'],
  ['pagamento_confirmado', 'Pagamento confirmado'],
  ['em_preparacao', 'Em preparação'],
  ['saiu_para_entrega', 'Enviado'],
  ['entregue', 'Concluído'],
];
// Etapas mostradas ao cliente (as de pagamento aparecem só se acontecerem)
export const ETAPAS_CLIENTE = ['recebido', 'em_preparacao', 'saiu_para_entrega', 'entregue'];
export const rotuloStatus = (s, retirada = false) => {
  if (s === 'cancelado') return 'Cancelado';
  if (s === 'saiu_para_entrega' && retirada) return 'Pronto para retirada';
  return ETAPAS.find(([k]) => k === s)?.[1] ?? s;
};
export const ordemStatus = (s) => ETAPAS.findIndex(([k]) => k === s);
export const FORMAS = {
  pix: 'PIX',
  dinheiro_entrega: 'Dinheiro na entrega',
  credito_entrega: 'Cartão de crédito na entrega',
  debito_entrega: 'Cartão de débito na entrega',
  online: 'Pagamento online',
};
export const PAGAMENTO_STATUS = { pendente: 'Pendente', pago: 'Pago', falhou: 'Falhou', cancelado: 'Cancelado' };
