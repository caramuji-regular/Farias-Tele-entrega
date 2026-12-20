import { useMemo, useState } from 'react';
import { MessageCircle, Search, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { listarClientes } from '../../services/admin/cadastrosService';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { data, moeda, telefone } from '../../lib/format';
import { norm } from '../../lib/texto';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

export default function Clientes() {
  const { loja } = useAuth();
  const lista = useAsync(() => listarClientes(loja.id), [loja.id]);
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState('recentes');
  const f = useMemo(() => {
    const t = norm(busca);
    const l = (lista.dados || []).filter((c) => !t || norm(`${c.nome} ${c.telefone}`).includes(t));
    const ord = { recentes: (a, b) => String(b.ultimo || '').localeCompare(String(a.ultimo || '')), valor: (a, b) => b.total - a.total, nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR') };
    return [...l].sort(ord[ordem]);
  }, [lista.dados, busca, ordem]);

  return (
    <>
      <header className="adm-topo"><div><h1>Clientes</h1><p className="texto-suave">Clientes que já fizeram pedidos na loja.{lista.dados ? ` ${lista.dados.length} no total.` : ''}</p></div></header>
      <div className="adm-filtros">
        <label className="adm-busca"><Search size={18} aria-hidden /><input type="search" placeholder="Nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar cliente" /></label>
        <select className="entrada" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar"><option value="recentes">Compra mais recente</option><option value="valor">Maior valor comprado</option><option value="nome">Nome</option></select>
      </div>
      {lista.erro ? <Erro texto="Não foi possível carregar os clientes." tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        f.length === 0 ? <Vazio icone={Users} titulo={busca ? 'Nada encontrado' : 'Nenhum cliente ainda'} texto={busca ? undefined : 'Os clientes aparecem aqui depois do primeiro pedido.'} /> : (
          <div className="adm-tabela-wrap"><table className="adm-tabela">
            <thead><tr><th>Cliente</th><th>Telefone</th><th className="num">Pedidos</th><th className="num">Total comprado</th><th>Última compra</th><th><span className="sr">Contato</span></th></tr></thead>
            <tbody>{f.map((c) => { const z = linkWhatsApp(c.telefone, `Olá, ${c.nome.split(' ')[0]}! Aqui é da ${loja.nome}.`); return (
              <tr key={c.id}>
                <td data-rotulo="Cliente"><b>{c.nome}</b></td>
                <td data-rotulo="Telefone">{telefone(c.telefone || '')}</td>
                <td data-rotulo="Pedidos" className="num">{c.qtd}</td>
                <td data-rotulo="Total" className="num">{moeda(c.total)}</td>
                <td data-rotulo="Última compra">{c.ultimo ? data(c.ultimo) : '—'}</td>
                <td className="adm-acoes-linha">{z && <a className="icone-bt zap" href={z} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${c.nome}`} title="Conversar no WhatsApp"><MessageCircle size={18} /></a>}</td>
              </tr>); })}</tbody></table></div>)}
    </>
  );
}
