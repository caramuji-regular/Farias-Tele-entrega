import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { atualizarNomeLoja, obterConfiguracoes, salvarConfiguracoes } from '../../services/admin/cadastrosService';
import { removerImagem } from '../../integrations/supabase/storage';
import { mensagemErro } from '../../lib/erros';
import { dec, telefone, txtDec } from '../../lib/format';
import { FORMAS } from '../../lib/status';
import Campo from '../../components/ui/Campo';
import { Erro, Spinner } from '../../components/ui/Estados';
import CampoImagem, { imagemInicial, resolverImagem } from '../../components/admin/CampoImagem';

const TEXTOS = ['telefone', 'whatsapp', 'email', 'endereco', 'horario_funcionamento', 'politica_entrega', 'politica_troca', 'sobre', 'politica_privacidade', 'termos_uso', 'razao_social', 'cnpj', 'aviso_topo', 'hero_titulo', 'hero_subtitulo'];
const ABAS = [['loja', 'Loja e contato'], ['inicio', 'Página inicial'], ['entrega', 'Pedidos e entrega'], ['pagamento', 'Pagamento'], ['textos', 'Textos e políticas'], ['comercial', 'Dados comerciais']];
const MANUAIS = ['pix', 'dinheiro_entrega', 'credito_entrega', 'debito_entrega'];

