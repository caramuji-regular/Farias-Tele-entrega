import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Plus, Star, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ajustarEstoque, garantirEstoque, obterProduto, salvarProduto } from '../../services/admin/produtosService';
import { listarTabela } from '../../services/admin/cadastrosService';
import { enviarImagem, removerImagem, validarImagem } from '../../integrations/supabase/storage';
import { MAX_FOTOS_GALERIA } from '../../config/loja';
import { mensagemErro } from '../../lib/erros';
import { dec, numero, txtDec } from '../../lib/format';
import Campo from '../../components/ui/Campo';
import { Erro, Spinner } from '../../components/ui/Estados';

const ANIMAIS = ['Cães', 'Gatos', 'Cães e gatos', 'Aves', 'Peixes', 'Roedores', 'Outros animais'];
const MAX_FOTOS = MAX_FOTOS_GALERIA + 1; // principal + galeria
const VAZIO = { nome: '', descricao: '', unidade_venda: 'embalagem', categoria_id: '', subcategoria_id: '', marca_id: '', animal: '', idade: '', porte: '', necessidade: '',
  preco_por_kg: '', preco_promocional_kg: '', qtd_minima_kg: '1', incremento_kg: '0,5', ativo: true, destaque: false };
const novaVar = () => ({ chave: crypto.randomUUID(), rotulo: '', peso_kg: '', preco: '', preco_promocional: '', sku: '', minimo: '0', inicial: '', existe: false });

