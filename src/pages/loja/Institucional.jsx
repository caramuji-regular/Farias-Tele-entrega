import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import { useLoja } from '../../context/LojaContext';
import { useTitulo } from '../../hooks/useTitulo';
import { linkWhatsApp } from '../../integrations/whatsapp';
import { moeda, telefone } from '../../lib/format';
import Diferenciais from '../../components/home/Diferenciais';
import { CartaoCategoria } from '../../components/home/Categorias';

const Pagina = ({ titulo, sub, children }) => (
  <div className="container pagina">
    <header className="pagina-topo"><h1>{titulo}</h1>{sub && <p>{sub}</p>}</header>
    {children}
  </div>
);
const APreencher = ({ children }) => <p className="a-preencher-box">{children}</p>;

export function Sobre() {
  const { loja, info } = useLoja();
  useTitulo('Sobre');
  return (
    <Pagina titulo={`Sobre a ${loja.nome}`} sub="Alimentação e cuidado para o seu pet, entregue com atenção.">
      <section className="cartao texto-longo">
        {info.sobre ? <p className="pre">{info.sobre}</p> : (<>
          <p>A {loja.nome} é uma loja de rações e produtos para animais com tele-entrega. Aqui você escolhe o que o seu pet precisa — por quilo ou em embalagem fechada — e recebe em casa.</p>
          <APreencher>Espaço para a história da loja. Edite em Painel › Configurações › Sobre a loja.</APreencher>
        </>)}
      </section>
      <Diferenciais />
      <div className="acoes-linha"><Link className="btn btn-primario" to="/produtos">Ver produtos</Link><Link className="btn btn-sec" to="/contato">Falar com a loja</Link></div>
    </Pagina>
  );
}

export function Contato() {
  const { loja, info, regioes } = useLoja();
  useTitulo('Contato');
  const zap = linkWhatsApp(info.whatsapp, `Olá! Vim pelo site da ${loja.nome}.`);
  const r = info.redes_sociais || {};
  const cartoes = [
    [MessageCircle, 'WhatsApp', zap ? <a href={zap} target="_blank" rel="noreferrer">{telefone(info.whatsapp)}</a> : null],
    [Phone, 'Telefone', info.telefone ? <a href={`tel:${String(info.telefone).replace(/\D/g, '')}`}>{info.telefone}</a> : null],
    [Mail, 'E-mail', info.email ? <a href={`mailto:${info.email}`}>{info.email}</a> : null],
    [MapPin, 'Endereço', info.endereco ? <span className="pre">{info.endereco}</span> : null],
    [Clock, 'Horários de atendimento', info.horario_funcionamento ? <span className="pre">{info.horario_funcionamento}</span> : null],
    [Instagram, 'Instagram', r.instagram ? <a href={`https://instagram.com/${String(r.instagram).replace('@', '')}`} target="_blank" rel="noreferrer">@{String(r.instagram).replace('@', '')}</a> : null],
    [Facebook, 'Facebook', r.facebook ? <a href={/^https?:/.test(r.facebook) ? r.facebook : `https://facebook.com/${r.facebook}`} target="_blank" rel="noreferrer">{r.facebook}</a> : null],
  ];
  return (
    <Pagina titulo="Contato e entregas" sub="Dúvidas sobre produtos, entrega ou pedido? Fale com a gente.">
      <div className="contatos">{cartoes.map(([I, t, c]) => (
        <div className="cartao contato" key={t}><I aria-hidden /><h3>{t}</h3>{c || <span className="a-preencher">Em breve</span>}</div>))}</div>
      <section className="cartao">
        <h2><Truck size={20} aria-hidden /> Informações de entrega</h2>
        {info.politica_entrega && <p className="pre">{info.politica_entrega}</p>}
        {regioes.length ? <ul className="regioes">{regioes.map((x) => <li key={x.id}><strong>{x.nome}</strong><span>{x.janela_entrega || `Em até ${x.prazo_min} min`}</span><em className={Number(x.taxa) === 0 ? 'gratis' : ''}>{Number(x.taxa) === 0 ? 'Grátis' : moeda(x.taxa)}</em></li>)}</ul>
          : <APreencher>As cidades e horários de entrega serão publicados em breve.</APreencher>}
        {Number(info.pedido_minimo) > 0 && <p className="texto-suave">Pedido mínimo: {moeda(info.pedido_minimo)}.</p>}
      </section>
      {info.politica_troca && <section className="cartao"><h2>Trocas e devoluções</h2><p className="pre">{info.politica_troca}</p></section>}
    </Pagina>
  );
}

