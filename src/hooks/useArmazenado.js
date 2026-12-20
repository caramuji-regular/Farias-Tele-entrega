import { useEffect, useState } from 'react';
// Estado salvo no localStorage (sobrevive a recarregar a página). Falha silenciosa em modo privado.
export function useArmazenado(chave, inicial) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(chave); return s ? JSON.parse(s) : inicial; } catch { return inicial; }
  });
  useEffect(() => { try { localStorage.setItem(chave, JSON.stringify(v)); } catch { /* sem storage */ } }, [chave, v]);
  return [v, setV];
}
