"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LINGUE, NOMI_LINGUE, percorso, senzaLingua, type Lingua } from "@/lib/i18n/lingue";

// Menu delle lingue nella testata: porta alla stessa pagina nell'altra lingua.
// Usa <details>, quindi si apre anche senza JavaScript.
export function SelettoreLingua({ lingua, etichetta }: { lingua: Lingua; etichetta: string }) {
  const pagina = senzaLingua(usePathname() || "/");

  return (
    <details className="selettore-lingua">
      <summary aria-label={`${etichetta}: ${NOMI_LINGUE[lingua]}`}>
        <svg viewBox="0 0 24 24" className="icona" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
        </svg>
        {lingua.toUpperCase()}
      </summary>
      <ul>
        {LINGUE.map((l) => (
          <li key={l}>
            <Link
              href={percorso(l, pagina)}
              hrefLang={l}
              lang={l}
              aria-current={l === lingua ? "true" : undefined}
              className={l === lingua ? "attiva" : undefined}
            >
              {NOMI_LINGUE[l]}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
