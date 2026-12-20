import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Clock, LayoutGrid, Menu, MessageCircle, ShoppingCart, Truck, UserRound, X } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useCarrinho } from '../../context/CarrinhoContext';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { visualCategoria } from '../../lib/categorias';
import { telefone } from '../../lib/format';
import { useTravaRolagem } from '../../hooks/useTravaRolagem';
import Logo from '../ui/Logo';
import Busca from './Busca';

function MegaMenu({ arvore, fechar }) {
  return (
    <div className="mega" role="menu">
      <div className="container mega-grade">
        {arvore.map((c) => { const { Icone, tom } = visualCategoria(c); return (
          <div className="mega-col" key={c.id}>
            <Link to={`/produtos?categoria=${c.slug}`} className="mega-titulo" onClick={fechar} role="menuitem">
              <span className="mega-ico" data-tom={tom}><Icone size={18} aria-hidden /></span>{c.nome}
            </Link>
            {c.filhas.length > 0 && <ul>{c.filhas.map((f) => <li key={f.id}><Link to={`/produtos?categoria=${c.slug}&sub=${f.slug}`} onClick={fechar} role="menuitem">{f.nome}</Link></li>)}</ul>}
          </div>); })}
        <Link to="/produtos" className="mega-todos" onClick={fechar}>Ver todos os produtos →</Link>
      </div>
    </div>
  );
}

function MenuMobile({ aberto, fechar, arvore, info, zap }) {
  useTravaRolagem(aberto, fechar);
  const [exp, setExp] = useState(null);
  if (!aberto) return null;
  return (
    <div className="menu-mobile-fundo" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <nav className="menu-mobile" aria-label="Menu">
        <header><Logo nome="Farias Tele Rações" /><button className="icone-bt" onClick={fechar} aria-label="Fechar menu"><X size={22} /></button></header>
        <div className="mm-corpo">
          <p className="mm-rotulo">Categorias</p>
          {arvore.map((c) => { const { Icone, tom } = visualCategoria(c); return (
            <div key={c.id} className="mm-cat">
              <div className="mm-linha">
                <Link to={`/produtos?categoria=${c.slug}`} onClick={fechar}><span className="mega-ico" data-tom={tom}><Icone size={18} aria-hidden /></span>{c.nome}</Link>
                {c.filhas.length > 0 && <button className="icone-bt" aria-expanded={exp === c.id} aria-label={`Subcategorias de ${c.nome}`} onClick={() => setExp(exp === c.id ? null : c.id)}><ChevronDown size={18} className={exp === c.id ? 'gira' : ''} /></button>}
              </div>
              {exp === c.id && <ul>{c.filhas.map((f) => <li key={f.id}><Link to={`/produtos?categoria=${c.slug}&sub=${f.slug}`} onClick={fechar}>{f.nome}</Link></li>)}</ul>}
            </div>); })}
          <p className="mm-rotulo">Institucional</p>
          {[['/produtos', 'Todos os produtos'], ['/produtos?promo=1', 'Ofertas'], ['/conta', 'Minha conta e pedidos'], ['/sobre', 'Sobre a Farias'], ['/contato', 'Contato e entregas']].map(([to, r]) => <Link key={to} className="mm-link" to={to} onClick={fechar}>{r}</Link>)}
        </div>
        {(zap || info.horario_funcionamento) && (
          <footer className="mm-rodape">
            {zap && <a className="btn btn-zap" href={zap} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden /> Falar no WhatsApp</a>}
            {info.horario_funcionamento && <p className="pre">{info.horario_funcionamento}</p>}
          </footer>)}
      </nav>
    </div>
  );
}

