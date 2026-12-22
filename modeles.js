// JusteCV : la galerie des modèles et l'éditeur de CV, sur une vraie feuille A4.
// Le texte d'un CV est rangé par rubrique ; on choisit un modèle, on corrige sur la feuille, on règle l'espace, on imprime en PDF.
// Les modèles et le rendu de la feuille sont dans moteur/modeles-cv.mjs, leur allure dans modeles-cv.css.
// Tout se passe dans le navigateur. Rien n'est inventé : ce qui manque reste vide, s'affiche « à compléter » et ne s'imprime pas.
import { EXEMPLES_CV } from "./moteur/exemples-cv.mjs";
import { DOMAINES } from "./moteur/exemples.mjs";
import { MODELES, GENRES, COULEURS, POLICES, SECTIONS, PUCES, BLANC, A4, modele, estDuGenre, estACote, rendreFeuille, habiller, espacer, ajusterPage, hauteurPapier, coupures, sortePhoto, enListe, bouton, esc } from "./moteur/modeles-cv.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { chargerBase, nomMetier } from "./moteur/bases.mjs";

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
const REGLAGES = () => ({ modele: "nocturne", accent: null, police: null, auto: true, ...PRESETS.equilibre });
let etat = { v: 3, cv: vide(), ordre: Object.keys(SECTIONS), caches: [], titres: {}, places: {}, photo: {}, dessin: null, base: null, reglages: REGLAGES(), source: "exemple", exemple: "" };

const feuille = $("feuille"), cadre = $("feuille-cadre");
let minuteur = 0, avecMoi = false;   // avecMoi : la galerie montre le CV de la personne
const ecrire = () => { clearTimeout(minuteur); minuteur = 0; try { localStorage.setItem(SAUVE, JSON.stringify(etat)); } catch { /* stockage indisponible ou plein */ } if (avecMoi) redessiner(); };
const garder = () => { clearTimeout(minuteur); minuteur = setTimeout(ecrire, 400); };
addEventListener("pagehide", () => { if (minuteur) ecrire(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && minuteur) ecrire(); });

/* ---------- rendu de la feuille ---------- */
const actuel = () => modele(etat.reglages.modele);
function rendre(focus) {
  feuille.innerHTML = rendreFeuille(actuel(), etat) + '<div class="sauts ecran" aria-hidden="true"></div>';
  appliquer(); ajusterAuto(); rendreRubriques(); majExperiences(); majPhoto();
  if (focus) { const el = feuille.querySelector(`[data-k="${focus}"]`); if (el) { el.focus(); placerFin(el); } }
}
function placerFin(el) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

