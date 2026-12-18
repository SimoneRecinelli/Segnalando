import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pagamenti, segnalatori, segnalazioni } from "@/lib/schema";
import { LOCALE, dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";
import { utenteCorrente } from "@/lib/portale";
import { esci } from "../account-azioni";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).account.areaTitolo, robots: { index: false, follow: false } };
}

export default async function Area({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const utente = await utenteCorrente();
  if (!utente) redirect(percorso(lingua, "/accedi"));
  if (utente.ruolo === "agenzia") redirect("/agenzia");

  const tutto = dizionario(lingua);
  const t = tutto.account;
  const locale = LOCALE[lingua];
  const db = getDb();

  // Le segnalazioni "sue" sono quelle fatte con la stessa mail dell'account, anche prima di registrarsi.
  const suoi = db.select({ id: segnalatori.id }).from(segnalatori).where(eq(segnalatori.email, utente.email));
  const righe = await db
    .select({
      id: segnalazioni.id,
      indirizzo: segnalazioni.indirizzo,
      comune: segnalazioni.comune,
      stato: segnalazioni.stato,
      importo: segnalazioni.importo,
      creatoIl: segnalazioni.creatoIl,
      richiestoIl: pagamenti.richiestoIl,
      ibanCifrato: pagamenti.ibanCifrato,
    })
    .from(segnalazioni)
    .leftJoin(pagamenti, eq(pagamenti.segnalazioneId, segnalazioni.id))
    .where(inArray(segnalazioni.segnalatoreId, suoi))
    .orderBy(desc(segnalazioni.creatoIl))
    .limit(200);

  const euro = (v: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);
  const ricevuti = righe.filter((r) => r.stato === "pagato").reduce((tot, r) => tot + Number(r.importo ?? 0), 0);

  return (
    <>
      <div className="intestazione-pagina">
        <h1>{t.areaTitolo}</h1>
        <form action={esci.bind(null, lingua)}>
          <button type="submit" className="link-pulsante">
            {t.esci}
          </button>
        </form>
      </div>
      <p className="aiuto">{utente.email}</p>

      <div className="griglia-kpi due">
        <div className="kpi">
          <span className="kpi-etichetta">{t.totSegnalazioni}</span>
          <span className="kpi-valore">{righe.length}</span>
        </div>
        <div className="kpi">
          <span className="kpi-etichetta">{t.compensiRicevuti}</span>
          <span className="kpi-valore">{euro(ricevuti)}</span>
        </div>
      </div>

      {righe.length === 0 ? (
        <div className="scheda vuoto">{t.nessuna}</div>
      ) : (
        <ul className="lista-segnalazioni">
          {righe.map((r) => {
            const servePagamento = r.stato === "atto_firmato" && r.richiestoIl && !r.ibanCifrato;
            return (
              <li key={r.id}>
                <Link href={percorso(lingua, `/area/${r.id}`)} className="riga-segnalazione">
                  <span className="riga-testo">
                    <strong>
                      {r.indirizzo}, {r.comune}
                    </strong>
                    <span className={servePagamento ? "aiuto attenzione" : "aiuto"}>
                      {servePagamento
                        ? t.inserisciPagamento
                        : `${r.creatoIl.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}${
                            r.importo ? ` · ${euro(Number(r.importo))}` : ""
                          }`}
                    </span>
                  </span>
                  <span className={`badge-stato stato-${r.stato}`}>{tutto.stato.stati[r.stato]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p>
        <Link href={percorso(lingua, "/segnala")} className="pulsante pieno">
          {t.nuovaSegnalazione}
        </Link>
      </p>
    </>
  );
}
