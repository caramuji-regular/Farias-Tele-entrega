import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { ajustarEstoque, listarEstoque, listarMovimentacoes } from '../../services/admin/produtosService';
import { mensagemErro } from '../../lib/erros';
import { dataHora, dec, numero } from '../../lib/format';
import { norm } from '../../lib/texto';
import Campo from '../../components/ui/Campo';
import Modal from '../../components/ui/Modal';
import ImagemProduto from '../../components/produto/ImagemProduto';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

const situacao = (e) => (Number(e.quantidade) <= 0 ? 'esgotado' : Number(e.quantidade) <= Number(e.minimo) ? 'baixo' : 'ok');
const SIT = { esgotado: ['Esgotado', 'status-alerta'], baixo: ['Baixo', 'status-aviso'], ok: ['OK', 'status-ok'] };

export default function Estoque() {
  const { loja } = useAuth();
  const lista = useAsync(() => listarEstoque(loja.id), [loja.id]);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('');
  const [sel, setSel] = useState(null);

  const itens = useMemo(() => {
    const t = norm(busca);
    return (lista.dados || [])
      .filter((e) => e.produtos && (!e.variacao_id || e.variacoes_produtos?.ativo))
      .filter((e) => (!t || norm(`${e.produtos.nome} ${e.variacoes_produtos?.rotulo || ''}`).includes(t)) && (!filtro || situacao(e) === filtro || (filtro === 'atencao' && situacao(e) !== 'ok')))
      .sort((a, b) => ['esgotado', 'baixo', 'ok'].indexOf(situacao(a)) - ['esgotado', 'baixo', 'ok'].indexOf(situacao(b)) || a.produtos.nome.localeCompare(b.produtos.nome, 'pt-BR'));
  }, [lista.dados, busca, filtro]);

  return (
    <>
      <header className="adm-topo"><div><h1>Estoque</h1><p className="texto-suave">Produtos esgotados aparecem como indisponíveis na loja. O estoque baixa sozinho quando um pedido é preparado.</p></div></header>
      <div className="adm-filtros">
        <label className="adm-busca"><Search size={18} aria-hidden /><input type="search" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto" /></label>
        <div className="adm-abas">{[['', 'Todos'], ['atencao', 'Precisa de atenção'], ['esgotado', 'Esgotados']].map(([k, r]) => <button key={k} className={`chip${filtro === k ? ' ativo' : ''}`} onClick={() => setFiltro(k)}>{r}</button>)}</div>
      </div>
      {lista.erro ? <Erro texto="Não foi possível carregar o estoque." tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        itens.length === 0 ? <Vazio titulo={lista.dados.length ? 'Nada com esse filtro' : 'Nenhum estoque cadastrado'} texto={lista.dados.length ? undefined : 'O estoque é criado quando você cadastra um produto.'}>{!lista.dados.length && <Link className="btn btn-primario" to="/admin/produtos/novo">Cadastrar produto</Link>}</Vazio> : (
          <div className="adm-tabela-wrap"><table className="adm-tabela">
            <thead><tr><th>Produto</th><th className="num">Em estoque</th><th className="num">Mínimo</th><th>Situação</th><th><span className="sr">Ações</span></th></tr></thead>
            <tbody>{itens.map((e) => {
              const un = e.produtos.tipo_venda === 'fracionado' ? 'kg' : 'un';
              const [rot, cls] = SIT[situacao(e)];
              return (
                <tr key={e.id} className={e.produtos.ativo ? '' : 'inativo'}>
                  <td data-rotulo="Produto"><span className="adm-prod"><ImagemProduto src={e.produtos.imagem_url} tamanho="sm" /><span><b>{e.produtos.nome}</b><small>{e.variacoes_produtos?.rotulo || (un === 'kg' ? 'a granel' : '')}{!e.produtos.ativo && ' · oculto'}</small></span></span></td>
                  <td data-rotulo="Em estoque" className="num"><b>{numero(e.quantidade)} {un}</b></td>
                  <td data-rotulo="Mínimo" className="num">{numero(e.minimo)} {un}</td>
                  <td data-rotulo="Situação"><span className={`status ${cls}`}>{rot}</span></td>
                  <td className="adm-acoes-linha"><button className="btn btn-sec btn-pq" onClick={() => setSel(e)}><SlidersHorizontal size={16} aria-hidden /> Ajustar</button></td>
                </tr>);
            })}</tbody></table></div>)}
      {sel && <Ajuste item={sel} lojaId={loja.id} fechar={() => setSel(null)} salvo={() => { setSel(null); lista.recarregar(); }} />}
    </>
  );
}

