// Marca original da Farias Tele Rações: selo com pegada + bolinha de ração e logotipo tipográfico.
// Se a loja enviar um logotipo pelo painel (Configurações), ele substitui esta marca.
export function SeloFarias({ tamanho = 40 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 48 48" aria-hidden="true" className="selo-farias">
      <rect width="48" height="48" rx="14" fill="var(--amarelo)" />
      <path d="M24 26.5c-4.6 0-9 4.2-9 8.2 0 2.6 2.2 3.8 4.7 3.3 1.6-.3 2.8-1 4.3-1s2.7.7 4.3 1c2.5.5 4.7-.7 4.7-3.3 0-4-4.4-8.2-9-8.2Z" fill="var(--navy)" />
      <ellipse cx="14.2" cy="21" rx="3.4" ry="4.3" transform="rotate(-18 14.2 21)" fill="var(--navy)" />
      <ellipse cx="33.8" cy="21" rx="3.4" ry="4.3" transform="rotate(18 33.8 21)" fill="var(--navy)" />
      <ellipse cx="20" cy="13.6" rx="3.3" ry="4.4" transform="rotate(-6 20 13.6)" fill="var(--navy)" />
      <circle cx="29.5" cy="13.8" r="3.7" fill="var(--azul)" />
      <circle cx="28.4" cy="12.7" r="1.1" fill="#fff" opacity=".7" />
    </svg>
  );
}

export default function Logo({ nome = 'Farias Tele Rações', logoUrl, claro }) {
  if (logoUrl) return <img src={logoUrl} alt={nome} className="logo-img" />;
  const [primeiro, ...resto] = nome.split(' ');
  return (
    <span className={`logo${claro ? ' logo-claro' : ''}`}>
      <SeloFarias />
      <span className="logo-txt"><strong>{primeiro}</strong><small>{resto.join(' ') || 'Tele Rações'}</small></span>
    </span>
  );
}
