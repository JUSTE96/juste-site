// JusteCV : entraînement à l'entretien. Les questions viennent de l'offre ; la voix reste sur l'appareil.
// L'enregistrement vit en mémoire, le temps de se réécouter. Rien n'est envoyé, rien n'est transcrit, rien n'est noté à la place de la personne.
import { profilCible, ecart } from "./moteur/profil-cible.mjs";
import { preparer, rythme } from "./moteur/entretien.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { chargerBase, texteBase, nomMetier } from "./moteur/bases.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/** Un signe double ne passe jamais seul à la ligne. À l'affichage seulement. */
const fr = (s) => String(s).replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const versLe = (el) => { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); };
const horloge = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const enMots = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60), r = s % 60; return m ? `${m} min${r ? ` ${r} s` : ""}` : `${r} s`; };
const MAX = 5 * 60000, PAS = 50;

/* ---------- 1. le poste ---------- */
$("i-metiers").innerHTML = METIERS.map((m) => `<option value="${esc(nomMetier(m))}"></option>`).join("");
const dire = (texte, erreur = false) => { $("i-aide").textContent = fr(texte); $("i-aide").classList.toggle("alerte", erreur); if (erreur) $("i-offre").setAttribute("aria-invalid", "true"); else $("i-offre").removeAttribute("aria-invalid"); };
$("i-offre").addEventListener("input", () => dire(""));
async function prendreMetier(m) {
  const b = await chargerBase(m); if (!b) { dire("La base de ce métier ne s'est pas chargée. Vérifiez votre connexion, ou collez une annonce.", true); return false; }
  $("i-offre").value = texteBase(m, b); $("i-metier").value = nomMetier(m); dire(`Attentes habituelles du métier « ${nomMetier(m)} ». Avec une vraie annonce, les questions seront plus justes.`); garder(); return true;
}
$("i-metier").addEventListener("change", () => { const t = $("i-metier").value.trim(); if (!t) return; const m = chercherMetier(t); if (m) prendreMetier(m); else dire("Aucun métier trouvé. Essayez un mot plus courant, ou collez une annonce.", true); });

/* ---------- ce qui reste dans l'onglet : l'offre, le CV, les notes, les points cochés. Jamais la voix. ---------- */
const CLE = "juste.entretien", net = (t) => String(t || "").replace(/\s+/g, " ").trim();
const dansOnglet = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch { return null; } };
let liste = [], n = 0, preparee = "", garde = true;
/** Vrai si l'onglet a bien gardé la séance. `atelier` : l'offre que l'atelier montrait alors, pour savoir s'il en apporte une nouvelle. */
function garder() {
  const x = Object.fromEntries(liste.filter((q) => q.mesure || q.notes || q.coches.some(Boolean)).map((q) => [q.q, { coches: q.coches, notes: q.notes, mesure: q.mesure }]));
  const v = JSON.stringify({ offre: $("i-offre").value.slice(0, 30000), metier: $("i-metier").value, cv: $("i-cv").value.slice(0, 30000), atelier: net(dansOnglet("juste.atelier")?.offre), preparee, n, ecran: !$("bilan").hidden ? "bilan" : !$("salle").hidden ? "salle" : "", x });
  try { sessionStorage.setItem(CLE, v); garde = sessionStorage.getItem(CLE) === v; } catch { garde = false; }
  $("b-garde").textContent = garde ? "Les enregistrements s'effacent quand vous quittez la page. L'offre, vos notes et vos points cochés restent dans cet onglet, jusqu'à sa fermeture ou « Préparer un autre poste »." : "Rien n'est gardé : en quittant la page, les enregistrements et les notes s'effacent.";
  return garde;
}
["i-offre", "i-metier", "i-cv"].forEach((id) => $(id).addEventListener("input", garder));