export default function ProdutoForm() {
  const { id } = useParams();
  const novo = !id;
  const { loja } = useAuth();
  const { avisar } = useToast();
  const nav = useNavigate();
  const [p, setP] = useState(VAZIO);
  const [vars, setVars] = useState([novaVar()]);
  const [removidas, setRemovidas] = useState([]);
  const [est, setEst] = useState({ minimo: '0', inicial: '', existe: false, atual: null });
  const [fotos, setFotos] = useState([]); // { url } já salvas ou { arquivo, previa } novas; a primeira é a principal
  const [descartadas, setDescartadas] = useState([]);
  const [cats, setCats] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [falhaCarga, setFalhaCarga] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    setCarregando(true); setFalhaCarga(null);
    try {
      const [c, m, d] = await Promise.all([listarTabela(loja.id, 'categorias', 'ordem'), listarTabela(loja.id, 'marcas'), novo ? null : obterProduto(loja.id, id)]);
      setCats(c); setMarcas(m);
      if (d) {
        const campos = Object.fromEntries(Object.keys(VAZIO).map((k) => [k, d[k] ?? VAZIO[k]]));
        for (const k of ['preco_por_kg', 'preco_promocional_kg', 'qtd_minima_kg', 'incremento_kg']) campos[k] = txtDec(d[k]);
        setP(campos);
        const estDe = (vid) => d.estoque.find((e) => (e.variacao_id || null) === vid);
        const vs = d.variacoes.filter((v) => v.ativo).map((v) => ({ id: v.id, chave: v.id, rotulo: v.rotulo, peso_kg: txtDec(v.peso_kg), preco: txtDec(v.preco), preco_promocional: txtDec(v.preco_promocional), sku: v.sku || '', minimo: txtDec(estDe(v.id)?.minimo ?? 0), inicial: '', existe: !!estDe(v.id), atual: estDe(v.id)?.quantidade }));
        setVars(vs.length || d.tipo_venda === 'fracionado' ? vs : [novaVar()]);
        const e0 = estDe(null);
        setEst({ minimo: txtDec(e0?.minimo ?? 0), inicial: '', existe: !!e0, atual: e0?.quantidade });
        setFotos([d.imagem_url, ...(d.galeria || [])].filter(Boolean).map((url) => ({ url, chave: url })));
      }
    } catch (e) { setFalhaCarga(mensagemErro(e, 'Não foi possível abrir o produto.')); }
    setCarregando(false);
  }
  useEffect(() => { carregar(); }, [id, loja.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => fotos.forEach((f) => f.previa && URL.revokeObjectURL(f.previa)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const principais = useMemo(() => cats.filter((c) => !c.parent_id && (c.ativo || c.id === p.categoria_id)), [cats, p.categoria_id]);
  const subs = useMemo(() => cats.filter((c) => c.parent_id && c.parent_id === p.categoria_id && (c.ativo || c.id === p.subcategoria_id)), [cats, p.categoria_id, p.subcategoria_id]);
  const kg = p.unidade_venda === 'kg';
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setP((x) => ({ ...x, [k]: v, ...(k === 'categoria_id' ? { subcategoria_id: '' } : {}) }));
    setErros((x) => ({ ...x, [k]: null }));
  };
  const setVar = (chave, k, v) => setVars((l) => l.map((x) => (x.chave === chave ? { ...x, [k]: v } : x)));
  function tirarVar(v) {
    if (vars.length === 1) return avisar('O produto precisa de pelo menos uma opção de venda.', { tipo: 'erro' });
    setVars((l) => l.filter((x) => x.chave !== v.chave));
    if (v.id) setRemovidas((r) => [...r, v.id]);
  }

  function escolherFotos(e) {
    const arquivos = [...(e.target.files || [])]; e.target.value = '';
    const livres = MAX_FOTOS - fotos.length;
    if (arquivos.length > livres) avisar(`Limite de ${MAX_FOTOS} fotos por produto (1 principal + ${MAX_FOTOS_GALERIA} na galeria).`, { tipo: 'erro' });
    const novas = [];
    for (const f of arquivos.slice(0, Math.max(0, livres))) {
      const problema = validarImagem(f);
      if (problema) { avisar(`${f.name}: ${problema}`, { tipo: 'erro', duracao: 5000 }); continue; }
      novas.push({ arquivo: f, previa: URL.createObjectURL(f), chave: crypto.randomUUID() });
    }
    setFotos((l) => [...l, ...novas]);
  }
  function tirarFoto(f) {
    setFotos((l) => l.filter((x) => x.chave !== f.chave));
    if (f.url) setDescartadas((d) => [...d, f.url]);
    if (f.previa) URL.revokeObjectURL(f.previa);
  }
  const tornarPrincipal = (f) => setFotos((l) => [f, ...l.filter((x) => x.chave !== f.chave)]);

  function validar() {
    const er = {};
    if (!p.nome.trim()) er.nome = 'Informe o nome do produto.';
    if (!p.categoria_id) er.categoria_id = 'Escolha a categoria.';
    const base = {
      nome: p.nome.trim(), descricao: p.descricao.trim() || null, categoria_id: p.categoria_id, subcategoria_id: p.subcategoria_id || null, marca_id: p.marca_id || null,
      animal: p.animal || null, idade: p.idade.trim() || null, porte: p.porte.trim() || null, necessidade: p.necessidade.trim() || null,
      unidade_venda: p.unidade_venda, tipo_venda: kg ? 'fracionado' : 'embalagem', ativo: p.ativo, destaque: p.destaque, ...(novo ? {} : { id }),
    };
    const vs = [];
    if (kg) {
      const preco = dec(p.preco_por_kg), promo = dec(p.preco_promocional_kg), min = dec(p.qtd_minima_kg), inc = dec(p.incremento_kg);
      if (!(preco > 0)) er.preco_por_kg = 'Informe o preço por kg.';
      if (promo != null && !(promo > 0 && promo < (preco || 0))) er.preco_promocional_kg = 'Deve ser menor que o preço normal.';
      if (!(min > 0)) er.qtd_minima_kg = 'Maior que zero.';
      if (!(inc > 0)) er.incremento_kg = 'Maior que zero.';
      if (!(dec(est.minimo) >= 0) || (est.inicial !== '' && !(dec(est.inicial) >= 0))) er.estoque = 'Confira as quantidades de estoque.';
      Object.assign(base, { preco_por_kg: preco, preco_promocional_kg: promo, qtd_minima_kg: min, incremento_kg: inc });
    } else {
      Object.assign(base, { preco_por_kg: null, preco_promocional_kg: null, qtd_minima_kg: null, incremento_kg: null });
      vars.forEach((v) => {
        const peso = dec(v.peso_kg), preco = dec(v.preco), promo = dec(v.preco_promocional);
        const e = [];
        if (!v.rotulo.trim()) e.push('nome da opção');
        if (p.unidade_venda === 'embalagem' && !(peso > 0)) e.push('peso');
        if (peso != null && !(peso > 0)) e.push('peso válido');
        if (!(preco > 0)) e.push('preço');
        if (promo != null && !(promo > 0 && promo < (preco || 0))) e.push('promoção menor que o preço');
        if (!(dec(v.minimo) >= 0) || (v.inicial !== '' && !(dec(v.inicial) >= 0))) e.push('estoque válido');
        if (e.length) er[`var_${v.chave}`] = `Falta: ${e.join(', ')}.`;
        vs.push({ ...v, rotulo: v.rotulo.trim(), peso_kg: peso, preco, preco_promocional: promo });
      });
      const nomes = vs.map((v) => v.rotulo.toLowerCase());
      if (new Set(nomes).size !== nomes.length) er.vars = 'Cada opção precisa de um nome diferente.';
    }
    return { er, base, vs };
  }

  async function salvar(e) {
    e.preventDefault();
    setErroGeral(null);
    const { er, base, vs } = validar();
    setErros(er);
    if (Object.values(er).some(Boolean)) {
      setErroGeral('Confira os campos destacados.');
      setTimeout(() => document.querySelector('.campo-erro input, .campo-erro select, .adm-var.com-erro input')?.focus(), 0);
      return;
    }
    setOcupado(true);
    const enviadas = [];
    try {
      const urls = [];
      for (const f of fotos) {
        if (f.url) { urls.push(f.url); continue; }
        const url = await enviarImagem(loja.id, f.arquivo, 'produtos');
        enviadas.push(url); urls.push(url);
      }
      base.imagem_url = urls[0] || null;
      base.galeria = urls.slice(1);
      const { produto, variacoes } = await salvarProduto(loja.id, base, vs, removidas);
      const alvos = kg ? [[null, est]] : variacoes.map((v, i) => [v.id, vs[i]]);
      for (const [vid, x] of alvos) {
        const estId = await garantirEstoque(produto.id, vid, dec(x.minimo) ?? 0);
        const ini = dec(x.inicial);
        if (ini > 0) await ajustarEstoque(estId, ini, x.existe ? 'entrada pelo cadastro do produto' : 'estoque inicial');
      }
      descartadas.forEach(removerImagem);
      avisar(novo ? 'Produto cadastrado' : 'Alterações salvas');
      nav('/admin/produtos');
    } catch (err) {
      enviadas.forEach(removerImagem);
      const storage = err?.__isStorageError || err?.statusCode;
      setErroGeral(storage ? 'Não foi possível enviar as fotos. Tente de novo; se continuar, confira o tamanho e o formato (JPG, PNG ou WebP até 5 MB).' : err?.message?.includes('Escolha') || err?.message?.includes('imagem') ? err.message : mensagemErro(err));
      setOcupado(false);
    }
  }

  if (carregando) return <Spinner />;
  if (falhaCarga) return <Erro texto={falhaCarga} tentar={carregar} />;

  return (
    <>
      <header className="adm-topo">
        <div><Link to="/admin/produtos" className="adm-voltar"><ArrowLeft size={16} aria-hidden /> Produtos</Link><h1>{novo ? 'Novo produto' : p.nome || 'Editar produto'}</h1></div>
      </header>
      <form onSubmit={salvar} className="adm-form" noValidate>
        <div className="adm-form-cols">
          <div className="adm-form-principal">
            <fieldset className="cartao">
              <legend>Informações</legend>
              <Campo rotulo="Nome do produto" erro={erros.nome}>{(a) => <input {...a} className="entrada" value={p.nome} onChange={set('nome')} maxLength={160} placeholder="Ex.: Ração Marca X Cães Adultos Frango" />}</Campo>
              <Campo rotulo="Descrição" opcional ajuda="Composição, indicação, modo de uso. Aparece na página do produto.">{(a) => <textarea {...a} className="entrada" rows="5" value={p.descricao} onChange={set('descricao')} maxLength={4000} />}</Campo>
              <div className="adm-grade">
                <Campo rotulo="Categoria" erro={erros.categoria_id}>{(a) => <select {...a} className="entrada" value={p.categoria_id} onChange={set('categoria_id')}><option value="">Escolha…</option>{principais.map((c) => <option key={c.id} value={c.id}>{c.nome}{c.ativo ? '' : ' (inativa)'}</option>)}</select>}</Campo>
                <Campo rotulo="Subcategoria" opcional ajuda={p.categoria_id && !subs.length ? 'Esta categoria não tem subcategorias.' : undefined}>{(a) => <select {...a} className="entrada" value={p.subcategoria_id} onChange={set('subcategoria_id')} disabled={!subs.length}><option value="">Nenhuma</option>{subs.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}</Campo>
                <Campo rotulo="Marca" opcional ajuda={!marcas.length ? <>Cadastre marcas em <Link to="/admin/marcas">Marcas</Link>.</> : undefined}>{(a) => <select {...a} className="entrada" value={p.marca_id} onChange={set('marca_id')}><option value="">Sem marca</option>{marcas.filter((m) => m.ativo || m.id === p.marca_id).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>}</Campo>
                <Campo rotulo="Animal" opcional>{(a) => <select {...a} className="entrada" value={p.animal} onChange={set('animal')}><option value="">—</option>{[...ANIMAIS, ...(p.animal && !ANIMAIS.includes(p.animal) ? [p.animal] : [])].map((x) => <option key={x}>{x}</option>)}</select>}</Campo>
                <Campo rotulo="Idade" opcional>{(a) => <input {...a} className="entrada" value={p.idade} onChange={set('idade')} placeholder="Filhote, adulto, sênior" />}</Campo>
                <Campo rotulo="Porte" opcional>{(a) => <input {...a} className="entrada" value={p.porte} onChange={set('porte')} placeholder="Pequeno, médio, grande" />}</Campo>
                <Campo rotulo="Indicação especial" opcional className="span2">{(a) => <input {...a} className="entrada" value={p.necessidade} onChange={set('necessidade')} placeholder="Castrados, light, sensíveis…" />}</Campo>
              </div>
            </fieldset>

            <fieldset className="cartao">
              <legend>Fotos</legend>
              <p className="campo-ajuda">A primeira foto é a principal (aparece nas vitrines). Até {MAX_FOTOS} fotos, JPG, PNG ou WebP com até 5 MB cada. Use somente fotos reais dos produtos.</p>
              <ul className="adm-fotos">
                {fotos.map((f, i) => (
                  <li key={f.chave} className={i === 0 ? 'principal' : ''}>
                    <img src={f.url || f.previa} alt={i === 0 ? 'Foto principal' : `Foto ${i + 1}`} />
                    {i === 0 ? <span className="adm-foto-selo">Principal</span> : <button type="button" className="adm-foto-bt" onClick={() => tornarPrincipal(f)} title="Usar como principal" aria-label={`Usar foto ${i + 1} como principal`}><Star size={16} /></button>}
                    <button type="button" className="adm-foto-bt adm-foto-x" onClick={() => tirarFoto(f)} aria-label={`Remover foto ${i + 1}`} title="Remover"><X size={16} /></button>
                    {!f.url && <span className="adm-foto-nova">nova</span>}
                  </li>))}
                {fotos.length < MAX_FOTOS && (
                  <li className="adm-foto-add"><label><ImagePlus size={26} aria-hidden /><span>Adicionar fotos</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={escolherFotos} className="sr" /></label></li>)}
              </ul>
              {fotos.some((f) => !f.url) && <p className="campo-ajuda">As fotos novas são enviadas quando você salvar.</p>}
            </fieldset>

            <fieldset className="cartao">
              <legend>Venda e preço</legend>
              <Campo rotulo="Como é vendido" ajuda={novo ? 'Por quilo: o cliente escolhe a quantidade em kg. Embalagem/unidade: o cliente escolhe uma opção (ex.: 3 kg, 15 kg ou tamanho P/M/G).' : 'A forma de venda não muda depois do cadastro.'}>
                {(a) => <select {...a} className="entrada" value={p.unidade_venda} onChange={set('unidade_venda')} disabled={!novo}>
                  <option value="embalagem">Por embalagem (pacotes de peso fixo)</option><option value="unidade">Por unidade (acessórios, brinquedos…)</option><option value="kg">Por quilo (a granel)</option></select>}
              </Campo>
              {kg ? (<>
                <div className="adm-grade">
                  <Campo rotulo="Preço por kg (R$)" erro={erros.preco_por_kg}>{(a) => <input {...a} className="entrada" inputMode="decimal" value={p.preco_por_kg} onChange={set('preco_por_kg')} placeholder="0,00" />}</Campo>
                  <Campo rotulo="Preço promocional por kg" opcional erro={erros.preco_promocional_kg}>{(a) => <input {...a} className="entrada" inputMode="decimal" value={p.preco_promocional_kg} onChange={set('preco_promocional_kg')} placeholder="0,00" />}</Campo>
                  <Campo rotulo="Quantidade mínima (kg)" erro={erros.qtd_minima_kg}>{(a) => <input {...a} className="entrada" inputMode="decimal" value={p.qtd_minima_kg} onChange={set('qtd_minima_kg')} />}</Campo>
                  <Campo rotulo="Incremento (kg)" erro={erros.incremento_kg} ajuda="Ex.: 0,5 permite 1 kg, 1,5 kg, 2 kg…">{(a) => <input {...a} className="entrada" inputMode="decimal" value={p.incremento_kg} onChange={set('incremento_kg')} />}</Campo>
                </div>
                <h3 className="adm-sub">Estoque (kg)</h3>
                <div className="adm-grade">
                  {est.existe && <div className="campo"><span className="rotulo">Em estoque</span><b className="adm-valor">{numero(est.atual)} kg</b></div>}
                  <Campo rotulo={est.existe ? 'Adicionar ao estoque (kg)' : 'Estoque inicial (kg)'} opcional erro={erros.estoque}>{(a) => <input {...a} className="entrada" inputMode="decimal" value={est.inicial} onChange={(e) => setEst({ ...est, inicial: e.target.value })} placeholder="0" />}</Campo>
                  <Campo rotulo="Estoque mínimo (alerta)" ajuda="Avisa no painel quando o estoque ficar abaixo.">{(a) => <input {...a} className="entrada" inputMode="decimal" value={est.minimo} onChange={(e) => setEst({ ...est, minimo: e.target.value })} />}</Campo>
                </div>
              </>) : (<>
                <h3 className="adm-sub">Opções de venda</h3>
                {erros.vars && <p className="campo-msg-erro" role="alert">{erros.vars}</p>}
                {vars.map((v, i) => (
                  <div className={`adm-var${erros[`var_${v.chave}`] ? ' com-erro' : ''}`} key={v.chave}>
                    <div className="adm-var-topo"><b>Opção {i + 1}</b>
                      <button type="button" className="icone-bt perigo" onClick={() => tirarVar(v)} aria-label={`Remover opção ${i + 1}`} title="Remover opção"><Trash2 size={16} /></button></div>
                    <div className="adm-grade adm-grade-var">
                      <Campo rotulo="Nome da opção">{(a) => <input {...a} className="entrada" value={v.rotulo} onChange={(e) => setVar(v.chave, 'rotulo', e.target.value)} placeholder={p.unidade_venda === 'unidade' ? 'Ex.: Tamanho M' : 'Ex.: 15 kg'} />}</Campo>
                      <Campo rotulo="Peso (kg)" opcional={p.unidade_venda === 'unidade'}>{(a) => <input {...a} className="entrada" inputMode="decimal" value={v.peso_kg} onChange={(e) => setVar(v.chave, 'peso_kg', e.target.value)} placeholder="0" />}</Campo>
                      <Campo rotulo="Preço (R$)">{(a) => <input {...a} className="entrada" inputMode="decimal" value={v.preco} onChange={(e) => setVar(v.chave, 'preco', e.target.value)} placeholder="0,00" />}</Campo>
                      <Campo rotulo="Preço promocional" opcional>{(a) => <input {...a} className="entrada" inputMode="decimal" value={v.preco_promocional} onChange={(e) => setVar(v.chave, 'preco_promocional', e.target.value)} placeholder="0,00" />}</Campo>
                      <Campo rotulo="Código (SKU)" opcional>{(a) => <input {...a} className="entrada" value={v.sku} onChange={(e) => setVar(v.chave, 'sku', e.target.value)} />}</Campo>
                      {v.existe && <div className="campo"><span className="rotulo">Em estoque</span><b className="adm-valor">{numero(v.atual)} un</b></div>}
                      <Campo rotulo={v.existe ? 'Adicionar ao estoque' : 'Estoque inicial'} opcional>{(a) => <input {...a} className="entrada" inputMode="numeric" value={v.inicial} onChange={(e) => setVar(v.chave, 'inicial', e.target.value)} placeholder="0" />}</Campo>
                      <Campo rotulo="Estoque mínimo">{(a) => <input {...a} className="entrada" inputMode="numeric" value={v.minimo} onChange={(e) => setVar(v.chave, 'minimo', e.target.value)} />}</Campo>
                    </div>
                    {erros[`var_${v.chave}`] && <p className="campo-msg-erro" role="alert">{erros[`var_${v.chave}`]}</p>}
                  </div>))}
                <button type="button" className="btn btn-sec btn-pq" onClick={() => setVars((l) => [...l, novaVar()])}><Plus size={16} aria-hidden /> Adicionar opção</button>
              </>)}
              {!novo && <p className="campo-ajuda">Para retirar quantidades ou ver o histórico, use a tela <Link to="/admin/estoque">Estoque</Link>.</p>}
            </fieldset>
          </div>

          <aside className="adm-form-lado">
            <fieldset className="cartao">
              <legend>Publicação</legend>
              <label className="toggle-linha"><input type="checkbox" className="toggle" checked={p.ativo} onChange={set('ativo')} /><span><b>Publicado na loja</b><small>Desligado, o produto fica oculto para os clientes.</small></span></label>
              <label className="toggle-linha"><input type="checkbox" className="toggle" checked={p.destaque} onChange={set('destaque')} /><span><b>Destaque</b><small>Aparece em “Recomendados” na página inicial.</small></span></label>
            </fieldset>
            <div className="adm-form-acoes">
              {erroGeral && <p className="campo-msg-erro" role="alert">{erroGeral}</p>}
              <button className="btn btn-primario btn-bloco" disabled={ocupado}>{ocupado ? 'Salvando…' : novo ? 'Cadastrar produto' : 'Salvar alterações'}</button>
              <Link className="btn btn-sec btn-bloco" to="/admin/produtos">Cancelar</Link>
            </div>
          </aside>
        </div>
      </form>
    </>
  );
}
