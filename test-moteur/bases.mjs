// Contrôle des bases métiers (moteur/bases/*.json) avec le vrai moteur.
// Usage : node test-moteur/bases.mjs [--detail] [--part 1/4]
// Pour chaque métier : l'offre type est relue sans perte (nombre d'attentes, niveaux, éliminatoires), son intitulé retrouve
// le métier, un CV fait des lignes remplies couvre le profil, un CV sans rapport reste bas, chaque attente a une ligne prête.
import { readFileSync, readdirSync } from "node:fs";
import { METIERS } from "../moteur/metiers.mjs";
import { repereMetier, chercherMetier } from "../moteur/reperes.mjs";
import { profilCible, ecart } from "../moteur/profil-cible.mjs";
import { deplier, texteBase, NIVEAUX, lignePour, blancs, insererDansCv, experiencesDuCv, comparer } from "../moteur/bases.mjs";

const dossier = new URL("../moteur/bases/", import.meta.url), bases = {};
for (const f of readdirSync(dossier)) Object.assign(bases, JSON.parse(readFileSync(new URL(f, dossier), "utf8")));
const remplir = (l) => l.replace(/\[([^\]:]*) : écrivez le vôtre\]/g, (_, t) => { const f = t.split(/\s+ou\s+/).pop(), d = /^(en|de) /.test(f) ? `${t.split(" ")[0]} ${f}` : f, niv = /^Bac \+\d/.exec(t)?.[0]; return niv && !/bac|bts|but|licence|master/i.test(d) ? `${niv} ${d}` : d; }).replace(/\[année\] – \[année\]/, "2018 – 2024").replace(/\[année\]/g, "2019").replace(/\[A2, B1, B2, C1\]|\[(B2|C1|A2)[^\]]*\]/g, "C1").replace(/\[[Ll]angues?\]/g, "Anglais").replace(/\[[^\]]*\]/g, "12");
const sans = "Camille Exemple\nExpériences\n2015 – 2016 : bénévole dans une association de quartier, tenue du stand\nCentres d'intérêt\nLecture et randonnée";

const pb = [], bas = [], haut = [];
// --part 2/4 : un quart des métiers, pour lancer le contrôle en parallèle.
const [part, sur] = (process.argv[process.argv.indexOf("--part") + 1] || "").split("/").map(Number), aLire = process.argv.includes("--part") ? METIERS.filter((_, i) => i % sur === part - 1) : METIERS;
for (const m of aLire) {
  const brut = bases[m.rome]; if (!brut) { pb.push(`${m.rome} ${m.nom} : pas de base`); continue; }
  const b = deplier(brut), texte = texteBase(m, b), p = profilCible(texte);
  if (p.exigences.length !== b.length) pb.push(`${m.rome} ${m.nom} : ${b.length} attentes, ${p.exigences.length} lues (${b.filter((x) => !p.exigences.some((e) => e.texte === x.texte)).map((x) => x.texte).join(" | ")})`);
  for (const x of b) {
    const e = p.exigences.find((y) => y.texte === x.texte || y.texte === x.texte.replace(/[.;,]$/, "")); if (!e) continue;
    if (e.niveau !== NIVEAUX[x.niveau]) pb.push(`${m.rome} ${m.nom} : « ${x.texte} » lu ${e.niveau}, écrit ${NIVEAUX[x.niveau]}`);
    const elim = x.niveau === 1 && "DHP".includes(x.lettre || "-");
    if (e.eliminatoire !== elim) pb.push(`${m.rome} ${m.nom} : « ${x.texte} » éliminatoire ${e.eliminatoire} au lieu de ${elim} (${e.categorie}, lettre ${x.lettre || "aucune"})`);
  }
  const r = repereMetier(p.intitule); if (r !== m) pb.push(`${m.rome} ${m.nom} : intitulé reconnu comme « ${r?.nom} »`);
  const cv = `Camille Exemple\nExpériences\n${b.filter((x) => x.lettre === "E").map((x) => `2018 – 2024 : ${x.texte}, 12`).join("\n")}\n` + b.filter((x) => x.lettre !== "E").map((x) => remplir(x.ligne)).join("\n");
  const plein = ecart(p, cv).score?.score ?? 0, vide = ecart(p, sans).score?.score ?? 0;
  haut.push(plein); bas.push(vide);
  if (plein < 80) pb.push(`${m.rome} ${m.nom} : CV complet à ${plein} % (${ecart(p, cv).plan.map((x) => `${x.texte} [${x.statut}]`).join(" | ")})`);
  if (vide > 30) pb.push(`${m.rome} ${m.nom} : CV sans rapport à ${vide} %`);
  for (const e of p.exigences) { const l = lignePour(e, b); if (!l.ligne) pb.push(`${m.rome} : pas de ligne pour « ${e.texte} »`); }
}

