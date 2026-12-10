import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Cifratura AES-256-GCM dei dati di pagamento. La chiave (32 byte in base64) sta solo
// nella variabile d'ambiente IBAN_KEY. Se si perde la chiave, i dati non sono recuperabili.
function chiave(): Buffer {
  const k = process.env.IBAN_KEY;
  if (!k) throw new Error("IBAN_KEY mancante");
  const buffer = Buffer.from(k, "base64");
  if (buffer.length !== 32) throw new Error("IBAN_KEY deve essere di 32 byte in base64");
  return buffer;
}

export function cifra(testo: string): string {
  const iv = randomBytes(12);
  const cifrario = createCipheriv("aes-256-gcm", chiave(), iv);
  const cifrato = Buffer.concat([cifrario.update(testo, "utf8"), cifrario.final()]);
  const tag = cifrario.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), cifrato.toString("base64")].join(":");
}

export function decifra(valore: string): string {
  const [versione, iv, tag, cifrato] = valore.split(":");
  if (versione !== "v1" || !iv || !tag || !cifrato) throw new Error("Formato dato cifrato non valido");
  const decifratore = createDecipheriv("aes-256-gcm", chiave(), Buffer.from(iv, "base64"));
  decifratore.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decifratore.update(Buffer.from(cifrato, "base64")), decifratore.final()]).toString("utf8");
}
