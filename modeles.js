// JusteCV — Modèles de CV : un éditeur de CV sur une vraie feuille A4.
// Le texte d'un CV est rangé par rubrique ; on le corrige sur la feuille, on règle la mise en page et l'espace, on imprime en PDF.
// Tout se passe dans le navigateur. Rien n'est inventé : ce qui manque reste vide, s'affiche « à compléter » et ne s'imprime pas.
import { DOMAINES } from "./moteur/exemples.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { chargerBase, nomMetier, blancs } from "./moteur/bases.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SAUVE = "juste.modele.v2", PASSE = "juste.atelier";
const A4 = 297 * 96 / 25.4;   // hauteur d'une page A4 en pixels CSS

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
const SECTIONS = { profil: "Profil", experiences: "Expérience professionnelle", formation: "Formation", competences: "Compétences", qualites: "Qualités", langues: "Langues", divers: "Informations utiles" };
const PUCES = new Set(["competences", "qualites", "langues"]);
const MODELES = {
  classique: { nom: "Classique", police: "lora" }, moderne: { nom: "Moderne", police: "schibsted" }, elegant: { nom: "Élégant", police: "lora" },
  marge: { nom: "Titres en marge", police: "schibsted" }, compact: { nom: "Compact", police: "arial" },
};
const PRESETS = {
  aere: { marge: 20, lh: 1.55, gap: 1.6, gapExp: 1.0, taille: 10.5 },
  equilibre: { marge: 17, lh: 1.45, gap: 1.25, gapExp: .8, taille: 10 },
  serre: { marge: 12, lh: 1.3, gap: .85, gapExp: .5, taille: 9.5 },
};
const REGLAGES = () => ({ modele: "classique", accent: "#1c2040", police: "lora", ...PRESETS.equilibre });
let etat = { cv: vide(), ordre: Object.keys(SECTIONS), caches: [], titres: {}, base: null, reglages: REGLAGES(), source: "exemple", exemple: 0 };

const feuille = $("feuille"), cadre = $("feuille-cadre");
let minuteur = 0;
const ecrire = () => { clearTimeout(minuteur); minuteur = 0; try { localStorage.setItem(SAUVE, JSON.stringify(etat)); } catch { /* stockage indisponible */ } };
const garder = () => { clearTimeout(minuteur); minuteur = setTimeout(ecrire, 400); };
addEventListener("pagehide", () => { if (minuteur) ecrire(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && minuteur) ecrire(); });

/* ---------- rendu de la feuille ---------- */
// Un [blanc] est surligné ; la ligne (ou l'élément d'une liste) qui en contient ne s'imprime pas tant qu'il n'est pas rempli.
const BLANC = /\[[^\]\n]*\]/;
const surligner = (t) => esc(t).replace(/\[[^\]\n]*\]/g, (b) => `<mark class="blanc">${b}</mark>`);
const enListe = (t) => t.split(" · ").map((x) => `<span class="${BLANC.test(x) ? "a-completer" : "pret"}">${surligner(x)}</span>`).join('<span class="sep"> · </span>');
const champ = (k, valeur, ph, balise = "span", cls = "") => {
  const trou = BLANC.test(valeur || ""), puces = cls === "cv-puces";
  return `<${balise} class="${cls}${trou && !puces ? " a-completer" : ""}" data-k="${k}" data-ph="${esc(ph)}" contenteditable="true" spellcheck="true">${!trou ? esc(valeur) : puces ? enListe(valeur) : surligner(valeur)}</${balise}>`;
};
const bouton = (act, libelle, texte, extra = "") => `<button type="button" class="ecran outil" data-act="${act}" ${extra} aria-label="${esc(libelle)}" title="${esc(libelle)}">${texte}</button>`;