function Ajuste({ item, lojaId, fechar, salvo }) {
  const { avisar } = useToast();
  const un = item.produtos.tipo_venda === 'fracionado' ? 'kg' : 'un';
  const [modo, setModo] = useState('entrada');
  const [qtd, setQtd] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erros, setErros] = useState({});
  const [hist, setHist] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { listarMovimentacoes(lojaId, item.id).then(setHist).catch(() => setHist([])); }, [lojaId, item.id]);

  const v = dec(qtd);
  const atual = Number(item.quantidade);
  const delta = v == null ? null : modo === 'entrada' ? v : modo === 'saida' ? -v : v - atual;
  async function salvar(e) {
    e.preventDefault();
    const er = {};
    if (v == null || !Number.isFinite(v) || v < 0 || (modo !== 'contagem' && v === 0)) er.qtd = 'Informe uma quantidade válida.';
    else if (un === 'un' && !Number.isInteger(v)) er.qtd = 'Use números inteiros.';
    else if (delta === 0) er.qtd = 'A quantidade já é essa.';
    else if (atual + delta < 0) er.qtd = `Não há ${numero(v)} ${un} em estoque.`;
    if (!motivo.trim()) er.motivo = 'Informe o motivo.';
    setErros(er);
    if (Object.keys(er).length) return;
    setOcupado(true);
    try { await ajustarEstoque(item.id, delta, motivo.trim()); avisar(`Estoque atualizado: ${numero(atual + delta)} ${un}`); salvo(); }
    catch (err) { avisar(mensagemErro(err), { tipo: 'erro' }); setOcupado(false); }
  }
  return (
    <Modal titulo="Ajustar estoque" fechar={fechar} largura={520}
      rodape={<><button type="button" className="btn btn-sec" onClick={fechar}>Cancelar</button><button className="btn btn-primario" form="form-est" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar ajuste'}</button></>}>
      <p><b>{item.produtos.nome}</b>{item.variacoes_produtos ? ` · ${item.variacoes_produtos.rotulo}` : ''}<br /><span className="texto-suave">Em estoque agora: <b>{numero(atual)} {un}</b></span></p>
      <form id="form-est" onSubmit={salvar} noValidate className="adm-form-modal">
        <div className="adm-abas" role="radiogroup" aria-label="Tipo de ajuste">{[['entrada', 'Entrada'], ['saida', 'Saída'], ['contagem', 'Contagem']].map(([k, r]) => <button type="button" role="radio" aria-checked={modo === k} key={k} className={`chip${modo === k ? ' ativo' : ''}`} onClick={() => setModo(k)}>{r}</button>)}</div>
        <Campo rotulo={modo === 'contagem' ? `Quantidade contada (${un})` : `Quantidade (${un})`} erro={erros.qtd} ajuda={delta != null && Number.isFinite(delta) && !erros.qtd ? `Fica com ${numero(Math.max(0, atual + delta))} ${un}.` : modo === 'contagem' ? 'Informe o total que existe na prateleira.' : undefined}>
          {(a) => <input {...a} className="entrada" inputMode="decimal" value={qtd} onChange={(e) => setQtd(e.target.value)} autoFocus />}</Campo>
        <Campo rotulo="Motivo" erro={erros.motivo}>{(a) => <input {...a} className="entrada" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={120} list="motivos" placeholder="Ex.: chegada de mercadoria" />}</Campo>
        <datalist id="motivos"><option>Chegada de mercadoria</option><option>Contagem de inventário</option><option>Avaria / perda</option><option>Vencimento</option><option>Uso interno</option></datalist>
      </form>
      <h3 className="adm-sub">Últimas movimentações</h3>
      {!hist ? <Spinner /> : hist.length === 0 ? <p className="texto-suave">Sem movimentações.</p> : (
        <ul className="adm-lista">{hist.map((h) => <li key={h.id}><span>{dataHora(h.criado_em)}<small> · {h.motivo || h.tipo}</small></span><b className={Number(h.quantidade) < 0 ? 'texto-erro' : 'texto-ok'}>{Number(h.quantidade) > 0 ? '+' : ''}{numero(h.quantidade)}</b></li>)}</ul>)}
    </Modal>
  );
}
