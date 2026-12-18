"use client";

import { useEffect } from "react";

// Registra il service worker (installazione come app e pagina offline). Solo in produzione,
// per non avere pagine vecchie in cache durante lo sviluppo.
export function RegistraServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Se la registrazione fallisce il sito funziona comunque: niente da fare.
    });
  }, []);
  return null;
}
