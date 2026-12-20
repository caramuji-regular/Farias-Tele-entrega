import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mensagemErro } from '../../lib/erros';
import { useTitulo } from '../../hooks/useTitulo';
import Logo from '../../components/ui/Logo';
import Campo from '../../components/ui/Campo';

export default function Login() {
  useTitulo('Entrar no painel');
  const auth = useAuth();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  if (auth.sessao && !auth.carregando) return <Navigate to={state?.de || '/admin'} replace />;

  async function enviar(e) {
    e.preventDefault();
    if (!email.trim() || !senha) return setErro('Informe e-mail e senha.');
    setEnviando(true); setErro(null);
    const { error } = await auth.entrar(email.trim(), senha);
    setEnviando(false);
    if (error) setErro(mensagemErro(error, 'E-mail ou senha incorretos.'));
    return undefined;
  }
  return (
    <div className="adm-login">
      <div className="adm-login-arte" aria-hidden><Logo nome="Farias Tele Rações" claro /><p>Painel de gestão da loja: produtos, pedidos, estoque e configurações.</p></div>
      <form onSubmit={enviar} className="cartao adm-login-form" noValidate>
        <span className="adm-login-ico"><Lock size={22} aria-hidden /></span>
        <h1>Entrar no painel</h1>
        <p className="texto-suave">Acesso restrito à equipe da loja.</p>
        <Campo rotulo="E-mail">{(a) => <input {...a} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />}</Campo>
        <Campo rotulo="Senha">{(a) => (
          <div className="senha"><input {...a} type={ver ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <button type="button" className="icone-bt" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}>{ver ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>)}
        </Campo>
        {erro && <p className="aviso-box erro" role="alert">{erro}</p>}
        <button className="btn btn-primario btn-gd btn-bloco" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
