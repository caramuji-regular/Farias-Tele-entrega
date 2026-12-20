import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { excluirLinha, listarTabela, salvarLinha } from '../../services/admin/cadastrosService';
import { mensagemErro } from '../../lib/erros';
import { data, dec, moeda, telefone, txtDec } from '../../lib/format';
import Campo from '../../components/ui/Campo';
import Modal from '../../components/ui/Modal';
import { useConfirmar } from '../../components/ui/Confirmar';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

// Cadastros simples de entrega e vendas: regiões (com taxa), cupons e entregadores.
const CADASTROS = {
  bairros_entrega: {
    titulo: 'Regiões de entrega', singular: 'região', ordem: 'nome',
    ajuda: 'Cidades ou regiões atendidas pela tele-entrega, com a taxa e o prazo que aparecem no checkout. O cliente informa o bairro no endereço.',
    campos: [
      { k: 'nome', r: 'Cidade / região', obrigatorio: true },
      { k: 'taxa', r: 'Taxa de entrega (R$)', num: true, obrigatorio: true, min: 0, ajuda: 'Use 0 para entrega sem taxa.' },
      { k: 'prazo_min', r: 'Prazo estimado (minutos)', int: true, obrigatorio: true, min: 1 },
      { k: 'janela_entrega', r: 'Dias e horários de entrega', opcional: true, ajuda: 'Ex.: Seg a sáb, das 8h às 18h.' },
      { k: 'entrega_gratis_acima', r: 'Entrega grátis acima de (R$)', num: true, min: 0, opcional: true }],
    colunas: [['Região', (l) => l.nome], ['Taxa', (l) => (Number(l.taxa) ? moeda(l.taxa) : 'Sem taxa')], ['Prazo', (l) => `${l.prazo_min} min`], ['Dias/horários', (l) => l.janela_entrega || '—'], ['Grátis acima de', (l) => (l.entrega_gratis_acima == null ? '—' : moeda(l.entrega_gratis_acima))]],
  },
  cupons: {
    titulo: 'Cupons', singular: 'cupom', ordem: 'codigo',
    ajuda: 'Códigos de desconto que o cliente digita no checkout. O banco confere validade, limite de usos e pedido mínimo.',
    campos: [
      { k: 'codigo', r: 'Código', obrigatorio: true, maiusculo: true },
      { k: 'tipo', r: 'Tipo de desconto', select: [['percentual', 'Percentual (%)'], ['valor', 'Valor fixo (R$)']], obrigatorio: true },
      { k: 'valor', r: 'Valor do desconto', num: true, obrigatorio: true, min: 0.01 },
      { k: 'pedido_minimo', r: 'Pedido mínimo (R$)', num: true, min: 0, opcional: true },
      { k: 'valido_ate', r: 'Válido até', date: true, opcional: true },
      { k: 'limite_usos', r: 'Limite de usos', int: true, min: 1, opcional: true }],
    colunas: [['Código', (l) => <b>{l.codigo}</b>], ['Desconto', (l) => (l.tipo === 'percentual' ? `${txtDec(Number(l.valor))}%` : moeda(l.valor))], ['Pedido mínimo', (l) => (Number(l.pedido_minimo) ? moeda(l.pedido_minimo) : '—')], ['Validade', (l) => (l.valido_ate ? data(`${l.valido_ate}T12:00`) : 'Sem prazo')], ['Usos', (l) => `${l.usos}${l.limite_usos ? ` de ${l.limite_usos}` : ''}`]],
  },
  entregadores: {
    titulo: 'Entregadores', singular: 'entregador', ordem: 'nome',
    ajuda: 'Pessoas que fazem as entregas. Você escolhe o entregador no detalhe de cada pedido.',
    campos: [{ k: 'nome', r: 'Nome', obrigatorio: true }, { k: 'telefone', r: 'Telefone', opcional: true, tel: true }],
    colunas: [['Nome', (l) => l.nome], ['Telefone', (l) => (l.telefone ? telefone(l.telefone) : '—')]],
  },
};

export default function Cadastros() {
  const [aba, setAba] = useState('bairros_entrega');
  return (
    <>
      <header className="adm-topo"><div><h1>Entregas e cupons</h1><p className="texto-suave">{CADASTROS[aba].ajuda}</p></div></header>
      <div className="adm-abas adm-abas-linha" role="tablist" aria-label="Cadastros">
        {Object.entries(CADASTROS).map(([k, c]) => <button key={k} role="tab" aria-selected={aba === k} className={`chip${aba === k ? ' ativo' : ''}`} onClick={() => setAba(k)}>{c.titulo}</button>)}
      </div>
      <Tabela key={aba} tabela={aba} cfg={CADASTROS[aba]} />
    </>
  );
}