/* ---------- réglages : variables CSS de la feuille, mesure et échelle ---------- */
function appliquer() {
  const r = etat.reglages;
  habiller(feuille, actuel(), r); espacer(feuille, r); feuille.dataset.photo = sortePhoto(etat);
  synchroniserControles(); mesurer();
}
function ajusterAuto() { if (etat.reglages.auto) { Object.assign(etat.reglages, ajusterPage(feuille).reglages); synchroniserControles(); mesurer(); } }
let agrandi = false;
function mesurer() {
  const h = hauteurPapier(feuille), coupe = h <= A4 + 2 ? [] : coupures(feuille, etat.reglages.marge * 96 / 25.4), pages = h <= A4 + 2 ? 1 : Math.max(2, coupe.length + 1);
  feuille.style.setProperty("--pages", pages); feuille.toggleAttribute("data-pages", pages > 1);
  const f = feuille.getBoundingClientRect(), z = f.width / feuille.offsetWidth || 1;
  feuille.querySelector(".sauts").innerHTML = coupe.map((x, i) => `<span style="top:${Math.round((x.getBoundingClientRect().top - f.top) / z - 6)}px">Page ${i + 2}</span>`).join("");
  const p = $("modele-pages");
  p.textContent = pages === 1 ? "Tient sur 1 page" : `${pages} pages`;
  p.dataset.ok = pages === 1 ? "1" : "0";
  $("modele-ajuster").hidden = pages === 1;
  const w = cadre.clientWidth, k = agrandi ? 1 : Math.min(1, w / feuille.offsetWidth);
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
  Object.assign(etat.reglages, reglages, { auto: tient }); appliquer(); garder();
  annoncer(tient ? "Le CV tient maintenant sur une page." : "Même resserré, le CV dépasse une page : retirez une ligne ou une rubrique.");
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
  if (k === "nom" && etat.source === "exemple") { etat.source = "vous"; etat.dessin = null; marquerExemple(); }
  if (k === "nom" && feuille.querySelector(".cv-photo")) majInitiales();
  if (/\.(poste|lieu)$/.test(k)) majExperiences();
  garder(); mesurer(); direEtat(); if ($("modele-pages").dataset.ok === "0") reajuster();
});
let delai = 0;
const reajuster = () => { clearTimeout(delai); delai = setTimeout(ajusterAuto, 500); };   // le texte déborde : on resserre, une fois la frappe posée
// Une liste modifiée retrouve ses éléments séparés (pastilles, colonne) quand on la quitte.
feuille.addEventListener("focusout", (e) => {
  const el = e.target.closest?.(".cv-puces, .cv-contact"); if (!el) return;
  const k = el.dataset.k, v = PUCES.has(k) ? etat.cv[k].join(" · ") : etat.cv.contact;
  if (el.querySelectorAll(".pret, .a-completer").length !== (v ? v.split(" · ").length : 0) || el.childElementCount !== el.childNodes.length) el.innerHTML = enListe(v);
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
    case "photo": $("photo-fichier").click(); break;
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
choixEx.innerHTML = EXEMPLES_CV.map((d) => `<button type="button" data-ex="${d.id}" aria-pressed="false">${esc(d.intitule)}</button>`).join("");
function marquerExemple() { choixEx.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", etat.source === "exemple" && x.dataset.ex === etat.exemple)); $("galerie-mien").hidden = etat.source !== "vous" || !etat.cv.nom; }
function prendreExemple(id) {
  const d = EXEMPLES_CV.find((x) => x.id === id) || EXEMPLES_CV[0];
  Object.assign(etat, { cv: structuredClone(d.cv), dessin: d.dessin, source: "exemple", exemple: d.id, titres: {}, base: null });
}
choixEx.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-ex]"); if (!b) return;
  if (etat.source === "vous" && !confirm("Remplacer votre CV par cet exemple ? Vos modifications seront perdues.")) return;
  prendreExemple(b.dataset.ex);
  marquerExemple(); rendre(); garder(); direEtat(); rendreBase();
});

// Votre CV
$("modele-remplir").addEventListener("click", () => {
  const t = $("modele-cv").value.trim(), aide = $("modele-aide");
  if (t.split(/\s+/).length < 15) { aide.textContent = "Collez au moins quelques lignes de votre CV : nom, expériences, formation."; aide.classList.add("erreur"); $("modele-cv").focus(); return; }
  aide.classList.remove("erreur"); aide.textContent = "Une rubrique par titre (Expériences, Formation, Compétences…), une expérience par ligne qui commence par ses dates.";
  if (etat.source === "vous" && !confirm("Remplacer le CV de la feuille par ce texte ? Vos corrections sur la feuille seront perdues.")) return;
  etat.cv = lireCv(t); etat.source = "vous"; etat.dessin = null; etat.titres = {}; if (etat.base) etat.base.coches = {}; marquerExemple(); rendre(); garder(); direEtat(); rendreBase();
  document.querySelector(".modele-barre").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
});
$("modele-vider").addEventListener("click", () => {
  if (!confirm("Repartir d'une feuille vide ?")) return;
  etat.cv = vide(); etat.cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] }); etat.source = "vous"; etat.dessin = null; etat.titres = {}; if (etat.base) etat.base.coches = {};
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
    etat.cv = vide(); etat.cv.experiences.push({ poste: "", lieu: "", dates: "", details: [""] }); etat.titres = {}; etat.source = "vous"; etat.dessin = null;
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

