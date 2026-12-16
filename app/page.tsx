import Link from "next/link";
import { Icona } from "./icone";
import { IllustrazioneCasa } from "./illustrazione-casa";

export default function Home() {
  return (
    <>
      <section className="hero">
        <IllustrazioneCasa />
        <span className="badge">
          <Icona nome="spunta" /> Non serve un account
        </span>
        <h1>Conosci un immobile in vendita? Segnalacelo.</h1>
        <p>
          Ci metti pochi minuti. Se la vendita si conclude, ricevi un compenso da{" "}
          <span className="compenso">500 a 1.000 €</span>.
        </p>
        <Link href="/segnala" className="pulsante pieno">
          Segnala un immobile <Icona nome="freccia" />
        </Link>
      </section>

      <h2>Come funziona</h2>
      <ol className="lista-icone">
        <li>
          <span className="bollino">
            <Icona nome="mappa" />
          </span>
          <div>
            <strong>Compili il modulo</strong>
            <span>Indirizzo, tipo di immobile e i tuoi contatti. Non serve un account.</span>
          </div>
        </li>
        <li>
          <span className="bollino">
            <Icona nome="agenzia" />
          </span>
          <div>
            <strong>Ci pensiamo noi</strong>
            <span>Giriamo la segnalazione a un&apos;agenzia partner e la seguiamo noi.</span>
          </div>
        </li>
        <li>
          <span className="bollino">
            <Icona nome="occhio" />
          </span>
          <div>
            <strong>Segui lo stato</strong>
            <span>Con un link privato che ricevi per mail.</span>
          </div>
        </li>
        <li>
          <span className="bollino">
            <Icona nome="euro" />
          </span>
          <div>
            <strong>Ricevi il compenso</strong>
            <span>Se la vendita si conclude con l&apos;atto, con bonifico o PayPal.</span>
          </div>
        </li>
      </ol>

      <h2>Cosa devi sapere</h2>
      <div className="scheda">
        <ul className="lista-spunte">
          <li>
            <Icona nome="spunta" />
            <span>Il compenso è pagato solo ad atto concluso.</span>
          </li>
          <li>
            <Icona nome="spunta" />
            <span>
              L&apos;importo dipende da quanti dati utili ci fornisci sull&apos;immobile, non dal fatto che tu
              parli con il proprietario.
            </span>
          </li>
          <li>
            <Icona nome="spunta" />
            <span>Non devi contattare il proprietario né trattare per nostro conto: ci pensiamo noi.</span>
          </li>
        </ul>
      </div>
    </>
  );
}
