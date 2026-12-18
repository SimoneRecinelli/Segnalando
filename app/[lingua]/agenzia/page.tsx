import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, segnalazioni } from "@/lib/schema";
import { utenteCorrente } from "@/lib/portale";
import { ETICHETTE_TIPO, STATI_CHIAVI, etichettaPiano, etichettaStato } from "@/lib/stati";
import { esci } from "../account-azioni";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portale agenzie", robots: { index: false, follow: false } };

const PERTINENZE = [
  ["haCantina", "Cantina"],
  ["haBox", "Box"],
  ["haPostoAuto", "Posto auto"],
  ["haGiardino", "Giardino"],
] as const;

// Portale delle agenzie partner: solo consultazione delle segnalazioni assegnate, solo dati dell'immobile.
// Niente note (testo libero che potrebbe contenere dati personali), niente proprietario, niente segnalatore.
export default async function PortaleAgenzia({ searchParams }: { searchParams: Promise<{ stato?: string }> }) {
  const utente = await utenteCorrente();
  if (!utente) redirect("/accedi");
  if (utente.ruolo !== "agenzia" || !utente.agenziaId) redirect("/area");

  const { stato } = await searchParams;
  const statoValido = STATI_CHIAVI.find((k) => k === stato);
  const db = getDb();

  const [[agenzia], righe] = await Promise.all([
    db.select({ nome: agenzie.nome, attiva: agenzie.attiva }).from(agenzie).where(eq(agenzie.id, utente.agenziaId)).limit(1),
    db
      .select({
        id: segnalazioni.id,
        indirizzo: segnalazioni.indirizzo,
        comune: segnalazioni.comune,
        cap: segnalazioni.cap,
        tipo: segnalazioni.tipo,
        piano: segnalazioni.piano,
        ultimoPiano: segnalazioni.ultimoPiano,
        haCantina: segnalazioni.haCantina,
        haBox: segnalazioni.haBox,
        haPostoAuto: segnalazioni.haPostoAuto,
        haGiardino: segnalazioni.haGiardino,
        stato: segnalazioni.stato,
        assegnataIl: segnalazioni.assegnataIl,
        creatoIl: segnalazioni.creatoIl,
      })
      .from(segnalazioni)
      .where(
        and(
          eq(segnalazioni.agenziaId, utente.agenziaId),
          statoValido ? eq(segnalazioni.stato, statoValido) : undefined,
        ),
      )
      .orderBy(desc(segnalazioni.assegnataIl), desc(segnalazioni.creatoIl))
      .limit(200),
  ]);

  // Agenzia disattivata dal backoffice: il referente puo' ancora entrare ma non vede piu' nulla.
  if (!agenzia?.attiva) {
    return (
      <>
        <h1>Portale agenzie</h1>
        <div className="scheda vuoto">L&apos;accesso della vostra agenzia è sospeso. Per informazioni contattate Segnalando.it.</div>
        <form action={esci.bind(null, "it")}>
          <button type="submit" className="link-pulsante">
            Esci
          </button>
        </form>
      </>
    );
  }

  const data = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <div className="intestazione-pagina">
        <h1>{agenzia?.nome ?? "Portale agenzie"}</h1>
        <form action={esci.bind(null, "it")}>
          <button type="submit" className="link-pulsante">
            Esci
          </button>
        </form>
      </div>
      <p className="aiuto">
        Segnalazioni assegnate alla vostra agenzia, in sola consultazione. Per aggiornamenti sullo stato e per i
        contatti del proprietario scrivete a Segnalando.it.
      </p>

      <nav className="chips filtri-rapidi" aria-label="Filtra per stato">
        <Link href="/agenzia" className={!statoValido ? "chip-link attivo" : "chip-link"}>
          Tutte
        </Link>
        {STATI_CHIAVI.map((k) => (
          <Link key={k} href={`/agenzia?stato=${k}`} className={k === statoValido ? "chip-link attivo" : "chip-link"}>
            {etichettaStato(k)}
          </Link>
        ))}
      </nav>

      {righe.length === 0 ? (
        <div className="scheda vuoto">Nessuna segnalazione assegnata{statoValido ? " in questo stato" : ""}.</div>
      ) : (
        righe.map((r) => {
          const pertinenze = PERTINENZE.filter(([k]) => r[k]).map(([, nome]) => nome);
          const piano = etichettaPiano(r.piano, r.ultimoPiano);
          return (
            <article key={r.id} className="scheda">
              <div className="riga-segnalazione senza-spazio">
                <strong className="titolo-scheda">
                  {r.indirizzo}, {r.comune}
                  {r.cap ? ` (${r.cap})` : ""}
                </strong>
                <span className={`badge-stato stato-${r.stato}`}>{etichettaStato(r.stato)}</span>
              </div>
              <p className="aiuto">
                {ETICHETTE_TIPO[r.tipo] ?? r.tipo}
                {piano ? ` · ${piano}` : ""}
                {pertinenze.length ? ` · ${pertinenze.join(", ")}` : ""}
                <br />
                Assegnata il {data(r.assegnataIl ?? r.creatoIl)}
              </p>
            </article>
          );
        })
      )}
    </>
  );
}
