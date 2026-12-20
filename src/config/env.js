// Única porta de entrada das variáveis de ambiente. Só chaves públicas (VITE_*) existem no navegador.
export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  lojaSlug: import.meta.env.VITE_LOJA_SLUG || 'farias',
};
export const envOk = Boolean(env.supabaseUrl && env.supabaseKey);
