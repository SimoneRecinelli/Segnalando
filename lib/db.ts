import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// La stringa di connessione arriva solo dalle variabili d'ambiente, mai dal codice.
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL mancante");
  return drizzle(neon(url), { schema });
}
