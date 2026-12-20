import { useEffect } from 'react';
export function useTitulo(titulo, sufixo = 'Farias Tele Rações') {
  useEffect(() => { document.title = titulo ? `${titulo} · ${sufixo}` : sufixo; }, [titulo, sufixo]);
}
