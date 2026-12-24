// Un CV déjà rempli pour n'importe quel métier, écrit avec les lignes de sa base. Aucun appel à l'IA.
// C'est un point de départ : la page garde la trace de ces textes et les signale tant que la personne ne les a pas remplacés.
import { nomMetier } from "./bases.mjs";

const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const min = (s) => (/^([A-ZÀ-Ü][a-zà-ü]|[ÀÉ] )/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const PERSONNES = ["Camille Martin", "Alex Morel", "Sacha Bernard", "Charlie Robert", "Lou Durand", "Dominique Petit", "Andréa Simon", "Morgan Laurent", "Claude Garcia", "Noa Lefebvre", "Eden Roux", "Maxence Girard"];   // des noms qui vont à tout le monde
/** Coupe à la première alternative écrite hors parenthèses : « BTS, DCG ou licence » donne « BTS ». */
const premiere = (t) => { const sans = t.replace(/\([^)]*\)/g, (x) => "_".repeat(x.length)); const ou = sans.search(/\sou\s/); if (ou < 0) return t; const v = sans.indexOf(","); return t.slice(0, v > 0 && v < ou ? v : ou).trim(); };
const outils = (t) => t.replace(/\s*\([^)]*\)/g, "").split(/\s*,\s*/).map(maj).filter(Boolean);
const TENUES = { sante: ["blouse", "#3f8f8a"], batiment: ["gilet", "#f26b1d"], logistique: ["gilet", "#f2b705"], industrie: ["polo", "#2f5d7c"], restauration: ["tablier", "#7a3b2e"], agriculture: ["chemise", "#5f7f58"], banque: ["costume", "#28324d"], administratif: ["chemise", "#8fb4c9"], commerce: ["polo", "#7a1f2b"], numerique: ["hoodie", "#3b3f4c"], services: ["chemise", "#6a7fb0"] };

/** Les modèles dessinés pour un domaine, dans l'ordre où on les propose. */
export const DOMAINE = { sante: ["soin", "aquarelle", "rosee", "halo", "lagune"], batiment: ["pinceau", "citron", "treillis", "plan", "bauhaus"], restauration: ["damier", "tropical", "a-la-carte", "retro", "terracotta"], logistique: ["bordereau", "quartier", "citron", "badge", "atlas"], numerique: ["terminal", "fenetre", "minuit", "bento", "pop"],
  administratif: ["registre", "atlas", "ruban", "classique", "treillis"], banque: ["registre", "atlas", "carte-visite", "duo", "treillis"], commerce: ["vitrine", "ticket", "couture", "aurore", "magazine"], industrie: ["plan", "paquet", "citron", "moderne", "treillis"], agriculture: ["jardin", "botanique", "terracotta", "cretes", "soleil"], services: ["badge", "terrain", "passeport", "confettis", "halo"] };

