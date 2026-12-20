import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgePercent, Flame, MapPin, MessageCircle, Sparkles, Star } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { emPromocao } from '../../lib/preco';
import { moeda } from '../../lib/format';
import { linkWhatsApp } from '../../integrations/whatsapp';
import Hero from '../../components/home/Hero';
import Banners from '../../components/home/Banners';
import Categorias from '../../components/home/Categorias';
import Promocoes from '../../components/home/Promocoes';
import Diferenciais from '../../components/home/Diferenciais';
import Vitrine from '../../components/produto/Vitrine';
import { Erro, GradeSkeleton } from '../../components/ui/Estados';

function VitrineEmPreparo({ zap }) {
  return (
    <section className="secao preparo" aria-labelledby="h-preparo">
      <div className="preparo-txt">
        <span className="hero-kicker escuro"><Sparkles size={16} aria-hidden /> Vitrine em montagem</span>
        <h2 id="h-preparo">Os produtos estão chegando</h2>
        <p>Estamos cadastrando rações, petiscos e acessórios com fotos e preços atualizados. Enquanto isso, fale com a gente para fazer o seu pedido.</p>
        {zap && <a href={zap} className="btn btn-zap" target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden /> Pedir pelo WhatsApp</a>}
      </div>
      <div className="preparo-grade" aria-hidden>{[0, 1, 2, 3].map((i) => <div key={i} className="preparo-card"><span /><i /><i /><b /></div>)}</div>
    </section>
  );
}

export default function Home() {
  const { loja, info, arvore, produtos, marcas, regioes, banners, top, carregandoCatalogo, erroCatalogo, recarregar, popularidade } = useLoja();
  useTitulo(null);
  const zap = linkWhatsApp(info.whatsapp, `Olá! Vim pelo site da ${loja.nome}.`);

  const s = useMemo(() => {
    const livres = produtos.filter((p) => p.disponivel);
    const porRank = top.length ? [...livres].filter((p) => popularidade(p.id) !== Infinity).sort((a, b) => popularidade(a.id) - popularidade(b.id)) : [];
    return {
      mais: (porRank.length >= 4 ? porRank : [...porRank, ...livres.filter((p) => p.destaque && !porRank.includes(p))]).slice(0, 12),
      ofertas: livres.filter(emPromocao).slice(0, 12),
      novidades: [...livres].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 12),
      recomendados: livres.filter((p) => p.destaque).slice(0, 12),
    };
  }, [produtos, top, popularidade]);
  const granel = arvore.find((c) => /quilo|granel/.test(c.slug));

  return (
    <>
      <div className="container"><Hero loja={loja} info={info} /></div>
      <div className="container"><Diferenciais /></div>
      {banners.length > 0 && <div className="container"><Banners banners={banners} /></div>}
      <div className="container">
        <Categorias arvore={arvore} />
        {carregandoCatalogo ? <section className="secao"><GradeSkeleton n={4} /></section>
          : erroCatalogo ? <Erro texto="Não foi possível carregar os produtos agora." tentar={recarregar} />
          : produtos.length === 0 ? <VitrineEmPreparo zap={zap} />
          : (<>
            <Vitrine id="h-mais" titulo="Mais vendidos" icone={Flame} tom="laranja" subtitulo="Os favoritos de quem compra com a gente." produtos={s.mais} link="/produtos?ordem=populares" />
            <Promocoes temOfertas={s.ofertas.length > 0} granel={granel?.slug} />
            <Vitrine id="h-ofertas" titulo="Ofertas especiais" icone={BadgePercent} tom="vermelho" produtos={s.ofertas} link="/produtos?promo=1" />
            <Vitrine id="h-novos" titulo="Novidades" icone={Sparkles} tom="azul" subtitulo="Acabaram de chegar na loja." produtos={s.novidades} link="/produtos?ordem=novidades" />
            <Vitrine id="h-rec" titulo="Recomendados para você" icone={Star} tom="amarelo" produtos={s.recomendados} link="/produtos?destaque=1" />
          </>)}
        {produtos.length === 0 && !carregandoCatalogo && <Promocoes temOfertas={false} granel={granel?.slug} />}

        {marcas.length > 0 && (
          <section className="secao" aria-labelledby="h-marcas">
            <div className="secao-topo"><div><h2 id="h-marcas">Marcas que você encontra aqui</h2></div><Link to="/produtos" className="ver-todos">Ver produtos <ArrowRight size={16} aria-hidden /></Link></div>
            <div className="marcas">{marcas.map((m) => (
              <Link key={m.id} to={`/produtos?marca=${m.slug}`} className="marca-card">{m.logo_url ? <img src={m.logo_url} alt={m.nome} loading="lazy" /> : <span>{m.nome}</span>}</Link>))}</div>
          </section>)}

        <section className="secao entrega-home" aria-labelledby="h-entrega">
          <div className="entrega-txt">
            <h2 id="h-entrega"><MapPin size={22} aria-hidden /> Onde a gente entrega</h2>
            <p className="secao-sub">Confira as cidades atendidas e os dias de entrega de cada uma.</p>
            {zap && <a href={zap} className="btn btn-zap" target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden /> Tirar dúvidas no WhatsApp</a>}
          </div>
          {regioes.length === 0 ? <p className="texto-suave">As regiões de entrega serão informadas em breve.</p> : (
            <ul className="regioes">{regioes.map((r) => (
              <li key={r.id}><strong>{r.nome}</strong><span>{r.janela_entrega || `Em até ${r.prazo_min} min`}</span><em className={Number(r.taxa) === 0 ? 'gratis' : ''}>{Number(r.taxa) === 0 ? 'Grátis' : moeda(r.taxa)}</em></li>))}</ul>)}
        </section>
      </div>
    </>
  );
}
