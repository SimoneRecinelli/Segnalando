// Icone a tratto disegnate in SVG, per non aggiungere librerie. Ereditano colore e dimensione dal testo.
type Props = { nome: NomeIcona; className?: string };

export type NomeIcona = "mappa" | "agenzia" | "occhio" | "euro" | "lucchetto" | "freccia" | "spunta" | "croce" | "mail";

const TRACCE: Record<NomeIcona, React.ReactNode> = {
  mappa: (
    <>
      <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
      <circle cx="12" cy="11" r="2.2" />
    </>
  ),
  agenzia: (
    <>
      <path d="M4 20V9l8-5 8 5v11" />
      <path d="M9 20v-6h6v6" />
    </>
  ),
  occhio: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  euro: (
    <>
      <path d="M17 6.5a6.5 6.5 0 1 0 0 11" />
      <path d="M5 10.5h8M5 13.5h8" />
    </>
  ),
  lucchetto: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  freccia: <path d="M5 12h14M13 6l6 6-6 6" />,
  spunta: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  croce: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M4 7l8 6 8-6" />
    </>
  ),
};

export function Icona({ nome, className }: Props) {
  return (
    <svg
      className={className ? `icona ${className}` : "icona"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRACCE[nome]}
    </svg>
  );
}
