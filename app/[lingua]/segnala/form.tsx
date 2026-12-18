"use client";

import { useEffect, useRef, useState } from "react";
import { Icona } from "../../icone";
import { fmt, percorso, type Dizionario, type Lingua } from "@/lib/i18n";
import {
  PIANI,
  TIPI,
  TIPI_CON_PIANO,
  erroriPerCampo,
  passo1Schema,
  passo2Schema,
  passo3Schema,
  pianoNumerato,
} from "@/lib/validation";

type TestiForm = Dizionario["form"];
type TestiErrori = Dizionario["errori"];

type Dati = {
  indirizzo: string;
  comune: string;
  cap: string;
  tipo: string;
  piano: string;
  ultimoPiano: boolean;
  haCantina: boolean;
  haBox: boolean;
  haPostoAuto: boolean;
  haGiardino: boolean;
  note: string;
  nome: string;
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
  piano: "",
  ultimoPiano: false,
  haCantina: false,
  haBox: false,
  haPostoAuto: false,
  haGiardino: false,
  note: "",
  nome: "",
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
        opzioni: {
          sitekey: string;
          language?: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
        },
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
  return { ok: r.ok, dati, errore: typeof dati.errore === "string" ? dati.errore : null };
}

type Campo = keyof Dati;
type SchemaPasso = typeof passo1Schema | typeof passo2Schema | typeof passo3Schema;

const SCHEMA_DEL_CAMPO: Partial<Record<Campo, SchemaPasso>> = {
  indirizzo: passo1Schema,
  comune: passo1Schema,
  cap: passo1Schema,
  tipo: passo1Schema,
  piano: passo1Schema,
  note: passo1Schema,
  nome: passo2Schema,
  email: passo2Schema,
  cellulare: passo2Schema,
  proprietarioNome: passo3Schema,
  proprietarioTelefono: passo3Schema,
  proprietarioEmail: passo3Schema,
};

// Id HTML dei campi del proprietario (gli altri usano il nome del campo).
const ID_CAMPO: Partial<Record<Campo, string>> = {
  proprietarioNome: "pnome",
  proprietarioTelefono: "ptel",
  proprietarioEmail: "pmail",
};
const idDi = (campo: Campo) => ID_CAMPO[campo] ?? campo;

// Vero se il focus va verso un campo in cui si scrive (o verso nessun elemento).
function versoCampoDiTesto(destinazione: EventTarget | null) {
  if (!(destinazione instanceof HTMLElement)) return true;
  if (destinazione instanceof HTMLTextAreaElement || destinazione instanceof HTMLSelectElement) return true;
  return destinazione instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit"].includes(destinazione.type);
}

function ErroreCampo({ id, messaggio }: { id: string; messaggio?: string }) {
  if (!messaggio) return null;
  return (
    <span className="errore-campo" id={`${id}-errore`} role="alert">
      {messaggio}
    </span>
  );
}

function Turnstile({ onToken, lingua, mancante }: { onToken: (token: string) => void; lingua: Lingua; mancante: string }) {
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
        language: lingua,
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
  }, [sitekey, onToken, lingua]);

  if (!sitekey) return <p className="errore">{mancante}</p>;
  return <div ref={contenitore} style={{ marginTop: "1rem" }} />;
}

