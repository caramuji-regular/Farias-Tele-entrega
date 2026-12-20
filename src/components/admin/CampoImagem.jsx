import { useEffect, useId } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { enviarImagem, validarImagem } from '../../integrations/supabase/storage';

// Valor: { url } (já salva), { arquivo, previa } (nova, enviada ao salvar) ou null.
export const imagemInicial = (url) => (url ? { url } : null);

// Envia a imagem nova (se houver) e devolve a URL final; `antiga` é a URL que deixou de ser usada.
export async function resolverImagem(lojaId, valor, pasta) {
  if (!valor) return null;
  if (valor.url) return valor.url;
  return enviarImagem(lojaId, valor.arquivo, pasta);
}

export default function CampoImagem({ rotulo, valor, onChange, ajuda, formato = 'quadrado', aoErro }) {
  const id = useId();
  useEffect(() => () => { if (valor?.previa) URL.revokeObjectURL(valor.previa); }, [valor?.previa]);
  function escolher(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const problema = validarImagem(f);
    if (problema) return aoErro?.(problema);
    onChange({ arquivo: f, previa: URL.createObjectURL(f) });
  }
  const src = valor?.url || valor?.previa;
  return (
    <div className="campo">
      <span className="rotulo">{rotulo}</span>
      <div className={`adm-img-campo adm-img-${formato}`}>
        {src ? <img src={src} alt={`Prévia: ${rotulo}`} /> : <span className="adm-img-vazia"><ImagePlus size={26} aria-hidden /></span>}
        <div className="adm-img-acoes">
          <label htmlFor={id} className="btn btn-sec btn-pq">{src ? 'Trocar imagem' : 'Escolher imagem'}</label>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={escolher} className="sr" />
          {src && <button type="button" className="btn btn-pq btn-texto-perigo" onClick={() => onChange(null)}><X size={14} aria-hidden /> Remover</button>}
          {valor?.arquivo && <small className="campo-ajuda">Enviada ao salvar.</small>}
        </div>
      </div>
      <span className="campo-ajuda">{ajuda || 'JPG, PNG ou WebP, até 5 MB.'}</span>
    </div>
  );
}
