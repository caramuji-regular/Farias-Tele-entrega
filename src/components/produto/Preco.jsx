import { moeda } from '../../lib/format';
import { descontoPct } from '../../lib/preco';

export default function Preco({ atual, original, porKg, aPartirDe, tamanho = 'md' }) {
  const pct = descontoPct(atual, original);
  return (
    <div className={`preco preco-${tamanho}`}>
      {original != null && <span className="preco-de"><s>{moeda(original)}</s>{pct > 0 && <em className="preco-pct">−{pct}%</em>}</span>}
      <span className="preco-por">
        {aPartirDe && <small>a partir de</small>}
        <strong>{moeda(atual)}</strong>{porKg && <small className="preco-un">/kg</small>}
      </span>
    </div>
  );
}
