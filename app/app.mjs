// JusteCV — appli mobile (iPhone, iPad, Android). Même cœur que l'extension :
// le CV reste sur l'appareil, il est pseudonymisé avant envoi, les preuves sont vérifiées.
import { pseudonymize } from "./shared/privacy.mjs";
import { reviewCv, groundSourceSections } from "./shared/cv-review.mjs";
import { highlightHtml } from "./shared/highlight.mjs";
import { joinPdfItems } from "./shared/pdf-text.mjs";
import { parseIncomingJob, buildShareScript } from "./incoming.mjs";
import { alignScore } from "./shared/match-score.mjs";
import { juryHtml, buildQuestions, questionsHtml, collectAnswers, answersAsCvText, withTodos, stripTodos } from "./shared/jury-view.mjs";
import { countPlaceholders } from "./shared/jury-rules.mjs";
import { renderReferentiel } from "./shared/referentiel-view.mjs";
import { cvSearchTerms, libellesDe, rankOffers } from "./shared/job-fit.mjs";
import { codeDepartement, corseAPreciser, metiersEcrits, METIERS_MAX } from "./shared/recherche.mjs";
import { nomDuCv, memeNom, coordonneesDuCv } from "./identite.mjs";
import { offerSignals, offerSignalsHtml } from "./shared/offer-signals.mjs";

const SETTINGS = window.LARPEUR_APP || {};
const API = (SETTINGS.apiBase || "http://localhost:3000").replace(/\/$/, "");
const APP_URL = new URL(".", location.href).href;
const $ = (id) => document.getElementById(id);
// Un lien d'offre (reçu du serveur, d'un partage ou d'une ancienne analyse) n'est suivi que s'il est en http(s).
const lienSur = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- stockage local (peut être indisponible : navigation privée) ---------- */
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem("larpeur." + key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem("larpeur." + key, JSON.stringify(value)); return true; } catch { return false; } },
  del(key) { try { localStorage.removeItem("larpeur." + key); } catch {} }
};
const session = {
  get(key) { try { return JSON.parse(sessionStorage.getItem("larpeur." + key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem("larpeur." + key, JSON.stringify(value)); } catch {} },
  del(key) { try { sessionStorage.removeItem("larpeur." + key); } catch {} }
};

// `profile` : le CV enregistré ici. `auteur` : le CV dont vient le résultat affiché, même si l'autre a changé depuis.
const state = { profile: store.get("profile"), auteur: null, creds: store.get("creds"), me: null, result: null, job: null, analyzing: false, cvPending: false, matchFound: new Set() };

/* ---------- vues ---------- */
function show(name) {
  const vue = $("v-" + name), depuis = document.activeElement?.closest(".view");
  document.querySelectorAll(".view").forEach((v) => { v.hidden = v !== vue; });
  document.body.dataset.view = name;
  if (name !== "jobs" && history.state?.offres) history.replaceState(null, "");
  // Page rechargée, ou onglet vidé par le téléphone : cette marque ramène au résultat. Une nouvelle visite ne la porte pas.
  if ((name === "result") !== !!history.state?.resultat) { const { resultat, ...reste } = history.state || {}; history.replaceState(name === "result" ? { ...reste, resultat: state.result?.analysisId || 1 } : Object.keys(reste).length ? reste : null, ""); }
  if (name !== "setup") session.del("brouillon");
  $("go-profile").hidden = !profileReady() || name === "setup";
  // Une liste d'offres est encore là : l'analyse, son résultat et son échec y ramènent directement.
  const liste = jobs.offers.length > 0 && jobs.cv === (state.profile?.cv || "");
  for (const b of document.querySelectorAll('[data-go="offres"]')) b.hidden = !liste || (b.id === "retour-offres" && name !== "loading" && name !== "result");
  // Un seul bouton plein par écran d'erreur : réessayer, sinon revenir aux offres, sinon l'accueil.
  const encore = !$("err-encore").hidden;
  $("err-offres").className = "btn " + (encore ? "btn-ghost" : "btn-primary");
  $("err-accueil").className = "btn " + (liste || encore ? "btn-ghost" : "btn-primary");
  window.scrollTo({ top: 0, behavior: "instant" });
  // Le bouton touché vient de disparaître avec son écran : le curseur va au titre du nouveau, au lieu de se perdre en haut de la page.
  if (depuis && depuis !== vue) { const t = [...vue.querySelectorAll("[data-arrivee], h1, h2, h3")].find((x) => x.offsetParent); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
}
document.addEventListener("click", (event) => {
  const go = event.target.closest("[data-go]");
  if (!go) return;
  event.preventDefault();
  const target = go.dataset.go;
  if (target === "home") return profileReady() ? goHome() : openSetup();
  if (target === "guide") { renderGuide(); show("guide"); }
  if (target === "offres") return history.state?.analyse ? history.back() : rouvrirOffres(jobs.mode);
  if (target === "jobs") { if (!profileReady()) return openSetup(); openJobs(go.dataset.mode || jobs.mode); }
});
$("go-profile").addEventListener("click", () => openSetup());

function toast(text, duree = 2200) {
  const t = $("toast"); t.textContent = text; t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, duree);
}

/* ---------- accès au serveur ---------- */
async function ensureAccess() {
  if (state.creds?.token && state.creds.base === API) return;
  const r = await fetch(API + "/api/device", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || "Inscription impossible"), { status: r.status, data });
  state.creds = { base: API, uid: data.uid, token: data.token };
  store.set("creds", state.creds);
}
async function api(path, body, retried = false) {
  await ensureAccess();
  let r;
  try {
    r = await fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.creds.token },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout ? AbortSignal.timeout(110_000) : undefined
    });
  } catch { throw Object.assign(new Error("Serveur injoignable. Vérifiez votre connexion."), { status: 0 }); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !retried) { state.creds = null; store.del("creds"); return api(path, body, true); }
  if (r.status === 401) data.error = "L'accès à l'analyse n'a pas pu être rétabli. Rechargez la page, puis réessayez.";
  if (!r.ok) throw Object.assign(new Error(data.error || "Erreur serveur"), { status: r.status, data });
  return data;
}
async function refreshMe() {
  try { state.me = await api("/api/me"); renderQuota(); } catch {}
}
function quotaText() {
  const m = state.me; if (!m) return "";
  if (m.premium) { const left = m.remaining ?? 0; return `Premium : ${left} analyse${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""} sur 30 jours`; }
  const n = m.remaining ?? 0;
  return n > 0 ? `${n} analyse${n > 1 ? "s" : ""} gratuite${n > 1 ? "s" : ""} restante${n > 1 ? "s" : ""}` : "Quota gratuit utilisé, il se renouvelle automatiquement";
}
function renderQuota() {
  const text = quotaText();
  $("home-quota").textContent = text; $("result-quota").textContent = text;
  const pill = $("quota-pill");
  if (state.me && !state.me.premium) { pill.hidden = false; pill.textContent = `${state.me.remaining ?? 0} restante${(state.me.remaining ?? 0) > 1 ? "s" : ""}`; }
  else pill.hidden = true;
}

/* ---------- profil ---------- */
const auteur = () => state.auteur || state.profile || {};
/** Le texte tel qu'il part : sans le nom, même quand la personne n'a pas rempli ses coordonnées. Un nom seulement deviné est retiré en
    entier, jamais mot à mot : pris à tort, un titre de poste n'efface pas ses mots partout dans le CV. */
