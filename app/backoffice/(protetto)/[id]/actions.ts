"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, cambiStato, pagamenti, segnalatori, segnalazioni } from "@/lib/schema";
import { richiediAdmin } from "@/lib/admin";
import { STATI_CHIAVI, UUID } from "@/lib/stati";
import { nuovoToken, sha256 } from "@/lib/crypto";
import { inviaMail } from "@/lib/mail";
import { dizionario, fmt, isLingua, percorso } from "@/lib/i18n";

function torna(id: string, errore?: string): never {
  revalidatePath(`/backoffice/${id}`);
  redirect(errore ? `/backoffice/${id}?errore=${encodeURIComponent(errore)}` : `/backoffice/${id}`);
}

// Ogni azione ricontrolla chi la chiama e carica la segnalazione: le server action sono endpoint pubblici.
async function carica(id: string) {
  await richiediAdmin();
  if (!UUID.test(id)) redirect("/backoffice");
  const db = getDb();
  const [s] = await db.select().from(segnalazioni).where(eq(segnalazioni.id, id)).limit(1);
  if (!s) redirect("/backoffice");
  return { db, s };
}

export async function cambiaStato(id: string, formData: FormData) {
  const { db, s } = await carica(id);
  const nuovo = STATI_CHIAVI.find((k) => k === formData.get("stato"));
  if (!nuovo) torna(id, "Stato non valido.");
  if (nuovo === "pagato") torna(id, "Per 'Pagato' usa il pulsante 'Segna come pagato'.");
  if (STATI_CHIAVI.indexOf(nuovo) <= STATI_CHIAVI.indexOf(s.stato)) torna(id, "Puoi solo avanzare di stato.");

  const nota = String(formData.get("nota") ?? "").trim().slice(0, 300) || null;
  await db.batch([
    db.update(segnalazioni).set({ stato: nuovo, aggiornatoIl: new Date() }).where(eq(segnalazioni.id, id)),
    db.insert(cambiStato).values({ segnalazioneId: id, da: s.stato, a: nuovo, nota }),
  ]);
  torna(id);
}

export async function assegnaAgenzia(id: string, formData: FormData) {
  const { db, s } = await carica(id);
  const scelta = String(formData.get("agenzia") ?? "");

  let agenziaId: string | null = null;
  if (scelta) {
    if (!UUID.test(scelta)) torna(id, "Agenzia non valida.");
    const [a] = await db
      .select({ id: agenzie.id })
      .from(agenzie)
      .where(and(eq(agenzie.id, scelta), eq(agenzie.attiva, true)))
      .limit(1);
    if (!a) torna(id, "Agenzia non trovata o non attiva.");
    agenziaId = a.id;
  }

  // La data di assegnazione si aggiorna solo se cambia l'agenzia (e si azzera se la si toglie).
  const ora = new Date();
  const assegnataIl = agenziaId === null ? null : agenziaId === s.agenziaId ? s.assegnataIl : ora;
  await db.update(segnalazioni).set({ agenziaId, assegnataIl, aggiornatoIl: ora }).where(eq(segnalazioni.id, id));
  torna(id);
}

export async function impostaImporto(id: string, formData: FormData) {
  const { db } = await carica(id);
  const grezzo = String(formData.get("importo") ?? "").replace(",", ".").trim();
  const importo = Number(grezzo);
  if (!grezzo || !Number.isFinite(importo) || importo < 500 || importo > 1000) {
    torna(id, "L'importo deve essere tra 500 e 1.000 euro.");
  }
  const motivazione = String(formData.get("motivazione") ?? "").trim();
  if (motivazione.length < 5) torna(id, "Scrivi la motivazione dell'importo (almeno 5 caratteri).");

  await db
    .update(segnalazioni)
    .set({ importo: importo.toFixed(2), importoMotivazione: motivazione.slice(0, 300), aggiornatoIl: new Date() })
    .where(eq(segnalazioni.id, id));
  torna(id);
}

