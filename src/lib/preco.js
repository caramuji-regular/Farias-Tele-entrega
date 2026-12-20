// Regra única de preço da vitrine — a mesma do servidor (criar_pedido): promocional, se houver, senão o normal.
export const precoKg = (p) => ({ atual: Number(p.preco_promocional_kg || p.preco_por_kg), original: p.preco_promocional_kg ? Number(p.preco_por_kg) : null });
export const precoVariacao = (v) => ({ atual: Number(v.preco_promocional || v.preco), original: v.preco_promocional ? Number(v.preco) : null });

// Menor preço do produto (para cartões e ordenação)
export function precoCartao(p) {
  if (p.tipo_venda === 'fracionado') return { ...precoKg(p), porKg: true, aPartirDe: false };
  const vs = (p.variacoes || []).filter((v) => v.disponivel !== false);
  const base = vs.length ? vs : p.variacoes || [];
  if (!base.length) return null;
  const m = base.map(precoVariacao).reduce((a, b) => (b.atual < a.atual ? b : a));
  return { ...m, porKg: false, aPartirDe: base.length > 1 };
}
export const emPromocao = (p) => (p.tipo_venda === 'fracionado' ? !!p.preco_promocional_kg : (p.variacoes || []).some((v) => v.preco_promocional));
export const descontoPct = (atual, original) => (original && original > atual ? Math.round((1 - atual / original) * 100) : 0);

export function precoKgReferencia(p) {
  if (p.tipo_venda === 'fracionado') return null;
  const vs = (p.variacoes || []).filter((v) => Number(v.peso_kg) > 0);
  if (!vs.length) return null;
  return Math.min(...vs.map((v) => precoVariacao(v).atual / Number(v.peso_kg)));
}

export const UNIDADES = { kg: 'Por quilo (a granel)', embalagem: 'Por embalagem', unidade: 'Por unidade' };