function masquer(texte, p) {
  const nom = p.name?.trim() ? "" : nomDuCv(p.cv);
  if (!nom) return pseudonymize(texte, p);
  // « Nom : … », « Prénom : … » : la personne l'a écrit elle-même, chaque partie est retirée partout.
  if (/^\s*(?:pr[ée])?nom[^:\n]{0,20}:/imu.test(p.cv)) return pseudonymize(texte, { ...p, name: nom });
  return pseudonymize(texte.replace(new RegExp(nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"), "giu"), "[retiré]"), p);
}
const serre = (t) => String(t || "").replace(/\s+/g, " ").trim();
/** Le CV confié par l'atelier, s'il attend encore une décision : celui déjà enregistré ici n'en demande pas. */
function cvRecu() {
  const recu = session.get("cvDraft"), cv = typeof recu === "string" ? recu.trim().slice(0, 12000) : "";
  if (cv && serre(cv) !== serre(state.profile?.cv)) return cv;
  session.del("cvDraft"); return "";
}
// L'offre qui attend un CV : aussi en mémoire, au cas où le navigateur refuse de la garder.
let enAttente = null, offreRefusee = null;
const attendue = () => enAttente || session.get("pendingJob");
const mettreEnAttente = (job) => { enAttente = job; session.set("pendingJob", job); };
/** Le CV est choisi : l'offre qui l'attendait part, sinon retour à l'accueil. */
function poursuivre(mot) {
  const job = attendue(); enAttente = null; session.del("pendingJob"); session.del("cvDraft");
  if (job) return runAnalysis(job);
  goHome(); if (offreRefusee) { direOffreRefusee(offreRefusee); offreRefusee = null; } if (mot) toast(mot);
}
/** Le profil change : un ancien résultat garde le CV dont il vient, avec les coordonnées à jour s'il s'agit de la même personne. */
function suivreProfil(avant, apres) {
  const suivi = (a) => (serre(a.cv) === serre(apres.cv) || memeNom(a.name, apres.name) ? { ...apres, cv: a.cv } : a);
  if (state.auteur) state.auteur = suivi(state.auteur);
  if (state.prete) state.prete.auteur = suivi(state.prete.auteur);
  const last = store.get("last"), de = last?.auteur || avant;
  if (last?.result && de?.cv) store.set("last", { ...last, auteur: suivi(de) });
}
function profileReady(profile = state.profile) {
  return !!profile?.cv && profile.cv.trim().length >= 80 && !reviewCv(profile.cv).incomplete;
}
const SECTIONS = {
  exp: /(exp[ée]rience|emploi|poste|stage|alternance|mission|job|vendeu|serveu|employ)/i,
  form: /(formation|dipl[ôo]me|bts|bac|licence|bachelor|master|cap|but|dut|[ée]cole|lyc[ée]e|universit)/i,
  comp: /(comp[ée]tence|skills|outils|logiciel|excel|word|ma[iî]trise|savoir)/i,
  lang: /(langue|anglais|espagnol|allemand|italien|fran[çc]ais|english|b1|b2|c1|toeic)/i
};
function updateQuality() {
  const cv = $("cv").value.trim(), len = cv.length;
  $("chars").textContent = String(len);
  const found = Object.fromEntries(Object.entries(SECTIONS).map(([k, re]) => [k, re.test(cv)]));
  document.querySelectorAll("[data-check]").forEach((el) => el.classList.toggle("ok", found[el.dataset.check]));
  const lenScore = len < 80 ? len / 80 * 15 : len < 400 ? 15 + (len - 80) / 320 * 25 : len <= 6000 ? 40 : len <= 12000 ? 35 : 15;
  const quality = Math.round(Math.min(100, lenScore + Object.values(found).filter(Boolean).length * 15));
  $("meter").style.width = quality + "%";
  $("meter").dataset.level = quality >= 75 ? "good" : quality >= 45 ? "mid" : "low";
  document.querySelector('[data-step="cv"]').classList.toggle("done", len >= 80 && found.exp && found.form);
  document.querySelector('[data-step="contact"]').classList.toggle("done", $("name").value.trim().length >= 3);
}
const CHAMPS = ["name", "city", "email", "phone", "cv"];
CHAMPS.forEach((id) => $(id).addEventListener("input", () => { updateQuality(); garderBrouillon(); }));
/** La saisie en cours reste dans l'onglet jusqu'à l'enregistrement ou jusqu'à ce qu'on quitte l'écran. `sur` : ce que l'écran montrait au départ. */
let sur = "";
const saisie = () => Object.fromEntries(CHAMPS.map((id) => [id, $(id).value]));
function garderBrouillon() { session.set("brouillon", { sur, saisie: saisie() }); }

function openSetup() {
  const garde = state.profile || {}, recu = cvRecu(), pending = attendue(), choix = !!recu && profileReady();
  // Un CV au nom de quelqu'un d'autre n'hérite pas des coordonnées enregistrées : elles servent à masquer l'identité avant l'envoi.
  const lu = coordonneesDuCv(recu), autre = !!recu && !!lu.name && !memeNom(lu.name, garde.name);
  const p = !recu ? garde : autre ? { ...lu, cv: recu } : { ...garde, cv: recu };
  for (const id of ["name", "city", "email", "phone", "cv"]) $(id).value = p[id] || "";
  $("setup-choix").hidden = !choix; $("setup-geste").hidden = choix;
  if (choix) {
    // Deux versions du CV d'une même personne commencent pareil : on montre alors une ligne qui les distingue.
    const lignes = (t) => t.split("\n").map(serre).filter(Boolean), cite = (t) => `«\u00a0${esc(t.length > 60 ? t.slice(0, 60).trim() + "…" : t)}\u00a0»`;
    const ligne = (a, b) => { const la = lignes(b), seules = lignes(a).filter((l) => !la.includes(l)), n = seules.length, tete = `${cite(lignes(a)[0])}, ${a.trim().length.toLocaleString("fr-FR")} caractères`;
      return lignes(a)[0] !== la[0] || !n ? tete : `${tete}, dont ${n} ligne${n > 1 ? "s" : ""} que l'autre n'a pas${n > 1 ? ", comme " : ", "}${cite(seules[0])}`; };
    $("setup-choix-texte").innerHTML = `<b>Le CV venu de l'atelier n'est pas celui enregistré ici.</b> Rien n'est encore parti.<br><b>Atelier\u00a0:</b> ${ligne(recu, garde.cv)}. Affiché plus bas, il remplacera l'autre si vous l'analysez.<br><b>Enregistré ici\u00a0:</b> ${ligne(garde.cv, recu)}.`;
    $("setup-garder").textContent = pending ? "Analyser le CV enregistré ici" : "Garder le CV enregistré ici";
  }
  $("setup-pending").hidden = !pending;
  if (pending) $("setup-pending").innerHTML = `<b>Offre reçue :</b> ${esc(pending.title || "offre d'emploi")}. ${choix ? "Choisissez le CV à lui comparer." : profileReady() ? "Vérifiez votre CV, l'analyse démarre juste après." : "Ajoutez votre CV, l'analyse démarre juste après."}`;
  $("setup-title").textContent = choix ? "Quel CV analyser ?" : profileReady() ? "Votre CV" : "Ajoutez votre CV une fois.";
  $("save").textContent = choix ? (pending ? "Analyser le CV de l'atelier" : "Enregistrer le CV de l'atelier") : pending ? "Enregistrer et analyser l'offre" : profileReady() ? "Enregistrer les modifications" : "Enregistrer mon CV";
  $("setup-status").textContent = choix && lu.name && autre ? `Coordonnées reprises du CV affiché, au nom de ${lu.name}. Vérifiez-les.` : ""; $("setup-status").dataset.tone = "";
  proposerNom();
  const b = session.get("brouillon"); sur = signe(JSON.stringify(saisie()));
  if (b?.sur === sur && b.saisie) {
    for (const id of CHAMPS) $(id).value = b.saisie[id] || "";
    nomVide = !$("name").value.trim();
    $("setup-status").textContent = "Votre saisie est revenue. Elle n'est pas encore enregistrée."; $("setup-status").dataset.tone = "";
  }
  updateQuality();
  show("setup");
}
/** Le nom en tête du CV remplit le champ resté vide : c'est lui qu'on masque avant l'envoi. Vidé à la main, il n'est plus proposé. */
let nomVide = false;
$("name").addEventListener("input", () => { nomVide = !$("name").value.trim(); });
function proposerNom() { if (!$("name").value.trim() && !nomVide) $("name").value = nomDuCv($("cv").value); }
$("cv").addEventListener("change", () => { proposerNom(); updateQuality(); garderBrouillon(); });
$("setup-garder").addEventListener("click", () => poursuivre("Votre CV enregistré n'a pas changé"));

let pdfjs = null;
// pdf.js utilise Promise.withResolvers (Safari 17.4) et Promise.try (Safari 18.2).
// Sur un iPhone ou un iPad plus ancien, on les ajoute et on lit le PDF sans
// processus séparé (un CV fait au plus 6 pages : c'est rapide).
export function polyfillPromises() {
  let added = false;
  if (typeof Promise.withResolvers !== "function") {
    added = true;
    Promise.withResolvers = function withResolvers() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
  }
  if (typeof Promise.try !== "function") {
    added = true;
    Promise.try = function tryCall(fn, ...args) { return new Promise((resolve) => resolve(fn(...args))); };
  }
  return added;
}
async function loadPdfjs() {
  const legacy = polyfillPromises();
  const lib = await import("./vendor/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdf.worker.min.mjs", location.href).href;
  if (legacy) globalThis.pdfjsWorker = await import("./vendor/pdf.worker.min.mjs");
  return lib;
}
async function readFile(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Le fichier dépasse 25 Mo.");
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    if (!pdfjs) pdfjs = await loadPdfjs();
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    try {
      if (doc.numPages > 6) throw new Error(`Ce PDF contient ${doc.numPages} pages. Gardez les 6 premières au maximum.`);
      let out = "";
      for (let i = 1; i <= doc.numPages; i++) {
        $("setup-status").textContent = `Lecture du PDF… page ${i}/${doc.numPages}`;
        const page = await doc.getPage(i);
        out += joinPdfItems((await page.getTextContent()).items) + "\n\n";
      }
      if (out.replace(/\s/g, "").length < 80) throw new Error("Ce PDF semble scanné (image). Collez plutôt le texte de votre CV, ou importez-le depuis un ordinateur avec l'extension.");
      return out;
    } finally { await doc.destroy(); }
  }
  if (name.endsWith(".docx")) {
    if (!window.mammoth) await new Promise((ok, non) => { const sc = document.createElement("script"); sc.src = "vendor/mammoth.browser.min.js"; sc.onload = ok; sc.onerror = () => non(new Error("Lecteur Word indisponible. Vérifiez votre connexion, puis réessayez.")); document.head.append(sc); });
    return (await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  }
  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) return await file.text();
  throw new Error("Format non pris en charge. Utilisez un PDF, un fichier Word (.docx) ou du texte.");
}
$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  if (!file) return;
  $("drop").classList.add("reading"); $("save").disabled = true;
  $("setup-status").textContent = "Lecture du fichier…"; $("setup-status").dataset.tone = "busy";
  try {
    const text = (await readFile(file)).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (text.length < 80) throw new Error("Le texte récupéré est trop court. Collez le texte à la main.");
    $("cv").value = text; proposerNom(); updateQuality(); garderBrouillon();
    $("setup-status").textContent = "CV lu. Vérifiez le texte, puis enregistrez."; $("setup-status").dataset.tone = "ok";
  } catch (e) {
    $("setup-status").textContent = e.message || "Impossible de lire ce fichier."; $("setup-status").dataset.tone = "error";
  } finally { $("drop").classList.remove("reading"); $("save").disabled = false; $("file").value = ""; }
});

