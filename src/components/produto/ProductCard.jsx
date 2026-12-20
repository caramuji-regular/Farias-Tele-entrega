import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingCart } from 'lucide-react';
import ImagemProduto from './ImagemProduto';
import Preco from './Preco';
import { kg, moeda } from '../../lib/format';
import { emPromocao, precoCartao, precoKgReferencia, precoVariacao } from '../../lib/preco';
import { visualCategoria } from '../../lib/categorias';
import { itemDoProduto, useCarrinho } from '../../context/CarrinhoContext';
import { useLoja } from '../../context/LojaContext';
import { useToast } from '../../context/ToastContext';

// Cartão de produto: escolha da embalagem direto no cartão e compra em um toque.
export default function ProductCard({ produto: p, posicao }) {
  const { adicionar, setAberto } = useCarrinho();
  const { categoriaPorId } = useLoja();
  const { avisar } = useToast();
  const frac = p.tipo_venda === 'fracionado';
  const opcoes = frac ? [] : p.variacoes;
  const [sel, setSel] = useState(() => opcoes.find((v) => v.disponivel) || opcoes[0] || null);
  const [feito, setFeito] = useState(false);
  const url = `/produto/${p.id}`;
  const cat = categoriaPorId(p.categoria_id);
  const { Icone } = visualCategoria(cat);
  const preco = frac ? precoCartao(p) : sel ? { ...precoVariacao(sel), porKg: false } : null;
  const livre = frac ? p.disponivel : !!sel?.disponivel;
  const ref = !frac && sel?.peso_kg > 0 ? precoVariacao(sel).atual / Number(sel.peso_kg) : precoKgReferencia(p);
  const promo = emPromocao(p);

  function comprar() {
    adicionar(itemDoProduto(p, sel));
    setFeito(true); setTimeout(() => setFeito(false), 1600);
    avisar(`${p.nome}${sel ? ` ${sel.rotulo}` : ''} adicionado ao carrinho`, { acao: { rotulo: 'Ver carrinho', fn: () => setAberto(true) } });
  }

  return (
    <article className={`card-produto${p.disponivel ? '' : ' esgotado'}`} style={posicao != null ? { '--i': posicao } : undefined}>
      <Link to={url} className="card-foto" aria-label={p.nome} tabIndex={-1}>
        <ImagemProduto src={p.imagem_url} alt={p.nome} Icone={Icone} />
        <div className="card-selos">
          {promo && p.disponivel && <span className="selo selo-oferta">Oferta</span>}
          {p.destaque && <span className="selo selo-destaque">Destaque</span>}
          {frac && <span className="selo selo-kg">A granel</span>}
        </div>
        {!p.disponivel && <span className="card-esgotado">Indisponível</span>}
      </Link>
      <div className="card-info">
        <span className="card-marca">{p.marca?.nome || cat?.nome || '\u00a0'}</span>
        <h3 className="card-nome"><Link to={url}>{p.nome}</Link></h3>
        {frac ? <span className="card-peso">Vendido por kg · mín. {kg(p.qtd_minima_kg || 1)}</span>
          : opcoes.length > 1 ? (
            <div className="card-opcoes" role="radiogroup" aria-label={`Opções de ${p.nome}`}>
              {opcoes.slice(0, 4).map((v) => (
                <button key={v.id} type="button" role="radio" aria-checked={sel?.id === v.id} disabled={!v.disponivel}
                  className={`opcao${sel?.id === v.id ? ' ativa' : ''}`} onClick={() => setSel(v)} title={v.disponivel ? v.rotulo : `${v.rotulo} — indisponível`}>{v.rotulo}</button>))}
              {opcoes.length > 4 && <Link to={url} className="opcao opcao-mais">+{opcoes.length - 4}</Link>}
            </div>)
          : <span className="card-peso">{opcoes[0]?.rotulo || '\u00a0'}</span>}
        <div className="card-base">
          {preco ? <Preco {...preco} /> : <span className="card-peso">Preço em breve</span>}
          {ref != null && Number.isFinite(ref) && <span className="card-ref">{moeda(ref)}/kg</span>}
        </div>
        <button className={`btn btn-carrinho${feito ? ' feito' : ''}`} onClick={comprar} disabled={!livre || !preco}
          aria-label={livre ? `Adicionar ${p.nome}${sel ? ` ${sel.rotulo}` : ''} ao carrinho` : `${p.nome} indisponível`}>
          {feito ? <><Check size={18} aria-hidden /> Adicionado</> : livre ? <><ShoppingCart size={18} aria-hidden /> Adicionar</> : 'Indisponível'}
        </button>
      </div>
    </article>
  );
}
