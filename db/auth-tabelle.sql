-- Tabelle richieste dall'adapter di Auth.js per il login del backoffice.
-- DA ESEGUIRE A MANO su Neon (SQL Editor), non dal codice.
--
-- Cosa fa: crea 4 tabelle nuove (user, account, session, verificationToken) in una sola transazione.
-- Non tocca le tabelle esistenti. Risultato atteso: nessun errore; le 4 tabelle compaiono nell'elenco.
-- Rischio: basso (solo CREATE). Se una tabella con lo stesso nome esiste gia', la transazione si
-- interrompe e non viene creato nulla.

BEGIN;

CREATE TABLE "user" (
  id text PRIMARY KEY,
  name text,
  email text UNIQUE,
  "emailVerified" timestamptz,
  image text
);

CREATE TABLE account (
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  type text NOT NULL,
  provider text NOT NULL,
  "providerAccountId" text NOT NULL,
  refresh_token text,
  access_token text,
  expires_at integer,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  PRIMARY KEY (provider, "providerAccountId")
);

CREATE TABLE session (
  "sessionToken" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  expires timestamptz NOT NULL
);

CREATE TABLE "verificationToken" (
  identifier text NOT NULL,
  token text NOT NULL,
  expires timestamptz NOT NULL,
  PRIMARY KEY (identifier, token)
);

COMMIT;

-- Poi, per abilitare i due soci (sostituite le mail). Aggiunge 2 righe a utenti_backoffice.
-- Risultato atteso: "INSERT 0 2". Per annullare: DELETE FROM utenti_backoffice WHERE email IN (...).
--
-- INSERT INTO utenti_backoffice (email, ruolo) VALUES
--   ('mail-socio-1@esempio.it', 'admin'),
--   ('mail-socio-2@esempio.it', 'admin');
