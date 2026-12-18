import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { verificheEmail } from "@/lib/schema";
import { hashCodice, hashIp, nuovoCodice } from "@/lib/crypto";
import { CODICE_VALIDO_MINUTI, LIMITE_CODICI_ORA, LIMITE_CODICI_ORA_IP } from "@/lib/config";
import { emailTemporanea } from "@/lib/email-temporanee";
import { ipDa, risposta } from "@/lib/http";
import { inviaMail } from "@/lib/mail";
import { verificaTurnstile } from "@/lib/turnstile";
import { invioCodiceSchema } from "@/lib/validation";

// Invia un codice a 6 cifre alla mail indicata, dopo il controllo anti-bot.
export async function POST(req: Request) {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return risposta(400, "Richiesta non valida.");
  }

  const dati = invioCodiceSchema.safeParse(corpo);
  if (!dati.success) return risposta(400, dati.error.issues[0]?.message ?? "Dati non validi.");
  const { email, turnstileToken } = dati.data;

  if (emailTemporanea(email)) {
    return risposta(400, "Questo indirizzo mail non e' accettato. Usa una mail personale.");
  }
  if (!(await verificaTurnstile(turnstileToken, ipDa(req)))) {
    return risposta(400, "Controllo anti-bot non superato. Riprova.");
  }

  const db = getDb();

  // Limite per indirizzo: massimo LIMITE_CODICI_ORA codici nell'ultima ora.
  const unOraFa = new Date(Date.now() - 60 * 60 * 1000);
  const [conteggio] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(verificheEmail)
    .where(and(eq(verificheEmail.email, email), gt(verificheEmail.creatoIl, unOraFa)));
  if ((conteggio?.n ?? 0) >= LIMITE_CODICI_ORA) {
    return risposta(429, "Hai richiesto troppi codici. Riprova tra un po'.");
  }

  // Limite per IP (salvato solo come hash, non leggibile): ferma chi prova tante mail diverse.
  const ip = ipDa(req);
  const ipHash = ip ? hashIp(ip) : null;
  if (ipHash) {
    const [perIp] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(verificheEmail)
      .where(and(eq(verificheEmail.ipHash, ipHash), gt(verificheEmail.creatoIl, unOraFa)));
    if ((perIp?.n ?? 0) >= LIMITE_CODICI_ORA_IP) {
      return risposta(429, "Troppe richieste dalla tua connessione. Riprova tra un'ora.");
    }
  }

  const codice = nuovoCodice();
  await db.insert(verificheEmail).values({
    email,
    ipHash,
    codiceHash: hashCodice(email, codice),
    scadenza: new Date(Date.now() + CODICE_VALIDO_MINUTI * 60 * 1000),
  });

  try {
    await inviaMail({
      a: email,
      oggetto: "Il tuo codice di verifica Segnalando.it",
      testo:
        `Il tuo codice di verifica e': ${codice}\n\n` +
        `Vale ${CODICE_VALIDO_MINUTI} minuti. Se non hai chiesto tu questo codice, ignora questa mail.`,
    });
  } catch (e) {
    console.error("Invio codice fallito", e);
    return risposta(502, "Non siamo riusciti a inviare la mail. Riprova tra poco.");
  }

  return NextResponse.json({ ok: true });
}
