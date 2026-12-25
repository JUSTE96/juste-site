// Analyse approfondie de l'atelier : tout est compté sur le texte, rien n'est deviné ni ajouté au CV.
//   gains()        ce que rapporterait chaque point du plan, s'il est vrai et écrit (même calcul que le score)
//   lisibilite()   ce qu'un logiciel de tri et un recruteur pressé voient d'abord
//   motsOffre()    les mots qui reviennent dans l'offre et ceux que le CV ne contient pas
//   questions()    les questions d'entretien que l'offre et l'écart rendent probables
//   marcheCv()     ce que demandent les offres du moment pour ce métier, et ce que le CV en montre
import { matchScore } from "./match-score.mjs";
import { rubriqueCv } from "./lire-cv.mjs";
import { STOP, REMPLISSAGE, stem, enrichir } from "./mots.mjs";

const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VIDES = new Set(("les des une pour avec dans sur par aux est sont vous nous votre vos notre nos leur leurs ses son sa "
  + "qui que quoi dont ainsi afin selon entre chez sans sous plus tres bien etre avoir faire mettre etc cette ces cet "
  + "tout tous toute toutes autre autres poste postes offre offres profil missions mission entreprise societe equipe "
  + "recherche recherchons rejoindre candidat candidature date contrat temps heures salaire avantages lieu semaine mois "
  + "ans annee annees experience souhaitee souhaite exige exigee requis requise idealement minimum maximum niveau "
  + "h/f hf debutant accepte plein partiel cdi cdd interim").split(" "));
