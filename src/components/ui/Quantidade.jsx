import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { arredonda3, numero } from '../../lib/format';

// Seletor de quantidade: kg (mínimo e incremento fracionados) ou unidades (min=1, passo=1).
export default function Quantidade({ value, min = 1, step = 1, max, onChange, rotulo = 'Quantidade', unidade, tamanho }) {
  const [texto, setTexto] = useState(numero(value));
  useEffect(() => { setTexto(numero(value)); }, [value]);
  const ajustar = (d) => onChange(Math.min(max ?? Infinity, Math.max(min, arredonda3(value + d))));
  const confirmar = () => {
    const n = Number(String(texto).replace(',', '.'));
    if (!Number.isFinite(n) || n < min) { setTexto(numero(value)); return; }
    const v = arredonda3(Math.round((n - min) / step) * step + min);
    onChange(Math.min(max ?? Infinity, v)); setTexto(numero(v));
  };
  return (
    <div className={`qtd${tamanho ? ` qtd-${tamanho}` : ''}`} role="group" aria-label={rotulo}>
      <button type="button" onClick={() => ajustar(-step)} disabled={value <= min} aria-label="Diminuir"><Minus size={16} /></button>
      <label className="qtd-campo">
        <input inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), confirmar())} aria-label={rotulo} />
        {unidade && <span>{unidade}</span>}
      </label>
      <button type="button" onClick={() => ajustar(step)} disabled={max != null && value >= max} aria-label="Aumentar"><Plus size={16} /></button>
    </div>
  );
}
