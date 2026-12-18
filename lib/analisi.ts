import { and, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie, cambiStato, pagamenti, segnalazioni } from "@/lib/schema";
import { STATI } from "@/lib/stati";

// Numeri del cruscotto. Tutti i calcoli sono aggregazioni fatte dal database (count, sum, avg,
// group by): al server arrivano poche righe di totali, mai l'elenco completo delle segnalazioni.

export const PERIODI = [
  ["30", "Ultimi 30 giorni", 30],
  ["90", "Ultimi 90 giorni", 90],
  ["365", "Ultimo anno", 365],
  ["tutto", "Da sempre", null],
] as const;

export type ChiavePeriodo = (typeof PERIODI)[number][0];

const GIORNO = 24 * 60 * 60 * 1000;
const SETTIMANE = 12;

const n = (v: unknown) => Number(v ?? 0);

export async function calcolaAnalisi(chiave: ChiavePeriodo) {
  const db = getDb();
  const ora = new Date();
  const giorni = PERIODI.find(([k]) => k === chiave)?.[2] ?? null;
  const inizio = giorni ? new Date(ora.getTime() - giorni * GIORNO) : null;
  const inizioPrecedente = giorni && inizio ? new Date(inizio.getTime() - giorni * GIORNO) : null;
  const nelPeriodo = inizio ? gte(segnalazioni.creatoIl, inizio) : undefined;
  const setteGiorniFa = new Date(ora.getTime() - 7 * GIORNO);
  // Lunedi' della settimana di 11 settimane fa: le 12 barre partono da li'.
  const inizioSettimane = sql`date_trunc('week', now()) - interval '${sql.raw(String(SETTIMANE - 1))} weeks'`;

  const [
    [totale],
    precedente,
    perStato,
    [daLavorare],
    [compensi],
    [tempoAtto],
    perSettimana,
    perAgenzia,
    perComune,
  ] = await Promise.all([
    // Segnalazioni nel periodo.
    db.select({ n: count() }).from(segnalazioni).where(nelPeriodo),

    // Stesso numero di giorni subito prima, per il confronto.
    inizio && inizioPrecedente
      ? db
          .select({ n: count() })
          .from(segnalazioni)
          .where(and(gte(segnalazioni.creatoIl, inizioPrecedente), lt(segnalazioni.creatoIl, inizio)))
      : Promise.resolve(null),

    // Quante segnalazioni del periodo sono ferme in ciascuno stato.
    db
      .select({ stato: segnalazioni.stato, n: count() })
      .from(segnalazioni)
      .where(nelPeriodo)
      .groupBy(segnalazioni.stato),

    // Lavoro aperto adesso (indipendente dal periodo): ricevute non ancora contattate.
    db
      .select({
        n: count(),
        vecchie: sql<number>`count(*) filter (where ${segnalazioni.creatoIl} < ${setteGiorniFa})`,
        nonAssegnate: sql<number>`count(*) filter (where ${segnalazioni.agenziaId} is null)`,
      })
      .from(segnalazioni)
      .where(eq(segnalazioni.stato, "ricevuta")),

    // Compensi: pagati nel periodo (per data di pagamento) e da pagare adesso (atti firmati).
    db
      .select({
        pagati: sql<string>`coalesce(sum(coalesce(${pagamenti.importo}, ${segnalazioni.importo}))
          filter (where ${pagamenti.pagatoIl} is not null ${inizio ? sql`and ${pagamenti.pagatoIl} >= ${inizio}` : sql``}), 0)`,
        daPagare: sql<string>`coalesce(sum(${segnalazioni.importo}) filter (where ${segnalazioni.stato} = 'atto_firmato'), 0)`,
      })
      .from(segnalazioni)
      .leftJoin(pagamenti, eq(pagamenti.segnalazioneId, segnalazioni.id)),

    // Giorni medi tra la ricezione e l'atto firmato, per le segnalazioni del periodo.
    db
      .select({
        giorni: sql<string | null>`avg(extract(epoch from (${cambiStato.data} - ${segnalazioni.creatoIl})) / 86400)`,
      })
      .from(cambiStato)
      .innerJoin(segnalazioni, eq(cambiStato.segnalazioneId, segnalazioni.id))
      .where(and(eq(cambiStato.a, "atto_firmato"), nelPeriodo)),

    // Andamento: segnalazioni per settimana (lunedi'-domenica) nelle ultime 12 settimane.
    db
      .select({
        settimana: sql<string>`to_char(date_trunc('week', ${segnalazioni.creatoIl}), 'YYYY-MM-DD')`,
        n: count(),
      })
      .from(segnalazioni)
      .where(sql`${segnalazioni.creatoIl} >= ${inizioSettimane}`)
      .groupBy(sql`1`)
      .orderBy(sql`1`),

    // Per agenzia (le non assegnate hanno nome null).
    db
      .select({ agenzia: agenzie.nome, n: count() })
      .from(segnalazioni)
      .leftJoin(agenzie, eq(segnalazioni.agenziaId, agenzie.id))
      .where(nelPeriodo)
      .groupBy(agenzie.nome)
      .orderBy(desc(count())),

    // I 5 comuni con piu' segnalazioni (nome normalizzato per non separare "Roseto" e "roseto").
    db
      .select({ comune: sql<string>`initcap(lower(trim(${segnalazioni.comune})))`, n: count() })
      .from(segnalazioni)
      .where(nelPeriodo)
      .groupBy(sql`1`)
      .orderBy(desc(count()))
      .limit(5),
  ]);

  // Imbuto: quante segnalazioni sono arrivate ALMENO a ciascuno stato.
  const fermePerStato = new Map(perStato.map((r) => [r.stato, n(r.n)]));
  const imbuto = STATI.map(([chiave, etichetta], i) => ({
    chiave,
    etichetta,
    n: STATI.slice(i).reduce((somma, [k]) => somma + (fermePerStato.get(k) ?? 0), 0),
  }));

  // Le settimane senza segnalazioni non escono dalla query: le aggiungiamo a zero.
  const conteggiSettimana = new Map(perSettimana.map((r) => [r.settimana, n(r.n)]));
  const lunedi = lunediDi(ora);
  const settimane = Array.from({ length: SETTIMANE }, (_, i) => {
    const giorno = new Date(lunedi.getTime() - (SETTIMANE - 1 - i) * 7 * GIORNO);
    const chiaveSettimana = giorno.toISOString().slice(0, 10);
    return { inizio: giorno, n: conteggiSettimana.get(chiaveSettimana) ?? 0 };
  });

  const totaleNelPeriodo = n(totale?.n);
  const attiFirmati = imbuto.find((r) => r.chiave === "atto_firmato")?.n ?? 0;

  return {
    totale: totaleNelPeriodo,
    precedente: precedente ? n(precedente[0]?.n) : null,
    daLavorare: { n: n(daLavorare?.n), vecchie: n(daLavorare?.vecchie), nonAssegnate: n(daLavorare?.nonAssegnate) },
    attiFirmati,
    percentualeAtti: totaleNelPeriodo ? Math.round((attiFirmati / totaleNelPeriodo) * 100) : 0,
    compensi: { pagati: n(compensi?.pagati), daPagare: n(compensi?.daPagare) },
    giorniMediAtto: tempoAtto?.giorni == null ? null : Math.round(Number(tempoAtto.giorni)),
    imbuto,
    settimane,
    perAgenzia: perAgenzia.map((r) => ({ agenzia: r.agenzia, n: n(r.n) })),
    perComune: perComune.map((r) => ({ comune: r.comune, n: n(r.n) })),
  };
}

// Lunedi' della settimana corrente a mezzanotte UTC, come date_trunc('week') di Postgres.
function lunediDi(d: Date) {
  const giorno = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - giorno));
}

export type Analisi = Awaited<ReturnType<typeof calcolaAnalisi>>;

// Usate dall'elenco per i filtri rapidi.
export const FILTRI_RAPIDI = [
  ["", "Tutte"],
  ["da-lavorare", "Da lavorare"],
  ["in-corso", "In corso"],
  ["atto_firmato", "Atto firmato"],
  ["pagato", "Pagate"],
] as const;

export const STATI_IN_CORSO = ["contattato", "incarico"] as const;
