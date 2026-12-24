// JusteCV : la galerie des modèles et l'éditeur de CV, sur une vraie feuille A4.
// Le texte d'un CV est rangé par rubrique ; on choisit un modèle, on corrige sur la feuille, on règle l'espace, on imprime en PDF.
// Les modèles et le rendu de la feuille sont dans moteur/modeles-cv.mjs, leur allure dans modeles-cv.css.
// Tout se passe dans le navigateur. Chaque modèle arrive rempli, avec un personnage fictif ou les lignes du métier choisi ;
// dès la première correction, la page garde la trace de ce qui vient de l'exemple et le signale avant le PDF. Rien d'inventé ne part sans qu'on l'ait dit.
import { EXEMPLES_CV } from "./moteur/exemples-cv.mjs";
import { DOMAINES } from "./moteur/exemples.mjs";
import { MODELES, GENRES, COULEURS, POLICES, SECTIONS, PUCES, BLANC, A4, modele, estDuGenre, estACote, rendreFeuille, rendreLettre, habiller, espacer, ajusterPage, hauteurPapier, coupures, sortePhoto, enListe, enDuo, bouton, esc } from "./moteur/modeles-cv.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { chargerBase, nomMetier } from "./moteur/bases.mjs";
import { cvDuMetier, accorder, enTenue, DOMAINE } from "./moteur/cv-metier.mjs";
import { ecrireLettre, texteDuCv } from "./moteur/lettre.mjs";

const $ = (id) => document.getElementById(id);
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SAUVE = "juste.modele.v2", PASSE = "juste.atelier";

