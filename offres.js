// Offres du moment : annonces publiques récentes, métier par métier (France Travail), et ce qu'elles demandent.
// Les fichiers JSON sont produits toutes les 6 heures par outils/offres-direct.mjs (GitHub Actions) et publiés sur
// la branche « offres-direct ». S'ils manquent, la fiche garde ses liens de recherche en direct : rien ne casse.

import { recherches } from "./moteur/liens-offres.mjs";
import { lireLieu, dansLieu, chargerCommunes, suggerer } from "./moteur/lieux.mjs";

const BASE = document.documentElement.dataset.offres || "https://raw.githubusercontent.com/JUSTE96/juste-site/offres-direct/offres/";
const cache = new Map();

// Une liste reprise garde la date de son vrai relevé. Au-delà de FRAICHEUR, elle n'est plus montrée (même limite dans la collecte) ;
// au-delà de RETARD, deux tours de collecte, la page le dit.
const FRAICHEUR = 72 * 36e5, RETARD = 12 * 36e5;
const fraiche = (d) => (d && Date.now() - Date.parse(d.maj) < FRAICHEUR ? d : null);

// Un 404 ne dit pas s'il manque un métier ou toute la publication. index.json, publié avec chaque série, tranche :
// absent lui aussi, rien n'est publié et aucun métier n'est redemandé ; présent, seul le métier absent attend.
// Chaque constat vaut une demi-heure dans l'onglet. Une panne ou un doute ne retient rien contre les autres métiers.
const CONSTATS = "juste.offres.absent", DUREE = 18e5;   // { K1306: date, publie: date, rien: date }
let memoire = {};                                       // si le navigateur refuse le stockage
const constats = () => { try { const v = JSON.parse(sessionStorage.getItem(CONSTATS)); return v && typeof v === "object" ? v : {}; } catch { return memoire; } };
const recent = (quoi) => { const age = Date.now() - constats()[quoi]; return age >= 0 && age < DUREE; };
function noter(quoi) {
  memoire = { ...constats(), [quoi]: Date.now() };
  if (quoi === "publie") delete memoire.rien;
  try { sessionStorage.setItem(CONSTATS, JSON.stringify(memoire)); } catch {}
}
let liste = null;                                       // l'appel à index.json en cours, partagé
async function noterAbsence(code) {
  noter(code);
  if (recent("publie")) return;
  liste ??= fetch(BASE + "index.json", { cache: "no-cache" }).then((r) => r.status, () => 0).finally(() => { liste = null; });
  const statut = await liste;
  if (statut === 200) noter("publie");
  else if (statut === 404 && !recent("publie")) noter("rien");
}

/** Le fichier est-il celui du métier demandé, et entier ? Sinon c'est une panne : rien n'est montré ni gardé, l'appel suivant redemande.
    Un lot entier compte 24 offres, ou toutes s'il y en a moins ; `ecartees` dit combien d'annonces inexploitables la collecte a laissées. */
const LOT = 24;
const conforme = (d, code) => (d?.code === code && Array.isArray(d.offres) && Number.isInteger(d.total) && d.offres.length <= d.total
  && d.offres.length + ent(d.ecartees) >= Math.min(d.total, LOT) ? d : null);

export function chargerOffres(code) {
  if (!/^[A-N]\d{4}$/.test(code || "")) return Promise.resolve(null);
  const gardee = cache.get(code);                       // en cours ou réussie : partagée par tous les appels de la page
  if (gardee) return gardee.then((d) => {
    if (!d || fraiche(d)) return d;
    if (cache.get(code) === gardee) cache.delete(code); // page restée ouverte : la liste gardée a passé la limite
    return chargerOffres(code);
  });
  if (recent(code) || recent("rien")) return Promise.resolve(null);
  cache.set(code, fetch(BASE + code + ".json", { cache: "no-cache" })
    .then((r) => { if (r.status === 404) noterAbsence(code); else if (r.ok) noter("publie"); return r.ok ? r.json() : null; })
    .then((d) => nettoyer(conforme(d, code))).then(fraiche)
    .catch(() => null)
    .then((d) => { if (!d) cache.delete(code); return d; }));   // un échec n'est pas gardé : seul le constat ci-dessus fait attendre
  return cache.get(code);
}