function liste(cle, items, ph) {
  const lis = (items.length ? items : [""]).map((x, j) => champ(`${cle}.${j}`, x, ph, "li")).join("");
  return `<ul>${lis}</ul>${bouton("ligne", "Ajouter une ligne", "+ ligne", `data-cle="${cle}"`)}`;
}
function rubrique(id) {
  const cv = etat.cv, titre = etat.titres[id] ?? SECTIONS[id];
  let corps = "", rempli = true;
  if (id === "profil") { corps = champ("profil", cv.profil, "Deux lignes : votre métier, vos années d'expérience, ce que vous savez faire.", "p"); rempli = !!cv.profil; }
  else if (id === "experiences") {
    rempli = cv.experiences.length > 0;
    corps = cv.experiences.map((e, i) => `<article class="cv-exp" data-i="${i}">
      <div class="cv-exp-outils ecran">${bouton("monter", "Monter cette expérience", "↑", `data-i="${i}"`)}${bouton("descendre", "Descendre cette expérience", "↓", `data-i="${i}"`)}${bouton("retirer", "Supprimer cette expérience", "×", `data-i="${i}"`)}</div>
      <p class="cv-exp-tete">${champ(`experiences.${i}.poste`, e.poste, "Poste", "strong")}${champ(`experiences.${i}.lieu`, e.lieu, "Employeur, ville", "span", "cv-lieu")}${champ(`experiences.${i}.dates`, e.dates, "Dates", "time")}</p>
      ${liste(`experiences.${i}.details`, e.details, "Ce que vous y faisiez, avec les mots de l'offre quand ils sont vrais.")}
    </article>`).join("") + bouton("experience", "Ajouter une expérience", "+ Ajouter une expérience", "");
  }
  else if (PUCES.has(id)) { corps = champ(id, cv[id].join(" · "), id === "langues" ? "Anglais (B1) · Espagnol (A2)" : "Séparez par des points ou des virgules", "p", "cv-puces"); rempli = cv[id].length > 0; }
  else { corps = liste(id, cv[id], id === "formation" ? "Diplôme, établissement, année" : "Permis B, disponibilité…"); rempli = cv[id].some(Boolean); }
  return `<section class="cv-rub${rempli ? "" : " cv-vide"}" data-rub="${id}"><h2>${champ(`titres.${id}`, titre, SECTIONS[id], "span")}</h2>${corps}</section>`;
}
function rendre(focus) {
  const cv = etat.cv;
  feuille.innerHTML = `<header class="cv-tete">
      ${champ("nom", cv.nom, "Prénom Nom", "p", "cv-nom")}
      ${champ("titre", cv.titre, "Le métier visé, écrit comme dans l'offre", "p", "cv-titre")}
      ${champ("contact", cv.contact, "Ville · téléphone · e-mail", "p", "cv-contact")}
    </header>${etat.ordre.filter((id) => !etat.caches.includes(id)).map(rubrique).join("")}<div class="sauts ecran" aria-hidden="true"></div>`;
  appliquer(); rendreRubriques(); majExperiences();
  if (focus) { const el = feuille.querySelector(`[data-k="${focus}"]`); if (el) { el.focus(); placerFin(el); } }
}
function placerFin(el) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

/* ---------- réglages : variables CSS de la feuille, mesure et échelle ---------- */
const POLICES = { lora: '"Lora", Georgia, serif', schibsted: '"Schibsted Grotesk", Arial, sans-serif', arial: "Arial, Helvetica, sans-serif", georgia: "Georgia, 'Times New Roman', serif" };
function appliquer() {
  const r = etat.reglages, st = feuille.style;
  feuille.dataset.modele = r.modele;
  st.setProperty("--accent", r.accent); st.setProperty("--fonte", POLICES[r.police] || POLICES.schibsted);
  st.setProperty("--taille", r.taille + "pt"); st.setProperty("--marge", r.marge + "mm");
  st.setProperty("--lh", r.lh); st.setProperty("--gap", r.gap + "em"); st.setProperty("--gap-exp", r.gapExp + "em");
  synchroniserControles(); mesurer();
}
let agrandi = false;
// La hauteur comptée est celle du papier : sans les champs vides ni les outils, qui ne s'impriment pas.
const hauteurPapier = () => { feuille.classList.add("mesure"); const h = feuille.offsetHeight; feuille.classList.remove("mesure"); return h; };
function mesurer() {
  const h = hauteurPapier(), pages = Math.max(1, Math.ceil((h - 2) / A4));
  feuille.querySelector(".sauts").innerHTML = Array.from({ length: pages - 1 }, (_, i) => `<span style="top:${(i + 1) * A4}px">Page ${i + 2}</span>`).join("");
  const p = $("modele-pages");
  p.textContent = pages === 1 ? "Tient sur 1 page" : `${pages} pages`;
  p.dataset.ok = pages === 1 ? "1" : "0";
  $("modele-ajuster").hidden = pages === 1;
  const w = cadre.clientWidth, k = agrandi ? 1 : Math.min(1, w / feuille.offsetWidth);
  feuille.style.transform = `scale(${k})`; feuille.style.setProperty("--k", k);   // au doigt, les boutons compensent la réduction
  cadre.style.height = `${Math.ceil(Math.max(feuille.offsetHeight, A4) * k)}px`;
}
new ResizeObserver(() => mesurer()).observe(cadre);
document.fonts?.ready.then(mesurer);

