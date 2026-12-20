import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLoja } from '../context/LojaContext';
import { CarrinhoProvider } from '../context/CarrinhoContext';
import Cabecalho from '../components/layout/Cabecalho';
import Rodape from '../components/layout/Rodape';
import NavMobile from '../components/layout/NavMobile';
import BuscaMobile from '../components/layout/BuscaMobile';
import CarrinhoGaveta from '../components/layout/CarrinhoGaveta';
import ErroBoundary from '../components/ui/ErroBoundary';
import { Erro, Spinner } from '../components/ui/Estados';
import { SeloFarias } from '../components/ui/Logo';

function RolarAoTopo() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

export default function LojaLayout() {
  const { carregando, erro, loja } = useLoja();
  const [busca, setBusca] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setBusca(false), [pathname]);

  if (carregando) return <div className="tela-cheia"><SeloFarias tamanho={56} /><Spinner rotulo="Abrindo a loja…" /></div>;
  if (erro) return <div className="tela-cheia"><Erro texto="Não foi possível abrir a loja agora. Verifique sua conexão." tentar={() => window.location.reload()} /></div>;
  if (!loja) return <div className="tela-cheia"><Erro texto="Loja não encontrada. Confira a configuração VITE_LOJA_SLUG." /></div>;

  return (
    <CarrinhoProvider slug={loja.slug}>
      <RolarAoTopo />
      <a href="#conteudo" className="pular">Pular para o conteúdo</a>
      <Cabecalho />
      <main id="conteudo" className="loja-main"><ErroBoundary key={pathname}><Outlet /></ErroBoundary></main>
      <Rodape />
      <NavMobile abrirBusca={() => setBusca(true)} />
      <BuscaMobile aberto={busca} fechar={() => setBusca(false)} />
      <CarrinhoGaveta />
    </CarrinhoProvider>
  );
}