/* ---------- lecture du texte d'un CV ---------- */
const RUBRIQUES = [
  [/^exp[ée]riences?( professionnelles?)?$|^parcours( professionnel)?$/i, "experiences"],
  [/^formations?$|^dipl[ôo]mes?$|^formations? et dipl[ôo]mes$|^certifications?$|^habilitations?$/i, "formation"],
  [/^comp[ée]tences?( techniques)?$|^savoir-faire$/i, "competences"],
  [/^qualit[ée]s$|^savoir-[êe]tre$|^atouts$/i, "qualites"],
  [/^langues?$/i, "langues"],
  [/^profil$|^[àa] propos$|^r[ée]sum[ée]$/i, "profil"],
  [/^divers$|^informations?( compl[ée]mentaires| utiles)?$|^centres? d'int[ée]r[êe]ts?$|^loisirs$|^permis$/i, "divers"],
];
const DATES = /^((?:\d{1,2}\/)?\d{4})\s*(?:[-–—]|à)\s*((?:\d{1,2}\/)?\d{4}|aujourd['’]hui|auj\.?|pr[ée]sent|en cours)\s*[:,–-]?\s*(.*)$/i;
const vide = () => ({ nom: "", titre: "", contact: "", profil: "", experiences: [], formation: [], competences: [], qualites: [], langues: [], divers: [] });

export function lireCv(texte) {
  const cv = vide();
  const lignes = String(texte || "").split(/\r?\n/).map((l) => l.replace(/^[•·*\-–]\s*/, "").trim()).filter(Boolean);
  let rub = null;
  for (const l of lignes) {
    const r = RUBRIQUES.find(([re]) => re.test(l.replace(/\s*:$/, "")));
    if (r) { rub = r[1]; continue; }
    if (!rub) {
      if (!cv.nom) cv.nom = l;
      else if (/@|\d{2}[ .]?\d{2}[ .]?\d{2}/.test(l)) cv.contact = cv.contact ? cv.contact + " · " + l : l;
      else if (!cv.titre) cv.titre = l;
      else cv.profil = cv.profil ? cv.profil + " " + l : l;
      continue;
    }
    if (rub === "experiences") {
      const m = l.match(DATES);
      if (m || !cv.experiences.length) {
        const reste = m ? m[3] : l, [tete, ...det] = reste.split(/\s:\s/), i = tete.indexOf(", ");
        cv.experiences.push({
          dates: m ? `${m[1]} – ${maj(m[2].replace(/^auj\.?$/i, "aujourd'hui"))}` : "",
          poste: maj(i > 0 ? tete.slice(0, i) : tete), lieu: i > 0 ? tete.slice(i + 2) : "",
          details: det.join(" : ").split(/\s*[;,]\s+(?=[a-zàâéèêîôûç])/i).map((d) => maj(d.trim())).filter(Boolean),
        });
      } else cv.experiences[cv.experiences.length - 1].details.push(maj(l));
      continue;
    }
    if (rub === "profil") { cv.profil = cv.profil ? cv.profil + " " + l : l; continue; }
    if (rub === "qualites" || rub === "competences" || rub === "langues") { cv[rub].push(...l.split(/\s*[,;·]\s*/).map(maj).filter(Boolean)); continue; }
    cv[rub].push(l);
  }
  if (!cv.titre && cv.experiences[0]) cv.titre = cv.experiences[0].poste;   // le titre vient du CV : le poste le plus récent
  return cv;
}

/* ---------- état ---------- */
const PRESETS = {
  aere: { marge: 20, lh: 1.55, gap: 1.6, gapExp: 1.0, taille: 10.5 },
  equilibre: { marge: 17, lh: 1.45, gap: 1.25, gapExp: .8, taille: 10 },
  serre: { marge: 12, lh: 1.3, gap: .85, gapExp: .5, taille: 9.5 },
};
// accent et police vides : ceux du modèle. auto : l'espacement suit le texte pour remplir une page sans la dépasser.
const REGLAGES = () => ({ modele: MODELES[0].id, accent: null, police: null, auto: true, ...PRESETS.equilibre });
// doc : la feuille montre le CV ou la lettre. lettre : vide tant que la personne n'y a pas touché, elle suit alors le CV ; espace : ses réglages à elle.
let etat = { v: 3, doc: "cv", lettre: null, offre: "", face: false, espace: { auto: true, ...PRESETS.equilibre }, cv: vide(), ordre: Object.keys(SECTIONS), caches: [], titres: {}, places: {}, photo: {}, dessin: null, base: null, reglages: REGLAGES(), source: "exemple", ref: null };   // ref : le CV d'exemple dont on est parti

const feuille = $("feuille"), cadre = $("feuille-cadre");
let minuteur = 0, avecMoi = false;   // avecMoi : la galerie montre le CV de la personne
const ecrire = () => { clearTimeout(minuteur); minuteur = 0; try { localStorage.setItem(SAUVE, JSON.stringify(etat)); } catch { /* stockage indisponible ou plein */ } if (avecMoi) redessiner(); };
const garder = () => { clearTimeout(minuteur); minuteur = setTimeout(ecrire, 400); };
addEventListener("pagehide", () => { if (minuteur) ecrire(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && minuteur) ecrire(); });

/* ---------- la lettre : écrite depuis le CV de la feuille, et l'annonce s'il y en a une ---------- */
const enLettre = () => etat.doc === "lettre", espace = () => (enLettre() ? etat.espace : etat.reglages);
const cleLettre = () => { let n = 5381; for (const c of JSON.stringify([etat.cv, etat.offre])) n = (n * 33 ^ c.charCodeAt(0)) >>> 0; return n; };   // l'empreinte de ce dont la lettre est tirée
let brouillon = null;
function ecrite() {
  const cle = cleLettre(); if (brouillon?.cle !== cle) brouillon = { cle, ...ecrireLettre(etat.cv, { offre: etat.offre, famille: METIERS.find((m) => m.rome === etat.base?.rome)?.famille }) };
  return brouillon;
}
const lettre = () => etat.lettre || ecrite().lettre;
/** À la première correction, la lettre cesse de suivre le CV : rien de ce que la personne écrit n'est repris. */
function figer() { if (!etat.lettre) { etat.lettreCle = cleLettre(); etat.lettre = structuredClone(ecrite().lettre); } }
/** Champ de la feuille : dans le CV, sauf les titres de rubriques et la lettre. */
const racine = (k) => (/^(titres|lettre)\./.test(k) ? k : "cv." + k);

/* ---------- rendu de la feuille ---------- */
const actuel = () => modele(etat.reglages.modele);
function rendre(focus) {
  feuille.dataset.doc = etat.doc;
  feuille.innerHTML = (enLettre() ? rendreLettre(actuel(), etat, lettre(), true, etat.face) : rendreFeuille(actuel(), etat)) + '<div class="sauts ecran" aria-hidden="true"></div>';
  appliquer(); ajusterAuto(); rendreRubriques(); majExperiences(); majPhoto();
  if (focus) { const el = feuille.querySelector(`[data-k="${focus}"]`); if (el) { el.focus(); placerFin(el); } }
}
function placerFin(el) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

/* ---------- réglages : variables CSS de la feuille, mesure et échelle ---------- */
function appliquer() {
  habiller(feuille, actuel(), etat.reglages); espacer(feuille, espace()); feuille.dataset.photo = sortePhoto(etat);
  synchroniserControles(); mesurer();
}
function ajusterAuto() { if (espace().auto) { Object.assign(espace(), ajusterPage(feuille).reglages); synchroniserControles(); mesurer(); } }
let agrandi = false;
function mesurer() {
  const h = hauteurPapier(feuille), coupe = h <= A4 + 2 ? [] : coupures(feuille), pages = h <= A4 + 2 ? 1 : Math.max(2, coupe.length + 1);
  feuille.style.setProperty("--pages", pages); feuille.toggleAttribute("data-pages", pages > 1);
  const f = feuille.getBoundingClientRect(), z = f.width / feuille.offsetWidth || 1;
  feuille.querySelector(".sauts").innerHTML = coupe.map((x, i) => `<span style="top:${Math.round((x.getBoundingClientRect().top - f.top) / z - 6)}px">Page ${i + 2}</span>`).join("");
  const p = $("modele-pages");
  p.textContent = pages === 1 ? "Tient sur 1 page" : `${pages} pages`;
  p.dataset.ok = pages === 1 ? "1" : "0";
  $("modele-ajuster").hidden = pages === 1;
  const w = cadre.clientWidth, k = agrandi ? 1 : Math.min(1.1, w / feuille.offsetWidth);
  feuille.style.transform = `scale(${k})`; feuille.style.setProperty("--k", k);   // au doigt, les boutons compensent la réduction
  cadre.style.height = `${Math.ceil(Math.max(feuille.offsetHeight, A4) * k)}px`;
}
new ResizeObserver(() => mesurer()).observe(cadre);
// Une police du modèle qui arrive change la hauteur du texte.
document.fonts?.addEventListener?.("loadingdone", () => { ajusterAuto(); mesurer(); });
document.fonts?.ready.then(() => { ajusterAuto(); mesurer(); });

// Ajuster : tout l'espace de la page, sans la dépasser ni descendre sous des tailles lisibles.
function ajuster() {
  const { reglages, tient } = ajusterPage(feuille, true);
  Object.assign(espace(), reglages, { auto: tient }); appliquer(); garder(); const quoi = enLettre() ? "la lettre" : "le CV";
  annoncer(tient ? `${maj(quoi)} tient maintenant sur une page.` : `Même resserré, ${quoi} dépasse une page : retirez ${enLettre() ? "un paragraphe" : "une ligne ou une rubrique"}.`);
}

/* ---------- édition sur la feuille ---------- */
function chemin(k) { const p = k.split("."); return { parent: p.slice(0, -1).reduce((o, c) => o[c], etat), cle: p[p.length - 1], p }; }
feuille.addEventListener("input", (e) => {
  const el = e.target.closest("[data-k]"); if (!el) return;
  const k = el.dataset.k, t = el.textContent.replace(/\u00a0/g, " ");
  faitMien();
  if (k.startsWith("titres.")) etat.titres[k.slice(7)] = t.trim();
  else if (PUCES.has(k)) etat.cv[k] = t.split(/\s*[·,;]\s*/).map((x) => x.trim()).filter(Boolean);
  else { if (k.startsWith("lettre.")) figer(); const { parent, cle } = chemin(racine(k)); parent[cle] = t; }
  const rub = el.closest(".cv-rub");   // une rubrique sans texte ne s'imprime pas
  if (rub) rub.classList.toggle("cv-vide", ![...rub.querySelectorAll("[data-k]:not([data-k^='titres'])")].some((x) => x.textContent.trim()));
  // Un blanc rempli perd son surlignage, et sa ligne redevient imprimable.
  el.querySelectorAll("mark.blanc").forEach((m) => { if (!BLANC.test(m.textContent)) m.classList.remove("blanc"); });
  if (el.matches(".a-completer") || el.querySelector(".a-completer")) [el, ...el.querySelectorAll(".a-completer")].forEach((x) => { if (x.matches(".a-completer") && !BLANC.test(x.textContent)) x.classList.replace("a-completer", "pret"); });
  if (k === "nom") { const s = feuille.querySelector(".lettre-signe"); if (s) s.textContent = t; }
  if (k === "nom") etat.dessin = null;   // le nom change : le portrait du personnage s'en va
  if (k === "nom" && feuille.querySelector(".cv-photo")) majInitiales();
  if (/\.(poste|lieu)$/.test(k)) majExperiences();
  garder(); mesurer(); direEtat(); if ($("modele-pages").dataset.ok === "0") reajuster();
});
let delai = 0;
const reajuster = () => { clearTimeout(delai); delai = setTimeout(ajusterAuto, 500); };   // le texte déborde : on resserre, une fois la frappe posée
// Une liste ou un nom modifiés retrouvent leur mise en forme (pastilles, pictogrammes, niveaux, deux graisses) quand on les quitte.
let touche = null;
feuille.addEventListener("input", (e) => { touche = e.target.closest("[data-k]"); });
feuille.addEventListener("focusout", (e) => {
  const el = e.target.closest?.("[data-k]"); if (!el || el !== touche) return;
  const k = el.dataset.k; touche = null;
  if (el.matches(".cv-puces, .cv-contact")) el.innerHTML = enListe(PUCES.has(k) ? etat.cv[k].join(" · ") : etat.cv.contact, k);
  else if (k === "nom" && actuel().duo) el.innerHTML = enDuo(etat.cv.nom);
  if (enLettre() && !etat.lettre && !k.startsWith("lettre.")) { const vers = e.relatedTarget?.closest?.("#feuille [data-k]")?.dataset.k; requestAnimationFrame(() => { rendre(vers); direEtat(); }); }   // l'objet et la date suivent le métier et la ville
  direEtat();
});
// Un clic sur un blanc, ou sur un texte de l'exemple, le sélectionne en entier : il suffit de taper. Un second clic place le curseur.
const choisir = (x) => { const r = document.createRange(); r.selectNodeContents(x); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
let dejaDedans = null;
feuille.addEventListener("pointerdown", (e) => { const el = e.target.closest?.("[data-k]"); dejaDedans = el && el === document.activeElement ? el : null; });
feuille.addEventListener("click", (e) => {
  const m = e.target.closest?.("mark.blanc"); if (m) return choisir(m);
  const el = e.target.closest?.("[data-k]"); if (!el || el === dejaDedans || el.dataset.k.startsWith("titres.") || !getSelection().isCollapsed) return;
  const morceau = el.matches(".cv-puces, .cv-contact") ? e.target.closest(".pret") : el;
  if (morceau && connus().has(morceau.textContent.replace(/\u00a0/g, " ").trim())) choisir(morceau);
});
feuille.addEventListener("keydown", (e) => {
  const el = e.target.closest?.("[data-k]"); if (!el) return;
  const k = el.dataset.k, p = k.split("."), estLigne = el.matches("li, .lettre-p"); if (estLigne && k.startsWith("lettre.") && /^(Enter|Backspace)$/.test(e.key) && (e.key === "Enter" || !el.textContent)) figer();
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!estLigne) return;                                   // un nom, un titre, une date : une seule ligne
    const j = Number(p.pop()), tab = chemin(racine(p.join(".") + ".x")).parent;
    faitMien(); tab.splice(j + 1, 0, ""); garder(); rendre(`${p.join(".")}.${j + 1}`);
  } else if (e.key === "Backspace" && estLigne && !el.textContent) {
    const j = Number(p.pop()), tab = chemin(racine(p.join(".") + ".x")).parent;
    if (tab.length <= 1) return;
    e.preventDefault(); faitMien(); tab.splice(j, 1); garder(); rendre(`${p.join(".")}.${Math.max(0, j - 1)}`);
  }
});
feuille.addEventListener("paste", (e) => {   // on colle du texte, jamais de mise en forme
  if (!e.target.closest?.("[data-k]")) return;
  e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData?.getData("text/plain") || "").replace(/\s*\n\s*/g, " "));
});
feuille.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const xs = etat.cv.experiences, i = Number(b.dataset.i);
  if (b.dataset.act !== "photo" && b.dataset.act !== "retirer") faitMien();
  switch (b.dataset.act) {
    case "photo": $("photo-fichier").click(); break;
    case "experience": xs.push({ poste: "", lieu: "", dates: "", details: [""] }); garder(); rendre(`experiences.${xs.length - 1}.poste`); break;
    case "retirer": if (confirm("Supprimer cette expérience ?")) { faitMien(); xs.splice(i, 1); garder(); rendre(); direEtat(); annoncer("Expérience supprimée."); } break;
    case "monter": if (i > 0) { [xs[i - 1], xs[i]] = [xs[i], xs[i - 1]]; garder(); rendre(); feuille.querySelector(`[data-act="monter"][data-i="${i - 1}"]`)?.focus(); } break;
    case "descendre": if (i < xs.length - 1) { [xs[i + 1], xs[i]] = [xs[i], xs[i + 1]]; garder(); rendre(); feuille.querySelector(`[data-act="descendre"][data-i="${i + 1}"]`)?.focus(); } break;
    case "ligne": { const tab = chemin("cv." + b.dataset.cle + ".x").parent; tab.push(""); garder(); rendre(`${b.dataset.cle}.${tab.length - 1}`); break; }
  }
});

