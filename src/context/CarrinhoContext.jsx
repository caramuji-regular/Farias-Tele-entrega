import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { arredonda3, totalLinha } from '../lib/format';
import { precoKg, precoVariacao } from '../lib/preco';
import { useArmazenado } from '../hooks/useArmazenado';
import { useLoja } from './LojaContext';

const Ctx = createContext(null);
export const useCarrinho = () => useContext(Ctx);

// Item do carrinho a partir de um produto do catálogo (e da variação escolhida, se houver).
export function itemDoProduto(p, variacao, quantidade) {
  const frac = p.tipo_venda === 'fracionado';
  const pr = frac ? precoKg(p) : precoVariacao(variacao);
  return {
    produto_id: p.id, variacao_id: frac ? null : variacao.id, tipo_venda: p.tipo_venda, unidade_venda: p.unidade_venda,
    nome: p.nome, rotulo: frac ? null : variacao.rotulo, marca: p.marca?.nome || null, imagem: p.imagem_url || null,
    preco_unitario: pr.atual, preco_original: pr.original,
    quantidade: quantidade ?? (frac ? Number(p.qtd_minima_kg || 1) : 1),
    min: frac ? Number(p.qtd_minima_kg || 1) : 1, passo: frac ? Number(p.incremento_kg || 0.5) : 1,
  };
}

export function CarrinhoProvider({ slug, children }) {
  const [itens, setItens] = useArmazenado(`farias:carrinho:${slug}`, []);
  const [aberto, setAberto] = useState(false);
  const { produtos, carregandoCatalogo } = useLoja();

  // Ao abrir a loja, atualiza preços e disponibilidade dos itens salvos com o catálogo atual.
  useEffect(() => {
    if (carregandoCatalogo || !produtos.length) return;
    setItens((lista) => lista.map((i) => {
      const p = produtos.find((x) => x.id === i.produto_id);
      const v = p && i.variacao_id ? p.variacoes.find((x) => x.id === i.variacao_id) : null;
      if (!p || (i.variacao_id && !v)) return { ...i, indisponivel: true };
      const novo = itemDoProduto(p, v, i.quantidade);
      return { ...i, ...novo, id: i.id, quantidade: Math.max(novo.min, i.quantidade), indisponivel: i.variacao_id ? !v.disponivel : !p.disponivel };
    }));
  }, [produtos, carregandoCatalogo, setItens]);

  const adicionar = useCallback((item) => setItens((l) => {
    const id = `${item.produto_id}:${item.variacao_id || 'kg'}`;
    return l.some((x) => x.id === id)
      ? l.map((x) => (x.id === id ? { ...x, quantidade: arredonda3(x.quantidade + item.quantidade) } : x))
      : [...l, { ...item, id }];
  }), [setItens]);
  const alterar = useCallback((id, quantidade) => setItens((l) => l.map((x) => (x.id === id ? { ...x, quantidade } : x))), [setItens]);
  const remover = useCallback((id) => setItens((l) => l.filter((x) => x.id !== id)), [setItens]);
  const limpar = useCallback(() => setItens([]), [setItens]);

  const valor = useMemo(() => {
    const validos = itens.filter((i) => !i.indisponivel);
    const subtotal = validos.reduce((s, i) => s + totalLinha(i.preco_unitario, i.quantidade), 0);
    const semDesconto = validos.reduce((s, i) => s + totalLinha(i.preco_original ?? i.preco_unitario, i.quantidade), 0);
    return {
      itens, validos, adicionar, alterar, remover, limpar, aberto, setAberto,
      quantidade: itens.length, subtotal: Math.round(subtotal * 100) / 100,
      economia: Math.round((semDesconto - subtotal) * 100) / 100, temIndisponivel: validos.length !== itens.length,
    };
  }, [itens, adicionar, alterar, remover, limpar, aberto]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
