export const VERSIONE_INFORMATIVA = "bozza-0.1";

export const CODICE_VALIDO_MINUTI = 15;
export const TENTATIVI_MASSIMI_CODICE = 5;
export const LIMITE_CODICI_ORA = 5;
// Codici per ora dallo stesso IP. Largo apposta: dietro una rete mobile molti utenti condividono l'IP.
export const LIMITE_CODICI_ORA_IP = 10;

// Mesi di conservazione dei dati del proprietario se la segnalazione non va avanti.
// Nessun valore predefinito: va deciso (con un professionista) e impostato nell'ambiente.
export function mesiConservazioneProprietario(): number {
  const n = Number(process.env.MESI_CONSERVAZIONE_PROPRIETARIO);
  if (!Number.isInteger(n) || n < 1 || n > 60) {
    throw new Error("MESI_CONSERVAZIONE_PROPRIETARIO mancante o non valido");
  }
  return n;
}

export function aggiungiMesi(data: Date, mesi: number): Date {
  const d = new Date(data);
  d.setMonth(d.getMonth() + mesi);
  return d;
}

// Mail pubblicata nella pagina Contatti e nelle domande frequenti.
// PUNTO APERTO: indirizzo di prova, funzionera' solo dopo aver collegato segnalando.it e creato la casella.
export const MAIL_CONTATTI = "info@segnalando.it";
