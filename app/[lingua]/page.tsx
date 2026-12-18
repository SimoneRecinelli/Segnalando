import type { Metadata } from "next";
import Link from "next/link";
import { Icona, type NomeIcona } from "../icone";
import { IllustrazioneCasa } from "../illustrazione-casa";
import { alternati, dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";

const ICONE_PASSI: NomeIcona[] = ["mappa", "agenzia", "occhio", "euro"];

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { alternates: alternati(isLingua(lingua) ? lingua : "it", "/") };
}

export default async function Home({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const tutto = dizionario(lingua);
  const t = tutto.home;

  return (
    <>
      <section className="hero">
        <IllustrazioneCasa />
        <span className="badge">
          <Icona nome="spunta" /> {t.badge}
        </span>
        <h1>{t.titolo}</h1>
        <p>
          {t.testo} <span className="compenso">{t.compenso}</span>.
        </p>
        <Link href={percorso(lingua, "/segnala")} className="pulsante pieno">
          {t.cta} <Icona nome="freccia" />
        </Link>
      </section>

      <h2>{t.comeFunziona}</h2>
      <ol className="lista-icone">
        {t.passi.map((passo, i) => (
          <li key={passo.titolo}>
            <span className="bollino">
              <Icona nome={ICONE_PASSI[i] ?? "spunta"} />
            </span>
            <div>
              <strong>{passo.titolo}</strong>
              <span>{passo.testo}</span>
            </div>
          </li>
        ))}
      </ol>

      <h2>{t.cosaSapere}</h2>
      <div className="scheda">
        <ul className="lista-spunte">
          {t.punti.map((punto) => (
            <li key={punto}>
              <Icona nome="spunta" />
              <span>{punto}</span>
            </li>
          ))}
        </ul>
      </div>

      <section className="scheda invito-account">
        <h2>{tutto.account.invitoTitolo}</h2>
        <p>{tutto.account.invitoTesto}</p>
        <Link href={percorso(lingua, "/accedi")} className="pulsante secondario">
          {tutto.account.invitoCta}
        </Link>
      </section>
    </>
  );
}
