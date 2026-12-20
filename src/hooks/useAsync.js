import { useCallback, useEffect, useRef, useState } from 'react';

// Carrega dados com estados de carregamento/erro e ignora respostas de chamadas antigas.
export function useAsync(fn, deps = []) {
  const [estado, setEstado] = useState({ carregando: true, erro: null, dados: null });
  const geracao = useRef(0);
  const executar = useCallback(async () => {
    const g = ++geracao.current;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    try {
      const dados = await fn();
      if (g === geracao.current) setEstado({ carregando: false, erro: null, dados });
    } catch (erro) {
      if (g === geracao.current) setEstado({ carregando: false, erro, dados: null });
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { executar(); return () => { geracao.current += 1; }; }, [executar]);
  return { ...estado, recarregar: executar, setDados: (d) => setEstado((e) => ({ ...e, dados: typeof d === 'function' ? d(e.dados) : d })) };
}
