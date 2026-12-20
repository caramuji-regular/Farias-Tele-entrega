import { Link } from 'react-router-dom';
import { visualCategoria } from '../../lib/categorias';

export function CartaoCategoria({ c, i }) {
  const { Icone, tom } = visualCategoria(c);
  return (
    <Link to={`/produtos?categoria=${c.slug}`} className="cat-card" data-tom={tom} style={{ '--i': i }}>
      <span className="cat-visual">{c.imagem_url ? <img src={c.imagem_url} alt="" loading="lazy" /> : <Icone aria-hidden />}</span>
      <span className="cat-nome">{c.nome}</span>
      {c.filhas?.length > 0 && <span className="cat-sub">{c.filhas.length} subcategorias</span>}
    </Link>
  );
}

export default function Categorias({ arvore }) {
  if (!arvore.length) return null;
  return (
    <section className="secao" aria-labelledby="h-cats">
      <div className="secao-topo"><div><h2 id="h-cats">Compre por categoria</h2><p className="secao-sub">Tudo o que o seu pet precisa, organizado para você achar rápido.</p></div></div>
      <div className="cats">{arvore.map((c, i) => <CartaoCategoria key={c.id} c={c} i={i} />)}</div>
    </section>
  );
}
