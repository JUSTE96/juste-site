// Retrouver un métier du référentiel public ROME à partir d'un intitulé de poste.
// Ses attentes habituelles sont dans moteur/bases.mjs. Rien ne vient du CV de quelqu'un.
import { METIERS } from "./metiers.mjs";

const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const VIDE = new Set("de du des la le les d l et ou un une en a au aux par pour sur h f hf fh cdi cdd stage alternance junior senior confirme debutant temps plein partiel".split(" "));
// Les intitulés du référentiel sont au masculin : « vendeuse », « conductrice », « hôtesse » doivent les retrouver.
const neutre = (w) => w.replace(/euses?$/, "eur").replace(/trices?$/, "teur").replace(/^hotesses?$/, "hot").replace(/ees?$/, "e").replace(/ienne?s?$/, "ien").replace(/elles?$/, "el").replace(/(es|e|s|x)$/, "");
const mots = (s) => fold(s).split(" ").filter((w) => w.length > 1 && !VIDE.has(w)).map(neutre);
const GENERIQUE = new Set("responsabl conseiller chef agent assistant charg technicien employ ouvrier operateur directeur gestionnair vendeur aid animateur ingenieur auxiliair employe".split(" "));

/** Nom de fichier de la fiche du métier sur le site : metiers/<nom>.html */
export const ficheMetier = (m) => m.fiche || fold(m.nom).replace(/ /g, "-");

// Les noms du référentiel, découpés une seule fois : la recherche en parcourt plus de mille à chaque intitulé.
let NOMS = null; const noms = () => (NOMS ||= METIERS.flatMap((m) => [m.nom, ...m.alias].map((nom) => ({ m, premier: nom === m.nom, f: fold(nom), mn: mots(nom) }))).filter((x) => x.f && x.mn.length));
/** Fiche métier la plus proche de l'intitulé, ou null si rien de convaincant. */
export function repereMetier(intitule) {
  // Les sigles des annonces, écrits en toutes lettres comme dans le référentiel.
  const lu = SIGLES.reduce((s, [re, mot]) => s.replace(re, mot), fold(intitule)), t = " " + lu + " ", mt = new Set(mots(lu));
  if (!mt.size) return null;
  const tete = mots(lu)[0];
  let best = null, score = 0;
  for (const { m, premier, f, mn } of noms()) {
    const communs = mn.filter((w) => mt.has(w)).length; if (!communs && !t.includes(f)) continue;
    let s = 0;
    if (t.includes(" " + f + " ")) s = 0.95 + mn.length / 10 + f.length / 1000;   // le nom entier est dans l'intitulé
    else if (communs === mn.length) s = 0.9 + mn.length / 10;           // tous ses mots y sont, accordés ou non : « secrétaire médicale » passe avant « secrétaire »
    else if (premier && mn[0] === tete && (communs >= 2 || !GENERIQUE.has(tete))) s = 0.6 + communs / 10; // même métier de base
    if (s > score) { score = s; best = m; }
  }
  // « Électricien », « Infirmier·e » : un seul mot, le métier de tous les jours passe avant une spécialité.
  if (mt.size === 1 || (score < 0.9 && mt.size === 2)) { const mot = mots(lu).join(" "), code = !VAGUES.has(mot) && COURANTS[mot], m = code && METIERS.find((x) => x.rome === code); if (m) return m; }
  return score >= 0.6 ? best : null;
}
const SIGLES = [[/\bmecano\b/g, "mecanicien automobile"], [/\brh\b/g, "ressources humaines"], [/\b(spl|pl|super lourd)\b/g, "de poids lourd"], [/\bide\b/g, "infirmier"], [/\bvl\b/g, ""], [/\bcommunity manageur\b/g, "community manager"], [/\bmenage de (bureaux|locaux)\b/g, "agent de proprete de locaux"], [/\bouvrier viticole\b/g, "viticulteur"], [/\bnegociateur immobilier\b/g, "conseiller immobilier"], [/\bsecond de cuisine\b/g, "cuisinier"], [/\bcollaborateur comptable\b/g, "comptable"]];

// Mots de tous les jours, pour la recherche seulement : dans une vraie offre, « vendeur » seul ne dit pas de quoi.
const COURANTS = Object.fromEntries(Object.entries({
  A1208: "jardinier, paysagiste", C1102: "assureur", C1206: "banquier, conseiller bancaire", C1504: "agent immobilier, immobilier",
  D1208: "maquilleur", D1214: "vendeur, vendeur en magasin, vendeur en boutique", D1402: "commercial", D1505: "caissier",
  F1101: "architecte", F1602: "electricien", F1606: "peintre", F1603: "plombier", F1704: "ouvrier du batiment, manoeuvre",
  G1501: "femme de chambre, valet de chambre", G1609: "cuisine", G1803: "serveur", I1401: "informaticien, informatique", I1604: "mecanicien, garagiste",
  J1102: "medecin, docteur", J1404: "kine", J1501: "soignant", J1506: "infirmier",
  K1302: "assistant de vie, auxiliaire de vie", K1303: "nounou, baby sitter, garde d enfants", K1304: "femme de menage, homme de menage, aide menager, aide a domicile, menage",
  K1708: "policier", K2107: "professeur, prof, enseignant", K2205: "agent d entretien, agent de nettoyage, nettoyage", K2503: "vigile, videur, securite",
  M1604: "assistant", M1607: "secretaire", M1855: "developpeur, developpeur web", N1103: "preparateur", N1110: "logistique", N1105: "docker", N4101: "routier, chauffeur routier", N4105: "chauffeur, livreur",
}).flatMap(([code, noms]) => noms.split(", ").map((n) => [mots(n).join(" "), code])));
// « vendeur » ou « assistant » seuls restent sans réponse dans une vraie offre.
const VAGUES = new Set(["vendeur", "assistant", "preparateur", "commercial", "professeur", "enseignant", "ouvrier", "securite", "cuisine", "informatique", "immobilier"].map((x) => mots(x).join(" ")));
/** Métier tapé dans un champ de recherche : son nom, un mot courant, son début, ou un autre nom qu'on lui donne. */
export function chercherMetier(saisie) {
  const q = fold(saisie), qm = mots(q).join(" "); if (q.length < 3) return METIERS.find((m) => fold(m.nom) === q) || null;
  const code = COURANTS[qm];
  return METIERS.find((m) => fold(m.nom) === q) || METIERS.find((m) => m.rome === code)
    || METIERS.find((m) => fold(m.nom).startsWith(q)) || (qm.length > 3 && METIERS.find((m) => mots(m.nom).join(" ").startsWith(qm))) || repereMetier(q)
    || METIERS.find((m) => m.alias.some((a) => fold(a).startsWith(q))) || null;
}