// Textos-modelo neutros, exibidos só até a loja cadastrar os seus (Painel › Configurações).
const MODELO_PRIVACIDADE = (nome) => `Esta política explica como a ${nome} trata os dados informados no site.

Dados coletados: nome, telefone e endereço de entrega informados ao fazer um pedido.

Uso dos dados: os dados são usados exclusivamente para registrar, confirmar, entregar e dar suporte aos seus pedidos, e para contato sobre eles.

Compartilhamento: não vendemos nem compartilhamos seus dados com terceiros, exceto quando necessário para a entrega do pedido ou por obrigação legal.

Armazenamento local: o site pode guardar no seu navegador o carrinho e, se você permitir, seus dados de entrega, para agilizar as próximas compras. Você pode apagá-los em "Minha conta".

Seus direitos: você pode pedir a consulta, correção ou exclusão dos seus dados pelos canais de atendimento da loja, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).`;
const MODELO_TERMOS = (nome) => `Ao usar este site e fazer pedidos na ${nome}, você concorda com estes termos.

Pedidos: o pedido feito pelo site é uma solicitação de compra. A loja confirma disponibilidade, valores e forma de entrega com o cliente.

Preços e estoque: preços e disponibilidade podem mudar sem aviso. Vale o preço exibido no momento da confirmação do pedido.

Pagamento: o site não processa pagamentos. O pagamento é feito na entrega/retirada ou combinado diretamente com a loja.

Entrega: as entregas acontecem nas cidades, dias e horários informados pela loja. Mantenha seus dados de contato corretos.

Cancelamentos e trocas: siga as orientações da loja informadas na página de contato.`;

export function Documento({ tipo }) {
  const { loja, info } = useLoja();
  const privacidade = tipo === 'privacidade';
  const titulo = privacidade ? 'Política de privacidade' : 'Termos de uso';
  useTitulo(titulo);
  const texto = privacidade ? info.politica_privacidade : info.termos_uso;
  return (
    <Pagina titulo={titulo}>
      <section className="cartao texto-longo">
        {!texto && <APreencher>Texto-modelo. A loja deve revisar e publicar a versão oficial em Painel › Configurações › Políticas.</APreencher>}
        <p className="pre">{texto || (privacidade ? MODELO_PRIVACIDADE(loja.nome) : MODELO_TERMOS(loja.nome))}</p>
      </section>
    </Pagina>
  );
}

export function TodasCategorias() {
  const { arvore } = useLoja();
  useTitulo('Categorias');
  return (
    <Pagina titulo="Categorias">
      <div className="cats cats-lista">{arvore.map((c, i) => <CartaoCategoria key={c.id} c={c} i={i} />)}</div>
      <div className="acoes-linha"><Link to="/produtos" className="btn btn-primario">Ver todos os produtos</Link></div>
    </Pagina>
  );
}

export function NaoEncontrado() {
  useTitulo('Página não encontrada');
  return (
    <Pagina titulo="Página não encontrada" sub="O endereço pode ter mudado ou não existe mais.">
      <div className="acoes-linha"><Link to="/" className="btn btn-primario">Ir para o início</Link><Link to="/produtos" className="btn btn-sec">Ver produtos</Link></div>
    </Pagina>
  );
}