/* ---------- ce qui vient d'ailleurs est nettoyé une fois, à l'entrée ----------
   Les annonces sont écrites par des employeurs : on ne garde que du texte borné, des nombres, et des liens https.
   Tout ce qui s'affiche ensuite passe en plus par esc(). */
const txt = (v, max = 300) => (typeof v === "string" ? v.slice(0, max) : typeof v === "number" ? String(v) : "");
const ent = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0; };
export const lienSur = (u) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
const paires = (l, max = 40) => (Array.isArray(l) ? l : []).slice(0, max).filter((p) => Array.isArray(p)).map(([a, n]) => [txt(a, 120), ent(n)]);
export function nettoyer(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.offres)) return null;
  if (!d.offres.length && d.total !== 0) return null;            // zéro offre ne se croit que confirmé
  const m = d.marche && typeof d.marche === "object" ? d.marche : null, s = (m && typeof m.salaires === "object" && m.salaires) || {};
  return {
    code: txt(d.code, 5), nom: txt(d.nom, 120), maj: txt(d.maj, 40), total: ent(d.total),
    offres: d.offres.slice(0, 60).filter((o) => o && typeof o === "object").map((o) => ({
      id: txt(o.id, 40), titre: txt(o.titre), entreprise: txt(o.entreprise), lieu: txt(o.lieu, 120), dep: txt(o.dep, 3),
      contrat: txt(o.contrat, 20), contratLibelle: txt(o.contratLibelle, 80), duree: txt(o.duree, 60), experience: txt(o.experience, 80),
      salaire: txt(o.salaire, 160), alternance: !!o.alternance, date: txt(o.date, 40), url: lienSur(o.url), texte: txt(o.texte, 6000),
    })),
    marche: m ? {
      n: ent(m.n), contrats: paires(m.contrats), tempsPlein: ent(m.tempsPlein), alternance: ent(m.alternance), experience: paires(m.experience),
      competences: paires(m.competences), qualites: paires(m.qualites), formations: paires(m.formations), permis: paires(m.permis), villes: paires(m.villes),
      salaires: { n: ent(s.n), bas: ent(s.bas), median: ent(s.median), haut: ent(s.haut) },
    } : null,
  };
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nb = (n) => Number(n).toLocaleString("fr-FR");
const pc = (n, t) => (t ? Math.round((100 * n) / t) : 0);

export function ilya(iso) {
  const t = Date.parse(iso); if (!t) return "";
  const h = Math.max(0, (Date.now() - t) / 36e5);
  if (h < 1) return "il y a moins d'une heure";
  if (h < 24) return `il y a ${Math.round(h)} h`;
  const j = Math.round(h / 24);
  return j === 1 ? "hier" : j < 31 ? `il y a ${j} jours` : `le ${new Date(t).toLocaleDateString("fr-FR")}`;
}

/** De quand date la liste, en toutes lettres quand les mises à jour suivantes ont manqué. */
export function releve(d) {
  const t = new Date(d.maj);
  if (Date.now() - t < RETARD) return `Mis à jour ${ilya(d.maj)}.`;
  return `Relevé du ${t.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} à ${t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}, les mises à jour suivantes n'ont pas abouti.${d.offres.length ? " Vérifiez que l'annonce est encore ouverte." : ""}`;
}

