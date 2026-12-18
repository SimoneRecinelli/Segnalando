import { LOCALE, dizionario, testoErrore, type Lingua } from "@/lib/i18n";
import type { cambiStato, pagamenti, segnalazioni } from "@/lib/schema";
import { Icona } from "../../icone";

const ORDINE_STATI = ["ricevuta", "contattato", "incarico", "atto_firmato", "pagato"] as const;

type Segnalazione = typeof segnalazioni.$inferSelect;
type CambioStato = typeof cambiStato.$inferSelect;
type Pagamento = typeof pagamenti.$inferSelect;

// Stato di una segnalazione: usata dal link privato e dall'area del segnalatore.
export function VistaStato({
  s,
  storico,
  pag,
  lingua,
  errore,
  azionePagamento,
  linkPersonale = true,
}: {
  s: Segnalazione;
  storico: CambioStato[];
  pag: Pagamento | undefined;
  lingua: Lingua;
  errore?: string;
  azionePagamento: (formData: FormData) => void | Promise<void>;
  linkPersonale?: boolean;
}) {
  const tutto = dizionario(lingua);
  const t = tutto.stato;
  const locale = LOCALE[lingua];
  const indiceCorrente = ORDINE_STATI.findIndex((chiave) => chiave === s.stato);
  const data = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const etichetta = (stato: string) => t.stati[stato as keyof typeof t.stati] ?? stato;

  const servonoDatiPagamento = s.stato === "atto_firmato" && Boolean(pag?.richiestoIl) && !pag?.ibanCifrato;
  const datiPagamentoRicevuti = s.stato === "atto_firmato" && Boolean(pag?.ibanCifrato);

  return (
    <>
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
          <form action={azionePagamento} className="scheda">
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

      {linkPersonale && <p className="aiuto">{t.linkPersonale}</p>}
    </>
  );
}
