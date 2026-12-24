// Bases métiers : les attentes habituelles d'un métier et, pour chacune, une ligne de CV prête à compléter.
// Sources dans donnees/bases/, compilées dans moteur/bases/<famille>.json. Aucun appel à l'IA ici, aucune donnée de candidat.
// Une base n'est jamais une annonce : quand il y a une offre, c'est l'offre qui fixe les exigences.
import { ecart } from "./profil-cible.mjs";

export const NIVEAUX = { 1: "obligatoire", 2: "souhaitee", 3: "atout" };
const RANGS = [[1, "Indispensable"], [2, "Souhaité"], [3, "Un plus"]];
export const CATEGORIES = { D: "diplome", H: "habilitation", P: "permis", E: "experience", O: "outil", Q: "savoir-etre", L: "langue", "": "competence" };
const LETTRES = Object.fromEntries(Object.entries(CATEGORIES).map(([l, c]) => [c, l]));
const MARQUE = "Base métier JusteCV : les attentes habituelles, pas une annonce.";

const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const nomMetier = (m) => majuscule(m.nom);

const familles = new Map();
/** Lignes de la base d'un métier ({niveau, lettre, texte, ligne}), ou null si elle ne se charge pas. */
export async function chargerBase(metier) {
  if (!metier) return null;
  if (!familles.has(metier.famille)) {
    familles.set(metier.famille, fetch(new URL(`./bases/${metier.famille}.json?v=1`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(() => { familles.delete(metier.famille); return null; }));
  }
  const lignes = (await familles.get(metier.famille))?.[metier.rome];
  return lignes ? deplier(lignes) : null;
}
export const deplier = (lignes) => lignes.map(([niveau, lettre, texte, ligne]) => ({ niveau, lettre, texte, ligne }));

/* ---------- la base comme point de départ ---------- */

/** Texte d'une « offre type » que l'atelier lit comme une offre : intitulé, puis les attentes rangées par importance. */
export function texteBase(metier, base) {
  const blocs = RANGS.map(([n, titre]) => [titre, base.filter((x) => x.niveau === n)]).filter(([, ls]) => ls.length);
  return `${nomMetier(metier)}\n${MARQUE}\n\nProfil recherché\n` + blocs.map(([titre, ls]) => `\n${titre}\n${ls.map((x) => `- ${x.texte}`).join("\n")}`).join("\n") + "\n";
}
export const estBase = (texte) => String(texte || "").includes(MARQUE);

/** La base lue comme un profil cible, pour la comparer à un texte avec les règles du moteur. */
const profilDe = (lignes) => ({ exigences: lignes.map((x, i) => {
  const niveau = NIVEAUX[x.niveau] || x.niveau, categorie = CATEGORIES[x.lettre] || x.categorie || "competence";
  return { id: `b${i}`, texte: x.texte, niveau, categorie, eliminatoire: false };
}) });
const statuts = (exigences, texte) => ecart({ exigences }, texte).correspondances.map((c) => c.statut);

/**
 * L'offre face à la base du métier.
 * @returns {{lignes: {…base, dansOffre: boolean, dansCv: boolean}[], ajouts: object[]}} ajouts : ce que l'offre demande en plus.
 */
export function comparer(base, profil, texteOffre, cv = "") {
  const p = profilDe(base).exigences, offre = statuts(p, texteOffre), dansCv = cv.trim() ? statuts(p, cv) : [];
  const lignes = base.map((x, i) => ({ ...x, dansOffre: offre[i] === "presente", dansCv: dansCv[i] === "presente" }));
  const usuel = base.map((x) => `${x.texte}\n${sansBlancs(x.ligne)}`).join("\n");
  const vus = statuts(profil.exigences.map((e) => ({ ...e, eliminatoire: false })), usuel);
  const ajouts = profil.exigences.filter((e, i) => vus[i] === "absente" && e.categorie !== "experience" && e.categorie !== "savoir-etre");
  return { lignes, ajouts };
}

/* ---------- lignes prêtes ---------- */

const RANG_STATUT = { presente: 2, partielle: 1, absente: 0 };
const racines = (s) => new Set(String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 6)));

const sansBlancs = (l) => l.replace(/\[[^\]]*\]/g, " ");
const suite = (l) => (/^([A-ZÀ-Ü][a-zà-ü]|[ÀÉ] )/.test(l) ? l.charAt(0).toLowerCase() + l.slice(1) : l);
/** La ligne, précédée de l'attente si elle n'en reprend pas assez les mots pour être reconnue (« Mise en stock : rangement en rack… »). */
export function avecSesMots(exigence, ligne) {
  const e = { ...exigence, eliminatoire: false };
  if (ecart({ exigences: [e] }, sansBlancs(ligne)).correspondances[0].statut === "presente") return ligne;
  return `${sansFormule(e.texte)} : ${suite(ligne)}`;
}