$("save").addEventListener("click", () => {
  const profile = Object.fromEntries(["name", "city", "email", "phone", "cv"].map((id) => [id, $(id).value.trim()]));
  if (profile.cv.length < 80) { $("setup-status").textContent = "Le CV est trop court : ajoutez vos expériences, formations et compétences."; $("setup-status").dataset.tone = "error"; return; }
  if (profile.cv.length > 12000) { $("setup-status").textContent = "Le CV dépasse 12 000 caractères : condensez-le."; $("setup-status").dataset.tone = "error"; return; }
  const review = reviewCv(profile.cv);
  if (review.incomplete) { $("setup-status").textContent = review.message; $("setup-status").dataset.tone = "error"; return; }
  if (!store.set("profile", profile)) { $("setup-status").textContent = "Impossible d'enregistrer sur cet appareil (navigation privée ?)."; $("setup-status").dataset.tone = "error"; return; }
  const avant = state.profile; state.profile = profile; suivreProfil(avant, profile);
  poursuivre("CV enregistré");
});

/* ---------- accueil ---------- */
function goHome() {
  const first = (state.profile?.name || "").split(/\s+/)[0];
  $("home-hello").textContent = first ? `Bonjour ${first}` : "Bonjour";
  $("last-result").hidden = !store.get("last")?.result;
  direReprise(); show("home"); renderQuota(); refreshMe();
}
/** Une analyse lancée qui n'est pas revenue (page rechargée, réseau coupé) : son offre reste dans l'onglet. Rien ne repart sans un geste. */
function direReprise() {
  const job = state.analyzing ? null : session.get("interrompue");
  $("reprise").hidden = !job; if (job) $("reprise-texte").innerHTML = `<b>Analyse interrompue\u00a0:</b> ${esc(nomOffre(job))}. La reprendre peut compter comme une nouvelle analyse.`;
}
$("reprise-oui").addEventListener("click", () => { const job = session.get("interrompue"); if (job) runAnalysis(job); });
$("reprise-non").addEventListener("click", () => { session.del("interrompue"); direReprise(); $("home-hello").nextElementSibling.focus({ preventScroll: true }); });
$("paste").value = session.get("collee") || "";
$("paste").addEventListener("input", () => session.set("collee", $("paste").value.slice(0, 30000)));
$("analyze-paste").addEventListener("click", () => {
  const text = $("paste").value.trim();
  if (text.length < 150) { $("paste-status").textContent = "Collez l'offre complète : au moins quelques lignes de description."; $("paste-status").dataset.tone = "error"; return; }
  $("paste-status").textContent = ""; session.del("collee");
  runAnalysis({ title: text.split("\n")[0].slice(0, 120), company: "", location: "", text: text.slice(0, 30000), host: "texte collé", url: "" });
});
$("last-result").addEventListener("click", () => {
  // Une analyse arrivée pendant que vous étiez ailleurs : on l'ouvre telle quelle, son CV finit de se préparer.
  if (state.prete) { poserResultat(state.prete); return show("result"); }
  if (state.cvPending && state.result) return show("result");
  const last = store.get("last"); if (!last?.result) return;
  state.result = last.result; state.job = last.job; state.auteur = last.auteur || state.profile; state.cle = state.job ? empreinte(state.job, masquer(auteur().cv, auteur())) : null;
  renderResult(state.result, state.job); show("result");
  // Page rechargée avant la fin : le serveur garde la suite une demi-heure, on va la chercher au lieu de refaire l'analyse.
  const d = state.result, id = d.analysisId && !expiree(d) ? d.analysisId : "";
  if (!d.cv_adapte) { if (id) loadAdaptedCv(id, d); else setCvPending(false, "Il n'avait pas été terminé. Relancez l'analyse de cette offre."); }
  if (!d.jury && !d.juryState) { if (id) loadJury(id, d); else { d.juryState = "missing"; renderJury(d); } }
  if (!d.second) { if (id) loadSecond(id, d); else if (d.jury) { d.secondState = "error"; renderJury(d); } }
});

/* ---------- offres France Travail ---------- */
// `rev` : une révision par recherche. Une réponse qui n'est plus la dernière attendue est ignorée, bonne ou mauvaise.
// `place` : l'offre ouverte et l'endroit de la page, pour y revenir. `suite` : l'écran où en est l'analyse lancée depuis la liste.
const jobs = { mode: "cv", offers: [], shown: 0, busy: false, rev: 0, cv: null, place: null, suite: "" };
/** Ce qui est écrit dans les champs, onglet par onglet : gardé pendant la visite, sans rien envoyer. */
const garderSaisie = () => session.set("saisies", { ...session.get("saisies"), [jobs.mode]: { terms: $("jobs-terms").value, dep: $("jobs-dep").value } });
const attendre = (oui) => { jobs.busy = oui; $("jobs-search").disabled = oui; $("jobs-search").textContent = oui ? "Recherche en cours…" : "Chercher des offres"; };
const JOBS_PAGE = 10;
function setJobsMode(mode) {
  mode = mode === "cible" ? "cible" : "cv";
  history.replaceState({ offres: mode }, "");
  const texteCv = state.profile?.cv || "", arrivee = jobs.cv === null;
  if (mode === jobs.mode && texteCv === jobs.cv) return; // on revient au même onglet : saisie, attente et offres restent
  jobs.mode = mode; jobs.cv = texteCv; jobs.rev++; jobs.offers = []; jobs.place = null; attendre(false);
  const saved = store.get("jobs") || {}, saisie = session.get("saisies")?.[mode];
  for (const b of document.querySelectorAll("[data-jobs-mode]")) { const on = b.dataset.jobsMode === jobs.mode; b.setAttribute("aria-selected", String(on)); b.classList.toggle("active", on); }
  const cv = jobs.mode === "cv";
  $("jobs-terms-label").textContent = cv ? "Métiers tirés de votre CV" : "Les métiers que vous visez";
  $("jobs-terms-help").textContent = cv ? "Séparés par des virgules, trois au plus. Modifiez-les si besoin." : "Par exemple : chef d'équipe logistique. Juste montre ce que votre CV a déjà, et ce qu'il vous manque pour y arriver.";
  $("jobs-terms").placeholder = cv ? "Vendeuse, assistante logistique" : "Chef d'équipe logistique";
  $("jobs-terms").value = saisie?.terms ?? (cv ? (saved.cvTerms || cvSearchTerms(texteCv).join(", ")) : (saved.cible || ""));
  $("jobs-dep").value = saisie?.dep ?? (saved.dep || "");
  corriger(); $("jobs-list").innerHTML = ""; $("jobs-status").textContent = ""; $("jobs-more").hidden = true;
  if (arrivee) relireListe();
}
/** Saisie refusée : rien ne part, la liste déjà affichée reste. Le message se place sous le champ à corriger, qui prend le curseur ; ou le groupe de boutons `choix`, s'il y en a un. */
function refuser(id, message, choix) {
  corriger();
  const champ = $(id), dit = $("jobs-erreur");
  champ.closest("label").after(dit); dit.textContent = message; dit.hidden = false;
  champ.setAttribute("aria-invalid", "true");
  if (choix) choix.hidden = false;
  (choix || champ).focus();
}
// Le pavé numérique d'un téléphone n'a ni A ni B : 2A et 2B se choisissent.
$("jobs-corse").addEventListener("click", (event) => {
  const b = event.target.closest("[data-dep]"); if (!b) return;
  $("jobs-dep").value = b.dataset.dep; garderSaisie(); corriger();
  $("jobs-search").focus(); $("jobs-search").click();   // la recherche était déjà demandée : elle repart avec ce choix
});
function corriger() { $("jobs-erreur").hidden = $("jobs-corse").hidden = true; for (const c of $("jobs-form").querySelectorAll("[aria-invalid]")) c.removeAttribute("aria-invalid"); }

