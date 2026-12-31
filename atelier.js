// Juste — atelier : offre → profil cible → écart → plan. Tout est calculé sur l'appareil.
import { profilCible, ecart, missionsVues } from "./moteur/profil-cible.mjs";
import { offerSignals } from "./moteur/offer-signals.mjs";
import { lireFichierCv } from "./moteur/lire-fichier.mjs";
import { ajouterOffre, empreinte } from "./moteur/suivi.mjs?v=4";
import { repereMetier, chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { chargerBase, texteBase, estBase, comparer, lignePour, blancs, experiencesDuCv, insererDansCv, nomMetier, RUBRIQUE } from "./moteur/bases.mjs";
import { DOMAINES } from "./moteur/exemples.mjs";
import { SITUATIONS } from "./moteur/situations.mjs";
import { compter } from "./moteur/compte.mjs";
import { gains, lisibilite, motsOffre, questions, marcheCv } from "./moteur/approfondir.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { matchScore } from "./moteur/match-score.mjs";
import { lireSeance, bilan, annonce as lienAnnonce, lireAnnonce, adresseATransmettre } from "./moteur/partage.mjs";
import { lireAdresse, lireLien, nomDuSite } from "./moteur/liens-offres.mjs";
import { ligneMission } from "./moteur/ligne-mission.mjs";
import { chargerOffres, ilya, releve, garderRecherche } from "./offres.js?v=7";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NIVEAU = { obligatoire: "Obligatoire", souhaitee: "Souhaitée", atout: "Atout" };
const STATUT = { presente: "Présent", partielle: "En partie", absente: "Absent du CV" };
// Une condition pratique (horaires, déplacements) que le CV ne dit pas : à confirmer, et elle ne compte pas dans le score.
const nomStatut = (c) => (c.horsScore ? "À confirmer" : c.absence === "encours" ? "En cours, pas obtenu" : STATUT[c.statut]), classeStatut = (c) => (c.horsScore ? "confirmer" : c.statut);
const BOUTON_MISSION = `<button type="button" class="bouton-lien lien" data-cas>Je l'ai fait : écrire la ligne</button>`;
const BOUTONS_CAS = `<span class="cas-choix"><button type="button" class="bouton-lien lien" data-cas>C'est mon cas : écrire la ligne</button><button type="button" class="bouton-lien lien" data-deja>C'est déjà dans mon CV</button></span>`;
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const aller = (el) => { el.hidden = false; el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); };

/* ---------- ce que l'onglet garde : écrire, puis relire ---------- */
// Un navigateur peut refuser une écriture (espace plein) ou l'ignorer sans rien dire. On relit donc toujours avant d'annoncer
// un succès ou de changer de page : sinon, c'est un ancien CV qui revient.
const BROUILLON = "juste.atelier", VERS_ANALYSE = "larpeur.cvDraft", MAX = 30000;
const garde = (cle) => { try { return sessionStorage.getItem(cle); } catch { return null; } };
function ecrire(cle, valeur) { const v = JSON.stringify(valeur); try { sessionStorage.setItem(cle, v); } catch {} return garde(cle) === v; }
function effacer(cle) { try { sessionStorage.removeItem(cle); } catch {} return garde(cle) === null; }
/** Les premiers caractères, sans jamais couper un emoji en deux. */
const couper = (t, max = MAX) => t.slice(0, t.length > max && /[\ud800-\udbff]/.test(t[max - 1]) ? max - 1 : max);
/** Un message dans une zone d'aide, suivi des gestes possibles. */
function proposer(el, texte, gestes = [], erreur = false) {
  const bloc = document.createElement("span"); bloc.textContent = texte;
  for (const [libelle, geste] of gestes) {
    const b = document.createElement("button"); b.type = "button"; b.className = "bouton-lien lien"; b.textContent = libelle; b.style.marginInlineEnd = "1rem";
    b.addEventListener("click", geste); bloc.append(" ", b);
  }
  el.classList.toggle("erreur", erreur); el.replaceChildren(bloc);
}

/* ---------- une réponse qui arrive tard ne remplace ni un choix plus récent, ni ce que la personne vient d'écrire ---------- */
const champs = { offre: { choix: 0, frappe: 0 }, cv: { choix: 0, frappe: 0 } };
["offre", "cv"].forEach((id) => $(id).addEventListener("input", () => { champs[id].frappe++; }));
/** À appeler au départ d'un chargement. Rend de quoi savoir, à l'arrivée : "perime" (autre choix depuis), "ecrit" (texte saisi depuis) ou "". */
function commencer(id) {
  const c = champs[id], choix = ++c.choix, frappe = c.frappe;
  return () => (choix !== c.choix ? "perime" : frappe !== c.frappe && $(id).value.trim() ? "ecrit" : "");
}

let profil = null, metier = null, base = null, dernier = null;
// « C'est déjà dans mon CV » : exigence → ligne du CV désignée par la personne. Mémoire du module, vidée avec l'offre.
const dits = new Map();

const EXEMPLES = [...DOMAINES, ...SITUATIONS], exemple = (id) => EXEMPLES.find((d) => d.id === id) || DOMAINES[0];
const choix = (l) => l.map((d) => `<option value="${d.id}">${d.nom} : ${d.intitule}</option>`).join("");
$("exemple").insertAdjacentHTML("beforeend", `<optgroup label="Par métier">${choix(DOMAINES)}</optgroup><optgroup label="Par situation">${choix(SITUATIONS)}</optgroup>`);
$("exemple").addEventListener("change", (e) => { if (e.target.value) { champs.offre.choix++; $("offre").value = exemple(e.target.value).offre; poserLien(""); effacerErreur($("offre")); garder(); majPerime(); $("aide-offre").textContent = "Offre d'exemple chargée. Vous pouvez la modifier."; } });

// Un court temps de lecture avant le résultat : la bande parcourt le texte collé et surligne, mot pour mot,
// les phrases que l'outil retient (exigences de l'offre, lignes du CV qui les prouvent). Le calcul est déjà fait ;
// ce temps (1,2 s au plus) montre d'où vient le résultat, puis la suite arrive.
// Pendant la séquence, le textarea est masqué et un calque de lecture opaque, aria-hidden, reprend sa boîte,
// sa police et son défilement : une seule couche visible, donc aucun décalage possible entre texte et surlignage.
const BALAYAGE = 760, MAINTIEN = 440;
let calque = null;
function retirerCalque() {
  if (!calque) return;
  calque.el.remove(); calque.champ.style.visibility = ""; calque.champ.scrollTop = calque.el.scrollTop; calque = null;
}
// Sur téléphone, la barre d'adresse qui apparaît au défilement déclenche « resize » sans changer la largeur :
// le calque ne part que si la largeur change (les retours à la ligne ne seraient plus les mêmes).
addEventListener("resize", () => { if (calque && innerWidth !== calque.largeur) retirerCalque(); });
// Une seule lecture à la fois. Elle s'arrête sans résultat dès qu'un des textes lus change (voir garder).
let lecture = null;
function arreterLecture() {
  if (!lecture) return;
  const l = lecture; lecture = null; clearTimeout(l.minuteur); retirerCalque();
  l.zone.classList.remove("lit"); l.bouton.removeAttribute("aria-busy"); l.bouton.textContent = l.texte;
}
function verifierLecture() {
  if (!lecture || lecture.lus.every(([id, v]) => $(id).value === v)) return;
  const { aide } = lecture; arreterLecture();
  aide.textContent = "Lecture arrêtée : le texte vient de changer. Relancez quand il est prêt.";
}

function poserCalque(zone, champ, marques, teinte) {
  const v = champ.value, plages = [];
  // Marques posées par indexOf strict : une phrase introuvable telle quelle n'est jamais approchée.
  // Seule une preuve tronquée par le moteur (« … » final, coupée à 137 caractères) et coupée au milieu d'un mot
  // est prolongée jusqu'à la fin de ce mot dans le champ : le début ne bouge pas, le texte marqué reste une sous-chaîne
  // exacte du CV. Une marque complète n'est jamais prolongée.
  for (const brut of new Set(marques)) {
    const coupe = /…$/.test(brut || ""), m = coupe ? brut.slice(0, -1) : brut;
    const i = m ? v.indexOf(m) : -1; if (i < 0) continue;
    let b = i + m.length;
    if (coupe && /[\p{L}\p{N}]/u.test(v[b - 1] || "")) while (b < v.length && /[\p{L}\p{N}]/u.test(v[b])) b++;
    plages.push([i, b]);
  }
  plages.sort((a, b) => a[0] - b[0]);
  let html = "", k = 0, n = 0;
  for (const [a, b] of plages) { if (a < k) continue; html += esc(v.slice(k, a)) + `<mark>${esc(v.slice(a, b))}</mark>`; k = b; n++; }
  if (!n) return 0;
  html += esc(v.slice(k)) + "\n";
  const cs = getComputedStyle(champ), el = document.createElement("div");
  el.className = "lecteur-lecture"; el.dataset.teinte = teinte; el.setAttribute("aria-hidden", "true");
  for (const p of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "lineHeight", "letterSpacing", "wordSpacing", "textIndent", "tabSize",
    "paddingTop", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "borderStyle", "borderColor",
    "borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius", "backgroundColor", "color"]) el.style[p] = cs[p];
  // La barre de défilement du textarea mange de la largeur : on la rend en marge pour garder les mêmes retours à la ligne.
  const barre = champ.offsetWidth - champ.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  el.style.paddingRight = `${parseFloat(cs.paddingRight) + Math.max(0, barre)}px`;
  Object.assign(el.style, { left: `${champ.offsetLeft}px`, top: `${champ.offsetTop}px`, width: `${champ.offsetWidth}px`, height: `${champ.offsetHeight}px` });
  el.innerHTML = html;
  zone.appendChild(el);
  el.scrollTop = champ.scrollTop;
  // Si la première marque est hors de vue, on l'amène au tiers haut de la zone ; si les suivantes débordent
  // en bas, on remonte le texte autant que possible sans faire sortir la première.
  const ms = el.querySelectorAll("mark"), m0 = ms[0], mn = ms[ms.length - 1], lh = parseFloat(cs.lineHeight) || 24;
  if (m0.offsetTop < el.scrollTop || m0.offsetTop + lh > el.scrollTop + el.clientHeight) el.scrollTop = Math.max(0, m0.offsetTop - el.clientHeight / 3);
  const basN = mn.offsetTop + mn.offsetHeight + lh / 2 - el.clientHeight;
  if (basN > el.scrollTop) el.scrollTop = Math.min(basN, Math.max(el.scrollTop, m0.offsetTop - lh));
  champ.style.visibility = "hidden";
  calque = { el, champ, largeur: innerWidth };
  return n;
}

// Chaque marque se surligne quand le bord corail de la bande passe sur elle : on lit la position réelle de la bande.
function suivreBande(zone, el) {
  const marques = [...el.querySelectorAll("mark")], t0 = performance.now();
  const pas = () => {
    if (!el.isConnected) return;
    const ap = getComputedStyle(zone, "::after"), ty = new DOMMatrixReadOnly(ap.transform === "none" ? undefined : ap.transform).m42;
    const bord = zone.getBoundingClientRect().top + ty + parseFloat(ap.height) * .95;
    marques.forEach((m) => { if (!m.classList.contains("vu") && m.getBoundingClientRect().top + 4 <= bord) m.classList.add("vu"); });
    if (performance.now() - t0 < BALAYAGE) requestAnimationFrame(pas); else marques.forEach((m) => m.classList.add("vu"));
  };
  requestAnimationFrame(pas);
}

