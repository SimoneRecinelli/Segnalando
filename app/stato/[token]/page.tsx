import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";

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

export default async function PaginaStato({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // Il token e' di 32 byte in base64url: 43 caratteri.
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();

  const db = getDb();
  const [s] = await db
    .select()
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) notFound();

  const storico = await db
    .select()
    .from(cambiStato)
    .where(eq(cambiStato.segnalazioneId, s.id))
    .orderBy(asc(cambiStato.data));

  const indiceCorrente = STATI.findIndex(([chiave]) => chiave === s.stato);
  const data = (d: Date) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <h1>Stato della segnalazione</h1>
      <div className="scheda">
        <strong>
          {s.indirizzo}, {s.comune}
        </strong>
        <br />
        Ricevuta il {data(s.creatoIl)}
      </div>

      <ul className="cronologia">
        {STATI.map(([chiave, etichetta], i) => (
          <li key={chiave} className={i < indiceCorrente ? "fatto" : i === indiceCorrente ? "corrente" : ""}>
            {etichetta}
          </li>
        ))}
      </ul>

      {s.importo && (
        <p>
          Compenso previsto:{" "}
          <span className="compenso">
            {Number(s.importo).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}
          </span>
          <br />
          <small>Il compenso è pagato solo ad atto concluso.</small>
        </p>
      )}

      {storico.length > 0 && (
        <>
          <h2>Cronologia</h2>
          <ul>
            {storico.map((c) => (
              <li key={c.id}>
                {data(c.data)}: {STATI.find(([k]) => k === c.a)?.[1] ?? c.a}
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="aiuto">Questo link è personale: non condividerlo.</p>
    </>
  );
}
