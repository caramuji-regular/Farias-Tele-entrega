import { env } from './env';

// Configurações fixas da vitrine. Tudo o que a loja precisa mudar no dia a dia fica no painel (Configurações).
export const LOJA_SLUG = env.lojaSlug;
export const NOME_PADRAO = 'Farias Tele Rações';
export const MAX_FOTOS_GALERIA = 8;
export const MAX_TAMANHO_IMAGEM = 5 * 1024 * 1024;
export const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
export const BUCKET_IMAGENS = 'produtos';
