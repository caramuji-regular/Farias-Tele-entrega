import { useMemo, useState } from 'react';
import { ChevronRight, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { contarProdutosPor, excluirLinha, listarTabela, salvarLinha } from '../../services/admin/cadastrosService';
import { removerImagem } from '../../integrations/supabase/storage';
import { visualCategoria } from '../../lib/categorias';
import { mensagemErro } from '../../lib/erros';
import { slugify } from '../../lib/texto';
import Campo from '../../components/ui/Campo';
import Modal from '../../components/ui/Modal';
import { useConfirmar } from '../../components/ui/Confirmar';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';
import CampoImagem, { imagemInicial, resolverImagem } from '../../components/admin/CampoImagem';

async function carregar(lojaId) {
  const [lista, porCat, porSub] = await Promise.all([listarTabela(lojaId, 'categorias', 'ordem'), contarProdutosPor(lojaId, 'categoria_id'), contarProdutosPor(lojaId, 'subcategoria_id')]);
  return lista.map((c) => ({ ...c, produtos: (porCat.get(c.id) || 0) + (porSub.get(c.id) || 0) }));
}

export default function Categorias() {
  const { loja } = useAuth();
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const dados = useAsync(() => carregar(loja.id), [loja.id]);
  const [edit, setEdit] = useState(null);

  const arvore = useMemo(() => {
    const l = dados.dados || [];
    const ord = (a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR');
    return l.filter((c) => !c.parent_id).sort(ord).map((c) => ({ ...c, filhos: l.filter((f) => f.parent_id === c.id).sort(ord) }));
  }, [dados.dados]);

  async function alternar(c) {
    try { await salvarLinha(loja.id, 'categorias', { id: c.id, ativo: !c.ativo }); dados.recarregar(); avisar(c.ativo ? 'Categoria ocultada da loja' : 'Categoria publicada'); }
    catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }
  async function excluir(c) {
    if (c.produtos) return avisar(`“${c.nome}” tem ${c.produtos} produto(s). Mova-os para outra categoria ou oculte a categoria.`, { tipo: 'erro', duracao: 6000 });
    if (c.filhos?.length) return avisar('Exclua ou mova as subcategorias antes.', { tipo: 'erro' });
    if (!(await confirmar({ titulo: 'Excluir categoria', texto: `Excluir “${c.nome}”?`, acao: 'Excluir', perigo: true }))) return;
    try { await excluirLinha(loja.id, 'categorias', c.id); if (c.imagem_url) removerImagem(c.imagem_url); dados.recarregar(); avisar('Categoria excluída'); }
    catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }

  const Linha = ({ c, sub }) => {
    const { Icone, tom } = visualCategoria(c);
    return (
      <li className={`adm-cat${sub ? ' sub' : ''}${c.ativo ? '' : ' inativo'}`}>
        {sub && <ChevronRight size={16} className="adm-cat-seta" aria-hidden />}
        <span className="adm-cat-img" data-tom={tom}>{c.imagem_url ? <img src={c.imagem_url} alt="" /> : <Icone size={20} aria-hidden />}</span>
        <span className="adm-cat-txt"><b>{c.nome}</b><small>/{c.slug} · {c.produtos} produto(s){!c.ativo && ' · oculta'}</small></span>
        <span className="adm-acoes-linha">
          {!sub && <button className="icone-bt" onClick={() => setEdit({ parent_id: c.id })} title="Nova subcategoria" aria-label={`Nova subcategoria em ${c.nome}`}><Plus size={18} /></button>}
          <button className="icone-bt" onClick={() => alternar(c)} title={c.ativo ? 'Ocultar' : 'Publicar'} aria-label={c.ativo ? `Ocultar ${c.nome}` : `Publicar ${c.nome}`}>{c.ativo ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          <button className="icone-bt" onClick={() => setEdit(c)} title="Editar" aria-label={`Editar ${c.nome}`}><Pencil size={18} /></button>
          <button className="icone-bt perigo" onClick={() => excluir(c)} title="Excluir" aria-label={`Excluir ${c.nome}`}><Trash2 size={18} /></button>
        </span>
      </li>);
  };

  return (
    <>
      <header className="adm-topo">
        <div><h1>Categorias</h1><p className="texto-suave">Organize a loja em categorias e subcategorias (até 2 níveis). Categorias ocultas não aparecem para os clientes.</p></div>
        <div className="adm-topo-acoes"><button className="btn btn-primario" onClick={() => setEdit({})}><Plus size={18} aria-hidden /> Nova categoria</button></div>
      </header>
      {dados.erro ? <Erro texto="Não foi possível carregar as categorias." tentar={dados.recarregar} /> : !dados.dados ? <Spinner /> :
        arvore.length === 0 ? <Vazio titulo="Nenhuma categoria" texto="Crie categorias como “Rações para cães” para organizar os produtos." /> : (
          <ul className="cartao adm-cats">
            {arvore.map((c) => (<li key={c.id} className="adm-cat-grupo"><ul><Linha c={c} />{c.filhos.map((f) => <Linha key={f.id} c={f} sub />)}</ul></li>))}
          </ul>)}
      {edit && <FormCategoria inicial={edit} principais={arvore} lojaId={loja.id} fechar={() => setEdit(null)} salvo={() => { setEdit(null); dados.recarregar(); }} />}
    </>
  );
}

function FormCategoria({ inicial, principais, lojaId, fechar, salvo }) {
  const { avisar } = useToast();
  const novo = !inicial.id;
  const temFilhos = principais.find((c) => c.id === inicial.id)?.filhos.length > 0;
  const [f, setF] = useState({ nome: inicial.nome || '', slug: inicial.slug || '', parent_id: inicial.parent_id || '', descricao: inicial.descricao || '', ordem: String(inicial.ordem ?? 0), ativo: inicial.ativo ?? true });
  const [img, setImg] = useState(imagemInicial(inicial.imagem_url));
  const [slugManual, setSlugManual] = useState(!novo);
  const [erros, setErros] = useState({});
  const [ocupado, setOcupado] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value, ...(k === 'nome' && !slugManual ? { slug: slugify(e.target.value) } : {}) }));

  async function salvar(e) {
    e.preventDefault();
    const er = {};
    if (!f.nome.trim()) er.nome = 'Informe o nome.';
    const slug = slugify(f.slug || f.nome);
    if (!slug) er.slug = 'Informe o endereço.';
    if (!/^-?\d+$/.test(f.ordem.trim())) er.ordem = 'Número inteiro.';
    setErros(er);
    if (Object.keys(er).length) return;
    setOcupado(true);
    let nova = null;
    try {
      const url = await resolverImagem(lojaId, img, 'categorias');
      if (img && !img.url) nova = url;
      await salvarLinha(lojaId, 'categorias', { ...(novo ? {} : { id: inicial.id }), nome: f.nome.trim(), slug, parent_id: f.parent_id || null, descricao: f.descricao.trim() || null, ordem: Number(f.ordem), ativo: f.ativo, imagem_url: url });
      if (inicial.imagem_url && inicial.imagem_url !== url) removerImagem(inicial.imagem_url);
      avisar(novo ? 'Categoria criada' : 'Categoria salva');
      salvo();
    } catch (err) {
      if (nova) removerImagem(nova);
      avisar(err?.code === '23505' ? 'Já existe uma categoria com esse endereço (slug). Use outro.' : mensagemErro(err), { tipo: 'erro', duracao: 5000 });
      setOcupado(false);
    }
  }
  return (
    <Modal titulo={novo ? (inicial.parent_id ? 'Nova subcategoria' : 'Nova categoria') : 'Editar categoria'} fechar={fechar}
      rodape={<><button type="button" className="btn btn-sec" onClick={fechar}>Cancelar</button><button className="btn btn-primario" form="form-cat" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button></>}>
      <form id="form-cat" onSubmit={salvar} noValidate className="adm-form-modal">
        <Campo rotulo="Nome" erro={erros.nome}>{(a) => <input {...a} className="entrada" value={f.nome} onChange={set('nome')} maxLength={80} autoFocus />}</Campo>
        <Campo rotulo="Endereço na loja (slug)" erro={erros.slug} ajuda={`Aparece no link: /produtos?categoria=${slugify(f.slug || f.nome) || '…'}`}>{(a) => <input {...a} className="entrada" value={f.slug} onChange={(e) => { setSlugManual(true); set('slug')(e); }} maxLength={80} />}</Campo>
        <Campo rotulo="Categoria principal" ajuda={temFilhos ? 'Esta categoria tem subcategorias, então continua sendo principal.' : 'Deixe em branco para criar uma categoria principal.'}>
          {(a) => <select {...a} className="entrada" value={f.parent_id} onChange={set('parent_id')} disabled={temFilhos}><option value="">— Nenhuma (categoria principal) —</option>{principais.filter((c) => c.id !== inicial.id).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}</Campo>
        <Campo rotulo="Descrição" opcional>{(a) => <textarea {...a} className="entrada" rows="2" value={f.descricao} onChange={set('descricao')} maxLength={300} />}</Campo>
        <CampoImagem rotulo="Imagem da categoria (opcional)" valor={img} onChange={setImg} aoErro={(m) => avisar(m, { tipo: 'erro' })} ajuda="Sem imagem, a loja usa um ícone. JPG, PNG ou WebP, até 5 MB." />
        <div className="adm-grade">
          <Campo rotulo="Ordem" erro={erros.ordem} ajuda="Menor aparece primeiro.">{(a) => <input {...a} className="entrada" inputMode="numeric" value={f.ordem} onChange={set('ordem')} />}</Campo>
          <label className="toggle-linha"><input type="checkbox" className="toggle" checked={f.ativo} onChange={set('ativo')} /><span><b>Visível na loja</b></span></label>
        </div>
      </form>
    </Modal>
  );
}
