import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { telefone } from '../../lib/format';
import Logo from '../ui/Logo';

const rede = (v, base) => { const s = String(v || '').trim(); if (!s) return null; return /^https?:\/\//.test(s) ? s : `${base}${s.replace(/^@/, '')}`; };

// Mostra apenas o que a loja cadastrou no painel. O que ainda não foi informado aparece como "em breve".
export default function Rodape() {
  const { loja, info, arvore } = useLoja();
  const zap = linkWhatsApp(info.whatsapp, `Olá! Vim pelo site da ${loja.nome}.`);
  const redes = info.redes_sociais || {};
  const insta = rede(redes.instagram, 'https://instagram.com/');
  const face = rede(redes.facebook, 'https://facebook.com/');
  const tiktok = rede(redes.tiktok, 'https://tiktok.com/@');
  return (
    <footer className="rodape">
      <div className="container rodape-grade">
        <div className="rodape-marca">
          <Logo nome={loja.nome} logoUrl={info.logo_url} claro />
          <p>{info.sobre ? info.sobre.split('\n')[0].slice(0, 180) : 'Rações, petiscos, acessórios e cuidados para o seu pet, com tele-entrega.'}</p>
          <div className="redes">
            {insta && <a href={insta} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={20} /></a>}
            {face && <a href={face} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={20} /></a>}
            {tiktok && <a href={tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="rede-txt">TikTok</a>}
            {zap && <a href={zap} target="_blank" rel="noreferrer" aria-label="WhatsApp"><MessageCircle size={20} /></a>}
          </div>
        </div>
        <div>
          <h4>Categorias</h4>
          <ul>{arvore.map((c) => <li key={c.id}><Link to={`/produtos?categoria=${c.slug}`}>{c.nome}</Link></li>)}
            <li><Link to="/produtos?promo=1">Ofertas</Link></li></ul>
        </div>
        <div>
          <h4>Institucional</h4>
          <ul>
            <li><Link to="/sobre">Sobre a {loja.nome.split(' ')[0]}</Link></li>
            <li><Link to="/contato">Contato e entregas</Link></li>
            <li><Link to="/conta">Acompanhar pedido</Link></li>
            <li><Link to="/privacidade">Política de privacidade</Link></li>
            <li><Link to="/termos">Termos de uso</Link></li>
          </ul>
        </div>
        <div>
          <h4>Atendimento</h4>
          <ul className="rodape-contato">
            <li><MessageCircle size={16} aria-hidden />{zap ? <a href={zap} target="_blank" rel="noreferrer">WhatsApp {telefone(info.whatsapp)}</a> : <span className="a-preencher">WhatsApp em breve</span>}</li>
            {info.telefone && <li><Phone size={16} aria-hidden /><a href={`tel:${String(info.telefone).replace(/\D/g, '')}`}>{info.telefone}</a></li>}
            {info.email && <li><Mail size={16} aria-hidden /><a href={`mailto:${info.email}`}>{info.email}</a></li>}
            <li><MapPin size={16} aria-hidden /><span className="pre">{info.endereco || <span className="a-preencher">Endereço em breve</span>}</span></li>
            <li><Clock size={16} aria-hidden /><span className="pre">{info.horario_funcionamento || <span className="a-preencher">Horários em breve</span>}</span></li>
          </ul>
        </div>
      </div>
      <div className="rodape-fim">
        <div className="container rodape-fim-in">
          <span>© {new Date().getFullYear()} {info.razao_social || loja.nome}{info.cnpj ? ` · CNPJ ${info.cnpj}` : ''}. Todos os direitos reservados.</span>
          <span className="rodape-pag">Pagamento na entrega ou combinado com a loja</span>
        </div>
      </div>
    </footer>
  );
}
