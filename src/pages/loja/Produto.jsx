import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronRight, CircleCheck, CircleX, MessageCircle, ShoppingCart, Store, Truck, Zap } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { itemDoProduto, useCarrinho } from '../../context/CarrinhoContext';
import { useToast } from '../../context/ToastContext';
import { useTitulo } from '../../hooks/useTitulo';
import { obterProduto } from '../../services/catalogoService';
import { kg, moeda, totalLinha } from '../../lib/format';
import { precoKg, precoVariacao, UNIDADES } from '../../lib/preco';
import { visualCategoria } from '../../lib/categorias';
import { linkWhatsApp } from '../../integrations/whatsapp';
import ImagemProduto from '../../components/produto/ImagemProduto';
import Preco from '../../components/produto/Preco';
import Vitrine from '../../components/produto/Vitrine';
import Quantidade from '../../components/ui/Quantidade';
import { Erro, Skeleton, Vazio } from '../../components/ui/Estados';

function Galeria({ fotos, nome, Icone }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(null);
  useEffect(() => setI(0), [fotos]);
  if (!fotos.length) return <div className="galeria"><div className="galeria-principal"><ImagemProduto alt={nome} Icone={Icone} tamanho="lg" /></div></div>;
  const mover = (e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); };
  return (
    <div className="galeria">
      <div className={`galeria-principal${zoom ? ' com-zoom' : ''}`} onMouseMove={mover} onMouseLeave={() => setZoom(null)}>
        <img src={fotos[i]} alt={`${nome} — foto ${i + 1} de ${fotos.length}`} style={zoom ? { transformOrigin: zoom } : undefined} />
      </div>
      {fotos.length > 1 && (
        <div className="galeria-miniaturas" role="tablist" aria-label="Fotos do produto">
          {fotos.map((f, k) => <button key={f} role="tab" aria-selected={k === i} className={k === i ? 'ativa' : ''} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}><img src={f} alt="" loading="lazy" /></button>)}
        </div>)}
    </div>
  );
}

