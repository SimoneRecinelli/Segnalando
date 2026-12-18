"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opzioni: {
          sitekey: string;
          language?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
        },
      ) => string;
    };
  }
}

// Controllo anti-bot di Cloudflare. Se e' dentro un <form>, Cloudflare aggiunge da solo il campo nascosto
// "cf-turnstile-response" che arriva al server insieme agli altri dati. Il gettone vale una volta sola:
// dopo un tentativo fallito il componente va rimontato (cambiandogli la prop "key").
export function Turnstile({
  onToken,
  lingua,
  mancante,
}: {
  onToken?: (token: string) => void;
  lingua: string;
  mancante: string;
}) {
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
        callback: (token) => onToken?.(token),
        "expired-callback": () => onToken?.(""),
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
