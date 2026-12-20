import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, ShoppingCart } from 'lucide-react';
import { useCarrinho } from '../../context/CarrinhoContext';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { moeda } from '../../lib/format';
import { emPromocao } from '../../lib/preco';
import { BarraFreteGratis, LinhaCarrinho } from '../../components/layout/CarrinhoGaveta';
import Vitrine from '../../components/produto/Vitrine';
import { Vazio } from '../../components/ui/Estados';
import { useConfirmar } from '../../components/ui/Confirmar';

export default function Carrinho() {
  useTitulo('Carrinho');
  const { itens, subtotal, economia, limpar, temIndisponivel } = useCarrinho();
  const { produtos, info } = useLoja();
  const confirmar = useConfirmar();
  const sugestoes = produtos.filter((p) => p.disponivel && !itens.some((i) => i.produto_id === p.id) && (emPromocao(p) || p.destaque)).slice(0, 10);
  const minimo = Number(info.pedido_minimo || 0);

  if (!itens.length) return (
    <div className="container pagina-estreita">
      <Vazio icone={ShoppingCart} titulo="Seu carrinho está vazio" texto="Navegue pelas categorias e adicione os produtos do seu pet."><Link to="/produtos" className="btn btn-primario">Ver produtos</Link></Vazio>
      <Vitrine id="h-sug" titulo="Sugestões para você" produtos={sugestoes} link="/produtos" />
    </div>);

  return (
    <div className="container carrinho-pg">
      <header className="pg-cabecalho"><h1>Meu carrinho</h1><span className="texto-suave">{itens.length} {itens.length === 1 ? 'item' : 'itens'}</span></header>
      <div className="carrinho-grade">
        <section className="cartao carrinho-itens">
          <BarraFreteGratis subtotal={subtotal} />
          {itens.map((i) => <LinhaCarrinho key={i.id} item={i} />)}
          <div className="carrinho-acoes">
            <Link to="/produtos" className="link-voltar"><ArrowLeft size={16} aria-hidden /> Continuar comprando</Link>
            <button className="link-limpar" onClick={async () => (await confirmar({ titulo: 'Esvaziar carrinho', texto: 'Remover todos os itens do carrinho?', acao: 'Esvaziar', perigo: true })) && limpar()}>Esvaziar carrinho</button>
          </div>
        </section>
        <aside className="cartao resumo">
          <h2>Resumo do pedido</h2>
          <div className="resumo-linha"><span>Produtos</span><span>{moeda(subtotal + economia)}</span></div>
          {economia > 0 && <div className="resumo-linha economia"><span>Descontos de ofertas</span><span>− {moeda(economia)}</span></div>}
          <div className="resumo-linha"><span>Entrega</span><span className="texto-suave">calculada no próximo passo</span></div>
          <div className="resumo-linha total"><span>Subtotal</span><strong>{moeda(subtotal)}</strong></div>
          {minimo > 0 && subtotal < minimo && <p className="aviso-box">O pedido mínimo é {moeda(minimo)}. Faltam {moeda(minimo - subtotal)}.</p>}
          {temIndisponivel && <p className="aviso-box erro">Remova os itens indisponíveis para continuar.</p>}
          <Link to="/checkout" className={`btn btn-primario btn-gd btn-bloco${temIndisponivel ? ' desativado' : ''}`} aria-disabled={temIndisponivel}>Continuar para a entrega</Link>
          <p className="seguro"><ShieldCheck size={16} aria-hidden /> Você confirma tudo antes de enviar. Pagamento na entrega ou combinado com a loja.</p>
        </aside>
      </div>
      <Vitrine id="h-sug" titulo="Aproveite também" produtos={sugestoes} link="/produtos?promo=1" />
    </div>
  );
}
