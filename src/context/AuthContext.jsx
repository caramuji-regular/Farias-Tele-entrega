import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../integrations/supabase/client';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// Sessão do Supabase Auth + vínculo do usuário com a loja (tabela usuarios). Sem vínculo, o painel não abre.
export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ carregando: true, sessao: null, perfil: null, loja: null });

  const carregarPerfil = useCallback(async (sessao) => {
    if (!sessao) return setEstado({ carregando: false, sessao: null, perfil: null, loja: null });
    const { data: perfil } = await supabase.from('usuarios').select('id, loja_id, papel, nome').eq('id', sessao.user.id).maybeSingle();
    let loja = null;
    if (perfil) ({ data: loja } = await supabase.from('lojas').select('id, slug, nome').eq('id', perfil.loja_id).maybeSingle());
    return setEstado({ carregando: false, sessao, perfil, loja });
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => carregarPerfil(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, sessao) => {
      setTimeout(() => carregarPerfil(sessao), 0); // chamar o supabase dentro do callback pode travar
    });
    return () => sub.subscription.unsubscribe();
  }, [carregarPerfil]);

  const valor = useMemo(() => ({
    ...estado,
    admin: estado.perfil?.papel === 'admin',
    entrar: (email, senha) => supabase.auth.signInWithPassword({ email, password: senha }),
    sair: () => supabase.auth.signOut(),
    recarregar: () => carregarPerfil(estado.sessao),
  }), [estado, carregarPerfil]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
