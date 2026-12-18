// Service worker minimo: rende il sito installabile e mostra una pagina offline quando manca la rete.
// Volutamente NON mette in cache /stato, /api e /backoffice: i dati privati non restano sul telefono.
const VERSIONE = "v1";
const CACHE = `segnalando-${VERSIONE}`;
const PAGINA_OFFLINE = "/offline.html";

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([PAGINA_OFFLINE, "/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const richiesta = evento.request;
  // Solo le navigazioni tra pagine: tutto il resto va in rete come sempre.
  if (richiesta.mode !== "navigate") return;
  evento.respondWith(fetch(richiesta).catch(() => caches.match(PAGINA_OFFLINE)));
});
