import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useDebounce } from '../../hooks/useDebounce';
import { norm } from '../../lib/texto';
import { precoCartao } from '../../lib/preco';
import { moeda } from '../../lib/format';
import ImagemProduto from '../produto/ImagemProduto';

export const casaBusca = (p, termos, cat) => {
  const alvo = norm([p.nome, p.marca?.nome, cat?.nome, p.animal, p.idade, p.porte, p.necessidade, p.descricao, ...(p.variacoes || []).map((v) => v.rotulo)].join(' '));
  return termos.every((t) => alvo.includes(t));
};

// Busca com sugestões instantâneas (catálogo já está em memória).
export default function Busca({ onBuscar, autoFocus, className = '' }) {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { produtos, categoriaPorId, categorias } = useLoja();
  const [q, setQ] = useState(sp.get('q') || '');
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const deb = useDebounce(q, 120);
  const caixa = useRef(null);
  const lista = useId();

  useEffect(() => { setQ(sp.get('q') || ''); }, [sp]);
  useEffect(() => {
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false);
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, []);

  const { itens, cats } = useMemo(() => {
    const termos = norm(deb).split(/\s+/).filter(Boolean);
    if (!termos.length) return { itens: [], cats: [] };
    return {
      itens: produtos.filter((p) => casaBusca(p, termos, categoriaPorId(p.categoria_id))).slice(0, 6),
      cats: categorias.filter((c) => termos.every((t) => norm(c.nome).includes(t))).slice(0, 3),
    };
  }, [deb, produtos, categorias, categoriaPorId]);

  const ir = (url) => { setAberto(false); setAtivo(-1); onBuscar?.(); nav(url); };
  const enviar = (e) => {
    e.preventDefault();
    if (ativo >= 0 && itens[ativo]) return ir(`/produto/${itens[ativo].id}`);
    const t = q.trim();
    return ir(`/produtos${t ? `?q=${encodeURIComponent(t)}` : ''}`);
  };
  const tecla = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAberto(true); setAtivo((a) => Math.min(itens.length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((a) => Math.max(-1, a - 1)); }
    if (e.key === 'Escape') setAberto(false);
  };
  const mostrar = aberto && deb.trim().length > 0;

  return (
    <form className={`busca ${className}`} role="search" onSubmit={enviar} ref={caixa}>
      <Search className="busca-lupa" size={20} aria-hidden />
      <input type="search" name="q" value={q} autoFocus={autoFocus} autoComplete="off"
        placeholder="Busque por ração, marca, petisco…" aria-label="Buscar produtos"
        role="combobox" aria-expanded={mostrar} aria-controls={lista} aria-autocomplete="list"
        aria-activedescendant={ativo >= 0 ? `${lista}-${ativo}` : undefined}
        onChange={(e) => { setQ(e.target.value); setAberto(true); setAtivo(-1); }} onFocus={() => setAberto(true)} onKeyDown={tecla} />
      {q && <button type="button" className="busca-limpar" onClick={() => { setQ(''); setAberto(false); }} aria-label="Limpar busca"><X size={16} /></button>}
      <button className="busca-ir" type="submit">Buscar</button>
      {mostrar && (
        <div className="sugestoes" id={lista} role="listbox" aria-label="Sugestões">
          {cats.length > 0 && <div className="sug-cats">{cats.map((c) => <Link key={c.id} to={`/produtos?categoria=${c.slug}`} onClick={() => ir(`/produtos?categoria=${c.slug}`)} className="chip">{c.nome}</Link>)}</div>}
          {itens.length === 0 && cats.length === 0 && <p className="sug-vazio">Nenhum produto encontrado para “{deb}”.</p>}
          {itens.map((p, i) => { const pr = precoCartao(p); return (
            <button type="button" key={p.id} id={`${lista}-${i}`} role="option" aria-selected={i === ativo} className={`sug-item${i === ativo ? ' ativo' : ''}`} onClick={() => ir(`/produto/${p.id}`)}>
              <ImagemProduto src={p.imagem_url} alt="" tamanho="sm" />
              <span className="sug-txt"><strong>{p.nome}</strong><small>{p.marca?.nome}</small></span>
              {pr && <span className="sug-preco">{moeda(pr.atual)}{pr.porKg ? '/kg' : ''}</span>}
            </button>); })}
          {itens.length > 0 && <button type="submit" className="sug-todos">Ver todos os resultados</button>}
        </div>)}
    </form>
  );
}