/* La liste reçue reste dans l'onglet (jamais sur le serveur) : ouvrir une autre page puis revenir ne relance pas la recherche. */
const LISTE_HEURES = 6;
function garderListe() {
  if (jobs.cv === null) return;   // écran des offres pas encore ouvert : on garde ce qui l'était
  session.del("liste");
  if (jobs.busy || !jobs.offers.length) return;
  noterPlace();
  session.set("liste", { mode: jobs.mode, cv: signe(jobs.cv), offers: jobs.offers, shown: jobs.shown, message: $("jobs-status").textContent, place: jobs.place, at: Date.now() });
}
function relireListe() {
  const g = session.get("liste");
  if (!g || g.mode !== jobs.mode || g.cv !== signe(jobs.cv) || !Array.isArray(g.offers) || Date.now() - g.at > LISTE_HEURES * 3600000) return;
  jobs.offers = g.offers; jobs.shown = 0; jobs.place = g.place;
  do renderJobs(); while (jobs.shown < Math.min(g.shown, jobs.offers.length));
  $("jobs-status").textContent = g.message;
}
const boutonsOffres = () => [...$("jobs-list").querySelectorAll("[data-job]")];
/** Où en est la lecture : la hauteur, et la dernière offre qui a eu le curseur. */
function noterPlace(bouton = document.activeElement) {
  if (document.body.dataset.view !== "jobs") return;
  const carte = bouton?.closest?.(".job-card"), ou = carte ? { i: [...carte.parentNode.children].indexOf(carte), lien: bouton.matches("a") } : { i: jobs.place?.i ?? -1, lien: !!jobs.place?.lien };
  jobs.place = { y: scrollY, ...ou };
}
$("jobs-list").addEventListener("focusin", (event) => noterPlace(event.target));
/** Retour à la liste telle qu'on l'a laissée : mêmes offres, même endroit, même offre. Aucune recherche. */
function rouvrirOffres(mode) {
  openJobs(mode);
  const p = jobs.place; if (!p || !jobs.offers.length) return;
  window.scrollTo({ top: p.y, behavior: "instant" });
  const b = boutonsOffres()[p.i]; (p.lien ? b?.parentNode.querySelector("a") : b)?.focus({ preventScroll: true });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") garderListe(); });
addEventListener("pagehide", garderListe);
// Précédent et Suivant du navigateur : la liste, puis l'analyse ouverte depuis elle, là où elle en est.
addEventListener("popstate", ({ state: e }) => {
  if (e?.offres) return profileReady() ? rouvrirOffres(e.offres) : openSetup();
  if (e?.analyse && jobs.suite) return show(jobs.suite);
  if (!location.hash && ["jobs", "loading", "result", "error"].includes(document.body.dataset.view)) goHome();
});
function openJobs(mode) { setJobsMode(mode); show("jobs"); }
for (const id of ["jobs-terms", "jobs-dep"]) $(id).addEventListener("input", () => { garderSaisie(); corriger(); });
document.querySelector(".seg").addEventListener("click", (event) => { const b = event.target.closest("[data-jobs-mode]"); if (b) setJobsMode(b.dataset.jobsMode); });
const fitClass = (s) => (s >= 50 ? "fit-high" : s >= 25 ? "fit-mid" : "fit-low");
const shortDate = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }); };
function jobCard(o, i) {
  const f = o.fit; const cible = jobs.mode === "cible";
  const meta = [o.contract, o.duration, o.experience, o.date ? `publiée le ${shortDate(o.date)}` : ""].filter(Boolean).map(esc).join(", ");
  const chips = (list, cls) => list.map((t) => `<span class="${cls}">${esc(t)}</span>`).join("");
  return `<li class="card job-card">
    <div class="jc-head"><div class="jc-title"><h3>${esc(o.title)}</h3><p class="muted small">${[o.company, o.location].filter(Boolean).map(esc).join(", ")}</p></div>
    <span class="jc-fit ${fitClass(f.score)}">${esc(f.level)}</span></div>
    ${f.score === null ? "" : `<div class="jc-bar" role="img" aria-label="Proximité avec votre CV : ${f.score} sur 100"><i style="width:${Math.max(4, f.score)}%"></i></div>`}
    ${meta ? `<p class="jc-meta">${meta}</p>` : ""}${o.salary ? `<p class="jc-meta">${esc(o.salary)}</p>` : ""}
    ${f.common.length ? `<p class="jc-label">Déjà dans votre CV</p><div class="jc-chips">${chips(f.common, "jc-ok")}</div>` : ""}
    ${f.missing.length ? `<p class="jc-label">${cible ? "Pour y arriver" : "À acquérir ou à préciser"}</p><div class="jc-chips">${chips(f.missing.slice(0, cible ? 8 : 5), "jc-gap")}</div>` : ""}
    ${f.bonus.length ? `<p class="jc-label">Apprécié, pas exigé</p><div class="jc-chips">${chips(f.bonus.slice(0, 4), "jc-plus")}</div>` : ""}
    <div class="jc-actions"><button type="button" class="btn btn-primary btn-sm" data-job="${i}">Analyser</button>${lienSur(o.url) ? `<a class="btn btn-ghost btn-sm" href="${esc(lienSur(o.url))}" target="_blank" rel="noopener noreferrer">Voir l'offre</a>` : ""}</div>
  </li>`;
}
function renderJobs() {
  const next = jobs.offers.slice(jobs.shown, jobs.shown + JOBS_PAGE);
  $("jobs-list").insertAdjacentHTML("beforeend", next.map((o, k) => jobCard(o, jobs.shown + k)).join(""));
  jobs.shown += next.length;
  $("jobs-more").hidden = jobs.shown >= jobs.offers.length;
}
// Le bouton disparaît ou descend : le curseur va à la première des offres ajoutées.
$("jobs-more").addEventListener("click", () => { const i = jobs.shown; renderJobs(); boutonsOffres()[i]?.focus({ preventScroll: true }); });
$("jobs-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (jobs.busy) return;
  const terms = metiersEcrits($("jobs-terms").value), dep = codeDepartement($("jobs-dep").value);
  if (!terms.length) return refuser("jobs-terms", jobs.mode === "cv" ? "Indiquez au moins un métier." : "Indiquez le métier que vous visez.");
  if (terms.length > METIERS_MAX) return refuser("jobs-terms", `Trois métiers au plus par recherche, et vous en avez écrit ${terms.length}. Gardez les trois qui comptent le plus.`);
  if (corseAPreciser($("jobs-dep").value)) return refuser("jobs-dep", "La Corse compte deux départements. Choisissez le vôtre.", $("jobs-corse"));
  if (dep === null) return refuser("jobs-dep", `« ${$("jobs-dep").value.trim()} » ne correspond à aucun département. Écrivez un numéro (54), un code postal (54000), ou laissez vide pour toute la France.`);
  const rev = ++jobs.rev;
  corriger();
  garderSaisie();
  const saved = store.get("jobs") || {};
  store.set("jobs", { ...saved, dep: $("jobs-dep").value.trim(), ...(jobs.mode === "cv" ? { cvTerms: terms.join(", ") } : { cible: terms.join(", ") }) });
  attendre(true);
  $("jobs-status").textContent = ""; jobs.offers = []; jobs.place = null; $("jobs-list").innerHTML = ""; $("jobs-more").hidden = true;
  try {
    const data = await api(`/api/jobs?q=${encodeURIComponent(terms.join(","))}&dep=${encodeURIComponent(dep)}`);
    if (rev !== jobs.rev) return;
    jobs.offers = rankOffers(state.profile?.cv || "", data.offers || []); jobs.shown = 0;
    // Le serveur n'a pas repris le département demandé : on le dit, au lieu d'annoncer un filtre qui n'a pas eu lieu.
    const where = data.departement ? ` dans le ${data.departement}` : ` en France${dep ? ` (le département ${dep} n'a pas été pris en compte)` : ""}`;
    $("jobs-status").textContent = jobs.offers.length ? `${jobs.offers.length} offre${jobs.offers.length > 1 ? "s" : ""}${where}, de la plus proche à la moins proche de votre CV. La proximité est une estimation rapide sur les mots : l'analyse donne le vrai score.` : `Aucune offre trouvée${where}. Essayez un autre métier ou un autre département.`;
    renderJobs();
  } catch (e) {
    if (rev === jobs.rev) $("jobs-status").textContent = e.data?.code === "jobs_unconfigured" ? "La recherche d'offres n'est pas encore activée : le serveur a besoin de ses identifiants France Travail." : e.message;
  } finally { if (rev === jobs.rev) attendre(false); }
});
$("jobs-list").addEventListener("click", (event) => {
  const b = event.target.closest("[data-job]"); if (!b) return;
  const o = jobs.offers[Number(b.dataset.job)]; if (!o) return;
  const text = [o.text, o.skills?.length ? `Compétences demandées :\n${libellesDe(o.skills).map((x) => `- ${x}`).join("\n")}` : "", o.experience ? `Expérience : ${o.experience}.` : ""].filter(Boolean).join("\n\n");
  noterPlace(b);
  runAnalysis({ title: o.title, company: o.company, location: o.location, text, host: o.host || "francetravail.fr", url: o.url }, true);
});