/* ---------- panneau de réglages ---------- */
const annonce = $("modele-annonce");
const annoncer = (t) => { annonce.textContent = ""; requestAnimationFrame(() => { annonce.textContent = t; }); };

// Onglets
const onglets = [...document.querySelectorAll('[role="tab"]')];
function ouvrir(o, focus = false) {
  onglets.forEach((x) => { const oui = x === o; x.setAttribute("aria-selected", oui); x.tabIndex = oui ? 0 : -1; $(x.getAttribute("aria-controls")).hidden = !oui; });
  if (focus) o.focus();
}
onglets.forEach((o, i) => {
  o.addEventListener("click", () => ouvrir(o));
  o.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: onglets.length - 1 - i }[e.key];
    if (d !== undefined) { e.preventDefault(); const l = onglets.filter((x) => !x.hidden); ouvrir(l[(l.indexOf(o) + (e.key === "Home" ? -l.indexOf(o) : e.key === "End" ? l.length - 1 - l.indexOf(o) : d) + l.length) % l.length], true); }
  });
});

/* ---------- le CV d'exemple : un personnage par modèle, ou le métier choisi ---------- */
let pour = null;   // { m, titre, base } : métier choisi ; toute la galerie se remplit pour lui
function exemplePour(id) {
  const n = MODELES.findIndex((m) => m.id === id), d = EXEMPLES_CV.find((x) => x.id === id) || EXEMPLES_CV[0];
  return pour ? { ...cvDuMetier(pour.m, pour.base, n, pour.titre), intitule: pour.titre, dessin: enTenue(d.dessin, pour.m.famille) } : d;
}
function prendreExemple(id = actuel().id) {
  const d = exemplePour(id);
  Object.assign(etat, { cv: structuredClone(d.cv), ref: structuredClone(d.cv), dessin: d.dessin, source: "exemple", titres: {}, base: pour ? { rome: pour.m.rome, titre: pour.titre, coches: structuredClone(d.poses) } : null, lettre: null });
}
const marquerExemple = () => { $("galerie-mien").hidden = etat.source !== "vous" || !etat.cv.nom; };
/** La première correction fait de l'exemple le CV de la personne : changer de modèle ne l'écrase plus. */
function faitMien() { if (etat.source === "exemple") { etat.source = "vous"; marquerExemple(); } }

/* Ce qui vient encore de l'exemple. Le métier visé n'en fait pas partie : c'est la personne qui l'a choisi. */
const champs = (cv) => [["nom", [cv.nom]], ["contact", String(cv.contact || "").split(" · ")], ["profil", [cv.profil]],
  ...cv.experiences.flatMap((e, i) => [...["poste", "lieu", "dates"].map((c) => [`experiences.${i}.${c}`, [e[c]]]), ...e.details.map((d, j) => [`experiences.${i}.details.${j}`, [d]])]),
  ...["formation", "divers"].flatMap((r) => cv[r].map((x, j) => [`${r}.${j}`, [x]])), ...[...PUCES].map((r) => [r, cv[r]])];
let vientDe = null, textesRef = new Set();
function connus() { if (vientDe !== etat.ref) { vientDe = etat.ref; textesRef = new Set(etat.ref ? champs(etat.ref).flatMap(([, l]) => l).map((x) => String(x || "").trim()).filter(Boolean) : []); } return textesRef; }
/** Champs de la feuille où il reste un texte de l'exemple. */
function restes() {
  if (etat.source !== "vous" || !etat.ref) return [];
  if (enLettre()) return restesLettre();
  const c = connus(), l = champs(etat.cv).filter(([k, v]) => !etat.caches.includes(k.split(".")[0]) && v.some((x) => x && x.trim() !== etat.cv.titre && c.has(x.trim()))).map(([k]) => k);
  if (etat.dessin && actuel().photo && !etat.photo?.src) l.push("portrait");
  return l;
}
/** Dans la lettre, un texte de l'exemple se retrouve au milieu d'une phrase : on le cherche mot pour mot, sans tenir compte de la ponctuation. */
const plat = (t) => ` ${String(t || "").toLowerCase().replace(/[^a-zà-ÿœ0-9@']+/g, " ").trim()} `;
function restesLettre() {
  const c = connus(), l = lettre(), mots = [...c].filter((x) => x.length > 3 && x !== etat.cv.titre).map(plat), dit = (t) => { const p = plat(t); return mots.some((m) => p.includes(m)); };
  const r = [["nom", etat.cv.nom], ...["debut", etat.face && l.pairs.length ? "" : "preuves", "suite"].filter(Boolean).flatMap((k) => l[k].map((t, i) => [`lettre.${k}.${i}`, t])), ...(etat.face ? l.pairs.map((p, i) => [`lettre.pairs.${i}.1`, p[1]]) : [])].filter(([, t]) => dit(t)).map(([k]) => k);
  if (String(etat.cv.contact || "").split(" · ").some((x) => c.has(x.trim()))) r.push("contact");
  if (etat.dessin && actuel().photo && !etat.photo?.src) r.push("portrait");
  return r;
}
$("modele-exemple").addEventListener("click", () => {
  if (etat.source === "vous" && !confirm(`Remettre l'exemple ? Vos corrections sur la feuille${etat.lettre ? " et sur la lettre" : ""} seront perdues.`)) return;
  prendreExemple(); marquerExemple(); rendre(); garder(); direEtat(); rendreBase(); annoncer("Exemple remis sur la feuille.");
});

