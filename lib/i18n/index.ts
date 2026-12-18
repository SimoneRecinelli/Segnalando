import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it, type CodiceErrore, type Dizionario } from "./it";
import { LINGUA_PRINCIPALE, isLingua, type Lingua } from "./lingue";

export * from "./lingue";
export type { CodiceErrore, Dizionario };

const DIZIONARI: Record<Lingua, Dizionario> = { it, en, fr, de, es };

export function dizionario(lingua: unknown): Dizionario {
  return DIZIONARI[isLingua(lingua) ? lingua : LINGUA_PRINCIPALE];
}

// Testo di un errore a partire dal codice; se il codice non esiste si usa il messaggio generico.
export function testoErrore(t: Dizionario, codice: string | undefined): string {
  return codice && codice in t.errori ? t.errori[codice as CodiceErrore] : t.errori.dati;
}
