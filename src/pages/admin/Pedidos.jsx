import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, MessageCircle, Phone, RefreshCw, Search, Store, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { atribuirEntregador, atualizarStatus, listarPedidos, obterPedido } from '../../services/admin/pedidosService';
import { listarTabela } from '../../services/admin/cadastrosService';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { mensagemErro } from '../../lib/erros';
import { ETAPAS, FORMAS, PAGAMENTO_STATUS, ordemStatus, rotuloStatus } from '../../lib/status';
import { dataHora, kg, moeda, telefone } from '../../lib/format';
import { norm } from '../../lib/texto';
import Modal from '../../components/ui/Modal';
import { useConfirmar } from '../../components/ui/Confirmar';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

const FILTROS = [['abertos', 'Em aberto'], ['', 'Todos'], ...ETAPAS, ['cancelado', 'Cancelado']];

export default function Pedidos() {
  const { loja } = useAuth();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'abertos';
  const abrir = params.get('abrir');
  const [busca, setBusca] = useState('');
  const lista = useAsync(() => listarPedidos(loja.id, { status }), [loja.id, status]);

  const muda = (chave, valor) => setParams((p) => { const n = new URLSearchParams(p); if (valor == null) n.delete(chave); else n.set(chave, valor); return n; }, { replace: true });

  const f = useMemo(() => {
    const t = norm(busca).replace('#', '');
    if (!t) return lista.dados || [];
    return (lista.dados || []).filter((p) => norm(`${p.numero} ${p.clientes?.nome} ${p.clientes?.telefone} ${p.enderecos?.bairro || ''}`).includes(t));
  }, [lista.dados, busca]);

  return (
    <>
      <header className="adm-topo">
        <div><h1>Pedidos</h1><p className="texto-suave">Clique em um pedido para ver os detalhes e atualizar o andamento.</p></div>
        <div className="adm-topo-acoes"><button className="btn btn-sec" onClick={lista.recarregar} disabled={lista.carregando}><RefreshCw size={18} aria-hidden /> Atualizar</button></div>
      </header>
      <div className="adm-filtros">
        <label className="adm-busca"><Search size={18} aria-hidden /><input type="search" placeholder="Nº, cliente, telefone ou bairro" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pedido" /></label>
        <div className="adm-abas" role="tablist" aria-label="Filtrar por situação">
          {FILTROS.map(([k, r]) => <button key={k || 'todos'} role="tab" aria-selected={status === k} className={`chip${status === k ? ' ativo' : ''}`} onClick={() => muda('status', k)}>{r}</button>)}
        </div>
      </div>
      {lista.erro ? <Erro texto="Não foi possível carregar os pedidos." tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        f.length === 0 ? <Vazio titulo={busca ? 'Nada encontrado' : 'Nenhum pedido aqui'} texto={busca ? 'Nenhum pedido corresponde à busca.' : 'Quando um cliente finalizar uma compra na loja, o pedido aparece nesta lista.'} /> : (
          <div className="adm-tabela-wrap">
            <table className="adm-tabela adm-clicavel">
              <thead><tr><th>Nº</th><th>Cliente</th><th>Quando</th><th>Entrega</th><th>Pagamento</th><th>Status</th><th className="num">Total</th></tr></thead>
              <tbody>{f.map((p) => (
                <tr key={p.id} onClick={() => muda('abrir', p.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && muda('abrir', p.id)}>
                  <td data-rotulo="Nº"><b>#{p.numero}</b></td>
                  <td data-rotulo="Cliente">{p.clientes?.nome}<small className="bloco">{telefone(p.clientes?.telefone || '')}</small></td>
                  <td data-rotulo="Quando">{dataHora(p.criado_em)}</td>
                  <td data-rotulo="Entrega">{p.tipo_entrega === 'entrega' ? <>Entrega{p.enderecos?.bairro && <small className="bloco">{p.enderecos.bairro}{p.enderecos.cidade ? ` · ${p.enderecos.cidade}` : ''}</small>}</> : 'Retirada na loja'}</td>
                  <td data-rotulo="Pagamento">{FORMAS[p.forma_pagamento] || '—'}</td>
                  <td data-rotulo="Status"><span className={`status status-${p.status}`}>{rotuloStatus(p.status, p.tipo_entrega === 'retirada')}</span></td>
                  <td data-rotulo="Total" className="num"><b>{moeda(p.total)}</b></td>
                </tr>))}</tbody>
            </table>
          </div>)}
      {abrir && <Detalhe id={abrir} lojaId={loja.id} lojaNome={loja.nome} fechar={() => muda('abrir', null)} aoMudar={lista.recarregar} />}
    </>
  );
}

function Detalhe({ id, lojaId, lojaNome, fechar, aoMudar }) {
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const [p, setP] = useState(null);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [entregadores, setEntregadores] = useState([]);

  const recarregar = useCallback(() => obterPedido(lojaId, id).then((d) => { setP(d); setErro(null); }).catch((e) => setErro(mensagemErro(e, 'Não foi possível abrir o pedido.'))), [lojaId, id]);
  useEffect(() => { recarregar(); listarTabela(lojaId, 'entregadores').then((l) => setEntregadores(l.filter((e) => e.ativo))).catch(() => {}); }, [recarregar, lojaId]);

  async function agir(fn, msg) {
    setOcupado(true);
    try { await fn(); await recarregar(); aoMudar(); if (msg) avisar(msg); } catch (e) { avisar(mensagemErro(e), { tipo: 'erro', duracao: 6000 }); }
    setOcupado(false);
  }
  async function mudarStatus(novo) {
    if (novo === p.status) return;
    const rot = rotuloStatus(novo, p.tipo_entrega === 'retirada');
    if (novo === 'cancelado') {
      const ok = await confirmar({ titulo: `Cancelar pedido #${p.numero}`, texto: `O pedido será cancelado${p.status !== 'recebido' ? ' e os itens voltam ao estoque' : ''}. Esta ação não pode ser desfeita.`, acao: 'Cancelar pedido', cancelar: 'Voltar', perigo: true });
      if (!ok) return;
    } else if (novo === 'entregue' && !(await confirmar({ titulo: 'Concluir pedido', texto: `Marcar o pedido #${p.numero} como concluído? Depois disso ele não pode mais mudar de status.`, acao: 'Concluir' }))) return;
    agir(() => atualizarStatus(p.id, novo), `Pedido #${p.numero}: ${rot}`);
  }

  if (!p) return <Modal titulo="Pedido" fechar={fechar} lado="direita" largura={620}>{erro ? <Erro texto={erro} tentar={recarregar} /> : <Spinner />}</Modal>;

  const retirada = p.tipo_entrega === 'retirada';
  const encerrado = p.status === 'entregue' || p.status === 'cancelado';
  const atual = ordemStatus(p.status);
  const pagamento = p.pagamentos?.[0];
  const e = p.enderecos;
  const zap = linkWhatsApp(p.clientes?.telefone, `Olá, ${p.clientes?.nome?.split(' ')[0] || ''}! Aqui é da ${lojaNome}. Sobre o seu pedido #${p.numero}: ${rotuloStatus(p.status, retirada)}.`);

  return (
    <Modal titulo={<>Pedido #{p.numero} <span className={`status status-${p.status}`}>{rotuloStatus(p.status, retirada)}</span></>} fechar={fechar} lado="direita" largura={620}>
      <p className="texto-suave">Feito em {dataHora(p.criado_em)}</p>

      <section className="adm-sec">
        <h3>Andamento</h3>
        {encerrado ? <p>Pedido {p.status === 'entregue' ? 'concluído' : 'cancelado'}. O status não pode mais ser alterado.</p> : (<>
          <ol className="adm-etapas">
            {ETAPAS.map(([k], i) => (
              <li key={k} className={i < atual ? 'feita' : i === atual ? 'atual' : ''}>
                <button disabled={ocupado || i <= atual} onClick={() => mudarStatus(k)}>{rotuloStatus(k, retirada)}</button>
              </li>))}
          </ol>
          <p className="campo-ajuda">Clique em uma etapa seguinte para avançar o pedido. O estoque é baixado quando o pedido sai de “Recebido”.</p>
          <button className="btn btn-perigo btn-pq" disabled={ocupado} onClick={() => mudarStatus('cancelado')}>Cancelar pedido</button>
        </>)}
      </section>

      <section className="adm-sec adm-cliente">
        <h3>Cliente</h3>
        <p><b>{p.clientes?.nome}</b></p>
        <p><Phone size={16} aria-hidden /> <a href={`tel:${p.clientes?.telefone}`}>{telefone(p.clientes?.telefone || '')}</a></p>
        {zap && <a className="btn btn-zap btn-pq" href={zap} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden /> Falar no WhatsApp</a>}
        <p className="adm-endereco">{retirada ? <><Store size={16} aria-hidden /> Retirada na loja</> : (<><MapPin size={16} aria-hidden /> <span>{e ? <>{e.rua}, {e.numero}{e.complemento ? ` — ${e.complemento}` : ''}<br />{e.bairro}{(e.cidade || p.bairros_entrega?.nome) ? ` · ${e.cidade || p.bairros_entrega?.nome}` : ''}{e.referencia && <><br /><small>Referência: {e.referencia}</small></>}</> : 'Endereço não informado'}</span></>)}</p>
        {p.previsao_entrega && <p className="texto-suave">Previsão informada: {p.previsao_entrega}</p>}
        {p.observacoes && <p className="adm-obs"><b>Observações:</b> {p.observacoes}</p>}
      </section>

      {!retirada && !encerrado && (
        <section className="adm-sec">
          <h3><Truck size={16} aria-hidden /> Entregador</h3>
          {entregadores.length === 0 ? <p className="texto-suave">Nenhum entregador ativo. Cadastre em Entregas.</p> : (
            <select className="entrada" aria-label="Entregador" value={p.entregador_id || ''} disabled={ocupado} onChange={(ev) => agir(() => atribuirEntregador(p.id, ev.target.value || null), 'Entregador atualizado')}>
              <option value="">Sem entregador</option>{entregadores.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>)}
        </section>)}

      <section className="adm-sec">
        <h3>Itens</h3>
        <table className="adm-tabela mini"><tbody>
          {p.itens.map((i) => <tr key={i.id}><td>{i.nome}</td><td className="num">{i.tipo_venda === 'fracionado' ? kg(i.quantidade) : `${Number(i.quantidade)} ×`} {moeda(i.preco_unitario)}{i.tipo_venda === 'fracionado' ? '/kg' : ''}</td><td className="num">{moeda(i.total)}</td></tr>)}
        </tbody><tfoot>
          <tr><td colSpan="2">Subtotal</td><td className="num">{moeda(p.subtotal)}</td></tr>
          {Number(p.desconto) > 0 && <tr><td colSpan="2">Desconto{p.cupons?.codigo ? ` (cupom ${p.cupons.codigo})` : ''}</td><td className="num">− {moeda(p.desconto)}</td></tr>}
          <tr><td colSpan="2">Entrega</td><td className="num">{Number(p.taxa_entrega) ? moeda(p.taxa_entrega) : 'Grátis'}</td></tr>
          <tr className="total"><th colSpan="2">Total</th><th className="num">{moeda(p.total)}</th></tr>
        </tfoot></table>
      </section>

      <section className="adm-sec">
        <h3>Pagamento</h3>
        <p><b>{FORMAS[p.forma_pagamento] || '—'}</b>{p.troco_para ? ` · troco para ${moeda(p.troco_para)}` : ''}</p>
        <p className="texto-suave">Situação: {pagamento ? PAGAMENTO_STATUS[pagamento.status] || pagamento.status : 'combinado com o cliente'}</p>
        {p.status === 'cancelado' && pagamento?.status === 'pago' && <p className="aviso-alerta">Este pagamento já estava confirmado. O estorno ao cliente precisa ser feito manualmente.</p>}
      </section>
    </Modal>
  );
}
