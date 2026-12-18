import { dizionario } from "@/lib/i18n";
import { MAIL_CONTATTI } from "@/lib/config";
import { Icona } from "@/app/icone";
import { linguaDa, metadatiPagina } from "../pagina-utils";

type P = { params: Promise<{ lingua: string }> };

export const generateMetadata = ({ params }: P) => metadatiPagina(params, "/contatti", (t) => t.contatti.titolo);

export default async function Contatti({ params }: P) {
  const lingua = await linguaDa(params);
  const t = dizionario(lingua).contatti;

  return (
    <>
      <h1>{t.titolo}</h1>
      <div className="scheda contatto">
        <p>{t.intro}</p>
        <a href={`mailto:${MAIL_CONTATTI}`} className="contatto-mail">
          <span className="bollino">
            <Icona nome="mail" />
          </span>
          {MAIL_CONTATTI}
        </a>
      </div>
      <p>{t.agenzie}</p>
      <p className="avviso">{t.avviso}</p>
    </>
  );
}
