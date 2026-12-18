"use server";

import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { segnalatori, tokenPortale, utentiPortale } from "@/lib/schema";
import { dizionario, fmt, isLingua, percorso, type CodiceErrore, type Lingua } from "@/lib/i18n";
import { inviaMail } from "@/lib/mail";
import { verificaTurnstile } from "@/lib/turnstile";
import { controllaPassword, hashPassword, verificaPassword } from "@/lib/password";
import {
  MINUTI_BLOCCO,
  ORE_LINK_ATTIVAZIONE,
  ORE_LINK_RESET,
  TENTATIVI_PRIMA_DEL_BLOCCO,
  chiudiSessioneCorrente,
  chiudiTutteLeSessioni,
  creaLinkPassword,
  creaSessione,
  ipBloccato,
  ipHashCorrente,
  leggiLinkPassword,
  linkRecenti,
  registraTentativo,
} from "@/lib/portale";

// Azioni dell'area riservata. Rispondono con un codice di errore (tradotto dalla pagina) oppure reindirizzano.
// Regola generale: non si rivela mai se una mail e' registrata o no.

// "email" torna indietro solo per riempire di nuovo il campo dopo un errore.
export type Esito = { errore?: CodiceErrore; inviato?: boolean; email?: string } | undefined;

const schemaEmail = z.string().trim().toLowerCase().email().max(200);
const MAX_LINK_ORA = 3;

const linguaSicura = (l: unknown): Lingua => (isLingua(l) ? l : "it");
const areaDi = (ruolo: string, lingua: Lingua) => (ruolo === "agenzia" ? "/agenzia" : percorso(lingua, "/area"));

export async function accedi(linguaRichiesta: Lingua, _prima: Esito, formData: FormData): Promise<Esito> {
  const lingua = linguaSicura(linguaRichiesta);
  const email = schemaEmail.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return { errore: "accessoErrato" };
  const ritorno = { email: email.data };

  const ipHash = await ipHashCorrente();
  if (await ipBloccato(ipHash)) return { errore: "troppiTentativi", ...ritorno };

  const db = getDb();
  const [utente] = await db.select().from(utentiPortale).where(eq(utentiPortale.email, email.data)).limit(1);
  const ora = new Date();
  if (utente?.bloccatoFino && utente.bloccatoFino > ora) return { errore: "troppiTentativi", ...ritorno };

  // Il calcolo della password si fa sempre, anche senza account, per non rivelarlo dai tempi di risposta.
  const corretta = await verificaPassword(password, utente?.attivo ? utente.passwordHash : null);
  if (!utente || !utente.attivo || !corretta) {
    await registraTentativo(ipHash, false);
    if (utente) {
      const tentativi = utente.tentativiFalliti + 1;
      const blocco = tentativi >= TENTATIVI_PRIMA_DEL_BLOCCO;
      await db
        .update(utentiPortale)
        .set({
          tentativiFalliti: blocco ? 0 : tentativi,
          bloccatoFino: blocco ? new Date(ora.getTime() + MINUTI_BLOCCO * 60 * 1000) : null,
        })
        .where(eq(utentiPortale.id, utente.id));
      if (blocco) return { errore: "troppiTentativi", ...ritorno };
    }
    return { errore: "accessoErrato", ...ritorno };
  }

  await registraTentativo(ipHash, true);
  await db
    .update(utentiPortale)
    .set({ tentativiFalliti: 0, bloccatoFino: null, ultimoAccessoIl: ora })
    .where(eq(utentiPortale.id, utente.id));
  await creaSessione(utente.id);
  redirect(areaDi(utente.ruolo, lingua));
}