// « Mensuel de 1955.00 Euros à 2202.00 Euros sur 12 mois » -> « 1 955 à 2 202 € brut par mois »
export function salaireCourt(lib) {
  const m = String(lib || "").replace(/,/g, ".").match(/(Mensuel|Annuel|Horaire)\s+de\s+([\d.]+)\s*Euros(?:\s+à\s+([\d.]+)\s*Euros)?/i);
  if (!m) return "";
  const f = (x) => Number(x).toLocaleString("fr-FR", { maximumFractionDigits: /horaire/i.test(m[1]) ? 2 : 0 });
  const unite = /annuel/i.test(m[1]) ? "par an" : /horaire/i.test(m[1]) ? "de l'heure" : "par mois";
  return `${f(m[2])}${m[3] && m[3] !== m[2] ? ` à ${f(m[3])}` : ""} € brut ${unite}`;
}
// « 2 An(s) » -> « 2 ans d'expérience » ; « 6 Mois » -> « 6 mois d'expérience »
export function experienceCourte(lib) {
  const t = String(lib || "").trim(), m = t.match(/^(\d+)\s*(An|Mois)/i);
  if (!m) return t;
  const n = +m[1];
  return /an/i.test(m[2]) ? `${n} an${n > 1 ? "s" : ""} d'expérience` : `${n} mois d'expérience`;
}

