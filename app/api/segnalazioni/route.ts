import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, consensi, segnalatori, segnalazioni, verificheEmail } from "@/lib/schema";
import { hashCodice, hashIp, nuovoToken, sha256, uguali } from "@/lib/crypto";
import {
  TENTATIVI_MASSIMI_CODICE,
  VERSIONE_INFORMATIVA,
  aggiungiMesi,
  mesiConservazioneProprietario,
} from "@/lib/config";
import { ipDa, risposta } from "@/lib/http";
import { inviaMail } from "@/lib/mail";
import { segnalazioneSchema } from "@/lib/validation";

// Riceve la segnalazione completa. Il codice mail deve essere valido: e' la verifica del segnalatore.
export async function POST(req: Request) {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return risposta(400, "Richiesta non valida.");
  }

  const dati = segnalazioneSchema.safeParse(corpo);
  if (!dati.success) return risposta(400, dati.error.issues[0]?.message ?? "Dati non validi.");
  const d = dati.data;

  const haProprietario = Boolean(d.proprietarioNome || d.proprietarioTelefono || d.proprietarioEmail);
  if (haProprietario && !d.dichiaraTitolo) {
    return risposta(400, "Per indicare i dati del proprietario devi dichiarare di poterli fornire.");
  }

  const db = getDb();
  const ora = new Date();

  // Ultimo codice ancora valido per questa mail, con tentativi residui.
  const [verifica] = await db
    .select()
    .from(verificheEmail)
    .where(
      and(
        eq(verificheEmail.email, d.email),
        gt(verificheEmail.scadenza, ora),
        lt(verificheEmail.tentativi, TENTATIVI_MASSIMI_CODICE),
      ),
    )
    .orderBy(desc(verificheEmail.creatoIl))
    .limit(1);
  if (!verifica) return risposta(400, "Codice scaduto o troppi tentativi. Richiedine uno nuovo.");

  // Il tentativo si conta prima del confronto, cosi' non si puo' indovinare a raffica.
  await db
    .update(verificheEmail)
    .set({ tentativi: sql`${verificheEmail.tentativi} + 1` })
    .where(eq(verificheEmail.id, verifica.id));

  if (!uguali(hashCodice(d.email, d.codice), verifica.codiceHash)) {
    return risposta(400, "Codice non corretto.");
  }

  let scadenzaProprietario: Date | null = null;
  if (haProprietario) {
    try {
      scadenzaProprietario = aggiungiMesi(ora, mesiConservazioneProprietario());
    } catch (e) {
      console.error(e);
      return risposta(500, "Configurazione incompleta. Riprova piu' tardi.");
    }
  }

  const [segnalatore] = await db
    .insert(segnalatori)
    .values({ email: d.email, nome: d.nome, cellulare: d.cellulare, emailVerificataIl: ora })
    .onConflictDoUpdate({
      target: segnalatori.email,
      set: { nome: d.nome, cellulare: d.cellulare, emailVerificataIl: ora },
    })
    .returning({ id: segnalatori.id });
  if (!segnalatore) return risposta(500, "Salvataggio non riuscito. Riprova.");

  const token = nuovoToken();
  const idSegnalazione = randomUUID();
  const ip = ipDa(req);

  await db.batch([
    db.insert(segnalazioni).values({
      id: idSegnalazione,
      tokenHash: sha256(token),
      indirizzo: d.indirizzo,
      comune: d.comune,
      cap: d.cap ?? null,
      tipo: d.tipo,
      haCantina: d.haCantina,
      haBox: d.haBox,
      haPostoAuto: d.haPostoAuto,
      haGiardino: d.haGiardino,
      note: d.note ?? null,
      segnalatoreId: segnalatore.id,
      proprietarioNome: d.proprietarioNome ?? null,
      proprietarioTelefono: d.proprietarioTelefono ?? null,
      proprietarioEmail: d.proprietarioEmail ?? null,
      proprietarioDatiScadenzaIl: scadenzaProprietario,
    }),
    db.insert(consensi).values({
      segnalazioneId: idSegnalazione,
      dichiaraTitoloProprietario: haProprietario && d.dichiaraTitolo,
      versioneInformativa: VERSIONE_INFORMATIVA,
      ipHash: ip ? hashIp(ip) : null,
    }),
    db.insert(cambiStato).values({ segnalazioneId: idSegnalazione, da: null, a: "ricevuta" }),
    db.delete(verificheEmail).where(eq(verificheEmail.email, d.email)),
  ]);

  const base = process.env.SITE_URL || new URL(req.url).origin;
  const linkStato = `${base}/stato/${token}`;

  let mailInviata = true;
  try {
    await inviaMail({
      a: d.email,
      oggetto: "Segnalazione ricevuta - Segnalando.it",
      testo:
        `Abbiamo ricevuto la tua segnalazione per ${d.indirizzo}, ${d.comune}.\n\n` +
        `Puoi seguirne lo stato da questo link personale (non condividerlo):\n${linkStato}\n\n` +
        `Non devi contattare il proprietario ne' trattare per nostro conto: ci pensiamo noi.`,
    });
  } catch (e) {
    console.error("Invio mail di conferma fallito", e);
    mailInviata = false;
  }

  return NextResponse.json({ ok: true, linkStato, mailInviata });
}
