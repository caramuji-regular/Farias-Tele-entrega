import { ok, rpc, supabase } from '../../integrations/supabase/client';

// Toda consulta filtra por loja_id: as políticas públicas também valem para usuários logados.
export const ajustarEstoque = (estoque, delta, motivo) => rpc('ajustar_estoque', { p_estoque: estoque, p_delta: delta, p_motivo: motivo });
export const garantirEstoque = (produto, variacao, minimo) => rpc('garantir_estoque', { p_produto: produto, p_variacao: variacao, p_minimo: minimo });

export async function listarProdutos(lojaId) {
  const [produtos, estoque] = await Promise.all([
    supabase.from('produtos')
      .select('id, nome, tipo_venda, unidade_venda, preco_por_kg, preco_promocional_kg, ativo, destaque, imagem_url, criado_em, categoria_id, subcategoria_id, categoria:categorias!produtos_categoria_id_fkey(nome), marca:marcas(nome), variacoes:variacoes_produtos(id, rotulo, preco, preco_promocional, ativo)')
      .eq('loja_id', lojaId).order('nome').then(ok),
    supabase.from('estoque').select('produto_id, variacao_id, quantidade').eq('loja_id', lojaId).then(ok),
  ]);
  return produtos.map((p) => {
    const ativas = new Set(p.variacoes.filter((v) => v.ativo).map((v) => v.id));
    const linhas = estoque.filter((e) => e.produto_id === p.id && (p.tipo_venda === 'fracionado' ? !e.variacao_id : ativas.has(e.variacao_id)));
    return { ...p, variacoes: p.variacoes.filter((v) => v.ativo), estoque_total: linhas.reduce((s, e) => s + Number(e.quantidade), 0), estoque_cadastrado: linhas.length > 0 };
  });
}

export const alternarProduto = async (lojaId, id, campos) => ok(await supabase.from('produtos').update(campos).eq('id', id).eq('loja_id', lojaId));
// Produto com pedidos não pode ser excluído (o histórico precisa dele): o banco recusa com 23503.
export const excluirProduto = async (lojaId, id) => ok(await supabase.from('produtos').delete().eq('id', id).eq('loja_id', lojaId));

export async function obterProduto(lojaId, id) {
  const [p, estoque] = await Promise.all([
    supabase.from('produtos').select('*, variacoes:variacoes_produtos(*)').eq('loja_id', lojaId).eq('id', id).single().then(ok),
    supabase.from('estoque').select('id, variacao_id, quantidade, minimo').eq('loja_id', lojaId).eq('produto_id', id).then(ok),
  ]);
  return { ...p, estoque };
}

export async function salvarProduto(lojaId, produto, variacoes, removidas) {
  const { id, ...dados } = { ...produto, loja_id: lojaId };
  const salvo = id
    ? ok(await supabase.from('produtos').update(dados).eq('id', id).eq('loja_id', lojaId).select().single())
    : ok(await supabase.from('produtos').insert(dados).select().single());
  if (produto.tipo_venda !== 'embalagem') return { produto: salvo, variacoes: [] };
  for (const idv of removidas) ok(await supabase.from('variacoes_produtos').update({ ativo: false }).eq('id', idv).eq('loja_id', lojaId));
  const salvas = [];
  for (const v of variacoes) {
    const linha = { loja_id: lojaId, produto_id: salvo.id, rotulo: v.rotulo, peso_kg: v.peso_kg, preco: v.preco, preco_promocional: v.preco_promocional ?? null, sku: v.sku || null, ativo: true };
    salvas.push(v.id
      ? ok(await supabase.from('variacoes_produtos').update(linha).eq('id', v.id).eq('loja_id', lojaId).select().single())
      : ok(await supabase.from('variacoes_produtos').insert(linha).select().single()));
  }
  return { produto: salvo, variacoes: salvas };
}

export const listarEstoque = async (lojaId) => ok(await supabase.from('estoque')
  .select('id, quantidade, minimo, produto_id, variacao_id, produtos(nome, tipo_venda, ativo, imagem_url), variacoes_produtos(rotulo, ativo)').eq('loja_id', lojaId));
export const listarMovimentacoes = async (lojaId, estoqueId) => ok(await supabase.from('movimentacoes_estoque')
  .select('id, tipo, quantidade, motivo, criado_em').eq('loja_id', lojaId).eq('estoque_id', estoqueId).order('criado_em', { ascending: false }).limit(20));
