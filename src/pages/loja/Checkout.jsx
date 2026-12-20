import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Bike, Lock, MessageCircle, Store, Tag } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useCarrinho } from '../../context/CarrinhoContext';
import { useTitulo } from '../../hooks/useTitulo';
import { useArmazenado } from '../../hooks/useArmazenado';
import { criarPedido, validarCupom } from '../../services/pedidoService';
import { listarFormasPagamento } from '../../services/catalogoService';
import { mensagemPedido, soDigitos } from '../../integrations/whatsapp';
import { INSTRUCOES } from '../../integrations/pagamentos';
import { mensagemErro } from '../../lib/erros';
import { FORMAS } from '../../lib/status';
import { dec, kg, moeda, telefone, totalLinha } from '../../lib/format';
import Campo from '../../components/ui/Campo';
import ImagemProduto from '../../components/produto/ImagemProduto';
import { Erro, Spinner } from '../../components/ui/Estados';

const VAZIO = { nome: '', telefone: '', tipo: 'entrega', regiao_id: '', rua: '', numero: '', bairro: '', complemento: '', referencia: '' };

// Chave de idempotência: clicar duas vezes ou recarregar não cria pedido duplicado.
function chaveDoPedido(slug) {
  const k = `farias:chave:${slug}`;
  try { let v = sessionStorage.getItem(k); if (!v) { v = crypto.randomUUID(); sessionStorage.setItem(k, v); } return v; } catch { return crypto.randomUUID(); }
}

function validar(f, { forma, troco, total, minimo, subtotal }) {
  const e = {};
  if (f.nome.trim().length < 3) e.nome = 'Informe seu nome completo.';
  const tel = soDigitos(f.telefone);
  if (tel.length < 10 || tel.length > 11) e.telefone = 'Informe o telefone com DDD.';
  if (f.tipo === 'entrega') {
    if (!f.regiao_id) e.regiao_id = 'Escolha a cidade de entrega.';
    if (!f.rua.trim()) e.rua = 'Informe a rua.';
    if (!f.numero.trim()) e.numero = 'Informe o número.';
    if (!f.bairro.trim()) e.bairro = 'Informe o bairro.';
  }
  if (!forma) e.forma = 'Escolha como vai pagar.';
  if (forma === 'dinheiro_entrega' && troco !== '') { const t = dec(troco); if (!Number.isFinite(t) || t < total) e.troco = 'O troco deve ser maior ou igual ao total.'; }
  if (minimo > 0 && subtotal < minimo) e.pedido = `O pedido mínimo é ${moeda(minimo)}.`;
  return e;
}

