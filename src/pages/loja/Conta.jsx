import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleCheck, Package, PackageSearch, Trash2, UserRound } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { useArmazenado } from '../../hooks/useArmazenado';
import { consultarPedido } from '../../services/pedidoService';
import { mensagemErro } from '../../lib/erros';
import { ETAPAS_CLIENTE, FORMAS, ordemStatus, rotuloStatus } from '../../lib/status';
import { data, moeda, numero, telefone } from '../../lib/format';
import Campo from '../../components/ui/Campo';
import { useConfirmar } from '../../components/ui/Confirmar';

function Rastreio({ p }) {
  const retirada = p.tipo_entrega === 'retirada';
  const atual = ordemStatus(p.status);
  return (
    <div className="cartao rastreio">
      <header><h2>Pedido #{p.numero}</h2><span className={`status status-${p.status}`}>{rotuloStatus(p.status, retirada)}</span></header>
      {p.status === 'cancelado' ? <p className="aviso-box erro">Este pedido foi cancelado. Em caso de dúvida, fale com a loja.</p> : (
        <ol className="linha-tempo">{ETAPAS_CLIENTE.map((k) => { const feito = atual >= ordemStatus(k); return (
          <li key={k} className={feito ? 'feito' : ''} aria-current={p.status === k ? 'step' : undefined}><span className="lt-ponto">{feito && <CircleCheck size={16} aria-hidden />}</span>{rotuloStatus(k, retirada)}</li>); })}</ol>)}
      <p className="texto-suave">{FORMAS[p.forma_pagamento]} · {retirada ? 'Retirada na loja' : p.previsao_entrega ? `Entregas: ${p.previsao_entrega}` : 'Tele-entrega'}</p>
      <ul className="resumo-itens simples">{p.itens.map((i) => <li key={i.nome}><span>{numero(i.quantidade)}× {i.nome}</span><strong>{moeda(i.total)}</strong></li>)}</ul>
      {Number(p.desconto) > 0 && <div className="resumo-linha economia"><span>Desconto</span><span>− {moeda(p.desconto)}</span></div>}
      <div className="resumo-linha"><span>Entrega</span><span>{Number(p.taxa_entrega) > 0 ? moeda(p.taxa_entrega) : 'Grátis'}</span></div>
      <div className="resumo-linha total"><span>Total</span><strong>{moeda(p.total)}</strong></div>
    </div>
  );
}

export default function Conta() {
  useTitulo('Minha conta');
  const { loja } = useLoja();
  const [sp] = useSearchParams();
  const confirmar = useConfirmar();
  const [salvo, setSalvo] = useArmazenado('farias:cliente', null);
  const [meus, setMeus] = useArmazenado('farias:pedidos', []);
  const [num, setNum] = useState(sp.get('pedido') || '');
  const [tel, setTel] = useState(salvo?.telefone || '');
  const [e, setE] = useState({ carregando: false, erro: null, pedido: null });

  async function buscar(ev, n = num) {
    ev?.preventDefault();
    const nn = parseInt(String(n).replace(/\D/g, ''), 10);
    if (!Number.isFinite(nn) || tel.replace(/\D/g, '').length < 10) return setE({ carregando: false, erro: 'Informe o número do pedido e o telefone com DDD.', pedido: null });
    setE({ carregando: true, erro: null, pedido: null });
    try { setE({ carregando: false, erro: null, pedido: await consultarPedido(loja.slug, nn, tel) }); } catch (err) { setE({ carregando: false, erro: mensagemErro(err), pedido: null }); }
    return undefined;
  }
  useEffect(() => { if (sp.get('pedido') && tel) buscar(null, sp.get('pedido')); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="container conta-pg">
      <header className="pg-cabecalho"><h1><UserRound size={26} aria-hidden /> Minha conta</h1></header>
      <div className="conta-grade">
        <section>
          <form className="cartao" onSubmit={buscar} noValidate>
            <h2><PackageSearch size={20} aria-hidden /> Acompanhar pedido</h2>
            <div className="grade-2">
              <Campo rotulo="Número do pedido">{(a) => <input {...a} inputMode="numeric" value={num} onChange={(x) => setNum(x.target.value)} placeholder="Ex.: 128" />}</Campo>
              <Campo rotulo="Telefone usado no pedido">{(a) => <input {...a} type="tel" value={tel} onChange={(x) => setTel(telefone(x.target.value))} placeholder="(54) 99999-0000" />}</Campo>
            </div>
            {e.erro && <p className="aviso-box erro" role="alert">{e.erro}</p>}
            <button className="btn btn-primario" disabled={e.carregando}>{e.carregando ? 'Buscando…' : 'Consultar'}</button>
          </form>
          {e.pedido && <Rastreio p={e.pedido} />}
        </section>
        <aside>
          <div className="cartao">
            <h2><Package size={20} aria-hidden /> Pedidos feitos neste aparelho</h2>
            {meus.length === 0 ? <p className="texto-suave">Nenhum pedido ainda. <Link to="/produtos">Começar a comprar</Link></p> : (
              <ul className="lista-pedidos">{meus.map((m) => (
                <li key={m.numero}><button onClick={() => { setNum(String(m.numero)); buscar(null, m.numero); }}><b>#{m.numero}</b><span>{data(m.data)}</span><strong>{moeda(m.total)}</strong></button></li>))}</ul>)}
          </div>
          <div className="cartao">
            <h2>Meus dados salvos</h2>
            {salvo ? (<>
              <p><b>{salvo.nome}</b><br />{telefone(salvo.telefone)}{salvo.rua && <><br />{salvo.rua}, {salvo.numero} — {salvo.bairro}</>}</p>
              <p className="texto-suave">Ficam só neste aparelho, para preencher o checkout mais rápido.</p>
              <button className="btn btn-sec btn-pq" onClick={async () => { if (await confirmar({ titulo: 'Apagar dados', texto: 'Apagar seus dados e o histórico de pedidos deste aparelho?', acao: 'Apagar', perigo: true })) { setSalvo(null); setMeus([]); } }}><Trash2 size={16} aria-hidden /> Apagar dados deste aparelho</button>
            </>) : <p className="texto-suave">Seus dados serão lembrados aqui depois da primeira compra (se você permitir no checkout).</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