// lus : les champs dont dépend le résultat. suite(true) si le curseur peut aller au résultat, suite(false) si la personne l'a
// posé ailleurs pendant la lecture : on ne le lui reprend pas.
function lire({ zone, champ, bouton, direct, libelle, marques, fin, teinte, lus, aide }, suite) {
  if (lecture?.bouton === bouton && !direct) return;
  arreterLecture(); retirerCalque();
  if (calme || direct) { suite(true); return; }
  const l = lecture = { zone, bouton, aide, texte: bouton.textContent, lus: lus.map((id) => [id, $(id).value]) }, depart = document.activeElement;
  bouton.setAttribute("aria-busy", "true"); bouton.textContent = libelle; zone.classList.add("lit");
  const n = poserCalque(zone, champ, marques, teinte);
  if (n) suivreBande(zone, calque.el);
  l.minuteur = setTimeout(() => {
    zone.classList.remove("lit");
    if (n) bouton.textContent = fin(n);
    l.minuteur = setTimeout(() => { arreterLecture(); suite([depart, bouton, document.body, null].includes(document.activeElement)); }, n ? MAINTIEN : 0);
  }, BALAYAGE);
}

/* ---------- erreurs : visibles, annoncées une fois, effacées dès qu'on corrige ---------- */
// Une seule annonce : le curseur revient dans le champ à corriger, qui lit alors le message relié par
// aria-describedby. Si le curseur y est déjà (aucune prise de focus à annoncer), le message passe par role="alert".
function signaler(champ, message) {
  const aide = $(champ.getAttribute("aria-describedby")), cadre = champ.closest(".lecteur");
  const dejaLa = document.activeElement === champ;
  if (dejaLa) aide.setAttribute("role", "alert"); else aide.removeAttribute("role");
  aide.textContent = message; aide.classList.add("erreur");
  champ.setAttribute("aria-invalid", "true"); cadre?.classList.add("invalide");
  if (!dejaLa) champ.focus({ preventScroll: true });
  montrerErreur(cadre || champ, aide.closest(".barre"));
}
// Au bureau, la barre (message + bouton) au centre. Au pouce, le fil d'étapes reste collé en haut (bas à 64 px) :
// le haut du champ vient juste sous lui (76 px, comme scroll-margin-top), sans que la barre sorte en bas de l'écran ;
// si les deux ne tiennent pas ensemble, la barre passe d'abord, à 16 px du bas.
function montrerErreur(cadre, barre) {
  const behavior = calme ? "auto" : "smooth";
  if (!matchMedia("(max-width: 860px)").matches) { barre.scrollIntoView({ behavior, block: "center" }); return; }
  const haut = cadre.getBoundingClientRect().top - 76, bas = barre.getBoundingClientRect().bottom - (innerHeight - 16);
  scrollBy({ top: bas > haut ? bas : haut, behavior });
}
function effacerErreur(champ) {
  if (champ.getAttribute("aria-invalid") !== "true") return;
  const aide = $(champ.getAttribute("aria-describedby"));
  aide.textContent = ""; aide.classList.remove("erreur"); aide.removeAttribute("role");
  champ.removeAttribute("aria-invalid"); champ.closest(".lecteur")?.classList.remove("invalide");
}
["offre", "cv"].forEach((id) => $(id).addEventListener("input", () => effacerErreur($(id))));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const nbMots = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

// direct : relancé depuis un bandeau « a changé », loin du texte : pas de lecture animée hors de l'écran.
// Rend true si l'offre a de quoi être lue. suivre : amène la personne au profil cible.
function assembler(bouton, direct = false, suivre = true) {
  const texte = $("offre").value.trim(), n = texte.replace(/\s/g, "").length;
  const seul = n ? lireLien(texte) : null; if (seul?.seul) { lienSeul(seul); return false; }
  if (!n && lienPose()) { signaler($("offre"), "Le lien est gardé, il manque le texte. Ouvrez l'offre, copiez tout, puis collez-le ici."); return false; }
  if (!n) { signaler($("offre"), "Rien à lire pour l'instant. Collez l'annonce, ou choisissez une offre d'exemple."); return false; }
  if (n < 80) { signaler($("offre"), `Il manque du texte (${pluriel(n, "caractère")}, il en faut au moins 80). Collez l'annonce entière, rubrique «\u00a0Profil\u00a0» comprise.`); return false; }
  effacerErreur($("offre")); $("aide-offre").textContent = "";
  accorderLien(texte); $("aide-partage").textContent = "";
  const p = profilCible(texte), type = estBase(texte), m = repereMetier(p.intitule), attente = chargerBase(m);
  lire({ zone: $("lecteur-offre"), champ: $("offre"), bouton, direct, libelle: "Lecture de l'offre…", teinte: "offre", lus: ["offre"], aide: $("aide-offre"),
    marques: p.exigences.map((e) => e.texte), fin: (n) => `${n} exigence${n > 1 ? "s" : ""} retenue${n > 1 ? "s" : ""}` }, (curseur) => {
    if (texte !== offreAssemblee) dits.clear();
    profil = p; offreAssemblee = texte;
    // Une base n'est pas une annonce : pas de signaux d'alerte à y chercher (salaire absent, contrat non précisé…).
    afficherProfil(profil, type ? null : offerSignals(texte));
    $("p-base").hidden = !type;
    metier = m; base = null; $("p-reperes").hidden = true;
    attente.then((b) => { if (profil === p) { base = b; afficherReperes(dernier ? cvMesure : ""); } });
    $("cv-trame").hidden = !metier;
    if (metier) $("cv-trame").innerHTML = `Pas encore de CV ? <a class="lien" href="modeles.html?metier=${esc(ficheMetier(metier))}">Partir de la trame « ${esc(metier.nom)} »</a>, puis revenez ici.`;
    // Repères ouverts d'emblée sur grand écran ; repliés au pouce, où ils repoussaient l'étape 3 de quatre écrans.
    $("p-reperes").open = matchMedia("(min-width: 861px)").matches;
    $("etape-cv").hidden = false; $("ecart").hidden = true; dernier = null; cvMesure = null;
    majPerime(); $("profil").hidden = false; majFil(); majOrigine();
    if (!curseur) $("aide-offre").textContent = "Profil cible prêt, juste en dessous."; else if (suivre) aller($("profil"));
  });
  return true;
}
$("assembler").addEventListener("click", (ev) => assembler(ev.currentTarget));

function afficherProfil(p, signaux) {
  $("p-intitule").textContent = p.intitule;
  const specs = [
    ["Contrat", p.contrat || "Non précisé"],
    ["Expérience", p.experienceAns === null ? "Non précisée" : p.experienceAns === 0 ? "Première expérience ou débutant" : `${p.experienceAns} an${p.experienceAns > 1 ? "s" : ""}`],
    // Diplôme hors de la table (DEAS, DEAES…) : il est demandé, la liste dit lequel.
    ["Diplôme", p.diplome ? p.diplome.nom : p.exigences.some((e) => e.categorie === "diplome") ? "Demandé : voir la liste" : "Non précisé"],
    ["Exigences", String(p.exigences.length)],
  ];
  $("p-specs").innerHTML = specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("p-exigences").innerHTML = p.exigences.length
    ? p.exigences.map((e, i) => `<li style="--i:${i}">${esc(e.texte)}<span class="poids" data-niveau="${e.niveau}">${NIVEAU[e.niveau]}${e.eliminatoire ? " · éliminatoire" : ""}</span>${e.deMission ? "<small>Déduit des missions : l'offre ne détaille presque pas le profil.</small>" : ""}</li>`).join("")
    : `<li>Aucune attente claire n'a été trouvée. Vérifiez que la rubrique « Profil » a bien été copiée.</li>`;
  const groupe = (titre, liste) => liste.length ? `<div><span class="ref">${titre}</span><p>${liste.map((x) => `<span class="pastille">${esc(x)}</span>`).join("")}</p></div>` : "";
  $("p-pastilles").innerHTML = groupe("Outils", p.outils) + groupe("Langues", p.langues) + groupe("Savoir-être", p.savoirEtre);
  const items = (signaux?.items || []).filter((i) => i.tone === "alerte" || i.tone === "attention");
  $("p-signaux").hidden = !items.length;
  $("p-signaux").innerHTML = items.length ? `<span class="ref">À vérifier dans cette offre</span>` + items.map((i) => `<p><b>${esc(i.titre)}.</b> ${esc(i.detail)}</p>`).join("") : "";
}

/* ---------- une offre du moment, choisie par métier, ou arrivée d'une fiche métier (?offre=CODE~ID) ---------- */
const fold = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
$("metiers-liste").innerHTML = METIERS.map((m) => `<option value="${esc(nomMetier(m))}"></option>`).join("");
// D'où vient l'annonce ouverte : son identifiant, son lien, son entreprise. Ne vaut que pour ce texte exact ; un autre collage l'oublie.
let annonce = null;
const annonceOuverte = () => {
  const cle = empreinte($("offre").value), a = annonce && annonce.cle === cle ? annonce : null, l = lienPose();
  return l ? { ...a, cle, lien: l.url, ref: a?.lien === l.url ? a.ref : undefined } : a && { ...a, lien: undefined };
};