/* ---------- analyse ---------- */
let stepTimer;
function playSteps() {
  const items = [...$("steps").children]; let i = 0;
  items.forEach((li) => (li.className = "")); items[0].className = "doing";
  clearInterval(stepTimer);
  stepTimer = setInterval(() => { if (i < items.length - 1) { items[i].className = "done"; items[++i].className = "doing"; } }, 2200);
}
/* Même offre, même CV : on rend le résultat déjà obtenu, sans rappeler le serveur ni entamer le quota. */
const DEJA_MAX = 8, DEJA_JOURS = 7;
function signe(t) {
  let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + "-" + t.length.toString(36);
}
const empreinte = (job, cv) => signe([job.juryOnly ? "jury" : "", job.title, job.text, cv].join("\u0001").toLowerCase().replace(/\s+/g, " ").trim());
function dejaLire(cle) {
  const e = (store.get("deja") || []).find((x) => x.cle === cle);
  if (!e || Date.now() - e.at > DEJA_JOURS * 86400000) return null;
  const r = e.result; return r && (r.cv_adapte || (r.mode === "jury" && r.jury)) ? e : null;
}
function dejaNoter(cle, result, job) {
  if (!cle || !result) return;
  let liste = [{ cle, result, job, at: Date.now() }, ...(store.get("deja") || []).filter((x) => x.cle !== cle)].slice(0, DEJA_MAX);
  while (liste.length && !store.set("deja", liste)) liste = liste.slice(0, -1);   // stockage plein : on garde les plus récents
}
const memeOffre = (a, b) => ["title", "company", "url", "text"].every((k) => (a?.[k] || "") === (b?.[k] || ""));
const nomOffre = (job) => [job.title, job.company].filter(Boolean).join(", ");
/** Le résultat prend place à l'écran ; ce que le serveur prépare encore (CV, jury) arrive ensuite. */
function poserResultat({ data, job, cle, pendingCv, auteur: de }) {
  state.prete = null; state.result = data; state.job = job; state.cle = cle; state.auteur = de;
  renderResult(data, job);
  if (pendingCv) { loadAdaptedCv(pendingCv, data); if (!data.jury) loadJury(pendingCv, data); loadSecond(pendingCv, data); }
}
/** `liste` : l'offre vient de la liste. L'écran d'analyse prend alors son propre pas dans l'historique : Précédent rend la liste. */
async function runAnalysis(job, liste = false) {
  const entrer = (vue) => { if (liste && !history.state?.analyse) history.pushState({ analyse: 1 }, ""); if (liste) jobs.suite = vue; show(vue); };
  // Sans offre (job absent) : le jury juge le CV contre les attentes habituelles du métier.
  if (!job) job = { title: "Mon CV, sans offre", company: "", location: "", text: "", host: "", url: "", juryOnly: true };
  if (state.analyzing) {
    // Une seule analyse à la fois. La même offre rouvre l'attente ; pour une autre, on le dit au lieu de ne rien faire.
    if (memeOffre(job, state.enCours)) return entrer("loading");
    return toast(`Une analyse est déjà en cours : ${nomOffre(state.enCours)}. Attendez sa réponse pour lancer la suivante.`, 5000);
  }
  if (!profileReady()) { if (!job.juryOnly) mettreEnAttente(job); return openSetup(); }
  // Arrivée pendant que vous étiez ailleurs, ou CV encore en préparation : on rouvre ce résultat, sans rappeler le serveur.
  const de = state.profile, cv = masquer(de.cv, de), cle = empreinte(job, cv);
  if (state.prete?.cle === cle) { poserResultat({ ...state.prete, job }); return entrer("result"); }
  if (state.cvPending && state.result && state.cle === cle) { state.job = job; renderResult(state.result, job); return entrer("result"); }
  state.analyzing = true; state.job = state.enCours = job; session.set("interrompue", job);
  $("loading-job").textContent = job.juryOnly ? "Le jury lit votre CV…" : job.title ? job.title : "Lecture de l'offre…";
  entrer("loading"); playSteps();
  // La personne est partie voir autre chose avant la réponse : on ne lui change pas d'écran, on la prévient.
  const partie = () => document.body.dataset.view !== "loading";
  try {
    const deja = dejaLire(cle);
    if (deja) {
      state.result = deja.result; state.cle = cle; state.auteur = de;
      store.set("last", { result: deja.result, job, at: Date.now(), auteur: de }); session.del("interrompue");
      renderResult(deja.result, job); entrer("result"); renderQuota();
      toast("Déjà analysée : résultat retrouvé, sans toucher à votre quota");
      return;
    }
    const data = await api("/api/analyze", job.juryOnly ? { cv, progressive: true, mode: "jury" } : { cv, progressive: true, job: { title: job.title, company: job.company, location: job.location, text: job.text, host: job.host } });
    const pendingCv = data.cvPending; delete data.cvPending;
    if (pendingCv) { data.analysisId = pendingCv; data.analysisAt = Date.now(); }
    state.me = { remaining: data.remaining, premium: data.premium, resetAt: data.resetAt };
    store.set("last", { result: data, job, at: Date.now(), auteur: de });
    dejaNoter(cle, data, job); session.del("interrompue");
    const ailleurs = partie(), pret = { data, job, cle, pendingCv, auteur: de };
    // Un autre résultat est à l'écran : il y reste, celui-ci attend son tour.
    if (ailleurs && document.body.dataset.view === "result") state.prete = pret; else poserResultat(pret);
    if (liste) jobs.suite = "result";
    renderQuota();
    if (ailleurs) { $("last-result").hidden = false; return toast(`Analyse prête : ${nomOffre(job)}. ${liste ? "Touchez à nouveau « Analyser » pour la lire." : "Elle vous attend sur l'accueil."}`, 6000); }
    show("result");
    if (data.deja) toast("Déjà analysée : résultat retrouvé, sans toucher à votre quota");
  } catch (e) {
    if (liste) jobs.suite = "error";
    // « Réessayer » seulement si le même envoi peut réussir : réseau coupé, serveur en panne, trop de demandes à la fois. Pas pour un quota fini ou une offre refusée.
    const encore = !e.status || e.status >= 500 || e.data?.code === "rate_limited";
    state.echec = encore ? { job, liste } : null; $("err-encore").hidden = !encore;
    if (!encore) session.del("interrompue");
    if (partie()) {
      if (e.status === 429 && e.data?.code === "quota_exhausted") { state.me = e.data; renderQuota(); }
      const message = e.message || "Réessayez dans un instant.";
      $("err-title").textContent = "L'analyse n'a pas pu aboutir"; $("err-msg").textContent = message;
      return toast(`L'analyse n'a pas abouti : ${nomOffre(job)}. ${message}`, 6000);
    }
    if (e.status === 429 && e.data?.code === "quota_exhausted") {
      state.me = e.data; renderQuota();
      showError("Votre quota gratuit est utilisé", "Il se renouvelle automatiquement. Vous pouvez revoir votre dernier résultat depuis l'accueil.");
    } else if (e.data?.code === "cv_incomplete") {
      openSetup(); $("setup-status").textContent = e.data.error; $("setup-status").dataset.tone = "error";
    } else showError(e.status ? "L'analyse n'a pas pu aboutir" : "Serveur injoignable", e.message || "Réessayez dans un instant.");
  } finally { state.analyzing = false; state.enCours = null; clearInterval(stepTimer); direReprise(); }
}
$("err-encore").addEventListener("click", () => { if (state.echec) runAnalysis(state.echec.job, state.echec.liste); });
function showError(title, message) { $("err-title").textContent = title; $("err-msg").textContent = message; show("error"); }

function setCvPending(pending, failed = "") {
  state.cvPending = pending;
  $("print-cv").disabled = pending || !!failed; $("copy-cv").disabled = pending || !!failed;
  if (pending) $("cv-paper").innerHTML = `<div class="cv-wait" role="status"><strong><span class="cv-wait-dot" aria-hidden="true"></span>Votre CV adapté se prépare…</strong><span>Quelques secondes. Parcourez vos atouts et vos pistes en attendant.</span><i></i><i></i><i></i></div>`;
  else if (failed) $("cv-paper").innerHTML = `<div class="cv-wait failed" role="alert"><strong>Le CV adapté n'a pas pu être préparé.</strong><span>${esc(failed)}</span></div>`;
}
async function loadAdaptedCv(id, data) {
  setCvPending(true);
  try {
    const part = await api(`/api/analyze/${encodeURIComponent(id)}/cv`);
    if (state.result !== data) return;
    data.cv_adapte = part.cv_adapte; data.questions = part.questions || [];
    const adjusted = (data.guard?.adjusted || 0) + (part.guard?.adjusted || 0);
    data.guard = { removed: part.guard?.removed || 0, ...(adjusted ? { adjusted } : {}) };
    groundSourceSections(data.cv_adapte, auteur().cv);
    setCvPending(false); renderCv(data.cv_adapte, data.guard); renderQuestions(data);
    store.set("last", { result: data, job: state.job, at: Date.now(), auteur: auteur() });
  } catch (e) {
    if (state.result === data) setCvPending(false, e.data?.error || "Relancez l'analyse pour réessayer.");
  }
}

