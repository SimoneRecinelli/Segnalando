import Link from "next/link";

// Pagina "non trovata" del sito pubblico. Non riceve la lingua, quindi il messaggio e' breve e in tutte le lingue.
export default function NonTrovata() {
  return (
    <div className="scheda vuoto">
      <h1>Pagina non trovata</h1>
      <p lang="en">Page not found · Page introuvable · Seite nicht gefunden · Página no encontrada</p>
      <p>
        <Link href="/" className="pulsante">
          Segnalando.it
        </Link>
      </p>
    </div>
  );
}
