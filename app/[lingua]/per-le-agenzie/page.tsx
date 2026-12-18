import { dizionario } from "@/lib/i18n";
import { MAIL_CONTATTI } from "@/lib/config";
import { Icona, type NomeIcona } from "@/app/icone";
import { linguaDa, metadatiPagina } from "../pagina-utils";

type P = { params: Promise<{ lingua: string }> };
const ICONE: NomeIcona[] = ["spunta", "agenzia", "occhio", "lucchetto"];

export const generateMetadata = ({ params }: P) => metadatiPagina(params, "/per-le-agenzie", (t) => t.nav.perAgenzie);

export default async function PerLeAgenzie({ params }: P) {
  const lingua = await linguaDa(params);
  const t = dizionario(lingua).agenzie;

  return (
    <>
      <section className="hero hero-testo">
        <h1>{t.titolo}</h1>
        <p>{t.intro}</p>
      </section>

      <h2>{t.vantaggiTitolo}</h2>
      <div className="griglia-schede">
        {t.vantaggi.map((v, i) => (
          <div key={v.titolo} className="scheda scheda-vantaggio">
            <span className="bollino">
              <Icona nome={ICONE[i] ?? "spunta"} />
            </span>
            <strong>{v.titolo}</strong>
            <p className="aiuto">{v.testo}</p>
          </div>
        ))}
      </div>

      <h2>{t.comeTitolo}</h2>
      <ol className="passi-numerati">
        {t.come.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>

      <div className="scheda invito-account">
        <p>{t.ctaTesto}</p>
        <a href={`mailto:${MAIL_CONTATTI}`} className="pulsante secondario">
          <Icona nome="mail" /> {MAIL_CONTATTI}
        </a>
      </div>
    </>
  );
}
