"use server";

import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { pagamenti, segnalatori, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { cifra } from "@/lib/cifratura";
import { ibanValido, normalizzaIban } from "@/lib/iban";
import { isLingua, percorso, type CodiceErrore, type Lingua } from "@/lib/i18n";
import { utenteCorrente } from "@/lib/portale";
import { UUID } from "@/lib/stati";

// Il segnalatore inserisce i dati di pagamento dal link privato o dalla sua area.
// Il dato (IBAN o mail PayPal) viene cifrato prima di arrivare al database.
// Gli errori tornano alla pagina come codice (?errore=iban): la pagina mostra il testo nella lingua giusta.

// Controlla e salva i dati per una segnalazione gia' individuata. Restituisce un codice di errore o null.
async function registraPagamento(segnalazioneId: string, formData: FormData): Promise<CodiceErrore | null> {
  const m = formData.get("metodo");
  const metodo = m === "bonifico" || m === "paypal" ? m : null;
  const intestatario = String(formData.get("intestatario") ?? "").trim();
  const dato = String(formData.get("dato") ?? "").trim();

  if (!metodo) return "metodo";
  if (intestatario.length < 3 || intestatario.length > 120) return "intestatario";
  if (!/^[\p{L}\s'’.\-]+$/u.test(intestatario) || !/\p{L}+\s+\p{L}+/u.test(intestatario)) return "intestatario";

  let valore: string;
  if (metodo === "bonifico") {
    const iban = normalizzaIban(dato);
    if (!ibanValido(iban)) return "iban";
    valore = iban;
  } else {
    if (!z.string().email().safeParse(dato).success) return "paypal";
    valore = dato.toLowerCase();
  }

  const db = getDb();
  const [s] = await db
    .select({ stato: segnalazioni.stato })
    .from(segnalazioni)
    .where(eq(segnalazioni.id, segnalazioneId))
    .limit(1);
  const [pag] = await db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, segnalazioneId)).limit(1);
  if (!s || s.stato !== "atto_firmato" || !pag?.richiestoIl || pag.pagatoIl) return "pagamentoNonServe";
  if (pag.ibanCifrato) return "pagamentoGiaRicevuto";

  await db
    .update(pagamenti)
    .set({ intestatario, metodo, ibanCifrato: cifra(valore) })
    .where(and(eq(pagamenti.segnalazioneId, segnalazioneId)));
  return null;
}

function torna(pagina: string, errore: CodiceErrore | null): never {
  redirect(errore ? `${pagina}?errore=${errore}` : pagina);
}

// Dal link privato (pagina /stato/<token>).
export async function salvaDatiPagamento(linguaRichiesta: Lingua, token: string, formData: FormData) {
  const lingua: Lingua = isLingua(linguaRichiesta) ? linguaRichiesta : "it";
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) redirect(percorso(lingua, "/"));
  const [s] = await getDb()
    .select({ id: segnalazioni.id })
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) redirect(percorso(lingua, "/"));
  torna(percorso(lingua, `/stato/${token}`), await registraPagamento(s.id, formData));
}

// Dall'area del segnalatore collegato: la segnalazione deve essere sua (stessa mail).
export async function salvaDatiPagamentoArea(linguaRichiesta: Lingua, id: string, formData: FormData) {
  const lingua: Lingua = isLingua(linguaRichiesta) ? linguaRichiesta : "it";
  const utente = await utenteCorrente();
  if (!utente || utente.ruolo !== "segnalatore") redirect(percorso(lingua, "/accedi"));
  if (!UUID.test(id)) redirect(percorso(lingua, "/area"));
  const db = getDb();
  const suoi = db.select({ id: segnalatori.id }).from(segnalatori).where(eq(segnalatori.email, utente.email));
  const [s] = await db
    .select({ id: segnalazioni.id })
    .from(segnalazioni)
    .where(and(eq(segnalazioni.id, id), inArray(segnalazioni.segnalatoreId, suoi)))
    .limit(1);
  if (!s) redirect(percorso(lingua, "/area"));
  torna(percorso(lingua, `/area/${id}`), await registraPagamento(s.id, formData));
}
