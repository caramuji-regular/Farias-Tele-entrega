import { Link } from 'react-router-dom';
import { ArrowRight, BadgePercent, Scale } from 'lucide-react';
import { SeloFarias } from '../ui/Logo';

// Faixa de promoções. Textos não prometem descontos ou condições: apontam para o que a loja cadastrar.
export default function Promocoes({ temOfertas, granel }) {
  return (
    <section className="promos" aria-label="Promoções e ofertas">
      <Link to="/produtos?promo=1" className="promo promo-ofertas">
        <span className="promo-tag"><BadgePercent size={16} aria-hidden /> Ofertas e combos</span>
        <h3>Ofertas especiais da semana</h3>
        <p>{temOfertas ? 'Preços promocionais selecionados em rações, petiscos e acessórios.' : 'As próximas ofertas e combos aparecem aqui assim que forem publicadas.'}</p>
        <span className="promo-cta">{temOfertas ? 'Ver ofertas' : 'Ver produtos'} <ArrowRight size={18} aria-hidden /></span>
        <span className="promo-deco" aria-hidden><SeloFarias tamanho={120} /></span>
      </Link>
      <Link to={granel ? `/produtos?categoria=${granel}` : '/produtos?venda=fracionado'} className="promo promo-granel">
        <span className="promo-tag"><Scale size={16} aria-hidden /> Rações por quilo</span>
        <h3>Compre só o que precisa</h3>
        <p>Escolha a quantidade em quilos e veja o valor na hora, antes de fechar o pedido.</p>
        <span className="promo-cta">Ver rações a granel <ArrowRight size={18} aria-hidden /></span>
        <span className="promo-balanca" aria-hidden>kg</span>
      </Link>
    </section>
  );
}