/* ---------- la galerie ---------- */
const galerie = $("galerie-liste"), NB = MODELES.length;
let genre = "tous", toutVoir = false;
galerie.innerHTML = MODELES.map((m) => `<label class="cm" data-id="${m.id}"><input type="radio" name="modele" value="${m.id}"><span class="cm-vue" aria-hidden="true"></span><span class="cm-nom"><b>${esc(m.nom)}</b><small>${esc(m.pour || m.note)}</small></span></label>`).join("");
$("galerie-filtres").innerHTML = GENRES.map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === "tous"}">${t} <small>${MODELES.filter((m) => estDuGenre(m, g)).length}</small></button>`).join("");
// Chaque aperçu est une vraie feuille, dessinée quand on s'en approche.
const echelle = () => { const v = galerie.querySelector(".cm:not([hidden]) .cm-vue"); if (v) galerie.style.setProperty("--kv", v.clientWidth / 793.7); };
new ResizeObserver(echelle).observe(galerie);
const premieres = (m) => Promise.all([m.titre, m.texte].flatMap((f) => [400, 700].map((g) => document.fonts.load(`${g} 12px ${POLICES[f].split(",")[0]}`)))).catch(() => {});
function dessiner(c) {
  const m = modele(c.dataset.id), d = EXEMPLES_CV.find((x) => x.id === m.ex), f = document.createElement("div");
  const e = avecMoi ? { ...etat, dessin: null } : { cv: d.cv, dessin: d.dessin, ordre: Object.keys(SECTIONS), caches: [] };
  f.className = "feuille"; f.dataset.photo = sortePhoto(e); habiller(f, m); f.innerHTML = rendreFeuille(m, e, false);
  c.querySelector(".cm-vue").replaceChildren(f); ajusterPage(f); premieres(m).then(() => { if (f.isConnected) { ajusterPage(f); f.classList.add("prete"); } });
}
const file = [], suivant = () => { dessiner(file[0]); file.shift(); if (file.length) setTimeout(suivant); };   // un aperçu à la fois : la page répond pendant qu'ils se dessinent
const guetteur = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { guetteur.unobserve(x.target); file.push(x.target); if (file.length === 1) setTimeout(suivant); } }), { rootMargin: "500px 0px" });
function trier() {
  const parRangee = Math.max(2, Math.round(galerie.clientWidth / 235)), max = toutVoir || genre !== "tous" ? NB : parRangee * (parRangee < 4 ? 3 : 2); let n = 0;
  for (const c of galerie.children) c.hidden = !(estDuGenre(modele(c.dataset.id), genre) && n++ < max);
  $("galerie-plus").hidden = n <= max; $("galerie-plus").textContent = `Voir les ${NB} modèles`; echelle();
}
const redessiner = () => { for (const c of galerie.children) { c.querySelector(".cm-vue").replaceChildren(); guetteur.unobserve(c); guetteur.observe(c); } };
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
  if (etat.source === "exemple") { prendreExemple(m.ex); marquerExemple(); }
  rendre(); garder(); direEtat(); if (dire) annoncer(`Modèle ${m.nom}.`);
}
galerie.addEventListener("change", (e) => choisirModele(e.target.value));
galerie.addEventListener("click", (e) => { if (e.target.name === "modele" && e.detail !== 0 || e.target.closest(".cm-vue")) requestAnimationFrame(allerFeuille); });
const voisin = (d) => { const l = MODELES.filter((m) => estDuGenre(m, genre)), i = l.findIndex((m) => m.id === etat.reglages.modele); choisirModele(l[(i + d + l.length) % l.length].id); };
$("modele-avant").addEventListener("click", () => voisin(-1)); $("modele-apres").addEventListener("click", () => voisin(1));

