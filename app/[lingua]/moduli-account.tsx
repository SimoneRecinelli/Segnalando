"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { percorso, type Dizionario, type Lingua } from "@/lib/i18n";
import { Turnstile } from "../turnstile";
import { accedi, impostaPassword, richiediLink, type Esito } from "./account-azioni";

type Testi = { account: Dizionario["account"]; errori: Dizionario["errori"]; antibotMancante: string };

function Errore({ esito, testi }: { esito: Esito; testi: Testi }) {
  if (!esito?.errore) return null;
  return (
    <p className="errore" role="alert">
      {testi.errori[esito.errore] ?? testi.errori.dati}
    </p>
  );
}

function CampoPassword({ id, etichetta, autoComplete }: { id: string; etichetta: string; autoComplete: string }) {
  const [visibile, setVisibile] = useState(false);
  return (
    <div className="campo">
      <label htmlFor={id}>{etichetta}</label>
      <div className="campo-password">
        <input id={id} name={id} type={visibile ? "text" : "password"} required maxLength={128} autoComplete={autoComplete} />
        <button type="button" className="mostra-password" onClick={() => setVisibile((v) => !v)}
          aria-pressed={visibile} aria-label={etichetta}>
          <svg viewBox="0 0 24 24" className="icona" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="2.8" />
            {visibile && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

export function FormAccesso({ lingua, testi }: { lingua: Lingua; testi: Testi }) {
  const t = testi.account;
  const [ruolo, setRuolo] = useState<"segnalatore" | "agenzia">("segnalatore");
  const [esito, azione, inCorso] = useActionState(accedi.bind(null, lingua), undefined);

  return (
    <form action={azione} className="scheda modulo-account">
      <div className="schede-ruolo" role="tablist">
        {(["segnalatore", "agenzia"] as const).map((r) => (
          <button key={r} type="button" role="tab" aria-selected={ruolo === r}
            className={ruolo === r ? "attiva" : undefined} onClick={() => setRuolo(r)}>
            {r === "segnalatore" ? t.segnalatore : t.agenzia}
          </button>
        ))}
      </div>
      <Errore esito={esito} testi={testi} />
      <div className="campo">
        <label htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="username"
          defaultValue={esito?.email} key={esito?.email} />
      </div>
      <CampoPassword id="password" etichetta={t.password} autoComplete="current-password" />
      <p className="destra">
        <Link href={percorso(lingua, "/password-dimenticata")}>{t.passwordDimenticata}</Link>
      </p>
      <button type="submit" className="pulsante pieno" disabled={inCorso}>
        {t.entra}
      </button>
      {ruolo === "segnalatore" ? (
        <p className="centro aiuto">
          {t.nonHaiAccount} <Link href={percorso(lingua, "/registrati")}>{t.creaAccount}</Link>
        </p>
      ) : (
        <p className="centro aiuto">{t.agenzieInvito}</p>
      )}
    </form>
  );
}

export function FormLink({
  lingua,
  testi,
  scopo,
}: {
  lingua: Lingua;
  testi: Testi;
  scopo: "registrazione" | "reset";
}) {
  const t = testi.account;
  const [esito, azione, inCorso] = useActionState(richiediLink.bind(null, lingua, scopo), undefined);
  // Il controllo anti-bot vale una volta: a ogni risposta del server lo rigeneriamo.
  const [tentativo, setTentativo] = useState(0);

  if (esito?.inviato) {
    return (
      <div className="scheda">
        <p className="avviso">{t.linkInviato}</p>
        <p>
          <Link href={percorso(lingua, "/accedi")}>{t.accedi}</Link>
        </p>
      </div>
    );
  }

  return (
    <form action={(dati) => { setTentativo((n) => n + 1); return azione(dati); }} className="scheda modulo-account">
      <Errore esito={esito} testi={testi} />
      <div className="campo">
        <label htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="email"
          defaultValue={esito?.email} key={esito?.email} />
      </div>
      <Turnstile key={tentativo} lingua={lingua} mancante={testi.antibotMancante} />
      <div className="azioni">
        <button type="submit" className="pulsante" disabled={inCorso}>
          {t.inviaLink}
        </button>
      </div>
      <p className="centro aiuto">
        {t.haiGiaAccount} <Link href={percorso(lingua, "/accedi")}>{t.accedi}</Link>
      </p>
    </form>
  );
}

export function FormPassword({ lingua, testi, token }: { lingua: Lingua; testi: Testi; token: string }) {
  const t = testi.account;
  const [esito, azione, inCorso] = useActionState(impostaPassword.bind(null, lingua, token), undefined);

  return (
    <form action={azione} className="scheda modulo-account">
      <Errore esito={esito} testi={testi} />
      {esito?.errore === "linkNonValido" && (
        <p>
          <Link href={percorso(lingua, "/password-dimenticata")}>{t.richiediNuovo}</Link>
        </p>
      )}
      <CampoPassword id="password" etichetta={t.nuovaPassword} autoComplete="new-password" />
      <CampoPassword id="conferma" etichetta={t.confermaPassword} autoComplete="new-password" />
      <p className="aiuto">{t.regolePassword}</p>
      <button type="submit" className="pulsante pieno" disabled={inCorso}>
        {t.salvaPassword}
      </button>
    </form>
  );
}