// Votre CV
$("modele-remplir").addEventListener("click", () => {
  const t = $("modele-cv").value.trim(), aide = $("modele-aide");
  if (t.split(/\s+/).length < 15) { aide.textContent = "Collez au moins quelques lignes de votre CV : nom, expériences, formation."; aide.classList.add("erreur"); $("modele-cv").focus(); return; }
  aide.classList.remove("erreur"); aide.textContent = "Une rubrique par titre (Expériences, Formation, Compétences…), une expérience par ligne qui commence par ses dates.";
  if (etat.source === "vous" && !confirm(`Remplacer le CV de la feuille par ce texte ? Vos corrections sur la feuille${etat.lettre ? " et sur la lettre" : ""} seront perdues.`)) return;
  etat.cv = lireCv(t); etat.lettre = null; etat.source = "vous"; etat.ref = null; etat.dessin = null; etat.titres = {}; if (etat.base) etat.base.coches = {}; marquerExemple(); rendre(); garder(); direEtat(); rendreBase();
  document.querySelector(".modele-barre").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
});
$("modele-vider").addEventListener("click", () => {
  if (!confirm(`Repartir d'une feuille vide ?${etat.lettre || etat.offre ? " La lettre et l'annonce collée seront effacées aussi." : ""}`)) return;
  etat.lettre = null; etat.offre = ""; $("lettre-offre").value = ""; etat.cv = vide(); etat.cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] }); etat.source = "vous"; etat.ref = null; etat.dessin = null; etat.titres = {}; if (etat.base) etat.base.coches = {};
  marquerExemple(); rendre("nom"); garder(); direEtat(); rendreBase();
});

/* ---------- partir d'un métier : les lignes prêtes de sa base, à cocher une par une ---------- */
// Sur un exemple, le métier choisi remplit la feuille et les cases disent ce qui y est posé. Sur le CV de la personne, rien n'est posé d'office.
const RANGS = [[1, "Indispensable"], [2, "Souhaité"], [3, "Un plus"]];
const CIBLE = { D: "formation", H: "formation", P: "divers", L: "langues", Q: "qualites", O: "competences", "": "competences" };
let base = null, metier = null;
$("metiers-liste").innerHTML = METIERS.map((m) => `<option value="${esc(nomMetier(m))}"></option>`).join("");
/** Texte posé sur la feuille : les rubriques en ligne (compétences, langues) prennent la forme courte. */
function texteLigne(x, mission) {
  if (x.lettre === "L") return `${x.ligne.split(",")[0]} ([niveau])`;
  if (x.lettre === "O" || (x.lettre === "" && !mission)) return /\sou\s/.test(x.texte) ? `[${x.texte} : gardez le vôtre]` : x.texte;
  return x.ligne;
}
async function choisirMetier(m, saisie = "", complete = false) {
  if (!m) return;
  const b = await chargerBase(m); if (!b) { etat.base = { rome: m.rome, coches: {} }; return rendreBase(); }
  pour = { m, base: b, titre: accorder(m, saisie, complete) };
  if (etat.source === "exemple") prendreExemple();
  else { if (!etat.cv.titre) etat.cv.titre = pour.titre; if (etat.base?.rome !== m.rome) etat.base = { rome: m.rome, coches: {} }; etat.base.titre = pour.titre; }
  marquerExemple(); rendre(); garder(); direEtat(); ecrireMetier(); ranger(); if (!avecMoi) redessiner();
  await rendreBase();
}
/** Plus de métier : la galerie retrouve ses personnages. */
function oublierMetier() { if (!pour) return; pour = null; if (etat.source === "exemple") prendreExemple(); else etat.base = null; rendre(); garder(); direEtat(); ecrireMetier(); ranger(); if (!avecMoi) redessiner(); rendreBase(); }
function ecrireMetier() {
  for (const c of champsMetier) if (c !== document.activeElement || !pour) c.value = pour ? pour.titre : "";
  $("galerie-dit").textContent = pour ? `Les ${NB} modèles sont remplis pour : ${pour.titre.charAt(0).toLowerCase() + pour.titre.slice(1)}. Ouvrez celui qui vous plaît.` : "427 métiers prêts, du cariste à l'infirmière.";
}
async function rendreBase() {
  const boite = $("base-lignes"), m = METIERS.find((x) => x.rome === etat.base?.rome);
  metier = m || null; if (!m) { boite.innerHTML = ""; base = null; return; }
  base = await chargerBase(m);
  if (metier !== m) return;
  if (!base) { boite.innerHTML = `<p class="m-note erreur">Les lignes de ce métier ne se sont pas chargées. Vérifiez votre connexion et réessayez.</p>`; return; }
  boite.innerHTML = `<p class="m-note">Gardez cochée une ligne si elle est vraie pour vous, décochez les autres. Une ligne ajoutée peut avoir des [blancs] : remplissez-les, ou effacez-les.</p>
    <label class="base-ou" for="base-exp" id="base-ou">Poser les missions dans<select id="base-exp"></select></label>
    ${RANGS.map(([n, titre]) => { const ls = base.map((x, i) => [x, i]).filter(([x]) => x.niveau === n && x.lettre !== "E"); return ls.length ? `<fieldset><legend>${titre}</legend>${ls.map(([x, i]) =>
      `<label><input type="checkbox" data-base="${i}" ${etat.base.coches[i] ? "checked" : ""}><span>${esc(x.texte)}</span></label>`).join("")}</fieldset>` : ""; }).join("")}
    ${conseil(m)}<p class="m-note">Attentes habituelles, pas une annonce : <a href="metiers/${esc(ficheMetier(m))}.html#base">voir la fiche du métier</a>.</p>`;
  majExperiences();
}
/** Le modèle dessiné pour cette famille de métiers, s'il y en a un et qu'il n'est pas déjà choisi. */
const POUR_FAMILLE = { administratif: "registre", banque: "registre", batiment: "plan", industrie: "plan", commerce: "vitrine", logistique: "bordereau", numerique: "terminal", restauration: "a-la-carte", sante: "soin" };
function conseil(m) {
  const x = MODELES.find((y) => y.id === POUR_FAMILLE[m.famille]);
  return x && x.id !== etat.reglages.modele ? `<p class="m-note conseil">Un modèle est dessiné pour ce domaine : <button type="button" class="lien" data-modele="${x.id}">essayer « ${esc(x.nom)} »</button></p>` : "";
}
$("base-lignes").addEventListener("click", (e) => { const b = e.target.closest("button[data-modele]"); if (b) { choisirModele(b.dataset.modele); b.closest("p").remove(); } });
/** Expérience où se posent les missions cochées : le choix suit ce qui est écrit sur la feuille. */
function majExperiences() {
  const sel = $("base-exp"); if (!sel) return;
  const xs = etat.cv.experiences, n = Math.min(Number(sel.value) || 0, Math.max(0, xs.length - 1));
  sel.innerHTML = xs.map((x, i) => `<option value="${i}">${esc([x.poste || `Expérience ${i + 1}`, x.lieu].filter(Boolean).join(", ").slice(0, 60))}</option>`).join("");
  sel.value = n; $("base-ou").hidden = xs.length < 2;
}
$("base-lignes").addEventListener("change", (e) => {
  const i = e.target.dataset?.base; if (i === undefined || !base) return;
  const x = base[i], cv = etat.cv; faitMien();
  if (e.target.checked) {
    const n = Number($("base-exp")?.value ?? 0), exp = x.lettre === "" ? cv.experiences[n] : null, valeur = texteLigne(x, !!exp);
    const tab = exp ? exp.details : cv[CIBLE[x.lettre]], morceaux = PUCES.has(CIBLE[x.lettre]) && !exp ? (x.lettre === "Q" ? valeur.split(/\s*,\s*/).map(maj) : [valeur]) : [valeur];
    if (tab.length === 1 && !tab[0]) tab.length = 0;
    const poses = morceaux.filter((v) => !tab.includes(v)); tab.push(...poses);
    etat.base.coches[i] = poses;
    rendre(); annoncer(`Ajouté : ${valeur}`);
    const el = [...feuille.querySelectorAll("mark.blanc, li, .cv-puces")].find((y) => poses.some((v) => (y.closest("[data-k]") || y).textContent.includes(v)));
    el?.closest("[data-k]")?.animate?.(calme ? [] : [{ background: "#ffe3d8" }, { background: "transparent" }], 1200);
  } else {
    const poses = etat.base.coches[i] || []; delete etat.base.coches[i];
    let reste = 0;
    for (const v of poses) {
      const tab = [...cv.experiences.map((y) => y.details), cv.formation, cv.competences, cv.qualites, cv.langues, cv.divers].find((t) => t.includes(v));
      if (tab) tab.splice(tab.indexOf(v), 1); else reste++;
    }
    rendre(); annoncer(reste ? "Vous avez modifié cette ligne : elle reste sur la feuille. Effacez-la là-bas si besoin." : "Ligne retirée.");
    if (reste) $("modele-etat").textContent = "Vous avez modifié cette ligne : elle reste sur la feuille.";
  }
  garder(); if (!e.target.checked && $("modele-etat").textContent.startsWith("Vous avez modifié")) return; direEtat();
});
// Deux champs pour le même métier : au-dessus de la galerie, et dans l'éditeur.
const champsMetier = [$("galerie-metier"), $("metier-base")];
let attenteMetier;
for (const c of champsMetier) {
  c.addEventListener("input", () => {
    clearTimeout(attenteMetier);
    attenteMetier = setTimeout(() => {
      const v = c.value.trim(), m = chercherMetier(v), aide = $(c.id + "-aide"); aide.hidden = !v || !!m || v.length < 3;
      if (!v) return oublierMetier();
      if (!m || pour?.m === m && pour.titre === accorder(m, v)) return;
      if (etat.source === "vous" && Object.keys(etat.base?.coches || {}).length && accorder(m, v).toLowerCase() !== v.toLowerCase()) return;   // des lignes sont cochées : on attend un nom complet
      choisirMetier(m, v);
    }, 350);
  });
  c.addEventListener("change", () => { const v = c.value, m = chercherMetier(v); if (!m) return; clearTimeout(attenteMetier); if (pour?.m !== m || accorder(m, v, true) !== pour.titre) choisirMetier(m, v, true).then(() => { if (pour) c.value = pour.titre; }); else c.value = pour.titre; });
  c.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); c.dispatchEvent(new Event("change")); } });
}

