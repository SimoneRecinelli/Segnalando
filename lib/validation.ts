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

export const segnalazioneSchema = z.object({
  indirizzo: z.string().trim().min(5, "Inserisci l'indirizzo.").max(200),
  comune: z.string().trim().min(2, "Inserisci il comune.").max(100),
  cap: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || /^\d{5}$/.test(v), "Il CAP deve avere 5 cifre."),
  tipo: z.enum(TIPI, { message: "Scegli il tipo di immobile." }),
  haCantina: z.boolean(),
  haBox: z.boolean(),
  haPostoAuto: z.boolean(),
  haGiardino: z.boolean(),
  note: facoltativo(1000),
  email,
  cellulare,
  codice: z.string().regex(/^\d{6}$/, "Il codice ha 6 cifre."),
  proprietarioNome: facoltativo(100),
  proprietarioTelefono: telefonoProprietario,
  proprietarioEmail: emailProprietario,
  dichiaraTitolo: z.boolean(),
  accettaInformativa: z.literal(true, { message: "Devi leggere e accettare l'informativa." }),
});

export type DatiSegnalazione = z.infer<typeof segnalazioneSchema>;
