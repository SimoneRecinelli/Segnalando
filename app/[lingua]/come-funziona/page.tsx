import Link from "next/link";
import { dizionario, percorso } from "@/lib/i18n";
import { Icona, type NomeIcona } from "@/app/icone";
import { linguaDa, metadatiPagina } from "../pagina-utils";

type P = { params: Promise<{ lingua: string }> };
const ICONE_PASSI: NomeIcona[] = ["mappa", "agenzia", "occhio", "euro"];

export const generateMetadata = ({ params }: P) => metadatiPagina(params, "/come-funziona", (t) => t.nav.comeFunziona);

// Il metodo, spiegato: passi (gli stessi della home), compenso, pagamento, cosa non fare, dati, stati.
export default async function ComeFunziona({ params }: P) {
  const lingua = await linguaDa(params);
  const tutto = dizionario(lingua);
  const t = tutto.metodo;

  return (
    <>
      <section className="hero hero-testo">
        <h1>{t.titolo}</h1>
        <p>{t.intro}</p>
      </section>

      <h2>{t.passiTitolo}</h2>
      <ol className="lista-icone">
        {tutto.home.passi.map((passo, i) => (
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

      <h2>{t.compensoTitolo}</h2>
      <div className="scheda">
        <p>{t.compensoTesto}</p>
        <ul className="lista-spunte">
          {t.criteri.map((c) => (
            <li key={c}>
              <Icona nome="spunta" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
        <p className="avviso">{t.compensoNota}</p>
      </div>

      <h2>{t.pagamentoTitolo}</h2>
      <div className="scheda">
        <ul className="lista-spunte">
          {t.pagamentoPunti.map((c) => (
            <li key={c}>
              <Icona nome="euro" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      <h2>{t.nonFareTitolo}</h2>
      <div className="scheda">
        <ul className="lista-spunte lista-croci">
          {t.nonFare.map((c) => (
            <li key={c}>
              <Icona nome="croce" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
        <p className="aiuto">{t.nonFareNota}</p>
      </div>

      <h2>{t.datiTitolo}</h2>
      <div className="scheda">
        <ul className="lista-spunte">
          {t.dati.map((c) => (
            <li key={c}>
              <Icona nome="lucchetto" />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      <h2>{t.statiTitolo}</h2>
      <ol className="cronologia cronologia-spiegata">
        {t.stati.map((s) => (
          <li key={s.nome} className="fatto">
            <strong>{s.nome}</strong>
            <span>{s.testo}</span>
          </li>
        ))}
      </ol>

      <p>
        <Link href={percorso(lingua, "/segnala")} className="pulsante pieno">
          {t.cta} <Icona nome="freccia" />
        </Link>
      </p>
    </>
  );
}
