import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { excluirLinha, listarTabela, salvarLinha } from '../../services/admin/cadastrosService';
import { enviarImagem, removerImagem, validarImagem } from '../../integrations/supabase/storage';
import { mensagemErro } from '../../lib/erros';
import Campo from '../../components/ui/Campo';
import { useConfirmar } from '../../components/ui/Confirmar';
import { Erro, Spinner, Vazio } from '../../components/ui/Estados';

const linkValido = (l) => !l || /^\/(?!\/)/.test(l);

export default function Banners() {
  const { loja } = useAuth();
  const { avisar } = useToast();
  const confirmar = useConfirmar();
  const lista = useAsync(() => listarTabela(loja.id, 'banners', 'ordem'), [loja.id]);
  const [link, setLink] = useState('');
  const [erroLink, setErroLink] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function adicionar(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const problema = validarImagem(f);
    if (problema) return avisar(problema, { tipo: 'erro' });
    const l = link.trim();
    if (!linkValido(l)) return setErroLink('Use um endereço da própria loja, começando com “/”. Ex.: /produtos?promo=1');
    setEnviando(true);
    let url = null;
    try {
      url = await enviarImagem(loja.id, f, 'banners');
      const proxima = (lista.dados || []).reduce((m, b) => Math.max(m, b.ordem), 0) + 1;
      await salvarLinha(loja.id, 'banners', { imagem_url: url, link: l || null, ordem: proxima, ativo: true });
      setLink(''); avisar('Banner publicado'); lista.recarregar();
    } catch (err) { if (url) removerImagem(url); avisar(mensagemErro(err, 'Não foi possível enviar o banner.'), { tipo: 'erro' }); }
    setEnviando(false);
  }
  const agir = async (fn, msg) => { try { await fn(); lista.recarregar(); if (msg) avisar(msg); } catch (err) { avisar(mensagemErro(err), { tipo: 'erro' }); } };
  function mover(i, dir) {
    const a = lista.dados[i], b = lista.dados[i + dir];
    if (!b) return;
    const [oa, ob] = a.ordem === b.ordem ? [i + dir, i] : [b.ordem, a.ordem];
    agir(async () => { await salvarLinha(loja.id, 'banners', { id: a.id, ordem: oa }); await salvarLinha(loja.id, 'banners', { id: b.id, ordem: ob }); });
  }
  async function excluir(b) {
    if (!(await confirmar({ titulo: 'Excluir banner', texto: 'O banner sai da página inicial e a imagem é apagada.', acao: 'Excluir', perigo: true }))) return;
    agir(async () => { await excluirLinha(loja.id, 'banners', b.id); removerImagem(b.imagem_url); }, 'Banner excluído');
  }

  return (
    <>
      <header className="adm-topo"><div><h1>Banners</h1><p className="texto-suave">Os banners ativos aparecem em carrossel na página inicial, logo abaixo das categorias.</p></div></header>
      <section className="cartao adm-bloco">
        <h2>Novo banner</h2>
        <div className="adm-grade">
          <Campo rotulo="Link ao clicar" opcional erro={erroLink} ajuda="Endereço da loja, ex.: /produtos?promo=1 ou /produtos?categoria=racoes-gatos">{(a) => <input {...a} className="entrada" value={link} onChange={(e) => { setLink(e.target.value); setErroLink(null); }} placeholder="/produtos?promo=1" />}</Campo>
          <div className="campo"><span className="rotulo">Imagem</span>
            <label className={`btn btn-primario${enviando ? ' desabilitado' : ''}`}><ImagePlus size={18} aria-hidden /> {enviando ? 'Enviando…' : 'Escolher imagem e publicar'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr" disabled={enviando} onChange={adicionar} /></label>
            <span className="campo-ajuda">Formato horizontal, ideal 1600 × 500 px. JPG, PNG ou WebP até 5 MB.</span></div>
        </div>
      </section>
      {lista.erro ? <Erro tentar={lista.recarregar} /> : !lista.dados ? <Spinner /> :
        lista.dados.length === 0 ? <Vazio icone={ImagePlus} titulo="Nenhum banner" texto="Sem banners, a página inicial mostra só o destaque principal e as vitrines." /> : (
          <ul className="adm-banners">{lista.dados.map((b, i) => (
            <li key={b.id} className={`cartao${b.ativo ? '' : ' inativo'}`}>
              <img src={b.imagem_url} alt={`Banner ${i + 1}`} />
              <div className="adm-banner-info">
                <span className={`status ${b.ativo ? 'status-ok' : 'status-off'}`}>{b.ativo ? 'Visível' : 'Oculto'}</span>
                <small>{b.link ? `Link: ${b.link}` : 'Sem link'}</small>
              </div>
              <div className="adm-acoes-linha">
                <button className="icone-bt" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Mover para cima" title="Subir"><ArrowUp size={18} /></button>
                <button className="icone-bt" disabled={i === lista.dados.length - 1} onClick={() => mover(i, 1)} aria-label="Mover para baixo" title="Descer"><ArrowDown size={18} /></button>
                <button className="icone-bt" onClick={() => agir(() => salvarLinha(loja.id, 'banners', { id: b.id, ativo: !b.ativo }), b.ativo ? 'Banner ocultado' : 'Banner visível')} aria-label={b.ativo ? 'Ocultar' : 'Mostrar'} title={b.ativo ? 'Ocultar' : 'Mostrar'}>{b.ativo ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                <button className="icone-bt perigo" onClick={() => excluir(b)} aria-label="Excluir banner" title="Excluir"><Trash2 size={18} /></button>
              </div>
            </li>))}</ul>)}
    </>
  );
}