/* ---------- le lien de l'offre : collé, reçu, ou trouvé dans l'annonce ---------- */
// Un navigateur ne peut pas lire la page d'un autre site : le lien sert à rouvrir l'annonce, à la garder dans le suivi et à la partager.
let lienPour = "";       // le texte déjà lu avec ce lien : si une tout autre annonce arrive, le lien ne la suit pas
const lienPose = () => lireAdresse($("lien-offre").value);
function majLien(dire) {
  const brut = $("lien-offre").value.trim(), l = lienPose(), a = $("ouvrir-offre");
  a.hidden = !l; if (l) { a.href = l.url; a.textContent = `Ouvrir sur ${nomDuSite(l)}`; } else a.removeAttribute("href");
  $("aide-lien").textContent = dire ?? (!brut ? "" : !l ? "Ce lien n'est pas complet : il commence par https://" : l.site && !l.annonce ? "Ce lien ouvre une page de recherche. Ouvrez l'annonce elle-même pour garder son lien direct." : "");
  majOrigine();
}
function poserLien(url, dire) { $("lien-offre").value = url || ""; lienPour = ""; majLien(dire); }
function majOrigine() {
  // La suite naturelle d'une mesure : les autres offres du même métier, avec le lieu et le contrat de celle-ci.
  const type = { cdi: "cdi", cdd: "cdd", stage: "stage", alternance: "alternance", apprentissage: "alternance", interim: "interim" }[/^[a-z]+/.exec(fold(profil?.contrat || ""))?.[0]] || "";
  const lieuOffre = annonceOuverte()?.lieu;
  $("autres-offres").href = metier ? `offres.html?metier=${encodeURIComponent(ficheMetier(metier))}${lieuOffre ? `&lieu=${encodeURIComponent(lieuOffre)}` : ""}${type ? `&contrat=${type}` : ""}` : "offres.html";
  const l = lienPose(), a = $("p-origine"); a.hidden = !l;
  if (l) { a.href = l.url; a.textContent = `Voir l'offre sur ${nomDuSite(l)}`; }
  const oui = !!profil && !!offreAssemblee && !estBase(offreAssemblee); $("partager-offre").hidden = !oui; lienPartage = "";
  // Le lien est prêt avant le clic : Safari refuse une copie qui attend un calcul.
  if (oui) { const n = ++tourPartage, { entreprise, lieu } = annonceOuverte() || {};
    lienAnnonce({ texte: offreAssemblee, lien: l?.url, poste: profil.intitule, entreprise, lieu }).then((c) => { if (n === tourPartage) lienPartage = adresseATransmettre(`atelier.html#annonce=${c}`); }, () => {}); }
}
let lienPartage = "", tourPartage = 0;
/** Un lien sans son annonce : il est gardé, et la suite est dite. */
function lienSeul(l) {
  $("offre").value = ""; $("exemple").value = ""; effacerErreur($("offre")); poserLien(l.url); garder(); majPerime();
  proposer($("aide-offre"), `Lien gardé${l.titre ? ` : ${l.titre}` : ""}. JusteCV ne peut pas lire la page d'un autre site : ouvrez l'offre, copiez tout son texte, puis collez-le ici.`, [["Ouvrir l'offre", () => $("ouvrir-offre").click()]]);
}
$("lien-offre").addEventListener("input", () => {
  const v = $("lien-offre").value, l = /\s/.test(v.trim()) ? lireLien(v) : null; if (l) $("lien-offre").value = l.url;
  lienPour = ""; majLien(); garder();
});
// Au départ du champ, l'adresse perd ce que les sites y ajoutent pour compter les visites.
$("lien-offre").addEventListener("change", () => { const l = lienPose(); if (l) { $("lien-offre").value = l.url; majLien(); garder(); } });
$("offre").addEventListener("input", (e) => {
  if (!/^insertFrom(Paste|Drop)/.test(e.inputType || "")) return;
  const l = lireLien($("offre").value); if (!l) return;
  if (l.seul) lienSeul(l); else if (l.annonce && !$("lien-offre").value.trim()) { poserLien(l.url, `Lien trouvé dans l'annonce (${nomDuSite(l)}).`); garder(); }
});
const motsDe = (t) => new Set(fold(t).split(/[^a-z0-9]+/).filter((m) => m.length > 3));
/** Le lien déjà lu avec une autre annonce ne passe pas à celle-ci. Si la nouvelle porte le sien, il est pris. */
function accorderLien(texte) {
  if (lienPour && lienPour !== texte) {
    const avant = motsDe(lienPour), ici = [...motsDe(texte)], communs = ici.filter((m) => avant.has(m)).length;
    if ($("lien-offre").value.trim() && communs < ici.length / 2) poserLien("", "Le lien de l'offre précédente a été retiré.");
  }
  const l = !$("lien-offre").value.trim() && lireLien(texte); if (l && l.annonce) poserLien(l.url, `Lien trouvé dans l'annonce (${nomDuSite(l)}).`);
  lienPour = texte;
}
$("partager-offre").addEventListener("click", async () => {
  if (!profil) return;
  const lien = lienPose(), url = lienPartage, dire = (t) => { $("aide-partage").textContent = t; };
  if (!url) { dire("Cette offre est trop longue pour tenir dans un lien."); return; }
  const contenu = `Il ouvre cette offre dans JusteCV${lien ? ", avec le lien d'origine" : ""}. Votre CV n'y est pas.`;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: `Offre : ${profil.intitule}`, url }); dire(`Lien partagé. ${contenu}`); return; } catch (e) { if (e?.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); dire(`Lien copié. ${contenu}`); } catch { dire("Ce navigateur refuse la copie. Copiez l'adresse affichée après avoir ouvert ce lien :"); const a = document.createElement("a"); a.className = "lien"; a.href = url; a.textContent = "ouvrir le lien de l'offre"; $("aide-partage").append(" ", a); }
});
function prendreOffre(o, code) {
  champs.offre.choix++;
  annonce = { cle: empreinte(o.texte), ref: o.id, lien: o.url, entreprise: o.entreprise, lieu: o.lieu };
  $("offre").value = o.texte; $("exemple").value = ""; poserLien(o.url); effacerErreur($("offre")); garder(); majPerime();
  $("aide-offre").textContent = `Offre chargée : ${o.titre}${o.entreprise ? `, ${o.entreprise}` : ""}${o.lieu ? `, ${o.lieu}` : ""} (France Travail).`;
  $("assembler").focus({ preventScroll: true });
}
/** Pose un texte chargé dans le champ de l'offre, sauf si un autre choix a suivi ; si la personne a écrit entre-temps, elle décide. */
function poserOffre(etat, libelle, poser) {
  if (etat === "perime") return;
  if (etat !== "ecrit") { poser(); return; }
  proposer($("aide-offre"), "Vous avez écrit pendant le chargement : votre texte est resté en place.", [[libelle, poser]]);
}
async function prendreBase(m) {
  const etat = commencer("offre"), b = await chargerBase(m);
  if (etat() === "perime") return;
  if (!b) { $("aide-offre").textContent = "La base de ce métier ne s'est pas chargée. Vérifiez votre connexion, ou collez une annonce."; return; }
  poserOffre(etat(), "Prendre la base à la place", () => {
    $("offre").value = texteBase(m, b); $("exemple").value = ""; poserLien(""); effacerErreur($("offre")); garder(); majPerime();
    assembler($("assembler"));
  });
}
/** Le champ de l'annonce, prêt à recevoir un collage : ce qui s'y trouve est sélectionné, jamais effacé. */
function allerColler() { const c = $("offre"); c.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "center" }); c.focus({ preventScroll: true }); c.select(); }
async function offresDuMetier() {
  const q = fold($("metier-direct").value), toute = $("offres-atelier"), m = chercherMetier(q);
  if (!m) { toute.innerHTML = q.length < 3 ? "" : `<p class="aide">Aucun métier trouvé. Essayez un mot plus courant, ou collez l'annonce.</p>`; return; }
  toute.innerHTML = `<div class="base-metier"><b>${esc(nomMetier(m))}</b><p class="aide">Les attentes habituelles de ce métier, déjà rangées par importance. À remplacer par une vraie annonce dès que vous en avez une.</p><button type="button" class="btn" id="prendre-base">Partir de cette base</button></div><div id="offres-direct"><p class="aide">Lecture des offres du moment…</p></div>`;
  $("prendre-base").addEventListener("click", () => prendreBase(m));
  const boite = $("offres-direct"), d = await chargerOffres(m.rome);
  if (fold($("metier-direct").value) !== q) return;
  garderRecherche({ metier: nomMetier(m) });        // « Chercher une vraie offre » ouvre alors la page avec ce métier déjà écrit
  if (!d || !d.offres.length) {
    boite.innerHTML = `<p class="aide">${d ? `Aucune offre ouverte sur France Travail pour ce métier. ${esc(releve(d))}` : "Les annonces en direct ne sont pas disponibles pour le moment."} Vous pouvez continuer sans elles : copiez une annonce trouvée ailleurs et collez-la ici.</p><p><button type="button" class="btn" id="coller-offre">Coller mon annonce</button></p>`;
    $("coller-offre").addEventListener("click", allerColler);
    return;
  }
  boite.innerHTML = `<p class="aide">${d.total ? `${Number(d.total).toLocaleString("fr-FR")} offre${d.total > 1 ? "s" : ""} ouverte${d.total > 1 ? "s" : ""}` : "Offres récentes"}. ${esc(releve(d))}</p><ul class="offres-mini">${d.offres.slice(0, 6).map((o, i) =>
    `<li><button type="button" class="bouton-lien" data-prendre="${i}"><b>${esc(o.titre)}</b><span>${esc([o.entreprise, o.lieu, o.contrat === "MIS" ? "Intérim" : o.contrat].filter(Boolean).join(" · "))}${o.date ? ` · ${esc(ilya(o.date))}` : ""}</span></button></li>`).join("")}</ul>`;
  boite.querySelectorAll("[data-prendre]").forEach((b) => b.addEventListener("click", () => prendreOffre(d.offres[+b.dataset.prendre], m.rome)));
}
let attenteMetier;
$("metier-direct").addEventListener("input", () => { clearTimeout(attenteMetier); attenteMetier = setTimeout(offresDuMetier, 250); });
(async () => {
  if (location.hash === "#offre") { allerColler(); return; }
  const params = new URLSearchParams(location.search), p = params.get("offre"), voulu = params.get("metier");
  if (voulu) {
    history.replaceState(null, "", location.pathname + location.hash);
    const m = METIERS.find((x) => ficheMetier(x) === voulu); if (!m) return;
    $("metier-direct").value = nomMetier(m); offresDuMetier(); prendreBase(m); return;
  }
  if (!p) return;
  const [code, id] = p.split("~");
  history.replaceState(null, "", location.pathname + location.hash);
  const etat = commencer("offre"), d = await chargerOffres(code), o = d?.offres.find((x) => String(x.id) === id);
  if (etat() === "perime") return;
  if (!o) { $("aide-offre").textContent = "Cette offre n'est plus dans la liste du moment : copiez son texte depuis le site d'emploi."; return; }
  poserOffre(etat(), "Prendre l'offre choisie", () => { prendreOffre(o, code); assembler($("assembler")); });
})();

/* ---------- import du CV ---------- */
// #aide-fichier est une zone role="status" : chaque message y est annoncé, sans déplacer le curseur ;
// les échecs prennent en plus la couleur des erreurs.
const AIDE_FICHIER = $("aide-fichier").textContent;
function direFichier(m, erreur = false) { $("aide-fichier").textContent = m; $("aide-fichier").classList.toggle("erreur", erreur); }
// Le dernier fichier choisi l'emporte, même s'il est lu avant les autres ou s'il échoue.
async function lireFichier(f) {
  if (!f) return;
  const etat = commencer("cv"); direFichier("Lecture du fichier…");
  let texte;
  try { texte = await lireFichierCv(f); }
  catch (e) { if (etat() !== "perime") direFichier(`${e.message}${$("cv").value.trim() ? " Le texte déjà en place n'a pas changé." : ""}`, true); return; }
  if (etat() === "perime") return;
  const poser = () => { $("cv").value = texte; cvFictif = false; effacerErreur($("cv")); garder(); majPerime(); direFichier(`${f.name} lu (${nbMots(texte)} mots).`); };
  if (etat() !== "ecrit") { poser(); return; }
  proposer($("aide-fichier"), `${f.name} est lu (${nbMots(texte)} mots), mais vous avez écrit pendant la lecture : votre texte est resté en place.`,
    [["Mettre le fichier à la place", () => { poser(); $("cv").focus({ preventScroll: true }); }], ["Garder mon texte", () => { direFichier("Votre texte est gardé."); $("cv").focus({ preventScroll: true }); }]]);
}
$("fichier").addEventListener("change", (ev) => { lireFichier(ev.target.files?.[0]); ev.target.value = ""; });
const zone = $("depot-zone");
["dragenter", "dragover"].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.add("survol"); }));
["dragleave", "drop"].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.remove("survol"); }));
zone.addEventListener("drop", (e) => lireFichier(e.dataTransfer?.files?.[0]));

function mesurer(bouton, direct = false) {
  if (!profil) return;
  const cv = $("cv").value.trim(), n = nbMots(cv);
  if (!n) { signaler($("cv"), "Ajoutez votre CV : importez un fichier ou collez son texte."); return; }
  if (n < 20) { signaler($("cv"), `${n} mot${n > 1 ? "s" : ""} lu${n > 1 ? "s" : ""}, il en faut au moins 20 : ajoutez vos expériences et votre formation.`); return; }
  effacerErreur($("cv")); $("aide-cv").textContent = "";
  // L'offre a changé depuis l'assemblage : l'ancien profil ne sert plus. On assemble d'abord la nouvelle, puis on mesure.
  if (offreChangee()) { if (!assembler($("assembler"), true, false)) return; $("aide-cv").textContent = "L'offre avait changé : le profil cible a été assemblé à nouveau."; }
  const r = appliquerDits(ecart(profil, cv), cv);
  lire({ zone: $("depot-zone"), champ: $("cv"), bouton, direct, libelle: "Comparaison…", teinte: "cv", lus: ["offre", "cv"], aide: $("aide-cv"),
    marques: r.correspondances.map((c) => c.preuve || ""), fin: (n) => `${n} ligne${n > 1 ? "s" : ""} retrouvée${n > 1 ? "s" : ""}` }, (curseur) => {
    // Mémoire du module seulement : la mesure précédente sur la même offre, pour dire ce qui a bougé.
    const avant = dernier;
    cvMesure = cv; fictifMesure = cvFictif; afficherEcart(r, avant);
    afficherReperes(cv);
    majPerime(); $("ecart").hidden = false; majFil();
    if (curseur) aller($("ecart")); else $("aide-cv").textContent = "Écart mesuré, juste en dessous.";
  });
}
$("mesurer").addEventListener("click", (ev) => mesurer(ev.currentTarget));

