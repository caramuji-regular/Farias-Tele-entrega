import { supabase } from './client';
import { BUCKET_IMAGENS, MAX_TAMANHO_IMAGEM, TIPOS_IMAGEM } from '../../config/loja';

export function validarImagem(arquivo) {
  if (!arquivo) return 'Escolha uma imagem.';
  if (!TIPOS_IMAGEM.includes(arquivo.type)) return 'Formato inválido. Envie JPG, PNG ou WebP.';
  if (arquivo.size > MAX_TAMANHO_IMAGEM) return 'A imagem passa de 5 MB. Escolha uma menor.';
  return null;
}

// Grava em <loja_id>/<pasta>/<uuid>.<ext>: as políticas do Storage só aceitam a pasta da própria loja.
export async function enviarImagem(lojaId, arquivo, pasta = 'produtos') {
  const erro = validarImagem(arquivo);
  if (erro) throw new Error(erro);
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[arquivo.type];
  const caminho = `${lojaId}/${pasta}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET_IMAGENS).upload(caminho, arquivo, { contentType: arquivo.type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return supabase.storage.from(BUCKET_IMAGENS).getPublicUrl(caminho).data.publicUrl;
}

// Remove o arquivo do Storage a partir da URL pública (ignora URLs externas). Falha silenciosa: não bloqueia o cadastro.
export async function removerImagem(url) {
  const marca = `/object/public/${BUCKET_IMAGENS}/`;
  const i = String(url || '').indexOf(marca);
  if (i < 0) return;
  const caminho = decodeURIComponent(url.slice(i + marca.length));
  try { await supabase.storage.from(BUCKET_IMAGENS).remove([caminho]); } catch { /* arquivo órfão não quebra nada */ }
}
