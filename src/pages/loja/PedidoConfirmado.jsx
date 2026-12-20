import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle, PackageSearch } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { INSTRUCOES } from '../../integrations/pagamentos';
import { FORMAS } from '../../lib/status';
import { moeda } from '../../lib/format';
import { Vazio } from '../../components/ui/Estados';

export default function PedidoConfirmado() {
  useTitulo('Pedido recebido');
  const { loja, info } = useLoja();
  let ped = null;
  try { ped = JSON.parse(sessionStorage.getItem(`farias:ultimoPedido:${loja.slug}`)); } catch { /* sem dados */ }
  if (!ped) return <div className="container pagina-estreita"><Vazio titulo="Nenhum pedido recente neste aparelho"><Link className="btn btn-primario" to="/conta">Acompanhar um pedido</Link></Vazio></div>;
  const zap = linkWhatsApp(info.whatsapp, ped.mensagem);
  return (
    <div className="container pagina-estreita">
      <section className="cartao confirmado">
        <span className="confirmado-ico"><CheckCircle2 size={44} aria-hidden /></span>
        <h1>Pedido #{ped.numero} recebido!</h1>
        <p>Seu pedido foi registrado. A loja vai conferir e confirmar com você pelo telefone informado.</p>
        <div className="confirmado-dados">
          <div><small>Total</small><strong>{moeda(ped.total)}</strong></div>
          <div><small>Pagamento</small><strong>{FORMAS[ped.forma]}</strong></div>
          <div><small>Entrega</small><strong>{ped.tipo === 'retirada' ? 'Retirada na loja' : 'Tele-entrega'}</strong></div>
        </div>
        {ped.previsao && ped.tipo === 'entrega' && <p className="texto-suave">Entregas na sua cidade: {ped.previsao}.</p>}
        <p className="texto-suave">{INSTRUCOES[ped.forma]}</p>
        {zap ? (
          <div className="zap-box">
            <p><b>Agilize a confirmação:</b> envie o resumo do pedido para a loja no WhatsApp.</p>
            <a className="btn btn-zap btn-gd" href={zap} target="_blank" rel="noreferrer"><MessageCircle size={20} aria-hidden /> Enviar pedido pelo WhatsApp</a>
          </div>) : <p className="aviso-box">A loja recebeu o seu pedido no sistema e entrará em contato.</p>}
        <div className="confirmado-acoes">
          <Link className="btn btn-sec" to={`/conta?pedido=${ped.numero}`}><PackageSearch size={18} aria-hidden /> Acompanhar pedido</Link>
          <Link className="btn btn-sec" to="/">Voltar à loja</Link>
        </div>
      </section>
    </div>
  );
}
