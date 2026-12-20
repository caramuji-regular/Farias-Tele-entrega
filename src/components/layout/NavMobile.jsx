import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, Search, ShoppingCart, UserRound } from 'lucide-react';
import { useCarrinho } from '../../context/CarrinhoContext';

// Barra inferior no celular: atalhos ao alcance do polegar.
export default function NavMobile({ abrirBusca }) {
  const { quantidade, setAberto } = useCarrinho();
  const cls = ({ isActive }) => `nm-item${isActive ? ' ativo' : ''}`;
  return (
    <nav className="nav-mobile" aria-label="Atalhos">
      <NavLink to="/" end className={cls}><Home size={22} aria-hidden /><span>Início</span></NavLink>
      <NavLink to="/categorias" className={cls}><LayoutGrid size={22} aria-hidden /><span>Categorias</span></NavLink>
      <button className="nm-item" onClick={abrirBusca}><Search size={22} aria-hidden /><span>Buscar</span></button>
      <button className="nm-item" onClick={() => setAberto(true)} aria-label={`Carrinho, ${quantidade} itens`}>
        <span className="nm-ico"><ShoppingCart size={22} aria-hidden />{quantidade > 0 && <b className="contador">{quantidade}</b>}</span><span>Carrinho</span>
      </button>
      <NavLink to="/conta" className={cls}><UserRound size={22} aria-hidden /><span>Conta</span></NavLink>
    </nav>
  );
}
