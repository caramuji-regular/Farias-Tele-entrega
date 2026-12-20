import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Boxes, ExternalLink, Image, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, Tag, Truck, Users, X, FolderTree } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ErroBoundary from '../../components/ui/ErroBoundary';
import { Spinner } from '../../components/ui/Estados';
import Logo from '../../components/ui/Logo';
import { useTitulo } from '../../hooks/useTitulo';

const MENU = [
  ['Visão geral', [['/admin', 'Painel', LayoutDashboard, true], ['/admin/pedidos', 'Pedidos', ShoppingBag], ['/admin/relatorios', 'Relatórios', BarChart3]]],
  ['Catálogo', [['/admin/produtos', 'Produtos', Package], ['/admin/categorias', 'Categorias', FolderTree], ['/admin/marcas', 'Marcas', Tag], ['/admin/estoque', 'Estoque', Boxes]]],
  ['Loja', [['/admin/clientes', 'Clientes', Users], ['/admin/entregas', 'Entregas e cupons', Truck], ['/admin/banners', 'Banners', Image], ['/admin/configuracoes', 'Configurações', Settings]]],
];

export default function AdminLayout() {
  const auth = useAuth();
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);
  useTitulo('Painel administrativo');
  useEffect(() => setAberto(false), [pathname]);

  if (auth.carregando) return <div className="tela-cheia"><Spinner rotulo="Verificando acesso…" /></div>;
  if (!auth.sessao) return <Navigate to="/admin/login" replace state={{ de: pathname }} />;
  if (!auth.perfil || !auth.loja) return (
    <div className="tela-cheia"><div className="cartao adm-sem-loja">
      <h1>Acesso sem loja vinculada</h1>
      <p>Seu usuário existe, mas ainda não está vinculado a uma loja. Peça ao responsável técnico para vincular o usuário (tabela <code>usuarios</code>, veja o README).</p>
      <button className="btn btn-sec" onClick={auth.sair}>Sair</button>
    </div></div>);

  return (
    <div className={`adm${aberto ? ' menu-aberto' : ''}`}>
      <aside className="adm-lateral">
        <div className="adm-marca"><Logo nome={auth.loja.nome} claro /><button className="icone-bt adm-fechar" onClick={() => setAberto(false)} aria-label="Fechar menu"><X size={20} /></button></div>
        <nav aria-label="Painel">
          {MENU.map(([grupo, itens]) => (
            <div key={grupo} className="adm-grupo">
              <span>{grupo}</span>
              {itens.map(([to, r, I, end]) => <NavLink key={to} to={to} end={end}><I size={18} aria-hidden /> {r}</NavLink>)}
            </div>))}
        </nav>
        <div className="adm-usuario">
          <span className="adm-avatar">{(auth.perfil.nome || auth.sessao.user.email || '?')[0].toUpperCase()}</span>
          <span className="adm-usuario-txt"><b>{auth.perfil.nome || 'Equipe'}</b><small>{auth.perfil.papel === 'admin' ? 'Administrador' : 'Gerente'}</small></span>
          <button className="icone-bt" onClick={auth.sair} aria-label="Sair" title="Sair"><LogOut size={18} /></button>
        </div>
      </aside>
      <div className="adm-veu" onClick={() => setAberto(false)} aria-hidden />
      <div className="adm-principal">
        <header className="adm-barra">
          <button className="icone-bt adm-hamb" onClick={() => setAberto(true)} aria-label="Abrir menu"><Menu size={22} /></button>
          <span className="adm-barra-loja">{auth.loja.nome}</span>
          <Link to="/" target="_blank" className="btn btn-sec btn-pq"><ExternalLink size={16} aria-hidden /> Ver loja</Link>
        </header>
        <main className="adm-conteudo"><ErroBoundary key={pathname}><Outlet /></ErroBoundary></main>
      </div>
    </div>
  );
}
