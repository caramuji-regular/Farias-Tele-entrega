import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { listarBanners, listarCatalogo, listarCategorias, listarMarcas, listarRegioes, maisVendidosIds, obterLoja } from '../services/catalogoService';
import { arvoreCategorias } from '../lib/categorias';

const Ctx = createContext(null);
export const useLoja = () => useContext(Ctx);

// Carrega a loja uma vez e mantém o catálogo em memória: navegação, busca e filtros ficam instantâneos.
export function LojaProvider({ slug, children }) {
  const [base, setBase] = useState({ carregando: true, erro: null, loja: null });
  const [dados, setDados] = useState({ carregando: true, erro: null, produtos: [], categorias: [], marcas: [], regioes: [], banners: [], top: [] });

  useEffect(() => {
    let vivo = true;
    obterLoja(slug)
      .then((loja) => vivo && setBase({ carregando: false, erro: null, loja }))
      .catch((erro) => vivo && setBase({ carregando: false, erro, loja: null }));
    return () => { vivo = false; };
  }, [slug]);

  const carregarCatalogo = useCallback(async (lojaId) => {
    setDados((d) => ({ ...d, carregando: true, erro: null }));
    const opc = (p) => p.catch(() => []);
    try {
      const [produtos, categorias, marcas, regioes, banners, top] = await Promise.all([
        listarCatalogo(lojaId), opc(listarCategorias(lojaId)), opc(listarMarcas(lojaId)), opc(listarRegioes(lojaId)), opc(listarBanners(lojaId)), maisVendidosIds(slug),
      ]);
      setDados({ carregando: false, erro: null, produtos, categorias, marcas, regioes, banners, top });
    } catch (erro) { setDados((d) => ({ ...d, carregando: false, erro })); }
  }, [slug]);

  useEffect(() => { if (base.loja) carregarCatalogo(base.loja.id); }, [base.loja, carregarCatalogo]);

  const valor = useMemo(() => {
    const arvore = arvoreCategorias(dados.categorias);
    const porSlug = new Map(dados.categorias.map((c) => [c.slug, c]));
    const porId = new Map(dados.categorias.map((c) => [c.id, c]));
    const rank = new Map(dados.top.map((id, i) => [id, i]));
    return {
      ...base, info: base.loja?.info || {}, ...dados, carregandoCatalogo: dados.carregando, erroCatalogo: dados.erro,
      arvore, categoriaPorSlug: (s) => porSlug.get(s), categoriaPorId: (id) => porId.get(id),
      popularidade: (id) => (rank.has(id) ? rank.get(id) : Infinity),
      recarregar: () => base.loja && carregarCatalogo(base.loja.id),
    };
  }, [base, dados, carregarCatalogo]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