/* ---------- couleur, police, espace ---------- */
$("choix-couleur").insertAdjacentHTML("beforeend", `<label><input type="radio" name="accent" value=""><span class="auto"><span class="sr-only">Couleur du modèle</span></span></label>${COULEURS.map(([c, n]) => `<label><input type="radio" name="accent" value="${c}"><span style="--c:${c}"><span class="sr-only">${n}</span></span></label>`).join("")}<label class="libre" title="Votre couleur"><input type="color" id="accent-libre" value="#2a4fb5"><span><span class="sr-only">Votre couleur</span></span></label>`);
$("choix-police").insertAdjacentHTML("beforeend", [["", "Du modèle", "Comme il est dessiné"], ["schibsted", "Schibsted", "Droite, nette"], ["outfit", "Outfit", "Ronde, moderne"], ["nunito", "Nunito", "Douce"], ["arial", "Arial", "Standard"], ["lora", "Lora", "Serif"], ["fraunces", "Fraunces", "Serif à caractère"], ["georgia", "Georgia", "Serif classique"]].map(([v, n, d]) => `<label><input type="radio" name="police" value="${v}"><span><b style='font-family:${POLICES[v] || "inherit"}'>${n}</b><small>${d}</small></span></label>`).join(""));
for (const cle of ["accent", "police"]) document.querySelectorAll(`input[name="${cle}"]`).forEach((r) => r.addEventListener("change", () => { etat.reglages[cle] = r.value || null; appliquer(); ajusterAuto(); garder(); }));
$("accent-libre").addEventListener("input", (e) => { etat.reglages.accent = e.target.value; appliquer(); garder(); });
const curseurs = { taille: ["modele-taille", (v) => `${String(v).replace(".", ",")} pt`], marge: ["modele-marge", (v) => `${v} mm`], lh: ["modele-lh", (v) => String(v).replace(".", ",")], gap: ["modele-gap", (v) => String(v).replace(".", ",")], gapExp: ["modele-gapexp", (v) => String(v).replace(".", ",")] };
for (const [cle, [id]] of Object.entries(curseurs)) $(id).addEventListener("input", (e) => { etat.reglages[cle] = Number(e.target.value); etat.reglages.auto = false; appliquer(); garder(); });
document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { Object.assign(etat.reglages, PRESETS[b.dataset.preset], { auto: false }); appliquer(); garder(); annoncer(`Espacement « ${b.textContent.trim()} » appliqué.`); }));
$("modele-auto").addEventListener("change", (e) => { etat.reglages.auto = e.target.checked; ajusterAuto(); appliquer(); garder(); });
$("modele-ajuster").addEventListener("click", ajuster);
function synchroniserControles() {
  const r = etat.reglages, m = actuel();
  for (const [nom, v] of [["modele", m.id], ["accent", r.accent || ""], ["police", r.police || ""]]) { const x = [...document.querySelectorAll(`input[name="${nom}"]`)].find((y) => y.value === v); document.querySelectorAll(`input[name="${nom}"]:checked`).forEach((y) => { y.checked = false; }); if (x) x.checked = true; }
  const libre = r.accent && !COULEURS.some(([c]) => c === r.accent); $("accent-libre").parentElement.classList.toggle("choisie", !!libre); if (libre) $("accent-libre").value = r.accent;
  $("choix-couleur").style.setProperty("--du-modele", m.accent);
  $("modele-nom").textContent = m.nom; $("modele-auto").checked = r.auto;
  for (const [cle, [id, fmt]] of Object.entries(curseurs)) { $(id).value = r[cle]; $(id + "-v").textContent = fmt(r[cle]); }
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
  rendre(); garder(); annoncer(actuel().photo ? "Photo ajoutée." : "Photo gardée : elle s'affichera avec un modèle qui a une place pour elle.");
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
$("modele-pdf").addEventListener("click", () => { document.activeElement?.blur(); window.print(); });
$("modele-zoom").addEventListener("click", (e) => { agrandi = !agrandi; e.currentTarget.setAttribute("aria-pressed", agrandi); cadre.classList.toggle("agrandi", agrandi); mesurer(); });
$("modele-reglages-zero").addEventListener("click", () => { etat.reglages = { ...REGLAGES(), modele: actuel().id }; etat.ordre = Object.keys(SECTIONS); etat.caches = []; etat.places = {}; rendre(); garder(); annoncer("Mise en page d'origine rétablie."); });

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
if (garde?.cv && garde.reglages) {
  const r = garde.reglages;
  if (garde.v !== 3) { r.accent = r.accent === "#1c2040" ? null : r.accent; r.police = null; r.auto = false; delete garde.exemple; }   // brouillon d'avant la galerie
  etat = { ...etat, ...garde, v: 3, reglages: { ...REGLAGES(), ...r, modele: modele(r.modele).id } };
}
const venu = passe?.cv?.trim(), params = new URLSearchParams(location.search), demande = MODELES.find((m) => m.id === params.get("modele"));
if (demande) etat.reglages.modele = demande.id;
const nouveau = venu && venu.split(/\s+/).length >= 15 && venu !== garde?.texteVenu && !DOMAINES.some((d) => d.cv.trim() === venu);   // un CV d'exemple de l'atelier ne remplace rien
if (nouveau) {
  etat.cv = lireCv(venu); etat.titres = {}; etat.texteVenu = venu; etat.dessin = null; etat.source = "vous"; $("modele-cv").value = venu;
} else if (etat.source === "exemple") prendreExemple(etat.exemple && !demande ? etat.exemple : actuel().ex);
marquerExemple(); rendre(); direEtat(); garder(); trier(); for (const c of galerie.children) guetteur.observe(c);
let largeur = galerie.clientWidth; addEventListener("resize", () => { if (Math.abs(galerie.clientWidth - largeur) > 40) { largeur = galerie.clientWidth; trier(); } });
// Arrivée depuis une fiche métier ou l'atelier : modeles.html?metier=cariste
const voulu = params.get("metier"), venuDe = voulu && METIERS.find((m) => ficheMetier(m) === voulu);
if (voulu || demande) history.replaceState(null, "", location.pathname + location.hash);
if (voulu || nouveau) requestAnimationFrame(() => document.querySelector(".studio").scrollIntoView({ block: "start" }));   // la personne arrive avec un métier ou un CV : droit à l'éditeur
if (venuDe) choisirMetier(venuDe); else { if (etat.base) $("metier-base").value = nomMetier(METIERS.find((m) => m.rome === etat.base.rome) || { nom: "" }); rendreBase(); }
