import { z } from "zod";

export const TIPI = [
  "appartamento",
  "casa_indipendente",
  "villa",
  "terreno",
  "locale_commerciale",
  "altro",
] as const;

const email = z.string().trim().toLowerCase().email("Inserisci una mail valida.").max(200);

// Cellulare italiano (con o senza prefisso +39 / 0039). I numeri esteri non sono ammessi per ora.
const cellulare = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s.\-()]/g, ""))
  .refine((s) => /^(\+39|0039)?3\d{8,9}$/.test(s), "Inserisci un cellulare italiano valido.")
  .transform((s) => "+39" + s.replace(/^(\+39|0039)/, ""));

// Lettere di qualsiasi alfabeto (accentate comprese), spazi, apostrofi, punti e trattini.
const SOLO_NOMI = /^[\p{L}\s'’.\-]+$/u;
// Come sopra piu' cifre, virgole, barre e simbolo del numero civico.
const INDIRIZZO = /^[\p{L}\d\s'’.,\/°º\-]+$/u;
const HA_LETTERA = /\p{L}/u;

const indirizzo = z
  .string()
  .trim()
  .min(5, "Inserisci l'indirizzo completo, con via e numero civico.")
  .max(200, "L'indirizzo è troppo lungo.")
  .refine((v) => INDIRIZZO.test(v), "L'indirizzo contiene caratteri non ammessi.")
  .refine((v) => HA_LETTERA.test(v), "Inserisci il nome della via.");

const comune = z
  .string()
  .trim()
  .min(2, "Inserisci il comune.")
  .max(100, "Il nome del comune è troppo lungo.")
  .refine((v) => SOLO_NOMI.test(v), "Il comune può contenere solo lettere, spazi, apostrofi e trattini.");

const cap = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^\d{5}$/.test(v), "Il CAP deve avere esattamente 5 cifre, senza lettere.");

const nomeProprietario = z
  .string()
  .trim()
  .max(100, "Massimo 100 caratteri.")
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || SOLO_NOMI.test(v), "Il nome può contenere solo lettere, spazi e apostrofi.");

// Testo facoltativo: stringa vuota o assente diventa undefined.
const facoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Massimo ${max} caratteri.`)
    .optional()
    .transform((v) => (v ? v : undefined));

const telefonoProprietario = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v.replace(/[\s.\-()]/g, "") : undefined))
  .refine((v) => v === undefined || /^\+?\d{6,15}$/.test(v), "Il telefono del proprietario non sembra valido.");

const emailProprietario = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || z.string().email().safeParse(v).success, "La mail del proprietario non sembra valida.");

export const invioCodiceSchema = z.object({
  email,
  turnstileToken: z.string().min(1, "Completa il controllo anti-bot."),
});

// Regole divise per passo del modulo: il form le usa per i messaggi immediati, il server le riusa tutte.
export const passo1Schema = z.object({
  indirizzo,
  comune,
  cap,
  tipo: z.enum(TIPI, { message: "Scegli il tipo di immobile." }),
  note: facoltativo(1000),
});

// Nome e cognome del segnalatore: serve per controllare che l'intestatario del pagamento sia lui.
const nomeSegnalatore = z
  .string()
  .trim()
  .min(3, "Inserisci nome e cognome.")
  .max(120, "Massimo 120 caratteri.")
  .refine((v) => SOLO_NOMI.test(v), "Nome e cognome possono contenere solo lettere, spazi e apostrofi.")
  .refine((v) => /\p{L}+\s+\p{L}+/u.test(v), "Inserisci sia il nome sia il cognome.");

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
    haCantina: z.boolean(),
    haBox: z.boolean(),
    haPostoAuto: z.boolean(),
    haGiardino: z.boolean(),
    codice: z.string().regex(/^\d{6}$/, "Il codice ha 6 cifre."),
    dichiaraTitolo: z.boolean(),
    accettaInformativa: z.literal(true, { message: "Devi leggere e accettare l'informativa." }),
  });

// Raccoglie il primo errore di ciascun campo, per mostrarlo sotto il campo giusto.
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

export type DatiSegnalazione = z.infer<typeof segnalazioneSchema>;