/* ---------- vers l'atelier : comparer ce CV à une offre ---------- */
const comparer = () => {
  const cv = texteDuCv(etat.cv, etat.caches); let offre = "";
  try { offre = JSON.parse(sessionStorage.getItem(PASSE) || "null")?.offre || ""; } catch { /* */ }
  // Au retour, ce même texte ne doit pas écraser la feuille.
  etat.texteVenu = cv; ecrire();
  try { sessionStorage.setItem(PASSE, JSON.stringify({ offre, cv })); } catch { /* stockage indisponible */ }
  location.href = `atelier.html${!offre && etat.base ? `?metier=${ficheMetier(metier || METIERS.find((m) => m.rome === etat.base.rome))}` : ""}`;
};
$("modele-mesurer").addEventListener("click", () => verifier(comparer, "comparer"));

/* ---------- la galerie ---------- */
const galerie = $("galerie-liste"), NB = MODELES.length;
let genre = "tous", toutVoir = false;
galerie.innerHTML = MODELES.map((m) => `<label class="cm" data-id="${m.id}"><input type="radio" name="modele" value="${m.id}"><span class="cm-vue" aria-hidden="true"></span><span class="cm-nom"><b>${esc(m.nom)}</b><small></small></span></label>`).join("");
const cartes = [...galerie.children];
// Le métier choisi fait passer devant les modèles dessinés pour son domaine.
function ranger() {
  const d = (pour && DOMAINE[pour.m.famille]) || [], rang = (c) => { const i = d.indexOf(c.dataset.id); return i < 0 ? d.length : i; };
  galerie.append(...[...cartes].sort((a, b) => rang(a) - rang(b)));
  for (const c of cartes) { const m = modele(c.dataset.id); c.querySelector("small").textContent = pour ? m.pour || m.note : EXEMPLES_CV.find((x) => x.id === m.id).intitule; }
  trier();
}
$("galerie-filtres").innerHTML = GENRES.map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === "tous"}">${t} <small>${MODELES.filter((m) => estDuGenre(m, g)).length}</small></button>`).join("");
// Chaque aperçu est une vraie feuille, dessinée quand on s'en approche.
const echelle = () => { const v = galerie.querySelector(".cm:not([hidden]) .cm-vue"); if (v) galerie.style.setProperty("--kv", v.clientWidth / 793.7); };
new ResizeObserver(echelle).observe(galerie);
const premieres = (m) => Promise.all([m.titre, m.texte].flatMap((f) => [400, 700].map((g) => document.fonts.load(`${g} 12px ${POLICES[f].split(",")[0]}`)))).catch(() => {});
function dessiner(c) {
  const m = modele(c.dataset.id), d = exemplePour(m.id), f = document.createElement("div");
  const e = avecMoi ? { ...etat, dessin: null } : { cv: d.cv, dessin: d.dessin, ordre: Object.keys(SECTIONS), caches: [] };
  f.className = "feuille"; f.dataset.doc = etat.doc; f.dataset.photo = sortePhoto(e); habiller(f, m);
  f.innerHTML = enLettre() ? rendreLettre(m, e, avecMoi ? lettre() : ecrireLettre(e.cv, { remplie: true }).lettre, false, avecMoi && etat.face) : rendreFeuille(m, e, false);
  c.querySelector(".cm-vue").replaceChildren(f); ajusterPage(f); premieres(m).then(() => { if (f.isConnected) { ajusterPage(f); f.classList.add("prete"); } });
}
const file = [], suivant = () => { dessiner(file[0]); file.shift(); if (file.length) setTimeout(suivant); };   // un aperçu à la fois : la page répond pendant qu'ils se dessinent
const guetteur = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { guetteur.unobserve(x.target); file.push(x.target); if (file.length === 1) setTimeout(suivant); } }), { rootMargin: "500px 0px" });
function trier() {
  const parRangee = Math.max(2, Math.round(galerie.clientWidth / 235)), max = toutVoir || genre !== "tous" ? NB : parRangee * (parRangee < 4 ? 3 : 2); let n = 0;
  for (const c of galerie.children) c.hidden = !(estDuGenre(modele(c.dataset.id), genre) && n++ < max);
  $("galerie-plus").hidden = n <= max; $("galerie-plus").textContent = `Voir les ${NB} modèles`; echelle();
}
const redessiner = () => { for (const c of galerie.children) { guetteur.unobserve(c); guetteur.observe(c); } };   // l'ancien aperçu reste jusqu'au nouveau
$("galerie-filtres").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-g]"); if (!b) return;
  genre = b.dataset.g; $("galerie-filtres").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); trier();
  annoncer(`${galerie.querySelectorAll(".cm:not([hidden])").length} modèles affichés.`);
});
$("galerie-plus").addEventListener("click", () => { const vus = galerie.querySelectorAll(".cm:not([hidden])").length; toutVoir = true; trier(); galerie.children[vus]?.querySelector("input").focus({ preventScroll: true }); });
$("galerie-moi").addEventListener("change", (e) => { avecMoi = e.target.checked; redessiner(); });
const allerFeuille = () => document.querySelector(".modele-barre").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
function choisirModele(id, dire = true) {
  const m = modele(id); etat.reglages.modele = m.id;
  if (etat.source === "exemple") { prendreExemple(m.id); marquerExemple(); }
  rendre(); garder(); direEtat(); if (pour) rendreBase(); if (dire) annoncer(`Modèle ${m.nom}.`);
}
galerie.addEventListener("change", (e) => choisirModele(e.target.value));
galerie.addEventListener("click", (e) => { if (e.target.name === "modele" && e.detail !== 0 || e.target.closest(".cm-vue")) requestAnimationFrame(allerFeuille); });
const voisin = (d) => { const l = [...galerie.children].map((c) => modele(c.dataset.id)).filter((m) => estDuGenre(m, genre)), i = l.findIndex((m) => m.id === etat.reglages.modele); choisirModele(l[(i + d + l.length) % l.length].id); };
$("modele-avant").addEventListener("click", () => voisin(-1)); $("modele-apres").addEventListener("click", () => voisin(1));

