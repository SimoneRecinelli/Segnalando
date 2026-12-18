"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { pagamenti, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { cifra } from "@/lib/cifratura";
import { ibanValido, normalizzaIban } from "@/lib/iban";

// Il segnalatore inserisce i dati di pagamento dalla pagina col suo link privato.
// Il dato (IBAN o mail PayPal) viene cifrato prima di arrivare al database.
export async function salvaDatiPagamento(token: string, formData: FormData) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) redirect("/");

  function vai(errore?: string): never {
    redirect(errore ? `/stato/${token}?errore=${encodeURIComponent(errore)}` : `/stato/${token}`);
  }

  const m = formData.get("metodo");
  const metodo = m === "bonifico" || m === "paypal" ? m : null;
  const intestatario = String(formData.get("intestatario") ?? "").trim();
  const dato = String(formData.get("dato") ?? "").trim();

  if (!metodo) vai("Scegli come vuoi essere pagato.");
  if (intestatario.length < 3 || intestatario.length > 120) vai("Inserisci nome e cognome dell'intestatario.");
  if (!/^[\p{L}\s'’.\-]+$/u.test(intestatario) || !/\p{L}+\s+\p{L}+/u.test(intestatario)) {
    vai("Scrivi nome e cognome dell'intestatario, solo con lettere.");
  }

  let valore: string;
  if (metodo === "bonifico") {
    const iban = normalizzaIban(dato);
    if (!ibanValido(iban)) vai("L'IBAN non sembra valido. Controllalo e riprova.");
    valore = iban;
  } else {
    if (!z.string().email().safeParse(dato).success) vai("Inserisci la mail del tuo conto PayPal.");
    valore = dato.toLowerCase();
  }

  const db = getDb();
  const [s] = await db
    .select({ id: segnalazioni.id, stato: segnalazioni.stato })
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) redirect("/");

  const [pag] = await db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, s.id)).limit(1);
  if (s.stato !== "atto_firmato" || !pag?.richiestoIl || pag.pagatoIl) {
    vai("In questo momento non servono dati di pagamento.");
  }
  if (pag.ibanCifrato) vai("Abbiamo gia' ricevuto i tuoi dati. Per modificarli contattaci.");

  await db
    .update(pagamenti)
    .set({ intestatario, metodo, ibanCifrato: cifra(valore) })
    .where(and(eq(pagamenti.segnalazioneId, s.id)));
  vai();
}