export default function Cabecalho() {
  const { loja, info, arvore, regioes } = useLoja();
  const { quantidade, setAberto } = useCarrinho();
  const { pathname, search } = useLocation();
  const [mega, setMega] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pulo, setPulo] = useState(false);
  const [compacto, setCompacto] = useState(false);
  const antes = useRef(quantidade);
  const zap = linkWhatsApp(info.whatsapp, `Olá! Vim pelo site da ${loja.nome}.`);
  const gratis = regioes.filter((r) => Number(r.taxa) === 0).map((r) => r.nome);

  useEffect(() => { setMega(false); setMenu(false); }, [pathname, search]);
  useEffect(() => { const f = () => setCompacto(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => {
    if (quantidade > antes.current) { setPulo(true); const t = setTimeout(() => setPulo(false), 450); antes.current = quantidade; return () => clearTimeout(t); }
    antes.current = quantidade; return undefined;
  }, [quantidade]);

  return (
    <>
      <div className="barra-info">
        <div className="container barra-info-in">
          <span><Truck size={15} aria-hidden /> {info.aviso_topo || (gratis.length ? `Tele-entrega grátis para ${gratis.slice(0, 3).join(', ')}${gratis.length > 3 ? ' e região' : ''}` : 'Tele-entrega na sua região')}</span>
          <span className="so-desk">{info.horario_funcionamento && <><Clock size={15} aria-hidden /> {info.horario_funcionamento.split('\n')[0]}</>}</span>
          <span className="barra-info-dir">
            {zap ? <a href={zap} target="_blank" rel="noreferrer"><MessageCircle size={15} aria-hidden /> {info.whatsapp ? telefone(info.whatsapp) : 'WhatsApp'}</a> : <Link to="/contato">Atendimento</Link>}
            <Link to="/conta" className="so-desk">Acompanhar pedido</Link>
          </span>
        </div>
      </div>
      <header className={`cabecalho${compacto ? ' compacto' : ''}`}>
        <div className="container cab-in">
          <button className="icone-bt cab-hamb" onClick={() => setMenu(true)} aria-label="Abrir menu"><Menu size={24} /></button>
          <Link to="/" className="cab-logo" aria-label={`${loja.nome} — página inicial`}><Logo nome={loja.nome} logoUrl={info.logo_url} /></Link>
          <Busca className="cab-busca" />
          <div className="cab-acoes">
            <Link to="/conta" className="cab-acao" aria-label="Minha conta"><UserRound size={22} aria-hidden /><span><small>Olá!</small>Minha conta</span></Link>
            <button className="cab-acao cab-carrinho" onClick={() => setAberto(true)} aria-label={`Abrir carrinho, ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`}>
              <span className="cab-carrinho-ico"><ShoppingCart size={22} aria-hidden />{quantidade > 0 && <b className={`contador${pulo ? ' pulo' : ''}`}>{quantidade}</b>}</span>
              <span><small>Carrinho</small>{quantidade} {quantidade === 1 ? 'item' : 'itens'}</span>
            </button>
          </div>
        </div>
        <nav className="nav-cats" aria-label="Categorias" onMouseLeave={() => setMega(false)}>
          <div className="container nav-cats-in">
            <button className={`nav-todas${mega ? ' ativa' : ''}`} onClick={() => setMega(!mega)} onMouseEnter={() => setMega(true)} aria-expanded={mega} aria-haspopup="menu">
              <LayoutGrid size={18} aria-hidden /> Todas as categorias <ChevronDown size={16} aria-hidden className={mega ? 'gira' : ''} />
            </button>
            <div className="nav-links">
              {arvore.slice(0, 7).map((c) => <NavLink key={c.id} to={`/produtos?categoria=${c.slug}`} className={() => (search.includes(`categoria=${c.slug}`) ? 'ativo' : undefined)} onMouseEnter={() => setMega(false)}>{c.nome}</NavLink>)}
              <NavLink to="/produtos?promo=1" className={() => `nav-ofertas${search.includes('promo=1') ? ' ativo' : ''}`} onMouseEnter={() => setMega(false)}>Ofertas</NavLink>
            </div>
          </div>
          {mega && arvore.length > 0 && <MegaMenu arvore={arvore} fechar={() => setMega(false)} />}
        </nav>
      </header>
      <MenuMobile aberto={menu} fechar={() => setMenu(false)} arvore={arvore} info={info} zap={zap} />
    </>
  );
}
