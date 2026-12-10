import { defineConfig } from "drizzle-kit";

// Le tabelle esistono gia' su Neon (create a mano). Questo file serve per confrontare lo schema
// (drizzle-kit pull) o per gestire migrazioni future.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
