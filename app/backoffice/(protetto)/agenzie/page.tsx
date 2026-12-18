import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, utentiPortale } from "@/lib/schema";
import { attivaDisattiva, attivaDisattivaReferente, creaAgenzia, invitaReferente, rimandaInvito } from "./actions";

export default async function Agenzie({ searchParams }: { searchParams: Promise<{ errore?: string; ok?: string }> }) {
  const { errore, ok } = await searchParams;
  const db = getDb();
  const [elenco, referenti] = await Promise.all([
    db.select().from(agenzie).orderBy(asc(agenzie.nome)),
    db
      .select({
        id: utentiPortale.id,
        email: utentiPortale.email,
        agenziaId: utentiPortale.agenziaId,
        attivo: utentiPortale.attivo,
        haPassword: utentiPortale.passwordHash,
        ultimoAccessoIl: utentiPortale.ultimoAccessoIl,
      })
      .from(utentiPortale)
      .where(eq(utentiPortale.ruolo, "agenzia"))
      .orderBy(asc(utentiPortale.email)),
  ]);

  return (
    <>
      <div className="intestazione-pagina">
        <h1>Agenzie partner</h1>
      </div>
      {errore && (
        <p className="errore" role="alert">
          {errore}
        </p>
      )}
      {ok && <p className="avviso">{ok}</p>}

      {elenco.map((a) => {
        const suoi = referenti.filter((r) => r.agenziaId === a.id);
        return (
          <div key={a.id} className="scheda">
            <div className="riga-segnalazione senza-spazio">
              <span className="riga-testo">
                <strong className="titolo-scheda">{a.nome}</strong>
                <span className="aiuto">
                  {a.referente ?? "—"} · {a.email ?? "—"}
                </span>
              </span>
              <span className={a.attiva ? "badge-stato stato-incarico" : "badge-stato stato-pagato"}>
                {a.attiva ? "Attiva" : "Non attiva"}
              </span>
            </div>

            <h3 className="sottotitolo">Accesso al portale</h3>
            {suoi.length === 0 ? (
              <p className="aiuto">Nessun referente ha ancora accesso.</p>
            ) : (
              <ul className="elenco-valori">
                {suoi.map((r) => (
                  <li key={r.id}>
                    <span>
                      {r.email}
                      <br />
                      <span className="aiuto">
                        {!r.attivo
                          ? "Accesso disattivato"
                          : !r.haPassword
                            ? "Invito inviato, password non ancora scelta"
                            : r.ultimoAccessoIl
                              ? `Ultimo accesso ${r.ultimoAccessoIl.toLocaleDateString("it-IT")}`
                              : "Attivo"}
                      </span>
                    </span>
                    <span className="azioni-riga">
                      {r.attivo && !r.haPassword && (
                        <form action={rimandaInvito.bind(null, r.id)}>
                          <button type="submit" className="link-pulsante">
                            Rimanda invito
                          </button>
                        </form>
                      )}
                      <form action={attivaDisattivaReferente.bind(null, r.id)}>
                        <button type="submit" className="link-pulsante">
                          {r.attivo ? "Disattiva" : "Riattiva"}
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {a.attiva && (
              <form action={invitaReferente.bind(null, a.id)} className="invito-referente">
                <div className="campo">
                  <label htmlFor={`invito-${a.id}`}>Invita un referente (mail)</label>
                  <input id={`invito-${a.id}`} name="email" type="email" required maxLength={200} />
                </div>
                <button type="submit" className="pulsante secondario">
                  Invita
                </button>
              </form>
            )}

            <form action={attivaDisattiva.bind(null, a.id)}>
              <button type="submit" className="link-pulsante">
                {a.attiva ? "Disattiva agenzia" : "Riattiva agenzia"}
              </button>
            </form>
          </div>
        );
      })}

      <h2>Nuova agenzia</h2>
      <form action={creaAgenzia} className="scheda">
        <div className="campo">
          <label htmlFor="nome">Nome</label>
          <input id="nome" name="nome" type="text" required maxLength={120} />
        </div>
        <div className="campo">
          <label htmlFor="referente">Referente (facoltativo)</label>
          <input id="referente" name="referente" type="text" maxLength={120} />
        </div>
        <div className="campo">
          <label htmlFor="email">Mail (facoltativa)</label>
          <input id="email" name="email" type="email" maxLength={200} />
        </div>
        <button type="submit" className="pulsante">
          Aggiungi
        </button>
      </form>
    </>
  );
}