/* ---------- un résultat qui ne correspond plus au texte saisi est signalé ---------- */
let offreAssemblee = null, cvMesure = null;
const offreChangee = () => !!profil && $("offre").value.trim() !== offreAssemblee;
// CV d'exemple : on retient son origine plutôt que de comparer le texte au caractère près, pour qu'une ligne ajoutée
// ou corrigée ne le rende pas « réel ». cvFictif : le CV en place vient de l'exemple ; fictifMesure : celui de la dernière
// mesure en venait. Posé par « Utiliser le CV d'exemple », par un collage du CV d'exemple tel quel, ou au retour d'un
// brouillon qui le contient encore ; levé quand le champ est vidé, quand un fichier est importé, ou quand le texte
// ne contient plus l'essentiel de l'exemple.
let cvFictif = false, fictifMesure = false;
// L'essentiel de l'exemple : la moitié au moins de ses lignes de 20 caractères ou plus (expériences, diplôme…),
// retrouvées telles quelles. Les intitulés courts (« Formation », le nom) ne comptent pas : un vrai CV les a aussi.
const lignesExemple = (t) => t.split("\n").map((l) => l.trim()).filter((l) => l.length >= 20);
function resteExemple(texte) {
  const t = String(texte ?? "");
  const reste = (d) => { const ls = lignesExemple(d.cv); return ls.filter((l) => t.includes(l)).length * 2 >= ls.length; };
  // Les CV par situation sont courts, exprès : « Bac STMG, session 2027 » peut se lire dans un vrai CV. Il y faut aussi le nom.
  return !!t.trim() && (DOMAINES.some(reste) || SITUATIONS.some((d) => t.includes(d.cv.split("\n")[0]) && reste(d)));
}
function bandeau(el, etat) {
  const cle = etat ? etat.join("|") : "";
  if (el.dataset.etat === cle) return; // pas de nouvelle annonce à chaque frappe
  el.dataset.etat = cle;
  el.innerHTML = etat ? `<p><span>${etat[0]}</span> <button type="button" class="bouton-lien lien" data-refaire="${etat[2]}">${etat[1]}</button></p>` : "";
}
function majPerime() {
  const autreOffre = offreChangee();
  const cvChange = !!dernier && $("cv").value.trim() !== cvMesure;
  const OFFRE = ["L'offre a changé.", "Assembler à nouveau", "assembler"], CV = ["Votre CV a changé depuis cette mesure.", "Mesurer à nouveau", "mesurer"];
  bandeau($("p-perime"), autreOffre ? OFFRE : null);
  bandeau($("e-perime"), !dernier ? null : autreOffre ? OFFRE : cvChange ? CV : null);
  $("profil").classList.toggle("perime", autreOffre);
  $("ecart").classList.toggle("perime", !!dernier && (autreOffre || cvChange));
  majExemple();
}
["offre", "cv"].forEach((id) => $(id).addEventListener("input", majPerime));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-refaire]"); if (!b) return;
  if (b.dataset.refaire === "assembler") assembler($("assembler"), true); else mesurer($("mesurer"), true);
});
$("corriger").addEventListener("click", versCv); $("fin-corriger").addEventListener("click", versCv);

// Phrase de tête : uniquement des faits comptés, jamais un pronostic. Un éliminatoire absent passe avant tout,
// même quand le score est déjà sous 49 % (la mention « plafonné » n'apparaît alors pas).
const POIDS = { obligatoire: 3, souhaitee: 2, atout: 1 };
const cite = (t) => `« ${t} »`;
function phraseDeTete(r) {
  const cs = r.correspondances, elim = cs.filter((c) => c.eliminatoire && c.statut === "absente");
  const oblig = cs.filter((c) => c.niveau === "obligatoire" && c.statut === "absente" && !c.horsScore).length;
  // Le silence du CV n'est pas une réponse : on demande, on ne dit pas que la personne ne l'a pas.
  const muet = (c) => (c.absence || "muet") === "muet", muets = elim.filter(muet), dits = elim.filter((c) => !muet(c)), l = (x) => x.map((c) => cite(c.texte)).join(", ");
  if (elim.length) return [dits.length ? `Votre CV dit que ce critère exigé n'est pas encore obtenu : ${l(dits)}.`.replace("ce critère exigé n'est pas encore obtenu", dits.length > 1 ? "ces critères exigés ne sont pas encore obtenus" : "ce critère exigé n'est pas encore obtenu") : "",
    muets.length ? `${muets.length > 1 ? "Critères exigés à confirmer" : "Critère exigé à confirmer"} : ${l(muets)}. Votre CV n'en parle pas. Si vous l'avez, écrivez-le et mesurez à nouveau.` : ""].filter(Boolean).join(" ");
  if (oblig) return oblig > 1 ? `${oblig} exigences obligatoires ne se lisent pas dans votre CV.` : "Une exigence obligatoire ne se lit pas dans votre CV.";
  if (!r.plan.length) return "Toutes les exigences sont visibles dans votre CV.";
  const aFaire = r.plan.filter((p) => !p.horsScore), n = aFaire.length;
  if (!n) return "Rien ne manque dans votre CV. Il reste une condition pratique à confirmer.".replace("une condition pratique", r.plan.length > 1 ? `${r.plan.length} conditions pratiques` : "une condition pratique");
  // Un éliminatoire seulement « en partie » : rien de rassurant, le seul décompte (il est le premier point du plan).
  if (cs.some((c) => c.eliminatoire && c.statut === "partielle")) return `${n} point${n > 1 ? "s" : ""} à travailler.`;
  const autres = aFaire.every((p) => p.niveau !== "obligatoire");
  return `Les exigences obligatoires se lisent dans votre CV. ${n} point${n > 1 ? "s" : ""}${autres ? ` souhaité${n > 1 ? "s" : ""} ou atout${n > 1 ? "s" : ""}` : ""} à travailler.`;
}

/* ---------- « c'est déjà dans mon CV » : la personne désigne la ligne que l'outil n'a pas reconnue ---------- */
// L'outil compare des mots : une autre façon de le dire peut lui échapper. La ligne doit exister dans le CV ;
// si elle en disparaît, le choix tombe avec elle. Le score le dit toujours : « compté par vous ».
function appliquerDits(r, cv) {
  const lignes = new Set(cv.split("\n").map((l) => l.trim()));
  for (const [id, ligne] of dits) if (!lignes.has(ligne)) dits.delete(id);
  const cs = r.correspondances.map((c) => (dits.has(c.id) && c.statut !== "presente"
    ? { ...c, statut: "presente", horsScore: false, dit: true, preuve: dits.get(c.id), note: "Compté présent par vous. Un logiciel de tri cherche les mots de l'offre : reprenez-les dans cette ligne." } : c));
  return cs.some((c) => c.dit) ? { ...r, correspondances: cs, score: matchScore(cs), plan: r.plan.filter((p) => !cs.some((c) => c.id === p.id && c.dit)) } : r;
}
/** Recalcule l'écart sur le CV déjà mesuré, sans relire l'offre ni quitter la page des yeux. */
function redire(id, ligne) {
  const y = scrollY, avant = dernier, c = avant.correspondances.find((x) => x.id === id), li = [...document.querySelectorAll("#e-plan .plan > li")].findIndex((x) => x.querySelector(".cas")?.dataset.id === id);
  if (ligne) dits.set(id, ligne); else dits.delete(id);
  afficherEcart(appliquerDits(ecart(profil, cvMesure), cvMesure), avant);
  document.querySelectorAll("#e-lignes li, #e-plan li").forEach((x) => { x.style.animation = "none"; });
  if (ligne) {
    const ol = $("e-plan").querySelector(".plan"), s = dernier.score, dit = document.createElement("li"); dit.className = "plan-dit"; dit.style.animation = "none";
    dit.innerHTML = `<p class="cas-fait" role="status"><b>Compté présent :</b> ${esc(c.texte)}${s && avant.score ? ` <span>(${avant.score.score} % avant, ${s.score} % maintenant)</span>` : ""}</p><button type="button" class="bouton-lien lien" data-dedire="${esc(id)}">Annuler ce choix</button>`;
    if (dernier.plan.length) ol.insertBefore(dit, ol.children[Math.max(0, li)] || null); else ol.prepend(dit);
    dit.querySelector("button").focus({ preventScroll: true });
  } else [...document.querySelectorAll("#e-plan .cas")].find((x) => x.dataset.id === id)?.querySelector("button")?.focus({ preventScroll: true });
  scrollTo({ top: y, behavior: "instant" });
}
function ouvrirDit(boite) {
  const id = `dit-${boite.dataset.id}`, lignes = [...new Set(cvMesure.split("\n").map((l) => l.trim()).filter((l) => l.split(/\s+/).length > 1))];
  boite.innerHTML = `<label for="${id}">Quelle ligne de votre CV le dit ?</label>
    <select id="${id}"><option value="">Choisissez la ligne</option>${lignes.map((l, i) => `<option value="${i}">${esc(l.length > 90 ? l.slice(0, 89) + "…" : l)}</option>`).join("")}</select>
    <p class="aide" role="status">L'outil compare des mots : une autre façon de le dire peut lui échapper.</p>
    <div class="barre"><button type="button" class="btn" data-compter>Compter cette exigence</button><button type="button" class="bouton-lien lien" data-fermer>Annuler</button></div>`;
  boite.lignes = lignes; $(id).focus({ preventScroll: true });
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-dedire]"); if (b && dernier) redire(b.dataset.dedire, null); });

function afficherEcart(r, avant = null) {
  const s = r.score;
  dernier = r; $("e-score").textContent = "0"; compter($("e-score"), s ? s.score : NaN, 1200);
  // Mesure précédente sur la même offre : une ligne, et « avant : … » là où le statut a changé. Rien n'est stocké.
  const sAvant = avant?.score;
  $("e-avant").hidden = !(s && sAvant);
  $("e-avant").textContent = s && sAvant ? `Mesure précédente : ${sAvant.score} %` : "";
  const statutAvant = new Map((avant?.correspondances || []).map((c) => [c.id, c]));
  const etat = (c) => {
    const st = `<span class="statut ${classeStatut(c)}">${nomStatut(c)}</span>`, a = statutAvant.get(c.id);
    return a && a.statut !== c.statut ? `<span class="etat">${st}<small class="avant">avant : ${nomStatut(a)}</small></span>` : st;
  };
  const confirmer = r.correspondances.filter((c) => c.horsScore).length, ditsVus = r.correspondances.filter((c) => c.dit).length;
  $("e-jauge").style.width = s ? `${s.score}%` : "0";
  $("e-detail").innerHTML = `<strong class="detail-tete">${esc(phraseDeTete(r))}</strong> ` + (s
    ? `${s.presentes} présente${s.presentes > 1 ? "s" : ""}, ${s.partielles} en partie, ${s.absentes} absente${s.absentes > 1 ? "s" : ""} sur ${s.total} exigences.${s.eliminatoires ? ` <b>Score plafonné à 49 %</b> tant qu'un critère exigé ne se lit pas dans le CV.` : ""}${confirmer ? ` ${confirmer} condition${confirmer > 1 ? "s" : ""} pratique${confirmer > 1 ? "s" : ""} à confirmer, hors score.` : ""}${ditsVus ? ` ${ditsVus} compté${ditsVus > 1 ? "es" : "e"} présente${ditsVus > 1 ? "s" : ""} par vous.` : ""}`
    : "L'offre contient moins de trois exigences claires : le pourcentage ne serait pas fiable, voici seulement le détail.");
  // Chaque segment pèse ce que pèse l'exigence dans le calcul : 3, 2 ou 1.
  $("e-jalons").innerHTML = r.correspondances.filter((c) => !c.horsScore).map((c, i) => `<i data-s="${c.statut}" style="--i:${i};flex:${POIDS[c.niveau] || 1}"></i>`).join("");
  $("e-lignes").innerHTML = r.correspondances.map((c, i) => `<li style="--i:${i}"><span>${esc(c.texte)}</span>${etat(c)}${c.preuve ? `<small>Dans votre CV : « ${esc(c.preuve)} »</small>` : ""}${c.note ? `<small>${esc(c.note)}</small>` : ""}${c.dit ? `<small><button type="button" class="bouton-lien lien" data-dedire="${esc(c.id)}">Annuler ce choix</button></small>` : ""}</li>`).join("");
  const commune = phraseCommune(r.plan), g = gains(r), enCours = lignesEnCours();
  afficherMissions(r);
  r.gains = g;
  const gainDe = (p) => { const x = g.get(p.id); if (!x) return "";
    return x.gain > 0 ? `<span class="gain">+${x.gain} point${x.gain > 1 ? "s" : ""} si c'est vrai et écrit</span>`
      : x.plafond ? `<span class="gain nul">Sans effet tant qu'un critère exigé ne se lit pas dans le CV</span>` : ""; };
  $("e-plan").innerHTML = r.plan.length
    ? `<p class="plan-commun"><b>Déjà fait ?</b> ${esc(commune)}</p><ol class="plan">${r.plan.map((p, i) =>
        `<li style="--i:${i}"><h4>${esc(p.texte)} <span class="poids" data-niveau="${p.niveau}">${NIVEAU[p.niveau]}${p.eliminatoire ? " · éliminatoire" : ""}</span>${gainDe(p)}</h4>${p.siDejaFait !== commune ? `<p><b>Déjà fait ?</b> ${esc(p.siDejaFait)}</p>` : ""}${p.sinon ? `<p><b>Sinon :</b> ${esc(p.sinon)}</p>` : ""}<div class="cas" data-id="${esc(p.id)}">${BOUTONS_CAS}</div></li>`).join("")}</ol>`
    : `<ol class="plan"><li><h4>Votre CV couvre tout le profil cible.</h4><p>Vérifiez que chaque ligne est appuyée par un exemple concret, puis postulez.</p></li></ol>`;
  rendreLignes(enCours, r);
  $("fin-corriger").parentElement.hidden = !r.plan.length;
  approfondir(r);
  majBilan();
  insecables($("ecart"));
}

