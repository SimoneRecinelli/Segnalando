import { fmt } from "@/lib/i18n/lingue";
import { it } from "@/lib/i18n/it";

export const STATI = [
  ["ricevuta", "Ricevuta"],
  ["contattato", "Contattato"],
  ["incarico", "Incarico"],
  ["atto_firmato", "Atto firmato"],
  ["pagato", "Pagato"],
] as const;

export type Stato = (typeof STATI)[number][0];

export const STATI_CHIAVI = STATI.map(([chiave]) => chiave);

export const etichettaStato = (stato: string) => STATI.find(([k]) => k === stato)?.[1] ?? stato;

export const ETICHETTE_TIPO: Record<string, string> = {
  appartamento: "Appartamento",
  casa_indipendente: "Casa indipendente",
  villa: "Villa",
  terreno: "Terreno",
  locale_commerciale: "Locale commerciale",
  altro: "Altro",
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Piano in italiano per il backoffice (es. "3° piano", "Piano terra").
export function etichettaPiano(piano: string | null, ultimo: boolean): string | null {
  if (!piano) return null;
  const testo = /^\d+$/.test(piano)
    ? fmt(it.form.piani.numero, { n: piano })
    : (it.form.piani[piano as Exclude<keyof typeof it.form.piani, "numero">] ?? piano);
  return ultimo ? `${testo} (ultimo)` : testo;
}
