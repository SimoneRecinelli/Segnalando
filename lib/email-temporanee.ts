// Elenco PARZIALE di servizi di mail usa e getta. Non copre tutti i domini esistenti:
// serve a fermare i casi piu' comuni, non a sostituire gli altri controlli anti-spam.
const DOMINI = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mohmal.com",
  "emailondeck.com",
]);

export function emailTemporanea(email: string): boolean {
  const dominio = email.split("@")[1]?.toLowerCase();
  return !!dominio && DOMINI.has(dominio);
}