function ligneOffre(o, code, versAtelier) {
  const meta = [o.contrat === "MIS" ? "Intérim" : o.contrat, o.duree, experienceCourte(o.experience), salaireCourt(o.salaire)].filter(Boolean);
  return `<li class="offre">
    <div class="offre-corps"><strong>${esc(o.titre)}</strong>
      <span>${esc([o.entreprise, o.lieu + (o.dep ? ` (${o.dep})` : "")].filter(Boolean).join(" · "))}</span>
      <span class="offre-meta">${esc(meta.join(" · "))}${o.date ? ` · <time datetime="${esc(o.date)}">${esc(ilya(o.date))}</time>` : ""}</span></div>
    <div class="offre-actions"><a class="btn btn-primary btn-sm" href="${versAtelier}?offre=${esc(code)}~${encodeURIComponent(o.id)}">Mesurer avec mon CV</a>${lienSur(o.url) ? `<a class="btn btn-ghost btn-sm" href="${esc(lienSur(o.url))}" target="_blank" rel="noopener noreferrer">Voir l'annonce</a>` : ""}</div>
  </li>`;
}

function barres(liste, total, max = 6) {
  return `<div class="barres">${liste.slice(0, max).map(([l, n]) =>
    `<div class="barre"><span>${esc(l)}</span><i style="--p:${pc(n, total)}%"></i><b>${pc(n, total)} %</b></div>`).join("")}</div>`;
}

export function htmlMarche(d, { titre = true } = {}) {
  const m = d.marche; if (!m || !m.n) return "";
  const s = m.salaires || {};
  const contrats = m.contrats.map(([c, n]) => [({ CDI: "CDI", CDD: "CDD", "Intérim": "Intérim", Saisonnier: "Saisonnier", LIB: "Libéral", FRA: "Franchise", CCE: "Création d'entreprise", DIN: "CDI intérimaire", TTI: "Travail temporaire" })[c] || c, n]);
  return `${titre ? "<h2>Ce que demandent les offres du moment</h2>" : ""}
    <p class="muted small">Mesuré sur les ${nb(m.n)} annonces les plus récentes de France Travail${d.total ? `, parmi ${nb(d.total)} offres ouvertes en France` : ""}. Mis à jour ${esc(ilya(d.maj))}.</p>
    <div class="marche-grille">
      <div><h3>Contrats</h3>${barres(contrats, m.n)}
        <p class="small muted">${pc(m.tempsPlein, m.n)} % à temps plein${m.alternance ? `, ${pc(m.alternance, m.n)} % en alternance` : ""}.</p></div>
      <div><h3>Expérience demandée</h3>${barres(m.experience, m.n)}</div>
    </div>
    ${m.competences.length ? `<h3>Compétences les plus citées</h3>${barres(m.competences, m.n, 10)}` : ""}
    ${m.qualites.length ? `<h3>Savoir-être les plus cités</h3><div class="chips">${m.qualites.slice(0, 6).map(([q, n]) => `<span>${esc(q)} · ${pc(n, m.n)} %</span>`).join("")}</div>` : ""}
    ${s.median ? `<h3>Salaire indiqué</h3><p class="small">Quand il est indiqué (${nb(s.n)} offres sur ${nb(m.n)}) : la moitié des offres entre <b>${nb(s.bas)} €</b> et <b>${nb(s.haut)} €</b> brut par mois, médiane <b>${nb(s.median)} €</b>.</p>` : ""}
    ${m.permis.length ? `<p class="small"><b>Permis demandés :</b> ${m.permis.map(([p, n]) => `${esc(p)} (${pc(n, m.n)} %)`).join(", ")}.</p>` : ""}
    ${m.villes.length ? `<h3>Où ça recrute</h3><div class="chips">${m.villes.slice(0, 8).map(([v, n]) => `<span>${esc(v)} · ${nb(n)}</span>`).join("")}</div>` : ""}`;
}

/* ---------- les recherches en direct sur les sites d'emploi ---------- */
// Le métier, le lieu et le contrat cherchés suivent la personne d'une page à l'autre, dans cet onglet seulement.
const CHERCHE = "juste.recherche";
export const recherche = () => { try { const v = JSON.parse(sessionStorage.getItem(CHERCHE)); return { metier: txt(v?.metier, 100), lieu: txt(v?.lieu, 80), contrat: txt(v?.contrat, 12) }; } catch { return { metier: "", lieu: "", contrat: "" }; } };
export function garderRecherche(r) { try { sessionStorage.setItem(CHERCHE, JSON.stringify({ ...recherche(), ...r })); } catch {} }
/** Ce que la personne doit savoir du lieu compris : une autre commune du même nom, un village au département inconnu, une recherche plus large que sa ville. */
export function direLieu(lieu) {
  const l = lireLieu(lieu), ft = recherches({ metier: "x", lieu })[0];
  const proches = l.doute && !l.autres.length ? suggerer(lieu).slice(0, 3) : [];
  if (proches.length) return `Vous cherchez peut-être : ${proches.join(", ")}.`;
  if (l.doute) return l.autres.length ? `Plusieurs communes portent ce nom. Ajoutez le numéro du département : ${l.autres.slice(0, 6).join(", ")}${l.autres.length > 6 ? "…" : "."}` : `Commune non reconnue. Ajoutez le numéro du département : « ${l.texte} 34 », par exemple.`;
  if (l.compris) return `Compris : ${l.texte} (${l.dep}). ${l.autres.length ? `Pour ${l.compris}, écrivez « ${l.compris} ${l.autres[0]} ».` : "Une autre commune ? Ajoutez le numéro de son département."}`;
  if (l.dep && !l.ville && l.autres.length) return `Compris : le département ${l.texte} (${l.dep}). Pour la ville, écrivez « ${l.texte} ${l.autres[0]} ».`;
  if (l.autres.length) return `Compris : ${l.texte} (${l.dep}). Pour ${l.autres.length > 1 ? "une autre commune du même nom" : "l'autre"}, écrivez « ${l.texte} ${l.autres[0]} ».`;
  return ft?.entier ? `France Travail cherche dans tout le département : ${ft.zone}.` : "";
}
/** Un champ « Où ? » : ses propositions pendant la frappe. Les communes ne se chargent que si quelqu'un s'en sert ; les villages, que si le nom n'est pas parmi les plus grandes. */
export function champLieu(champ, suivre) {
  const liste = document.createElement("datalist"); liste.id = `lieux-${document.querySelectorAll("datalist").length}`; champ.after(liste); champ.setAttribute("list", liste.id);
  const proposer = () => { liste.innerHTML = suggerer(champ.value).map((v) => `<option value="${esc(v)}"></option>`).join(""); };
  let attente, vues = 0;
  const charger = async (toutes) => { const n = await chargerCommunes(toutes); proposer(); if (n && n !== vues) { vues = n; if (champ.value.trim()) suivre(); } };
  const chercher = async () => { await charger(); if (champ.value.trim().length > 2 && lireLieu(champ.value).doute && !suggerer(champ.value).length) await charger(true); };
  champ.addEventListener("focus", () => charger(), { once: true });
  champ.addEventListener("input", () => { proposer(); clearTimeout(attente); attente = setTimeout(chercher, 350); });
  if (champ.value.trim()) chercher();
}
export const boutonsSites = (r) => recherches(r).map((s) => `<a class="btn btn-ghost btn-sm" data-site="${esc(s.nom)}" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.nom)}</a>`).join(" ");
/** Sur une fiche métier : les liens écrits dans la page suivent la ville saisie. Sans JavaScript, ils cherchent dans toute la France. */
function liensDuMetier(sec) {
  const boite = sec.querySelector(".liens-direct"), metier = sec.dataset.nom; if (!boite || !metier) return () => {};
  boite.insertAdjacentHTML("beforebegin", `<div class="liens-ou"><label class="offres-filtre"><span>Où ? Ville ou département</span><input type="text" maxlength="80" placeholder="Lyon, 69200, Bretagne…" autocomplete="off"></label><p class="muted small" role="status"></p></div>`);
  const ou = boite.previousElementSibling, champ = ou.querySelector("input"), aide = ou.querySelector("p");
  const suivre = (lieu) => { boite.innerHTML = boutonsSites({ metier, lieu }); aide.textContent = direLieu(lieu); };
  champ.value = recherche().lieu; suivre(champ.value);
  champ.addEventListener("input", () => { suivre(champ.value); garderRecherche({ metier, lieu: champ.value }); });
  champLieu(champ, () => suivre(champ.value));
  return { ou, champ, suivre };
}

/* ---------- fiche métier ---------- */
async function fiche(sec) {
  const liens = liensDuMetier(sec);
  const code = sec.dataset.rome, liste = sec.querySelector(".offres-liste"), etat = sec.querySelector("[data-etat]");
  liste.innerHTML = `<p class="muted small offres-attente">Lecture des offres du moment…</p>`;
  const d = await chargerOffres(code);
  if (!d || !d.offres.length) {
    // Rien à montrer : la fiche garde une suite utile, coller une annonce trouvée ailleurs. Zéro offre confirmé et panne ne se disent pas pareil.
    liste.innerHTML = `<p class="coller-offre"><a class="btn btn-primary btn-sm" href="../atelier.html#offre">Coller une annonce</a></p>`;
    etat.textContent = `${d ? `Aucune offre ouverte sur France Travail pour ce métier. ${releve(d)}` : "Les annonces en direct ne sont pas disponibles pour le moment."} Ces liens cherchent le métier sur les grands sites d'emploi : copiez le texte d'une annonce, puis collez-le dans l'atelier.`;
    return;
  }
  etat.innerHTML = `<b>${nb(d.total || d.offres.length)} offre${(d.total || 0) > 1 ? "s" : ""} ouverte${(d.total || 0) > 1 ? "s" : ""}</b> en France sur France Travail. Les plus récentes ci-dessous : un clic les envoie dans l'atelier, face à votre CV.`;
  const tout = d.offres;
  liste.innerHTML = `<label class="offres-filtre"><span>Ville ou département</span><input type="search" placeholder="Lyon, 33, Nantes…" autocomplete="off"></label>
    <ul class="offres"></ul><p class="offres-vide muted small" hidden>Aucune offre récente à cet endroit. Essayez les recherches ci-dessous.</p>
    <p class="src">Source : France Travail (API Offres d'emploi). ${esc(releve(d))} Chercher aussi sur :</p>`;
  const ul = liste.querySelector("ul"), vide = liste.querySelector(".offres-vide"), champ = liste.querySelector("input");
  const fold = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const montrer = () => {
    const q = fold(champ.value.trim());
    // `q` est en minuscules : « 2A » se compare à « 2a ». « 20 », l'ancien numéro de la Corse, montre les deux départements.
    const deps = q === "20" ? ["20", "2a", "2b"] : [q, q.padStart(2, "0")];
    // « Vénissieux (69) », « 69200 » ou « Bretagne » : le lieu est compris comme pour les liens.
    const la = lireLieu(champ.value), l = tout.filter((o) => !q || fold(o.lieu).includes(q) || deps.includes(fold(o.dep)) || (la.texte && !la.doute && dansLieu(la, o.lieu, o.dep)));
    const n = Math.min(vues, l.length), reste = l.length - n;
    ul.innerHTML = l.slice(0, n).map((o) => ligneOffre(o, code, "../atelier.html")).join("");
    vide.hidden = l.length > 0;
    compte.textContent = `${q ? `« ${champ.value.trim()} » : ${nb(l.length)} sur ` : ""}${nb(tout.length)} annonce${tout.length > 1 ? "s" : ""} reçue${tout.length > 1 ? "s" : ""} ici${reste ? `, ${nb(n)} affichées` : ""}.`;
    plus.hidden = !reste; plus.textContent = `Afficher ${reste > 1 ? `les ${nb(Math.min(PAGE, reste))} suivantes` : "la suivante"}`;
    // La ville cherchée et la longueur de la liste restent dans cette page de l'historique : on les retrouve en revenant de l'atelier.
    try { history.replaceState({ ...history.state, offres: { ville: champ.value, vues } }, ""); } catch {}
  };
  // Toutes les annonces reçues se parcourent, douze à la fois. Le curseur va à la première des nouvelles.
  ul.insertAdjacentHTML("beforebegin", `<p class="offres-compte muted small" role="status" style="margin-top:.7rem"></p>`); ul.insertAdjacentHTML("afterend", `<p><button type="button" class="btn btn-ghost btn-sm offres-plus" hidden></button></p>`);
  const PAGE = 12, compte = liste.querySelector(".offres-compte"), plus = liste.querySelector(".offres-plus"), garde = history.state?.offres;
  let vues = Math.max(PAGE, ent(garde?.vues)); champ.value = txt(garde?.ville, 80);
  plus.addEventListener("click", () => { const i = ul.children.length; vues += PAGE; montrer(); const li = ul.children[i]; if (li) { li.tabIndex = -1; li.focus(); } });
  champ.addEventListener("input", montrer); montrer();
  sec.append(sec.querySelector(".liens-direct"));      // les recherches en direct passent sous la liste
  // Un seul champ « ville » : celui de la liste règle aussi les liens.
  if (liens.ou) { liens.ou.remove(); if (!champ.value && recherche().lieu) { champ.value = recherche().lieu; montrer(); } liens.suivre(champ.value); champ.addEventListener("input", () => { liens.suivre(champ.value); garderRecherche({ metier: sec.dataset.nom, lieu: champ.value }); }); champLieu(champ, () => { liens.suivre(champ.value); montrer(); }); }
  const marche = document.getElementById("marche");
  if (marche && d.marche?.n) { marche.innerHTML = htmlMarche(d); marche.hidden = false; }
}

