import { rpc } from '../../integrations/supabase/client';

export const indicadoresPainel = () => rpc('indicadores_painel');
export const resumoPainel = (dias) => rpc('resumo_painel', { p_dias: dias });
export const relatorioVendas = (ini, fim) => rpc('relatorio_vendas', { p_ini: ini, p_fim: fim });
