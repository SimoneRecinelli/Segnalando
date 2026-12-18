import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, pagamenti, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { LOCALE, dizionario, isLingua, testoErrore, type Lingua } from "@/lib/i18n";
import { salvaDatiPagamento } from "./azioni";
import { Icona } from "../../../icone";

export const dynamic = "force-dynamic";

const ORDINE_STATI = ["ricevuta", "contattato", "incarico", "atto_firmato", "pagato"] as const;

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).stato.titolo, robots: { index: false, follow: false } };
}

export default async function PaginaStato({
  params,
  searchParams,
}: {
  params: Promise<{ lingua: string; token: string }>;
  searchParams: Promise<{ errore?: string }>;
}) {
  const { lingua: l, token } = await params;
  const { errore } = await searchParams;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const tutto = dizionario(lingua);
  const t = tutto.stato;
  // Il token e' di 32 byte in base64url: 43 caratteri.
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();

  const db = getDb();
  const [s] = await db
    .select()
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) notFound();

  const [storico, righePagamento] = await Promise.all([
    db.select().from(cambiStato).where(eq(cambiStato.segnalazioneId, s.id)).orderBy(asc(cambiStato.data)),
    db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, s.id)).limit(1),
  ]);
  const pag = righePagamento[0];

  const locale = LOCALE[lingua];
  const indiceCorrente = ORDINE_STATI.findIndex((chiave) => chiave === s.stato);
  const data = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const etichetta = (stato: string) => t.stati[stato as keyof typeof t.stati] ?? stato;

  const servonoDatiPagamento = s.stato === "atto_firmato" && Boolean(pag?.richiestoIl) && !pag?.ibanCifrato;
  const datiPagamentoRicevuti = s.stato === "atto_firmato" && Boolean(pag?.ibanCifrato);

  return (
    <>
      <h1>{t.titolo}</h1>
      <div className="scheda riepilogo">
        <span className="bollino">
          <Icona nome="mappa" />
        </span>
        <div>
          <strong>
            {s.indirizzo}, {s.comune}
          </strong>
          <br />
          <span className="aiuto">{t.ricevutaIl.replace("{data}", data(s.creatoIl))}</span>
        </div>
      </div>

      <ul className="cronologia">
        {ORDINE_STATI.map((chiave, i) => (
          <li key={chiave} className={i < indiceCorrente ? "fatto" : i === indiceCorrente ? "corrente" : ""}>
            {t.stati[chiave]}
          </li>
        ))}
      </ul>

      {s.importo && (
        <div className="scheda">
          <div className="riquadro-compenso">
            <strong>{t.compensoPrevisto}</strong>
            <span className="compenso">
              {Number(s.importo).toLocaleString(locale, { style: "currency", currency: "EUR" })}
            </span>
          </div>
          <p className="aiuto">{t.soloAdAtto}</p>
        </div>
      )}

      {servonoDatiPagamento && (
        <>
          <h2>{t.datiPagamento}</h2>
          {errore && (
            <p className="errore" role="alert">
              {testoErrore(tutto, errore)}
            </p>
          )}
          <form action={salvaDatiPagamento.bind(null, lingua, token)} className="scheda">
            <p className="avviso">{t.intestatarioAvviso}</p>
            <fieldset className="campo">
              <legend>{t.comePagato}</legend>
              <label className="casella">
                <input type="radio" name="metodo" value="bonifico" defaultChecked /> {t.bonifico}
              </label>
              <label className="casella">
                <input type="radio" name="metodo" value="paypal" /> {t.paypal}
              </label>
            </fieldset>
            <div className="campo">
              <label htmlFor="intestatario">{t.intestatario}</label>
              <input id="intestatario" name="intestatario" type="text" required maxLength={120} autoComplete="name" />
            </div>
            <div className="campo">
              <label htmlFor="dato">{t.iban}</label>
              <input id="dato" name="dato" type="text" required maxLength={60} autoComplete="off" />
            </div>
            <button type="submit" className="pulsante pieno">
              {t.inviaDati}
            </button>
          </form>
        </>
      )}

      {datiPagamentoRicevuti && <p className="avviso">{t.datiRicevuti}</p>}

      {storico.length > 0 && (
        <>
          <h2>{t.cronologia}</h2>
          <ul className="lista-spunte">
            {storico.map((c) => (
              <li key={c.id}>
                <Icona nome="spunta" />
                <span>
                  {data(c.data)}: {etichetta(c.a)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="aiuto">{t.linkPersonale}</p>
    </>
  );
}
