import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useTravaRolagem } from '../../hooks/useTravaRolagem';

// Modal acessível (foco inicial, Esc, clique fora). lado="direita" vira painel lateral.
export default function Modal({ aberto = true, fechar, titulo, children, largura = 560, lado, rodape, className = '' }) {
  const ref = useRef(null);
  useTravaRolagem(aberto, fechar);
  useEffect(() => { if (aberto) ref.current?.focus(); }, [aberto]);
  if (!aberto) return null;
  return (
    <div className={`modal-fundo${lado ? ` modal-${lado}` : ''}`} onMouseDown={(e) => e.target === e.currentTarget && fechar?.()}>
      <div ref={ref} tabIndex={-1} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={typeof titulo === 'string' ? titulo : undefined} style={{ '--largura': `${largura}px` }}>
        <header className="modal-topo">
          <h2>{titulo}</h2>
          {fechar && <button className="icone-bt" onClick={fechar} aria-label="Fechar"><X size={20} /></button>}
        </header>
        <div className="modal-corpo">{children}</div>
        {rodape && <footer className="modal-rodape">{rodape}</footer>}
      </div>
    </div>
  );
}