/* ---------- les missions : ce que la personne ferait là-bas, et ce que son CV montre déjà ---------- */
// Hors score : l'offre décrit ce travail, elle ne l'exige pas. Une mission que le CV ne dit pas n'est donc pas un « manque ».
// On lit un CV, pas une vie : « votre CV en parle », jamais « vous savez faire » ; et « pas repéré », car le même travail peut être dit avec des mots que l'outil ne relie pas.
const MISSION = { presente: "Votre CV en parle", partielle: "À préciser", absente: "Pas repéré" };
function afficherMissions(r) {
  const l = r.missions = missionsVues(profil, cvMesure), n = l.filter((m) => m.statut === "presente").length, reste = l.length - n;
  $("e-missions").hidden = l.length < 2; if (l.length < 2) return;
  $("e-missions-resume").textContent = `${n ? `Votre CV parle déjà de ${n} mission${n > 1 ? "s" : ""} sur ${l.length}.` : `Votre CV ne parle clairement d'aucune des ${l.length} missions.`} Hors score : l'offre les décrit, elle ne les exige pas.${reste ? " Pour les autres, relisez votre CV : si vous l'avez déjà fait, écrivez-le avec les mots de l'offre, dans l'expérience concernée." : ""}`;
  $("e-missions-liste").innerHTML = l.map((m, i) => `<li style="--i:${i}"><span>${esc(m.texte.charAt(0).toUpperCase() + m.texte.slice(1))}</span><span class="statut ${m.statut === "absente" ? "confirmer" : m.statut}">${MISSION[m.statut]}</span>${m.preuve ? `<small>${m.statut === "presente" ? "Dans votre CV" : "Le plus proche dans votre CV"} : « ${esc(m.preuve)} »</small>` : ""}${m.statut === "presente" ? "" : `<div class="cas" data-id="${esc(m.id)}">${BOUTON_MISSION}</div>`}</li>`).join("");
  $("e-missions-compte").textContent = n ? `${n} sur ${l.length} dans votre CV` : `${l.length} missions à relire`;
}

/** Espaces insécables du français dans un texte posé par le script : jamais un « : » ou un « » » seul en début de ligne sur téléphone. */
function insecables(racine) {
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(n.parentNode.tagName)) continue; const t = n.data.replace(/« /g, "«\u00a0").replace(/ (?=[»:;!?](?:[\s.,)»]|$))/g, "\u00a0"); if (t !== n.data) n.data = t; }
}

/* ---------- analyse approfondie : lisibilité, mots de l'offre, marché, entretien ---------- */
function approfondir(r) {
  const cv = $("cv").value, offre = $("offre").value;
  r.lisibilite = lisibilite(cv, profil);
  $("e-lisibilite").innerHTML = r.lisibilite.map((x) => `<li class="${x.ok ? "ok" : "a-revoir"}"><b>${esc(x.titre)}</b><span>${esc(x.detail)}</span></li>`).join("");
  const revoir = r.lisibilite.filter((x) => !x.ok).length;
  $("e-recruteur-compte").textContent = revoir ? `${revoir} point${revoir > 1 ? "s" : ""} à revoir` : "Rien à revoir";
  const mo = motsOffre(offre, cv, profil); r.mots = mo;
  $("e-mots-compte").textContent = mo.mots.length < 3 ? "" : `${mo.mots.filter((m) => m.vu).length} sur ${mo.mots.length} dans votre CV`;
  $("e-mots-resume").textContent = mo.mots.length < 3 ? "L'offre répète peu de mots : rien de plus à compter ici."
    : `${mo.mots.filter((m) => m.vu).length} des ${mo.mots.length} mots qui reviennent le plus dans l'offre sont déjà dans votre CV. Ceux qui manquent ne s'ajoutent que s'ils décrivent ce que vous avez fait.`;
  $("e-mots").innerHTML = mo.mots.length < 3 ? "" : mo.mots.map((m) => `<span class="${m.vu ? "vu" : "absent"}" title="${m.n} fois dans l'offre">${esc(m.mot)}<small>${m.vu ? "dans le CV" : "absent"}</small></span>`).join("");
  r.questions = questions(profil, r);
  $("e-questions").innerHTML = r.questions.map((x) => `<li><b>${esc(x.q)}</b>${x.aide ? `<span>${esc(x.aide)}</span>` : ""}</li>`).join("");
  $("e-questions-compte").textContent = `${r.questions.length} question${r.questions.length > 1 ? "s" : ""}`;
  const boite = $("e-marche"); boite.hidden = true;
  if (!metier?.rome) return;
  const pour = metier;
  chargerOffres(metier.rome).then((d) => {
    const m = marcheCv(d, cv);
    if (!m || metier !== pour || dernier !== r) return;
    const s = m.salaires || {};
    boite.innerHTML = `<h3 class="petit-titre">Ce que demandent les offres du moment</h3>
      <p class="aide">${Number(m.n)} annonces récentes de France Travail pour « ${esc(metier.nom)} »${m.total ? `, sur ${Number(m.total).toLocaleString("fr-FR")} ouvertes en France` : ""}, mises à jour ${esc(ilya(m.maj))}.${s.median ? ` Salaire indiqué : médiane ${Number(s.median).toLocaleString("fr-FR")} € brut par mois.` : ""}</p>
      <ul class="marche-liste">${m.competences.map((c) => `<li class="${c.vu ? "vu" : "absent"}"><span>${esc(c.t)}</span><b>${Number(c.part)} % des offres</b><small>${c.vu ? "Visible dans votre CV" : "Pas visible dans votre CV"}</small></li>`).join("")}</ul>
      <p class="aide"><a class="lien" href="metiers/${esc(ficheMetier(metier))}.html#direct">Voir les offres du moment</a></p>`;
    insecables(boite); boite.hidden = false;
  });
}

