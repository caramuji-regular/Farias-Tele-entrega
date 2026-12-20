import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Banners cadastrados no painel, em carrossel com troca automática (pausa ao passar o mouse).
export default function Banners({ banners }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const n = banners.length;
  useEffect(() => {
    if (n < 2 || pausa) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, pausa]);
  if (!n) return null;
  return (
    <section className="banners" aria-roledescription="carrossel" aria-label="Destaques da loja" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <div className="banners-trilho" style={{ transform: `translateX(-${i * 100}%)` }}>
        {banners.map((b, k) => {
          const img = <img src={b.imagem_url} alt={`Destaque ${k + 1}`} loading={k ? 'lazy' : 'eager'} />;
          const interno = b.link && b.link.startsWith('/');
          return <div className="banner" key={b.id} aria-hidden={k !== i}>{interno ? <Link to={b.link} tabIndex={k === i ? 0 : -1}>{img}</Link> : img}</div>;
        })}
      </div>
      {n > 1 && (<>
        <button className="seta banners-ant" onClick={() => setI((i - 1 + n) % n)} aria-label="Banner anterior"><ChevronLeft size={22} /></button>
        <button className="seta banners-prox" onClick={() => setI((i + 1) % n)} aria-label="Próximo banner"><ChevronRight size={22} /></button>
        <div className="banners-pontos">{banners.map((b, k) => <button key={b.id} className={k === i ? 'ativo' : ''} onClick={() => setI(k)} aria-label={`Ir para o banner ${k + 1}`} />)}</div>
      </>)}
    </section>
  );
}
