// Illustrazione decorativa della home: casetta con finestra che si accende e cartello "Vendesi".
// Solo blu e toni tenui: l'arancione pieno resta riservato a pulsante principale e compenso.
export function IllustrazioneCasa() {
  return (
    <svg className="illustrazione-casa" viewBox="0 0 300 96" aria-hidden="true" focusable="false">
      <line x1="20" y1="92" x2="280" y2="92" stroke="#c9d7ee" strokeWidth="3" strokeLinecap="round" />
      <path d="M86 92 V54 L126 26 L166 54 V92 Z" fill="#fff" stroke="#29477f" strokeWidth="3" strokeLinejoin="round" />
      <path
        d="M78 59 L126 21 L174 59"
        fill="none"
        stroke="#29477f"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="146" y="30" width="10" height="15" fill="#29477f" />
      <rect className="finestra" x="98" y="60" width="22" height="18" rx="3" stroke="#29477f" strokeWidth="2.5" />
      <line x1="109" y1="60" x2="109" y2="78" stroke="#29477f" strokeWidth="2" />
      <rect x="134" y="64" width="20" height="28" rx="3" fill="#dfe7f4" stroke="#29477f" strokeWidth="2.5" />
      <circle cx="149" cy="79" r="1.8" fill="#29477f" />
      <line x1="196" y1="92" x2="196" y2="52" stroke="#29477f" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="196" y1="57" x2="262" y2="57" stroke="#29477f" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="204" y1="57" x2="204" y2="63" stroke="#29477f" strokeWidth="1.8" />
      <line x1="254" y1="57" x2="254" y2="63" stroke="#29477f" strokeWidth="1.8" />
      <rect x="190" y="63" width="78" height="22" rx="4" fill="#fff" stroke="#29477f" strokeWidth="2.5" />
      <text
        x="229"
        y="78"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="#29477f"
        fontFamily="var(--font-titoli), system-ui, sans-serif"
        letterSpacing="1"
      >
        VENDESI
      </text>
    </svg>
  );
}