/** `d` : la séance gardée dans l'onglet. Même offre : on retrouve ses notes, à la même question. */
function lancer(d = null) {
  const offre = $("i-offre").value.trim(), cv = $("i-cv").value.trim();
  if (offre.replace(/\s/g, "").length < 80) { dire(offre ? "Il manque du texte : collez l'annonce entière, rubrique « Profil » comprise." : "Collez une annonce ou choisissez un métier.", true); $("i-offre").focus(); return; }
  const p = profilCible(offre), avecCv = cv.split(/\s+/).length >= 20; if (cv && !avecCv) dire("Le CV est trop court pour être lu : les questions viennent de l'offre seule."); else dire("");
  oublier(); liste = preparer(p, avecCv ? ecart(p, cv) : null).map((x) => ({ ...x, coches: [], notes: "", mesure: null, son: null, ...(d?.preparee === net(offre) ? d.x?.[x.q] : null) })); preparee = net(offre);
  const connue = d?.preparee === preparee; n = connue ? Math.min(d.n || 0, liste.length - 1) : 0;
  $("q-poste").textContent = p.intitule; $("bilan").hidden = true; $("salle").hidden = false; montrer();
  if (connue && d.ecran === "bilan") faireBilan(); else versLe($("salle"));
  if (connue && liste.some((x) => x.mesure || x.notes)) dire("Vos notes et vos points cochés sont revenus. Les enregistrements, eux, ne vivent que le temps de la page.");
}
$("i-form").addEventListener("submit", (e) => { e.preventDefault(); garder(); lancer(dansOnglet(CLE)); });

/* ---------- 2. la salle : une question à la fois ---------- */
const courante = () => liste[n];
function montrer() {
  const x = courante();
  $("q-rang").textContent = `Question ${n + 1} sur ${liste.length}`;
  $("q-avance").innerHTML = liste.map((y, i) => `<i data-e="${i === n ? "ici" : y.mesure ? "faite" : ""}"></i>`).join("");
  $("q-texte").textContent = fr(x.q); $("q-aide-texte").textContent = fr(x.aide); $("q-aide").open = false;
  $("q-relire").innerHTML = x.relire.map((t, i) => `<label><input type="checkbox" data-i="${i}"${x.coches[i] ? " checked" : ""}><span>${esc(fr(t))}</span></label>`).join("");
  $("q-notes").value = x.notes; $("q-avant").disabled = n === 0; $("q-suivante").textContent = n === liste.length - 1 ? "Voir mon bilan" : "Question suivante";
  afficherReponse(); garder();
}
const COURT = 20000, LONG = 180000;
function commentaire(m) {
  const d = m.parole || m.duree, l = [`Vous avez répondu en ${enMots(d)}.`];
  if (m.parole === 0) return "Aucun son capté : vérifiez le micro choisi par votre navigateur, ou répondez avec le chronomètre seul.";
  if (m.pauses) l.push(`${m.pauses} silence${m.pauses > 1 ? "s" : ""} de plus de deux secondes${m.pauses > 2 ? " : posez votre plan en tête avant de parler" : ""}.`);
  if (d < COURT) l.push("C'est court : ajoutez un fait précis."); else if (d > LONG) l.push("C'est long : gardez un seul exemple.");
  return l.join(" ");
}
function afficherReponse() {
  const x = courante(), fait = !!x.mesure; $("q-reponse").hidden = !fait; $("q-micro").textContent = fait ? "Recommencer ma réponse" : "Répondre à voix haute";
  $("q-chrono").textContent = fait ? "Recommencer sans micro" : "Répondre sans micro"; $("q-temps").textContent = horloge(fait ? x.mesure.duree : 0); $("q-etat").textContent = "";
  if (!fait) return;
  $("q-mesure").textContent = fr(commentaire(x.mesure));
  const a = $("q-son"); a.hidden = !x.son; if (x.son) { a.src = x.son; a.load(); } else a.removeAttribute("src");
}
// Chrome n'écrit pas la durée dans ce qu'il enregistre : on va une fois au bout pour qu'il la calcule.
$("q-son").addEventListener("loadedmetadata", (e) => { const a = e.target; if (a.duration !== Infinity) return; a.addEventListener("durationchange", () => { a.currentTime = 0; }, { once: true }); a.currentTime = 1e7; });
$("q-relire").addEventListener("change", (e) => { courante().coches[e.target.dataset.i] = e.target.checked; garder(); });
$("q-notes").addEventListener("input", (e) => { courante().notes = e.target.value; garder(); });

