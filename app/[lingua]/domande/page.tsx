import { dizionario, fmt } from "@/lib/i18n";
import { MAIL_CONTATTI } from "@/lib/config";
import { linguaDa, metadatiPagina } from "../pagina-utils";

type P = { params: Promise<{ lingua: string }> };

export const generateMetadata = ({ params }: P) => metadatiPagina(params, "/domande", (t) => t.faq.titolo);

// Domande frequenti: ogni risposta si apre toccando la domanda (<details>, senza JavaScript).
export default async function Domande({ params }: P) {
  const lingua = await linguaDa(params);
  const t = dizionario(lingua).faq;

  return (
    <>
      <h1>{t.titolo}</h1>
      <div className="faq">
        {t.voci.map((v) => (
          <details key={v.d} className="faq-voce">
            <summary>{v.d}</summary>
            <p>{fmt(v.r, { mail: MAIL_CONTATTI })}</p>
          </details>
        ))}
      </div>
    </>
  );
}
