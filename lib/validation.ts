import { z } from "zod";
import { LINGUE, type CodiceErrore } from "@/lib/i18n";

// Le regole restituiscono CODICI di errore (es. "cap"), non testi: il testo nella lingua giusta
// lo prende il form o il server dal dizionario (lib/i18n). Cosi' le regole sono una sola per tutte le lingue.
const e = (codice: CodiceErrore) => codice;

export const TIPI = [
  "appartamento",
  "casa_indipendente",
  "villa",
  "terreno",
  "locale_commerciale",
  "altro",
] as const;

// Piani: valori salvati nel database (colonna segnalazioni.piano).
export const PIANI = [
  "seminterrato",
  "terra",
  "rialzato",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "oltre10",
  "piu_piani",
] as const;
export type Piano = (typeof PIANI)[number];

// Il piano ha senso solo per questi tipi; per gli altri viene ignorato.
export const TIPI_CON_PIANO: readonly string[] = ["appartamento", "locale_commerciale"];

// "Ultimo piano" ha senso solo per i piani numerati.
export const pianoNumerato = (p: string) => /^\d+$/.test(p) || p === "oltre10";

const email = z.string().trim().toLowerCase().email(e("email")).max(200, e("email"));

// Cellulare italiano (con o senza prefisso +39 / 0039). I numeri esteri non sono ammessi per ora.
const cellulare = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s.\-()]/g, ""))
  .refine((s) => /^(\+39|0039)?3\d{8,9}$/.test(s), e("cellulare"))
  .transform((s) => "+39" + s.replace(/^(\+39|0039)/, ""));

// Lettere di qualsiasi alfabeto (accentate comprese), spazi, apostrofi, punti e trattini.
const SOLO_NOMI = /^[\p{L}\s'’.\-]+$/u;
// Come sopra piu' cifre, virgole, barre e simbolo del numero civico.
const INDIRIZZO = /^[\p{L}\d\s'’.,\/°º\-]+$/u;
const HA_LETTERA = /\p{L}/u;

const indirizzo = z
  .string()
  .trim()
  .min(5, e("indirizzoCorto"))
  .max(200, e("indirizzoLungo"))
  .refine((v) => INDIRIZZO.test(v), e("indirizzoCaratteri"))
  .refine((v) => HA_LETTERA.test(v), e("indirizzoVia"));

const comune = z
  .string()
  .trim()
  .min(2, e("comuneVuoto"))
  .max(100, e("comuneLungo"))
  .refine((v) => SOLO_NOMI.test(v), e("comuneCaratteri"));

const cap = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^\d{5}$/.test(v), e("cap"));

const piano = z
  .string()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || (PIANI as readonly string[]).includes(v), e("piano"))
  .transform((v) => v as Piano | undefined);

const nomeProprietario = z
  .string()
  .trim()
  .max(100, e("troppoLungo"))
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || SOLO_NOMI.test(v), e("nomeCaratteri"));

// Testo facoltativo: stringa vuota o assente diventa undefined.
const facoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max, e("troppoLungo"))
    .optional()
    .transform((v) => (v ? v : undefined));

const telefonoProprietario = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v.replace(/[\s.\-()]/g, "") : undefined))
  .refine((v) => v === undefined || /^\+?\d{6,15}$/.test(v), e("telefonoProprietario"));

const emailProprietario = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || z.string().email().safeParse(v).success, e("emailProprietario"));

// Nome e cognome del segnalatore: serve per controllare che l'intestatario del pagamento sia lui.
const nomeSegnalatore = z
  .string()
  .trim()
  .min(3, e("nomeVuoto"))
  .max(120, e("nomeLungo"))
  .refine((v) => SOLO_NOMI.test(v), e("nomeCaratteri"))
  .refine((v) => /\p{L}+\s+\p{L}+/u.test(v), e("nomeCognome"));

// Lingua di chi segnala: decide la lingua delle mail. Se manca o non e' valida, italiano.
const lingua = z.enum(LINGUE).catch("it");

export const invioCodiceSchema = z.object({
  email,
  turnstileToken: z.string().min(1, e("antibot")),
  lingua,
});

// Regole divise per passo del modulo: il form le usa per i messaggi immediati, il server le riusa tutte.
export const passo1Schema = z.object({
  indirizzo,
  comune,
  cap,
  tipo: z.enum(TIPI, { message: e("tipo") }),
  piano,
  note: facoltativo(1000),
});

export const passo2Schema = z.object({
  nome: nomeSegnalatore,
  email,
  cellulare,
});

export const passo3Schema = z.object({
  proprietarioNome: nomeProprietario,
  proprietarioTelefono: telefonoProprietario,
  proprietarioEmail: emailProprietario,
});

export const segnalazioneSchema = passo1Schema
  .extend(passo2Schema.shape)
  .extend(passo3Schema.shape)
  .extend({
    ultimoPiano: z.boolean().default(false),
    haCantina: z.boolean(),
    haBox: z.boolean(),
    haPostoAuto: z.boolean(),
    haGiardino: z.boolean(),
    codice: z.string().regex(/^\d{6}$/, e("codice")),
    dichiaraTitolo: z.boolean(),
    accettaInformativa: z.literal(true, { message: e("informativa") }),
    lingua,
  });

// Raccoglie il primo errore (codice) di ciascun campo, per mostrarlo sotto il campo giusto.
export function erroriPerCampo(schema: z.ZodType, dati: unknown): Record<string, string> {
  const esito = schema.safeParse(dati);
  if (esito.success) return {};
  const errori: Record<string, string> = {};
  for (const issue of esito.error.issues) {
    const campo = String(issue.path[0] ?? "");
    if (campo && !errori[campo]) errori[campo] = issue.message;
  }
  return errori;
}