// Ajuster sur une page : on resserre l'espace avant de toucher au texte, par petits pas, sans descendre sous des minimums lisibles.
const PAS = [["gap", .1, .6], ["gapExp", .1, .35], ["lh", .05, 1.2], ["marge", 1, 10], ["taille", .25, 8.5]];
function ajuster() {
  const r = etat.reglages;
  for (let n = 0; n < 200 && hauteurPapier() > A4 + 1; n++) {
    const pas = PAS.find(([k, , min]) => r[k] - 1e-9 > min);
    if (!pas) break;
    r[pas[0]] = Math.round((r[pas[0]] - pas[1]) * 100) / 100; appliquer();
  }
  garder();
  annoncer(hauteurPapier() > A4 + 1 ? "Même resserré, le CV dépasse une page : retirez une ligne ou une rubrique." : "Le CV tient maintenant sur une page.");
}

/* ---------- édition sur la feuille ---------- */
function chemin(k) { const p = k.split("."); return { parent: p.slice(0, -1).reduce((o, c) => o[c], etat), cle: p[p.length - 1], p }; }
feuille.addEventListener("input", (e) => {
  const el = e.target.closest("[data-k]"); if (!el) return;
  const k = el.dataset.k, t = el.textContent.replace(/\u00a0/g, " ");
  if (k.startsWith("titres.")) etat.titres[k.slice(7)] = t.trim();
  else if (PUCES.has(k)) etat.cv[k] = t.split(/\s*[·,;]\s*/).map((x) => x.trim()).filter(Boolean);
  else { const { parent, cle } = chemin(k.startsWith("titres") ? k : "cv." + k); parent[cle] = t; }
  const rub = el.closest(".cv-rub");   // une rubrique sans texte ne s'imprime pas
  if (rub) rub.classList.toggle("cv-vide", ![...rub.querySelectorAll("[data-k]:not([data-k^='titres'])")].some((x) => x.textContent.trim()));
  // Un blanc rempli perd son surlignage, et sa ligne redevient imprimable.
  el.querySelectorAll("mark.blanc").forEach((m) => { if (!BLANC.test(m.textContent)) m.classList.remove("blanc"); });
  if (el.matches(".a-completer") || el.querySelector(".a-completer")) [el, ...el.querySelectorAll(".a-completer")].forEach((x) => { if (x.matches(".a-completer") && !BLANC.test(x.textContent)) x.classList.replace("a-completer", "pret"); });
  // Le nom d'un exemple remplacé par le vôtre : ce CV n'est plus celui d'un personnage.
  if (k === "nom" && etat.source === "exemple") { etat.source = "vous"; marquerExemple(); }
  if (/\.(poste|lieu)$/.test(k)) majExperiences();
  garder(); mesurer(); direEtat();
});
// Un clic sur un blanc le sélectionne en entier : il suffit de taper.
feuille.addEventListener("click", (e) => {
  const m = e.target.closest?.("mark.blanc"); if (!m) return;
  const r = document.createRange(); r.selectNodeContents(m); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
});
feuille.addEventListener("keydown", (e) => {
  const el = e.target.closest?.("[data-k]"); if (!el) return;
  const k = el.dataset.k, p = k.split("."), estLigne = el.tagName === "LI";
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!estLigne) return;                                   // un nom, un titre, une date : une seule ligne
    const j = Number(p.pop()), tab = chemin("cv." + p.join(".") + ".x").parent;
    tab.splice(j + 1, 0, ""); garder(); rendre(`${p.join(".")}.${j + 1}`);
  } else if (e.key === "Backspace" && estLigne && !el.textContent) {
    const j = Number(p.pop()), tab = chemin("cv." + p.join(".") + ".x").parent;
    if (tab.length <= 1) return;
    e.preventDefault(); tab.splice(j, 1); garder(); rendre(`${p.join(".")}.${Math.max(0, j - 1)}`);
  }
});
feuille.addEventListener("paste", (e) => {   // on colle du texte, jamais de mise en forme
  if (!e.target.closest?.("[data-k]")) return;
  e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData?.getData("text/plain") || "").replace(/\s*\n\s*/g, " "));
});
feuille.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const xs = etat.cv.experiences, i = Number(b.dataset.i);
  switch (b.dataset.act) {
    case "experience": xs.push({ poste: "", lieu: "", dates: "", details: [""] }); garder(); rendre(`experiences.${xs.length - 1}.poste`); break;
    case "retirer": if (confirm("Supprimer cette expérience ?")) { xs.splice(i, 1); garder(); rendre(); annoncer("Expérience supprimée."); } break;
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
    if (d !== undefined) { e.preventDefault(); ouvrir(onglets[(i + d + onglets.length) % onglets.length], true); }
  });
});