/** L'intitulé tel que la personne l'accorde : « infirmière » pour infirmier en soins généraux donne « Infirmière en soins généraux ». */
export function accorder(metier, saisie = "", complete = false) {
  const nom = nomMetier(metier), t = String(saisie).trim().replace(/\s+/g, " "), a = nom.split(" "), b = t.split(" ");
  const pli = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), tete = (x, n) => pli(x).slice(0, Math.max(3, n - 3));
  const accord = (x, y) => pli(y).length >= pli(x).length && tete(x, x.length) === tete(y, x.length);   // conseiller, conseillère
  if (!t) return nom;
  if (a.length === b.length && a.every((x, i) => accord(x, b[i]))) return maj(t);
  // Un autre nom du même métier, écrit en entier, reste celui de la personne : « caissière », « agent d'entretien ».
  if (complete && t.length > 7 && !pli(nom).startsWith(pli(t).slice(0, 6)) && !/(age|ique|ine|ite|ion|ment)$/.test(pli(t))) return maj(t);
  return /e$/i.test(b[0]) && accord(a[0], b[0]) && /^(d['’]|(de|du|des|en|à|au|aux)$)/.test(a[1] || "de") ? [maj(b[0]), ...a.slice(1)].join(" ") : nom;
}
/** Le même portrait, dans la tenue du métier. */
export const enTenue = (dessin, famille) => { const t = TENUES[famille]; return t && dessin ? { ...dessin, tenue: t[0], haut: t[1] } : dessin; };

/**
 * @param {object} metier  entrée de METIERS
 * @param {object[]} base  lignes de sa base (chargerBase)
 * @param {number} rang    fait tourner les noms d'un modèle à l'autre
 * @param {string} titre   l'intitulé accordé par la personne
 * @returns {{ cv: object, poses: Object<number, string[]> }} poses : pour chaque ligne de la base, le texte posé sur le CV
 */
export function cvDuMetier(metier, base, rang = 0, titre = nomMetier(metier), an = new Date().getFullYear()) {
  const nom = PERSONNES[rang % PERSONNES.length], poses = {};
  const poser = (i, textes) => { poses[i] = textes; return textes; };
  const lignes = base.map((x, i) => ({ ...x, i })), de = (l) => lignes.filter((x) => x.lettre === l);
  const rythme = (x) => x.lettre === "" && /horaire|\bpostés?\b|en équipes? \d|découch|de nuit|week-end|astreinte|déplacements/i.test(x.texte);   // une disponibilité, pas une mission
  const toutes = lignes.filter((x) => x.lettre === ""), missions = toutes.some((x) => !rythme(x)) ? toutes.filter((x) => !rythme(x)) : toutes, dispo = missions === toutes ? [] : toutes.filter(rythme), dire = (x) => poser(x.i, [/\[/.test(x.ligne) ? x.texte : x.ligne])[0];
  const n = Math.min(4, Math.max(2, Math.ceil(missions.length * .6))), avant = missions.slice(n, n + 3);
  const cles = missions.slice(0, 3).map((x) => min(x.texte.replace(/\s*\([^)]*\)/g, "")));
  const formation = [...de("D").slice(0, 2).map((x, k) => poser(x.i, [`${premiere(x.texte)}, ${an - 7 - 2 * k}`])[0]), ...de("H").slice(0, 2).map((x) => poser(x.i, [`${premiere(x.texte)}, ${an - 2}`])[0])];
  const savoirs = de("O").flatMap((x) => poser(x.i, outils(premiere(x.texte)))), noms = missions.map((x) => x.texte.replace(/\s*\([^)]*\)/g, "")).filter((t) => !t.includes(",")), courtes = noms.filter((t) => t.length < 36);
  if (savoirs.length + courtes.length < 3) courtes.push(...noms.filter((t) => t.length >= 36));
  const langues = de("L").map((x) => [x, x.ligne.split(",")[0].replace(/\s*\[.*/, "")]).filter(([, l]) => l).map(([x, l]) => poser(x.i, [`${l} (B1)`])[0]);
  const competences = [...new Set([...savoirs, ...courtes, ...(savoirs.length + courtes.length ? [] : missions.slice(0, 2).map((x) => maj(x.texte.split(/\s*,\s*/)[0])))])].slice(0, 6);
  const cv = {
    nom, titre, contact: `Votre ville · 06 39 98 00 00 · ${nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, ".")}@exemple.fr`,
    profil: `${titre}, cinq ans d'expérience. Au quotidien : ${cles.join(", ")}.`,
    experiences: [
      { dates: `${an - 3} – Aujourd'hui`, poste: titre, lieu: "Votre employeur, ville", details: missions.slice(0, n).map(dire) },
      { dates: `${an - 5} – ${an - 3}`, poste: titre, lieu: "Employeur précédent, ville", details: (avant.length ? avant : missions.slice(0, 1)).map(dire) },
    ],
    formation: formation.length ? formation : [`Bac professionnel, ${an - 6}`],
    competences,
    qualites: de("Q").flatMap((x) => poser(x.i, x.texte.split(/\s*,\s*/).map(maj))),
    langues: langues.length ? langues : ["Anglais (A2)"],
    divers: [...(de("P").length ? de("P").map((x) => poser(x.i, [premiere(x.texte)])[0]) : ["Permis B"]), ...dispo.map((x) => poser(x.i, [x.texte])[0])],
  };
  // Une mission reprise dans les compétences s'en va avec sa case.
  for (const x of missions) { const c = competences.find((y) => x.texte.startsWith(y)); if (c && poses[x.i]) poses[x.i].push(c); }
  return { poses, cv };
}
