// La lettre de motivation assortie au CV. Aucun appel à l'IA : elle reprend ce qui est écrit dans le CV, et rien d'autre.
// Avec une annonce, elle répond aux exigences que le CV prouve ; les autres sont rendues à part, pour être montrées à la personne sans être écrites.
// Ce que le CV ne peut pas savoir (l'entreprise, la raison de postuler là) reste un [blanc] à remplir.
import { profilCible, ecart } from "./profil-cible.mjs";
import { sansFormule } from "./bases.mjs";
import { SECTIONS, BLANC } from "./modeles-cv.mjs";

const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Minuscule au premier mot, sauf un sigle ou un nom propre d'une seule lettre (« SAP », « CAP »). */
const min = (s) => (/^([A-ZÀ-Ü][a-zà-ü'’-]|[ÀÉ] )/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const pli = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const net = (s) => String(s || "").replace(/\s+/g, " ").trim().replace(/\s*[.;,:]+$/, "");
const bon = (s) => !!s && !!String(s).trim() && !BLANC.test(s);
/** « de » ou « d' » devant un métier : poste d'aide-soignant, poste d'hôtesse, poste de barman. */
export const de = (nom) => (/^([aeiouy]|h(?!arp|and|ock|aut|uit))/.test(pli(nom)) ? "d'" : "de ") + nom;
/** « a, b et c », ou « a ; b ; c » quand un élément contient déjà une virgule ou un « et ». */
const enumerer = (l) => (l.length < 2 ? l.join("") : l.some((x) => x.includes(",")) ? l.join(" ; ") : l.slice(0, -1).some((x) => / et /.test(x)) || / et /.test(l[l.length - 1]) ? l.join(", ") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`);

/* ---------- le CV en texte simple : pour l'atelier, et pour chercher les preuves ---------- */
export function texteDuCv(cv, caches = []) {
  const l = [cv.nom, cv.titre, cv.contact, cv.profil].filter(bon);
  const rub = (id, lignes) => { if (lignes.length && !caches.includes(id)) l.push("", { experiences: "Expériences", divers: "Informations utiles" }[id] || SECTIONS[id], ...lignes); };
  rub("experiences", cv.experiences.filter((x) => x.poste || x.details.some(bon)).flatMap((x) => [`${x.dates ? x.dates.replace(/Aujourd/, "aujourd") + " : " : ""}${[x.poste, x.lieu].filter(bon).join(", ")}`, ...x.details.filter(bon).map((d) => `- ${d}`)]));
  for (const id of ["formation", "competences", "qualites", "langues", "divers"]) rub(id, cv[id].filter(bon));
  return l.join("\n").trim();
}

/* ---------- dates ---------- */
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const quand = (d) => { const m = /^(\d{1,2})\/(\d{4})$/.exec(d); return m && MOIS[m[1] - 1] ? `${MOIS[m[1] - 1]} ${m[2]}` : d; };
/** « 2022 – Aujourd'hui » : { debut, fin, encours }. Rien si les dates ne se lisent pas. */
export function periode(dates) {
  const m = /((?:\d{1,2}\/)?(?:19|20)\d{2})\s*(?:[-–—]|à|:)\s*((?:\d{1,2}\/)?(?:19|20)\d{2}|aujourd|auj|pr[ée]sent|en cours|maintenant)?/i.exec(dates || "");
  const seul = !m && /((?:\d{1,2}\/)?(?:19|20)\d{2})/.exec(dates || "");
  if (seul) return { debut: quand(seul[1]), fin: /depuis/i.test(dates) ? "" : quand(seul[1]), encours: /depuis/i.test(dates) };
  if (!m) return null;
  const encours = !!m[2] && !/\d/.test(m[2]);
  return { debut: quand(m[1]), fin: encours || !m[2] ? "" : quand(m[2]), encours };
}
const duree = (p) => (!p ? "" : p.encours ? `depuis ${p.debut}` : !p.fin || p.fin === p.debut ? `en ${p.debut}` : `${de(p.debut)} à ${p.fin}`);

/* ---------- phrases ---------- */
// Un stage, une alternance : on les a faits. Tout autre intitulé est un métier qu'on exerce.
const FAITS = [[/^stage\b/i, "un"], [/^alternance\b/i, "une"], [/^apprentissage\b/i, "un"], [/^missions? d/i, "une"], [/^(service civique|job|contrat|bénévolat|remplacement)\b/i, "un"], [/^intérim\b/i, "de l'"]];
const role = (poste, encours) => { const p = min(net(poste)), f = FAITS.find(([re]) => re.test(p)); return f ? `${encours ? "je fais" : "j'ai fait"} ${f[1]}${f[1].endsWith("'") ? "" : " "}${p}` : encours ? `je travaille comme ${p}` : `j'étais ${p}`; };
/** Une ligne de CV dans une phrase : « Encaissement : 120 clients par jour » devient « encaissement (120 clients par jour) ». */
const dansPhrase = (d) => min(net(d).replace(/^([^:()]+)\s:\s([^()]+)$/, "$1 ($2)").split(/\s:\s/)[0]);
const choisir = (details, max = 3, place = 230) => { const l = []; let n = 0; for (const d of details.filter(bon).map(dansPhrase)) { if (l.length >= max || (l.length && n + d.length > place)) break; l.push(d); n += d.length; } return l; };
const chez = (e) => (!bon(e.lieu) ? "" : /\)$/.test(net(e.poste)) ? `, ${net(e.lieu)}` : ` (${net(e.lieu)})`);

function parExperience(e, rang, avant) {
  const p = periode(e.dates), d = choisir(e.details, rang ? 2 : 3, rang ? 150 : 230), t = duree(p);
  if (p?.encours) return `${maj(t)}, ${role(e.poste, true)}${chez(e)}.${d.length ? ` Mon quotidien : ${enumerer(d)}.` : ""}`;
  const an = (x) => Number(/\d{4}/.exec(x?.dates)?.[0]), plusTot = rang && !(an(e) > an(avant));   // un CV n'est pas toujours rangé du plus récent au plus ancien
  const debut = plusTot && t ? `Avant cela, ${t}, ` : plusTot ? "Avant cela, " : t ? `${maj(t)}, ` : "";
  return maj(`${debut}${role(e.poste, false).replace(/^j'étais/, avant && pli(net(avant.poste)) === pli(net(e.poste)) ? "j'étais déjà" : "j'étais")}${chez(e)}${d.length ? ` : ${enumerer(d)}` : ""}.`);
}

/* ---------- les exigences de l'annonce, face au CV ---------- */
const POIDS = { obligatoire: 0, souhaitee: 1, atout: 2 };
/** Le texte d'une exigence, sans « exigé », « est souhaitée », « serait un plus ». */
export const court = (t) => maj(net(sansFormule(net(t)).replace(/^vous (?:êtes|avez|savez|maîtrisez|disposez d['’e]|justifiez d['’e]|possédez)\s*/i, "")));
const CLAIR = /^(?!vous|nous|être|avoir|idéalement|si\b|une?\b|le\b|la\b|les\b|l['’]|titulaire|de\b|d['’]|à\b)/i;   // commence comme une ligne de CV : se glisse dans une phrase

const enTexte = (y) => [[y.dates.replace(/Aujourd/, "aujourd"), [y.poste, y.lieu].filter(bon).join(", ")].filter(bon).join(" : "), ...y.details.filter(bon)].join("\n");
/** Où le CV prouve une exigence : { type, ligne, exp }, ou rien. */
function preuveDans(cv, x) {
  const e = { ...x, eliminatoire: false }, dit = (t) => !!t && ecart({ exigences: [e] }, t).correspondances[0].statut === "presente";
  const ligne = (type, rub) => { const t = cv[rub].filter(bon).find(dit); return t && { type: /^permis\b/i.test(t) ? "permis" : type, ligne: net(t) }; };
  switch (x.categorie) {
    case "diplome": case "habilitation": return ligne(x.categorie, "formation") || ligne(x.categorie, "divers") || ligne(x.categorie, "competences");
    case "permis": return ligne("permis", "divers") || ligne("permis", "formation");
    case "langue": return ligne("langue", "langues") || ligne("langue", "divers");
    case "savoir-etre": { const q = cv.qualites.filter(bon).map(net).join(", "); return dit(q) ? { type: "qualite", ligne: q } : null; }
    case "experience": { const l = cv.experiences.filter((y) => bon(y.poste)), exp = l.find((y) => dit(enTexte(y))) || l[0]; return exp ? { type: "annees", exp, ligne: "" } : null; }
  }
  // Une mission : la ligne exacte d'abord, sinon l'expérience entière, sinon une compétence.
  for (const exp of cv.experiences) { const d = exp.details.filter(bon).find(dit); if (d) return { type: "experience", exp, ligne: net(d) }; }
  const exp = cv.experiences.find((y) => dit(enTexte(y))); if (exp) return { type: "experience", exp, ligne: "" };
  const mots = new Set(pli(x.texte).split(/[^a-z0-9+#]+/)), cites = cv.competences.filter((t) => bon(t) && pli(t).split(/[^a-z0-9+#]+/).some((w) => w.length > 1 && mots.has(w))).map(net);   // « Word, Excel » ensemble, pas le premier seul
  return dit(cites.join(", ")) ? { type: "competence", ligne: cites.join(", ") } : ligne("competence", "competences") || ligne("competence", "formation");
}
/** Les exigences prouvées avec leur preuve, celles que le CV ne dit qu'à moitié, celles qu'il ne dit pas. */
export function preuves(cv, offre) {
  const profil = profilCible(offre), prouvees = [], floues = [], absentes = [];
  for (const x of ecart(profil, texteDuCv(cv)).correspondances.sort((a, b) => POIDS[a.niveau] - POIDS[b.niveau])) {
    const p = x.statut === "presente" && preuveDans(cv, x), y = { exigence: court(x.texte), niveau: x.niveau };
    if (p) prouvees.push({ ...y, ...p }); else (x.statut === "absente" ? absentes : floues).push(y);
  }
  return { intitule: profil.intitule, prouvees, floues, absentes };
}
const situer = (y, dates = true) => [y.poste, y.lieu, dates ? String(y.dates || "").replace(/Aujourd/, "aujourd") : ""].filter(bon).map(net).join(", ");
/** Ce que la ligne du CV dit de plus que l'exigence ; rien si ce sont les mêmes mots. */
const enPlus = (ligne, exigence) => { const m = (t) => pli(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5)), deja = new Set(m(exigence)); return m(ligne).some((w) => !deja.has(w)); };
/** Colonne de droite du face-à-face : ce qui, dans le CV, montre l'exigence. */
const enFace = (p, i, l) => { if (!p.exp) return p.ligne; const ou = situer(p.exp, !l.slice(0, i).some((q) => q.exp === p.exp)); return p.ligne && enPlus(p.ligne, p.exigence) ? `${p.ligne} (${ou})` : ou; };   // les dates d'un poste, une seule fois

/** Les phrases qui répondent à l'annonce, groupées par expérience, puis les titres demandés. */
function repondre(prouvees) {
  const phrases = [], titres = [], groupes = new Map();
  for (const p of prouvees) if (p.type === "experience" && CLAIR.test(p.exigence)) groupes.set(p.exp, [...(groupes.get(p.exp) || []), min(p.exigence)]);
  for (const [exp, l] of [...groupes].slice(0, 2)) {
    const p = periode(exp.dates), poste = min(net(exp.poste)), fait = FAITS.find(([re]) => re.test(poste)), t = duree(p);
    const verbe = p?.encours ? "ce que vous demandez, je le fais" : phrases.length ? "je l'ai aussi fait" : "ce que vous demandez, je l'ai déjà fait";
    phrases.push(`${maj(enumerer(l.slice(0, 3)))} : ${verbe}${t ? " " + t : ""}${!bon(poste) ? "" : fait ? `, pendant ${fait[1]}${fait[1].endsWith("'") ? "" : " "}${poste}` : ` comme ${poste}`}${chez(exp)}.`);
  }
  const un = (type) => [...new Set(prouvees.filter((x) => x.type === type).map((x) => x.ligne))], dip = un("diplome"), hab = un("habilitation").filter((t) => !dip.includes(t)), permis = un("permis"), langues = un("langue");
  if (dip.length) titres.push(`${dip.length > 1 ? "Les diplômes demandés, je les ai" : "Le diplôme demandé, je l'ai"} : ${dip.join(" ; ")}.`);
  if (hab.length) titres.push(`${hab.length > 1 ? "Les habilitations demandées aussi" : "L'habilitation demandée aussi"} : ${hab.join(" ; ")}.`.replace(/^(.*?) aussi/, dip.length ? "$1 aussi" : `$1, je ${hab.length > 1 ? "les ai" : "l'ai"}`));
  if (permis.length) titres.push(`Pour les déplacements : ${min(permis[0])}.`);
  if (langues.length) titres.push(`Pour les langues : ${langues.map(min).join(", ")}.`);
  return { phrases, titres, exps: [...groupes.keys()], formation: [...dip, ...hab] };
}

/* ---------- la lettre ---------- */
const RAISONS = { sante: "une équipe, un service, un projet qui vous parle", batiment: "ses chantiers, son savoir-faire, sa réputation", restauration: "sa carte, son équipe, son quartier", logistique: "son activité, ses horaires, son implantation", numerique: "un produit, un projet, une façon de travailler",
  administratif: "son activité, sa taille, une mission de l'annonce", banque: "sa clientèle, ses valeurs, une mission de l'annonce", commerce: "ses produits, sa clientèle, un magasin que vous connaissez", industrie: "ce qu'elle fabrique, ses machines, ses équipes", agriculture: "ses cultures, ses animaux, sa façon de travailler", services: "ses clients, ses équipes, un lieu que vous connaissez" };
const ville = (contact) => { const x = String(contact || "").split(" · ").find((t) => t && !/@|\d{2}[ .]?\d{2}|\w\.\w{2,}|linkedin|permis|\[/i.test(t.replace(/^\d{5}\s*/, ""))); return x ? net(x.replace(/\b\d{5}\b/g, "").replace(/\s*\(.*\)/, "")).split(/,\s*/).pop() : ""; };
/** Une ligne ne commence jamais par « : » ou « ; », et un nombre ne se coupe pas. */
const insecable = (x) => (typeof x === "string" ? x.replace(/ (?=[:;!?»€%])/g, "\u00a0").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/« /g, "«\u00a0") : Array.isArray(x) ? x.map(insecable) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, insecable(v)])));
const jour = (d) => `${d.getDate() === 1 ? "1er" : d.getDate()}\u00a0${MOIS[d.getMonth()]}\u00a0${d.getFullYear()}`;

/**
 * @param {object} cv       le CV rangé par rubrique (celui de la feuille)
 * @param {object} options  offre : texte de l'annonce ; famille : domaine du métier, pour l'exemple de raison ; remplie : aperçu sans blanc, pour la galerie
 * @returns {{ lettre: object, bilan: object|null }} lettre : a, date, objet, salut, debut, preuves, pairs, suite, fin
 */
export function ecrireLettre(cv, { offre = "", famille = "", remplie = false, date = new Date() } = {}) {
  const b = offre && offre.trim().split(/\s+/).length > 12 ? preuves(cv, offre) : null, exps = cv.experiences.filter((x) => bon(x.poste));
  // Le poste, écrit comme dans l'annonce ; l'accord de la personne passe devant quand c'est le même métier.
  const meme = b?.intitule && cv.titre && pli(cv.titre).split(" ")[0].slice(0, 5) === pli(b.intitule).split(" ")[0].slice(0, 5) && Math.abs(cv.titre.length - b.intitule.length) < 6;
  // « Étudiante, recherche d'alternance » dit une situation, pas un poste.
  const brut = net(meme ? cv.titre : b?.intitule || cv.titre), situation = !b?.intitule && /étudiant|recherche|alternan|reconversion/i.test(brut), poste = bon(brut) ? min(brut) : "[métier visé]", auPoste = situation ? "" : ` au poste ${bon(brut) ? de(poste) : "de " + poste}`;
  const rep = b ? repondre(b.prouvees) : { phrases: [], titres: [], exps: [], formation: [] };
  const corps = rep.phrases.length ? rep.phrases : exps.slice(0, 2).map((x, i, l) => parExperience(x, i, l[i - 1]));
  const avant = rep.exps.length === 1 && exps.find((x) => x !== rep.exps[0]); if (avant && exps.indexOf(avant) > exps.indexOf(rep.exps[0])) corps.push(parExperience(avant, 1, rep.exps[0]));
  if (rep.titres.length) corps.push(rep.titres.join(" "));
  const formation = cv.formation.filter(bon).map(net).filter((x) => !rep.formation.includes(x)).slice(0, 2), qualites = cv.qualites.filter(bon).map((x) => min(net(x))).slice(0, 4), moi = [];
  if (formation.length && !rep.formation.length) moi.push(`Ma formation : ${formation.join(" ; ")}.`);
  if (qualites.length) moi.push(`Côté caractère : ${enumerer(qualites)}.`);
  const v = ville(cv.contact), prenons = b ? `Je réponds à votre annonce${auPoste.replace(" au ", " pour le ")}.` : `Je vous propose ma candidature${auPoste}.`;
  return {
    lettre: insecable({
      a: remplie ? ["Entreprise Exemple", "Service recrutement", "69000 Lyon"] : ["[Nom de l'entreprise]", "[Personne ou service]", "[Adresse, ville]"],
      date: `${v ? `${v}, le` : "Le"}\u00a0${jour(date)}`,
      objet: `Candidature${auPoste}`,
      salut: "Madame, Monsieur,",
      debut: [prenons, remplie ? "J'aime la façon de travailler de votre équipe : c'est là que j'ai envie d'exercer mon métier." : `[Pourquoi cette entreprise, en une phrase : ${RAISONS[famille] || "son activité, un lieu, une mission de l'annonce"}]`],
      preuves: corps,
      pairs: (b?.prouvees || []).slice(0, 5).map((p, i, l) => [p.exigence, enFace(p, i, l)]),
      suite: [...(moi.length ? [moi.join(" ")] : []), "Je suis disponible pour un entretien, sur place ou par téléphone, et je peux revenir avec vous sur chacun de ces points."],
      fin: "Je vous prie d'agréer, Madame, Monsieur, mes salutations distinguées.",
    }),
    bilan: b,
  };
}
