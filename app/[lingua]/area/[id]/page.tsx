import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, pagamenti, segnalatori, segnalazioni } from "@/lib/schema";
import { dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";
import { utenteCorrente } from "@/lib/portale";
import { UUID } from "@/lib/stati";
import { salvaDatiPagamentoArea } from "../../stato/[token]/azioni";
import { VistaStato } from "../../stato/vista-stato";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).stato.titolo, robots: { index: false, follow: false } };
}

export default async function DettaglioArea({
  params,
  searchParams,
}: {
  params: Promise<{ lingua: string; id: string }>;
  searchParams: Promise<{ errore?: string }>;
}) {
  const { lingua: l, id } = await params;
  const { errore } = await searchParams;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const utente = await utenteCorrente();
  if (!utente) redirect(percorso(lingua, "/accedi"));
  if (utente.ruolo === "agenzia") redirect("/agenzia");
  if (!UUID.test(id)) notFound();

  const db = getDb();
  // Solo segnalazioni fatte con la mail dell'account: un id di altri risulta "non trovato".
  const suoi = db.select({ id: segnalatori.id }).from(segnalatori).where(eq(segnalatori.email, utente.email));
  const [s] = await db
    .select()
    .from(segnalazioni)
    .where(and(eq(segnalazioni.id, id), inArray(segnalazioni.segnalatoreId, suoi)))
    .limit(1);
  if (!s) notFound();

  const [storico, righePagamento] = await Promise.all([
    db.select().from(cambiStato).where(eq(cambiStato.segnalazioneId, s.id)).orderBy(asc(cambiStato.data)),
    db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, s.id)).limit(1),
  ]);
  const t = dizionario(lingua);

  return (
    <>
      <p>
        <Link href={percorso(lingua, "/area")}>← {t.account.tornaElenco}</Link>
      </p>
      <h1>{t.stato.titolo}</h1>
      <VistaStato
        s={s}
        storico={storico}
        pag={righePagamento[0]}
        lingua={lingua}
        errore={errore}
        azionePagamento={salvaDatiPagamentoArea.bind(null, lingua, id)}
        linkPersonale={false}
      />
    </>
  );
}