/* ---------- couleur, police, espace ---------- */
$("choix-couleur").insertAdjacentHTML("beforeend", `<label><input type="radio" name="accent" value=""><span class="auto"><span class="sr-only">Couleur du modèle</span></span></label>${COULEURS.map(([c, n]) => `<label><input type="radio" name="accent" value="${c}"><span style="--c:${c}"><span class="sr-only">${n}</span></span></label>`).join("")}<label class="libre" title="Votre couleur"><input type="color" id="accent-libre" value="#2a4fb5"><span><span class="sr-only">Votre couleur</span></span></label>`);
$("choix-police").insertAdjacentHTML("beforeend", [["", "Du modèle", "Comme il est dessiné"], ["schibsted", "Schibsted", "Droite, nette"], ["outfit", "Outfit", "Ronde, moderne"], ["nunito", "Nunito", "Douce"], ["arial", "Arial", "Standard"], ["montserrat", "Montserrat", "Large, actuelle"], ["lora", "Lora", "Serif"], ["fraunces", "Fraunces", "Serif à caractère"], ["georgia", "Georgia", "Serif classique"]].map(([v, n, d]) => `<label><input type="radio" name="police" value="${v}"><span><b style='font-family:${POLICES[v] || "inherit"}'>${n}</b><small>${d}</small></span></label>`).join(""));
for (const cle of ["accent", "police"]) document.querySelectorAll(`input[name="${cle}"]`).forEach((r) => r.addEventListener("change", () => { etat.reglages[cle] = r.value || null; appliquer(); ajusterAuto(); garder(); }));
$("accent-libre").addEventListener("input", (e) => { etat.reglages.accent = e.target.value; appliquer(); garder(); });
const curseurs = { taille: ["modele-taille", (v) => `${String(v).replace(".", ",")} pt`], marge: ["modele-marge", (v) => `${v} mm`], lh: ["modele-lh", (v) => String(v).replace(".", ",")], gap: ["modele-gap", (v) => String(v).replace(".", ",")], gapExp: ["modele-gapexp", (v) => String(v).replace(".", ",")] };
for (const [cle, [id]] of Object.entries(curseurs)) $(id).addEventListener("input", (e) => { Object.assign(espace(), { [cle]: Number(e.target.value), auto: false }); appliquer(); garder(); });
document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { Object.assign(espace(), PRESETS[b.dataset.preset], { auto: false }); appliquer(); garder(); annoncer(`Espacement « ${b.textContent.trim()} » appliqué.`); }));
$("modele-auto").addEventListener("change", (e) => { espace().auto = e.target.checked; ajusterAuto(); appliquer(); garder(); });
$("modele-ajuster").addEventListener("click", ajuster);
function synchroniserControles() {
  const r = etat.reglages, m = actuel();
  for (const [nom, v] of [["modele", m.id], ["accent", r.accent || ""], ["police", r.police || ""]]) { const x = [...document.querySelectorAll(`input[name="${nom}"]`)].find((y) => y.value === v); document.querySelectorAll(`input[name="${nom}"]:checked`).forEach((y) => { y.checked = false; }); if (x) x.checked = true; }
  const libre = r.accent && !COULEURS.some(([c]) => c === r.accent); $("accent-libre").parentElement.classList.toggle("choisie", !!libre); if (libre) $("accent-libre").value = r.accent;
  $("choix-couleur").style.setProperty("--du-modele", m.accent);
  $("modele-nom").textContent = m.nom; const x = espace(); $("modele-auto").checked = x.auto;
  for (const [cle, [id, fmt]] of Object.entries(curseurs)) { $(id).value = x[cle]; $(id + "-v").textContent = fmt(x[cle]); }
}

/* ---------- photo : gardée dans ce navigateur, jamais envoyée ---------- */
function majInitiales() { const z = feuille.querySelector(".cv-photo"), neuve = document.createElement("div"); neuve.innerHTML = rendreFeuille(actuel(), etat); const n = neuve.querySelector(".cv-photo"); if (n) { z.replaceWith(n); feuille.dataset.photo = sortePhoto(etat); } }
function majPhoto() {
  const p = etat.photo || {}, place = !!actuel().photo;
  $("photo-ajouter").textContent = p.src ? "Changer la photo" : "Ajouter ma photo"; $("photo-retirer").hidden = $("photo-cadre").hidden = !p.src;
  $("photo-y").value = p.y ?? 30; $("photo-z").value = p.z ?? 1; $("photo-sans").checked = p.sans === "rien"; $("photo-sans-l").hidden = !!p.src || !place;
  $("photo-note").textContent = place ? "Facultative : aucune loi ne l'exige en France. Elle reste dans ce navigateur." : `Le modèle ${actuel().nom} n'affiche pas de photo. Le filtre « Avec photo » montre ceux qui en ont une.`;
}
async function lirePhoto(fichier) {
  const im = await createImageBitmap(fichier), k = Math.min(1, 720 / Math.max(im.width, im.height)), c = document.createElement("canvas");
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); im.close?.();
  return c.toDataURL("image/jpeg", .86);
}
$("photo-ajouter").addEventListener("click", () => $("photo-fichier").click());
$("photo-fichier").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { etat.photo = { ...etat.photo, src: await lirePhoto(f), y: 30, z: 1 }; } catch { $("photo-note").textContent = "Cette image ne s'ouvre pas. Essayez une photo JPEG ou PNG."; annoncer("Cette image ne s'ouvre pas."); return; }
  faitMien(); etat.dessin = null; rendre(); garder(); direEtat(); annoncer(actuel().photo ? "Photo ajoutée." : "Photo gardée : elle s'affichera avec un modèle qui a une place pour elle.");
});
$("photo-retirer").addEventListener("click", () => { etat.photo = { sans: etat.photo.sans }; rendre(); garder(); $("photo-ajouter").focus(); annoncer("Photo retirée."); });
for (const [id, cle] of [["photo-y", "y"], ["photo-z", "z"]]) $(id).addEventListener("input", (e) => { etat.photo[cle] = Number(e.target.value); majInitiales(); garder(); });
$("photo-sans").addEventListener("change", (e) => { etat.photo = { ...etat.photo, sans: e.target.checked ? "rien" : "" }; rendre(); garder(); });

