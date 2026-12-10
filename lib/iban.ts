export const normalizzaIban = (valore: string) => valore.replace(/\s+/g, "").toUpperCase();

// Controllo formale (lunghezza e cifre di controllo mod 97). Non verifica che il conto esista.
export function ibanValido(iban: string): boolean {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith("IT") && iban.length !== 27) return false;

  const spostato = iban.slice(4) + iban.slice(0, 4);
  let resto = 0;
  for (const carattere of spostato) {
    // Le lettere diventano numeri: A=10, B=11, ... Z=35.
    const cifre = /\d/.test(carattere) ? carattere : String(carattere.charCodeAt(0) - 55);
    for (const cifra of cifre) resto = (resto * 10 + Number(cifra)) % 97;
  }
  return resto === 1;
}