// Exemples (personnages fictifs)
const choixEx = $("modele-exemples");
choixEx.innerHTML = DOMAINES.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(d.intitule)}</button>`).join("");
function marquerExemple() { choixEx.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", etat.source === "exemple" && Number(x.dataset.i) === etat.exemple)); }
choixEx.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-i]"); if (!b) return;
  if (etat.source === "vous" && !confirm("Remplacer votre CV par cet exemple ? Vos modifications seront perdues.")) return;
  etat.cv = lireCv(DOMAINES[b.dataset.i].cv); etat.source = "exemple"; etat.exemple = Number(b.dataset.i); etat.titres = {}; etat.base = null;
  marquerExemple(); rendre(); garder(); direEtat(); rendreBase();
});

// Votre CV
$("modele-remplir").addEventListener("click", () => {
  const t = $("modele-cv").value.trim(), aide = $("modele-aide");
  if (t.split(/\s+/).length < 15) { aide.textContent = "Collez au moins quelques lignes de votre CV : nom, expériences, formation."; aide.classList.add("erreur"); $("modele-cv").focus(); return; }
  aide.classList.remove("erreur"); aide.textContent = "Une rubrique par titre (Expériences, Formation, Compétences…), une expérience par ligne qui commence par ses dates.";
  if (etat.source === "vous" && !confirm("Remplacer le CV de la feuille par ce texte ? Vos corrections sur la feuille seront perdues.")) return;
  etat.cv = lireCv(t); etat.source = "vous"; etat.titres = {}; if (etat.base) etat.base.coches = {}; marquerExemple(); rendre(); garder(); direEtat(); rendreBase();
  $("t-apercu").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
});
$("modele-vider").addEventListener("click", () => {
  if (!confirm("Repartir d'une feuille vide ?")) return;
  etat.cv = vide(); etat.cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] }); etat.source = "vous"; etat.titres = {}; if (etat.base) etat.base.coches = {};
  marquerExemple(); rendre("nom"); garder(); direEtat(); rendreBase();
});

/* ---------- partir d'un métier : les lignes prêtes de sa base, à cocher une par une ---------- */
// Une case cochée veut dire « c'est mon cas ». Rien n'est posé d'office ; les [blancs] restent à remplir et ne s'impriment pas.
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
async function choisirMetier(m) {
  if (!m) return;
  if (etat.source === "exemple") {   // un personnage fictif ne sert pas de point de départ à un vrai CV
    etat.cv = vide(); etat.cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] }); etat.titres = {}; etat.source = "vous";
  }
  if (!etat.cv.titre) etat.cv.titre = nomMetier(m);
  if (etat.base?.rome !== m.rome) etat.base = { rome: m.rome, coches: {} };
  marquerExemple(); rendre(); garder(); direEtat();
  $("metier-base").value = nomMetier(m);
  await rendreBase();
}
async function rendreBase() {
  const boite = $("base-lignes"), m = METIERS.find((x) => x.rome === etat.base?.rome);
  metier = m || null; if (!m) { boite.innerHTML = ""; base = null; return; }
  base = await chargerBase(m);
  if (metier !== m) return;
  if (!base) { boite.innerHTML = `<p class="m-note erreur">Les lignes de ce métier ne se sont pas chargées. Vérifiez votre connexion et réessayez.</p>`; return; }
  boite.innerHTML = `<p class="m-note">Cochez ce qui est vrai pour vous : la ligne se pose sur la feuille. Remplissez ensuite les [blancs], ou effacez-les.</p>
    <label class="base-ou" for="base-exp" id="base-ou">Poser les missions dans<select id="base-exp"></select></label>
    ${RANGS.map(([n, titre]) => { const ls = base.map((x, i) => [x, i]).filter(([x]) => x.niveau === n && x.lettre !== "E"); return ls.length ? `<fieldset><legend>${titre}</legend>${ls.map(([x, i]) =>
      `<label><input type="checkbox" data-base="${i}" ${etat.base.coches[i] ? "checked" : ""}><span>${esc(x.texte)}</span></label>`).join("")}</fieldset>` : ""; }).join("")}
    <p class="m-note">Attentes habituelles, pas une annonce : <a href="metiers/${esc(ficheMetier(m))}.html#base">voir la fiche du métier</a>.</p>`;
  majExperiences();
}
/** Expérience où se posent les missions cochées : le choix suit ce qui est écrit sur la feuille. */
function majExperiences() {
  const sel = $("base-exp"); if (!sel) return;
  const xs = etat.cv.experiences, n = Math.min(Number(sel.value) || 0, Math.max(0, xs.length - 1));
  sel.innerHTML = xs.map((x, i) => `<option value="${i}">${esc([x.poste || `Expérience ${i + 1}`, x.lieu].filter(Boolean).join(", ").slice(0, 60))}</option>`).join("");
  sel.value = n; $("base-ou").hidden = xs.length < 2;
}
$("base-lignes").addEventListener("change", (e) => {
  const i = e.target.dataset?.base; if (i === undefined || !base) return;
  const x = base[i], cv = etat.cv;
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
  garder(); if (e.target.checked) direEtat();
});
let attenteMetier;
$("metier-base").addEventListener("input", (e) => {
  clearTimeout(attenteMetier);
  attenteMetier = setTimeout(() => {
    const v = e.target.value.trim(), m = chercherMetier(v); $("metier-base-aide").hidden = !v || !!m || v.length < 3;
    if (!m || etat.base?.rome === m.rome && base) return;
    if (etat.source === "vous" && Object.keys(etat.base?.coches || {}).length && nomMetier(m).toLowerCase() !== v.toLowerCase()) return;   // des lignes sont cochées : on attend un nom complet
    choisirMetier(m);
  }, 350);
});
$("metier-base").addEventListener("change", (e) => { const m = chercherMetier(e.target.value); if (m && etat.base?.rome !== m.rome) choisirMetier(m); else if (m) e.target.value = nomMetier(m); });

/* ---------- vers l'atelier : comparer ce CV à une offre ---------- */
function texteDuCv() {
  const cv = etat.cv, bon = (t) => t && t.trim() && !BLANC.test(t), l = [cv.nom, cv.titre, cv.contact, cv.profil].filter(bon);
  const rub = (id, lignes) => { if (lignes.length && !etat.caches.includes(id)) l.push("", { experiences: "Expériences", divers: "Informations utiles" }[id] || SECTIONS[id], ...lignes); };
  rub("experiences", cv.experiences.filter((x) => x.poste || x.details.some(bon)).flatMap((x) => [`${x.dates ? x.dates.replace(/Aujourd/, "aujourd") + " : " : ""}${[x.poste, x.lieu].filter(bon).join(", ")}`, ...x.details.filter(bon).map((d) => `- ${d}`)]));
  rub("formation", cv.formation.filter(bon)); rub("competences", cv.competences.filter(bon)); rub("qualites", cv.qualites.filter(bon)); rub("langues", cv.langues.filter(bon)); rub("divers", cv.divers.filter(bon));
  return l.join("\n").trim();
}
$("modele-mesurer").addEventListener("click", () => {
  const cv = texteDuCv(); let offre = "";
  try { offre = JSON.parse(sessionStorage.getItem(PASSE) || "null")?.offre || ""; } catch { /* */ }
  // Au retour, ce même texte ne doit pas écraser la feuille.
  etat.texteVenu = cv; ecrire();
  try { sessionStorage.setItem(PASSE, JSON.stringify({ offre, cv })); } catch { /* stockage indisponible */ }
  location.href = `atelier.html${!offre && etat.base ? `?metier=${ficheMetier(metier || METIERS.find((m) => m.rome === etat.base.rome))}` : ""}`;
});

// Modèle, couleur, police, taille
const radios = (nom, cle, apres) => document.querySelectorAll(`input[name="${nom}"]`).forEach((r) => r.addEventListener("change", () => { etat.reglages[cle] = r.value; apres?.(r.value); appliquer(); garder(); }));
radios("modele", "modele", (v) => { etat.reglages.police = MODELES[v].police; });
radios("accent", "accent"); radios("police", "police");
const curseurs = { taille: ["modele-taille", (v) => `${String(v).replace(".", ",")} pt`], marge: ["modele-marge", (v) => `${v} mm`], lh: ["modele-lh", (v) => String(v).replace(".", ",")], gap: ["modele-gap", (v) => String(v).replace(".", ",")], gapExp: ["modele-gapexp", (v) => String(v).replace(".", ",")] };
for (const [cle, [id]] of Object.entries(curseurs)) $(id).addEventListener("input", (e) => { etat.reglages[cle] = Number(e.target.value); appliquer(); garder(); });
document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { Object.assign(etat.reglages, PRESETS[b.dataset.preset]); appliquer(); garder(); annoncer(`Espacement « ${b.textContent.trim()} » appliqué.`); }));
$("modele-ajuster").addEventListener("click", ajuster);
$("modele-ajuster-2").addEventListener("click", ajuster);
function synchroniserControles() {
  const r = etat.reglages;
  for (const nom of ["modele", "accent", "police"]) { const x = document.querySelector(`input[name="${nom}"][value="${r[nom]}"]`); if (x) x.checked = true; }
  for (const [cle, [id, fmt]] of Object.entries(curseurs)) { $(id).value = r[cle]; $(id + "-v").textContent = fmt(r[cle]); }
}

// Rubriques : afficher, masquer, ordonner
function rendreRubriques() {
  $("modele-rubriques").innerHTML = etat.ordre.map((id, i) => `<li>
    <label><input type="checkbox" data-voir="${id}" ${etat.caches.includes(id) ? "" : "checked"}> ${esc(etat.titres[id] || SECTIONS[id])}</label>
    <span>${bouton("r-monter", `Monter ${etat.titres[id] || SECTIONS[id]}`, "↑", `data-r="${i}" ${i === 0 ? "disabled" : ""}`).replace("ecran ", "")}${bouton("r-descendre", `Descendre ${etat.titres[id] || SECTIONS[id]}`, "↓", `data-r="${i}" ${i === etat.ordre.length - 1 ? "disabled" : ""}`).replace("ecran ", "")}</span>
  </li>`).join("");
}
$("modele-rubriques").addEventListener("change", (e) => {
  const id = e.target.dataset.voir; if (!id) return;
  etat.caches = e.target.checked ? etat.caches.filter((x) => x !== id) : [...etat.caches, id];
  rendre(); garder(); $("modele-rubriques").querySelector(`[data-voir="${id}"]`)?.focus();
});
$("modele-rubriques").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-r]"); if (!b) return;
  const i = Number(b.dataset.r), j = b.dataset.act === "r-monter" ? i - 1 : i + 1, o = etat.ordre;
  if (j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]]; rendre(); garder();
  $("modele-rubriques").querySelector(`button[data-act="${b.dataset.act}"][data-r="${j}"]`)?.focus();
  annoncer(`${etat.titres[o[j]] || SECTIONS[o[j]]} : position ${j + 1} sur ${o.length}.`);
});

// Barre de l'aperçu
$("modele-pdf").addEventListener("click", () => { document.activeElement?.blur(); window.print(); });
$("modele-zoom").addEventListener("click", (e) => { agrandi = !agrandi; e.currentTarget.setAttribute("aria-pressed", agrandi); cadre.classList.toggle("agrandi", agrandi); mesurer(); });
$("modele-reglages-zero").addEventListener("click", () => { etat.reglages = REGLAGES(); etat.ordre = Object.keys(SECTIONS); etat.caches = []; appliquer(); rendre(); garder(); annoncer("Mise en page d'origine rétablie."); });

function direEtat() {
  const n = feuille.querySelectorAll(".cv-vide").length, trous = feuille.querySelectorAll("mark.blanc").length;
  $("modele-mesurer").hidden = etat.source !== "vous";
  $("modele-etat").textContent = trous ? `${trous} blanc${trous > 1 ? "s" : ""} à remplir, surligné${trous > 1 ? "s" : ""} sur la feuille. Une ligne qui en garde un ne s'imprime pas.` : (etat.source === "exemple" ? `Exemple fictif : ${etat.cv.nom}. ` : "Votre CV, gardé dans ce navigateur seulement. ")
    + "Cliquez sur un texte pour l'écrire ; Entrée ajoute une ligne. " + (n ? `${n} rubrique${n > 1 ? "s" : ""} vide${n > 1 ? "s" : ""} : elle${n > 1 ? "s" : ""} ne s'imprime${n > 1 ? "nt" : ""} pas.` : "");
}

