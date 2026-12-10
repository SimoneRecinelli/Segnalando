# Segnalando.it

Sito mobile-first per segnalare immobili in vendita. Next.js + TypeScript, database Neon (Postgres), hosting Netlify.

Decisioni, schema e rischi aperti sono nel documento di progetto `decisioni-e-schema.md` (progetto Claude "Segnalando.it").

## Stato

Fatto: home, form di segnalazione in 3 passi, verifica mail con codice, controllo anti-bot (Turnstile),
pagina di stato con link privato, informativa (bozza), funzione giornaliera che azzera i dati scaduti dei proprietari.

Da fare: backoffice con login, richiesta e raccolta IBAN, icone PNG e service worker per l'installazione PWA,
limite di invii per IP, informativa definitiva.

## Avvio in locale

Dalla cartella del progetto:

```bash
npm install next react react-dom drizzle-orm @neondatabase/serverless zod
npm install -D typescript @types/node @types/react @types/react-dom drizzle-kit
cp .env.example .env.local   # poi compilate i valori
npm run dev
```

Controlli:

```bash
npm run typecheck   # controlla i tipi TypeScript, senza produrre file
npm run build       # compila il sito come farebbe Netlify
```

## Variabili d'ambiente

Vedi `.env.example`. Sulle pubblicazioni (Netlify) vanno inserite in Site configuration > Environment variables.
Nessun segreto va scritto nel codice.

## Struttura

- `app/` pagine e API (`/segnala`, `/stato/[token]`, `/privacy`, `/api/verifica`, `/api/segnalazioni`)
- `lib/` schema Drizzle, accesso al database, crittografia, mail, Turnstile, validazione
- `netlify/functions/pulizia-proprietari.mts` funzione pianificata (ogni giorno)
