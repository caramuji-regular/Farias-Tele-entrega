// Ilustração original (vetor) para o banner principal: cão, gato, saco de ração e tigela.
// Não representa produtos reais da loja. Pode ser trocada por uma foto em Configurações > Banner principal.
export default function IlustracaoHero() {
  return (
    <svg viewBox="0 0 520 440" className="ilustracao-hero" role="img" aria-label="Ilustração de um cão e um gato ao lado de um saco de ração e uma tigela">
      <defs>
        <linearGradient id="ih-saco" x1="0" x2="1"><stop offset="0" stopColor="#ffd24d" /><stop offset="1" stopColor="#f5b400" /></linearGradient>
        <linearGradient id="ih-cao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9a86b" /><stop offset="1" stopColor="#d18a4c" /></linearGradient>
      </defs>
      <circle cx="270" cy="230" r="190" fill="#ffffff" opacity=".08" />
      <circle cx="270" cy="230" r="140" fill="#ffffff" opacity=".07" />
      <ellipse cx="265" cy="402" rx="230" ry="20" fill="#071331" opacity=".28" />

      {/* saco de ração */}
      <g transform="translate(300 120) rotate(6)">
        <path d="M18 18 Q60 0 112 14 L124 262 Q66 280 6 262 Z" fill="url(#ih-saco)" />
        <path d="M18 18 Q60 0 112 14 L110 36 Q60 24 20 40 Z" fill="#e3a400" />
        <path d="M30 6 Q38 -6 46 8 M58 2 Q66 -10 74 4 M86 4 Q94 -8 102 8" stroke="#c88f00" strokeWidth="5" fill="none" strokeLinecap="round" />
        <rect x="26" y="78" width="84" height="104" rx="18" fill="#0b1a3a" />
        <g fill="#ffc21a" transform="translate(68 128)">
          <ellipse cx="0" cy="10" rx="15" ry="12" />
          <ellipse cx="-17" cy="-6" rx="6" ry="7.5" /><ellipse cx="17" cy="-6" rx="6" ry="7.5" />
          <ellipse cx="-7" cy="-18" rx="5.5" ry="7" /><ellipse cx="8" cy="-18" rx="5.5" ry="7" />
        </g>
        <rect x="34" y="200" width="66" height="10" rx="5" fill="#0b1a3a" opacity=".85" />
        <rect x="44" y="218" width="46" height="8" rx="4" fill="#0b1a3a" opacity=".5" />
      </g>

      {/* cão */}
      <g transform="translate(70 96)">
        <path d="M70 300 Q40 230 64 170 Q86 120 140 126 Q196 132 206 196 Q214 250 190 300 Z" fill="url(#ih-cao)" />
        <path d="M110 300 Q100 250 120 220 Q150 205 168 236 Q176 270 166 300 Z" fill="#fbe3c8" />
        <path d="M60 64 Q48 20 92 10 Q150 0 176 40 Q196 74 180 112 Q160 150 118 150 Q72 150 58 110 Q52 88 60 64 Z" fill="url(#ih-cao)" />
        <path d="M66 50 Q26 44 22 92 Q20 132 52 140 Q70 110 72 70 Z" fill="#8a4f24" />
        <path d="M168 42 Q206 30 218 74 Q226 112 196 128 Q176 100 168 64 Z" fill="#8a4f24" />
        <path d="M92 100 Q118 82 146 100 Q158 128 120 138 Q84 130 92 100 Z" fill="#fbe3c8" />
        <ellipse cx="119" cy="103" rx="13" ry="9" fill="#1b1b1b" />
        <circle cx="96" cy="74" r="7.5" fill="#1b1b1b" /><circle cx="146" cy="74" r="7.5" fill="#1b1b1b" />
        <circle cx="98.5" cy="71.5" r="2.4" fill="#fff" /><circle cx="148.5" cy="71.5" r="2.4" fill="#fff" />
        <path d="M108 120 Q119 130 132 120" stroke="#1b1b1b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M118 124 Q120 146 132 140 Q136 128 128 122 Z" fill="#f2727f" />
        <path d="M74 158 Q120 176 172 156 L176 170 Q120 192 72 172 Z" fill="#1550c8" />
        <circle cx="122" cy="182" r="9" fill="#ffc21a" />
      </g>

      {/* gato */}
      <g transform="translate(196 212)">
        <path d="M50 190 Q26 150 44 108 Q62 72 102 76 Q142 80 150 120 Q158 160 136 190 Z" fill="#4a5568" />
        <path d="M150 170 Q200 168 196 120 Q194 96 176 102" stroke="#4a5568" strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d="M40 30 L52 -8 L78 22 Q100 14 122 22 L148 -8 L158 30 Q172 62 150 88 Q128 108 98 108 Q66 108 46 88 Q26 62 40 30 Z" fill="#4a5568" />
        <path d="M54 4 L60 20 L70 18 Z M144 4 L138 20 L128 18 Z" fill="#f2a0aa" />
        <ellipse cx="78" cy="56" rx="8" ry="10" fill="#c6f06a" /><ellipse cx="120" cy="56" rx="8" ry="10" fill="#c6f06a" />
        <ellipse cx="78" cy="57" rx="3" ry="8" fill="#111" /><ellipse cx="120" cy="57" rx="3" ry="8" fill="#111" />
        <path d="M93 72 L105 72 L99 79 Z" fill="#f2a0aa" />
        <path d="M99 79 Q92 88 86 84 M99 79 Q106 88 112 84" stroke="#1f2733" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M60 76 L30 70 M60 82 L32 86 M138 76 L168 70 M138 82 L166 86" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        <path d="M74 150 Q100 132 126 150 Q124 186 100 188 Q76 186 74 150 Z" fill="#cbd5e1" />
      </g>

      {/* tigela */}
      <g transform="translate(120 352)">
        <path d="M0 0 H130 Q124 40 96 44 H34 Q6 40 0 0 Z" fill="#ffc21a" />
        <rect x="-6" y="-6" width="142" height="12" rx="6" fill="#f0a800" />
        <g fill="#8a4f24"><circle cx="30" cy="-10" r="8" /><circle cx="48" cy="-14" r="8" /><circle cx="66" cy="-11" r="8" /><circle cx="84" cy="-15" r="8" /><circle cx="102" cy="-10" r="8" /><circle cx="56" cy="-22" r="7" /><circle cx="76" cy="-24" r="7" /></g>
      </g>

      {/* ossinho e grãos soltos */}
      <g transform="translate(408 386) rotate(-20)" fill="#fff"><rect x="-26" y="-6" width="52" height="12" rx="6" /><circle cx="-26" cy="-7" r="8" /><circle cx="-26" cy="7" r="8" /><circle cx="26" cy="-7" r="8" /><circle cx="26" cy="7" r="8" /></g>
      <g fill="#8a4f24"><circle cx="270" cy="396" r="6" /><circle cx="292" cy="390" r="5" /></g>
    </svg>
  );
}
