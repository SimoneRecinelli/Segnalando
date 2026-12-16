"use client";

import { useEffect, useRef, useState } from "react";
import { Icona } from "../icone";

const TIPI = [
  ["appartamento", "Appartamento"],
  ["casa_indipendente", "Casa indipendente"],
  ["villa", "Villa"],
  ["terreno", "Terreno"],
  ["locale_commerciale", "Locale commerciale"],
  ["altro", "Altro"],
] as const;

type Dati = {
  indirizzo: string;
  comune: string;
  cap: string;
  tipo: string;
  haCantina: boolean;
  haBox: boolean;
  haPostoAuto: boolean;
  haGiardino: boolean;
  note: string;
  email: string;
  cellulare: string;
  codice: string;
  proprietarioNome: string;
  proprietarioTelefono: string;
  proprietarioEmail: string;
  dichiaraTitolo: boolean;
  accettaInformativa: boolean;
};

const iniziale: Dati = {
  indirizzo: "",
  comune: "",
  cap: "",
  tipo: "",
  haCantina: false,
  haBox: false,
  haPostoAuto: false,
  haGiardino: false,
  note: "",
  email: "",
  cellulare: "",
  codice: "",
  proprietarioNome: "",
  proprietarioTelefono: "",
  proprietarioEmail: "",
  dichiaraTitolo: false,
  accettaInformativa: false,
};

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opzioni: { sitekey: string; callback: (token: string) => void; "expired-callback"?: () => void },
      ) => string;
    };
  }
}

async function chiama(url: string, corpo: unknown) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  const dati = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  const errore =
    typeof dati.errore === "string" ? dati.errore : "Qualcosa non ha funzionato. Riprova.";
  return { ok: r.ok, dati, errore };
}

function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const contenitore = useRef<HTMLDivElement>(null);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!sitekey) return;
    let montato = false;
    const monta = () => {
      if (montato || !contenitore.current || !window.turnstile) return;
      montato = true;
      window.turnstile.render(contenitore.current, {
        sitekey,
        callback: onToken,
        "expired-callback": () => onToken(""),
      });
    };

    if (window.turnstile) {
      monta();
      return;
    }
    const esistente = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
    const script = esistente ?? document.createElement("script");
    if (!esistente) {
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.dataset.turnstile = "1";
      document.head.appendChild(script);
    }
    script.addEventListener("load", monta);
    return () => script.removeEventListener("load", monta);
  }, [sitekey, onToken]);

  if (!sitekey) return <p className="errore">Controllo anti-bot non configurato.</p>;
  return <div ref={contenitore} style={{ marginTop: "1rem" }} />;
}

