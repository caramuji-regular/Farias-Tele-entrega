const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (v) => brl.format(Number(v) || 0);
export const numero = (v, casas = 3) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: casas });
export const kg = (v) => `${numero(v)} kg`;
export const totalLinha = (preco, qtd) => Math.round(Number(preco) * Number(qtd) * 100) / 100;
export const arredonda3 = (n) => Math.round(n * 1000) / 1000;
// "1.234,56" -> 1234.56 · "12,5" -> 12.5 · "12.5" -> 12.5 · "" -> null
export function dec(v) {
  if (v === '' || v == null) return null;
  const s = String(v).trim();
  return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
}
export const txtDec = (v) => (v == null || v === '' ? '' : String(v).replace('.', ','));
export const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
export const data = (iso) => new Date(iso).toLocaleDateString('pt-BR');
export function telefone(v) {
  const d = String(v || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
