// Invio mail tramite l'API HTTP di Resend, senza librerie aggiuntive.
export async function inviaMail(opzioni: { a: string; oggetto: string; testo: string }): Promise<void> {
  const chiave = process.env.RESEND_API_KEY;
  const mittente = process.env.MAIL_FROM;
  if (!chiave || !mittente) throw new Error("RESEND_API_KEY o MAIL_FROM mancanti");

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chiave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: mittente, to: [opzioni.a], subject: opzioni.oggetto, text: opzioni.testo }),
  });
  if (!r.ok) {
    // Riportiamo il motivo dato da Resend, togliendo eventuali indirizzi mail per non scrivere dati personali nei log.
    const dettaglio = await r.text().catch(() => "");
    const pulito = dettaglio.replace(/[^\s"'<>]+@[^\s"'<>]+/g, "[mail]").slice(0, 300);
    throw new Error(`Invio mail fallito (HTTP ${r.status}): ${pulito}`);
  }
}