let prise = null;
function enCours(on, micro) {
  $("salle").classList.toggle("parle", on); $("q-micro").hidden = $("q-chrono").hidden = on; $("q-fin").hidden = !on; $("q-niveau").hidden = !on || !micro;
  $("q-avant").disabled = on || n === 0; $("q-suivante").disabled = on; if (on) $("q-reponse").hidden = true;
}
async function commencer(avecMicro) {
  if (prise) return;
  taire(); let flux = null;
  if (avecMicro) {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { $("q-etat").textContent = "Ce navigateur ne sait pas enregistrer le son. Répondez avec le chronomètre seul."; return; }
    prise = { attente: true }; $("q-etat").textContent = "Autorisez le micro dans votre navigateur.";
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { prise = null; $("q-etat").textContent = e.name === "NotFoundError" ? "Aucun micro trouvé. Répondez avec le chronomètre seul." : "Le micro est refusé. Autorisez-le dans les réglages du navigateur, ou répondez avec le chronomètre seul."; $("q-chrono").focus(); return; }
  }
  const p = prise = { x: courante(), t0: performance.now(), niveaux: [], flux, morceaux: [] };
  if (flux) {
    p.enr = new MediaRecorder(flux); p.enr.ondataavailable = (e) => { if (e.data.size) p.morceaux.push(e.data); }; p.enr.start();
    const Ctx = window.AudioContext || window.webkitAudioContext; p.ctx = new Ctx(); const an = p.an = p.ctx.createAnalyser(); an.fftSize = 2048; p.ctx.createMediaStreamSource(flux).connect(an); p.tampon = new Float32Array(an.fftSize);
    flux.getAudioTracks()[0].addEventListener("ended", finir);
  }
  enCours(true, !!flux); $("q-etat").textContent = flux ? "Le micro écoute. Rien ne quitte cet appareil." : "Le chronomètre tourne."; $("q-fin").focus({ preventScroll: true });
  p.boucle = setInterval(() => {
    const t = performance.now() - p.t0; $("q-temps").textContent = horloge(t);
    if (p.an) { p.an.getFloatTimeDomainData(p.tampon); let s = 0; for (const v of p.tampon) s += v * v; const v = Math.sqrt(s / p.tampon.length); p.niveaux.push(v); $("q-niveau").firstElementChild.style.transform = `scaleX(${Math.min(1, v * 7)})`; }
    if (t > MAX) finir();
  }, PAS);
}
async function finir() {
  const p = prise; if (!p || p.attente || p.fini) return; p.fini = true;
  clearInterval(p.boucle); const duree = performance.now() - p.t0; let son = null;
  if (p.enr) {
    if (p.enr.state !== "inactive") await new Promise((ok) => { p.enr.addEventListener("stop", ok, { once: true }); p.enr.stop(); });
    // Le micro se coupe à la fin de chaque réponse, pas à la fin de la séance.
    p.flux.getTracks().forEach((t) => t.stop()); p.ctx.close().catch(() => {});
    if (p.morceaux.length) son = URL.createObjectURL(new Blob(p.morceaux, { type: p.enr.mimeType || "audio/webm" }));
  }
  prise = null; enCours(false);
  if (duree < 1500) { if (son) URL.revokeObjectURL(son); afficherReponse(); $("q-etat").textContent = "Réponse trop courte pour être gardée. Recommencez quand vous êtes prêt."; $("q-micro").focus({ preventScroll: true }); return; }
  if (p.x.son) URL.revokeObjectURL(p.x.son);
  p.x.son = son; p.x.coches = []; p.x.mesure = (p.niveaux.length ? rythme(p.niveaux, duree / p.niveaux.length) : null) || { duree, parole: null, pauses: 0 };
  // La durée se mesure : ce point-là se coche tout seul. Les autres, seule la personne peut les juger.
  if (p.x.type === "presentation") { const d = p.x.mesure.parole || duree; p.x.coches[0] = d >= 45000 && d <= 95000; }
  if (liste.includes(p.x)) { montrer(); $("q-reponse").focus({ preventScroll: true }); $("q-reponse").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "nearest" }); }
}
$("q-micro").addEventListener("click", () => commencer(true));
$("q-chrono").addEventListener("click", () => commencer(false));
$("q-fin").addEventListener("click", finir);
$("q-avant").addEventListener("click", () => { if (n) { n--; taire(); montrer(); versLe($("salle")); } });
$("q-suivante").addEventListener("click", () => { taire(); if (n < liste.length - 1) { n++; montrer(); versLe($("salle")); } else faireBilan(); });
function oublier() { for (const x of liste) if (x.son) URL.revokeObjectURL(x.son); }

