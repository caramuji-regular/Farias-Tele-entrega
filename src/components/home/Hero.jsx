import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Scale, Truck } from 'lucide-react';
import IlustracaoHero from './IlustracaoHero';
import { linkWhatsApp } from '../../integrations/whatsapp';

export default function Hero({ loja, info }) {
  const zap = linkWhatsApp(info.whatsapp, `Olá! Vim pelo site da ${loja.nome}.`);
  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <div className="hero-padrao" aria-hidden />
      <div className="hero-in">
        <div className="hero-txt">
          <span className="hero-kicker"><Truck size={16} aria-hidden /> Tele-entrega de rações e produtos pet</span>
          <h1 id="hero-titulo">{info.hero_titulo || <>Seu pet merece o melhor. <em>A gente entrega!</em></>}</h1>
          <p>{info.hero_subtitulo || 'Encontre as melhores marcas de alimentação e cuidados para seu companheiro.'}</p>
          <div className="hero-acoes">
            <Link to="/produtos" className="btn btn-destaque btn-gd">COMPRAR AGORA <ArrowRight size={20} aria-hidden /></Link>
            {zap && <a href={zap} target="_blank" rel="noreferrer" className="btn btn-vidro btn-gd"><MessageCircle size={20} aria-hidden /> Pedir pelo WhatsApp</a>}
          </div>
          <ul className="hero-pontos">
            <li><Scale size={18} aria-hidden /> Ração a granel, por quilo</li>
            <li><Truck size={18} aria-hidden /> Entrega na sua porta</li>
          </ul>
        </div>
        <div className="hero-arte">
          {info.hero_imagem_url ? <img src={info.hero_imagem_url} alt="" className="hero-foto" fetchpriority="high" /> : <IlustracaoHero />}
        </div>
      </div>
    </section>
  );
}
