import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cambiStato, pagamenti, segnalazioni } from "@/lib/schema";
import { sha256 } from "@/lib/crypto";
import { dizionario, isLingua, type Lingua } from "@/lib/i18n";
import { salvaDatiPagamento } from "./azioni";
import { VistaStato } from "../vista-stato";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).stato.titolo, robots: { index: false, follow: false } };
}

export default async function PaginaStato({
  params,
  searchParams,
}: {
  params: Promise<{ lingua: string; token: string }>;
  searchParams: Promise<{ errore?: string }>;
}) {
  const { lingua: l, token } = await params;
  const { errore } = await searchParams;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  // Il token e' di 32 byte in base64url: 43 caratteri.
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();

  const db = getDb();
  const [s] = await db
    .select()
    .from(segnalazioni)
    .where(eq(segnalazioni.tokenHash, sha256(token)))
    .limit(1);
  if (!s) notFound();

  const [storico, righePagamento] = await Promise.all([
    db.select().from(cambiStato).where(eq(cambiStato.segnalazioneId, s.id)).orderBy(asc(cambiStato.data)),
    db.select().from(pagamenti).where(eq(pagamenti.segnalazioneId, s.id)).limit(1),
  ]);

  return (
    <>
      <h1>{dizionario(lingua).stato.titolo}</h1>
      <VistaStato
        s={s}
        storico={storico}
        pag={righePagamento[0]}
        lingua={lingua}
        errore={errore}
        azionePagamento={salvaDatiPagamento.bind(null, lingua, token)}
      />
    </>
  );
}