export default function Configuracoes() {
  const { loja, admin, recarregar } = useAuth();
  const { avisar } = useToast();
  const [aba, setAba] = useState('loja');
  const [f, setF] = useState(null);
  const [nome, setNome] = useState(loja.nome);
  const [logo, setLogo] = useState(null);
  const [hero, setHero] = useState(null);
  const [formas, setFormas] = useState({});
  const [orig, setOrig] = useState({});
  const [erros, setErros] = useState({});
  const [falha, setFalha] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    setFalha(null);
    try {
      const { cfg, formas: fs } = await obterConfiguracoes(loja.id);
      const r = cfg.redes_sociais || {};
      setF({ ...Object.fromEntries(TEXTOS.map((k) => [k, cfg[k] || ''])), pedido_minimo: txtDec(cfg.pedido_minimo ?? 0), entrega_gratis_acima: txtDec(cfg.entrega_gratis_acima), instagram: r.instagram || '', facebook: r.facebook || '', tiktok: r.tiktok || '' });
      setLogo(imagemInicial(cfg.logo_url)); setHero(imagemInicial(cfg.hero_imagem_url));
      setOrig({ logo: cfg.logo_url, hero: cfg.hero_imagem_url });
      setFormas(Object.fromEntries(MANUAIS.map((k) => [k, fs.find((x) => x.forma === k)?.ativo ?? false])));
    } catch (e) { setFalha(mensagemErro(e, 'Não foi possível carregar as configurações.')); }
  }
  useEffect(() => { carregar(); }, [loja.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErros((x) => ({ ...x, [k]: null })); };
  const inp = (k, props = {}) => (a) => <input {...a} className="entrada" value={f[k]} onChange={set(k)} {...props} />;
  const area = (k, linhas = 4, max = 4000) => (a) => <textarea {...a} className="entrada" rows={linhas} value={f[k]} onChange={set(k)} maxLength={max} />;

  async function salvar(e) {
    e.preventDefault();
    const er = {};
    const zap = f.whatsapp.replace(/\D/g, '');
    if (zap && (zap.length < 10 || zap.length > 13)) er.whatsapp = 'Número com DDD, ex.: (51) 99999-9999.';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) er.email = 'E-mail inválido.';
    const pm = dec(f.pedido_minimo), eg = dec(f.entrega_gratis_acima);
    if (pm == null || pm < 0) er.pedido_minimo = 'Valor inválido (use 0 para sem mínimo).';
    if (f.entrega_gratis_acima !== '' && (eg == null || eg < 0)) er.entrega_gratis_acima = 'Valor inválido.';
    if (admin && !nome.trim()) er.nome = 'Informe o nome da loja.';
    if (!Object.values(formas).some(Boolean)) er.formas = 'Deixe pelo menos uma forma de pagamento ativa.';
    setErros(er);
    if (Object.keys(er).length) {
      const campoAba = { whatsapp: 'loja', email: 'loja', nome: 'loja', pedido_minimo: 'entrega', entrega_gratis_acima: 'entrega', formas: 'pagamento' };
      setAba(campoAba[Object.keys(er)[0]] || aba);
      avisar('Confira os campos destacados.', { tipo: 'erro' });
      return;
    }
    setOcupado(true);
    const novas = [];
    try {
      const logoUrl = await resolverImagem(loja.id, logo, 'marca'); if (logo && !logo.url) novas.push(logoUrl);
      const heroUrl = await resolverImagem(loja.id, hero, 'marca'); if (hero && !hero.url) novas.push(heroUrl);
      const cfg = Object.fromEntries(TEXTOS.map((k) => [k, f[k].trim() || null]));
      cfg.whatsapp = zap || null;
      cfg.telefone = f.telefone.replace(/\D/g, '') || null;
      cfg.cnpj = f.cnpj.trim() || null;
      Object.assign(cfg, { pedido_minimo: pm, entrega_gratis_acima: f.entrega_gratis_acima === '' ? null : eg, logo_url: logoUrl, hero_imagem_url: heroUrl,
        redes_sociais: Object.fromEntries(['instagram', 'facebook', 'tiktok'].map((k) => [k, f[k].trim()]).filter(([, v]) => v)) });
      await salvarConfiguracoes(loja.id, cfg, formas);
      if (admin && nome.trim() !== loja.nome) { await atualizarNomeLoja(nome.trim()); recarregar?.(); }
      if (orig.logo && orig.logo !== logoUrl) removerImagem(orig.logo);
      if (orig.hero && orig.hero !== heroUrl) removerImagem(orig.hero);
      setOrig({ logo: logoUrl, hero: heroUrl }); setLogo(imagemInicial(logoUrl)); setHero(imagemInicial(heroUrl));
      avisar('Configurações salvas. A loja já mostra as novas informações.');
    } catch (err) {
      novas.forEach(removerImagem);
      avisar(mensagemErro(err), { tipo: 'erro', duracao: 6000 });
    }
    setOcupado(false);
  }

  if (falha) return <Erro texto={falha} tentar={carregar} />;
  if (!f) return <Spinner />;
  return (
    <>
      <header className="adm-topo"><div><h1>Configurações da loja</h1><p className="texto-suave">Informações exibidas no topo, no rodapé, no checkout e nas páginas institucionais. Campos em branco não aparecem na loja.</p></div></header>
      <div className="adm-abas adm-abas-linha" role="tablist" aria-label="Seções">
        {ABAS.map(([k, r]) => <button key={k} type="button" role="tab" aria-selected={aba === k} className={`chip${aba === k ? ' ativo' : ''}`} onClick={() => setAba(k)}>{r}</button>)}
      </div>
      <form onSubmit={salvar} noValidate className="adm-form">
        <div className="cartao adm-config">
          {aba === 'loja' && (<>
            <div className="adm-grade">
              <Campo rotulo="Nome da loja" erro={erros.nome} ajuda={admin ? undefined : 'Somente administradores podem alterar o nome.'}>{(a) => <input {...a} className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} disabled={!admin} maxLength={80} />}</Campo>
              <CampoImagem rotulo="Logotipo" valor={logo} onChange={setLogo} formato="largo" aoErro={(m) => avisar(m, { tipo: 'erro' })} ajuda="Sem logotipo, a loja usa a marca padrão com o nome. PNG ou WebP com fundo transparente." />
              <Campo rotulo="WhatsApp" erro={erros.whatsapp} ajuda="Recebe os pedidos e o botão de atendimento.">{(a) => <input {...a} className="entrada" type="tel" value={telefone(f.whatsapp)} onChange={set('whatsapp')} placeholder="(51) 99999-9999" />}</Campo>
              <Campo rotulo="Telefone fixo" opcional>{(a) => <input {...a} className="entrada" type="tel" value={telefone(f.telefone)} onChange={set('telefone')} />}</Campo>
              <Campo rotulo="E-mail" opcional erro={erros.email}>{inp('email', { type: 'email' })}</Campo>
              <Campo rotulo="Horário de atendimento" opcional>{inp('horario_funcionamento', { placeholder: 'Seg a sex 8h–18h · Sáb 8h–12h' })}</Campo>
              <Campo rotulo="Endereço da loja" opcional className="span2">{inp('endereco', { placeholder: 'Rua, número — bairro, cidade/UF' })}</Campo>
            </div>
            <h3 className="adm-sub">Redes sociais</h3>
            <div className="adm-grade adm-grade-3">
              <Campo rotulo="Instagram" opcional ajuda="@usuario ou link">{inp('instagram', { placeholder: '@sualoja' })}</Campo>
              <Campo rotulo="Facebook" opcional ajuda="Nome da página ou link">{inp('facebook')}</Campo>
              <Campo rotulo="TikTok" opcional ajuda="@usuario ou link">{inp('tiktok')}</Campo>
            </div>
          </>)}

          {aba === 'inicio' && (<>
            <Campo rotulo="Aviso no topo" opcional ajuda="Faixa curta acima do cabeçalho. Só publique condições confirmadas.">{inp('aviso_topo', { maxLength: 140 })}</Campo>
            <div className="adm-grade">
              <Campo rotulo="Título do destaque" opcional ajuda="Em branco: “Seu pet merece o melhor. A gente entrega!”">{inp('hero_titulo', { maxLength: 90 })}</Campo>
              <Campo rotulo="Subtítulo do destaque" opcional>{inp('hero_subtitulo', { maxLength: 180 })}</Campo>
            </div>
            <CampoImagem rotulo="Imagem do destaque (opcional)" valor={hero} onChange={setHero} formato="largo" aoErro={(m) => avisar(m, { tipo: 'erro' })} ajuda="Substitui a ilustração do destaque principal. Use uma foto real da loja ou dos produtos (ideal 1200 × 900 px)." />
          </>)}

          {aba === 'entrega' && (<>
            <div className="adm-grade">
              <Campo rotulo="Pedido mínimo (R$)" erro={erros.pedido_minimo} ajuda="Use 0 para não exigir mínimo.">{inp('pedido_minimo', { inputMode: 'decimal' })}</Campo>
              <Campo rotulo="Entrega grátis acima de (R$)" opcional erro={erros.entrega_gratis_acima} ajuda="Vale para todas as regiões. Em branco: sem entrega grátis geral.">{inp('entrega_gratis_acima', { inputMode: 'decimal' })}</Campo>
            </div>
            <Campo rotulo="Informações de entrega" opcional ajuda="Aparece na página do produto e no checkout.">{area('politica_entrega', 4)}</Campo>
            <p className="campo-ajuda">As cidades/regiões atendidas, taxas e prazos ficam em <Link to="/admin/entregas">Entregas e cupons</Link>.</p>
          </>)}

          {aba === 'pagamento' && (<>
            <p className="texto-suave">Formas aceitas no checkout. O pagamento é combinado com o cliente na entrega ou por PIX; nenhum valor é cobrado pelo site.</p>
            {erros.formas && <p className="campo-msg-erro" role="alert">{erros.formas}</p>}
            {MANUAIS.map((k) => (
              <label className="toggle-linha" key={k}><input type="checkbox" className="toggle" checked={!!formas[k]} onChange={(e) => { setFormas({ ...formas, [k]: e.target.checked }); setErros((x) => ({ ...x, formas: null })); }} /><span><b>{FORMAS[k]}</b></span></label>))}
            <label className="toggle-linha desabilitado"><input type="checkbox" className="toggle" checked={false} disabled /><span><b>{FORMAS.online}</b><small>Em breve: exige integração com um gateway de pagamento (veja o README).</small></span></label>
          </>)}

          {aba === 'textos' && (<>
            <Campo rotulo="Sobre a loja" opcional ajuda="Página “Sobre”.">{area('sobre', 5)}</Campo>
            <Campo rotulo="Trocas e devoluções" opcional>{area('politica_troca', 4)}</Campo>
            <Campo rotulo="Política de privacidade" opcional ajuda="Em branco, a loja mostra um texto-modelo marcado como tal. Revise com um profissional.">{area('politica_privacidade', 8, 20000)}</Campo>
            <Campo rotulo="Termos de uso" opcional ajuda="Em branco, a loja mostra um texto-modelo marcado como tal.">{area('termos_uso', 8, 20000)}</Campo>
          </>)}

          {aba === 'comercial' && (
            <div className="adm-grade">
              <Campo rotulo="Razão social" opcional>{inp('razao_social')}</Campo>
              <Campo rotulo="CNPJ" opcional>{inp('cnpj', { placeholder: '00.000.000/0000-00', maxLength: 18 })}</Campo>
            </div>)}
        </div>
        <div className="adm-salvar-fixo">
          <button className="btn btn-primario" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar configurações'}</button>
        </div>
      </form>
    </>
  );
}
