import { X } from 'lucide-react';
import { useTravaRolagem } from '../../hooks/useTravaRolagem';
import Busca from './Busca';

export default function BuscaMobile({ aberto, fechar }) {
  useTravaRolagem(aberto, fechar);
  if (!aberto) return null;
  return (
    <div className="busca-mobile" role="dialog" aria-modal="true" aria-label="Buscar produtos">
      <div className="busca-mobile-topo">
        <Busca autoFocus onBuscar={fechar} />
        <button className="icone-bt" onClick={fechar} aria-label="Fechar busca"><X size={22} /></button>
      </div>
    </div>
  );
}
