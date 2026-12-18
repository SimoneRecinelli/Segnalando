import Link from "next/link";
import { PERIODI, type ChiavePeriodo, type Analisi } from "@/lib/analisi";

// useGrouping "always": in italiano lo standard non separa le migliaia sotto 10.000 (2400 invece di 2.400).
const euro = (v: number) =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" }).format(v);
const meseGiorno = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });

// Parte grafica del cruscotto, separata dal calcolo: si puo' mostrare anche con dati di prova.
export function VistaCruscotto({ a, chiave }: { a: Analisi; chiave: ChiavePeriodo }) {
  const differenza = a.precedente === null ? null : a.totale - a.precedente;
  const massimoImbuto = Math.max(1, ...a.imbuto.map((r) => r.n));
  const massimoSettimana = Math.max(1, ...a.settimane.map((s) => s.n));
  const totaleSettimane = a.settimane.reduce((t, s) => t + s.n, 0);

  return (
    <>
      <div className="intestazione-pagina">
        <h1>Cruscotto</h1>
        <nav className="chips" aria-label="Periodo">
          {PERIODI.map(([k, etichetta]) => (
            <Link
              key={k}
              href={`/backoffice/cruscotto?periodo=${k}`}
              className={k === chiave ? "chip-link attivo" : "chip-link"}
              aria-current={k === chiave ? "page" : undefined}
            >
              {etichetta}
            </Link>
          ))}
        </nav>
      </div>

      <section className="griglia-kpi" aria-label="Indicatori">
        <div className="kpi">
          <span className="kpi-etichetta">Segnalazioni</span>
          <span className="kpi-valore">{a.totale}</span>
          <span className="kpi-nota">
            {differenza === null
              ? "da sempre"
              : differenza === 0
                ? "come nel periodo precedente"
                : `${differenza > 0 ? "+" : ""}${differenza} rispetto al periodo precedente`}
          </span>
        </div>
        <Link href="/backoffice?filtro=da-lavorare" className="kpi kpi-link">
          <span className="kpi-etichetta">Da lavorare</span>
          <span className="kpi-valore">{a.daLavorare.n}</span>
          <span className={a.daLavorare.vecchie ? "kpi-nota attenzione" : "kpi-nota"}>
            {a.daLavorare.vecchie
              ? `${a.daLavorare.vecchie} da più di 7 giorni`
              : a.daLavorare.n
                ? "nessuna ferma da più di 7 giorni"
                : "tutto in ordine"}
          </span>
        </Link>
        <div className="kpi">
          <span className="kpi-etichetta">Atti firmati</span>
          <span className="kpi-valore">{a.attiFirmati}</span>
          <span className="kpi-nota">{a.percentualeAtti}% delle segnalazioni</span>
        </div>
        <div className="kpi">
          <span className="kpi-etichetta">Compensi pagati</span>
          <span className="kpi-valore">{euro(a.compensi.pagati)}</span>
          <span className={a.compensi.daPagare ? "kpi-nota attenzione" : "kpi-nota"}>
            {a.compensi.daPagare ? `${euro(a.compensi.daPagare)} da pagare` : "niente da pagare"}
          </span>
        </div>
      </section>

      <section className="scheda">
        <h2>Dove sono le segnalazioni</h2>
        <p className="aiuto">Quante segnalazioni del periodo sono arrivate almeno a ciascuno stato.</p>
        <div className="imbuto">
          {a.imbuto.map((r) => (
            <div className="imbuto-riga" key={r.chiave}>
              <span>{r.etichetta}</span>
              <span className="barra-fondo" aria-hidden="true">
                <span className="barra-piena" style={{ width: `${(r.n / massimoImbuto) * 100}%` }} />
              </span>
              <strong>{r.n}</strong>
            </div>
          ))}
        </div>
        <p className="aiuto">
          Tempo medio da ricevuta ad atto firmato:{" "}
          <strong>{a.giorniMediAtto === null ? "non ancora disponibile" : `${a.giorniMediAtto} giorni`}</strong>
        </p>
      </section>

      <section className="scheda">
        <h2>Segnalazioni per settimana</h2>
        <p className="aiuto">Ultime 12 settimane, {totaleSettimane} in tutto.</p>
        <div className="colonne" role="img" aria-label={`Segnalazioni per settimana: ${a.settimane.map((s) => s.n).join(", ")}`}>
          {a.settimane.map((s, i) => (
            <div className="colonna" key={s.inizio.toISOString()} title={`Settimana del ${meseGiorno(s.inizio)}: ${s.n}`}>
              <span className="colonna-numero">{s.n || ""}</span>
              <span
                className={i === a.settimane.length - 1 ? "colonna-barra corrente" : "colonna-barra"}
                style={{ height: `${Math.max(s.n ? 6 : 2, (s.n / massimoSettimana) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="colonne-assi">
          <span>{meseGiorno(a.settimane[0].inizio)}</span>
          <span>questa settimana</span>
        </div>
      </section>

      <div className="griglia-due">
        <section className="scheda">
          <h2>Per agenzia</h2>
          {a.perAgenzia.length === 0 ? (
            <p className="aiuto">Nessuna segnalazione nel periodo.</p>
          ) : (
            <ul className="elenco-valori">
              {a.perAgenzia.map((r) => (
                <li key={r.agenzia ?? "nessuna"} className={r.agenzia ? "" : "attenzione"}>
                  <span>{r.agenzia ?? "Non assegnate"}</span>
                  <strong>{r.n}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="scheda">
          <h2>Comuni principali</h2>
          {a.perComune.length === 0 ? (
            <p className="aiuto">Nessuna segnalazione nel periodo.</p>
          ) : (
            <ul className="elenco-valori">
              {a.perComune.map((r) => (
                <li key={r.comune}>
                  <span>{r.comune}</span>
                  <strong>{r.n}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
