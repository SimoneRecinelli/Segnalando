import { cache } from "react";
import { cookies, headers } from "next/headers";
import { and, count, eq, gt, isNull, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { hashIp, nuovoToken, sha256 } from "@/lib/crypto";
import { sessioniPortale, tentativiAccesso, tokenPortale, utentiPortale } from "@/lib/schema";

// Sessioni dell'area riservata di segnalatori e agenzie (separate dal login del backoffice).
// Nel browser c'e' solo un codice casuale in un cookie non leggibile da JavaScript; nel database il suo hash.

export const COOKIE_SESSIONE = "segnalando_sessione";
const DURATA_SESSIONE_GIORNI = 14;
export const TENTATIVI_PRIMA_DEL_BLOCCO = 5;
export const MINUTI_BLOCCO = 15;
const FALLITI_MAX_PER_IP = 10; // in 15 minuti, su tutti gli account
export const ORE_LINK_RESET = 1;
export const ORE_LINK_ATTIVAZIONE = 24;
export const ORE_LINK_INVITO_AGENZIA = 24 * 7;

export type UtentePortale = {
  id: string;
  email: string;
  ruolo: "segnalatore" | "agenzia";
  agenziaId: string | null;
  lingua: string;
};

export async function ipHashCorrente(): Promise<string | null> {
  const h = await headers();
  const ip =
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip ? hashIp(ip) : null;
}

export async function creaSessione(utenteId: string) {
  const token = nuovoToken();
  const scadenza = new Date(Date.now() + DURATA_SESSIONE_GIORNI * 24 * 60 * 60 * 1000);
  await getDb().insert(sessioniPortale).values({ utenteId, tokenHash: sha256(token), scadenza });
  (await cookies()).set(COOKIE_SESSIONE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: scadenza,
  });
}

// Utente collegato, oppure null. "cache" evita di rileggere il database piu' volte nella stessa richiesta.
export const utenteCorrente = cache(async (): Promise<UtentePortale | null> => {
  const token = (await cookies()).get(COOKIE_SESSIONE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [riga] = await getDb()
    .select({
      id: utentiPortale.id,
      email: utentiPortale.email,
      ruolo: utentiPortale.ruolo,
      agenziaId: utentiPortale.agenziaId,
      lingua: utentiPortale.lingua,
    })
    .from(sessioniPortale)
    .innerJoin(utentiPortale, eq(sessioniPortale.utenteId, utentiPortale.id))
    .where(
      and(
        eq(sessioniPortale.tokenHash, sha256(token)),
        gt(sessioniPortale.scadenza, new Date()),
        eq(utentiPortale.attivo, true),
      ),
    )
    .limit(1);
  return riga ?? null;
});

export async function chiudiSessioneCorrente() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESSIONE)?.value;
  if (token) await getDb().delete(sessioniPortale).where(eq(sessioniPortale.tokenHash, sha256(token)));
  jar.delete(COOKIE_SESSIONE);
}

export async function chiudiTutteLeSessioni(utenteId: string) {
  await getDb().delete(sessioniPortale).where(eq(sessioniPortale.utenteId, utenteId));
}

// Link monouso per creare o reimpostare la password. Restituisce il token in chiaro (va solo nella mail).
export async function creaLinkPassword(utenteId: string, scopo: "attivazione" | "reset", ore: number) {
  const token = nuovoToken();
  await getDb()
    .insert(tokenPortale)
    .values({ utenteId, scopo, tokenHash: sha256(token), scadenza: new Date(Date.now() + ore * 60 * 60 * 1000) });
  return token;
}

// Link richiesti nell'ultima ora per un account: limita le mail inviate alla stessa persona.
export async function linkRecenti(utenteId: string) {
  const [r] = await getDb()
    .select({ n: count() })
    .from(tokenPortale)
    .where(and(eq(tokenPortale.utenteId, utenteId), gt(tokenPortale.creatoIl, new Date(Date.now() - 60 * 60 * 1000))));
  return Number(r?.n ?? 0);
}

// Controlla un link per la password senza consumarlo (per mostrare il modulo).
export async function leggiLinkPassword(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [riga] = await getDb()
    .select({
      tokenId: tokenPortale.id,
      scopo: tokenPortale.scopo,
      utenteId: utentiPortale.id,
      email: utentiPortale.email,
      ruolo: utentiPortale.ruolo,
      lingua: utentiPortale.lingua,
    })
    .from(tokenPortale)
    .innerJoin(utentiPortale, eq(tokenPortale.utenteId, utentiPortale.id))
    .where(
      and(
        eq(tokenPortale.tokenHash, sha256(token)),
        isNull(tokenPortale.usatoIl),
        gt(tokenPortale.scadenza, new Date()),
        eq(utentiPortale.attivo, true),
      ),
    )
    .limit(1);
  return riga ?? null;
}

// Troppi accessi falliti dalla stessa connessione negli ultimi 15 minuti?
export async function ipBloccato(ipHash: string | null) {
  if (!ipHash) return false;
  const [r] = await getDb()
    .select({ n: count() })
    .from(tentativiAccesso)
    .where(
      and(
        eq(tentativiAccesso.ipHash, ipHash),
        eq(tentativiAccesso.riuscito, false),
        gt(tentativiAccesso.creatoIl, new Date(Date.now() - 15 * 60 * 1000)),
      ),
    );
  return Number(r?.n ?? 0) >= FALLITI_MAX_PER_IP;
}

export async function registraTentativo(ipHash: string | null, riuscito: boolean) {
  const db = getDb();
  await db.insert(tentativiAccesso).values({ ipHash, riuscito });
  // Pulizia leggera: i tentativi piu' vecchi di un giorno non servono piu'.
  await db.delete(tentativiAccesso).where(lt(tentativiAccesso.creatoIl, new Date(Date.now() - 24 * 60 * 60 * 1000)));
}
