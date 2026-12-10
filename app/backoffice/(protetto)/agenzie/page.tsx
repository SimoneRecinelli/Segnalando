import { asc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie } from "@/lib/schema";
import { attivaDisattiva, creaAgenzia } from "./actions";

export default async function Agenzie({ searchParams }: { searchParams: Promise<{ errore?: string }> }) {
  const { errore } = await searchParams;
  const elenco = await getDb().select().from(agenzie).orderBy(asc(agenzie.nome));

  return (
    <>
      <h1>Agenzie partner</h1>
      {errore && (
        <p className="errore" role="alert">
          {errore}
        </p>
      )}

      {elenco.map((a) => (
        <div key={a.id} className="scheda">
          <strong>{a.nome}</strong> {a.attiva ? "" : "(non attiva)"}
          <br />
          {a.referente ?? "—"} · {a.email ?? "—"}
          <form action={attivaDisattiva.bind(null, a.id)}>
            <button type="submit" className="pulsante secondario">
              {a.attiva ? "Disattiva" : "Riattiva"}
            </button>
          </form>
        </div>
      ))}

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