/* ---------- le plan : une seule liste, dans l'ordre du moteur (éliminatoire, obligatoire, souhaitée, atout) ---------- */
// La phrase « déjà fait ? » la plus fréquente est dite une fois en tête ; un point ne garde la sienne que si elle diffère.
function phraseCommune(plan) {
  if (!plan.length) return "";
  const n = new Map(); plan.forEach((p) => n.set(p.siDejaFait, (n.get(p.siDejaFait) || 0) + 1));
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/* ---------- « c'est mon cas » : une ligne prête, que la personne complète et place elle-même ---------- */
// La ligne vient de la base du métier (ou de l'exigence elle-même). Elle n'entre dans le CV que sur un clic,
// et jamais tant qu'il reste un blanc entre crochets : le chiffre, la date ou l'employeur sont ceux de la personne.
const NOM_RUBRIQUE = { formation: "Formation", divers: "Informations utiles", langues: "Langues", qualites: "Qualités", competences: "Compétences", experiences: "Expériences" };
function ouvrirCas(boite) {
  const c = dernier?.correspondances.find((x) => x.id === boite.dataset.id) || dernier?.missions?.find((x) => x.id === boite.dataset.id); if (!c) return;
  const l = c.categorie ? lignePour(c, base) : { ligne: ligneMission(c.texte), lettre: "" }, t = remplirCas(boite, c.texte, l.lettre, l.ligne);
  t.focus({ preventScroll: true }); choisirBlanc(t);
}
const optionsOu = (exps) => exps.map((x) => `<option value="${x.ligne}">${esc(x.texte.replace(/^[-•*]\s*/, "").slice(0, 90))}</option>`).join("") + `<option value="">Ailleurs : rubrique Compétences</option>`;
function remplirCas(boite, exigence, lettre, ligne) {
  const exps = lettre === "" ? experiencesDuCv($("cv").value) : [], id = `cas-${boite.dataset.id}`;
  boite.dataset.lettre = lettre; boite.exigence = exigence; boite.exps = exps;
  boite.innerHTML = `<label for="${id}">La ligne pour votre CV</label>
    <textarea id="${id}" rows="2" aria-describedby="${id}-aide">${esc(ligne)}</textarea>
    ${exps.length ? `<label for="${id}-ou">Où l'avez-vous fait ?</label><select id="${id}-ou">${optionsOu(exps)}</select>` : ""}
    <p class="aide" id="${id}-aide" role="status"></p>
    <div class="barre"><button type="button" class="btn" data-ajouter>Ajouter à mon CV</button><button type="button" class="bouton-lien lien" data-fermer>Annuler</button></div>`;
  direBlancs(boite);
  return $(id);
}
// Une nouvelle mesure refait la liste : les lignes que la personne est en train d'écrire sont relevées avant, puis remises à leur place.
// Si leur exigence n'est plus dans le plan, elles restent à la fin, tant qu'elles ont été modifiées.
const CAS = "#e-plan .cas, #e-missions-liste .cas";
function lignesEnCours() {
  return [...document.querySelectorAll(CAS)].flatMap((boite) => {
    const t = boite.querySelector("textarea"); if (!t) return [];
    const ou = boite.querySelector("select");
    return [{ exigence: boite.exigence, lettre: boite.dataset.lettre, proposee: t.defaultValue, ecrite: t.value, a: t.selectionStart, b: t.selectionEnd, ou: ou && (boite.exps.find((x) => String(x.ligne) === ou.value)?.texte ?? "") }];
  });
}
function rendreLignes(lignes, r) {
  lignes.forEach((l, i) => {
    const c = r.correspondances.find((x) => x.texte === l.exigence) || r.missions?.find((x) => x.texte === l.exigence);
    let boite = c && [...document.querySelectorAll(CAS)].find((x) => x.dataset.id === c.id);
    if (!boite) {
      if (l.ecrite === l.proposee) return;
      const li = document.createElement("li"); li.className = "plan-dit"; li.style.animation = "none";
      li.innerHTML = `<h4>${esc(l.exigence)}</h4><p>${c ? (c.categorie ? "Cette exigence se lit maintenant dans votre CV." : "Ce travail se lit maintenant dans votre CV.") : "Ce point n'est pas dans l'offre mesurée."} La ligne que vous écriviez est gardée ici.</p><div class="cas" data-id="gardee-${i}" data-gardee></div>`;
      $("e-plan").querySelector(".plan").append(li); boite = li.querySelector(".cas");
    }
    const t = remplirCas(boite, l.exigence, l.lettre, l.proposee), ou = boite.querySelector("select");
    t.value = l.ecrite; t.setSelectionRange(l.a, l.b);
    if (ou && l.ou !== null) { const x = boite.exps.find((e) => e.texte === l.ou); ou.value = x ? String(x.ligne) : ""; }
    direBlancs(boite);
  });
}
function direBlancs(boite) {
  const t = boite.querySelector("textarea"), n = blancs(t.value).length, vide = !t.value.trim();
  boite.querySelector("[data-ajouter]").setAttribute("aria-disabled", n > 0 || vide);
  boite.querySelector(".aide").textContent = vide ? "Écrivez la ligne avec vos mots." : n ? `${n} blanc${n > 1 ? "s" : ""} à remplir, ou à effacer.` : boite.dataset.lettre === "" ? "Relisez : vous devez pouvoir la raconter en entretien." : `Elle ira dans la rubrique ${NOM_RUBRIQUE[RUBRIQUE[boite.dataset.lettre]]}.`;
}
/** Sélectionne le blanc suivant : on tape, il est remplacé. */
function choisirBlanc(t, depuis = 0) {
  const m = /\[[^\]\n]*\]/.exec(t.value.slice(depuis)); if (!m) return false;
  t.setSelectionRange(depuis + m.index, depuis + m.index + m[0].length); return true;
}
const boutonsDe = (boite) => (/^m\d/.test(boite.dataset.id) ? BOUTON_MISSION : BOUTONS_CAS);
function fermerCas(boite, html = boutonsDe(boite)) {
  // Une ligne gardée à part n'a plus d'exigence à travailler : fermée, elle disparaît de la liste.
  if ("gardee" in boite.dataset && html === boutonsDe(boite)) { boite.closest("li").remove(); $("ecart").focus({ preventScroll: true }); return; }
  boite.innerHTML = html; (boite.querySelector("button") || $("ecart")).focus({ preventScroll: true }); }
/** Les boutons « écrire la ligne » servent au plan et aux missions. */
function surListes(type, f) { for (const id of ["e-plan", "e-missions-liste"]) $(id).addEventListener(type, f); }
surListes("input", (e) => { const b = e.target.closest(".cas"); if (b && e.target.matches("textarea")) direBlancs(b); });
surListes("keydown", (e) => {
  if (!e.target.matches(".cas textarea")) return;
  if (e.key === "Tab" && !e.shiftKey && choisirBlanc(e.target, e.target.selectionEnd)) e.preventDefault();   // Tab passe au blanc suivant
  if (e.key === "Enter") { e.preventDefault(); e.target.closest(".cas").querySelector("[data-ajouter]").click(); }
  if (e.key === "Escape") fermerCas(e.target.closest(".cas"));
});
surListes("keydown", (e) => { if (e.key !== "Escape" || !e.target.matches(".cas select")) return; const b = e.target.closest(".cas"); if (b.querySelector("[data-retirer]")) montrerAjout(b); else fermerCas(b); });
surListes("click", (e) => {
  const b = e.target.closest("button"), boite = b?.closest(".cas"); if (!boite) return;
  if ("cas" in b.dataset) ouvrirCas(boite);
  else if ("deja" in b.dataset) ouvrirDit(boite);
  else if ("compter" in b.dataset) {
    const s = boite.querySelector("select");
    if (!s.value) { boite.querySelector(".aide").textContent = "Choisissez d'abord la ligne de votre CV."; s.focus({ preventScroll: true }); return; }
    redire(boite.dataset.id, boite.lignes[Number(s.value)]);
  }
  else if ("fermer" in b.dataset) fermerCas(boite);
  else if ("ajouter" in b.dataset) {
    const t = boite.querySelector("textarea"), ligne = t.value.replace(/\s+/g, " ").trim();
    if (b.getAttribute("aria-disabled") === "true") { t.focus({ preventScroll: true }); choisirBlanc(t); return; }
    const s = boite.querySelector("select"), avant = $("cv").value; let ou = s?.value ? Number(s.value) : null;
    // Le CV a pu bouger depuis l'ouverture de cette case : l'expérience choisie est retrouvée par son texte, ou redemandée.
    if (s) {
      const exps = experiencesDuCv(avant), voulue = boite.exps.find((x) => x.ligne === ou)?.texte, memes = exps.filter((x) => x.texte === voulue);
      if (ou !== null && !memes.some((x) => x.ligne === ou)) {
        if (memes.length !== 1) { boite.exps = exps; s.innerHTML = optionsOu(exps); boite.querySelector(".aide").textContent = "Votre CV a changé : dites à nouveau où placer cette ligne, puis ajoutez-la."; s.focus({ preventScroll: true }); return; }
        ou = memes[0].ligne;
      }
    }
    changerCv(insererDansCv(avant, ligne, boite.dataset.lettre, ou));
    boite.ajout = { ligne, avant, apres: $("cv").value }; montrerAjout(boite);
  } else if ("defaire" in b.dataset) {
    // Rien d'autre n'a bougé : on rend le texte exact d'avant. Sinon, la personne désigne la ligne : aucun retrait au jugé.
    if ($("cv").value !== boite.ajout.apres) { choisirRetrait(boite); return; }
    changerCv(boite.ajout.avant); fermerCas(boite);
  }
  else if ("laisser" in b.dataset) montrerAjout(boite);
  else if ("retirer" in b.dataset) {
    const s = boite.querySelector("select"), ls = boite.ajout.vu.split("\n");
    if (!s.value) { boite.querySelector(".aide").textContent = "Choisissez d'abord la ligne à retirer."; s.focus({ preventScroll: true }); return; }
    if ($("cv").value !== boite.ajout.vu) { choisirRetrait(boite, "Votre CV vient encore de changer. Choisissez à nouveau."); return; }
    const [partie] = ls.splice(Number(s.value), 1); changerCv(ls.join("\n"));
    fermerCas(boite, `<p class="cas-fait" role="status"><b>Retiré de votre CV :</b> ${esc(partie.trim())}</p>${"gardee" in boite.dataset ? "" : boutonsDe(boite)}`);
  }
});
/** Le CV modifié par un bouton du plan : même suite que s'il avait été modifié au clavier. */
function changerCv(texte) { $("cv").value = texte; champs.cv.frappe++; garder(); majPerime(); majExemple(); }
function montrerAjout(boite) {
  fermerCas(boite, `<p class="cas-fait" role="status"><b>Ajouté à votre CV :</b> ${esc(boite.ajout.ligne)}</p><div class="barre"><button type="button" class="bouton-lien lien" data-refaire="mesurer">Mesurer à nouveau</button><button type="button" class="bouton-lien lien" data-defaire>Retirer cette ligne</button></div>`);
}
function choisirRetrait(boite, dit = "Votre CV a changé depuis cet ajout. Rien ne part sans votre choix.") {
  const vu = $("cv").value, id = `retrait-${boite.dataset.id}`, court = (t) => (t.length > 80 ? couper(t, 79) + "…" : t);
  const lignes = vu.split("\n").map((t, n) => ({ t: t.trim(), n })).filter((x) => x.t), meme = (x) => x.t.replace(/^- /, "") === boite.ajout.ligne;
  const groupe = (titre, l) => (l.length ? `<optgroup label="${titre}">${l.map((x) => `<option value="${x.n}">Ligne ${x.n + 1} : ${esc(court(x.t))}</option>`).join("")}</optgroup>` : "");
  boite.ajout.vu = vu;
  boite.innerHTML = lignes.length ? `<label for="${id}">Quelle ligne retirer de votre CV ?</label>
    <select id="${id}" aria-describedby="${id}-aide"><option value="">Choisissez la ligne</option>${groupe("Même texte que l'ajout", lignes.filter(meme))}${groupe("Autres lignes", lignes.filter((x) => !meme(x)))}</select>
    <p class="aide" id="${id}-aide" role="status">${esc(dit)}</p>
    <div class="barre"><button type="button" class="btn" data-retirer>Retirer la ligne choisie</button><button type="button" class="bouton-lien lien" data-laisser>Ne rien retirer</button></div>`
    : `<p class="cas-fait" role="status">Votre CV est vide : il n'y a rien à retirer.</p><div class="barre"><button type="button" class="bouton-lien lien" data-laisser>Revenir</button></div>`;
  boite.querySelector("select, button").focus({ preventScroll: true });
  // Deux lignes au même texte se distinguent par leurs voisines.
  boite.querySelector("select")?.addEventListener("change", (e) => {
    const i = lignes.findIndex((x) => String(x.n) === e.target.value), pres = [lignes[i - 1] && `après « ${court(lignes[i - 1].t)} »`, lignes[i + 1] && `avant « ${court(lignes[i + 1].t)} »`].filter(Boolean).join(", ");
    boite.querySelector(".aide").textContent = i < 0 ? dit : `Ligne ${lignes[i].n + 1}${pres ? `, ${pres}` : ""}.`;
  });
}

/* ---------- passerelle vers l'analyse complète (serveur, jury, CV adapté) ---------- */
$("complet").addEventListener("click", (e) => {
  const texte = $("offre").value.trim(), cv = $("cv").value.trim(), el = $("complet");
  const job = { v: 1, title: offreChangee() ? profilCible(texte).intitule : profil?.intitule || "", company: "", location: "", url: "", host: "", text: couper(texte) };
  const lien = "app/#job=" + encodeURIComponent(JSON.stringify(job));
  // « coller » : l'analyse attend ce CV au lieu de partir avec un autre, enregistré là-bas lors d'une visite précédente.
  const partir = (ev, cible = lien) => { $("aide-complet").textContent = ""; if (window.justePassage) window.justePassage(cible, ev, el); else location.href = cible; };
  if (ecrire(VERS_ANALYSE, couper(cv, 12000))) { partir(e); return; }
  // Le CV n'est pas passé. Un ancien CV resté là partirait à sa place : on l'efface, et on ne continue que s'il n'y en a plus.
  const vide = effacer(VERS_ANALYSE);
  proposer($("aide-complet"), `Rien n'est parti : ce navigateur a refusé de transmettre votre CV à l'analyse.${vide ? "" : " Une version plus ancienne y est encore : fermez cet onglet et recommencez si le refus persiste."}`,
    [["Réessayer", () => { el.focus({ preventScroll: true }); el.click(); }], ...(vide ? [["Continuer et coller mon CV là-bas", (ev) => partir(ev, lien.replace("#", "?coller=1#"))]] : [])], true);
});

/* ---------- l'offre face à la base du métier : ce qu'elle confirme, ce qu'elle ajoute, ce qu'elle ne dit pas ---------- */
function afficherReperes(cv) {
  const box = $("p-reperes"), type = !!offreAssemblee && estBase(offreAssemblee);
  // Partie de la base elle-même : la comparer à elle-même n'apprendrait rien.
  box.hidden = !metier || !base || type || !profil?.exigences.length; if (box.hidden) return;
  $("r-titre").textContent = `Cette offre, face à ce qu'on demande d'habitude pour « ${metier.nom} »`;
  $("r-fiche").href = "metiers/" + ficheMetier(metier) + ".html";
  const r = comparer(base, profil, offreAssemblee, cv || "");
  const visible = (x) => cv ? `<span>${x.dansCv ? "Déjà visible dans votre CV" : "Pas visible dans votre CV"}</span>` : "";
  const bloc = (titre, aide, items) => items.length ? `<h4>${titre}</h4><p class="aide">${aide}</p><ul class="reperes-liste">${items.join("")}</ul>` : "";
  const li = (x) => `<li class="${cv ? (x.dansCv ? "vu" : "absent") : ""}">${esc(x.texte)}${visible(x)}</li>`;
  const communs = r.lignes.filter((x) => x.dansOffre), tus = r.lignes.filter((x) => !x.dansOffre && x.lettre !== "Q" && x.niveau < 3);
  $("r-listes").innerHTML = bloc("En plus dans cette offre", "Moins habituel pour ce métier : si vous l'avez, montrez-le.", r.ajouts.map((e) => `<li>${esc(e.texte)}</li>`))
    + bloc("Demandé ici, comme d'habitude", "La base du métier. Ces points doivent se voir en dix secondes.", communs.map(li))
    + bloc("Habituel, mais pas écrit ici", "Le recruteur peut en parler en entretien. Montrez-le si c'est votre cas.", tus.map(li));
  // Résumé compté sur ce qui est affiché ; l'état ouvert ou fermé n'est jamais changé ici.
  $("r-compte").textContent = [r.ajouts.length ? `${r.ajouts.length} demande${r.ajouts.length > 1 ? "s" : ""} en plus` : "Aucune demande inhabituelle",
    communs.length && `${communs.length} attente${communs.length > 1 ? "s" : ""} habituelle${communs.length > 1 ? "s" : ""}`, tus.length && `${tus.length} non écrite${tus.length > 1 ? "s" : ""}`].filter(Boolean).join(", ");
}
// À l'impression, les repères sont toujours dépliés ; on rend ensuite l'état choisi.
let replis = [];
addEventListener("beforeprint", () => { replis = [$("p-reperes"), ...document.querySelectorAll(".partie")].filter((d) => !d.open); replis.forEach((d) => { d.open = true; }); });
addEventListener("afterprint", () => { replis.forEach((d) => { d.open = false; }); replis = []; });
// Sur un grand écran, tout est déplié. Sur un téléphone, chaque partie se résume en une ligne et s'ouvre d'un geste.
if (matchMedia("(min-width: 760px)").matches) document.querySelectorAll(".partie").forEach((d) => { d.open = true; });

/* ---------- passer à l'étape suivante sans chercher ---------- */
function versCv() {
  $("etape-cv").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" });
  $("cv").focus({ preventScroll: true });
}
$("vers-cv").addEventListener("click", versCv);

/* ---------- fil d'étapes ---------- */
const boutons = [...document.querySelectorAll("#fil button")];
function majFil() {
  const ouvert = { "etape-offre": true, profil: !!profil, "etape-cv": !!profil, ecart: !!dernier };
  const fait = { "etape-offre": !!profil, profil: !!profil, "etape-cv": !!dernier, ecart: false };
  boutons.forEach((b) => { b.disabled = !ouvert[b.dataset.cible]; b.parentElement.classList.toggle("fait", fait[b.dataset.cible]); });
  if (boutons.some((b) => b.disabled && b.hasAttribute("aria-current"))) boutons.forEach((b, i) => i ? b.removeAttribute("aria-current") : b.setAttribute("aria-current", "step"));
}
boutons.forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.cible).scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" })));
const vues = new Map();
const guet = new IntersectionObserver((es) => {
  es.forEach((e) => vues.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
  const actif = [...vues.entries()].filter(([id]) => !document.getElementById(id).hidden).sort((a, b) => b[1] - a[1])[0];
  if (actif && actif[1] > 0) boutons.forEach((b) => b.dataset.cible === actif[0] ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
}, { rootMargin: "-25% 0px -45% 0px", threshold: [0, .1, .3, .6] });
["etape-offre", "profil", "etape-cv", "ecart"].forEach((id) => guet.observe(document.getElementById(id)));

/* ---------- brouillon gardé le temps de l'onglet (sur l'appareil seulement) ---------- */
let minuteur, aGarder = false, refus = null;
function enregistrer() {
  clearTimeout(minuteur); aGarder = false;
  const offre = $("offre").value, cv = $("cv").value;
  const fait = ecrire(BROUILLON, { offre: couper(offre), cv: couper(cv), annonce: annonceOuverte() || undefined, coupe: offre.length > MAX || cv.length > MAX || undefined });
  // Dit une fois, sous le champ où la personne écrit ; effacé dès que l'enregistrement remarche.
  if (fait) { if (refus?.textContent.startsWith(REFUS)) refus.textContent = "Votre texte est de nouveau gardé."; refus = null; }
  else if (!refus) { refus = $(document.activeElement === $("cv") ? "aide-cv" : "aide-offre"); proposer(refus, REFUS, [["Réessayer", enregistrer]]); }
  return fait;
}
const REFUS = "Ce navigateur refuse de garder votre brouillon : copiez votre texte avant de recharger ou de quitter la page.";
function garder() { verifierLecture(); aGarder = true; clearTimeout(minuteur); minuteur = setTimeout(enregistrer, 300); }
["offre", "cv"].forEach((id) => $(id).addEventListener("input", garder));
// Page rechargée, quittée ou mise de côté avant la fin des 300 ms : on enregistre tout de suite.
const vider = () => { if (aGarder) enregistrer(); };
addEventListener("pagehide", vider); document.addEventListener("visibilitychange", () => { if (document.hidden) vider(); });
// Ces pages reprennent le brouillon : sans enregistrement confirmé, elles ouvriraient une version plus ancienne.
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="modeles.html?doc"], #vers-entretien'); if (!a || enregistrer()) return;
  e.preventDefault();
  proposer($("aide-actions"), "Ce navigateur a refusé d'enregistrer votre dernier texte : la page suivante ouvrirait une version plus ancienne.", [["Réessayer", () => a.click()]], true);
  $("aide-actions").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "nearest" });
});
/** Remet un texte gardé, sauf si le champ en contient déjà un autre : saisi avant la fin du chargement, ou rendu par le navigateur au rechargement. */
function remettre(id, texte) {
  const champ = $(id), la = champ.value, retour = performance.getEntriesByType?.("navigation")[0]?.type === "back_forward";
  if (!la.trim() || retour || la === texte) { champ.value = texte; return true; }
  champs[id].frappe++; garder();
  if (!la.startsWith(texte)) proposer($(`aide-${id}`), "Le texte déjà présent dans le champ est resté en place.", [["Reprendre le brouillon précédent", () => {
    champ.value = texte; $(`aide-${id}`).textContent = "Votre brouillon a été repris."; if (id === "cv") cvFictif = resteExemple(texte); garder(); majPerime(); champ.focus({ preventScroll: true }); }]]);
  return false;
}
try {
  const b = JSON.parse(garde(BROUILLON) || "null");
  if (b) {
    if (b.annonce && typeof b.annonce === "object") { annonce = b.annonce; if (typeof annonce.lien === "string") poserLien(annonce.lien); }
    if (b.offre && remettre("offre", b.offre)) $("aide-offre").textContent = `Votre brouillon a été retrouvé.${b.coupe ? " Il dépassait 30 000 caractères : vérifiez la fin du texte." : ""}`;
    if (b.cv) { remettre("cv", b.cv); cvFictif = resteExemple($("cv").value); if (b.coupe && !b.offre) $("aide-cv").textContent = "Votre brouillon dépassait 30 000 caractères : vérifiez la fin du texte."; }
  }
  // Un CV est déjà là (retour d'une autre page, rechargement) : on le dit dès l'arrivée, avec de quoi le retirer.
  if (b?.cv?.trim() && !cvFictif) {
    $("note-accueil-texte").textContent = "Votre CV est déjà en place à l'étape 3, gardé dans cet onglet." + (b.offre ? "" : " Il ne manque que l'offre.");
    $("note-accueil").hidden = false;
  }
} catch {}
$("retirer-cv").addEventListener("click", () => {
  // Seul le CV part : l'offre gardée reste dans le brouillon. Si l'écriture est refusée, le brouillon entier est effacé ; la copie
  // faite pour l'analyse complète part aussi. « CV retiré » n'est dit qu'une fois relu qu'il ne reviendra pas.
  clearTimeout(minuteur); aGarder = false;
  const offreGardee = ecrire(BROUILLON, { offre: couper($("offre").value), cv: "", annonce: annonceOuverte() || undefined });
  if (!(offreGardee || effacer(BROUILLON)) || !effacer(VERS_ANALYSE)) {
    $("note-accueil-texte").textContent = `${$("retirer-cv").dataset.essai ? "Nouvel essai refusé. " : ""}Votre CV n'est pas retiré : ce navigateur refuse la modification, et il reviendrait au rechargement. Réessayez, ou fermez cet onglet : le brouillon disparaît avec lui.`;
    $("retirer-cv").textContent = "Réessayer de retirer ce CV"; $("retirer-cv").dataset.essai = "1"; $("note-cadre").className = "bandeau-perime"; return;
  }
  champs.cv.choix++; $("cv").value = ""; cvFictif = false; direFichier(AIDE_FICHIER); verifierLecture();
  // Le bouton disparaît : le curseur va à l'offre, ce qui manque encore ; la note (role=status) annonce le retrait.
  $("note-accueil-texte").textContent = offreGardee || !$("offre").value.trim() ? "CV retiré." : "CV retiré. Ce navigateur n'a pas pu garder votre offre : copiez-la avant de recharger la page.";
  $("retirer-cv").hidden = true; $("note-cadre").className = "";
  majPerime(); majExemple(); $("offre").focus();
});