export default function Produto() {
  const { id } = useParams();
  const nav = useNavigate();
  const { loja, info, produtos, regioes, categoriaPorId, carregandoCatalogo } = useLoja();
  const { adicionar, setAberto } = useCarrinho();
  const { avisar } = useToast();
  const doCatalogo = produtos.find((p) => p.id === id);
  const [s, setS] = useState({ carregando: !doCatalogo, erro: null, p: doCatalogo || null });
  const [variacao, setVariacao] = useState(null);
  const [qtd, setQtd] = useState(1);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (doCatalogo) { setS({ carregando: false, erro: null, p: doCatalogo }); return undefined; }
    if (carregandoCatalogo) return undefined;
    let vivo = true;
    setS({ carregando: true, erro: null, p: null });
    obterProduto(loja.id, id).then((p) => vivo && setS({ carregando: false, erro: null, p })).catch((erro) => vivo && setS({ carregando: false, erro, p: null }));
    return () => { vivo = false; };
  }, [id, doCatalogo, carregandoCatalogo, loja.id]);

  const p = s.p;
  useEffect(() => {
    if (!p) return;
    setVariacao(p.variacoes.find((v) => v.disponivel) || p.variacoes[0] || null);
    setQtd(p.tipo_venda === 'fracionado' ? Number(p.qtd_minima_kg || 1) : 1);
    setOk(false);
  }, [p]);
  useTitulo(p?.nome || 'Produto');

  const relacionados = useMemo(() => {
    if (!p) return [];
    const mesmos = produtos.filter((x) => x.id !== p.id && x.disponivel && ((p.subcategoria_id && x.subcategoria_id === p.subcategoria_id) || x.categoria_id === p.categoria_id));
    const marca = produtos.filter((x) => x.id !== p.id && x.disponivel && x.marca_id && x.marca_id === p.marca_id && !mesmos.includes(x));
    return [...mesmos, ...marca].slice(0, 12);
  }, [p, produtos]);

  if (s.carregando) return <div className="container produto-pg"><div className="produto-grade"><Skeleton className="sk-galeria" /><div className="sk-info"><Skeleton style={{ width: '30%' }} /><Skeleton style={{ width: '80%', height: 34 }} /><Skeleton style={{ width: '50%', height: 40 }} /><Skeleton style={{ width: '100%', height: 120 }} /></div></div></div>;
  if (s.erro) return <div className="container"><Erro texto="Não foi possível carregar o produto." tentar={() => window.location.reload()} /></div>;
  if (!p) return <div className="container"><Vazio titulo="Produto não encontrado" texto="Ele pode ter saído do catálogo."><Link to="/produtos" className="btn btn-primario">Ver produtos</Link></Vazio></div>;

  const frac = p.tipo_venda === 'fracionado';
  const pr = frac ? precoKg(p) : variacao ? precoVariacao(variacao) : null;
  const livre = frac ? p.disponivel : !!variacao?.disponivel;
  const cat = categoriaPorId(p.categoria_id);
  const sub = categoriaPorId(p.subcategoria_id);
  const { Icone } = visualCategoria(cat);
  const fotos = [p.imagem_url, ...(p.galeria || [])].filter(Boolean);
  const total = pr ? totalLinha(pr.atual, qtd) : 0;
  const zap = linkWhatsApp(info.whatsapp, `Olá! Tenho uma dúvida sobre o produto: ${p.nome}`);
  const ficha = [['Marca', p.marca?.nome], ['Categoria', [cat?.nome, sub?.nome].filter(Boolean).join(' › ')], ['Animal', p.animal], ['Idade', p.idade], ['Porte', p.porte], ['Indicação', p.necessidade],
    ['Venda', UNIDADES[p.unidade_venda] || (frac ? UNIDADES.kg : UNIDADES.embalagem)], ['Opções', frac ? `A partir de ${kg(p.qtd_minima_kg)}, de ${kg(p.incremento_kg)} em ${kg(p.incremento_kg)}` : p.variacoes.map((v) => v.rotulo).join(', ')]].filter(([, v]) => v);

  const colocar = () => { adicionar(itemDoProduto(p, variacao, qtd)); setOk(true); };
  const comprar = () => { colocar(); avisar(`${p.nome} adicionado ao carrinho`, { acao: { rotulo: 'Ver carrinho', fn: () => setAberto(true) } }); };
  const comprarAgora = () => { colocar(); nav('/checkout'); };

  return (
    <div className="container produto-pg">
      <nav className="migalhas" aria-label="Você está em">
        <Link to="/">Início</Link><ChevronRight size={14} aria-hidden />
        {cat && <><Link to={`/produtos?categoria=${cat.slug}`}>{cat.nome}</Link><ChevronRight size={14} aria-hidden /></>}
        {sub && <><Link to={`/produtos?categoria=${cat?.slug}&sub=${sub.slug}`}>{sub.nome}</Link><ChevronRight size={14} aria-hidden /></>}
        <span>{p.nome}</span>
      </nav>
      <div className="produto-grade">
        <Galeria fotos={fotos} nome={p.nome} Icone={Icone} />
        <section className="produto-info">
          {p.marca && <Link to={`/produtos?marca=${p.marca.slug}`} className="produto-marca">{p.marca.nome}</Link>}
          <h1>{p.nome}</h1>
          <p className={`disponibilidade ${livre ? 'sim' : 'nao'}`}>{livre ? <><CircleCheck size={18} aria-hidden /> Disponível para entrega</> : <><CircleX size={18} aria-hidden /> Indisponível no momento</>}</p>

          {pr && <Preco {...pr} porKg={frac} tamanho="gd" />}
          {!frac && variacao?.peso_kg > 0 && <p className="texto-suave">{moeda(pr.atual / variacao.peso_kg)} por kg</p>}

          {!frac && p.variacoes.length > 0 && (
            <div className="escolha">
              <h2>{p.unidade_venda === 'unidade' ? 'Opção' : 'Embalagem'}: <b>{variacao?.rotulo}</b></h2>
              <div className="variacoes" role="radiogroup" aria-label="Escolha a opção">
                {p.variacoes.map((v) => { const vp = precoVariacao(v); return (
                  <button key={v.id} role="radio" aria-checked={variacao?.id === v.id} className={`variacao${variacao?.id === v.id ? ' ativa' : ''}${v.disponivel ? '' : ' esgotada'}`}
                    onClick={() => { setVariacao(v); setOk(false); }}>
                    <strong>{v.rotulo}</strong><span>{moeda(vp.atual)}</span>{vp.original && <s>{moeda(vp.original)}</s>}{!v.disponivel && <em>esgotado</em>}
                  </button>); })}
              </div>
            </div>)}

          <div className="compra">
            <div className="compra-qtd">
              <span>{frac ? 'Quantos quilos?' : 'Quantidade'}</span>
              <Quantidade value={qtd} min={frac ? Number(p.qtd_minima_kg) : 1} step={frac ? Number(p.incremento_kg) : 1} onChange={(v) => { setQtd(v); setOk(false); }} rotulo={frac ? 'Quilos' : 'Unidades'} unidade={frac ? 'kg' : undefined} tamanho="gd" />
              {frac && <small className="texto-suave">Mínimo {kg(p.qtd_minima_kg)}, de {kg(p.incremento_kg)} em {kg(p.incremento_kg)}</small>}
            </div>
            <div className="compra-total"><span>Total</span><strong>{moeda(total)}</strong>{pr?.original && <small className="economia-txt">Economia de {moeda(totalLinha(pr.original - pr.atual, qtd))}</small>}</div>
          </div>
          <div className="compra-botoes">
            <button className={`btn btn-primario btn-gd${ok ? ' feito' : ''}`} onClick={comprar} disabled={!livre || !pr}>
              {ok ? <><Check size={20} aria-hidden /> No carrinho</> : <><ShoppingCart size={20} aria-hidden /> Adicionar ao carrinho</>}</button>
            <button className="btn btn-destaque btn-gd" onClick={comprarAgora} disabled={!livre || !pr}><Zap size={20} aria-hidden /> Comprar agora</button>
          </div>

          <div className="entrega-box">
            <h2><Truck size={18} aria-hidden /> Entrega</h2>
            {regioes.length === 0 ? <p className="texto-suave">Consulte as regiões de entrega com a loja.</p> : (
              <ul>{regioes.slice(0, 6).map((r) => <li key={r.id}><span>{r.nome}</span><small>{r.janela_entrega || `até ${r.prazo_min} min`}</small><b className={Number(r.taxa) === 0 ? 'gratis' : ''}>{Number(r.taxa) === 0 ? 'Grátis' : moeda(r.taxa)}</b></li>)}</ul>)}
            <p className="entrega-retirada"><Store size={16} aria-hidden /> Também é possível retirar na loja{info.endereco ? ` (${info.endereco.split('\n')[0]})` : ''}.</p>
            {zap && <a href={zap} target="_blank" rel="noreferrer" className="link-zap"><MessageCircle size={16} aria-hidden /> Dúvidas? Fale com a loja</a>}
          </div>
        </section>
      </div>

      <div className="produto-detalhes">
        <section><h2>Descrição</h2>{p.descricao ? <p className="pre">{p.descricao}</p> : <p className="texto-suave">A descrição deste produto será publicada em breve.</p>}</section>
        <section><h2>Informações</h2><dl className="ficha">{ficha.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      </div>
      <Vitrine id="h-rel" titulo="Produtos relacionados" produtos={relacionados} link={cat ? `/produtos?categoria=${cat.slug}` : '/produtos'} />
    </div>
  );
}
