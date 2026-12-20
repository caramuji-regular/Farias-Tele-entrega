import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const Ctx = createContext({ avisar: () => {} });
export const useToast = () => useContext(Ctx);
const ICONES = { ok: CheckCircle2, erro: AlertTriangle, info: Info };

export function ToastProvider({ children }) {
  const [lista, setLista] = useState([]);
  const fechar = useCallback((id) => setLista((l) => l.filter((t) => t.id !== id)), []);
  const avisar = useCallback((texto, { tipo = 'ok', acao, duracao = 3800 } = {}) => {
    const id = Math.random().toString(36).slice(2);
    setLista((l) => [...l.slice(-2), { id, texto, tipo, acao }]);
    setTimeout(() => fechar(id), duracao);
  }, [fechar]);
  const valor = useMemo(() => ({ avisar }), [avisar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <div className="toasts" role="region" aria-live="polite" aria-label="Avisos">
        {lista.map((t) => { const I = ICONES[t.tipo] || Info; return (
          <div key={t.id} className={`toast toast-${t.tipo}`} role={t.tipo === 'erro' ? 'alert' : 'status'}>
            <I size={18} aria-hidden />
            <span>{t.texto}</span>
            {t.acao && <button className="toast-acao" onClick={() => { t.acao.fn(); fechar(t.id); }}>{t.acao.rotulo}</button>}
            <button className="toast-x" onClick={() => fechar(t.id)} aria-label="Fechar aviso"><X size={16} /></button>
          </div>); })}
      </div>
    </Ctx.Provider>
  );
}