// Crea account ("registrazione") o manda il link per reimpostare la password ("reset").
// La risposta e' sempre "ti abbiamo scritto se la mail e' valida".
export async function richiediLink(
  linguaRichiesta: Lingua,
  scopo: "registrazione" | "reset",
  _prima: Esito,
  formData: FormData,
): Promise<Esito> {
  const lingua = linguaSicura(linguaRichiesta);
  const email = schemaEmail.safeParse(formData.get("email"));
  if (!email.success) return { errore: "email" };

  const ipHash = await ipHashCorrente();
  const tokenTurnstile = String(formData.get("cf-turnstile-response") ?? "");
  if (!(await verificaTurnstile(tokenTurnstile, undefined))) return { errore: "antibot", email: email.data };
  if (await ipBloccato(ipHash)) return { errore: "troppiTentativi", email: email.data };

  const db = getDb();
  const base = process.env.SITE_URL || "https://segnalando.vercel.app";
  const [esistente] = await db.select().from(utentiPortale).where(eq(utentiPortale.email, email.data)).limit(1);

  if (!esistente) {
    if (scopo === "reset") return { inviato: true };
    // Nuovo account di un segnalatore: la password si sceglie dal link nella mail (che verifica anche la mail).
    const [segnalatore] = await db
      .select({ id: segnalatori.id })
      .from(segnalatori)
      .where(eq(segnalatori.email, email.data))
      .limit(1);
    const [nuovo] = await db
      .insert(utentiPortale)
      .values({ email: email.data, ruolo: "segnalatore", lingua, segnalatoreId: segnalatore?.id ?? null })
      .returning({ id: utentiPortale.id });
    const token = await creaLinkPassword(nuovo.id, "attivazione", ORE_LINK_ATTIVAZIONE);
    const t = dizionario(lingua);
    try {
      await inviaMail({
        a: email.data,
        oggetto: t.mail.attivazioneOggetto,
        testo: fmt(t.mail.attivazioneTesto, {
          link: `${base}${percorso(lingua, `/password/${token}`)}`,
          ore: ORE_LINK_ATTIVAZIONE,
        }),
      });
    } catch (e) {
      console.error("Invio mail di attivazione fallito", e);
      return { errore: "invioMail", email: email.data };
    }
    return { inviato: true };
  }

  // Account gia' esistente (anche se chiede di "registrarsi"): link per reimpostare la password,
  // nella lingua dell'account. Al massimo qualche link all'ora per non riempire la casella di nessuno.
  if (esistente.attivo && (await linkRecenti(esistente.id)) < MAX_LINK_ORA) {
    const linguaAccount = linguaSicura(esistente.lingua);
    const t = dizionario(linguaAccount);
    const token = await creaLinkPassword(esistente.id, "reset", ORE_LINK_RESET);
    const pagina = esistente.ruolo === "agenzia" ? `/password/${token}` : percorso(linguaAccount, `/password/${token}`);
    try {
      await inviaMail({
        a: esistente.email,
        oggetto: t.mail.resetOggetto,
        testo: fmt(t.mail.resetTesto, { link: `${base}${pagina}`, ore: ORE_LINK_RESET }),
      });
    } catch (e) {
      console.error("Invio mail di reset fallito", e);
    }
  }
  return { inviato: true };
}

// Sceglie la password dal link ricevuto per mail, poi entra nell'area.
export async function impostaPassword(
  linguaRichiesta: Lingua,
  token: string,
  _prima: Esito,
  formData: FormData,
): Promise<Esito> {
  const lingua = linguaSicura(linguaRichiesta);
  const link = await leggiLinkPassword(token);
  if (!link) return { errore: "linkNonValido" };

  const password = String(formData.get("password") ?? "");
  const conferma = String(formData.get("conferma") ?? "");
  const problema = controllaPassword(password, link.email);
  if (problema) return { errore: problema };
  if (password !== conferma) return { errore: "passwordDiverse" };

  const db = getDb();
  const [segnalatore] =
    link.ruolo === "segnalatore"
      ? await db.select({ id: segnalatori.id }).from(segnalatori).where(eq(segnalatori.email, link.email)).limit(1)
      : [];

  await db.batch([
    db
      .update(utentiPortale)
      .set({
        passwordHash: await hashPassword(password),
        tentativiFalliti: 0,
        bloccatoFino: null,
        ultimoAccessoIl: new Date(),
        ...(segnalatore ? { segnalatoreId: segnalatore.id } : {}),
      })
      .where(eq(utentiPortale.id, link.utenteId)),
    // Tutti i link ancora aperti di questo account diventano inutilizzabili.
    db
      .update(tokenPortale)
      .set({ usatoIl: new Date() })
      .where(and(eq(tokenPortale.utenteId, link.utenteId), isNull(tokenPortale.usatoIl))),
  ]);
  // Password cambiata: chi era collegato altrove viene scollegato.
  await chiudiTutteLeSessioni(link.utenteId);
  await creaSessione(link.utenteId);
  redirect(areaDi(link.ruolo, link.ruolo === "agenzia" ? "it" : lingua));
}

export async function esci(linguaRichiesta: Lingua) {
  await chiudiSessioneCorrente();
  redirect(percorso(linguaSicura(linguaRichiesta), "/"));
}