/* ---------- rendu du résultat ---------- */
const scoreColor = (s) => (s >= 75 ? "var(--ok)" : s >= 50 ? "var(--honey)" : "var(--rose)");
const scoreLabel = (s) => (s >= 85 ? "Très belle correspondance" : s >= 70 ? "Des atouts pour cette offre" : s >= 50 ? "Une candidature à affiner" : s >= 30 ? "Des pistes à explorer" : "Un parcours à mieux relier");
function animateNumber(node, target, duration) {
  if (reduced()) { node.textContent = target; return; }
  const start = performance.now();
  const step = (now) => { const t = Math.min(1, (now - start) / duration); node.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3)))); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderResult(d, job) {
  const juryOnly = d.mode === "jury";
  $("v-result").classList.toggle("jury-only", juryOnly);
  document.querySelectorAll('.tabs button[data-tab="forts"], .tabs button[data-tab="ecarts"], .tabs button[data-tab="cible"]').forEach((b) => { b.hidden = juryOnly; });
  document.querySelector(".score-card").hidden = juryOnly;
  renderJury(d); renderQuestions(d); renderLetter(d, juryOnly);
  if (juryOnly) {
    $("match").hidden = true;
    if (d.cv_adapte) { groundSourceSections(d.cv_adapte, auteur().cv || ""); setCvPending(false); renderCv(d.cv_adapte, d.guard || {}); } else setCvPending(true);
    activateTab("jury");
    return;
  }
  alignScore(d);
  if (d.cv_adapte) groundSourceSections(d.cv_adapte, auteur().cv || "");
  const s = Math.max(0, Math.min(100, Math.round(d.score || 0)));
  const bar = $("ring-bar");
  bar.style.transition = "none"; bar.style.strokeDashoffset = "163.36"; bar.style.stroke = scoreColor(s);
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = ""; bar.style.strokeDashoffset = String(163.36 * (1 - s / 100)); animateNumber($("score"), s, 1000); }));
  $("score-label").textContent = scoreLabel(s); $("score-label").style.color = scoreColor(s);
  document.querySelector(".score-card").style.setProperty("--score", String(s));
  $("result-job").innerHTML = [job?.title, job?.company].filter(Boolean).map(esc).join(", ") + (lienSur(job?.url) ? `<br><a href="${esc(lienSur(job.url))}" target="_blank" rel="noopener noreferrer">Ouvrir l'offre</a>` : "");
  const signals = offerSignals(job?.text || "", { company: job?.company, location: job?.location });
  if (signals.level !== "clair") $("result-job").insertAdjacentHTML("beforeend", `<br><button type="button" class="offer-flag" data-level="${signals.level}" data-open-tab="cible">${signals.level === "prudence" ? "Prudence avec cette offre : voir pourquoi" : "Des points à vérifier dans l'offre"}</button>`);
  $("resume").textContent = d.resume_match || "";

  const forts = $("tab-forts"); forts.innerHTML = "";
  (d.points_forts || []).forEach((x, i) => forts.insertAdjacentHTML("beforeend", `
    <div class="item fort" style="animation-delay:${0.06 * i}s"><span class="item-k">Atout ${String(i + 1).padStart(2, "0")}</span><p class="item-t">${esc(x.point)}</p>
    ${x.preuve_cv ? `<p class="proof"><span>Dans votre CV</span><mark>${esc(x.preuve_cv)}</mark></p>` : ""}</div>`));
  if (!d.points_forts?.length) forts.innerHTML = `<p class="muted center">Pas encore de correspondance suffisamment étayée. Décrivez vos missions et projets réels dans votre CV.</p>`;
  $("count-forts").textContent = String(d.points_forts?.length || 0);

  const gaps = $("tab-ecarts"); gaps.innerHTML = "";
  (d.ecarts || []).forEach((x, i) => gaps.insertAdjacentHTML("beforeend", `
    <div class="item gap" style="animation-delay:${0.06 * i}s"><span class="item-k">Piste ${String(i + 1).padStart(2, "0")}</span><p class="item-t">${esc(x.ecart)}</p><p class="advice">${esc(x.conseil)}</p>
    ${x.preuve_offre ? `<details class="req"><summary>Voir l'attente dans l'offre</summary><p>${esc(x.preuve_offre)}</p></details>` : ""}
    <span class="pill pill-${x.type === "structurel" ? "rose" : x.type === "information" ? "amber" : "mint"}">${x.type === "structurel" ? "Écart de parcours" : x.type === "information" ? "À préciser dans votre CV" : "À développer"}</span></div>`));
  if (!d.ecarts?.length) gaps.innerHTML = `<p class="muted center">Aucun écart signalé. Relisez les exigences de l'offre avant de candidater.</p>`;
  gaps.insertAdjacentHTML("beforeend", `<p class="muted small">Une information absente du CV n'est pas forcément une compétence absente de votre parcours. Précisez uniquement ce que vous avez réellement fait.</p>`);
  $("count-ecarts").textContent = String(d.ecarts?.length || 0);

  const pc = d.profil_cible || {};
  $("tab-cible").innerHTML = offerSignalsHtml(signals) + `<div class="card persona"><h3>${esc(pc.titre || "Profil attendu")}</h3><p class="muted">${esc(pc.resume || "")}</p>
    ${pc.competences_cles?.length ? `<div class="chips">${pc.competences_cles.map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : ""}
    ${pc.experiences_types?.length ? `<ul>${pc.experiences_types.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
    <p class="muted small">Exemple synthétique généré par IA pour comprendre les attentes de l'offre.</p></div>` + renderReferentiel(d.referentiel);

  renderMatch(d);
  if (d.cv_adapte) { setCvPending(false); renderCv(d.cv_adapte, d.guard || {}); } else setCvPending(true);
  activateTab("forts");
}

function renderCv(cv, guard) {
  const p = auteur();
  const parts = [`<header><h3>${esc(p.name || "")}</h3><p>${[p.city, p.email, p.phone].filter(Boolean).map((x) => `<span class="cv-coord">${esc(x)}</span>`).join(" · ")}</p></header>`];
  if (cv.titre) parts.push(`<p class="cv-title">${withTodos(cv.titre)}</p>`);
  if (cv.accroche) parts.push(`<p class="cv-hook">${withTodos(cv.accroche)}</p>`);
  if (cv.experiences?.length) parts.push(`<h4>Expériences</h4>` + cv.experiences.map((x) => `<div class="cv-entry"><div class="cv-row"><b>${esc(x.poste)}${x.entreprise ? ", " + esc(x.entreprise) : ""}</b><small>${esc(x.periode || "")}</small></div>${x.puces?.length ? `<ul>${x.puces.map((b) => `<li>${withTodos(b)}</li>`).join("")}</ul>` : ""}</div>`).join(""));
  if (cv.formations?.length) parts.push(`<h4>Formation</h4>` + cv.formations.map((x) => `<div class="cv-entry"><div class="cv-row"><b>${esc(x.intitule)}${x.etablissement ? ", " + esc(x.etablissement) : ""}</b><small>${esc(x.periode || "")}</small></div>${x.detail ? `<p>${withTodos(x.detail)}</p>` : ""}</div>`).join(""));
  if (cv.competences?.length) parts.push(`<h4>Compétences</h4><p>${cv.competences.map(esc).join(" · ")}</p>`);
  if (cv.langues?.length) parts.push(`<h4>Langues</h4><p>${cv.langues.map(esc).join(" · ")}</p>`);
  if (cv.autres?.length) parts.push(`<h4>Informations complémentaires</h4><ul>${cv.autres.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`);
  if (guard?.removed > 0) parts.push(`<p class="cv-note">${guard.removed} élément${guard.removed > 1 ? "s" : ""} retiré${guard.removed > 1 ? "s" : ""} car introuvable${guard.removed > 1 ? "s" : ""} dans votre CV d'origine.</p>`);
  $("cv-paper").innerHTML = parts.join("");
  const todos = countPlaceholders(cv);
  $("cv-todo").hidden = !todos;
  $("cv-todo").innerHTML = todos ? `<span aria-hidden="true">✎</span><span>Il reste <b>${todos} information${todos > 1 ? "s" : ""} à compléter</b>, en orange. Répondez aux questions sous le CV : rien n'a été inventé à votre place.<br><button type="button" class="btn btn-ghost btn-sm" data-strip-todos>Les retirer pour exporter tel quel</button></span>` : "";
}

