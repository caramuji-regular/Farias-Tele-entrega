import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useSearchParams } from 'react-router-dom';
import { LOJA_SLUG } from '../config/loja';
import { envOk } from '../config/env';
import { LojaProvider } from '../context/LojaContext';
import { ToastProvider } from '../context/ToastContext';
import { ConfirmarProvider } from '../components/ui/Confirmar';
import { Spinner } from '../components/ui/Estados';
import LojaLayout from './LojaLayout';
import Home from '../pages/loja/Home';
import Catalogo from '../pages/loja/Catalogo';
import Produto from '../pages/loja/Produto';
import Carrinho from '../pages/loja/Carrinho';
import Checkout from '../pages/loja/Checkout';
import PedidoConfirmado from '../pages/loja/PedidoConfirmado';
import Conta from '../pages/loja/Conta';
import { Contato, Documento, NaoEncontrado, Sobre, TodasCategorias } from '../pages/loja/Institucional';

// Painel carregado sob demanda: o cliente da loja não baixa o código administrativo.
const AdminApp = lazy(() => import('../pages/admin/AdminApp'));

function RedirecionaCategoria() {
  const [sp] = useSearchParams();
  return <Navigate to={`/produtos?${sp.toString()}`} replace />;
}

function SemConfiguracao() {
  return (
    <div className="tela-cheia"><div className="erro-bloco"><p><b>Configuração ausente.</b> Crie o arquivo <code>.env</code> com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja <code>.env.example</code>).</p></div></div>
  );
}

export default function App() {
  if (!envOk) return <SemConfiguracao />;
  return (
    <BrowserRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Routes>
            <Route path="/admin/*" element={<Suspense fallback={<div className="tela-cheia"><Spinner rotulo="Abrindo o painel…" /></div>}><AdminApp /></Suspense>} />
            <Route element={<LojaProvider slug={LOJA_SLUG}><Outlet /></LojaProvider>}>
              <Route element={<LojaLayout />}>
                <Route index element={<Home />} />
                <Route path="produtos" element={<Catalogo />} />
                <Route path="busca" element={<RedirecionaCategoria />} />
                <Route path="categorias" element={<TodasCategorias />} />
                <Route path="produto/:id" element={<Produto />} />
                <Route path="carrinho" element={<Carrinho />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="pedido-confirmado" element={<PedidoConfirmado />} />
                <Route path="conta" element={<Conta />} />
                <Route path="acompanhar" element={<Navigate to="/conta" replace />} />
                <Route path="sobre" element={<Sobre />} />
                <Route path="contato" element={<Contato />} />
                <Route path="privacidade" element={<Documento tipo="privacidade" />} />
                <Route path="termos" element={<Documento tipo="termos" />} />
                <Route path="*" element={<NaoEncontrado />} />
              </Route>
            </Route>
          </Routes>
        </ConfirmarProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
