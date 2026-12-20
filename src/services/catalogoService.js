import { ok, rpc, supabase } from '../integrations/supabase/client';

const CAMPOS_PRODUTO = 'id, nome, descricao, imagem_url, galeria, tipo_venda, unidade_venda, qtd_minima_kg, incremento_kg, preco_por_kg, preco_promocional_kg, destaque, animal, idade, porte, necessidade, categoria_id, subcategoria_id, marca_id, criado_em, marca:marcas(id, nome, slug, logo_url), variacoes:variacoes_produtos(id, rotulo, preco, preco_promocional, peso_kg, ativo)';

export async function obterLoja(slug) {
  const loja = ok(await supabase.from('lojas').select('id, slug, nome').eq('slug', slug).maybeSingle());
  if (!loja) return null;
  const info = ok(await supabase.from('configuracoes_loja').select('*').eq('loja_id', loja.id).maybeSingle()) || {};
  return { ...loja, info };
}

export const listarCategorias = async (lojaId) => ok(await supabase.from('categorias')
  .select('id, nome, slug, parent_id, imagem_url, descricao, ordem').eq('loja_id', lojaId).eq('ativo', true).order('ordem').order('nome'));
export const listarMarcas = async (lojaId) => ok(await supabase.from('marcas')
  .select('id, nome, slug, logo_url').eq('loja_id', lojaId).eq('ativo', true).order('nome'));
export const listarBanners = async (lojaId) => ok(await supabase.from('banners')
  .select('id, imagem_url, link, ordem').eq('loja_id', lojaId).eq('ativo', true).order('ordem'));
export const listarRegioes = async (lojaId) => ok(await supabase.from('bairros_entrega')
  .select('id, nome, taxa, prazo_min, janela_entrega, entrega_gratis_acima').eq('loja_id', lojaId).eq('ativo', true).order('nome'));
export const listarFormasPagamento = async (lojaId) => (ok(await supabase.from('formas_pagamento_loja')
  .select('forma').eq('loja_id', lojaId).eq('ativo', true))).map((d) => d.forma);

// Junta produto + variações ativas + disponibilidade (a vitrine nunca vê a quantidade em estoque).
function montar(p, disp) {
  const livres = new Set(disp.filter((d) => d.produto_id === p.id && d.disponivel).map((d) => d.variacao_id || 'kg'));
  const variacoes = (p.variacoes || []).filter((v) => v.ativo).map((v) => ({ ...v, disponivel: livres.has(v.id) }))
    .sort((a, b) => Number(a.peso_kg || 0) - Number(b.peso_kg || 0) || Number(a.preco) - Number(b.preco));
  const disponivel = p.tipo_venda === 'fracionado' ? livres.has('kg') : variacoes.some((v) => v.disponivel);
  return { ...p, galeria: p.galeria || [], variacoes, disponivel };
}

// Catálogo completo da loja: catálogos de pet shop são pequenos, então filtros e busca rodam no navegador (instantâneos).
export async function listarCatalogo(lojaId) {
  const [produtos, disp] = await Promise.all([
    supabase.from('produtos').select(CAMPOS_PRODUTO).eq('loja_id', lojaId).eq('ativo', true).order('nome').then(ok),
    rpc('disponibilidade_publica', { p_loja: lojaId }),
  ]);
  return produtos.map((p) => montar(p, disp));
}

export async function obterProduto(lojaId, id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return null;
  const [p, disp] = await Promise.all([
    supabase.from('produtos').select(CAMPOS_PRODUTO).eq('loja_id', lojaId).eq('id', id).eq('ativo', true).maybeSingle().then(ok),
    rpc('disponibilidade_publica', { p_loja: lojaId }),
  ]);
  return p ? montar(p, disp) : null;
}

// Ranking de popularidade (últimos 90 dias). Opcional: sem ele a loja segue funcionando.
export async function maisVendidosIds(slug) {
  try { return (await rpc('mais_vendidos_publico', { p_loja_slug: slug, p_limite: 24 })).map((d) => d.produto_id); } catch { return []; }
}