// Rubriques : afficher, masquer, ordonner, et changer de colonne quand le modèle en a deux
const titreDe = (id) => etat.titres[id] || SECTIONS[id];
const colonneDe = (id) => etat.ordre.filter((x) => estACote(actuel(), etat, x) === estACote(actuel(), etat, id));
function rendreRubriques() {
  const m = actuel(), ligne = (id, i, l) => { const t = titreDe(id), b = (act, dire, signe, non) => bouton(act, dire, signe, `data-r="${id}" ${non ? "disabled" : ""}`).replace("ecran ", ""); return `<li>
    <label><input type="checkbox" data-voir="${id}" ${etat.caches.includes(id) ? "" : "checked"}> ${esc(t)}</label>
    <span>${m.cote && id !== "experiences" ? b("r-colonne", `Mettre ${t} dans l'autre colonne`, "⇄") : ""}${b("r-monter", `Monter ${t}`, "↑", i === 0)}${b("r-descendre", `Descendre ${t}`, "↓", i === l.length - 1)}</span>
  </li>`; };
  const [main, cote] = [false, true].map((c) => etat.ordre.filter((id) => estACote(m, etat, id) === c));
  $("modele-rubriques").innerHTML = (m.cote ? '<li class="col">Grande colonne</li>' : "") + main.map(ligne).join("") + (m.cote ? '<li class="col">Petite colonne</li>' : "") + cote.map(ligne).join("");
}
$("modele-rubriques").addEventListener("change", (e) => {
  const id = e.target.dataset.voir; if (!id) return;
  etat.caches = e.target.checked ? etat.caches.filter((x) => x !== id) : [...etat.caches, id];
  rendre(); garder(); $("modele-rubriques").querySelector(`[data-voir="${id}"]`)?.focus();
});
$("modele-rubriques").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-r]"); if (!b) return;
  const id = b.dataset.r, act = b.dataset.act, o = etat.ordre, l = colonneDe(id);
  if (act === "r-colonne") etat.places = { ...etat.places, [id]: estACote(actuel(), etat, id) ? "main" : "cote" };
  else { const autre = l[l.indexOf(id) + (act === "r-monter" ? -1 : 1)]; if (!autre) return; const i = o.indexOf(id), j = o.indexOf(autre); [o[i], o[j]] = [o[j], o[i]]; }
  rendre(); garder();
  const suite = [...$("modele-rubriques").querySelectorAll(`button[data-r="${id}"]`)]; (suite.find((x) => x.dataset.act === act && !x.disabled) || suite.find((x) => !x.disabled))?.focus();
  const n = colonneDe(id); annoncer(act === "r-colonne" ? `${titreDe(id)} : ${estACote(actuel(), etat, id) ? "petite" : "grande"} colonne.` : `${titreDe(id)} : position ${n.indexOf(id) + 1} sur ${n.length}.`);
});

// Barre de l'aperçu
$("modele-pdf").addEventListener("click", () => { document.activeElement?.blur(); verifier(() => window.print(), "enregistrer"); });
// Le navigateur propose le titre de la page comme nom de fichier : « CV Camille Martin, barman ».
const nomFichier = () => { const l = enLettre(), qui = etat.cv.nom.trim(), quoi = (l && lettre().a.find((x) => x && !BLANC.test(x))) || etat.cv.titre.trim(); return [`${l ? "Lettre" : "CV"} ${qui}`.trim(), quoi].filter(Boolean).join(", ").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").slice(0, 90); };
$("modele-word").addEventListener("click", () => verifier(async () => {
  const dit = $("modele-word-dit"); dit.hidden = false;
  try {
    const { fichierWord } = await import("./moteur/docx.mjs"), nom = nomFichier(), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([fichierWord(actuel(), etat, enLettre() ? lettre() : null, etat.face, nom)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
    a.download = nom + ".docx"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    dit.textContent = `« ${nom}.docx » est enregistré : une colonne, sans décor ni photo, facile à modifier. Pour garder le modèle, prenez le PDF.`;
  } catch { dit.textContent = "Le fichier Word ne s'est pas créé. Vérifiez votre connexion et réessayez."; }
}, "enregistrer"));
const titrePage = document.title;
addEventListener("beforeprint", () => { document.title = nomFichier(); }); addEventListener("afterprint", () => { document.title = titrePage; });

/* ---------- CV ou lettre ---------- */
function montrerDoc() {
  const l = enLettre(); $("doc-cv").setAttribute("aria-pressed", !l); $("doc-lettre").setAttribute("aria-pressed", l); $("t-apercu").textContent = l ? "Votre lettre" : "Votre CV";
  $("contenu-cv").hidden = l; $("contenu-lettre").hidden = !l; $("o-rubriques").hidden = l; $("modele-gapexp").parentElement.hidden = l;
  if (l && $("o-rubriques").getAttribute("aria-selected") === "true") ouvrir(onglets[0]);
}
function passerA(d) { if (etat.doc === d) return; etat.doc = d; montrerDoc(); rendre(); garder(); direEtat(); direLettre(); redessiner(); annoncer(d === "lettre" ? "La feuille montre la lettre." : "La feuille montre le CV."); }
$("doc-cv").addEventListener("click", () => passerA("cv")); $("doc-lettre").addEventListener("click", () => passerA("lettre"));
/** Ce que la lettre reprend de l'annonce, et ce qu'elle laisse de côté parce que le CV ne le dit pas. */
function direLettre() {
  if (!enLettre()) return;
  const b = ecrite().bilan, perimee = etat.lettre && etat.lettreCle !== cleLettre(), pair = lettre().pairs.length, bloc = (titre, l, cls) => (l.length ? `<h3>${titre}</h3><ul class="${cls}">${l.map((x) => `<li>${esc(x.exigence)}${x.niveau === "obligatoire" && cls !== "oui" ? " <small>obligatoire</small>" : ""}${cls === "non" ? ` <button type="button" class="lien" data-parler="${esc(x.exigence)}">En parler<span class="sr-only"> dans la lettre : ${esc(x.exigence)}</span></button>` : ""}</li>`).join("")}</ul>` : "");
  $("lettre-bilan").innerHTML = (etat.source === "exemple" ? `<p class="m-note">Cette lettre part du CV d'exemple. <button type="button" class="lien" id="lettre-vers-cv">Mettre d'abord mon CV</button></p>` : "")
    + (b ? `<div class="bilan">${bloc("Dans la lettre", b.prouvees, "oui")}${b.prouvees.length ? "" : `<p class="m-note">Le CV ne prouve encore aucune exigence de cette annonce : la lettre raconte le parcours, sans rien promettre.</p>`}${bloc("À préciser dans le CV", b.floues, "flou")}${bloc("Pas dans le CV, donc pas écrit", b.absentes, "non")}</div>` : "");
  $("lettre-face-l").hidden = !pair; $("lettre-face").checked = etat.face && !!pair;
  $("lettre-ecrire").textContent = etat.lettre ? "Réécrire la lettre" : "Écrire la lettre";
  $("lettre-perimee").hidden = !perimee; $("lettre-perimee").textContent = perimee ? "Le CV ou l'annonce a changé depuis. Vos corrections sont gardées ; « Réécrire la lettre » repart du CV actuel." : "";
}
$("lettre-bilan").addEventListener("click", (e) => {
  if (e.target.id === "lettre-vers-cv") { passerA("cv"); $("modele-cv").focus(); }
  const quoi = e.target.closest("[data-parler]")?.dataset.parler; if (!quoi) return;
  // Ce qui manque se dit dans la lettre, avec les mots de la personne : le paragraphe ne s'imprime pas tant que le blanc n'est pas rempli.
  const debut = `Un point de votre annonce me manque : ${quoi.charAt(0).toLowerCase() + quoi.slice(1)}.`, deja = lettre().suite.findIndex((t) => t.startsWith(debut)), i = Math.max(deja, 0);
  if (deja < 0) { figer(); etat.lettre.suite.unshift(`${debut} [Ce qui le compense, ou ce que vous prévoyez et quand]`); rendre(); garder(); direEtat(); direLettre(); annoncer("Un paragraphe attend votre réponse sur la feuille."); }
  if (matchMedia("(max-width: 960px)").matches) feuille.querySelector(`[data-k="lettre.suite.${i}"]`)?.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "center" });
  const trou = feuille.querySelector(`[data-k="lettre.suite.${i}"] .blanc`); if (trou) { feuille.querySelector(`[data-k="lettre.suite.${i}"]`).focus({ preventScroll: true }); getSelection().selectAllChildren(trou); }
});
$("lettre-ecrire").addEventListener("click", () => {
  if (etat.lettre && !confirm("Réécrire la lettre ? Vos corrections sur la lettre seront perdues.")) return;
  etat.offre = $("lettre-offre").value.trim().slice(0, 30000); etat.lettre = null; rendre(); garder(); direEtat(); direLettre();
  const b = ecrite().bilan; annoncer(b ? `Lettre écrite : ${b.prouvees.length} exigence${b.prouvees.length > 1 ? "s" : ""} de l'annonce, prouvée${b.prouvees.length > 1 ? "s" : ""} par le CV.` : "Lettre écrite depuis le CV.");
  if (matchMedia("(max-width: 960px)").matches) allerFeuille();
});
$("lettre-face").addEventListener("change", (e) => { etat.face = e.target.checked; rendre(); garder(); direEtat(); });
function texteLettre() {
  const l = lettre(), bon = (x) => x && x.trim() && !BLANC.test(x), p = (t) => t.replace(/\u00a0/g, " ");
  return [l.a.filter(bon).join("\n"), l.date, `Objet : ${l.objet.charAt(0).toLowerCase() + l.objet.slice(1)}`, l.salut, ...l.debut, ...(etat.face && l.pairs.length ? [l.pairs.map(([x, y]) => `- ${x} : ${y}`).join("\n")] : l.preuves), ...l.suite, l.fin, etat.cv.nom].filter(bon).map(p).join("\n\n");
}
$("lettre-copier").addEventListener("click", () => verifier(async () => {
  let ok = true; try { await navigator.clipboard.writeText(texteLettre()); } catch { ok = false; }
  $("lettre-copie").textContent = ok ? "Texte copié, sans les lignes qui ont encore un blanc." : "Le navigateur a refusé la copie. Sélectionnez le texte sur la feuille.";
}, "copier"));

