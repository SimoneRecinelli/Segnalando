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
import { dizionario, fmt } from "@/lib/i18n";

// Invia un codice a 6 cifre alla mail indicata, dopo il controllo anti-bot.
// Gli errori sono codici (vedi lib/i18n): il form li mostra nella lingua della pagina.
export async function POST(req: Request) {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return risposta(400, "richiesta");
  }

  const dati = invioCodiceSchema.safeParse(corpo);
  if (!dati.success) return risposta(400, dati.error.issues[0]?.message ?? "dati");
  const { email, turnstileToken, lingua } = dati.data;
  const t = dizionario(lingua);

  if (emailTemporanea(email)) {
    return risposta(400, "emailTemporanea");
  }
  if (!(await verificaTurnstile(turnstileToken, ipDa(req)))) {
    return risposta(400, "antibot");
  }

  const db = getDb();

  // Limite per indirizzo: massimo LIMITE_CODICI_ORA codici nell'ultima ora.
  const unOraFa = new Date(Date.now() - 60 * 60 * 1000);
  const [conteggio] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(verificheEmail)
    .where(and(eq(verificheEmail.email, email), gt(verificheEmail.creatoIl, unOraFa)));
  if ((conteggio?.n ?? 0) >= LIMITE_CODICI_ORA) {
    return risposta(429, "troppiCodici");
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
      return risposta(429, "troppiIp");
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
      oggetto: t.mail.codiceOggetto,
      testo: fmt(t.mail.codiceTesto, { codice, minuti: CODICE_VALIDO_MINUTI }),
    });
  } catch (e) {
    console.error("Invio codice fallito", e);
    return risposta(502, "invioMail");
  }

  return NextResponse.json({ ok: true });
}