/* ---------- correspondance CV / offre (même rendu que l'extension) ---------- */
const LEVEL = { obligatoire: "Obligatoire", souhaitee: "Souhaitée", atout: "Atout" };
const LEVEL_RANK = { obligatoire: 0, souhaitee: 1, atout: 2 };
function renderMatch(d) {
  const items = (d.correspondances || []).map((c, i) => ({ ...c, i }));
  $("match").hidden = !items.length; $("match-detail").hidden = true;
  if (!items.length) return;
  const detail = d.score_detail;
  $("match-method").hidden = !detail;
  if (detail) $("match-method").textContent = `Votre score de ${detail.score} % est calculé sur ces ${detail.total} exigences : une exigence obligatoire compte triple, une souhaitée double, un atout simple ; « en partie » compte pour moitié.${detail.eliminatoires ? ` Il est plafonné à ${detail.score} % car un critère éliminatoire de l'offre manque dans votre CV : ${detail.eliminatoires.join(", ")}.` : ""}`;
  const ok = items.filter((c) => c.statut === "presente"), part = items.filter((c) => c.statut === "partielle"), gap = items.filter((c) => c.statut === "absente");
  $("match-count").innerHTML = `<b>${ok.length + part.length}</b> sur ${items.length}`;
  $("match-count").setAttribute("aria-label", `${ok.length + part.length} exigences sur ${items.length} se retrouvent dans votre CV`);
  const segs = [...$("match-bar").children];
  [[segs[0], ok], [segs[1], part], [segs[2], gap]].forEach(([seg, list]) => { seg.hidden = !list.length; seg.style.flexGrow = "0"; });
  requestAnimationFrame(() => requestAnimationFrame(() => { segs[0].style.flexGrow = ok.length; segs[1].style.flexGrow = part.length; segs[2].style.flexGrow = gap.length; }));
  const byLevel = (a, b) => (LEVEL_RANK[a.exigence] ?? 3) - (LEVEL_RANK[b.exigence] ?? 3);
  const chip = (c) => {
    const tone = c.statut === "presente" ? "ok" : c.statut === "partielle" ? "part" : "gap";
    return `<button type="button" class="mchip mchip-${tone}" data-i="${c.i}" aria-pressed="false"><span class="mchip-ico" aria-hidden="true">${tone === "ok" ? "✓" : tone === "gap" ? "+" : ""}</span>${esc(c.competence)}${c.exigence === "obligatoire" ? `<small>${LEVEL.obligatoire}</small>` : ""}</button>`;
  };
  $("match-common").innerHTML = [...ok.sort(byLevel), ...part.sort(byLevel)].map(chip).join("");
  $("match-missing").innerHTML = gap.sort(byLevel).map(chip).join("");
  $("match-common-group").hidden = !(ok.length + part.length);
  $("match-missing-group").hidden = !gap.length;
  const needles = [];
  items.forEach((c) => { if (c.statut !== "absente" && c.preuve_cv) needles[c.i] = { text: c.preuve_cv, tone: c.statut === "presente" ? "ok" : "part", label: c.competence }; });
  (d.points_forts || []).forEach((f, k) => { if (f.preuve_cv) needles[100 + k] = { text: f.preuve_cv, tone: "ok", label: f.point }; });
  const { html, found } = highlightHtml(auteur().cv || "", Array.from(needles, (n) => n || { text: "" }));
  $("match-cv-text").innerHTML = html;
  const marks = $("match-cv-text").querySelectorAll("mark").length;
  $("match-cv-count").textContent = marks ? `${marks} passage${marks > 1 ? "s" : ""}` : "";
  $("match-cv").hidden = !marks; $("match-cv").open = false;
  state.matchFound = found;
}
function showMatchDetail(index) {
  const c = (state.result?.correspondances || [])[index];
  const box = $("match-detail");
  if (!c) { box.hidden = true; return; }
  const tone = c.statut === "presente" ? "ok" : c.statut === "partielle" ? "part" : "gap";
  const status = tone === "ok" ? "Dans votre CV" : tone === "part" ? "En partie dans votre CV" : "Pas encore dans votre CV";
  const canLocate = tone !== "gap" && state.matchFound.has(index);
  box.className = `match-detail tone-${tone}`;
  box.innerHTML = `<div class="md-head"><strong>${esc(c.competence)}</strong><span class="md-level md-${esc(c.exigence)}">${LEVEL[c.exigence] || ""}</span></div>
    <p class="md-status">${status}</p>
    ${c.preuve_offre ? `<div class="md-quote md-offer"><span>Dans l'offre</span><p>« ${esc(c.preuve_offre)} »</p></div>` : ""}
    ${c.preuve_cv ? `<div class="md-quote md-cv"><span>Dans votre CV</span><p>« ${esc(c.preuve_cv)} »</p></div>` : ""}
    ${tone === "gap" ? `<p class="md-tip">Si vous l'avez déjà fait, ajoutez-le à votre CV avec un exemple concret. Sinon, c'est une compétence à acquérir avant de la mentionner.</p>` : tone === "part" ? `<p class="md-tip">Le lien existe : précisez dans votre CV ce que vous avez réellement fait pour le rendre évident.</p>` : ""}
    <div class="md-actions">${canLocate ? `<button type="button" class="link-btn" data-locate="${index}">Voir dans mon CV</button>` : ""}${tone === "gap" ? `<button type="button" class="link-btn" data-improve>Compléter mon CV</button>` : ""}</div>`;
  box.hidden = false; box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop");
}
$("match").addEventListener("click", (event) => {
  const chipButton = event.target.closest(".mchip");
  if (chipButton) {
    const index = Number(chipButton.dataset.i), same = chipButton.getAttribute("aria-pressed") === "true";
    document.querySelectorAll(".mchip").forEach((b) => b.setAttribute("aria-pressed", "false"));
    if (same) { $("match-detail").hidden = true; return; }
    showMatchDetail(index); chipButton.setAttribute("aria-pressed", "true");
    return;
  }
  const locate = event.target.closest("[data-locate]");
  if (locate) {
    $("match-cv").open = true;
    const mark = [...$("match-cv-text").querySelectorAll("mark")].find((m) => m.dataset.match.split(" ").map(Number).includes(Number(locate.dataset.locate)));
    if (mark) { mark.scrollIntoView({ block: "center", behavior: reduced() ? "instant" : "smooth" }); mark.classList.remove("flash"); void mark.offsetWidth; mark.classList.add("flash"); }
    return;
  }
  if (event.target.closest("[data-improve]")) openSetup();
});

/* ---------- jury : 7 évaluateurs, second passage, questions ---------- */
const JURY_WAIT = `<div class="jury-wait" role="status"><strong><span class="dot-pulse" aria-hidden="true"></span>Le jury délibère…</strong><span>Le jury lit votre CV : logiciel de tri et recruteur, puis, avec Premium, manager, concurrent, patron, expert métier et sceptique. Chacun cherche ce qui pourrait le faire rejeter.</span><div class="jury-dots" aria-hidden="true"><i class="jd"></i><i class="jd"></i><i class="jd"></i><i class="jd"></i><i class="jd"></i><i class="jd"></i><i class="jd"></i></div></div>`;
let juryLu = null;
function renderJury(d) {
  const box = $("tab-jury");
  // Le second passage arrive pendant la lecture : l'avis ouvert le reste, et le curseur aussi.
  const avis = () => [...box.querySelectorAll(".judge")], ouverts = avis().map((e) => e.open), ici = d === juryLu ? avis().findIndex((e) => e.contains(document.activeElement)) : -1;
  if (d.jury) {
    box.innerHTML = juryHtml(d.jury, { second: d.second, secondState: d.secondState, correspondances: d.correspondances, supposed: d.mode === "jury" });
    if (d === juryLu) avis().forEach((e, i) => { e.open = !!ouverts[i]; if (i === ici) e.querySelector("summary").focus({ preventScroll: true }); });
    $("count-jury").textContent = `${d.second?.retenus ?? d.jury.retenus}/${d.jury.juges.length}`;
  } else if (d.juryState) {
    box.innerHTML = `<div class="jury-wait failed" role="alert"><strong>Le jury n'a pas pu délibérer.</strong><span>${d.juryState === "missing" ? "Il n'était pas terminé pour cette analyse." : "Le service était indisponible."} Relancez l'analyse pour l'obtenir.</span></div>`;
    $("count-jury").textContent = "–";
  } else { box.innerHTML = JURY_WAIT; $("count-jury").textContent = "…"; }
  juryLu = d;
}
const questionList = (d) => (d.questions ? buildQuestions(d.questions, d.correspondances) : []);
const expiree = (d) => !d.analysisId || Date.now() - (d.analysisAt || 0) > 29 * 60 * 1000;
/** Les réponses en cours, par question : la suite de l'analyse ou un rechargement ne les efface pas. Dans l'onglet seulement. */
const ecrites = (d) => { const r = session.get("reponses"); return r?.par && r.id === d.analysisId ? r : { id: d.analysisId, par: {}, garder: true }; };
function renderQuestions(d) {
  const box = $("qa-box"), list = expiree(d) ? [] : questionList(d), r = ecrites(d), a = document.activeElement;
  const ici = box.contains(a) && a.matches("textarea") ? { q: a.closest("li")?.querySelector(".qa-q")?.lastChild?.textContent, de: a.selectionStart, a: a.selectionEnd } : null;
  box.innerHTML = list.length ? questionsHtml(list, { remaining: d.completionsLeft ?? 2, busy: !!state.completing, keyQuestions: d.second?.questions_cles || [] }) : "";
  if (!list.length) return;
  box.querySelector("[data-qa-keep]").checked = r.garder;
  for (const t of box.querySelectorAll("textarea[data-qa]")) {
    const q = list[Number(t.dataset.qa)].question; t.value = r.par[q] || "";
    if (ici && ici.q === q && !t.disabled) { t.focus({ preventScroll: true }); t.setSelectionRange(ici.de, ici.a); }
  }
}
$("qa-box").addEventListener("input", (event) => {
  const d = state.result; if (!d) return;
  const r = ecrites(d), t = event.target;
  if (t.matches("[data-qa-keep]")) r.garder = t.checked; else if (t.dataset.qa) { const q = questionList(d)[Number(t.dataset.qa)]?.question; if (q) r.par[q] = t.value; }
  session.set("reponses", r);
});
const saveLast = (d) => { if (state.result === d) { store.set("last", { result: d, job: state.job, at: Date.now(), auteur: auteur() }); if (state.cle) dejaNoter(state.cle, d, state.job); } };
async function loadJury(id, data) {
  try { const jury = await api(`/api/analyze/${encodeURIComponent(id)}/jury`); if (state.result !== data) return; if (!jury?.juges) throw 0; data.jury = jury; renderJury(data); saveLast(data); }
  catch { if (state.result === data) { data.juryState = "error"; renderJury(data); } }
}
async function loadSecond(id, data) {
  try { const second = await api(`/api/analyze/${encodeURIComponent(id)}/second`); if (state.result !== data) return; if (!second?.juges) throw 0; data.second = second; delete data.secondState; renderJury(data); renderQuestions(data); saveLast(data); }
  catch { if (state.result === data) { data.secondState = "error"; renderJury(data); } }
}
$("tab-jury").addEventListener("click", (event) => {
  if (event.target.closest("[data-open-premium]")) { location.href = "../#prix"; return; }
  const link = event.target.closest(".q-link"); if (!link) return;
  activateTab("cv");
  const item = document.getElementById("question-" + link.dataset.question); if (!item) return;
  item.scrollIntoView({ block: "center", behavior: reduced() ? "instant" : "smooth" });
  item.classList.remove("flash"); void item.offsetWidth; item.classList.add("flash");
  item.querySelector("textarea")?.focus({ preventScroll: true });
});
$("tab-cv").addEventListener("click", async (event) => {
  const data = state.result; if (!data) return;
  if (event.target.closest("[data-strip-todos]")) {
    data.cv_adapte = stripTodos(data.cv_adapte); renderCv(data.cv_adapte, data.guard); saveLast(data); toast("Emplacements retirés"); return;
  }
  if (!event.target.closest("[data-qa-submit]") || !data.analysisId || state.completing) return;
  const list = questionList(data);
  const answers = collectAnswers($("qa-box"), list);
  const status = $("qa-box").querySelector("[data-qa-status]");
  if (!answers.length) { status.textContent = "Répondez à au moins une question."; return; }
  const keep = $("qa-box").querySelector("[data-qa-keep]")?.checked;
  const p = auteur();
  const sent = answers.map((a) => ({ question: a.question, reponse: masquer(a.reponse, p) }));
  state.completing = true; renderQuestions(data);
  try {
    const res = await api(`/api/analyze/${encodeURIComponent(data.analysisId)}/complete`, { answers: sent });
    data.cv_adapte = res.cv.cv_adapte; data.questions = res.cv.questions; data.second = res.second; data.completionsLeft = res.remaining;
    data.guard = { ...(data.guard || {}), removed: res.cv.guard?.removed || 0 };
    groundSourceSections(data.cv_adapte, p.cv);
    // Les réponses rejoignent le CV enregistré seulement si le résultat vient de lui, pas d'un autre CV.
    const garde = keep && serre(state.profile?.cv) === serre(p.cv);
    if (garde) { state.profile = { ...state.profile, cv: (p.cv + answersAsCvText(answers)).slice(0, 12000) }; store.set("profile", state.profile); if (state.result === data) state.auteur = state.profile; }
    state.completing = false; session.del("reponses");
    renderCv(data.cv_adapte, data.guard); renderJury(data); renderQuestions(data); saveLast(data);
    const done = $("qa-box").querySelector("[data-qa-status]");
    if (done) done.textContent = `CV complété. Le jury l'a relu : ${res.second.retenus}/${res.second.juges.length} le retiennent.`;
    toast(keep && !garde ? "CV complété. Le CV enregistré est un autre : vos réponses n'y sont pas ajoutées." : `CV complété : ${res.second.retenus}/${res.second.juges.length} juges le retiennent`, keep && !garde ? 5000 : 2200);
    $("cv-paper").scrollIntoView({ block: "start", behavior: reduced() ? "instant" : "smooth" });
  } catch (e) {
    state.completing = false; renderQuestions(data);
    const s2 = $("qa-box").querySelector("[data-qa-status]"); if (s2) s2.textContent = e.data?.error || "Le CV n'a pas pu être complété. Réessayez.";
  }
});
$("jury-only").addEventListener("click", () => runAnalysis(null));

