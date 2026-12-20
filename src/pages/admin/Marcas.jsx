import { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { contarProdutosPor, excluirLinha, listarTabela, salvarLinha } from '../../services/admin/cadastrosService';
import { removerImagem } from '../../integrations/supabase/storage';
import { mensagemErro } from '../../lib/erros';
import { slugify } from '../../lib/texto';
import Campo from '../../components/ui/Campo';
import Modal from '../../components/ui/Modal';
import { useConfirmar } from '../../components/ui/Confirmar';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';
import CampoImagem, { imagemInicial, resolverImagem } from '../../components/admin/CampoImagem';

async function carregar(lojaId) {
  const [lista, n] = await Promise.all([listarTabela(lojaId, 'marcas'), contarProdutosPor(lojaId, 'marca_id')]);
  return lista.map((m) => ({ ...m, produtos: n.get(m.id) || 0 }));
}

export default function Marcas() {
  const { loja } = useAuth();
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const dados = useAsync(() => carregar(loja.id), [loja.id]);
  const [edit, setEdit] = useState(null);

  async function alternar(m) {
    try { await salvarLinha(loja.id, 'marcas', { id: m.id, ativo: !m.ativo }); dados.recarregar(); } catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }
  async function excluir(m) {
    if (!(await confirmar({ titulo: 'Excluir marca', texto: m.produtos ? `“${m.nome}” está em ${m.produtos} produto(s), que ficarão sem marca. Excluir mesmo assim?` : `Excluir “${m.nome}”?`, acao: 'Excluir', perigo: true }))) return;
    try { await excluirLinha(loja.id, 'marcas', m.id); if (m.logo_url) removerImagem(m.logo_url); dados.recarregar(); avisar('Marca excluída'); }
    catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }

  return (
    <>
      <header className="adm-topo">
        <div><h1>Marcas</h1><p className="texto-suave">As marcas aparecem no filtro do catálogo e na página de cada produto.</p></div>
        <div className="adm-topo-acoes"><button className="btn btn-primario" onClick={() => setEdit({})}><Plus size={18} aria-hidden /> Nova marca</button></div>
      </header>
      {dados.erro ? <Erro texto="Não foi possível carregar as marcas." tentar={dados.recarregar} /> : !dados.dados ? <Spinner /> :
        dados.dados.length === 0 ? <Vazio icone={Tag} titulo="Nenhuma marca cadastrada" texto="Cadastre as marcas que a loja trabalha, com o logotipo se quiser."><button className="btn btn-primario" onClick={() => setEdit({})}><Plus size={18} aria-hidden /> Cadastrar marca</button></Vazio> : (
          <ul className="adm-marcas">
            {dados.dados.map((m) => (
              <li key={m.id} className={`cartao${m.ativo ? '' : ' inativo'}`}>
                <span className="adm-marca-logo">{m.logo_url ? <img src={m.logo_url} alt={`Logo ${m.nome}`} /> : <b>{m.nome.slice(0, 2).toUpperCase()}</b>}</span>
                <span className="adm-cat-txt"><b>{m.nome}</b><small>{m.produtos} produto(s){!m.ativo && ' · oculta'}</small></span>
                <span className="adm-acoes-linha">
                  <button className="icone-bt" onClick={() => alternar(m)} title={m.ativo ? 'Ocultar' : 'Mostrar'} aria-label={m.ativo ? `Ocultar ${m.nome}` : `Mostrar ${m.nome}`}>{m.ativo ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  <button className="icone-bt" onClick={() => setEdit(m)} title="Editar" aria-label={`Editar ${m.nome}`}><Pencil size={18} /></button>
                  <button className="icone-bt perigo" onClick={() => excluir(m)} title="Excluir" aria-label={`Excluir ${m.nome}`}><Trash2 size={18} /></button>
                </span>
              </li>))}
          </ul>)}
      {edit && <FormMarca inicial={edit} lojaId={loja.id} fechar={() => setEdit(null)} salvo={() => { setEdit(null); dados.recarregar(); }} />}
    </>
  );
}

function FormMarca({ inicial, lojaId, fechar, salvo }) {
  const { avisar } = useToast();
  const novo = !inicial.id;
  const [nome, setNome] = useState(inicial.nome || '');
  const [ativo, setAtivo] = useState(inicial.ativo ?? true);
  const [logo, setLogo] = useState(imagemInicial(inicial.logo_url));
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  async function salvar(e) {
    e.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome da marca.');
    setOcupado(true);
    let nova = null;
    try {
      const url = await resolverImagem(lojaId, logo, 'marcas');
      if (logo && !logo.url) nova = url;
      await salvarLinha(lojaId, 'marcas', { ...(novo ? {} : { id: inicial.id }), nome: nome.trim(), slug: slugify(nome), ativo, logo_url: url });
      if (inicial.logo_url && inicial.logo_url !== url) removerImagem(inicial.logo_url);
      avisar(novo ? 'Marca cadastrada' : 'Marca salva');
      salvo();
    } catch (err) {
      if (nova) removerImagem(nova);
      setErro(err?.code === '23505' ? 'Já existe uma marca com esse nome.' : mensagemErro(err));
      setOcupado(false);
    }
  }
  return (
    <Modal titulo={novo ? 'Nova marca' : 'Editar marca'} fechar={fechar} largura={480}
      rodape={<><button type="button" className="btn btn-sec" onClick={fechar}>Cancelar</button><button className="btn btn-primario" form="form-marca" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button></>}>
      <form id="form-marca" onSubmit={salvar} noValidate className="adm-form-modal">
        <Campo rotulo="Nome da marca" erro={erro}>{(a) => <input {...a} className="entrada" value={nome} onChange={(e) => { setNome(e.target.value); setErro(null); }} maxLength={80} autoFocus />}</Campo>
        <CampoImagem rotulo="Logotipo (opcional)" valor={logo} onChange={setLogo} formato="largo" aoErro={(m) => avisar(m, { tipo: 'erro' })} ajuda="Use o logotipo oficial com fundo claro ou transparente (PNG ou WebP, até 5 MB)." />
        <label className="toggle-linha"><input type="checkbox" className="toggle" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /><span><b>Visível na loja</b></span></label>
      </form>
    </Modal>
  );
}
