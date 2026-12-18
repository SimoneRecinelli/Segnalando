"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { pagamenti, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { cifra } from "@/lib/cifratura";
import { ibanValido, normalizzaIban } from "@/lib/iban";
import { isLingua, percorso, type CodiceErrore, type Lingua } from "@/lib/i18n";

// Il segnalatore inserisce i dati di pagamento dalla pagina col suo link privato.
// Il dato (IBAN o mail PayPal) viene cifrato prima di arrivare al database.
// Gli errori tornano alla pagina come codice (?errore=iban): la pagina mostra il testo nella lingua giusta.
export async function salvaDatiPagamento(linguaRichiesta: Lingua, token: string, formData: FormData) {
  const lingua: Lingua = isLingua(linguaRichiesta) ? linguaRichiesta : "it";
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) redirect(percorso(lingua, "/"));

  function vai(errore?: CodiceErrore): never {
    const pagina = percorso(lingua, `/stato/${token}`);
    redirect(errore ? `${pagina}?errore=${errore}` : pagina);
  }

  const m = formData.get("metodo");
  const metodo = m === "bonifico" || m === "paypal" ? m : null;
  const intestatario = String(formData.get("intestatario") ?? "").trim();
  const dato = String(formData.get("dato") ?? "").trim();

  if (!metodo) vai("metodo");
  if (intestatario.length < 3 || intestatario.length > 120) vai("intestatario");
  if (!/^[\p{L}\s'’.\-]+$/u.test(intestatario) || !/\p{L}+\s+\p{L}+/u.test(intestatario)) {
    vai("intestatario");
  }

  let valore: string;
  if (metodo === "bonifico") {
    const iban = normalizzaIban(dato);
    if (!ibanValido(iban)) vai("iban");
    valore = iban;
  } else {
    if (!z.string().email().safeParse(dato).success) vai("paypal");
    valore = dato.toLowerCase();
  }

  const db = getDb();
  const [s] = await db
    .select({ id: segnalazioni.id, stato: segnalazioni.stato })
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) redirect(percorso(lingua, "/"));

  const [pag] = await db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, s.id)).limit(1);
  if (s.stato !== "atto_firmato" || !pag?.richiestoIl || pag.pagatoIl) {
    vai("pagamentoNonServe");
  }
  if (pag.ibanCifrato) vai("pagamentoGiaRicevuto");

  await db
    .update(pagamenti)
    .set({ intestatario, metodo, ibanCifrato: cifra(valore) })
    .where(and(eq(pagamenti.segnalazioneId, s.id)));
  vai();
}
