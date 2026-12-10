import Link from "next/link";

export default function Home() {
  return (
    <>
      <h1>Conosci un immobile in vendita? Segnalacelo.</h1>
      <p>
        Ci metti pochi minuti. Se la vendita si conclude, ricevi un compenso da{" "}
        <span className="compenso">500 a 1.000 €</span>.
      </p>
      <p>
        <Link href="/segnala" className="pulsante">
          Segnala un immobile
        </Link>
      </p>

      <h2>Come funziona</h2>
      <div className="scheda">
        <ol>
          <li>Compili il modulo: indirizzo, tipo di immobile e i tuoi contatti. Non serve un account.</li>
          <li>Noi giriamo la segnalazione a un&apos;agenzia partner e la seguiamo noi.</li>
          <li>Segui lo stato con un link privato che ricevi per mail.</li>
          <li>Se la vendita si conclude con l&apos;atto, ricevi il compenso con bonifico o PayPal.</li>
        </ol>
      </div>

      <h2>Cosa devi sapere</h2>
      <div className="scheda">
        <ul>
          <li>Il compenso è pagato solo ad atto concluso.</li>
          <li>
            L&apos;importo dipende da quanti dati utili ci fornisci sull&apos;immobile, non dal fatto che tu
            parli con il proprietario.
          </li>
          <li>Non devi contattare il proprietario né trattare per nostro conto: ci pensiamo noi.</li>
        </ul>
      </div>
    </>
  );
}