/* ---------- onglets ---------- */
function activateTab(name) {
  document.querySelectorAll(".tabs button").forEach((b) => { const on = b.dataset.tab === name; b.classList.toggle("active", on); b.setAttribute("aria-selected", String(on)); });
  ["jury", "forts", "ecarts", "cible", "cv"].forEach((t) => { $("tab-" + t).hidden = t !== name; });
}
document.querySelector(".tabs").addEventListener("click", (event) => {
  const b = event.target.closest("button[data-tab]"); if (!b) return;
  activateTab(b.dataset.tab);
  const nav = document.querySelector(".tabs");
  if (nav.getBoundingClientRect().top < 60) nav.scrollIntoView({ block: "start", behavior: reduced() ? "instant" : "smooth" });
});

$("result-job").addEventListener("click", (event) => {
  if (!event.target.closest("[data-open-tab]")) return;
  activateTab("cible");
  document.querySelector(".tabs").scrollIntoView({ block: "start", behavior: reduced() ? "instant" : "smooth" });
});

/* ---------- CV : PDF et copie ---------- */
$("print-cv").addEventListener("click", () => {
  if (state.cvPending) return;
  // Un emplacement « [À COMPLÉTER : …] » ne doit jamais partir dans un PDF.
  const todos = countPlaceholders(state.result?.cv_adapte);
  if (todos) { toast(`Complétez ou retirez d'abord ${todos} information${todos > 1 ? "s" : ""}`); $("cv-todo").scrollIntoView({ block: "center", behavior: reduced() ? "instant" : "smooth" }); return; }
  window.print();
});
async function copy(text, button, label) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const area = document.createElement("textarea"); area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
    document.body.appendChild(area); area.select(); const ok = document.execCommand("copy"); area.remove();
    if (!ok) { toast("Copie impossible"); return; }
  }
  if (button) { const old = button.textContent; button.textContent = "Copié ✓"; setTimeout(() => { button.textContent = old; }, 1600); }
  toast(label || "Copié");
}
$("copy-cv").addEventListener("click", () => copy($("cv-paper").innerText, $("copy-cv"), "CV copié"));

/* ---------- lettre de motivation : quatre paragraphes, à partir de l'analyse affichée ---------- */
let letterBusy = false;
function renderLetter(d, hidden = false) {
  $("letter").hidden = hidden;
  const text = d?.lettre?.texte || "";
  $("letter-text").hidden = !text; $("letter-text").textContent = text;
  $("letter-actions").hidden = !text;
  $("write-letter").textContent = text ? "Rédiger à nouveau" : "Rédiger la lettre";
  $("write-letter").disabled = letterBusy;
  $("letter-status").hidden = true;
}
async function writeLetter() {
  const d = state.result, job = state.job;
  if (!d || !job || job.juryOnly || letterBusy) return;
  letterBusy = true; $("write-letter").disabled = true;
  $("letter-status").hidden = false; $("letter-status").textContent = "Rédaction en cours… Quelques secondes.";
  try {
    const p = auteur();
    const res = await api("/api/letter", { cv: masquer(p.cv, p), job: { title: job.title, company: job.company, location: job.location, text: job.text, host: job.host }, analysis: { points_forts: d.points_forts || [], ecarts: d.ecarts || [] } });
    if (state.result !== d) return;
    d.lettre = { texte: res.texte, at: Date.now() };
    state.me = { remaining: res.remaining, premium: res.premium, resetAt: res.resetAt }; renderQuota();
    saveLast(d); renderLetter(d);
  } catch (e) {
    if (state.result !== d) return;
    if (e.status === 429 && e.data?.code === "quota_exhausted") { state.me = e.data; renderQuota(); }
    $("letter-status").textContent = e.status ? (e.data?.error || "La lettre n'a pas pu être rédigée. Réessayez.") : (e.message || "Serveur injoignable.");
  } finally { letterBusy = false; $("write-letter").disabled = false; }
}
$("write-letter").addEventListener("click", writeLetter);
$("copy-letter").addEventListener("click", () => copy($("letter-text").textContent, $("copy-letter"), "Lettre copiée"));

/* ---------- bouton Partager : script du raccourci et favori ---------- */
let extractSource = null;
async function shareScript(kind) {
  if (!extractSource) extractSource = await (await fetch("shared/extract.js")).text();
  return buildShareScript(extractSource, APP_URL, kind);
}
async function renderGuide() {
  const script = await shareScript("shortcut");
  $("script-preview").textContent = script.length > 420 ? script.slice(0, 420) + "\n…" : script;
  if (SETTINGS.shortcutUrl) { $("shortcut-link").href = SETTINGS.shortcutUrl; $("shortcut-link").hidden = false; }
}
$("copy-script").addEventListener("click", async () => copy(await shareScript("shortcut"), $("copy-script"), "Script copié"));
$("copy-bookmarklet").addEventListener("click", async () => copy(await shareScript("bookmarklet"), $("copy-bookmarklet"), "Code du favori copié"));

/* ---------- démarrage ---------- */
function direOffreRefusee({ job, error }) {
  $("paste").value = job?.text || "";
  $("paste-status").textContent = error; $("paste-status").dataset.tone = "error";
}
function boot() {
  const incoming = parseIncomingJob(location.hash), url = new URLSearchParams(location.search);
  // L'atelier n'a pas pu transmettre le CV : la personne vient le coller ici, rien ne part avant.
  const aColler = url.has("coller"); url.delete("coller");
  if (location.hash || aColler) history.replaceState(null, "", location.pathname + (String(url) ? "?" + url : ""));
  const recu = cvRecu();
  if (incoming?.job && !incoming.error) {
    if (profileReady() && !recu && !aColler) return runAnalysis(incoming.job);
    mettreEnAttente(incoming.job); return openSetup();
  }
  if (incoming?.error && (recu || !profileReady())) offreRefusee = incoming;
  if (!profileReady() || recu || aColler) return openSetup();
  // Page rouverte par « Suivant » ou rechargée : on retrouve l'écran des offres et sa saisie, sans relancer la recherche.
  const vu = store.get("last")?.result;   // un autre onglet a pu en faire un plus récent : dans ce cas, l'accueil
  if (history.state?.resultat && !incoming && vu && (vu.analysisId || 1) === history.state.resultat) { goHome(); return $("last-result").click(); }
  if (history.state?.offres && !incoming) { const m = history.state.offres; goHome(); return rouvrirOffres(m); }
  goHome();
  if (incoming?.error) direOffreRefusee(incoming);
}
window.addEventListener("hashchange", () => { if (location.hash.startsWith("#job=")) boot(); });
boot();
