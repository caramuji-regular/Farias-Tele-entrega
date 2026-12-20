import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { useTravaRolagem } from '../../hooks/useTravaRolagem';
import { norm, plural } from '../../lib/texto';
import { descontoPct, emPromocao, precoCartao } from '../../lib/preco';
import { moeda } from '../../lib/format';
import { casaBusca } from '../../components/layout/Busca';
import ProductCard from '../../components/produto/ProductCard';
import { Erro, GradeSkeleton, Vazio } from '../../components/ui/Estados';

const PESOS = { ate1: ['Até 1 kg', 0, 1], '1a3': ['1 a 3 kg', 1, 3], '3a10': ['3 a 10 kg', 3, 10], '10a15': ['10 a 15 kg', 10, 15], mais15: ['Acima de 15 kg', 15, Infinity] };
const FAIXAS_PRECO = [[0, 50], [50, 100], [100, 200], [200, null]];
const ORDENS = { relevancia: 'Mais relevantes', populares: 'Mais vendidos', novidades: 'Novidades', menor: 'Menor preço', maior: 'Maior preço', desconto: 'Maior desconto', nome: 'Nome (A–Z)' };
const POR_PAGINA = 24;
const lista = (v) => (v ? v.split(',').filter(Boolean) : []);

export default function Catalogo() {
  const { produtos, marcas, arvore, categoriaPorSlug, categoriaPorId, popularidade, carregandoCatalogo, erroCatalogo, recarregar } = useLoja();
  const [sp, setSp] = useSearchParams();
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [limite, setLimite] = useState(POR_PAGINA);
  useTravaRolagem(filtrosAbertos, () => setFiltrosAbertos(false));

  const f = {
    q: sp.get('q') || '', categoria: sp.get('categoria') || '', sub: sp.get('sub') || '', marcas: lista(sp.get('marca')), pesos: lista(sp.get('peso')),
    min: sp.get('min') || '', max: sp.get('max') || '', venda: sp.get('venda') || '', promo: sp.get('promo') === '1', livres: sp.get('livres') === '1',
    destaque: sp.get('destaque') === '1', ordem: sp.get('ordem') || (sp.get('q') ? 'relevancia' : 'populares'),
  };
  const set = (mudancas) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(mudancas)) {
      const val = Array.isArray(v) ? v.join(',') : v;
      if (val === '' || val === false || val == null) n.delete(k); else n.set(k, val === true ? '1' : val);
    }
    setSp(n, { replace: true });
  };
  const alternarLista = (k, atual, v) => set({ [k]: atual.includes(v) ? atual.filter((x) => x !== v) : [...atual, v] });
  useEffect(() => { setLimite(POR_PAGINA); }, [sp]);

  const cat = categoriaPorSlug(f.categoria);
  const sub = categoriaPorSlug(f.sub);
  useTitulo(sub?.nome || cat?.nome || (f.q ? `Busca: ${f.q}` : f.promo ? 'Ofertas' : 'Produtos'));

  // Filtra em duas etapas: "base" (busca + categoria) para as contagens laterais, depois o resto.
  const { base, resultado } = useMemo(() => {
    const termos = norm(f.q).split(/\s+/).filter(Boolean);
    const marcaIds = f.marcas.map((s) => marcas.find((m) => m.slug === s)?.id).filter(Boolean);
    const min = Number(String(f.min).replace(',', '.')) || 0;
    const max = Number(String(f.max).replace(',', '.')) || Infinity;
    const b = produtos.filter((p) => {
      if (termos.length && !casaBusca(p, termos, categoriaPorId(p.categoria_id))) return false;
      if (cat && p.categoria_id !== cat.id) return false;
      if (sub && p.subcategoria_id !== sub.id) return false;
      return true;
    });
    const r = b.filter((p) => {
      if (marcaIds.length && !marcaIds.includes(p.marca_id)) return false;
      if (f.venda && p.tipo_venda !== f.venda) return false;
      if (f.promo && !emPromocao(p)) return false;
      if (f.livres && !p.disponivel) return false;
      if (f.destaque && !p.destaque) return false;
      const pr = precoCartao(p)?.atual;
      if ((min > 0 || max < Infinity) && (pr == null || pr < min || pr > max)) return false;
      if (f.pesos.length) {
        const pesos = p.tipo_venda === 'fracionado' ? [] : p.variacoes.map((v) => Number(v.peso_kg)).filter((w) => w > 0);
        if (!f.pesos.some((k) => PESOS[k] && pesos.some((w) => w > PESOS[k][1] && w <= PESOS[k][2]))) return false;
      }
      return true;
    });
    const preco = (p) => precoCartao(p)?.atual ?? Infinity;
    const relev = (p) => (termos.length ? (norm(p.nome).startsWith(termos[0]) ? 0 : norm(p.nome).includes(termos[0]) ? 1 : 2) : 0);
    const cmp = {
      relevancia: (a, b2) => relev(a) - relev(b2) || popularidade(a.id) - popularidade(b2.id) || a.nome.localeCompare(b2.nome, 'pt-BR'),
      populares: (a, b2) => popularidade(a.id) - popularidade(b2.id) || Number(b2.destaque) - Number(a.destaque) || a.nome.localeCompare(b2.nome, 'pt-BR'),
      novidades: (a, b2) => b2.criado_em.localeCompare(a.criado_em),
      menor: (a, b2) => preco(a) - preco(b2),
      maior: (a, b2) => (preco(b2) === Infinity ? -1 : preco(b2)) - (preco(a) === Infinity ? -1 : preco(a)),
      desconto: (a, b2) => { const d = (p) => { const c = precoCartao(p); return c ? descontoPct(c.atual, c.original) : 0; }; return d(b2) - d(a); },
      nome: (a, b2) => a.nome.localeCompare(b2.nome, 'pt-BR'),
    }[f.ordem] || (() => 0);
    return { base: b, resultado: r.sort((a, b2) => Number(b2.disponivel) - Number(a.disponivel) || cmp(a, b2)) };
  }, [produtos, sp, marcas, cat, sub, categoriaPorId, popularidade]); // eslint-disable-line react-hooks/exhaustive-deps

  const contaMarca = (id) => base.filter((p) => p.marca_id === id).length;
  const contaCat = (c) => produtos.filter((p) => p.categoria_id === c.id).length;
  const contaSub = (c) => produtos.filter((p) => p.subcategoria_id === c.id).length;
  const noCat = arvore.find((c) => c.id === cat?.id);

  const chips = [
    f.q && ['q', `“${f.q}”`],
    cat && ['categoria', cat.nome, { categoria: '', sub: '' }],
    sub && ['sub', sub.nome],
    ...f.marcas.map((s) => ['marca', marcas.find((m) => m.slug === s)?.nome || s, { marca: f.marcas.filter((x) => x !== s) }]),
    ...f.pesos.map((k) => ['peso', PESOS[k]?.[0] || k, { peso: f.pesos.filter((x) => x !== k) }]),
    (f.min || f.max) && ['preco', `${f.min ? moeda(f.min) : 'R$ 0'} – ${f.max ? moeda(f.max) : 'sem limite'}`, { min: '', max: '' }],
    f.venda && ['venda', f.venda === 'fracionado' ? 'Por quilo' : 'Embalagem/unidade'],
    f.promo && ['promo', 'Ofertas'], f.livres && ['livres', 'Disponíveis'], f.destaque && ['destaque', 'Recomendados'],
  ].filter(Boolean);
  const limparTudo = () => setSp(f.ordem && sp.get('ordem') ? { ordem: f.ordem } : {}, { replace: true });

  const Filtros = (
    <div className="filtros-corpo">
      <div className="filtro">
        <h3>Categorias</h3>
        <ul className="filtro-cats">
          <li><button className={!cat ? 'ativo' : ''} onClick={() => set({ categoria: '', sub: '' })}>Todas <span>{produtos.length}</span></button></li>
          {arvore.map((c) => (
            <li key={c.id}>
              <button className={cat?.id === c.id && !sub ? 'ativo' : ''} onClick={() => set({ categoria: c.slug, sub: '' })}>{c.nome} <span>{contaCat(c)}</span></button>
              {cat?.id === c.id && c.filhas.length > 0 && (
                <ul>{c.filhas.map((s) => <li key={s.id}><button className={sub?.id === s.id ? 'ativo' : ''} onClick={() => set({ categoria: c.slug, sub: s.slug })}>{s.nome} <span>{contaSub(s)}</span></button></li>)}</ul>)}
            </li>))}
        </ul>
      </div>
      {marcas.length > 0 && (
        <div className="filtro"><h3>Marcas</h3>
          <div className="filtro-checks">{marcas.map((m) => { const n = contaMarca(m.id); return (
            <label key={m.id} className={`check${n === 0 && !f.marcas.includes(m.slug) ? ' apagado' : ''}`}><input type="checkbox" checked={f.marcas.includes(m.slug)} onChange={() => alternarLista('marca', f.marcas, m.slug)} /> {m.nome} <span>{n}</span></label>); })}</div>
        </div>)}
      <div className="filtro"><h3>Faixa de preço</h3>
        <div className="faixas">{FAIXAS_PRECO.map(([a, b]) => {
          const on = String(f.min || 0) === String(a) && String(f.max || '') === String(b ?? '');
          return <button key={a} className={`chip${on ? ' ativo' : ''}`} onClick={() => set(on ? { min: '', max: '' } : { min: a || '', max: b ?? '' })}>{b ? (a ? `${moeda(a)} a ${moeda(b)}` : `Até ${moeda(b)}`) : `Acima de ${moeda(a)}`}</button>; })}</div>
        <div className="preco-campos">
          <label><span>Mín.</span><input inputMode="decimal" placeholder="0" value={f.min} onChange={(e) => set({ min: e.target.value.replace(/[^\d,.]/g, '') })} aria-label="Preço mínimo" /></label>
          <span aria-hidden>—</span>
          <label><span>Máx.</span><input inputMode="decimal" placeholder="∞" value={f.max} onChange={(e) => set({ max: e.target.value.replace(/[^\d,.]/g, '') })} aria-label="Preço máximo" /></label>
        </div>
      </div>
      <div className="filtro"><h3>Peso da embalagem</h3>
        <div className="filtro-checks">{Object.entries(PESOS).map(([k, [r]]) => <label key={k} className="check"><input type="checkbox" checked={f.pesos.includes(k)} onChange={() => alternarLista('peso', f.pesos, k)} /> {r}</label>)}</div>
      </div>
      <div className="filtro"><h3>Como é vendido</h3>
        <div className="faixas">{[['', 'Todos'], ['fracionado', 'Por quilo'], ['embalagem', 'Embalagem/unidade']].map(([v, r]) => <button key={v} className={`chip${f.venda === v ? ' ativo' : ''}`} onClick={() => set({ venda: v })}>{r}</button>)}</div>
      </div>
      <div className="filtro filtro-toggles">
        <label className="toggle"><input type="checkbox" checked={f.promo} onChange={(e) => set({ promo: e.target.checked })} /><span /> Só ofertas</label>
        <label className="toggle"><input type="checkbox" checked={f.livres} onChange={(e) => set({ livres: e.target.checked })} /><span /> Só disponíveis</label>
      </div>
    </div>
  );

  return (
    <div className="container catalogo">
      <nav className="migalhas" aria-label="Você está em">
        <Link to="/">Início</Link><ChevronRight size={14} aria-hidden />
        {cat ? <><Link to="/produtos">Produtos</Link><ChevronRight size={14} aria-hidden />{sub ? <><Link to={`/produtos?categoria=${cat.slug}`}>{cat.nome}</Link><ChevronRight size={14} aria-hidden /><span>{sub.nome}</span></> : <span>{cat.nome}</span>}</> : <span>Produtos</span>}
      </nav>
      <header className="cat-cabecalho">
        <div>
          <h1>{sub?.nome || cat?.nome || (f.q ? <>Resultados para “{f.q}”</> : f.promo ? 'Ofertas especiais' : 'Todos os produtos')}</h1>
          {(sub || cat)?.descricao && <p className="secao-sub">{(sub || cat).descricao}</p>}
        </div>
        {noCat?.filhas.length > 0 && (
          <div className="subcats">{noCat.filhas.map((s) => <button key={s.id} className={`chip${sub?.id === s.id ? ' ativo' : ''}`} onClick={() => set({ sub: sub?.id === s.id ? '' : s.slug })}>{s.nome}</button>)}</div>)}
      </header>

      <div className="cat-corpo">
        <aside className="filtros-lateral" aria-label="Filtros">{Filtros}</aside>
        <section aria-live="polite" aria-busy={carregandoCatalogo}>
          <div className="cat-barra">
            <button className="btn btn-sec btn-filtros" onClick={() => setFiltrosAbertos(true)}><SlidersHorizontal size={18} aria-hidden /> Filtros{chips.length ? ` (${chips.length})` : ''}</button>
            <span className="cat-total">{plural(resultado.length, 'produto', 'produtos')}</span>
            <label className="ordenar"><span>Ordenar por</span>
              <select value={f.ordem} onChange={(e) => set({ ordem: e.target.value })}>{Object.entries(ORDENS).filter(([k]) => k !== 'relevancia' || f.q).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></label>
          </div>
          {chips.length > 0 && (
            <div className="chips-ativos">
              {chips.map(([k, r, m]) => <button key={`${k}${r}`} className="chip chip-remover" onClick={() => set(m || { [k]: '' })} aria-label={`Remover filtro ${r}`}>{r} <X size={14} aria-hidden /></button>)}
              <button className="link-limpar" onClick={limparTudo}>Limpar tudo</button>
            </div>)}
          {carregandoCatalogo ? <GradeSkeleton n={8} />
            : erroCatalogo ? <Erro texto="Não foi possível carregar os produtos." tentar={recarregar} />
            : produtos.length === 0 ? <Vazio titulo="Produtos em cadastro" texto="Esta loja está cadastrando os produtos. Volte em breve ou fale com a gente pelo WhatsApp." />
            : resultado.length === 0 ? <Vazio titulo="Nada encontrado" texto="Nenhum produto com esses filtros. Tente remover algum filtro ou buscar outro termo."><button className="btn btn-sec" onClick={limparTudo}>Limpar filtros</button></Vazio>
            : (<>
              <div className="grade-produtos">{resultado.slice(0, limite).map((p, i) => <ProductCard key={p.id} produto={p} posicao={i % POR_PAGINA} />)}</div>
              {resultado.length > limite && (
                <div className="mais"><p>Mostrando {limite} de {resultado.length}</p><button className="btn btn-sec" onClick={() => setLimite(limite + POR_PAGINA)}>Carregar mais produtos</button></div>)}
            </>)}
        </section>
      </div>

      {filtrosAbertos && (
        <div className="filtros-gaveta-fundo" onMouseDown={(e) => e.target === e.currentTarget && setFiltrosAbertos(false)}>
          <aside className="filtros-gaveta" role="dialog" aria-modal="true" aria-label="Filtros">
            <header><h2>Filtrar</h2><button className="icone-bt" onClick={() => setFiltrosAbertos(false)} aria-label="Fechar filtros"><X size={22} /></button></header>
            {Filtros}
            <footer><button className="btn btn-sec" onClick={limparTudo}>Limpar</button><button className="btn btn-primario" onClick={() => setFiltrosAbertos(false)}>Ver {plural(resultado.length, 'produto', 'produtos')}</button></footer>
          </aside>
        </div>)}
    </div>
  );
}
