// JusteCV — service worker : réseau d'abord, copie gardée en secours quand il n'y a pas de connexion.
const CACHE = "justecv-v24";
const SOCLE = ["./", "atelier.html", "modeles.html", "suivi.html", "guides.html", "entretien.html", "groupes.html", "seance.css?v=1", "comparer.html", "comparer.css?v=2", "offres.html", "trouver.css?v=1", "situations.html", "situations.css?v=1", "juste.css?v=20", "accueil.css?v=6", "pages.css?v=20", "nuit.css?v=3", "modeles-cv.css?v=3", "modeles-impression.css?v=1", "nuit.js?v=6", "appli.js?v=1", "assets/icones.svg",
  "fonts/lora-latin-wght-normal.woff2", "fonts/schibsted-grotesk-latin-wght-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SOCLE)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  // « Partager » vers JusteCV, sur un téléphone : l'offre reçue passe après le « # » avant tout appel au réseau, et ne quitte donc pas l'appareil.
  if (r.mode === "navigate") {
    const u = new URL(r.url), recu = ["titre", "texte", "lien"].map((k) => u.searchParams.get(k)).filter(Boolean).join("\n");
    if (recu && u.pathname.endsWith("/atelier.html")) { e.respondWith(Response.redirect(new URL("atelier.html#lien=" + encodeURIComponent(recu.slice(0, 14000)), location.href).href, 303)); return; }
  }
  e.respondWith(fetch(r).then((rep) => { if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(r, copie)); } return rep; })
    .catch(() => caches.match(r, { ignoreSearch: r.mode === "navigate" }).then((rep) => rep || (r.mode === "navigate" ? caches.match("atelier.html") : Response.error()))));
});