/** Les dernières annonces d'un métier, dans une autre page. `champ` : le champ « lieu » de cette page, qui les filtre. Rend false s'il n'y a rien à montrer. */
let suivi = null;
export async function montrerOffres(boite, code, versAtelier, champ) {
  suivi?.abort(); suivi = new AbortController(); boite.innerHTML = "";
  const signal = suivi.signal, d = await chargerOffres(code); if (signal.aborted || !d?.offres.length) return false;
  const montrer = () => {
    const l = lireLieu(champ.value), ici = d.offres.filter((o) => dansLieu(l, o.lieu, o.dep, true));
    boite.innerHTML = `<p class="muted small">${nb(d.total)} offre${d.total > 1 ? "s" : ""} en France, les ${nb(d.offres.length)} plus récentes sont lues ici${l.texte ? `, dont ${nb(ici.length)} pour ce lieu` : ""}. ${esc(releve(d))}</p>${ici.length ? `<ul class="offres">${ici.slice(0, 6).map((o) => ligneOffre(o, code, versAtelier)).join("")}</ul>` : ""}<p class="src">Source : France Travail (API Offres d'emploi).</p>`;
  };
  champ.addEventListener("input", montrer, { signal }); montrer(); return true;
}

document.querySelectorAll(".offres-direct[data-rome]").forEach(fiche);
