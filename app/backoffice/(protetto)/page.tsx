import Link from "next/link";
import { and, desc, eq, isNull, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, segnalazioni } from "@/lib/schema";
import { ETICHETTE_TIPO, STATI, STATI_CHIAVI, UUID, etichettaStato } from "@/lib/stati";

export default async function Elenco({
  searchParams,
}: {
  searchParams: Promise<{ stato?: string; agenzia?: string }>;
}) {
  const { stato, agenzia } = await searchParams;
  const db = getDb();

  const filtri: SQL[] = [];
  const statoValido = STATI_CHIAVI.find((k) => k === stato);
  if (statoValido) filtri.push(eq(segnalazioni.stato, statoValido));
  if (agenzia === "nessuna") filtri.push(isNull(segnalazioni.agenziaId));
  else if (agenzia && UUID.test(agenzia)) filtri.push(eq(segnalazioni.agenziaId, agenzia));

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
      })
      .from(segnalazioni)
      .leftJoin(agenzie, eq(segnalazioni.agenziaId, agenzie.id))
      .where(filtri.length ? and(...filtri) : undefined)
      .orderBy(desc(segnalazioni.creatoIl))
      .limit(200),
    db.select({ id: agenzie.id, nome: agenzie.nome }).from(agenzie),
  ]);

  return (
    <>
      <h1>Segnalazioni</h1>

      <form method="get" className="filtri">
        <label>
          Stato{" "}
          <select name="stato" defaultValue={statoValido ?? ""}>
            <option value="">Tutti</option>
            {STATI.map(([chiave, etichetta]) => (
              <option key={chiave} value={chiave}>
                {etichetta}
              </option>
            ))}
          </select>
        </label>
        <label>
          Agenzia{" "}
          <select name="agenzia" defaultValue={agenzia ?? ""}>
            <option value="">Tutte</option>
            <option value="nessuna">Non assegnate</option>
            {elencoAgenzie.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="pulsante secondario">
          Filtra
        </button>
      </form>

      <p className="aiuto">{righe.length} risultati (massimo 200).</p>

      {righe.map((r) => (
        <Link key={r.id} href={`/backoffice/${r.id}`} className="scheda riga-lista">
          <strong>
            {r.indirizzo}, {r.comune}
          </strong>
          <span>
            {ETICHETTE_TIPO[r.tipo] ?? r.tipo} · {etichettaStato(r.stato)} ·{" "}
            {r.agenzia ?? "non assegnata"}
            {r.importo ? ` · ${Number(r.importo).toLocaleString("it-IT")} €` : ""}
          </span>
          <small>{r.creatoIl.toLocaleDateString("it-IT")}</small>
        </Link>
      ))}
    </>
  );
}
