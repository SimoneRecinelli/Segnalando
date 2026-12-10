import { NextResponse } from "next/server";
import { and, isNotNull, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { segnalazioni } from "@/lib/schema";

export const dynamic = "force-dynamic";

// Chiamata ogni giorno dal cron di Vercel (vedi vercel.json). Vercel invia l'intestazione
// "Authorization: Bearer <CRON_SECRET>" quando la variabile CRON_SECRET e' impostata.
// Azzera i dati del proprietario scaduti. Dal backoffice la scadenza si puo' togliere
// quando la segnalazione prosegue.
export async function GET(req: Request) {
  const atteso = process.env.CRON_SECRET;
  if (!atteso || req.headers.get("authorization") !== `Bearer ${atteso}`) {
    return new NextResponse("Non autorizzato", { status: 401 });
  }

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

  return NextResponse.json({ azzerate: azzerate.length });
}