/** Ligne de la base qui répond le mieux à une exigence de l'offre, ou une ligne neutre à compléter. */
export function lignePour(exigence, base) {
  const e = { ...exigence, eliminatoire: false }, re = racines(e.texte), lettre = LETTRES[e.categorie] ?? "";
  let mieux = null, note = 0;
  for (const x of base || []) {
    const memeType = x.lettre === lettre;
    if ("DHPLEQ".includes(lettre || "-") !== "DHPLEQ".includes(x.lettre || "-")) continue;   // un diplôme ne répond pas à une mission
    if (lettre && "DHPLEQ".includes(lettre) && !memeType) continue;
    const st = RANG_STATUT[ecart({ exigences: [e] }, `${x.texte}\n${sansBlancs(x.ligne)}`).correspondances[0].statut];
    if (!st) continue;
    const rx = racines(x.texte + " " + sansBlancs(x.ligne)), communs = [...re].filter((w) => rx.has(w)).length;
    const n = st * 10 + communs + (memeType ? 1 : 0);
    if (n > note) { note = n; mieux = x; }
  }
  // Une correspondance partielle sur un seul mot commun ne suffit pas : mieux vaut une ligne neutre qu'une ligne à côté.
  // Les mots de l'offre passent devant quand la ligne de la base dit la même chose autrement : c'est l'ajustement, sans IA.
  if (mieux && note >= 12) return { ligne: "DHPE".includes(lettre || "-") || mieux.lettre === "Q" ? mieux.ligne : avecSesMots(e, mieux.ligne), lettre: mieux.lettre, deLaBase: true };
  return { ligne: ligneNeutre(e.texte, lettre), lettre, deLaBase: false };
}
const FORMULE = /\s*[,(]?\s*(?:\b(?:est|sont|serait|sera|seraient) )?\b(obligatoires?|exigée?s?|requise?s?|indispensables?|souhaitée?s?|appréciée?s?|impérati(f|ve)s?|un (?:vrai |gros )?(plus|atout)|si possible|de préférence)(?![\wà-ÿ])\s*\)?\.?\s*$/i;
export const sansFormule = (texte) => majuscule(String(texte).replace(FORMULE, "").trim()) || String(texte);
function ligneNeutre(texte, lettre) {
  const t = sansFormule(texte), ouvert = /\bou\b/.test(t.replace(/\([^)]*\)/g, "")) ? `[${t} : écrivez le vôtre]` : t;
  switch (lettre) {
    case "D": return `${ouvert}, [établissement], [année]`;
    case "H": return `${ouvert}, [année]`;
    case "P": return ouvert;
    case "L": return `${(t.match(/anglais|espagnol|allemand|italien|portugais|arabe|chinois|néerlandais|russe|langue des signes/i) || ["[Langue]"]).map(majuscule)[0]}, niveau [A2, B1, B2, C1]`;
    case "E": return "[année] – [année] : [poste], [employeur], [ville]";
    case "O": return `${t} : [ce que vous en faites]`;
    case "Q": return t;
    default: return `${t} : [exemple, nombre ou fréquence]`;
  }
}

/** Blancs restant à remplir dans un texte (« [nombre] »). */
export const blancs = (texte) => String(texte || "").match(/\[[^\]\n]*\]/g) || [];

/* ---------- ajout d'une ligne confirmée dans le texte du CV ---------- */

const PERIODE = /^[\s•·*\-–]*(?:de |depuis )?(?:\d{1,2}\/)?(?:19|20)\d{2}\s*(?:[-–—:,]|à|\baujourd)/i;
const TITRES = {
  experiences: [/^(exp[ée]riences?( professionnelles?)?|parcours( professionnel)?)$/i, "Expériences"],
  formation: [/^(formations?( et dipl[ôo]mes)?|dipl[ôo]mes?|certifications?|habilitations?)$/i, "Formation"],
  competences: [/^(comp[ée]tences?( techniques)?|savoir-faire)$/i, "Compétences"],
  qualites: [/^(qualit[ée]s|savoir-[êe]tre|atouts)$/i, "Qualités"],
  langues: [/^langues?$/i, "Langues"],
  divers: [/^(divers|informations?( compl[ée]mentaires| utiles)?|permis)$/i, "Informations utiles"],
};
const AUTRES_TITRES = /^(profil|[àa] propos|r[ée]sum[ée]|contact|centres? d'int[ée]r[êe]ts?|loisirs)$/i;
const titreDe = (l) => { const t = l.trim().replace(/\s*:$/, ""); return Object.keys(TITRES).find((k) => TITRES[k][0].test(t)) || (AUTRES_TITRES.test(t) ? "autre" : null); };
export const RUBRIQUE = { D: "formation", H: "formation", P: "divers", L: "langues", Q: "qualites", O: "competences", E: "experiences", "": "competences" };

/** Expériences datées du CV, pour demander où placer une mission. */
export function experiencesDuCv(cv) {
  let rub = null;
  return String(cv || "").split("\n").map((texte, ligne) => ({ texte: texte.trim(), ligne })).filter(({ texte }) => {
    const t = titreDe(texte); if (t) { rub = t; return false; }
    return rub !== "formation" && PERIODE.test(texte);
  });
}

/**
 * Place une ligne confirmée au bon endroit du texte. Le reste du CV n'est pas touché.
 * @param {number|null} experience numéro de ligne d'une expérience (experiencesDuCv), pour une mission
 */
export function insererDansCv(cv, ligne, lettre, experience = null) {
  const ls = String(cv || "").replace(/\s+$/, "").split("\n"), l = ligne.trim();
  const finDeBloc = (i, estFin) => { let j = i + 1; while (j < ls.length && !estFin(ls[j])) j++; while (j > i + 1 && !ls[j - 1].trim()) j--; return j; };
  if (lettre === "" && experience !== null && ls[experience] !== undefined) {
    ls.splice(finDeBloc(experience, (x) => !!titreDe(x) || PERIODE.test(x)), 0, `- ${l}`);
    return ls.join("\n");
  }
  const rub = RUBRIQUE[lettre] ?? "competences", i = ls.findIndex((x) => titreDe(x) === rub);
  if (i < 0) return [...ls, "", TITRES[rub][1], l].join("\n").replace(/^\n+/, "");
  ls.splice(lettre === "E" ? i + 1 : finDeBloc(i, (x) => !!titreDe(x)), 0, l);
  return ls.join("\n");
}
