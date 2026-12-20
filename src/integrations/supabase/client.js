import { createClient } from '@supabase/supabase-js';
import { env, envOk } from '../../config/env';

// Cliente com a chave PÚBLICA. Toda permissão real é garantida pelas políticas RLS e funções do banco.
export const supabase = envOk
  ? createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

export const ok = ({ data, error }) => { if (error) throw error; return data; };
export const rpc = async (nome, args) => ok(await supabase.rpc(nome, args));
