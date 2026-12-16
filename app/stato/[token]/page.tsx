import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, pagamenti, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { salvaDatiPagamento } from "./azioni";
import { Icona } from "../../icone";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Stato della segnalazione",
  robots: { index: false, follow: false },
};

const STATI = [
  ["ricevuta", "Ricevuta"],
  ["contattato", "Contattato"],
  ["incarico", "Incarico"],
  ["atto_firmato", "Atto firmato"],
  ["pagato", "Pagato"],
] as const;

export default async function PaginaStato({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ errore?: string }>;
}) {
  const { token } = await params;
  const { errore } = await searchParams;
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

  const indiceCorrente = STATI.findIndex(([chiave]) => chiave === s.stato);
  const data = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  const servonoDatiPagamento = s.stato === "atto_firmato" && Boolean(pag?.richiestoIl) && !pag?.ibanCifrato;
  const datiPagamentoRicevuti = s.stato === "atto_firmato" && Boolean(pag?.ibanCifrato);

  return (
    <>
      <h1>Stato della segnalazione</h1>
      <div className="scheda riepilogo">
        <span className="bollino">
          <Icona nome="mappa" />
        </span>
        <div>
          <strong>
            {s.indirizzo}, {s.comune}
          </strong>
          <br />
          <span className="aiuto">Ricevuta il {data(s.creatoIl)}</span>
        </div>
      </div>

      <ul className="cronologia">
        {STATI.map(([chiave, etichetta], i) => (
          <li key={chiave} className={i < indiceCorrente ? "fatto" : i === indiceCorrente ? "corrente" : ""}>
            {etichetta}
          </li>
        ))}
      </ul>

      {s.importo && (
        <div className="scheda">
          <div className="riquadro-compenso">
            <strong>Compenso previsto</strong>
            <span className="compenso">
              {Number(s.importo).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}
            </span>
          </div>
          <p className="aiuto">Il compenso è pagato solo ad atto concluso.</p>
        </div>
      )}

      {servonoDatiPagamento && (
        <>
          <h2>Dati per il pagamento</h2>
          {errore && (
            <p className="errore" role="alert">
              {errore}
            </p>
          )}
          <form action={salvaDatiPagamento.bind(null, token)} className="scheda">
            <p className="avviso">
              L&apos;intestatario deve essere la persona che ha fatto la segnalazione. Il dato viene conservato
              cifrato.
            </p>
            <fieldset className="campo">
              <legend>Come vuoi essere pagato</legend>
              <label className="casella">
                <input type="radio" name="metodo" value="bonifico" defaultChecked /> Bonifico
              </label>
              <label className="casella">
                <input type="radio" name="metodo" value="paypal" /> PayPal
              </label>
            </fieldset>
            <div className="campo">
              <label htmlFor="intestatario">Nome e cognome dell&apos;intestatario</label>
              <input id="intestatario" name="intestatario" type="text" required maxLength={120} />
            </div>
            <div className="campo">
              <label htmlFor="dato">IBAN (o mail PayPal)</label>
              <input id="dato" name="dato" type="text" required maxLength={60} autoComplete="off" />
            </div>
            <button type="submit" className="pulsante pieno">
              Invia i dati
            </button>
          </form>
        </>
      )}

      {datiPagamentoRicevuti && <p className="avviso">Abbiamo ricevuto i tuoi dati di pagamento. Ti paghiamo a breve.</p>}

      {storico.length > 0 && (
        <>
          <h2>Cronologia</h2>
          <ul className="lista-spunte">
            {storico.map((c) => (
              <li key={c.id}>
                <Icona nome="spunta" />
                <span>
                  {data(c.data)}: {STATI.find(([k]) => k === c.a)?.[1] ?? c.a}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="aiuto">Questo link è personale: non condividerlo.</p>
    </>
  );
}
