# Segnalando.it

Sito mobile-first per segnalare immobili in vendita. Next.js + TypeScript, database Neon (Postgres), hosting Vercel.

Decisioni, schema e rischi aperti sono nel documento di progetto `decisioni-e-schema.md` (progetto Claude "Segnalando.it").

## Stato

Fatto:
- Parte pubblica: home, form in 3 passi, verifica mail con codice, Turnstile, pagina di stato col link privato,
  raccolta dei dati di pagamento (IBAN o PayPal, cifrati), informativa (bozza).
- Backoffice (`/backoffice`): login con link magico (Auth.js), elenco con filtri, dettaglio, agenzie, importo,
  avanzamento stati, richiesta dati di pagamento, "segna come pagato", gestione dei dati del proprietario.
- Cron giornaliero (`/api/cron/pulizia-proprietari`) che azzera i dati scaduti dei proprietari.

Da fare: icone PNG e service worker per l'installazione PWA, limite di invii per IP, nome del segnalatore
(oggi non viene raccolto: serve per verificare l'intestatario del pagamento), informativa definitiva.

## Avvio in locale

Dalla cartella del progetto:

```bash
npm install next react react-dom drizzle-orm @neondatabase/serverless zod next-auth@beta @auth/drizzle-adapter
npm install -D typescript @types/node @types/react @types/react-dom drizzle-kit
cp .env.example .env.local   # poi compilate i valori
npm run dev
```

(`next-auth@beta`: controllate nella documentazione di Auth.js se la versione 5 e' ancora in beta.)

Prima del primo accesso al backoffice, su Neon vanno eseguite a mano le query in `db/auth-tabelle.sql`.

Controlli:

```bash
npm run typecheck   # controlla i tipi TypeScript, senza produrre file
npm run build       # compila il sito come farebbe Vercel
```

## Variabili d'ambiente

Vedi `.env.example`. Nessun segreto va scritto nel codice.

## Struttura

- `app/` pagine e API: pubbliche (`/segnala`, `/stato/[token]`, `/privacy`), backoffice (`/backoffice`), API
- `auth.ts` configurazione del login
- `lib/` schema Drizzle, database, crittografia, cifratura dei dati di pagamento, mail, Turnstile, validazione
- `db/` SQL da eseguire a mano
- `vercel.json` cron giornaliero
