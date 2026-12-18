import type { Metadata } from "next";
import { TornaHome } from "@/app/torna-home";
import { alternati, dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";
import Link from "next/link";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  const l = isLingua(lingua) ? lingua : "it";
  return { title: dizionario(l).privacy.titolo, alternates: alternati(l, "/privacy") };
}

// BOZZA: testo segnaposto. Va completato e fatto verificare da un professionista prima del lancio,
// in tutte le lingue. Fa fede la versione italiana.
export default async function Privacy({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const t = dizionario(lingua).privacy;

  return (
    <>
      <TornaHome lingua={lingua} />
      <h1>{t.titolo}</h1>
      {t.avvisoTraduzione && (
        <p className="avviso">
          {t.avvisoTraduzione} <Link href={percorso("it", "/privacy")} hrefLang="it">Italiano</Link>
        </p>
      )}
      <p className="avviso">
        <strong>{t.bozza}</strong> {t.bozzaTesto}
      </p>

      <h2>{t.titolare}</h2>
      <p>{t.titolareTesto}</p>

      <h2>{t.dati}</h2>
      <ul>
        {t.datiPunti.map((punto) => (
          <li key={punto}>{punto}</li>
        ))}
      </ul>

      <h2>{t.finalita}</h2>
      <p>{t.finalitaTesto}</p>

      <h2>{t.conservazione}</h2>
      <p>{t.conservazioneTesto}</p>

      <h2>{t.destinatari}</h2>
      <p>{t.destinatariTesto}</p>

      <h2>{t.cookie}</h2>
      <p>{t.cookieTesto}</p>

      <h2>{t.diritti}</h2>
      <p>{t.dirittiTesto}</p>
    </>
  );
}
