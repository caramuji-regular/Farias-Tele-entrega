import { ok, rpc, supabase } from '../../integrations/supabase/client';

// CRUD genérico das tabelas da loja (categorias, marcas, regiões, cupons, entregadores, banners).
export const listarTabela = async (lojaId, tabela, ordem = 'nome') => ok(await supabase.from(tabela).select('*').eq('loja_id', lojaId).order(ordem));
export async function salvarLinha(lojaId, tabela, linha) {
  const { id, ...dados } = { ...linha, loja_id: lojaId };
  if (id) return ok(await supabase.from(tabela).update(dados).eq('id', id).eq('loja_id', lojaId).select().single());
  return ok(await supabase.from(tabela).insert(dados).select().single());
}
export const excluirLinha = async (lojaId, tabela, id) => ok(await supabase.from(tabela).delete().eq('id', id).eq('loja_id', lojaId));
export const listarOpcoes = async (lojaId, tabela) => ok(await supabase.from(tabela).select('*').eq('loja_id', lojaId).eq('ativo', true).order('nome'));

export async function contarProdutosPor(lojaId, coluna) {
  const l = ok(await supabase.from('produtos').select(coluna).eq('loja_id', lojaId));
  return l.reduce((m, p) => (p[coluna] ? m.set(p[coluna], (m.get(p[coluna]) || 0) + 1) : m), new Map());
}

export async function obterConfiguracoes(lojaId) {
  const [cfg, formas] = await Promise.all([
    supabase.from('configuracoes_loja').select('*').eq('loja_id', lojaId).maybeSingle().then(ok),
    supabase.from('formas_pagamento_loja').select('forma, ativo').eq('loja_id', lojaId).then(ok),
  ]);
  return { cfg: cfg || {}, formas };
}
export async function salvarConfiguracoes(lojaId, cfg, formas) {
  ok(await supabase.from('configuracoes_loja').upsert({ ...cfg, loja_id: lojaId }, { onConflict: 'loja_id' }));
  for (const [forma, ativo] of Object.entries(formas)) {
    ok(await supabase.from('formas_pagamento_loja').upsert({ loja_id: lojaId, forma, ativo }, { onConflict: 'loja_id,forma' }));
  }
}
export const atualizarNomeLoja = (nome) => rpc('atualizar_nome_loja', { p_nome: nome });

export async function listarClientes(lojaId) {
  const [clientes, pedidos] = await Promise.all([
    supabase.from('clientes').select('id, nome, telefone').eq('loja_id', lojaId).order('nome').then(ok),
    supabase.from('pedidos').select('cliente_id, total, criado_em, status').eq('loja_id', lojaId).neq('status', 'cancelado').then(ok),
  ]);
  const mapa = new Map();
  for (const p of pedidos) {
    const a = mapa.get(p.cliente_id) || { qtd: 0, total: 0, ultimo: null };
    a.qtd += 1; a.total += Number(p.total); if (!a.ultimo || p.criado_em > a.ultimo) a.ultimo = p.criado_em;
    mapa.set(p.cliente_id, a);
  }
  return clientes.map((c) => ({ ...c, ...(mapa.get(c.id) || { qtd: 0, total: 0, ultimo: null }) }));
}
