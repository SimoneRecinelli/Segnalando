"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { percorso, senzaLingua, type Lingua } from "@/lib/i18n/lingue";

type Voce = { href: string; etichetta: string };

// Menu del sito: in fila su computer, a tendina su telefono (con <details>, funziona anche senza JavaScript).
export function MenuSito({
  lingua,
  voci,
  accedi,
  etichettaMenu,
}: {
  lingua: Lingua;
  voci: Voce[];
  accedi: string;
  etichettaMenu: string;
}) {
  const pagina = senzaLingua(usePathname() || "/");
  const tendina = useRef<HTMLDetailsElement>(null);
  // Dopo aver cambiato pagina la tendina si richiude.
  useEffect(() => {
    if (tendina.current) tendina.current.open = false;
  }, [pagina]);

  const link = (v: Voce, classe: string) => {
    const attiva = pagina === v.href;
    return (
      <Link key={v.href} href={percorso(lingua, v.href)} className={attiva ? `${classe} attiva` : classe}
        aria-current={attiva ? "page" : undefined}>
        {v.etichetta}
      </Link>
    );
  };

  return (
    <>
      <nav className="menu-in-fila" aria-label={etichettaMenu}>
        {voci.map((v) => link(v, "voce-menu"))}
      </nav>
      <details className="menu-tendina" ref={tendina}>
        <summary aria-label={etichettaMenu}>
          <svg viewBox="0 0 24 24" className="icona" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </summary>
        <nav aria-label={etichettaMenu}>
          {voci.map((v) => link(v, "voce-tendina"))}
          <Link href={percorso(lingua, "/accedi")} className="voce-tendina accedi">
            {accedi}
          </Link>
        </nav>
      </details>
    </>
  );
}
