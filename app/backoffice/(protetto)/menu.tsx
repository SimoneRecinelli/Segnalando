"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const VOCI = [
  ["/backoffice/cruscotto", "Cruscotto"],
  ["/backoffice", "Segnalazioni"],
  ["/backoffice/agenzie", "Agenzie"],
] as const;

// Schede del backoffice: evidenzia quella della pagina aperta (il dettaglio conta come "Segnalazioni").
export function MenuBackoffice() {
  const percorso = usePathname();
  const attiva = (href: string) =>
    href === "/backoffice"
      ? percorso === "/backoffice" || !VOCI.some(([h]) => h !== "/backoffice" && percorso.startsWith(h))
      : percorso.startsWith(href);

  return (
    <>
      {VOCI.map(([href, etichetta]) => (
        <Link key={href} href={href} className={attiva(href) ? "scheda-menu attiva" : "scheda-menu"}
          aria-current={attiva(href) ? "page" : undefined}>
          {etichetta}
        </Link>
      ))}
    </>
  );
}
