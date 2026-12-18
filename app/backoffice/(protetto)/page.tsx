import Link from "next/link";
import { and, desc, eq, ilike, inArray, isNull, or, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, segnalatori, segnalazioni } from "@/lib/schema";
import { ETICHETTE_TIPO, STATI, STATI_CHIAVI, UUID, etichettaStato } from "@/lib/stati";
import { FILTRI_RAPIDI, STATI_IN_CORSO } from "@/lib/analisi";

const LIMITE = 200;

// Il testo cercato entra in un LIKE: i caratteri speciali vanno neutralizzati.
const perLike = (testo: string) => `%${testo.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export default async function Elenco({
  searchParams,
}: {
  searchParams: Promise<{ stato?: string; agenzia?: string; q?: string; filtro?: string }>;
}) {
  const { stato, agenzia, q, filtro } = await searchParams;
  const db = getDb();
  const cerca = (q ?? "").trim().slice(0, 100);

  const filtri: SQL[] = [];
  const statoValido = STATI_CHIAVI.find((k) => k === stato);
  if (statoValido) filtri.push(eq(segnalazioni.stato, statoValido));
  if (agenzia === "nessuna") filtri.push(isNull(segnalazioni.agenziaId));
  else if (agenzia && UUID.test(agenzia)) filtri.push(eq(segnalazioni.agenziaId, agenzia));
  if (filtro === "da-lavorare") filtri.push(eq(segnalazioni.stato, "ricevuta"));
  else if (filtro === "in-corso") filtri.push(inArray(segnalazioni.stato, [...STATI_IN_CORSO]));
  else if (filtro === "atto_firmato" || filtro === "pagato") filtri.push(eq(segnalazioni.stato, filtro));
  if (cerca) {
    const condizione = or(ilike(segnalazioni.indirizzo, perLike(cerca)), ilike(segnalazioni.comune, perLike(cerca)));
    if (condizione) filtri.push(condizione);
  }
  const filtroAttivo = FILTRI_RAPIDI.find(([k]) => k === (filtro ?? ""))?.[0] ?? "";
  const altriFiltriAttivi = Boolean(statoValido || agenzia);

  const [righe, elencoAgenzie] = await Promise.all([
    db
      .select({
        id: segnalazioni.id,
        indirizzo: segnalazioni.indirizzo,
        comune: segnalazioni.comune,
        tipo: segnalazioni.tipo,
        stato: segnalazioni.stato,
        importo: segnalazioni.importo,
        creatoIl: segnalazioni.creatoIl,
        agenzia: agenzie.nome,
        segnalatore: segnalatori.nome,
      })
      .from(segnalazioni)
      .leftJoin(agenzie, eq(segnalazioni.agenziaId, agenzie.id))
      .leftJoin(segnalatori, eq(segnalazioni.segnalatoreId, segnalatori.id))
      .where(filtri.length ? and(...filtri) : undefined)
      .orderBy(desc(segnalazioni.creatoIl))
      .limit(LIMITE),
    db.select({ id: agenzie.id, nome: agenzie.nome }).from(agenzie),
  ]);

  // Link di un filtro rapido mantenendo la ricerca in corso.
  const linkFiltro = (k: string) => {
    const p = new URLSearchParams();
    if (k) p.set("filtro", k);
    if (cerca) p.set("q", cerca);
    const s = p.toString();
    return s ? `/backoffice?${s}` : "/backoffice";
  };

  return (
    <>
      <div className="intestazione-pagina">
        <h1>Segnalazioni</h1>
      </div>

      <form method="get" className="scheda barra-ricerca" role="search">
        {filtroAttivo && <input type="hidden" name="filtro" value={filtroAttivo} />}
        <div className="campo campo-ricerca">
          <label htmlFor="q" className="solo-lettori">
            Cerca per via o comune
          </label>
          <input id="q" name="q" type="search" placeholder="Cerca via o comune" defaultValue={cerca} maxLength={100} />
        </div>
        <button type="submit" className="pulsante secondario">
          Cerca
        </button>
        <details className="altri-filtri" open={altriFiltriAttivi}>
          <summary>Altri filtri</summary>
          <div className="filtri">
            <div className="campo">
              <label htmlFor="f-stato">Stato</label>
              <select id="f-stato" name="stato" defaultValue={statoValido ?? ""}>
                <option value="">Tutti</option>
                {STATI.map(([chiave, etichetta]) => (
                  <option key={chiave} value={chiave}>
                    {etichetta}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-agenzia">Agenzia</label>
              <select id="f-agenzia" name="agenzia" defaultValue={agenzia ?? ""}>
                <option value="">Tutte</option>
                <option value="nessuna">Non assegnate</option>
                {elencoAgenzie.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </details>
      </form>

      <nav className="chips filtri-rapidi" aria-label="Filtri rapidi">
        {FILTRI_RAPIDI.map(([k, etichetta]) => (
          <Link key={k} href={linkFiltro(k)} className={k === filtroAttivo ? "chip-link attivo" : "chip-link"}
            aria-current={k === filtroAttivo ? "page" : undefined}>
            {etichetta}
          </Link>
        ))}
      </nav>

      <p className="aiuto">
        {righe.length === LIMITE ? `Primi ${LIMITE} risultati: restringi la ricerca.` : `${righe.length} risultati.`}
      </p>

      {righe.length === 0 ? (
        <div className="scheda vuoto">Nessuna segnalazione con questi filtri.</div>
      ) : (
        <ul className="lista-segnalazioni">
          {righe.map((r) => (
            <li key={r.id}>
              <Link href={`/backoffice/${r.id}`} className="riga-segnalazione">
                <span className="riga-testo">
                  <strong>
                    {r.indirizzo}, {r.comune}
                  </strong>
                  <span className="aiuto">
                    {ETICHETTE_TIPO[r.tipo] ?? r.tipo}
                    {r.segnalatore ? ` · ${r.segnalatore}` : ""} · {r.agenzia ?? "non assegnata"}
                    {r.importo ? ` · ${Number(r.importo).toLocaleString("it-IT")} €` : ""} ·{" "}
                    {r.creatoIl.toLocaleDateString("it-IT")}
                  </span>
                </span>
                <span className={`badge-stato stato-${r.stato}`}>{etichettaStato(r.stato)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
