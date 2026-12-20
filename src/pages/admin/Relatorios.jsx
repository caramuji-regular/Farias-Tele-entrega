import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { relatorioVendas } from '../../services/admin/painelService';
import { mensagemErro } from '../../lib/erros';
import { FORMAS, rotuloStatus } from '../../lib/status';
import { moeda, numero } from '../../lib/format';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

const iso = (d) => d.toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso local
const hoje = () => new Date();
const diasAtras = (n) => { const d = hoje(); d.setDate(d.getDate() - n); return d; };
const PRESETS = { 7: ['7 dias', () => [diasAtras(6), hoje()]], 30: ['30 dias', () => [diasAtras(29), hoje()]],
  mes: ['Este mês', () => [new Date(hoje().getFullYear(), hoje().getMonth(), 1), hoje()]],
  anterior: ['Mês anterior', () => [new Date(hoje().getFullYear(), hoje().getMonth() - 1, 1), new Date(hoje().getFullYear(), hoje().getMonth(), 0)]] };

// Evita que uma célula seja interpretada como fórmula na planilha.
const csvCelula = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const num = (v) => String(Number(v)).replace('.', ',');
function baixarCsv(r, ini, fim) {
  const linhas = [['Relatório de vendas', `${ini} a ${fim}`], [],
    ['Pedidos (sem cancelados)', r.resumo.pedidos], ['Faturamento', num(r.resumo.faturamento)], ['Ticket médio', num(r.resumo.ticket_medio)], ['Descontos', num(r.resumo.descontos)], ['Taxas de entrega', num(r.resumo.taxas_entrega)], ['Cancelados', r.resumo.cancelados], [],
    ['Dia', 'Pedidos', 'Total'], ...r.por_dia.map((d) => [d.dia, d.pedidos, num(d.total)]), [],
    ['Forma de pagamento', 'Pedidos', 'Total'], ...r.por_forma.map((x) => [FORMAS[x.forma] || x.forma, x.pedidos, num(x.total)]), [],
    ['Região', 'Pedidos', 'Total'], ...r.por_regiao.map((x) => [x.regiao, x.pedidos, num(x.total)]), [],
    ['Produto', 'Quantidade', 'Total'], ...r.produtos.map((x) => [x.nome, num(x.quantidade), num(x.total)])];
  const texto = '\uFEFF' + linhas.map((l) => l.map(csvCelula).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  a.download = `vendas-${ini}-a-${fim}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const Lista = ({ titulo, itens }) => (
  <section className="cartao adm-bloco"><h2>{titulo}</h2>
    {itens.length === 0 ? <p className="texto-suave">Sem dados no período.</p> : (
      <ul className="adm-lista">{itens.map(([nome, qtd, total], i) => <li key={`${nome}-${i}`}><span>{nome}</span><small>{qtd}</small><b>{moeda(total)}</b></li>)}</ul>)}
  </section>);

export default function Relatorios() {
  const [ini, setIni] = useState(iso(diasAtras(29)));
  const [fim, setFim] = useState(iso(hoje()));
  const [r, setR] = useState(null);
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true; setR(null); setErro(null);
    if (!ini || !fim) return undefined;
    if (fim < ini) { setErro('A data final deve ser igual ou posterior à inicial.'); return undefined; }
    relatorioVendas(ini, fim).then((d) => vivo && setR(d)).catch((e) => vivo && setErro(String(e?.message).includes('periodo_invalido') ? 'Período inválido: escolha um intervalo de até 1 ano.' : mensagemErro(e)));
    return () => { vivo = false; };
  }, [ini, fim, tentativa]);
  const preset = (k) => { const [a, b] = PRESETS[k][1](); setIni(iso(a)); setFim(iso(b)); };
  const max = r ? Math.max(1, ...r.por_dia.map((d) => Number(d.total))) : 1;

  return (
    <>
      <header className="adm-topo">
        <div><h1>Relatórios</h1><p className="texto-suave">Considera pedidos não cancelados, pela data do pedido.</p></div>
        <div className="adm-topo-acoes">{r && <button className="btn btn-sec" onClick={() => baixarCsv(r, ini, fim)}><Download size={18} aria-hidden /> Baixar planilha (CSV)</button>}</div>
      </header>
      <div className="adm-filtros">
        <div className="adm-abas">{Object.entries(PRESETS).map(([k, [rot]]) => <button key={k} className="chip" onClick={() => preset(k)}>{rot}</button>)}</div>
        <label className="adm-data">De <input type="date" className="entrada" value={ini} max={fim} onChange={(e) => setIni(e.target.value)} /></label>
        <label className="adm-data">Até <input type="date" className="entrada" value={fim} min={ini} onChange={(e) => setFim(e.target.value)} /></label>
      </div>
      {erro ? <Erro texto={erro} tentar={() => setTentativa((t) => t + 1)} /> : !r ? <Spinner /> : (
        <>
          <div className="adm-kpis adm-kpis-grandes">
            <div><small>Faturamento</small><b>{moeda(r.resumo.faturamento)}</b></div>
            <div><small>Pedidos</small><b>{r.resumo.pedidos}</b></div>
            <div><small>Ticket médio</small><b>{moeda(r.resumo.ticket_medio)}</b></div>
            <div><small>Clientes</small><b>{r.resumo.clientes}</b></div>
            <div><small>Descontos dados</small><b>{moeda(r.resumo.descontos)}</b></div>
            <div><small>Cancelados</small><b>{r.resumo.cancelados}</b></div>
          </div>
          {r.resumo.pedidos === 0 && r.resumo.cancelados === 0 ? <Vazio titulo="Sem vendas no período" texto="Escolha outro intervalo de datas." /> : (<>
            <section className="cartao adm-grafico"><h2>Vendas por dia</h2>
              <div className="barras" role="img" aria-label="Gráfico de vendas por dia">{r.por_dia.map((d) => <div key={d.dia} className="barra" title={`${d.dia.split('-').reverse().join('/')}: ${moeda(d.total)} (${d.pedidos} pedidos)`}><i style={{ height: `${Math.max(2, (Number(d.total) / max) * 100)}%` }} /><small>{d.dia.slice(8, 10)}</small></div>)}</div></section>
            <div className="adm-duas">
              <Lista titulo="Por forma de pagamento" itens={r.por_forma.map((x) => [FORMAS[x.forma] || 'Não informada', `${x.pedidos} ped.`, x.total])} />
              <Lista titulo="Por região" itens={r.por_regiao.map((x) => [x.regiao, `${x.pedidos} ped.`, x.total])} />
            </div>
            <div className="adm-duas">
              <Lista titulo="Produtos mais vendidos" itens={r.produtos.slice(0, 15).map((x) => [x.nome, numero(x.quantidade), x.total])} />
              <section className="cartao adm-bloco"><h2>Pedidos por status</h2>
                <ul className="adm-lista">{r.por_status.map((s) => <li key={s.status}><span>{rotuloStatus(s.status)}</span><b>{s.pedidos}</b></li>)}</ul></section>
            </div>
          </>)}
        </>)}
    </>
  );
}
