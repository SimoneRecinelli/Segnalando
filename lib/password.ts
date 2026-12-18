import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { CodiceErrore } from "@/lib/i18n";

// Password salvate con scrypt (incluso in Node, nessuna libreria): lento apposta e con "sale" casuale,
// cosi' anche chi leggesse il database non potrebbe risalire alle password con tentativi a raffica.
// Formato salvato: scrypt$N$r$p$sale$hash (tutto cio' che serve per verificare, senza la password).
const N = 32768;
const R = 8;
const P = 1;
const LUNGHEZZA = 64;
const MAXMEM = 64 * 1024 * 1024;

function scrypt(password: string, sale: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  const opzioni: ScryptOptions = { N: n, r, p, maxmem: MAXMEM };
  return new Promise((ok, ko) =>
    scryptCb(password.normalize("NFKC"), sale, LUNGHEZZA, opzioni, (err, chiave) => (err ? ko(err) : ok(chiave))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const sale = randomBytes(16);
  const chiave = await scrypt(password, sale, N, R, P);
  return ["scrypt", N, R, P, sale.toString("base64"), chiave.toString("base64")].join("$");
}

export async function verificaPassword(password: string, salvato: string | null): Promise<boolean> {
  if (!salvato) {
    // Nessun account o password non ancora creata: facciamo comunque il calcolo, cosi' i tempi di
    // risposta non rivelano se la mail e' registrata.
    await scrypt(password, randomBytes(16), N, R, P);
    return false;
  }
  const [tipo, n, r, p, sale, hash] = salvato.split("$");
  if (tipo !== "scrypt" || !sale || !hash) return false;
  const atteso = Buffer.from(hash, "base64");
  const calcolato = await scrypt(password, Buffer.from(sale, "base64"), Number(n), Number(r), Number(p));
  return atteso.length === calcolato.length && timingSafeEqual(atteso, calcolato);
}

// Password piu' usate (e varianti banali): rifiutate anche se lunghe abbastanza.
const COMUNI = new Set([
  "123456789012",
  "1234567890123",
  "qwertyuiopas",
  "passwordpassword",
  "password1234",
  "password12345",
  "password123456",
  "ciaociaociao",
  "qwerty123456",
  "123456123456",
  "111111111111",
  "000000000000",
  "abcdefghijkl",
  "iloveyou1234",
  "segnalando.it",
  "segnalando123",
  "segnalando2026",
  "passwordsegnalando",
  "amoreamoreamore",
  "juventus1897",
  "forzanapoli1926",
  "forzainter1908",
  "forzamilan1899",
]);

// Regole di base: 12-128 caratteri, diversa dalla mail, non banale. Restituisce un codice di errore o null.
export function controllaPassword(password: string, email: string): CodiceErrore | null {
  if (password.length < 12) return "passwordCorta";
  if (password.length > 128) return "passwordLunga";
  const minuscola = password.toLowerCase();
  const nomeMail = email.toLowerCase().split("@")[0] ?? "";
  if (minuscola === email.toLowerCase() || (nomeMail.length >= 4 && minuscola.includes(nomeMail))) {
    return "passwordMail";
  }
  if (COMUNI.has(minuscola) || /^(.)\1+$/.test(password) || /^(.{1,3})\1+$/.test(password)) {
    return "passwordDebole";
  }
  return null;
}
