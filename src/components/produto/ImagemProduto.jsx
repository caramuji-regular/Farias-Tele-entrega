import { useState } from 'react';
import { Camera } from 'lucide-react';

// Foto do produto ou espaço reservado (a loja envia as fotos reais pelo painel). Nada de imagem genérica no lugar.
export default function ImagemProduto({ src, alt = '', Icone, className = '', tamanho = 'md', eager }) {
  const [falhou, setFalhou] = useState(false);
  if (src && !falhou) return <img src={src} alt={alt} className={`img-produto ${className}`} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFalhou(true)} />;
  const I = Icone || Camera;
  return (
    <span className={`img-reservada img-reservada-${tamanho} ${className}`} role="img" aria-label={alt ? `${alt} — foto em breve` : 'Foto em breve'}>
      <I aria-hidden />
      <small>Foto em breve</small>
    </span>
  );
}
