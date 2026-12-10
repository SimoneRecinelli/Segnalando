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
