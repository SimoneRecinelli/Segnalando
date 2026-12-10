import { and, isNotNull, lte } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { segnalazioni } from "../../lib/schema";

// Funzione pianificata (una volta al giorno): azzera i dati del proprietario scaduti.
// La scadenza si imposta alla creazione della segnalazione; chi gestisce il backoffice
// potra' prorogarla o toglierla quando la segnalazione prosegue.
export default async () => {
  const db = getDb();
  const azzerate = await db
    .update(segnalazioni)
    .set({
      proprietarioNome: null,
      proprietarioTelefono: null,
      proprietarioEmail: null,
      proprietarioDatiScadenzaIl: null,
    })
    .where(
      and(
        isNotNull(segnalazioni.proprietarioDatiScadenzaIl),
        lte(segnalazioni.proprietarioDatiScadenzaIl, new Date()),
      ),
    )
    .returning({ id: segnalazioni.id });

  console.log(`Pulizia dati proprietari: ${azzerate.length} segnalazioni`);
  return new Response(JSON.stringify({ azzerate: azzerate.length }), {
    headers: { "content-type": "application/json" },
  });
};

export const config = { schedule: "@daily" };
