import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Package, PackageX, Plus, ShoppingBag, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { indicadoresPainel, resumoPainel } from '../../services/admin/painelService';
import { listarPedidos } from '../../services/admin/pedidosService';
import { moeda, dataHora, numero } from '../../lib/format';
import { rotuloStatus } from '../../lib/status';
import { Erro, Spinner } from '../../components/ui/Estados';

const Indicador = ({ icone: I, rotulo, valor, tom, to, sub }) => {
  const C = to ? Link : 'div';
  return <C to={to} className={`adm-ind adm-ind-${tom}`}><span className="adm-ind-ico"><I size={20} aria-hidden /></span><span><small>{rotulo}</small><strong>{valor}</strong>{sub && <em>{sub}</em>}</span></C>;
};

export default function Dashboard() {
  const { loja, perfil } = useAuth();
  const [dias, setDias] = useState(14);
  const ind = useAsync(() => indicadoresPainel(), [loja.id]);
  const res = useAsync(() => resumoPainel(dias), [dias, loja.id]);
  const rec = useAsync(() => listarPedidos(loja.id, { limite: 6 }), [loja.id]);
  const i = ind.dados;
  const r = res.dados;
  const max = r ? Math.max(1, ...r.vendas_por_dia.map((d) => Number(d.total))) : 1;

  return (
    <>
      <header className="adm-topo">
        <div><h1>Olá{perfil.nome ? `, ${perfil.nome.split(' ')[0]}` : ''}!</h1><p className="texto-suave">Resumo da {loja.nome}.</p></div>
        <div className="adm-topo-acoes"><Link to="/admin/produtos/novo" className="btn btn-primario"><Plus size={18} aria-hidden /> Novo produto</Link></div>
      </header>

      {ind.erro ? <Erro texto="Não foi possível carregar os indicadores." tentar={ind.recarregar} /> : !i ? <Spinner /> : (
        <div className="adm-inds">
          <Indicador icone={Package} rotulo="Produtos cadastrados" valor={i.produtos_total} sub={`${i.produtos_ativos} publicados`} tom="azul" to="/admin/produtos" />
          <Indicador icone={PackageX} rotulo="Produtos sem estoque" valor={i.produtos_sem_estoque} tom={i.produtos_sem_estoque ? 'vermelho' : 'cinza'} to="/admin/estoque" />
          <Indicador icone={ShoppingBag} rotulo="Total de pedidos" valor={i.pedidos_total} tom="navy" to="/admin/pedidos" />
          <Indicador icone={Clock} rotulo="Pedidos pendentes" valor={i.pedidos_pendentes} sub={`${i.pedidos_andamento} em andamento`} tom={i.pedidos_pendentes ? 'amarelo' : 'cinza'} to="/admin/pedidos?status=abertos" />
          <Indicador icone={CheckCircle2} rotulo="Pedidos concluídos" valor={i.pedidos_concluidos} sub={`${i.pedidos_cancelados} cancelados`} tom="verde" to="/admin/pedidos?status=entregue" />
        </div>)}

      <div className="adm-duas">
        <section className="cartao adm-grafico">
          <header className="adm-bloco-topo"><h2><TrendingUp size={18} aria-hidden /> Vendas</h2>
            <select className="entrada" aria-label="Período" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              <option value={7}>7 dias</option><option value={14}>14 dias</option><option value={30}>30 dias</option></select></header>
          {res.erro ? <Erro tentar={res.recarregar} /> : !r ? <Spinner /> : (<>
            <div className="adm-kpis">
              <div><small>Hoje</small><b>{moeda(r.faturamento_hoje)}</b></div>
              <div><small>No mês</small><b>{moeda(r.faturamento_mes)}</b></div>
              <div><small>{dias} dias</small><b>{moeda(r.faturamento_periodo)}</b></div>
              <div><small>Ticket médio</small><b>{moeda(r.ticket_medio)}</b></div>
            </div>
            <div className="barras" role="img" aria-label={`Vendas por dia nos últimos ${dias} dias`}>
              {r.vendas_por_dia.map((d) => (
                <div key={d.dia} className="barra" title={`${d.dia.split('-').reverse().join('/')}: ${moeda(d.total)} · ${d.pedidos} pedidos`}>
                  <i style={{ height: `${Math.max(2, (Number(d.total) / max) * 100)}%` }} /><small>{d.dia.slice(8, 10)}</small>
                </div>))}
            </div>
          </>)}
        </section>
        <section className="cartao">
          <header className="adm-bloco-topo"><h2>Últimos pedidos</h2><Link to="/admin/pedidos" className="ver-todos">Ver todos</Link></header>
          {rec.erro ? <Erro tentar={rec.recarregar} /> : !rec.dados ? <Spinner /> : rec.dados.length === 0 ? <p className="texto-suave">Nenhum pedido ainda. Eles aparecem aqui assim que os clientes comprarem pela loja.</p> : (
            <ul className="adm-lista">{rec.dados.map((p) => (
              <li key={p.id}><Link to={`/admin/pedidos?abrir=${p.id}`}><span><b>#{p.numero} · {p.clientes?.nome}</b><small>{dataHora(p.criado_em)}</small></span><span className={`status status-${p.status}`}>{rotuloStatus(p.status, p.tipo_entrega === 'retirada')}</span><strong>{moeda(p.total)}</strong></Link></li>))}</ul>)}
        </section>
      </div>

      {r && (
        <div className="adm-duas">
          <section className="cartao"><h2>Mais vendidos ({dias} dias)</h2>
            {r.mais_vendidos.length === 0 ? <p className="texto-suave">Sem vendas no período.</p> :
              <ol className="adm-ranking">{r.mais_vendidos.map((p) => <li key={p.nome}><span>{p.nome}</span><small>{numero(p.quantidade)}</small><b>{moeda(p.total)}</b></li>)}</ol>}</section>
          <section className="cartao"><h2><AlertTriangle size={18} aria-hidden /> Estoque baixo</h2>
            {r.estoque_baixo.length === 0 ? <p className="texto-suave">Nenhum item abaixo do mínimo.</p> :
              <ul className="adm-ranking">{r.estoque_baixo.map((e) => <li key={e.nome}><span>{e.nome}</span><small>mín. {numero(e.minimo)}</small><b className={Number(e.quantidade) === 0 ? 'texto-erro' : ''}>{numero(e.quantidade)}</b></li>)}</ul>}
            <Link to="/admin/estoque" className="ver-todos">Ajustar estoque</Link></section>
        </div>)}
    </>
  );
}