function Tabela({ tabela, cfg }) {
  const { loja } = useAuth();
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const lista = useAsync(() => listarTabela(loja.id, tabela, cfg.ordem), [loja.id, tabela]);
  const [edit, setEdit] = useState(null);

  async function alternar(l) {
    try { await salvarLinha(loja.id, tabela, { id: l.id, ativo: !l.ativo }); lista.setDados((d) => d.map((x) => (x.id === l.id ? { ...x, ativo: !l.ativo } : x))); avisar(l.ativo ? 'Desativado' : 'Ativado'); }
    catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }
  async function excluir(l) {
    if (!(await confirmar({ titulo: `Excluir ${cfg.singular}`, texto: 'Excluir este registro? Se ele já foi usado em pedidos, desative em vez de excluir.', acao: 'Excluir', perigo: true }))) return;
    try { await excluirLinha(loja.id, tabela, l.id); lista.recarregar(); avisar('Excluído'); }
    catch (e) { avisar(e?.code === '23503' ? 'Este registro já foi usado em pedidos e não pode ser excluído. Desative-o.' : mensagemErro(e), { tipo: 'erro', duracao: 6000 }); }
  }

  return (
    <>
      <div className="adm-barra-acao"><button className="btn btn-primario" onClick={() => setEdit({})}><Plus size={18} aria-hidden /> Adicionar {cfg.singular}</button></div>
      {lista.erro ? <Erro tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        lista.dados.length === 0 ? <Vazio titulo="Nada cadastrado ainda" texto={cfg.ajuda} /> : (
          <div className="adm-tabela-wrap"><table className="adm-tabela">
            <thead><tr>{cfg.colunas.map(([r]) => <th key={r}>{r}</th>)}<th>Ativo</th><th><span className="sr">Ações</span></th></tr></thead>
            <tbody>{lista.dados.map((l) => (
              <tr key={l.id} className={l.ativo ? '' : 'inativo'}>
                {cfg.colunas.map(([r, fmt]) => <td key={r} data-rotulo={r}>{fmt(l)}</td>)}
                <td data-rotulo="Ativo"><input type="checkbox" className="toggle" checked={l.ativo} onChange={() => alternar(l)} aria-label={l.ativo ? 'Desativar' : 'Ativar'} /></td>
                <td className="adm-acoes-linha">
                  <button className="icone-bt" onClick={() => setEdit(l)} aria-label="Editar" title="Editar"><Pencil size={18} /></button>
                  <button className="icone-bt perigo" onClick={() => excluir(l)} aria-label="Excluir" title="Excluir"><Trash2 size={18} /></button></td>
              </tr>))}</tbody></table></div>)}
      {edit && <Form cfg={cfg} tabela={tabela} lojaId={loja.id} inicial={edit} fechar={() => setEdit(null)} salvo={() => { setEdit(null); lista.recarregar(); }} />}
    </>
  );
}

function Form({ cfg, tabela, lojaId, inicial, fechar, salvo }) {
  const { avisar } = useToast();
  const [v, setV] = useState(() => Object.fromEntries(cfg.campos.map((c) => [c.k, c.num ? txtDec(inicial[c.k]) : inicial[c.k] ?? (c.k === 'tipo' ? 'percentual' : '')])));
  const [erros, setErros] = useState({});
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    const linha = inicial.id ? { id: inicial.id } : {};
    const er = {};
    for (const c of cfg.campos) {
      let x = v[c.k];
      if (typeof x === 'string') x = x.trim();
      if (c.obrigatorio && (x === '' || x == null)) { er[c.k] = 'Obrigatório.'; continue; }
      if ((c.num || c.int) && x !== '' && x != null) {
        x = dec(x);
        if (x == null || !Number.isFinite(x) || (c.min != null && x < c.min) || (c.int && !Number.isInteger(x))) { er[c.k] = c.int ? 'Número inteiro válido.' : 'Valor inválido.'; continue; }
      }
      if (c.maiusculo && x) x = x.toUpperCase().replace(/\s+/g, '');
      if (c.tel && x) x = x.replace(/\D/g, '');
      linha[c.k] = x === '' ? null : x;
    }
    if (tabela === 'cupons' && linha.tipo === 'percentual' && linha.valor > 100) er.valor = 'Percentual até 100.';
    if (tabela === 'cupons' && linha.pedido_minimo == null) linha.pedido_minimo = 0;
    setErros(er);
    if (Object.keys(er).length) return;
    setOcupado(true);
    try { await salvarLinha(lojaId, tabela, linha); avisar('Salvo'); salvo(); }
    catch (err) { avisar(err?.code === '23505' ? 'Já existe um registro com esse nome ou código.' : mensagemErro(err), { tipo: 'erro', duracao: 5000 }); setOcupado(false); }
  }
  return (
    <Modal titulo={`${inicial.id ? 'Editar' : 'Adicionar'} ${cfg.singular}`} fechar={fechar} largura={480}
      rodape={<><button type="button" className="btn btn-sec" onClick={fechar}>Cancelar</button><button className="btn btn-primario" form="form-cad" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button></>}>
      <form id="form-cad" onSubmit={salvar} noValidate className="adm-form-modal">
        {cfg.campos.map((c, i) => (
          <Campo key={c.k} rotulo={c.r} opcional={c.opcional} erro={erros[c.k]} ajuda={c.ajuda}>
            {(a) => (c.select
              ? <select {...a} className="entrada" value={v[c.k]} onChange={(e) => setV({ ...v, [c.k]: e.target.value })}>{c.select.map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select>
              : <input {...a} className="entrada" autoFocus={i === 0} type={c.date ? 'date' : c.tel ? 'tel' : 'text'} inputMode={c.num ? 'decimal' : c.int ? 'numeric' : undefined}
                value={c.tel ? telefone(v[c.k] || '') : v[c.k] ?? ''} onChange={(e) => setV({ ...v, [c.k]: e.target.value })} />)}
          </Campo>))}
      </form>
    </Modal>
  );
}