/* ---------- départ : CV venu de l'atelier, sinon brouillon gardé, sinon premier exemple ---------- */
let passe = null, garde = null;
try { passe = JSON.parse(sessionStorage.getItem(PASSE) || "null"); } catch { /* */ }
try { garde = JSON.parse(localStorage.getItem(SAUVE) || "null"); } catch { /* */ }
if (garde?.cv && garde.reglages) etat = { ...etat, ...garde, reglages: { ...REGLAGES(), ...garde.reglages } };
const venu = passe?.cv?.trim();
if (venu && venu.split(/\s+/).length >= 15 && venu !== garde?.texteVenu) {
  const ex = DOMAINES.findIndex((d) => d.cv.trim() === venu);
  etat.cv = lireCv(venu); etat.titres = {}; etat.texteVenu = venu;
  if (ex >= 0) { etat.source = "exemple"; etat.exemple = ex; } else { etat.source = "vous"; $("modele-cv").value = venu; }
} else if (!garde?.cv) { etat.cv = lireCv(DOMAINES[0].cv); }
marquerExemple(); rendre(); direEtat(); garder();
// Arrivée depuis une fiche métier ou l'atelier : modeles.html?metier=cariste
const voulu = new URLSearchParams(location.search).get("metier"), venuDe = voulu && METIERS.find((m) => ficheMetier(m) === voulu);
if (voulu) history.replaceState(null, "", location.pathname + location.hash);
if (venuDe) choisirMetier(venuDe); else { if (etat.base) $("metier-base").value = nomMetier(METIERS.find((m) => m.rome === etat.base.rome) || { nom: "" }); rendreBase(); }
