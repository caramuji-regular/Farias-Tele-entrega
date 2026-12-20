import { kg, moeda } from '../lib/format';
import { FORMAS } from '../lib/status';

export const soDigitos = (v) => String(v || '').replace(/\D/g, '');

// Link wa.me com DDI 55 quando o número não tiver. Retorna null se a loja ainda não cadastrou o WhatsApp.
export function linkWhatsApp(numero, texto) {
  const n = soDigitos(numero);
  if (n.length < 10) return null;
  const completo = n.startsWith('55') && n.length >= 12 ? n : `55${n}`;
  return `https://wa.me/${completo}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

// Mensagem do pedido para a loja. O pedido já está gravado no sistema; o WhatsApp agiliza a confirmação.
export function mensagemPedido({ lojaNome, numero, cliente, entrega, itens, subtotal, desconto, taxa, total, forma, troco, observacoes }) {
  const l = [];
  l.push(`*Novo pedido #${numero}* — ${lojaNome}`, '');
  l.push(`*Cliente:* ${cliente.nome}`, `*Telefone:* ${cliente.telefone}`, '');
  if (entrega.tipo === 'retirada') l.push('*Entrega:* Retirada na loja');
  else {
    l.push('*Entrega:* Tele-entrega');
    l.push(`${entrega.rua}, ${entrega.numero}${entrega.complemento ? ` — ${entrega.complemento}` : ''}`);
    l.push(`${entrega.bairro} · ${entrega.cidade}`);
    if (entrega.referencia) l.push(`Ref.: ${entrega.referencia}`);
  }
  l.push('', '*Itens:*');
  for (const i of itens) {
    const q = i.tipo_venda === 'fracionado' ? kg(i.quantidade) : `${i.quantidade}x`;
    l.push(`• ${q} ${i.nome} — ${moeda(i.total)}`);
  }
  l.push('', `Subtotal: ${moeda(subtotal)}`);
  if (desconto > 0) l.push(`Desconto: − ${moeda(desconto)}`);
  l.push(`Entrega: ${taxa > 0 ? moeda(taxa) : 'grátis'}`, `*Total: ${moeda(total)}*`, '');
  l.push(`*Pagamento:* ${FORMAS[forma] || forma}${troco ? ` (troco para ${moeda(troco)})` : ''}`);
  if (observacoes) l.push(`*Obs.:* ${observacoes}`);
  return l.join('\n');
}
