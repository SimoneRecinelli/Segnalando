"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, isNull, not } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { agenzie, tokenPortale, utentiPortale } from "@/lib/schema";
import { richiediAdmin } from "@/lib/admin";
import { UUID } from "@/lib/stati";
import { dizionario, fmt } from "@/lib/i18n";
import { inviaMail } from "@/lib/mail";
import { ORE_LINK_INVITO_AGENZIA, chiudiTutteLeSessioni, creaLinkPassword } from "@/lib/portale";

function torna(messaggio?: { errore?: string; ok?: string }): never {
  revalidatePath("/backoffice/agenzie");
  const p = new URLSearchParams();
  if (messaggio?.errore) p.set("errore", messaggio.errore);
  if (messaggio?.ok) p.set("ok", messaggio.ok);
  const q = p.toString();
  redirect(q ? `/backoffice/agenzie?${q}` : "/backoffice/agenzie");
}

export async function creaAgenzia(formData: FormData) {
  await richiediAdmin();
  const nome = String(formData.get("nome") ?? "").trim();
  if (nome.length < 2 || nome.length > 120) torna({ errore: "Inserisci il nome dell'agenzia." });

  await getDb()
    .insert(agenzie)
    .values({
      nome,
      referente: String(formData.get("referente") ?? "").trim().slice(0, 120) || null,
      email: String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200) || null,
    });
  torna();
}

export async function attivaDisattiva(id: string) {
  await richiediAdmin();
  if (!UUID.test(id)) torna();
  await getDb().update(agenzie).set({ attiva: not(agenzie.attiva) }).where(eq(agenzie.id, id));
  torna();
}

// Manda (o rimanda) la mail con il link per scegliere la password del portale. Le agenzie usano l'italiano.
async function mandaInvito(utenteId: string, email: string) {
  const t = dizionario("it");
  const token = await creaLinkPassword(utenteId, "attivazione", ORE_LINK_INVITO_AGENZIA);
  const base = process.env.SITE_URL || "https://segnalando.vercel.app";
  await inviaMail({
    a: email,
    oggetto: "Invito al portale agenzie - Segnalando.it",
    testo:
      "Segnalando.it vi ha dato accesso al portale delle agenzie partner, dove potete consultare le segnalazioni assegnate alla vostra agenzia.\n\n" +
      fmt(t.mail.attivazioneTesto, { link: `${base}/password/${token}`, ore: ORE_LINK_INVITO_AGENZIA }),
  });
}

export async function invitaReferente(agenziaId: string, formData: FormData) {
  await richiediAdmin();
  if (!UUID.test(agenziaId)) torna();
  const email = z.string().trim().toLowerCase().email().max(200).safeParse(formData.get("email"));
  if (!email.success) torna({ errore: "Mail del referente non valida." });

  const db = getDb();
  const [agenzia] = await db.select({ attiva: agenzie.attiva }).from(agenzie).where(eq(agenzie.id, agenziaId)).limit(1);
  if (!agenzia?.attiva) torna({ errore: "L'agenzia non esiste o non e' attiva." });
  const [esistente] = await db
    .select({ id: utentiPortale.id })
    .from(utentiPortale)
    .where(eq(utentiPortale.email, email.data))
    .limit(1);
  if (esistente) torna({ errore: "Questa mail ha gia' un account (segnalatore o agenzia)." });

  const [nuovo] = await db
    .insert(utentiPortale)
    .values({ email: email.data, ruolo: "agenzia", agenziaId, lingua: "it" })
    .returning({ id: utentiPortale.id });
  try {
    await mandaInvito(nuovo.id, email.data);
  } catch (e) {
    console.error("Invio invito agenzia fallito", e);
    torna({ errore: "Referente aggiunto, ma la mail di invito non e' partita. Riprova con \"Rimanda invito\"." });
  }
  torna({ ok: `Invito inviato a ${email.data}.` });
}

export async function rimandaInvito(utenteId: string) {
  await richiediAdmin();
  if (!UUID.test(utenteId)) torna();
  const db = getDb();
  const [u] = await db
    .select({ id: utentiPortale.id, email: utentiPortale.email, attivo: utentiPortale.attivo })
    .from(utentiPortale)
    .where(and(eq(utentiPortale.id, utenteId), eq(utentiPortale.ruolo, "agenzia")))
    .limit(1);
  if (!u?.attivo) torna({ errore: "Referente non trovato o disattivato." });
  // I link precedenti non ancora usati smettono di funzionare.
  await db
    .update(tokenPortale)
    .set({ usatoIl: new Date() })
    .where(and(eq(tokenPortale.utenteId, u.id), isNull(tokenPortale.usatoIl)));
  try {
    await mandaInvito(u.id, u.email);
  } catch (e) {
    console.error("Invio invito agenzia fallito", e);
    torna({ errore: "La mail di invito non e' partita. Riprova tra poco." });
  }
  torna({ ok: `Invito rimandato a ${u.email}.` });
}

// Disattiva o riattiva l'accesso di un referente. Disattivando, viene scollegato subito.
export async function attivaDisattivaReferente(utenteId: string) {
  await richiediAdmin();
  if (!UUID.test(utenteId)) torna();
  const db = getDb();
  const [u] = await db
    .update(utentiPortale)
    .set({ attivo: not(utentiPortale.attivo) })
    .where(and(eq(utentiPortale.id, utenteId), eq(utentiPortale.ruolo, "agenzia")))
    .returning({ attivo: utentiPortale.attivo });
  if (u && !u.attivo) await chiudiTutteLeSessioni(utenteId);
  torna();
}
