import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

function segreto(): string {
  const s = process.env.SERVER_SECRET;
  if (!s || s.length < 16) throw new Error("SERVER_SECRET mancante o troppo corto");
  return s;
}

export const sha256 = (valore: string) => createHash("sha256").update(valore).digest("hex");

// Token del link privato: 32 byte casuali (43 caratteri). Nel database finisce solo il suo hash.
export const nuovoToken = () => randomBytes(32).toString("base64url");

// Codice di verifica a 6 cifre.
export const nuovoCodice = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

// Il codice si salva con HMAC legato alla mail: senza SERVER_SECRET non si ricostruisce dal database.
export const hashCodice = (email: string, codice: string) =>
  createHmac("sha256", segreto()).update(`${email}:${codice}`).digest("hex");

export const hashIp = (ip: string) => createHmac("sha256", segreto()).update(`ip:${ip}`).digest("hex");

export function uguali(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