export default function FormSegnalazione() {
  const [passo, setPasso] = useState(1);
  const [d, setD] = useState<Dati>(iniziale);
  const [errore, setErrore] = useState<string | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [codiceInviato, setCodiceInviato] = useState(false);
  const [tsToken, setTsToken] = useState("");
  // Il gettone Turnstile vale una volta sola: dopo un tentativo fallito rimontiamo il widget per averne uno nuovo.
  const [tsChiave, setTsChiave] = useState(0);
  const [esito, setEsito] = useState<{ linkStato: string; mailInviata: boolean } | null>(null);

  const imposta = <K extends keyof Dati>(chiave: K, valore: Dati[K]) =>
    setD((prec) => ({ ...prec, [chiave]: valore }));

  const haDatiProprietario = Boolean(
    d.proprietarioNome.trim() || d.proprietarioTelefono.trim() || d.proprietarioEmail.trim(),
  );

  function avantiDaPasso1() {
    setErrore(null);
    if (d.indirizzo.trim().length < 5) return setErrore("Inserisci l'indirizzo.");
    if (d.comune.trim().length < 2) return setErrore("Inserisci il comune.");
    if (!d.tipo) return setErrore("Scegli il tipo di immobile.");
    setPasso(2);
  }

  async function inviaCodice() {
    setErrore(null);
    setInCorso(true);
    const r = await chiama("/api/verifica", { email: d.email, turnstileToken: tsToken });
    setInCorso(false);
    if (!r.ok) {
      setTsToken("");
      setTsChiave((k) => k + 1);
      return setErrore(r.errore);
    }
    setCodiceInviato(true);
  }

  function avantiDaPasso2() {
    setErrore(null);
    if (!/^\d{6}$/.test(d.codice)) return setErrore("Inserisci il codice di 6 cifre ricevuto per mail.");
    if (!d.cellulare.trim()) return setErrore("Inserisci il tuo cellulare.");
    setPasso(3);
  }

  async function invia() {
    setErrore(null);
    if (haDatiProprietario && !d.dichiaraTitolo) {
      return setErrore("Per indicare i dati del proprietario devi dichiarare di poterli fornire.");
    }
    if (!d.accettaInformativa) return setErrore("Devi leggere e accettare l'informativa.");
    setInCorso(true);
    const r = await chiama("/api/segnalazioni", d);
    setInCorso(false);
    if (!r.ok) return setErrore(r.errore);
    setEsito({
      linkStato: String(r.dati.linkStato ?? ""),
      mailInviata: r.dati.mailInviata === true,
    });
  }

  if (esito) {
    return (
      <div className="scheda">
        <span className="bollino">
          <Icona nome="spunta" />
        </span>
        <h2>Segnalazione ricevuta</h2>
        <p>Grazie! Abbiamo preso in carico la tua segnalazione.</p>
        {esito.mailInviata ? (
          <p>Ti abbiamo inviato una mail con il link per seguirne lo stato.</p>
        ) : (
          <p className="avviso">
            Non siamo riusciti a inviarti la mail: conserva questo link, e&apos; l&apos;unico modo per seguire lo
            stato.
          </p>
        )}
        <p>
          <a href={esito.linkStato} className="pulsante pieno">
            Segui lo stato della segnalazione
          </a>
        </p>
        <p className="aiuto">Il link è personale: non condividerlo.</p>
      </div>
    );
  }

  return (
    <>
      <ol className="passi" aria-label="Avanzamento">
        {(["Immobile", "Contatti", "Proprietario"] as const).map((etichetta, i) => (
          <li
            key={etichetta}
            className={passo === i + 1 ? "attivo" : passo > i + 1 ? "fatto" : ""}
            aria-current={passo === i + 1 ? "step" : undefined}
          >
            {i + 1}. {etichetta}
          </li>
        ))}
      </ol>

      {errore && (
        <p className="errore" role="alert">
          {errore}
        </p>
      )}

      {passo === 1 && (
        <section>
          <div className="campo">
            <label htmlFor="indirizzo">Indirizzo</label>
            <input id="indirizzo" type="text" autoComplete="street-address" value={d.indirizzo}
              onChange={(e) => imposta("indirizzo", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="comune">Comune</label>
            <input id="comune" type="text" value={d.comune} onChange={(e) => imposta("comune", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="cap">CAP (facoltativo)</label>
            <input id="cap" type="text" inputMode="numeric" maxLength={5} value={d.cap}
              onChange={(e) => imposta("cap", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="tipo">Tipo di immobile</label>
            <select id="tipo" value={d.tipo} onChange={(e) => imposta("tipo", e.target.value)}>
              <option value="">Scegli…</option>
              {TIPI.map(([valore, etichetta]) => (
                <option key={valore} value={valore}>
                  {etichetta}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="campo">
            <legend>Pertinenze</legend>
            <div className="chips">
            {(
              [
                ["haCantina", "Cantina"],
                ["haBox", "Box"],
                ["haPostoAuto", "Posto auto"],
                ["haGiardino", "Giardino"],
              ] as const
            ).map(([chiave, etichetta]) => (
              <label key={chiave} className="chip">
                <input type="checkbox" checked={d[chiave]} onChange={(e) => imposta(chiave, e.target.checked)} />
                <Icona nome="spunta" />
                {etichetta}
              </label>
            ))}
            </div>
          </fieldset>
          <div className="campo">
            <label htmlFor="note">Altre informazioni utili (facoltativo)</label>
            <textarea id="note" rows={3} maxLength={1000} value={d.note}
              onChange={(e) => imposta("note", e.target.value)} />
            <span className="aiuto">Più dati utili ci dai, più può salire il compenso.</span>
          </div>
          <div className="azioni">
            <button type="button" className="pulsante" onClick={avantiDaPasso1}>
              Avanti
            </button>
          </div>
        </section>
      )}

      {passo === 2 && (
        <section>
          <div className="campo">
            <label htmlFor="email">La tua mail</label>
            <input id="email" type="email" autoComplete="email" value={d.email}
              onChange={(e) => imposta("email", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="cellulare">Il tuo cellulare</label>
            <input id="cellulare" type="tel" autoComplete="tel" value={d.cellulare}
              onChange={(e) => imposta("cellulare", e.target.value)} />
            <span className="aiuto">Ti chiamiamo solo per questa segnalazione.</span>
          </div>

          {!codiceInviato && (
            <>
              <Turnstile key={tsChiave} onToken={setTsToken} />
              <div className="azioni">
                <button type="button" className="pulsante" disabled={inCorso || !d.email || !tsToken}
                  onClick={inviaCodice}>
                  {inCorso ? "Invio…" : "Invia il codice per mail"}
                </button>
              </div>
            </>
          )}

          {codiceInviato && (
            <div className="campo">
              <label htmlFor="codice">Codice ricevuto per mail</label>
              <input id="codice" type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
                value={d.codice} onChange={(e) => imposta("codice", e.target.value.replace(/\D/g, ""))} />
              <span className="aiuto">Controlla anche nello spam. Vale 15 minuti.</span>
            </div>
          )}

          <div className="azioni">
            <button type="button" className="pulsante secondario" onClick={() => setPasso(1)}>
              Indietro
            </button>
            {codiceInviato && (
              <button type="button" className="pulsante" onClick={avantiDaPasso2}>
                Avanti
              </button>
            )}
          </div>
        </section>
      )}

      {passo === 3 && (
        <section>
          <p className="avviso">
            Facoltativo: se conosci il proprietario puoi lasciarci un contatto. Non devi parlargli né trattare
            per nostro conto: ci pensiamo noi.
          </p>
          <div className="campo">
            <label htmlFor="pnome">Nome del proprietario</label>
            <input id="pnome" type="text" value={d.proprietarioNome}
              onChange={(e) => imposta("proprietarioNome", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="ptel">Telefono del proprietario</label>
            <input id="ptel" type="tel" value={d.proprietarioTelefono}
              onChange={(e) => imposta("proprietarioTelefono", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="pmail">Mail del proprietario</label>
            <input id="pmail" type="email" value={d.proprietarioEmail}
              onChange={(e) => imposta("proprietarioEmail", e.target.value)} />
          </div>

          {haDatiProprietario && (
            <label className="casella">
              <input type="checkbox" checked={d.dichiaraTitolo}
                onChange={(e) => imposta("dichiaraTitolo", e.target.checked)} />
              <span>
                Dichiaro di poter fornire questi dati e di conoscere il proprietario. I dati vengono usati solo
                per questa segnalazione.
              </span>
            </label>
          )}

          <label className="casella">
            <input type="checkbox" checked={d.accettaInformativa}
              onChange={(e) => imposta("accettaInformativa", e.target.checked)} />
            <span>
              Ho letto l&apos;<a href="/privacy" target="_blank" rel="noopener">informativa privacy</a>.
            </span>
          </label>

          <div className="azioni">
            <button type="button" className="pulsante secondario" onClick={() => setPasso(2)}>
              Indietro
            </button>
            <button type="button" className="pulsante" disabled={inCorso} onClick={invia}>
              {inCorso ? "Invio…" : "Invia la segnalazione"}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
