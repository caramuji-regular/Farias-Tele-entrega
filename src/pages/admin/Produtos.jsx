import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { alternarProduto, excluirProduto, listarProdutos } from '../../services/admin/produtosService';
import { listarTabela } from '../../services/admin/cadastrosService';
import { removerImagem } from '../../integrations/supabase/storage';
import { mensagemErro } from '../../lib/erros';
import { moeda, numero } from '../../lib/format';
import { norm } from '../../lib/texto';
import { UNIDADES } from '../../lib/preco';
import ImagemProduto from '../../components/produto/ImagemProduto';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';
import { useConfirmar } from '../../components/ui/Confirmar';

function precoTxt(p) {
  if (p.tipo_venda === 'fracionado') return <>{p.preco_promocional_kg && <s>{moeda(p.preco_por_kg)}</s>} {moeda(p.preco_promocional_kg || p.preco_por_kg)}/kg</>;
  if (!p.variacoes.length) return <span className="texto-erro">sem opções</span>;
  const precos = p.variacoes.map((v) => Number(v.preco_promocional || v.preco));
  return <>{p.variacoes.length > 1 && <small>a partir de </small>}{moeda(Math.min(...precos))}</>;
}

export default function Produtos() {
  const { loja } = useAuth();
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const nav = useNavigate();
  const lista = useAsync(() => listarProdutos(loja.id), [loja.id]);
  const cats = useAsync(() => listarTabela(loja.id, 'categorias', 'ordem'), [loja.id]);
  const [busca, setBusca] = useState('');
  const [cat, setCat] = useState('');
  const [filtro, setFiltro] = useState('');

  const f = useMemo(() => {
    const t = norm(busca);
    return (lista.dados || []).filter((p) => {
      if (t && !norm(`${p.nome} ${p.marca?.nome || ''}`).includes(t)) return false;
      if (cat && p.categoria_id !== cat) return false;
      if (filtro === 'ativos' && !p.ativo) return false;
      if (filtro === 'ocultos' && p.ativo) return false;
      if (filtro === 'sem_estoque' && p.estoque_total > 0) return false;
      if (filtro === 'promo' && !(p.preco_promocional_kg || p.variacoes.some((v) => v.preco_promocional))) return false;
      if (filtro === 'sem_foto' && p.imagem_url) return false;
      return true;
    });
  }, [lista.dados, busca, cat, filtro]);

  async function alternar(p, campo) {
    try {
      await alternarProduto(loja.id, p.id, { [campo]: !p[campo] });
      lista.setDados((l) => l.map((x) => (x.id === p.id ? { ...x, [campo]: !p[campo] } : x)));
      avisar(campo === 'ativo' ? (p.ativo ? 'Produto ocultado da loja' : 'Produto publicado na loja') : (p.destaque ? 'Removido dos destaques' : 'Marcado como destaque'));
    } catch (e) { avisar(mensagemErro(e), { tipo: 'erro' }); }
  }
  async function excluir(p) {
    if (!(await confirmar({ titulo: 'Excluir produto', texto: `Excluir “${p.nome}” definitivamente? Esta ação não pode ser desfeita.`, acao: 'Excluir', perigo: true }))) return;
    try {
      await excluirProduto(loja.id, p.id);
      if (p.imagem_url) removerImagem(p.imagem_url);
      lista.setDados((l) => l.filter((x) => x.id !== p.id));
      avisar('Produto excluído');
    } catch (e) {
      avisar(e?.code === '23503' ? `“${p.nome}” já tem pedidos e não pode ser excluído. Use “Ocultar” para tirá-lo da loja.` : mensagemErro(e), { tipo: 'erro', duracao: 6000 });
    }
  }
  const nomeCat = (id) => cats.dados?.find((c) => c.id === id)?.nome;

  return (
    <>
      <header className="adm-topo">
        <div><h1>Produtos</h1><p className="texto-suave">{lista.dados ? `${lista.dados.length} cadastrados · ${lista.dados.filter((p) => p.ativo).length} publicados` : ' '}</p></div>
        <div className="adm-topo-acoes"><Link className="btn btn-primario" to="/admin/produtos/novo"><Plus size={18} aria-hidden /> Novo produto</Link></div>
      </header>
      <div className="adm-filtros">
        <label className="adm-busca"><Search size={18} aria-hidden /><input type="search" placeholder="Buscar por nome ou marca" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto" /></label>
        <select className="entrada" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria"><option value="">Todas as categorias</option>{(cats.dados || []).filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
        <select className="entrada" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Situação">
          <option value="">Todas as situações</option><option value="ativos">Publicados</option><option value="ocultos">Ocultos</option><option value="sem_estoque">Sem estoque</option><option value="promo">Em promoção</option><option value="sem_foto">Sem foto</option></select>
      </div>
      {lista.erro ? <Erro texto="Não foi possível carregar os produtos." tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        lista.dados.length === 0 ? <Vazio titulo="Nenhum produto cadastrado" texto="Cadastre o primeiro produto com fotos, preços e estoque. Ele aparece na loja assim que for publicado."><Link className="btn btn-primario" to="/admin/produtos/novo"><Plus size={18} aria-hidden /> Cadastrar produto</Link></Vazio> :
        f.length === 0 ? <Vazio titulo="Nada encontrado" texto="Nenhum produto com esses filtros." /> : (
          <div className="adm-tabela-wrap">
            <table className="adm-tabela adm-produtos">
              <thead><tr><th>Produto</th><th>Categoria</th><th>Venda</th><th className="num">Preço</th><th className="num">Estoque</th><th>Situação</th><th><span className="sr">Ações</span></th></tr></thead>
              <tbody>{f.map((p) => (
                <tr key={p.id} className={p.ativo ? '' : 'inativo'}>
                  <td data-rotulo="Produto"><button className="adm-prod" onClick={() => nav(`/admin/produtos/${p.id}`)}>
                    <ImagemProduto src={p.imagem_url} alt="" tamanho="sm" />
                    <span><b>{p.nome}</b><small>{p.marca?.nome || 'Sem marca'}</small></span></button></td>
                  <td data-rotulo="Categoria">{nomeCat(p.categoria_id) || '—'}{p.subcategoria_id && <small className="bloco">{nomeCat(p.subcategoria_id)}</small>}</td>
                  <td data-rotulo="Venda">{UNIDADES[p.unidade_venda]?.replace(' (a granel)', '') || '—'}</td>
                  <td data-rotulo="Preço" className="num adm-preco">{precoTxt(p)}</td>
                  <td data-rotulo="Estoque" className="num">{!p.estoque_cadastrado ? <span className="status status-alerta">não cadastrado</span> : p.estoque_total > 0 ? `${numero(p.estoque_total)} ${p.tipo_venda === 'fracionado' ? 'kg' : 'un'}` : <span className="status status-alerta">esgotado</span>}</td>
                  <td data-rotulo="Situação"><span className={`status ${p.ativo ? 'status-ok' : 'status-off'}`}>{p.ativo ? 'Publicado' : 'Oculto'}</span></td>
                  <td className="adm-acoes-linha">
                    <button className={`icone-bt${p.destaque ? ' marcado' : ''}`} onClick={() => alternar(p, 'destaque')} aria-label={p.destaque ? 'Remover destaque' : 'Marcar destaque'} title={p.destaque ? 'Remover destaque' : 'Marcar como destaque'}><Star size={18} fill={p.destaque ? 'currentColor' : 'none'} /></button>
                    <button className="icone-bt" onClick={() => alternar(p, 'ativo')} aria-label={p.ativo ? `Ocultar ${p.nome}` : `Publicar ${p.nome}`} title={p.ativo ? 'Ocultar da loja' : 'Publicar na loja'}>{p.ativo ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                    <Link className="icone-bt" to={`/admin/produtos/${p.id}`} aria-label={`Editar ${p.nome}`} title="Editar"><Pencil size={18} /></Link>
                    <button className="icone-bt perigo" onClick={() => excluir(p)} aria-label={`Excluir ${p.nome}`} title="Excluir"><Trash2 size={18} /></button>
                  </td>
                </tr>))}</tbody>
            </table>
          </div>)}
    </>
  );
}
