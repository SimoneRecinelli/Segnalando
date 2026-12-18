import Link from "next/link";
import { dizionario, percorso, type Lingua } from "@/lib/i18n";

// Link "Torna alla home" sopra il titolo delle pagine senza altra via d'uscita evidente.
export function TornaHome({ lingua }: { lingua: Lingua }) {
  return (
    <Link href={percorso(lingua, "/")} className="torna-home">
      <svg viewBox="0 0 24 24" className="icona" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
      {dizionario(lingua).testata.tornaHome}
    </Link>
  );
}