/* ---------- CV d'exemple : seulement avec une offre d'exemple non modifiée, toujours dit fictif ---------- */
const offreExemple = () => EXEMPLES.find((d) => d.offre === $("offre").value);
function majExemple() {
  const d = offreExemple(), cv = $("cv").value.trim();
  // Le CV reste fictif tant qu'on y retrouve l'essentiel du CV d'exemple ; vidé ou remplacé, il ne l'est plus.
  if (cvFictif && !resteExemple(cv)) cvFictif = false;
  else if (!cvFictif && EXEMPLES.some((x) => x.cv === cv)) cvFictif = true;
  // Jamais par-dessus un CV personnel : le bouton ne s'offre que sur un champ vide ou un autre CV d'exemple.
  $("cv-exemple").hidden = !d || (cv !== "" && !cvFictif) || cv === d.cv;
  $("cv-fictif").hidden = !cvFictif;
  // Le quota de l'analyse complète ne se dépense pas sur une personne fictive.
  $("complet").disabled = cvFictif; $("complet-exemple").hidden = !cvFictif;
  $("e-fictif").hidden = !(dernier && fictifMesure);
  // « Votre CV est en place » ne reste pas affiché sur un champ vidé ou un CV d'exemple.
  if ((!cv || cvFictif) && !$("retirer-cv").hidden && !$("retirer-cv").dataset.essai) $("note-accueil").hidden = true;
}
["offre", "cv"].forEach((id) => $(id).addEventListener("input", majExemple));
$("cv-exemple").addEventListener("click", () => {
  const d = offreExemple(); if (!d) return;
  champs.cv.choix++; $("cv").value = d.cv; cvFictif = true; effacerErreur($("cv")); garder();
  direFichier("CV d'exemple chargé.");
  majPerime(); majExemple();
  // Le bouton vient de disparaître : le curseur va à l'étape suivante plutôt que de retomber sur la page.
  // Sans défilement imposé par le focus : la note « CV d'exemple : une personne fictive » vient sous le fil, bien visible.
  // Elle entre en glissant (translateY) : on vise sa place finale, pas sa position de départ.
  $("mesurer").focus({ preventScroll: true });
  const note = $("cv-fictif"), st = getComputedStyle(note);
  const decale = st.transform && st.transform !== "none" ? new DOMMatrixReadOnly(st.transform).m42 : 0;
  scrollTo({ top: note.getBoundingClientRect().top + scrollY - decale - (parseFloat(st.scrollMarginTop) || 0), behavior: calme ? "auto" : "smooth" });
});
majExemple();

/* ---------- l'exemple terminé, en un geste : offre fictive, CV fictif, écart et plan ---------- */
const libre = () => (!$("offre").value.trim() || !!offreExemple()) && (!$("cv").value.trim() || cvFictif);
const majVoir = () => { $("voir-exemple").hidden = !libre() || (!!dernier && fictifMesure); };
async function voirExemple(id) {
  const d = exemple(id);
  // Une offre ou un CV personnel ne se remplace jamais.
  if (!libre()) { $("aide-offre").textContent = "Vous avez déjà commencé ici : l'exemple ne remplace ni votre offre, ni votre CV."; return; }
  champs.offre.choix++; $("exemple").value = d.id; $("offre").value = d.offre; poserLien(""); effacerErreur($("offre"));
  assembler($("assembler"), true);
  // Les repères du métier arrivent un instant plus tard et poussent la page : on les attend, pour arriver pile sur l'écart.
  await (metier && chargerBase(metier));
  if ($("offre").value !== d.offre || !libre()) return;
  champs.cv.choix++; direFichier(AIDE_FICHIER); $("cv").value = d.cv; cvFictif = true; effacerErreur($("cv")); garder(); majExemple();
  mesurer($("mesurer"), true); majVoir();
}
$("voir-exemple").addEventListener("click", () => voirExemple($("exemple").value || "soin"));
["offre", "cv", "exemple"].forEach((id) => ["input", "change"].forEach((t) => $(id).addEventListener(t, majVoir)));
{ const p = new URLSearchParams(location.search).get("exemple"); if (p) { history.replaceState(null, "", location.pathname + location.hash); voirExemple(p); } }
majVoir();
// Arrivée depuis le comparateur : l'offre et le CV sont déjà dans le brouillon, on va droit à l'écart.
if (new URLSearchParams(location.search).has("suite")) (async () => {
  history.replaceState(null, "", location.pathname + location.hash);
  const o = $("offre").value, cv = $("cv").value; if (!o.trim() || !cv.trim()) return;
  assembler($("assembler"), true); await (metier && chargerBase(metier));
  if ($("offre").value === o && $("cv").value === cv) mesurer($("mesurer"), true);
})();