const mots = (s) => fold(s).split(/[^a-z0-9+#]+/).filter((w) => w.length >= 4 && !VIDES.has(w) && !/^\d+$/.test(w));
const racine = (w) => { const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };

/** Pour chaque point du plan : le score si ce seul point devenait « présent ». */
export function gains(r) {
  if (!r?.score) return new Map();
  const base = r.score.score, out = new Map();
  for (const c of r.correspondances) {
    if (c.statut === "presente") continue;
    const s = matchScore(r.correspondances.map((x) => (x.id === c.id ? { ...x, statut: "presente" } : x)));
    if (s) out.set(c.id, { apres: s.score, gain: s.score - base, plafond: !!s.eliminatoires });
  }
  return out;
}

// Le CV peut nommer ses rubriques autrement : « Mes jobs », « Ce que je sais faire », « Logiciels ».
const MEME = { savoir: "competences", qualites: "competences", permis: "permis" };

/** Points de lisibilité, chacun avec son constat chiffré. */
export function lisibilite(cv, profil) {
  const texte = String(cv || ""), lignes = texte.split("\n").map((l) => l.trim()).filter(Boolean);
  const nMots = texte.split(/\s+/).filter(Boolean).length;
  const points = [];
  const ok = (cle, bon, titre, detail) => points.push({ cle, ok: bon, titre, detail });

  const mail = /[\w.+-]+@[\w-]+\.[\w.]{2,}/.test(texte), tel = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/.test(texte);
  ok("contact", mail && tel, "Coordonnées", mail && tel ? "E-mail et téléphone sont lisibles." :
    `${mail ? "" : "Pas d'adresse e-mail. "}${tel ? "" : "Pas de numéro de téléphone au format français. "}Le recruteur doit pouvoir vous joindre sans chercher.`);

  const tete = fold(lignes.slice(0, 6).join(" "));
  const mt = [...new Set(mots(profil?.intitule || "").map(racine))];
  const vus = mt.filter((w) => mots(tete).map(racine).includes(w));
  if (mt.length) ok("titre", vus.length / mt.length >= 0.6, "Titre du CV",
    vus.length / mt.length >= 0.6 ? `Le haut du CV reprend l'intitulé « ${profil.intitule} ».`
      : `Le haut du CV ne reprend pas l'intitulé « ${profil.intitule} ». Si c'est le métier que vous visez et que vous l'avez exercé ou appris, écrivez-le en titre : c'est le premier mot que cherche un logiciel de tri.`);

  const trouvees = new Set();
  for (const l of lignes) { const r = rubriqueCv(l)?.rub; if (r) trouvees.add(MEME[r] || r); }
  const manque = ["experience", "formation", "competences"].filter((k) => !trouvees.has(k));
  const NOMS = { experience: "Expérience", formation: "Formation", competences: "Compétences" };
  ok("rubriques", !manque.length, "Rubriques", !manque.length ? "Expérience, Formation et Compétences sont titrées."
    : `Rubrique${manque.length > 1 ? "s" : ""} sans titre clair : ${manque.map((k) => NOMS[k]).join(", ")}. Un logiciel de tri range le CV par rubriques : nommez-les simplement.`);

  const annees = (texte.match(/\b(19[6-9]\d|20[0-4]\d)\b/g) || []).length;
  ok("dates", annees >= 2, "Dates", annees >= 2 ? `${annees} dates repérées : le parcours se suit.` : "Presque aucune date : indiquez au moins l'année de début et de fin de chaque expérience et de chaque diplôme.");

  const chiffrees = lignes.filter((l) => {
    const sans = l.replace(/\b(19|20)\d{2}\b/g, "").replace(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, "");
    return /\d/.test(sans) && /(\d+\s?(%|€|k€|euros?|clients?|personnes?|patients?|lits?|colis|commandes?|ventes?|projets?|salariés?|collaborateurs?|heures?|h\b|jours?|semaines?|mois|m²|tonnes?|kg|appels?|dossiers?)|\d{2,})/i.test(sans);
  }).length;
  ok("chiffres", chiffrees >= 3, "Résultats chiffrés", chiffrees >= 3 ? `${chiffrees} lignes donnent un chiffre : volumes, effectifs, résultats.`
    : `${chiffrees} ligne${chiffrees > 1 ? "s" : ""} avec un chiffre. Un volume traité, une taille d'équipe ou un résultat vrai rend une ligne crédible.`);

  ok("longueur", nMots >= 150 && nMots <= 900, "Longueur", nMots < 150 ? `${nMots} mots : c'est court. Détaillez vos missions principales, avec ce que vous faisiez concrètement.`
    : nMots > 900 ? `${nMots} mots : au-delà de deux pages. Gardez le détail pour les expériences liées à l'offre.` : `${nMots} mots : une à deux pages, la bonne mesure.`);

  const longues = lignes.filter((l) => l.length > 260).length;
  ok("blocs", !longues, "Lecture en diagonale", !longues ? "Pas de paragraphe-bloc : les lignes se lisent d'un coup d'œil."
    : `${longues} paragraphe${longues > 1 ? "s" : ""} de plus de 260 caractères. Coupez en lignes courtes, une action par ligne.`);
  return points;
}

/** Mots les plus présents dans l'offre (hors mots vides) et ceux qui manquent au CV, écrits comme dans l'offre. */
export function motsOffre(offre, cv, max = 14) {
  const compte = new Map(), formes = new Map();
  for (const brut of String(offre || "").split(/[^\p{L}\p{N}+#]+/u)) {
    const w = fold(brut); if (w.length < 4 || VIDES.has(w) || STOP.has(w) || REMPLISSAGE.has(w) || /^\d+$/.test(w)) continue;
    const r = stem(w), mot = brut === brut.toUpperCase() && w.length > 5 ? brut.toLowerCase() : brut.charAt(0).toLowerCase() + brut.slice(1);
    compte.set(r, (compte.get(r) || 0) + 1); if (!formes.has(r)) formes.set(r, []); formes.get(r).push(brut === brut.toUpperCase() && w.length <= 5 ? brut : mot);
  }
  // La forme accentuée passe avant celle des titres en capitales, puis la plus courte.
  const forme = (l) => [...new Set(l)].sort((a, b) => /[^\x00-\x7F]/.test(b) - /[^\x00-\x7F]/.test(a) || a.length - b.length)[0];
  const cvS = enrichir(String(cv || "")), top = [...compte.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, max)
    .map(([r, n]) => ({ mot: forme(formes.get(r)), n, vu: cvS.has(r) }));
  return { mots: top, couverture: top.length ? Math.round((100 * top.filter((m) => m.vu).length) / top.length) : null };
}

const minus = (t) => (/^\p{Lu}{2}/u.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
/** Questions probables, des plus sûres (un manque obligatoire) aux plus classiques. */
export function questions(profil, r) {
  const q = [], cs = r?.correspondances || [];
  for (const c of cs.filter((c) => c.statut !== "presente" && c.niveau === "obligatoire").slice(0, 2))
    q.push({ q: `L'offre demande « ${c.texte} ». Comment y répondez-vous ?`, aide: "Si vous l'avez, dites-le avec un fait et une date. Sinon, préparez une réponse honnête : ce que vous avez d'approchant, et ce que vous faites pour combler l'écart." });
  for (const c of cs.filter((c) => c.statut === "presente" && c.categorie === "experience").slice(0, 1))
    q.push({ q: "Parlez-moi de votre expérience la plus proche de ce poste.", aide: c.preuve ? `Appuyez-vous sur cette ligne de votre CV : « ${c.preuve} ».` : "" });
  for (const c of cs.filter((c) => c.statut === "presente" && (c.categorie === "competence" || c.categorie === "outil")).slice(0, 2))
    q.push({ q: `Donnez un exemple concret : ${minus(c.texte)}.`, aide: c.preuve ? `Votre CV le dit ici : « ${c.preuve} ». Préparez la situation, ce que vous avez fait, le résultat.` : "" });
  for (const c of cs.filter((c) => c.categorie === "savoir-etre").slice(0, 1))
    q.push({ q: `Racontez une situation où vous avez montré : ${minus(c.texte)}.`, aide: "Un fait daté vaut mieux qu'un adjectif." });
  const it = profil?.intitule ? minus(profil.intitule) : "";
  q.push({ q: `Pourquoi ce poste${it ? (/^[aeiouyhéèêàâîôû]/i.test(it) ? ` d'${it}` : ` de ${it}`) : ""}, et pourquoi chez nous ?`, aide: "Reliez une mission de l'offre à ce que vous avez déjà aimé faire." });
  return q.slice(0, 6);
}

/** Compétences les plus demandées par les offres du moment, vues ou non dans le CV. */
export function marcheCv(donnees, cv) {
  const m = donnees?.marche; if (!m?.n) return null;
  const cvR = new Set(mots(cv).map(racine));
  const vu = (t) => { const ws = [...new Set(mots(t).map(racine))]; return ws.length ? ws.filter((w) => cvR.has(w)).length / ws.length >= 0.5 : false; };
  return { n: m.n, total: donnees.total, maj: donnees.maj,
    competences: m.competences.slice(0, 8).map(([t, n]) => ({ t, part: Math.round((100 * n) / m.n), vu: vu(t) })),
    salaires: m.salaires };
}
