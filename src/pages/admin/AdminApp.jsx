import { Route, Routes } from 'react-router-dom';
import '../../styles/admin.css';
import { AuthProvider } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import Login from './Login';
import Dashboard from './Dashboard';
import Pedidos from './Pedidos';
import Produtos from './Produtos';
import ProdutoForm from './ProdutoForm';
import Categorias from './Categorias';
import Marcas from './Marcas';
import Estoque from './Estoque';
import Clientes from './Clientes';
import Cadastros from './Cadastros';
import Banners from './Banners';
import Relatorios from './Relatorios';
import Configuracoes from './Configuracoes';

export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="pedidos" element={<Pedidos />} />
          <Route path="produtos" element={<Produtos />} />
          <Route path="produtos/novo" element={<ProdutoForm />} />
          <Route path="produtos/:id" element={<ProdutoForm />} />
          <Route path="categorias" element={<Categorias />} />
          <Route path="marcas" element={<Marcas />} />
          <Route path="estoque" element={<Estoque />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="entregas" element={<Cadastros />} />
          <Route path="banners" element={<Banners />} />
          <Route path="relatorios" element={<Relatorios />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<p className="vazio">Página não encontrada.</p>} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