export default function Checkout() {
  useTitulo('Finalizar pedido');
  const { loja, info, regioes } = useLoja();
  const nav = useNavigate();
  const { itens, validos, subtotal, limpar, temIndisponivel } = useCarrinho();
  const [salvo, setSalvo] = useArmazenado('farias:cliente', null);
  const [lembrar, setLembrar] = useState(true);
  const [f, setF] = useState(() => ({ ...VAZIO, ...(salvo || {}) }));
  const [formas, setFormas] = useState({ carregando: true, erro: null, lista: [] });
  const [forma, setForma] = useState('');
  const [troco, setTroco] = useState('');
  const [obs, setObs] = useState('');
  const [cupomTxt, setCupomTxt] = useState('');
  const [cupom, setCupom] = useState(null);
  const [cupomMsg, setCupomMsg] = useState(null);
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState(null);

  useEffect(() => {
    listarFormasPagamento(loja.id).then((l) => setFormas({ carregando: false, erro: null, lista: l.filter((x) => x !== 'online') }))
      .catch((erro) => setFormas({ carregando: false, erro, lista: [] }));
  }, [loja.id]);
  useEffect(() => { if (f.regiao_id && !regioes.some((r) => r.id === f.regiao_id)) setF((x) => ({ ...x, regiao_id: '' })); }, [regioes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setCupom(null); setCupomMsg(null); }, [subtotal]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: k === 'telefone' ? telefone(e.target.value) : e.target.value }));
  const regiao = regioes.find((r) => r.id === f.regiao_id);
  const minimo = Number(info.pedido_minimo || 0);
  const { taxa, desconto, total } = useMemo(() => {
    let t = f.tipo === 'entrega' && regiao ? Number(regiao.taxa) : 0;
    const gratis = regiao?.entrega_gratis_acima ?? info.entrega_gratis_acima;
    if (t > 0 && gratis != null && subtotal >= Number(gratis)) t = 0;
    const d = cupom ? Math.min(cupom.desconto, subtotal) : 0;
    return { taxa: t, desconto: d, total: Math.round((subtotal - d + t) * 100) / 100 };
  }, [f.tipo, regiao, info.entrega_gratis_acima, subtotal, cupom]);
  const erros = validar(f, { forma, troco, total, minimo, subtotal });
  const err = (k) => (tentou ? erros[k] : undefined);

  if (!itens.length) return <Navigate to="/carrinho" replace />;
  if (temIndisponivel) return <div className="container pagina-estreita"><Erro texto="Há itens indisponíveis no carrinho. Remova-os para finalizar." /><p style={{ textAlign: 'center' }}><Link to="/carrinho" className="btn btn-primario">Voltar ao carrinho</Link></p></div>;

  async function aplicarCupom() {
    setCupomMsg(null);
    if (!cupomTxt.trim()) return;
    try {
      const r = await validarCupom(loja.slug, cupomTxt.trim(), subtotal);
      setCupom({ codigo: r.codigo, desconto: Number(r.desconto) });
      setCupomMsg({ ok: true, texto: `Cupom ${r.codigo} aplicado: − ${moeda(r.desconto)}` });
    } catch (e) { setCupom(null); setCupomMsg({ ok: false, texto: mensagemErro(e) }); }
  }

  async function confirmar(ev) {
    ev.preventDefault();
    setTentou(true); setErroEnvio(null);
    if (Object.keys(erros).length) {
      document.querySelector('.campo-erro input, .campo-erro select, [data-erro="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setEnviando(true);
    const entrega = f.tipo === 'entrega'
      ? { tipo: 'entrega', bairro_id: f.regiao_id, rua: f.rua.trim(), numero: f.numero.trim(), bairro: f.bairro.trim(), complemento: f.complemento.trim(), referencia: f.referencia.trim(), observacoes: obs.trim() }
      : { tipo: 'retirada', observacoes: obs.trim() };
    const trocoNum = forma === 'dinheiro_entrega' && troco !== '' ? dec(troco) : null;
    try {
      const r = await criarPedido({
        slug: loja.slug, chave: chaveDoPedido(loja.slug), cliente: { nome: f.nome.trim(), telefone: soDigitos(f.telefone) },
        entrega, itens: validos.map((i) => ({ produto_id: i.produto_id, variacao_id: i.variacao_id, quantidade: i.quantidade })),
        pagamento: { forma, troco_para: trocoNum }, cupom: cupom?.codigo,
      });
      const resumo = {
        numero: r.numero, total: Number(r.total), forma, tipo: f.tipo, previsao: regiao?.janela_entrega || null, telefone: soDigitos(f.telefone),
        mensagem: mensagemPedido({
          lojaNome: loja.nome, numero: r.numero, cliente: { nome: f.nome.trim(), telefone: f.telefone },
          entrega: { ...entrega, cidade: regiao?.nome }, itens: validos.map((i) => ({ ...i, nome: i.rotulo ? `${i.nome} ${i.rotulo}` : i.nome, total: totalLinha(i.preco_unitario, i.quantidade) })),
          subtotal, desconto: Number(r.desconto || 0), taxa: Number(r.taxa_entrega || 0), total: Number(r.total), forma, troco: trocoNum, observacoes: obs.trim(),
        }),
      };
      try { sessionStorage.setItem(`farias:ultimoPedido:${loja.slug}`, JSON.stringify(resumo)); sessionStorage.removeItem(`farias:chave:${loja.slug}`); } catch { /* sem storage */ }
      setSalvo(lembrar ? { nome: f.nome, telefone: f.telefone, tipo: f.tipo, regiao_id: f.regiao_id, rua: f.rua, numero: f.numero, bairro: f.bairro, complemento: f.complemento, referencia: f.referencia } : null);
      try {
        const meus = JSON.parse(localStorage.getItem('farias:pedidos') || '[]');
        localStorage.setItem('farias:pedidos', JSON.stringify([{ numero: r.numero, total: Number(r.total), data: new Date().toISOString() }, ...meus.filter((m) => m.numero !== r.numero)].slice(0, 10)));
      } catch { /* sem storage */ }
      limpar();
      nav('/pedido-confirmado', { replace: true });
    } catch (e) { setErroEnvio(mensagemErro(e)); setEnviando(false); }
  }

  return (
    <div className="container checkout-pg">
      <header className="pg-cabecalho"><h1>Finalizar pedido</h1><span className="seguro"><Lock size={16} aria-hidden /> Seus dados são usados apenas para entregar o pedido</span></header>
      <form className="checkout-grade" onSubmit={confirmar} noValidate>
        <div className="checkout-passos">
          <fieldset className="cartao passo"><legend><b>1</b> Seus dados</legend>
            <div className="grade-2">
              <Campo rotulo="Nome completo" erro={err('nome')}>{(a) => <input {...a} value={f.nome} onChange={set('nome')} autoComplete="name" />}</Campo>
              <Campo rotulo="Telefone / WhatsApp" erro={err('telefone')} ajuda="Usamos para confirmar o pedido.">{(a) => <input {...a} type="tel" inputMode="tel" autoComplete="tel" placeholder="(54) 99999-0000" value={f.telefone} onChange={set('telefone')} />}</Campo>
            </div>
          </fieldset>

          <fieldset className="cartao passo"><legend><b>2</b> Forma de entrega</legend>
            <div className="opcoes-entrega" role="radiogroup" aria-label="Forma de entrega">
              {[['entrega', Bike, 'Tele-entrega', 'Receba no seu endereço'], ['retirada', Store, 'Retirar na loja', info.endereco ? info.endereco.split('\n')[0] : 'Sem taxa de entrega']].map(([v, I, t, d]) => (
                <button type="button" key={v} role="radio" aria-checked={f.tipo === v} className={`opcao-card${f.tipo === v ? ' ativa' : ''}`} onClick={() => setF((x) => ({ ...x, tipo: v }))}>
                  <I size={22} aria-hidden /><span><strong>{t}</strong><small>{d}</small></span>
                </button>))}
            </div>
            {f.tipo === 'entrega' && (
              <div className="endereco">
                <Campo rotulo="Cidade" erro={err('regiao_id')} ajuda={regiao?.janela_entrega ? `Entregas: ${regiao.janela_entrega}` : undefined}>
                  {(a) => <select {...a} value={f.regiao_id} onChange={set('regiao_id')}><option value="">Escolha a cidade…</option>
                    {regioes.map((r) => <option key={r.id} value={r.id}>{r.nome} — {Number(r.taxa) === 0 ? 'entrega grátis' : moeda(r.taxa)}</option>)}</select>}
                </Campo>
                {regioes.length === 0 && <p className="aviso-box">A loja ainda não cadastrou as cidades de entrega. Escolha retirar na loja ou fale pelo WhatsApp.</p>}
                <div className="grade-rua">
                  <Campo rotulo="Rua / avenida" erro={err('rua')}>{(a) => <input {...a} value={f.rua} onChange={set('rua')} autoComplete="address-line1" />}</Campo>
                  <Campo rotulo="Número" erro={err('numero')}>{(a) => <input {...a} value={f.numero} onChange={set('numero')} inputMode="numeric" />}</Campo>
                </div>
                <div className="grade-2">
                  <Campo rotulo="Bairro" erro={err('bairro')}>{(a) => <input {...a} value={f.bairro} onChange={set('bairro')} />}</Campo>
                  <Campo rotulo="Complemento" opcional>{(a) => <input {...a} value={f.complemento} onChange={set('complemento')} placeholder="Apto, bloco, casa…" />}</Campo>
                </div>
                <Campo rotulo="Ponto de referência" opcional>{(a) => <input {...a} value={f.referencia} onChange={set('referencia')} />}</Campo>
              </div>)}
            <Campo rotulo="Observações" opcional ajuda="Ex.: deixar na portaria, melhor horário, etc.">{(a) => <textarea {...a} rows="2" maxLength="500" value={obs} onChange={(e) => setObs(e.target.value)} />}</Campo>
          </fieldset>

          <fieldset className="cartao passo"><legend><b>3</b> Pagamento</legend>
            {formas.carregando ? <Spinner rotulo="Carregando formas de pagamento…" /> : formas.erro ? <Erro texto="Não foi possível carregar as formas de pagamento." /> : (
              <div className="opcoes-pag" role="radiogroup" aria-label="Forma de pagamento" data-erro={!!err('forma')}>
                {formas.lista.map((v) => (
                  <button type="button" key={v} role="radio" aria-checked={forma === v} className={`opcao-card${forma === v ? ' ativa' : ''}`} onClick={() => setForma(v)}>
                    <span><strong>{FORMAS[v]}</strong><small>{INSTRUCOES[v]}</small></span>
                  </button>))}
              </div>)}
            {err('forma') && <span className="campo-msg-erro" role="alert">{err('forma')}</span>}
            {forma === 'dinheiro_entrega' && <Campo rotulo="Troco para quanto?" opcional erro={err('troco')}>{(a) => <input {...a} inputMode="decimal" placeholder="Ex.: 100" value={troco} onChange={(e) => setTroco(e.target.value)} />}</Campo>}
            <p className="texto-suave">Nenhum pagamento é cobrado pelo site. A loja confirma o pedido e o pagamento é feito na entrega/retirada ou combinado pelo WhatsApp.</p>
          </fieldset>
        </div>

        <aside className="cartao resumo checkout-resumo" aria-label="Resumo do pedido">
          <h2>Resumo da compra</h2>
          <ul className="resumo-itens">{validos.map((i) => (
            <li key={i.id}><ImagemProduto src={i.imagem} alt="" tamanho="sm" /><span><b>{i.nome}{i.rotulo ? ` ${i.rotulo}` : ''}</b><small>{i.tipo_venda === 'fracionado' ? kg(i.quantidade) : `${i.quantidade} un.`}</small></span><strong>{moeda(totalLinha(i.preco_unitario, i.quantidade))}</strong></li>))}</ul>
          <div className="cupom">
            <label htmlFor="cupom"><Tag size={16} aria-hidden /> Cupom de desconto</label>
            <div className="cupom-linha"><input id="cupom" value={cupomTxt} onChange={(e) => setCupomTxt(e.target.value.toUpperCase())} placeholder="Digite o código" />
              <button type="button" className="btn btn-sec" onClick={aplicarCupom} disabled={!cupomTxt.trim()}>Aplicar</button></div>
            {cupomMsg && <span role="status" className={cupomMsg.ok ? 'campo-msg-ok' : 'campo-msg-erro'}>{cupomMsg.texto}</span>}
          </div>
          <div className="resumo-linha"><span>Subtotal</span><span>{moeda(subtotal)}</span></div>
          {desconto > 0 && <div className="resumo-linha economia"><span>Desconto ({cupom.codigo})</span><span>− {moeda(desconto)}</span></div>}
          <div className="resumo-linha"><span>Entrega</span><span>{f.tipo === 'retirada' ? 'Grátis (retirada)' : !regiao ? 'Escolha a cidade' : taxa === 0 ? 'Grátis' : moeda(taxa)}</span></div>
          <div className="resumo-linha total"><span>Total</span><strong>{moeda(total)}</strong></div>
          {tentou && erros.pedido && <p className="aviso-box erro" role="alert">{erros.pedido}</p>}
          {erroEnvio && <p className="aviso-box erro" role="alert">{erroEnvio}</p>}
          <label className="check"><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} /> Lembrar meus dados neste aparelho</label>
          <button className="btn btn-primario btn-gd btn-bloco" type="submit" disabled={enviando}>{enviando ? <><span className="spinner spinner-claro" aria-hidden /> Enviando pedido…</> : 'Confirmar pedido'}</button>
          <p className="seguro"><MessageCircle size={16} aria-hidden /> Depois de confirmar, você pode enviar o pedido para a loja pelo WhatsApp.</p>
          <p className="texto-suave termos-aceite">Ao confirmar, você concorda com os <Link to="/termos">termos de uso</Link> e a <Link to="/privacidade">política de privacidade</Link>.</p>
        </aside>
      </form>
    </div>
  );
}
