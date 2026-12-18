import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, cambiStato, pagamenti, segnalatori, segnalazioni } from "@/lib/schema";
import { decifra } from "@/lib/cifratura";
import { ETICHETTE_TIPO, STATI, UUID, etichettaPiano, etichettaStato } from "@/lib/stati";
import { NOMI_LINGUE, type Lingua } from "@/lib/i18n";
import {
  assegnaAgenzia,
  cambiaStato,
  cancellaDatiProprietario,
  impostaImporto,
  richiediPagamento,
  rimuoviScadenza,
  segnaPagato,
} from "./actions";

function datoPagamento(cifrato: string | null): string {
  if (!cifrato) return "";
  try {
    return decifra(cifrato);
  } catch {
    return "(non leggibile: controlla IBAN_KEY)";
  }
}

export default async function Dettaglio({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ errore?: string }>;
}) {
  const { id } = await params;
  const { errore } = await searchParams;
  if (!UUID.test(id)) notFound();

  const db = getDb();
  const [riga] = await db
    .select({ s: segnalazioni, segnalatore: segnalatori })
    .from(segnalazioni)
    .innerJoin(segnalatori, eq(segnalazioni.segnalatoreId, segnalatori.id))
    .where(eq(segnalazioni.id, id))
    .limit(1);
  if (!riga) notFound();
  const { s, segnalatore } = riga;

  const [storico, agenzieAttive, righePagamento] = await Promise.all([
    db.select().from(cambiStato).where(eq(cambiStato.segnalazioneId, id)).orderBy(asc(cambiStato.data)),
    db.select().from(agenzie).where(eq(agenzie.attiva, true)),
    db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, id)).limit(1),
  ]);
  const pag = righePagamento[0];

  const indiceStato = STATI.findIndex(([k]) => k === s.stato);
  const prossimiStati = STATI.filter(([k], i) => i > indiceStato && k !== "pagato");
  const pertinenze = [
    s.haCantina && "cantina",
    s.haBox && "box",
    s.haPostoAuto && "posto auto",
    s.haGiardino && "giardino",
  ].filter(Boolean);
  const dataOra = (d: Date) => d.toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <h1>
        {s.indirizzo}, {s.comune}
      </h1>
      {errore && (
        <p className="errore" role="alert">
          {errore}
        </p>
      )}

      <div className="scheda">
        <p>
          <strong>Stato:</strong> {etichettaStato(s.stato)} · <strong>Tipo:</strong>{" "}
          {ETICHETTE_TIPO[s.tipo] ?? s.tipo}
          {etichettaPiano(s.piano, s.ultimoPiano) ? ` · ${etichettaPiano(s.piano, s.ultimoPiano)}` : ""}
          {s.cap ? ` · CAP ${s.cap}` : ""}
        </p>
        <p>
          <strong>Pertinenze:</strong> {pertinenze.length ? pertinenze.join(", ") : "nessuna"}
        </p>
        {s.note && (
          <p>
            <strong>Note:</strong> {s.note}
          </p>
        )}
        <p>
          <strong>Ricevuta:</strong> {dataOra(s.creatoIl)}
        </p>
      </div>

      <h2>Segnalatore</h2>
      <div className="scheda">
        <p>
          <strong>{segnalatore.nome ?? "Nome non indicato"}</strong>
          {segnalatore.lingua && segnalatore.lingua !== "it" && (
            <span className="aiuto"> · lingua: {NOMI_LINGUE[segnalatore.lingua as Lingua] ?? segnalatore.lingua}</span>
          )}
          <br />
          <a href={`mailto:${segnalatore.email}`}>{segnalatore.email}</a> ·{" "}
          <a href={`tel:${segnalatore.cellulare}`}>{segnalatore.cellulare}</a>
        </p>
        <p className="aiuto">Cellulare non verificato via SMS: da confermare alla prima chiamata.</p>
      </div>

      <h2>Proprietario</h2>
      <div className="scheda">
        {s.proprietarioNome || s.proprietarioTelefono || s.proprietarioEmail ? (
          <>
            <p>
              {s.proprietarioNome ?? "—"} · {s.proprietarioTelefono ?? "—"} · {s.proprietarioEmail ?? "—"}
            </p>
            <p className="aiuto">
              {s.proprietarioDatiScadenzaIl
                ? `I dati vengono cancellati automaticamente dopo il ${s.proprietarioDatiScadenzaIl.toLocaleDateString("it-IT")}.`
                : "Nessuna scadenza impostata."}{" "}
              Al primo contatto va inviata l&apos;informativa al proprietario.
            </p>
            <div className="azioni">
              {s.proprietarioDatiScadenzaIl && (
                <form action={rimuoviScadenza.bind(null, id)}>
                  <button type="submit" className="pulsante secondario">
                    La pratica prosegue: togli la scadenza
                  </button>
                </form>
              )}
              <form action={cancellaDatiProprietario.bind(null, id)}>
                <button type="submit" className="pulsante secondario">
                  Cancella ora i dati del proprietario
                </button>
              </form>
            </div>
          </>
        ) : (
          <p>Nessun dato del proprietario.</p>
        )}
      </div>

      <h2>Gestione</h2>
      <div className="scheda">
        <form action={assegnaAgenzia.bind(null, id)}>
          <div className="campo">
            <label htmlFor="agenzia">Agenzia</label>
            <select id="agenzia" name="agenzia" defaultValue={s.agenziaId ?? ""}>
              <option value="">Non assegnata</option>
              {agenzieAttive.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="pulsante secondario">
            Salva agenzia
          </button>
        </form>
      </div>

      <div className="scheda">
        <form action={impostaImporto.bind(null, id)}>
          <div className="campo">
            <label htmlFor="importo">Compenso (500 - 1.000 €)</label>
            <input id="importo" name="importo" type="text" inputMode="decimal" defaultValue={s.importo ?? ""} />
          </div>
          <div className="campo">
            <label htmlFor="motivazione">Motivazione</label>
            <input id="motivazione" name="motivazione" type="text" defaultValue={s.importoMotivazione ?? ""} />
            <span className="aiuto">
              Motiva in base ai dati utili forniti sull&apos;immobile, non alla trattativa con il proprietario.
            </span>
          </div>
          <button type="submit" className="pulsante secondario">
            Salva importo
          </button>
        </form>
      </div>

      {prossimiStati.length > 0 && (
        <div className="scheda">
          <form action={cambiaStato.bind(null, id)}>
            <div className="campo">
              <label htmlFor="stato">Avanza lo stato</label>
              <select id="stato" name="stato">
                {prossimiStati.map(([k, etichetta]) => (
                  <option key={k} value={k}>
                    {etichetta}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="nota">Nota (facoltativa)</label>
              <input id="nota" name="nota" type="text" maxLength={300} />
            </div>
            <button type="submit" className="pulsante">
              Cambia stato
            </button>
          </form>
        </div>
      )}

      {s.stato === "atto_firmato" && (
        <>
          <h2>Pagamento</h2>
          <div className="scheda">
            {pag?.ibanCifrato ? (
              <>
                <p>
                  <strong>Intestatario:</strong> {pag.intestatario}
                  {segnalatore.nome && (
                    <>
                      {" "}
                      (segnalatore: {segnalatore.nome})
                    </>
                  )}
                  <br />
                  <strong>{pag.metodo === "paypal" ? "PayPal" : "IBAN"}:</strong> {datoPagamento(pag.ibanCifrato)}
                  <br />
                  <strong>Importo:</strong> {pag.importo ? `${Number(pag.importo).toLocaleString("it-IT")} €` : "—"}
                </p>
                <p className="aiuto">
                  Controlla che l&apos;intestatario sia la persona che ha fatto la segnalazione, poi paga fuori dal
                  sito.
                </p>
                <form action={segnaPagato.bind(null, id)}>
                  <button type="submit" className="pulsante">
                    Segna come pagato
                  </button>
                </form>
              </>
            ) : (
              <>
                <p>
                  {pag?.richiestoIl
                    ? `Dati richiesti il ${dataOra(pag.richiestoIl)}: in attesa del segnalatore.`
                    : "Dati di pagamento non ancora richiesti."}
                </p>
                <p className="aiuto">
                  La richiesta invia un nuovo link personale al segnalatore: il link precedente smette di
                  funzionare.
                </p>
                <form action={richiediPagamento.bind(null, id)}>
                  <button type="submit" className="pulsante">
                    {pag?.richiestoIl ? "Rimanda la richiesta" : "Richiedi i dati di pagamento"}
                  </button>
                </form>
              </>
            )}
          </div>
        </>
      )}

      {s.stato === "pagato" && pag?.pagatoIl && (
        <p>
          Pagato il {dataOra(pag.pagatoIl)} ({pag.metodo === "paypal" ? "PayPal" : "bonifico"}).
        </p>
      )}

      <h2>Cronologia</h2>
      <ul>
        {storico.map((c) => (
          <li key={c.id}>
            {dataOra(c.data)}: {etichettaStato(c.a)}
            {c.nota ? ` (${c.nota})` : ""}
          </li>
        ))}
      </ul>
    </>
  );
}