/* ---------- avant de partir : ce qui reste de l'exemple ---------- */
const boiteRestes = $("restes"); let ensuite = null;
/** Lance l'action tout de suite, ou demande d'abord quoi faire des textes de l'exemple. Un exemple intact s'imprime tel quel : personne n'y a mis son nom. */
function verifier(action, verbe) {
  const n = restes().length; if (!n) return action();
  ensuite = action;
  $("restes-t").textContent = n === 1 ? "Il reste un texte de l'exemple" : `Il reste ${n} textes de l'exemple`;
  $("restes-vrai").textContent = `Tout est vrai, ${verbe}`;
  boiteRestes.showModal();
}
const montrer = (oui) => { feuille.classList.toggle("montrer-restes", oui); $("modele-restes").setAttribute("aria-pressed", oui); };
$("restes-voir").addEventListener("click", () => { boiteRestes.close(); montrer(true); const x = feuille.querySelector(".reste"); x?.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "center" }); x?.focus({ preventScroll: true }); });
$("restes-vrai").addEventListener("click", () => { boiteRestes.close(); etat.ref = null; garder(); direEtat(); ensuite?.(); });
$("restes-retirer").addEventListener("click", () => {
  boiteRestes.close();
  if (etat.lettre) { const l = etat.lettre; for (const k of restesLettre().filter((x) => x.startsWith("lettre."))) { const { parent, cle } = chemin(k); parent[cle] = null; } for (const k of ["debut", "preuves", "suite"]) l[k] = l[k].filter((x) => x !== null); l.pairs = l.pairs.filter((p) => p[1] !== null); if (!l.preuves.length) l.preuves.push(""); }
  const c = connus(), bon = (x) => x && (!c.has(x.trim()) || x.trim() === etat.cv.titre), t = (x) => (bon(x) ? x : ""), cv = etat.cv;
  cv.nom = t(cv.nom); cv.profil = t(cv.profil); cv.contact = cv.contact.split(" · ").filter(bon).join(" · ");
  cv.experiences = cv.experiences.map((e) => ({ poste: c.has(e.poste.trim()) && !bon(e.lieu) && !e.details.some(bon) ? "" : t(e.poste), lieu: t(e.lieu), dates: t(e.dates), details: e.details.filter(bon) })).filter((e) => e.poste || e.lieu || e.details.length);
  if (!cv.experiences.length) cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] });
  for (const e of cv.experiences) if (!e.details.length) e.details.push("");
  for (const k of ["formation", "divers", ...PUCES]) cv[k] = cv[k].filter(bon);
  etat.dessin = null; etat.ref = null; if (etat.base) etat.base.coches = {};
  rendre(); garder(); direEtat(); rendreBase(); annoncer("Les textes de l'exemple sont retirés.");
});
$("restes-non").addEventListener("click", () => boiteRestes.close());
$("modele-restes").addEventListener("click", () => montrer(!feuille.classList.contains("montrer-restes")));
$("modele-zoom").addEventListener("click", (e) => { agrandi = !agrandi; e.currentTarget.setAttribute("aria-pressed", agrandi); cadre.classList.toggle("agrandi", agrandi); mesurer(); });
$("modele-reglages-zero").addEventListener("click", () => { etat.reglages = { ...REGLAGES(), modele: actuel().id }; etat.ordre = Object.keys(SECTIONS); etat.caches = []; etat.places = {}; rendre(); garder(); annoncer("Mise en page d'origine rétablie."); });

function direEtat() {
  const n = feuille.querySelectorAll(".cv-vide").length, trous = feuille.querySelectorAll("mark.blanc").length, r = restes(), pl = (x) => (x > 1 ? "s" : "");
  feuille.querySelectorAll(".reste").forEach((x) => x.classList.remove("reste"));
  for (const k of r) feuille.querySelector(k === "portrait" ? ".cv-photo" : `[data-k="${k}"]`)?.classList.add("reste");
  $("modele-mesurer").hidden = etat.source !== "vous" || enLettre(); $("modele-restes").hidden = !r.length; if (!r.length) montrer(false);
  $("modele-etat").textContent = trous ? `${trous} blanc${pl(trous)} à remplir, surligné${pl(trous)} sur la feuille. Une ligne qui en garde un ne s'imprime pas.`
    : enLettre() && !(r.length && etat.source === "vous") ? (etat.source === "exemple" ? "Lettre écrite avec le CV d'exemple. " : "Votre lettre, gardée dans ce navigateur seulement. ") + "Cliquez sur un texte pour le changer ; Entrée ajoute un paragraphe."
    : etat.source === "exemple" ? "Exemple fictif, déjà rempli. Cliquez sur un texte et tapez le vôtre à la place ; Entrée ajoute une ligne."
    : r.length ? `Il reste ${r.length} texte${pl(r.length)} de l'exemple à remplacer.`
    : "Votre CV, gardé dans ce navigateur seulement. " + (n ? `${n} rubrique${pl(n)} vide${pl(n)} : elle${pl(n)} ne s'imprime${n > 1 ? "nt" : ""} pas.` : "Entrée ajoute une ligne.");
}

/* ---------- départ : CV venu de l'atelier, sinon brouillon gardé, sinon premier exemple ---------- */
let passe = null, garde = null;
try { passe = JSON.parse(sessionStorage.getItem(PASSE) || "null"); } catch { /* */ }
try { garde = JSON.parse(localStorage.getItem(SAUVE) || "null"); } catch { /* */ }
if (garde?.cv && garde.reglages) {
  const r = garde.reglages;
  if (garde.v !== 3) { r.accent = r.accent === "#1c2040" ? null : r.accent; r.police = null; r.auto = false; }   // brouillon d'avant la galerie
  delete garde.exemple; etat = { ...etat, ...garde, v: 3, reglages: { ...REGLAGES(), ...r, modele: modele(r.modele).id } };
}
const venu = passe?.cv?.trim(), params = new URLSearchParams(location.search), demande = MODELES.find((m) => m.id === params.get("modele"));
if (demande) etat.reglages.modele = demande.id;
const nouveau = venu && venu.split(/\s+/).length >= 15 && venu !== garde?.texteVenu && !DOMAINES.some((d) => d.cv.trim() === venu);   // un CV d'exemple de l'atelier ne remplace rien
if (nouveau) {
  if (etat.ref) etat.lettre = null;   // cette lettre-là racontait encore l'exemple
  etat.cv = lireCv(venu); etat.titres = {}; etat.texteVenu = venu; etat.dessin = null; etat.ref = null; etat.source = "vous"; $("modele-cv").value = venu;
}
const voulu = params.get("metier"), venuDe = METIERS.find((m) => (voulu ? ficheMetier(m) === voulu : m.rome === etat.base?.rome));   // fiche métier, atelier, ou brouillon gardé
if (etat.source === "exemple") prendreExemple();
if (params.get("doc")) etat.doc = params.get("doc") === "lettre" ? "lettre" : "cv";
if (enLettre() && params.get("doc") && passe?.offre?.trim()) etat.offre = passe.offre.trim().slice(0, 30000);   // l'annonce mesurée dans l'atelier
$("lettre-offre").value = etat.offre || passe?.offre || "";
montrerDoc(); marquerExemple(); rendre(); direEtat(); direLettre(); garder(); ecrireMetier(); ranger(); for (const c of cartes) guetteur.observe(c);
let largeur = galerie.clientWidth; addEventListener("resize", () => { if (Math.abs(galerie.clientWidth - largeur) > 40) { largeur = galerie.clientWidth; trier(); } });
if (voulu || demande || params.get("doc")) history.replaceState(null, "", location.pathname + location.hash);
if (voulu || nouveau || params.get("doc")) requestAnimationFrame(() => document.querySelector(".studio").scrollIntoView({ block: "start" }));   // la personne arrive avec un métier ou un CV : droit à l'éditeur
if (venuDe) choisirMetier(venuDe, voulu ? "" : etat.base?.titre, true); else rendreBase();