/* ---------- la question lue à voix haute, seulement par une voix installée sur l'appareil ---------- */
// Certaines voix du navigateur envoient le texte à un service en ligne : on ne propose que les voix locales.
const voix = () => (window.speechSynthesis?.getVoices() || []).find((v) => v.localService && /^fr/i.test(v.lang));
const majVoix = () => { $("q-ecouter").hidden = !voix(); };
const taire = () => { try { speechSynthesis.cancel(); } catch {} $("q-son").pause(); };
majVoix(); window.speechSynthesis?.addEventListener?.("voiceschanged", majVoix);
$("q-ecouter").addEventListener("click", () => { const v = voix(); if (!v) return; taire(); const u = new SpeechSynthesisUtterance(courante().q.replace(/[«»]/g, "")); u.voice = v; u.lang = v.lang; speechSynthesis.speak(u); });

/* ---------- 3. le bilan ---------- */
const reprendre = (x) => !x.mesure || x.coches.filter(Boolean).length < x.relire.length;
function faireBilan() {
  const faites = liste.filter((x) => x.mesure).length, solides = liste.filter((x) => !reprendre(x)).length;
  $("b-phrase").textContent = !faites ? "Vous n'avez encore répondu à aucune question. Revenez à la première quand vous voulez."
    : solides === liste.length ? "Tous vos points de relecture sont cochés. Refaites-le une fois la veille, à voix haute."
    : `${faites} réponse${faites > 1 ? "s" : ""} sur ${liste.length}, dont ${solides} avec tous les points cochés. Les autres sont à reprendre.`;
  $("b-liste").innerHTML = liste.map((x, i) => `<li class="${reprendre(x) ? "a-reprendre" : "solide"}"><b>${esc(fr(x.q))}</b><span>${x.mesure ? `Réponse de ${enMots(x.mesure.parole || x.mesure.duree)}` : "Pas encore de réponse"}</span>${x.mesure ? `<ul>${x.relire.map((t, k) => `<li data-ok="${!!x.coches[k]}">${esc(fr(t))}<span class="sr-seul"> : ${x.coches[k] ? "oui" : "à reprendre"}</span></li>`).join("")}</ul>` : ""}${x.notes.trim() ? `<p class="b-notes">${esc(x.notes.trim())}</p>` : ""}<button type="button" class="b-aller" data-i="${i}">${x.mesure ? "Reprendre cette question" : "Répondre"}</button></li>`).join("");
  $("bilan").hidden = false; garder(); versLe($("bilan"));
}
$("b-liste").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (!b) return; n = Number(b.dataset.i); montrer(); versLe($("salle")); });
$("b-imprimer").addEventListener("click", () => window.print());
$("b-autre").addEventListener("click", () => { oublier(); liste = []; n = 0; preparee = ""; $("salle").hidden = $("bilan").hidden = true; $("i-offre").value = ""; $("i-metier").value = ""; dire(garder() ? "Collez une nouvelle offre. Votre CV est gardé dans cet onglet." : "Collez une nouvelle offre. Votre CV est gardé le temps de cette page."); versLe($("poste")); $("i-offre").focus({ preventScroll: true }); });
// Quitter la page coupe le micro et efface les enregistrements.
addEventListener("pagehide", () => { prise?.flux?.getTracks().forEach((t) => t.stop()); taire(); });

/* ---------- arrivée : depuis l'atelier (brouillon du même onglet) ou depuis une fiche métier ---------- */
(async () => {
  const voulu = new URLSearchParams(location.search).get("metier"), depuis = location.hash === "#atelier"; if (voulu || depuis) history.replaceState(null, "", location.pathname);
  const d = dansOnglet(CLE), b = dansOnglet("juste.atelier");
  if (voulu) { const m = METIERS.find((x) => ficheMetier(x) === voulu); if (m && await prendreMetier(m)) lancer(d); return; }
  // La séance de cet onglet revient, sauf si l'atelier apporte une autre offre depuis.
  if (d && !depuis && (d.offre || d.cv) && (!b?.offre || net(b.offre) === d.atelier)) {
    $("i-offre").value = d.offre || ""; $("i-metier").value = d.metier || ""; $("i-cv").value = d.cv || ""; if (d.cv) $("i-cv-bloc").open = true;
    if (d.ecran && d.preparee === net(d.offre)) lancer(d); else if (d.offre) dire("Votre offre est toujours là.");
    return;
  }
  if (!b?.offre && !b?.cv) return;
  $("i-offre").value = b.offre || ""; $("i-cv").value = b.cv || ""; if (b.cv) $("i-cv-bloc").open = true;
  if (depuis && b.offre) lancer(d); else dire(`Repris de l'atelier : ${[b.offre && "l'offre", b.cv && "votre CV"].filter(Boolean).join(" et ")}.`);
})();
