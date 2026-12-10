import type { Metadata } from "next";

export const metadata: Metadata = { title: "Informativa privacy" };

// BOZZA: testo segnaposto. Va completato e fatto verificare da un professionista prima del lancio.
export default function Privacy() {
  return (
    <>
      <h1>Informativa privacy</h1>
      <p className="avviso">
        <strong>Bozza (versione bozza-0.1).</strong> Questo testo è provvisorio e non può essere pubblicato
        prima di una verifica professionale.
      </p>

      <h2>Titolare del trattamento</h2>
      <p>[DA COMPLETARE: ragione sociale o nominativi, indirizzo, contatto privacy]</p>

      <h2>Dati che raccogliamo</h2>
      <ul>
        <li>Dati di chi segnala: mail e cellulare (la mail è verificata con un codice).</li>
        <li>Dati dell&apos;immobile: indirizzo, tipo, pertinenze, eventuali note.</li>
        <li>
          Facoltativi, se li fornisci: nome, telefono e mail del proprietario. Chi segnala dichiara di poterli
          fornire.
        </li>
        <li>Indirizzo IP, conservato solo in forma non leggibile (hash) come prova dell&apos;accettazione.</li>
      </ul>

      <h2>Finalità e base giuridica</h2>
      <p>[DA COMPLETARE con un professionista: finalità, base giuridica per ciascun trattamento]</p>

      <h2>Conservazione</h2>
      <p>
        I dati del proprietario vengono cancellati automaticamente dopo un periodo di [DA DEFINIRE] mesi se la
        segnalazione non prosegue. [DA COMPLETARE: tempi per gli altri dati]
      </p>

      <h2>Destinatari</h2>
      <p>
        Le segnalazioni sono girate ad agenzie partner. [DA COMPLETARE: elenco o categorie e fornitori tecnici]
      </p>

      <h2>I tuoi diritti</h2>
      <p>
        Puoi chiedere accesso, rettifica e cancellazione dei dati scrivendo a [DA COMPLETARE: contatto privacy].
      </p>
    </>
  );
}
