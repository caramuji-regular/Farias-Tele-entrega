import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';

// Vitrine horizontal com rolagem por arraste/toque e setas no desktop.
export default function Vitrine({ id, titulo, subtitulo, produtos, link, icone: Icone, tom }) {
  const trilho = useRef(null);
  const [lim, setLim] = useState({ ini: true, fim: false });
  const medir = () => { const t = trilho.current; if (t) setLim({ ini: t.scrollLeft < 8, fim: t.scrollLeft + t.clientWidth >= t.scrollWidth - 8 }); };
  useEffect(() => { medir(); window.addEventListener('resize', medir); return () => window.removeEventListener('resize', medir); }, [produtos]);
  const rolar = (d) => trilho.current?.scrollBy({ left: d * trilho.current.clientWidth * 0.85, behavior: 'smooth' });
  if (!produtos.length) return null;
  return (
    <section className="secao vitrine" aria-labelledby={id} data-tom={tom}>
      <div className="secao-topo">
        <div>
          <h2 id={id}>{Icone && <span className="secao-ico"><Icone size={20} aria-hidden /></span>}{titulo}</h2>
          {subtitulo && <p className="secao-sub">{subtitulo}</p>}
        </div>
        <div className="secao-acoes">
          {link && <Link to={link} className="ver-todos">Ver todos <ArrowRight size={16} aria-hidden /></Link>}
          <div className="setas">
            <button className="seta" onClick={() => rolar(-1)} disabled={lim.ini} aria-label="Anteriores"><ChevronLeft size={20} /></button>
            <button className="seta" onClick={() => rolar(1)} disabled={lim.fim} aria-label="Próximos"><ChevronRight size={20} /></button>
          </div>
        </div>
      </div>
      <div className="trilho" ref={trilho} onScroll={medir}>
        {produtos.map((p, i) => <ProductCard key={p.id} produto={p} posicao={i} />)}
      </div>
    </section>
  );
}