// Insertion : au bon endroit, sans toucher au reste.
const cv = "Camille Exemple\n\nExpériences\n2021 – 2024 : Magasinier, Dépôt A, Lyon\n- Réception\n2018 – 2021 : Vendeur, Magasin B\n\nFormation\n2017 : CAP Logistique\n\nLangues\nAnglais (B1)";
const verifier = (nom, ok) => { if (!ok) pb.push(`insertion : ${nom}`); };
verifier("deux expériences trouvées", experiencesDuCv(cv).length === 2);
const mission = insererDansCv(cv, "Inventaires tournants", "", experiencesDuCv(cv)[0].ligne);
verifier("mission sous la bonne expérience", mission.includes("- Réception\n- Inventaires tournants\n2018"));
verifier("habilitation dans Formation", insererDansCv(cv, "CACES R489, 2023", "H").includes("CAP Logistique\nCACES R489, 2023\n\nLangues"));
verifier("permis dans une rubrique créée", insererDansCv(cv, "Permis B", "P").endsWith("Informations utiles\nPermis B"));
verifier("le reste est intact", mission.split("\n").filter((l) => l !== "- Inventaires tournants").join("\n") === cv);
verifier("CV vide", insererDansCv("", "Permis B", "P") === "Informations utiles\nPermis B");

// Une vraie offre face à la base : confirmé, ajouté, non écrit.
const car = METIERS.find((m) => m.rome === "N1101"), offre = "Cariste H/F\nProfil recherché\nCACES R489 catégories 1B, 3 et 5 obligatoire\nChargement et déchargement des camions\nAnglais apprécié";
const c = comparer(deplier(bases.N1101), profilCible(offre), offre);
verifier("CACES confirmé par l'offre", c.lignes.find((x) => x.texte.startsWith("CACES")).dansOffre);
verifier("inventaires non écrits", !c.lignes.find((x) => x.texte.startsWith("Inventaires")).dansOffre);
verifier("anglais ajouté par l'offre", c.ajouts.length === 1 && /Anglais/.test(c.ajouts[0].texte));

// CACES : les catégories entre parenthèses comptent, une durée n'en est pas une.
const caces = (o, texte) => ecart(profilCible(`Cariste\nProfil recherché :\n- ${o}`), texte).correspondances[0].statut;
verifier("CACES entre parenthèses", caces("CACES R489 catégories 1B, 3 et 5 obligatoire", "Formation\nCACES R489 (catégories 1B, 3 et 5), 2023") === "presente");
verifier("catégorie manquante", caces("CACES R489 (catégories 3 et 5) obligatoire", "Formation\nCACES R489 catégorie 3, 2023") === "partielle");

// Recherche : les mots de tous les jours, au féminin comme au masculin.
for (const [q, code] of Object.entries({ vendeuse: "D1214", "caissière": "D1505", serveuse: "G1803", "aide soignante": "J1501", "femme de ménage": "K1304", "femme de chambre": "G1501", nounou: "K1303",
  "développeuse": "M1855", "assistante maternelle": "K1310", "infirmière": "J1506", "électricien": "F1602", "chauffeur": "N4105", "hôtesse d'accueil": "M1601", "comptable": "M1203", "agent immobilier": "C1504", "coiffeuse": "D1202",
  "préparatrice de commandes": "N1103", "secrétaire": "M1607", "conductrice de bus": "N4103", "peintre": "F1606", "carist": "N1101" })) {
  const m = chercherMetier(q); if (m?.rome !== code) pb.push(`recherche : « ${q} » donne ${m?.rome} ${m?.nom} au lieu de ${code}`);
}
if (chercherMetier("zzzzz") || repereMetier("Dresseur de licornes")) pb.push("recherche : un métier inventé ne doit rien donner");

const moy = (t) => Math.round(t.reduce((a, b) => a + b, 0) / t.length);
console.log(`${aLire.length} métiers lus, ${Object.values(bases).reduce((n, b) => n + b.length, 0)} attentes, ${Object.values(bases).flat().filter((x) => blancs(x[3]).length).length} lignes avec des blancs`);
console.log(`CV fait des lignes de la base : ${moy(haut)} % en moyenne (minimum ${Math.min(...haut)}). CV sans rapport : ${moy(bas)} % (maximum ${Math.max(...bas)})`);
console.log(pb.length ? `${pb.length} écarts :\n` + (process.argv.includes("--detail") ? pb : pb.slice(0, 40)).map((x) => `  - ${x}`).join("\n") : "Aucun écart.");
process.exitCode = pb.length ? 1 : 0;
