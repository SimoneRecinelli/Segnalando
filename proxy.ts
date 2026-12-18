import { NextResponse, type NextRequest } from "next/server";

// Lingue con prefisso nell'indirizzo. L'italiano non ha prefisso: "/segnala" e' la pagina italiana.
const PREFISSI = ["en", "fr", "de", "es"];

// Instradamento delle lingue:
// - "/en/...", "/fr/..." ecc. passano cosi' come sono;
// - "/it/..." viene reindirizzato alla versione senza prefisso (un solo indirizzo per pagina);
// - tutto il resto e' italiano: internamente diventa "/it/..." senza cambiare l'indirizzo visibile.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const primo = pathname.split("/")[1];

  if (PREFISSI.includes(primo)) return NextResponse.next();

  if (primo === "it") {
    const senza = pathname.replace(/^\/it(?=\/|$)/, "") || "/";
    return NextResponse.redirect(new URL(senza + search, req.url), 308);
  }

  const interno = req.nextUrl.clone();
  interno.pathname = `/it${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(interno);
}

export const config = {
  // Esclusi: API, backoffice, file interni di Next e file statici (tutto cio' che ha un'estensione).
  matcher: ["/((?!api|backoffice|_next|.*\\..*).*)"],
};
