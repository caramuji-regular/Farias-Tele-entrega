import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Truck, AlertCircle } from 'lucide-react';
import Modal from '../ui/Modal';
import Quantidade from '../ui/Quantidade';
import ImagemProduto from '../produto/ImagemProduto';
import { useCarrinho } from '../../context/CarrinhoContext';
import { useLoja } from '../../context/LojaContext';
import { moeda, totalLinha } from '../../lib/format';

export function LinhaCarrinho({ item: i, compacto }) {
  const { alterar, remover } = useCarrinho();
  const frac = i.tipo_venda === 'fracionado';
  return (
    <div className={`linha-carrinho${i.indisponivel ? ' indisponivel' : ''}${compacto ? ' compacta' : ''}`}>
      <Link to={`/produto/${i.produto_id}`} className="lc-foto"><ImagemProduto src={i.imagem} alt={i.nome} tamanho="sm" /></Link>
      <div className="lc-info">
        <Link to={`/produto/${i.produto_id}`} className="lc-nome">{i.nome}</Link>
        <span className="lc-meta">{[i.marca, i.rotulo, frac ? `${moeda(i.preco_unitario)}/kg` : `${moeda(i.preco_unitario)} cada`].filter(Boolean).join(' · ')}</span>
        {i.indisponivel ? <span className="lc-aviso"><AlertCircle size={14} aria-hidden /> Indisponível no momento — remova para continuar</span>
          : <Quantidade value={i.quantidade} min={i.min} step={i.passo} onChange={(v) => alterar(i.id, v)} rotulo={`Quantidade de ${i.nome}`} unidade={frac ? 'kg' : undefined} tamanho="pq" />}
      </div>
      <div className="lc-valores">
        {i.preco_original != null && !i.indisponivel && <s>{moeda(totalLinha(i.preco_original, i.quantidade))}</s>}
        <strong>{moeda(totalLinha(i.preco_unitario, i.quantidade))}</strong>
        <button className="icone-bt lc-remover" onClick={() => remover(i.id)} aria-label={`Remover ${i.nome}`}><Trash2 size={18} /></button>
      </div>
    </div>
  );
}

export function BarraFreteGratis({ subtotal }) {
  const { info } = useLoja();
  const alvo = Number(info.entrega_gratis_acima || 0);
  if (!alvo) return null;
  const falta = Math.max(0, alvo - subtotal);
  return (
    <div className="frete-barra">
      <p><Truck size={16} aria-hidden /> {falta > 0 ? <>Faltam <b>{moeda(falta)}</b> para a entrega grátis</> : <b>Você ganhou entrega grátis!</b>}</p>
      <span className="frete-trilho"><i style={{ width: `${Math.min(100, (subtotal / alvo) * 100)}%` }} /></span>
    </div>
  );
}

export default function CarrinhoGaveta() {
  const { itens, aberto, setAberto, subtotal, economia, temIndisponivel } = useCarrinho();
  const fechar = () => setAberto(false);
  return (
    <Modal aberto={aberto} fechar={fechar} lado="direita" largura={440} className="gaveta"
      titulo={<><ShoppingCart size={20} aria-hidden /> Seu carrinho <span className="gaveta-qtd">{itens.length}</span></>}
      rodape={itens.length > 0 && (
        <div className="gaveta-rodape">
          {economia > 0 && <div className="resumo-linha economia"><span>Você economiza</span><span>− {moeda(economia)}</span></div>}
          <div className="resumo-linha total"><span>Subtotal</span><strong>{moeda(subtotal)}</strong></div>
          <small className="texto-suave">Entrega e cupons são calculados na finalização.</small>
          {temIndisponivel && <small className="texto-erro">Remova os itens indisponíveis para finalizar.</small>}
          <Link className={`btn btn-primario btn-gd${temIndisponivel ? ' desativado' : ''}`} to="/checkout" onClick={fechar} aria-disabled={temIndisponivel}>Finalizar pedido</Link>
          <Link className="btn btn-sec" to="/carrinho" onClick={fechar}>Ver carrinho completo</Link>
        </div>)}>
      {itens.length === 0 ? (
        <div className="gaveta-vazia">
          <span className="vazio-ico"><ShoppingCart size={30} aria-hidden /></span>
          <h3>Seu carrinho está vazio</h3>
          <p>Que tal dar uma olhada nas categorias?</p>
          <Link to="/produtos" className="btn btn-primario" onClick={fechar}>Ver produtos</Link>
        </div>
      ) : (<>
        <BarraFreteGratis subtotal={subtotal} />
        {itens.map((i) => <LinhaCarrinho key={i.id} item={i} compacto />)}
      </>)}
    </Modal>
  );
}