/* ---------- garder le résultat ---------- */
$("au-suivi").addEventListener("click", () => {
  if (!dernier) return;
  if (fictifMesure || offreExemple()) { $("aide-actions").textContent = "C'est un exemple : seules vos vraies offres vont dans le suivi."; return; }
  if (estBase($("offre").value)) { $("aide-actions").textContent = "C'est une base métier, pas une annonce : collez une vraie offre pour la suivre."; return; }
  if (offreChangee()) { proposer($("aide-actions"), "L'offre a changé depuis cette mesure : mesurez à nouveau avant de l'ajouter.", [["Mesurer à nouveau", () => mesurer($("mesurer"), true)]]); return; }
  const muets = new Set(dernier.correspondances.filter((c) => c.absence === "muet").map((c) => c.id)), liste = (l) => l.map((p) => p.texte.replace(/[\s.;]+$/, "")).join(" ; ");
  const aConfirmer = liste(dernier.plan.filter((p) => muets.has(p.id))), aFaire = liste(dernier.plan.filter((p) => !p.horsScore && !muets.has(p.id)).slice(0, 3));
  const notes = [dernier.score && `Profil couvert à ${dernier.score.score} %.`, aConfirmer && `À confirmer : ${aConfirmer}.`, aFaire && `À travailler : ${aFaire}.`].filter(Boolean).join(" ");
  let onglet = null; try { onglet = sessionStorage; } catch {}
  const { ref, lien, entreprise, lieu } = annonceOuverte() || {};
  let r = null; try { r = ajouterOffre(localStorage, onglet, $("offre").value, { poste: profil.intitule, entreprise, lieu, lien, ref, notes }); } catch {}
  $("aide-actions").innerHTML = r ? `${r.deja ? "Déjà dans votre suivi." : `Ajoutée au suivi, à envoyer.${entreprise ? "" : " Il reste à écrire le nom de l'entreprise."}`} <a class="lien" href="suivi.html#c-${esc(r.id)}">Voir la ligne</a>` : "Impossible d'enregistrer : le stockage du navigateur est bloqué ou plein.";
});
function texteDuPlan() {
  if (!dernier) return "";
  const s = dernier.score, l = [...(fictifMesure ? ["CV d'exemple : une personne fictive, pour voir le résultat."] : []),
    `JusteCV : ${profil.intitule}`, ...(!fictifMesure && annonceOuverte()?.lien ? [`Offre : ${annonceOuverte().lien}`] : []), s ? `Profil cible couvert à ${s.score} %` : "Détail par exigence", ""];
  dernier.correspondances.forEach((c) => l.push(`[${nomStatut(c)}${c.dit ? ", compté par vous" : ""}] ${c.texte}`));
  if (dernier.plan.length) {
    const commune = phraseCommune(dernier.plan);
    l.push("", "Le plan", `Déjà fait ? ${commune}`);
    dernier.plan.forEach((p, i) => l.push(`${i + 1}. ${p.texte} (${NIVEAU[p.niveau]}${p.eliminatoire ? ", éliminatoire" : ""}${dernier.gains?.get(p.id)?.gain > 0 ? `, +${dernier.gains.get(p.id).gain} points si c'est vrai et écrit` : ""})`, ...(p.siDejaFait !== commune ? [`   Déjà fait ? ${p.siDejaFait}`] : []), ...(p.sinon ? [`   Sinon : ${p.sinon}`] : [])));
  }
  if (dernier.missions?.length > 1) l.push("", "Le travail décrit par l'offre (hors score)", ...dernier.missions.map((m) => `[${MISSION[m.statut]}] ${m.texte}`));
  if (dernier.lisibilite) l.push("", "Ce qu'un recruteur voit d'abord", ...dernier.lisibilite.map((x) => `[${x.ok ? "OK" : "À revoir"}] ${x.titre} : ${x.detail}`));
  if (dernier.questions) l.push("", "Questions probables en entretien", ...dernier.questions.map((x, i) => `${i + 1}. ${x.q}`));
  return l.join("\n");
}
$("copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(texteDuPlan()); $("aide-actions").textContent = "Plan copié. Collez-le dans vos notes ou dans un message."; }
  catch { $("aide-actions").textContent = "La copie n'a pas marché. Utilisez « Imprimer ou enregistrer en PDF »."; }
});
/* ---------- atelier collectif : l'offre arrive dans l'adresse (#seance=…), le bilan repart dans un lien ---------- */
// Rien n'est envoyé : ce qui suit le « # » reste dans le navigateur, et c'est la personne qui transmet son bilan, si elle le veut.
let laSeance = null, lienBilan = "";
const estSeance = (texte) => !!laSeance && String(texte || "").trim() === laSeance.offre.trim();
function direSeance() {
  const n = $("note-seance"), on = estSeance($("offre").value); n.hidden = !on;
  n.textContent = on ? `Séance${laSeance.nom ? ` « ${laSeance.nom} »` : ""} : voici ce que demande l'offre choisie pour le groupe. Il ne manque que votre CV, et il ne quittera pas cet appareil.` : "";
}
$("offre").addEventListener("input", direSeance);
async function majBilan() {
  const on = !!dernier && estSeance(offreAssemblee); $("e-bilan").hidden = !on; if (!on) return;
  const r = dernier, prenom = $("b-prenom").value, apercu = [`Prénom : ${prenom.trim() || "(anonyme)"}`, `Poste : ${profil.intitule}`, ...(r.score ? [`Profil cible couvert à ${r.score.score} %`] : []), "", ...r.correspondances.map((c) => `${nomStatut(c)} : ${c.texte}`)];
  $("b-apercu").textContent = apercu.join("\n");
  // Le lien est prêt avant le clic : Safari refuse une copie qui attend un calcul.
  const code = await bilan(prenom, profil.intitule, r);
  if (dernier === r && $("b-prenom").value === prenom) lienBilan = adresseATransmettre(`groupes.html#bilan=${code}`);
}
$("b-prenom").addEventListener("input", majBilan);
$("b-partager").hidden = !navigator.share;
$("b-copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(lienBilan); $("b-aide").textContent = "Bilan copié. Collez-le dans la messagerie du groupe pour le rendre."; }
  catch { $("b-aide").innerHTML = `La copie n'a pas marché. Copiez ce lien : <input class="lien-brut" readonly aria-label="Lien du bilan" value="${esc(lienBilan)}">`; $("b-aide").querySelector("input").select(); }
});
$("b-partager").addEventListener("click", () => { navigator.share({ title: "Mon bilan d'atelier CV", url: lienBilan }).catch(() => {}); });
(async () => {
  const code = location.hash.match(/^#seance=(.+)$/)?.[1];
  if (!code) { try { laSeance = JSON.parse(sessionStorage.getItem("juste.seance") || "null"); } catch {} direSeance(); return; }
  history.replaceState(null, "", location.pathname + location.search);
  const etat = commencer("offre");
  try { laSeance = await lireSeance(code); }
  catch (e) {
    $("aide-offre").textContent = e.message === "navigateur" ? "Ce navigateur est trop ancien pour ouvrir ce lien. Mettez-le à jour, ou demandez le texte de l'offre et collez-le ici."
      : "Ce lien de séance est incomplet. Demandez à le recevoir à nouveau, ou collez le texte de l'offre ici."; return;
  }
  try { sessionStorage.setItem("juste.seance", JSON.stringify(laSeance)); } catch {}
  poserOffre(etat(), "Prendre l'offre de la séance", () => {
    $("offre").value = laSeance.offre; $("exemple").value = ""; poserLien(""); effacerErreur($("offre")); garder(); majPerime(); majExemple(); majVoir(); direSeance();
    assembler($("assembler"), true);
  });
})();
/* ---------- une offre reçue : par un lien partagé (#annonce=), par le favori, ou par « Partager » sur un téléphone (#lien=) ---------- */
async function recevoirAnnonce() {
  const code = location.hash.match(/^#annonce=(.+)$/)?.[1], q = new URLSearchParams(location.search);
  let brut = location.hash.match(/^#lien=(.+)$/)?.[1]; if (brut) try { brut = decodeURIComponent(brut); } catch { brut = ""; }
  // Sans le service de l'application (première ouverture), le téléphone passe par l'adresse ordinaire.
  if (!brut) brut = ["titre", "texte", "lien"].map((k) => q.get(k)).filter(Boolean).join("\n");
  if (!code && !brut) return;
  history.replaceState(null, "", location.pathname);
  const etat = commencer("offre");
  if (!code) {
    const l = lireLien(brut), texte = brut.trim().slice(0, 12000);
    if (l?.seul) lienSeul(l);
    else if (texte.length > 200) poserOffre(etat(), "Prendre l'offre reçue", () => { $("offre").value = texte; $("exemple").value = ""; poserLien(l?.url); effacerErreur($("offre")); garder(); majPerime(); majExemple(); majVoir(); $("aide-offre").textContent = "Offre reçue. Vérifiez qu'elle est entière."; });
    else $("aide-offre").textContent = "Aucun lien d'offre n'a été reçu. Copiez le texte de l'annonce et collez-le ici.";
    allerColler(); return;
  }
  let a; try { a = await lireAnnonce(code); }
  catch (e) { $("aide-offre").textContent = e.message === "navigateur" ? "Ce navigateur est trop ancien pour ouvrir ce lien. Collez le texte de l'offre ici." : "Ce lien d'offre est incomplet. Demandez à le recevoir à nouveau, ou collez le texte de l'offre ici."; return; }
  poserOffre(etat(), "Prendre l'offre reçue", () => {
    annonce = { cle: empreinte(a.texte), entreprise: a.entreprise, lieu: a.lieu };
    // Le titre et l'employeur ouvrent le texte quand la page d'origine les affichait à part : l'atelier lit le métier en première ligne.
    const tete = [a.poste, [a.entreprise, a.lieu].filter(Boolean).join(", ")].filter((x) => x && !fold(a.texte.slice(0, 400)).includes(fold(x)));
    const texte = tete.length ? `${tete.join("\n")}\n\n${a.texte}` : a.texte; annonce.cle = empreinte(texte);
    $("offre").value = texte; $("exemple").value = ""; poserLien(a.lien, a.lien ? "Lien reçu avec l'offre. Vérifiez l'annonce sur le site avant de répondre." : ""); effacerErreur($("offre")); garder(); majPerime(); majExemple(); majVoir();
    assembler($("assembler"), true);
  });
}
recevoirAnnonce(); addEventListener("hashchange", recevoirAnnonce);
$("imprimer").addEventListener("click", () => window.print());
$("recommencer").addEventListener("click", () => {
  arreterLecture(); champs.offre.choix++; $("e-plan").innerHTML = "";
  profil = null; dernier = null; metier = null; base = null; offreAssemblee = null; cvMesure = null;
  $("offre").value = ""; $("exemple").value = ""; poserLien(""); $("aide-partage").textContent = ""; effacerErreur($("offre")); effacerErreur($("cv")); garder(); majPerime();
  ["profil", "etape-cv", "ecart"].forEach((id) => { $(id).hidden = true; });
  $("aide-offre").textContent = "Collez une nouvelle offre. Votre CV est gardé."; $("aide-actions").textContent = ""; majVoir();
  majFil(); $("etape-offre").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); $("offre").focus({ preventScroll: true });
});
majFil();
