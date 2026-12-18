// Lingue del sito pubblico. L'italiano e' la lingua principale e non ha prefisso nell'indirizzo.
export const LINGUE = ["it", "en", "fr", "de", "es"] as const;
export type Lingua = (typeof LINGUE)[number];
export const LINGUA_PRINCIPALE: Lingua = "it";

export const NOMI_LINGUE: Record<Lingua, string> = {
  it: "Italiano",
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
};

// Formato per date e importi (Intl) di ciascuna lingua.
export const LOCALE: Record<Lingua, string> = {
  it: "it-IT",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
};

export const isLingua = (v: unknown): v is Lingua => typeof v === "string" && (LINGUE as readonly string[]).includes(v);

// Percorso di una pagina nella lingua data: "/segnala" in italiano, "/en/segnala" in inglese.
export function percorso(lingua: Lingua, p: string): string {
  if (lingua === LINGUA_PRINCIPALE) return p;
  return p === "/" ? `/${lingua}` : `/${lingua}${p}`;
}

// Toglie il prefisso di lingua da un percorso: "/en/segnala" diventa "/segnala".
export function senzaLingua(p: string): string {
  const [, primo, ...resto] = p.split("/");
  if (isLingua(primo)) return "/" + resto.join("/");
  return p || "/";
}

// Sostituisce i segnaposto {nome} in un testo.
export function fmt(testo: string, valori: Record<string, string | number>): string {
  return testo.replace(/\{(\w+)\}/g, (tutto, chiave: string) => String(valori[chiave] ?? tutto));
}

// Metadati per i motori di ricerca: indirizzo canonico e versioni nelle altre lingue (hreflang).
export function alternati(lingua: Lingua, p: string) {
  return {
    canonical: percorso(lingua, p),
    languages: {
      ...Object.fromEntries(LINGUE.map((l) => [l, percorso(l, p)])),
      "x-default": percorso(LINGUA_PRINCIPALE, p),
    },
  };
}