export default function FormSegnalazione({
  lingua,
  t,
  errori,
}: {
  lingua: Lingua;
  t: TestiForm;
  errori: TestiErrori;
}) {
  const [passo, setPasso] = useState(1);
  const [d, setD] = useState<Dati>(iniziale);
  const [errore, setErrore] = useState<string | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [codiceInviato, setCodiceInviato] = useState(false);
  const [tsToken, setTsToken] = useState("");
  // Il gettone Turnstile vale una volta sola: dopo un tentativo fallito rimontiamo il widget per averne uno nuovo.
  const [tsChiave, setTsChiave] = useState(0);
  const [esito, setEsito] = useState<{ linkStato: string; mailInviata: boolean } | null>(null);
  // Codici di errore per campo; il testo si prende dal dizionario al momento di mostrarlo.
  const [erroriCampo, setErroriCampo] = useState<Record<string, string>>({});

  // Testo di un codice di errore nella lingua della pagina.
  const testo = (codice?: string | null) =>
    codice ? (errori[codice as keyof TestiErrori] ?? t.erroreGenerico) : t.erroreGenerico;

  const conPiano = TIPI_CON_PIANO.includes(d.tipo);
  // Il piano si invia solo se ha senso per il tipo scelto.
  const datiDaInviare = {
    ...d,
    piano: conPiano ? d.piano : "",
    ultimoPiano: conPiano && pianoNumerato(d.piano) ? d.ultimoPiano : false,
    lingua,
  };

  const imposta = <K extends keyof Dati>(chiave: K, valore: Dati[K]) => {
    setD((prec) => ({ ...prec, [chiave]: valore }));
    // Appena l'utente corregge, il messaggio di quel campo sparisce.
    setErroriCampo((prec) => {
      if (!prec[chiave]) return prec;
      const { [chiave]: _tolto, ...resto } = prec;
      return resto;
    });
  };

  // Controllo del singolo campo quando lo si lascia (solo se e' stato compilato).
  function controllaCampo(campo: Campo) {
    const schema = SCHEMA_DEL_CAMPO[campo];
    const valore = d[campo];
    if (!schema || (typeof valore === "string" && !valore.trim())) return;
    const codice = erroriPerCampo(schema, datiDaInviare)[campo];
    if (codice) setErroriCampo((prec) => ({ ...prec, [campo]: codice }));
  }

  // Controlla un intero passo: mostra gli errori sotto i campi e dice se si puo' andare avanti.
  function passoValido(schema: SchemaPasso) {
    const trovati = erroriPerCampo(schema, datiDaInviare);
    setErroriCampo(trovati);
    const primo = Object.keys(trovati)[0] as Campo | undefined;
    if (primo) {
      document.getElementById(idDi(primo))?.focus();
      setErrore(t.controllaCampi);
      return false;
    }
    return true;
  }

  // Proprieta' comuni a ogni campo: errore collegato per i lettori di schermo e controllo all'uscita.
  const attr = (campo: Campo) => ({
    id: idDi(campo),
    "aria-invalid": erroriCampo[campo] ? true : undefined,
    "aria-describedby": erroriCampo[campo] ? `${idDi(campo)}-errore` : undefined,
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      // L'errore compare subito solo se si passa a un altro campo di testo (o si tocca un punto vuoto).
      // Se si tocca un pulsante, una casella, una chip o un link, un messaggio che compare in quel momento
      // sposterebbe la pagina e il tocco finirebbe a vuoto: in quel caso il controllo lo fa "Avanti".
      if (!versoCampoDiTesto(e.relatedTarget)) return;
      controllaCampo(campo);
    },
  });

  const erroreDi = (campo: Campo) => (erroriCampo[campo] ? testo(erroriCampo[campo]) : undefined);

  const haDatiProprietario = Boolean(
    d.proprietarioNome.trim() || d.proprietarioTelefono.trim() || d.proprietarioEmail.trim(),
  );

  function avantiDaPasso1() {
    setErrore(null);
    if (!passoValido(passo1Schema)) return;
    setPasso(2);
  }

  async function inviaCodice() {
    setErrore(null);
    if (!passoValido(passo2Schema)) return;
    setInCorso(true);
    const r = await chiama("/api/verifica", { email: d.email, turnstileToken: tsToken, lingua });
    setInCorso(false);
    if (!r.ok) {
      setTsToken("");
      setTsChiave((k) => k + 1);
      return setErrore(testo(r.errore));
    }
    setCodiceInviato(true);
  }

  function avantiDaPasso2() {
    setErrore(null);
    if (!passoValido(passo2Schema)) return;
    if (!/^\d{6}$/.test(d.codice)) {
      setErroriCampo({ codice: "codice" });
      return setErrore(t.controllaCampi);
    }
    setPasso(3);
  }

  async function invia() {
    setErrore(null);
    if (!passoValido(passo3Schema)) return;
    if (haDatiProprietario && !d.dichiaraTitolo) return setErrore(errori.dichiaraTitolo);
    if (!d.accettaInformativa) return setErrore(errori.informativa);
    setInCorso(true);
    const r = await chiama("/api/segnalazioni", datiDaInviare);
    setInCorso(false);
    if (!r.ok) return setErrore(testo(r.errore));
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
        <h2>{t.ricevutaTitolo}</h2>
        <p>{t.ricevutaGrazie}</p>
        {esito.mailInviata ? <p>{t.ricevutaMail}</p> : <p className="avviso">{t.ricevutaNoMail}</p>}
        <p>
          <a href={esito.linkStato} className="pulsante pieno">
            {t.seguiStato}
          </a>
        </p>
        <p className="aiuto">{t.linkPersonale}</p>
      </div>
    );
  }

  const etichettaPiano = (p: string) =>
    /^\d+$/.test(p) ? fmt(t.piani.numero, { n: p }) : t.piani[p as Exclude<keyof TestiForm["piani"], "numero">];

  return (
    <>
      <ol className="passi" aria-label={t.avanzamento}>
        {t.passi.map((etichetta, i) => (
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
            <label htmlFor="indirizzo">{t.indirizzo}</label>
            <input {...attr("indirizzo")} type="text" autoComplete="street-address" maxLength={200} value={d.indirizzo}
              onChange={(e) => imposta("indirizzo", e.target.value)} />
            <ErroreCampo id="indirizzo" messaggio={erroreDi("indirizzo")} />
          </div>
          <div className="campo">
            <label htmlFor="comune">{t.comune}</label>
            <input {...attr("comune")} type="text" autoComplete="address-level2" maxLength={100} value={d.comune}
              onChange={(e) => imposta("comune", e.target.value)} />
            <ErroreCampo id="comune" messaggio={erroreDi("comune")} />
          </div>
          <div className="campo">
            <label htmlFor="cap">{t.cap}</label>
            <input {...attr("cap")} type="text" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={d.cap}
              onChange={(e) => imposta("cap", e.target.value)} />
            <ErroreCampo id="cap" messaggio={erroreDi("cap")} />
          </div>
          <div className="campo">
            <label htmlFor="tipo">{t.tipo}</label>
            <select {...attr("tipo")} value={d.tipo} onChange={(e) => imposta("tipo", e.target.value)}>
              <option value="">{t.scegli}</option>
              {TIPI.map((valore) => (
                <option key={valore} value={valore}>
                  {t.tipi[valore]}
                </option>
              ))}
            </select>
            <ErroreCampo id="tipo" messaggio={erroreDi("tipo")} />
          </div>
          {conPiano && (
            <div className="campo">
              <label htmlFor="piano">{t.piano}</label>
              <select {...attr("piano")} value={d.piano} onChange={(e) => imposta("piano", e.target.value)}>
                <option value="">{t.scegli}</option>
                {PIANI.map((p) => (
                  <option key={p} value={p}>
                    {etichettaPiano(p)}
                  </option>
                ))}
              </select>
              <ErroreCampo id="piano" messaggio={erroreDi("piano")} />
              {pianoNumerato(d.piano) && (
                <label className="casella">
                  <input type="checkbox" checked={d.ultimoPiano} onChange={(e) => imposta("ultimoPiano", e.target.checked)} />
                  <span>{t.ultimoPiano}</span>
                </label>
              )}
            </div>
          )}
          <fieldset className="campo">
            <legend>{t.pertinenze}</legend>
            <div className="chips">
              {(["haCantina", "haBox", "haPostoAuto", "haGiardino"] as const).map((chiave) => (
                <label key={chiave} className="chip">
                  <input type="checkbox" checked={d[chiave]} onChange={(e) => imposta(chiave, e.target.checked)} />
                  <Icona nome="spunta" />
                  {t.pertinenzeNomi[chiave]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="campo">
            <label htmlFor="note">{t.note}</label>
            <textarea {...attr("note")} rows={3} maxLength={1000} value={d.note}
              onChange={(e) => imposta("note", e.target.value)} />
            <ErroreCampo id="note" messaggio={erroreDi("note")} />
            <span className="aiuto">{t.noteAiuto}</span>
          </div>
          <div className="azioni">
            <button type="button" className="pulsante" onClick={avantiDaPasso1}>
              {t.avanti}
            </button>
          </div>
        </section>
      )}

      {passo === 2 && (
        <section>
          <div className="campo">
            <label htmlFor="nome">{t.nome}</label>
            <input {...attr("nome")} type="text" autoComplete="name" maxLength={120} value={d.nome}
              onChange={(e) => imposta("nome", e.target.value)} />
            <ErroreCampo id="nome" messaggio={erroreDi("nome")} />
            <span className="aiuto">{t.nomeAiuto}</span>
          </div>
          <div className="campo">
            <label htmlFor="email">{t.email}</label>
            <input {...attr("email")} type="email" autoComplete="email" maxLength={200} value={d.email}
              onChange={(e) => imposta("email", e.target.value)} />
            <ErroreCampo id="email" messaggio={erroreDi("email")} />
          </div>
          <div className="campo">
            <label htmlFor="cellulare">{t.cellulare}</label>
            <input {...attr("cellulare")} type="tel" autoComplete="tel" maxLength={20} value={d.cellulare}
              onChange={(e) => imposta("cellulare", e.target.value)} />
            <ErroreCampo id="cellulare" messaggio={erroreDi("cellulare")} />
            <span className="aiuto">{t.cellulareAiuto}</span>
          </div>

          {!codiceInviato && (
            <>
              <Turnstile key={tsChiave} onToken={setTsToken} lingua={lingua} mancante={t.antibotMancante} />
              <div className="azioni">
                <button type="button" className="pulsante" disabled={inCorso || !d.email || !tsToken}
                  onClick={inviaCodice}>
                  {inCorso ? t.invio : t.inviaCodice}
                </button>
              </div>
            </>
          )}

          {codiceInviato && (
            <div className="campo">
              <label htmlFor="codice">{t.codice}</label>
              <input {...attr("codice")} type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code"
                value={d.codice} onChange={(e) => imposta("codice", e.target.value.replace(/\D/g, ""))} />
              <ErroreCampo id="codice" messaggio={erroreDi("codice")} />
              <span className="aiuto">{t.codiceAiuto}</span>
            </div>
          )}

          <div className="azioni">
            <button type="button" className="pulsante secondario" onClick={() => setPasso(1)}>
              {t.indietro}
            </button>
            {codiceInviato && (
              <button type="button" className="pulsante" onClick={avantiDaPasso2}>
                {t.avanti}
              </button>
            )}
          </div>
        </section>
      )}

      {passo === 3 && (
        <section>
          <p className="avviso">{t.proprietarioAvviso}</p>
          <div className="campo">
            <label htmlFor="pnome">{t.proprietarioNome}</label>
            <input {...attr("proprietarioNome")} type="text" maxLength={100} value={d.proprietarioNome}
              onChange={(e) => imposta("proprietarioNome", e.target.value)} />
            <ErroreCampo id="pnome" messaggio={erroreDi("proprietarioNome")} />
          </div>
          <div className="campo">
            <label htmlFor="ptel">{t.proprietarioTelefono}</label>
            <input {...attr("proprietarioTelefono")} type="tel" maxLength={20} value={d.proprietarioTelefono}
              onChange={(e) => imposta("proprietarioTelefono", e.target.value)} />
            <ErroreCampo id="ptel" messaggio={erroreDi("proprietarioTelefono")} />
          </div>
          <div className="campo">
            <label htmlFor="pmail">{t.proprietarioEmail}</label>
            <input {...attr("proprietarioEmail")} type="email" maxLength={200} value={d.proprietarioEmail}
              onChange={(e) => imposta("proprietarioEmail", e.target.value)} />
            <ErroreCampo id="pmail" messaggio={erroreDi("proprietarioEmail")} />
          </div>

          {haDatiProprietario && (
            <label className="casella">
              <input type="checkbox" checked={d.dichiaraTitolo}
                onChange={(e) => imposta("dichiaraTitolo", e.target.checked)} />
              <span>{t.dichiaraTitolo}</span>
            </label>
          )}

          <label className="casella">
            <input type="checkbox" checked={d.accettaInformativa}
              onChange={(e) => imposta("accettaInformativa", e.target.checked)} />
            <span>
              {t.lettoPrima}
              <a href={percorso(lingua, "/privacy")} target="_blank" rel="noopener">
                {t.lettoLink}
              </a>
              {t.lettoDopo}
            </span>
          </label>

          <div className="azioni">
            <button type="button" className="pulsante secondario" onClick={() => setPasso(2)}>
              {t.indietro}
            </button>
            <button type="button" className="pulsante" disabled={inCorso} onClick={invia}>
              {inCorso ? t.invio : t.invia}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