// Chiede i dati di pagamento al segnalatore. Nel database c'e' solo l'hash del token, quindi il link
// precedente non si puo' rimandare: si genera un nuovo link personale e quello vecchio smette di funzionare.
export async function richiediPagamento(id: string) {
  const { db, s } = await carica(id);
  if (s.stato !== "atto_firmato") torna(id, "I dati di pagamento si chiedono solo ad atto firmato.");
  if (!s.importo) torna(id, "Imposta prima l'importo.");
  const base = process.env.SITE_URL;
  if (!base) torna(id, "SITE_URL non configurato: serve per costruire il link.");

  const [esistente] = await db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, id)).limit(1);
  if (esistente?.pagatoIl) torna(id, "Pagamento gia' effettuato.");

  const [segnalatore] = await db
    .select({ email: segnalatori.email, lingua: segnalatori.lingua })
    .from(segnalatori)
    .where(eq(segnalatori.id, s.segnalatoreId))
    .limit(1);
  if (!segnalatore) torna(id, "Segnalatore non trovato.");

  const token = nuovoToken();
  // Mail e link nella lingua scelta da chi ha segnalato.
  const lingua = isLingua(segnalatore.lingua) ? segnalatore.lingua : "it";
  const t = dizionario(lingua);
  const link = `${base}${percorso(lingua, `/stato/${token}`)}`;
  try {
    await inviaMail({
      a: segnalatore.email,
      oggetto: t.mail.pagamentoOggetto,
      testo: fmt(t.mail.pagamentoTesto, { indirizzo: `${s.indirizzo}, ${s.comune}`, link }),
    });
  } catch (e) {
    console.error("Invio richiesta pagamento fallito", e);
    torna(id, "Invio della mail non riuscito. Non e' stato cambiato nulla.");
  }

  const ora = new Date();
  await db.batch([
    db.update(segnalazioni).set({ tokenHash: sha256(token), aggiornatoIl: ora }).where(eq(segnalazioni.id, id)),
    db
      .insert(pagamenti)
      .values({ segnalazioneId: id, importo: s.importo, richiestoIl: ora })
      .onConflictDoUpdate({ target: pagamenti.segnalazioneId, set: { richiestoIl: ora, importo: s.importo } }),
  ]);
  torna(id);
}

export async function segnaPagato(id: string) {
  const { db, s } = await carica(id);
  if (s.stato !== "atto_firmato") torna(id, "Si puo' segnare come pagato solo ad atto firmato.");

  const [pag] = await db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, id)).limit(1);
  if (!pag?.ibanCifrato) torna(id, "Mancano i dati di pagamento del segnalatore.");
  if (pag.pagatoIl) torna(id, "Gia' segnato come pagato.");

  const ora = new Date();
  await db.batch([
    db.update(pagamenti).set({ pagatoIl: ora }).where(eq(pagamenti.segnalazioneId, id)),
    db.update(segnalazioni).set({ stato: "pagato", aggiornatoIl: ora }).where(eq(segnalazioni.id, id)),
    db.insert(cambiStato).values({ segnalazioneId: id, da: "atto_firmato", a: "pagato", nota: "Pagamento effettuato" }),
  ]);
  torna(id);
}

export async function rimuoviScadenza(id: string) {
  const { db } = await carica(id);
  await db
    .update(segnalazioni)
    .set({ proprietarioDatiScadenzaIl: null, aggiornatoIl: new Date() })
    .where(eq(segnalazioni.id, id));
  torna(id);
}

export async function cancellaDatiProprietario(id: string) {
  const { db } = await carica(id);
  await db
    .update(segnalazioni)
    .set({
      proprietarioNome: null,
      proprietarioTelefono: null,
      proprietarioEmail: null,
      proprietarioDatiScadenzaIl: null,
      aggiornatoIl: new Date(),
    })
    .where(eq(segnalazioni.id, id));
  torna(id);
}
