// Pour chaque métier : les trois modèles de CV mis devant et un exemple de lettre à trous. Lu par outils/fiches-metiers.py.
//   node outils/lettres-metiers.mjs   écrit un JSON sur la sortie : { code ROME: { modeles: [[id, nom]…], objet, textes: […] } }
// La lettre sort du même moteur que l'éditeur (moteur/lettre.mjs), à partir de la base du métier : aucune IA, aucun chiffre inventé.
import { readFileSync } from "node:fs";
globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(u), "utf8")), text: async () => readFileSync(new URL(u), "utf8") });
const { METIERS } = await import("../moteur/metiers.mjs"), { chargerBase } = await import("../moteur/bases.mjs"), { cvDuMetier, DOMAINE } = await import("../moteur/cv-metier.mjs");
const { ecrireLettre } = await import("../moteur/lettre.mjs"), { modele } = await import("../moteur/modeles-cv.mjs");

const trous = (t) => t.replace(/\((?:Votre employeur|Employeur précédent), ville\)/g, "([employeur, ville])").replace(/(?:Votre employeur|Employeur précédent), ville/g, "[employeur, ville]").replace(/\b20\d\d\b/g, "[année]").replace(/\u00a0/g, " ");
const fiches = {};
for (const m of METIERS) {
  const base = await chargerBase(m), { cv } = cvDuMetier(m, base); if (!base.some((x) => x.lettre === "D" || x.lettre === "H")) cv.formation = ["[votre diplôme]"];
  const { lettre: l } = ecrireLettre(cv, { famille: m.famille });
  fiches[m.rome] = { modeles: DOMAINE[m.famille].slice(0, 3).map((id) => [id, modele(id).nom]), objet: l.objet, textes: [l.salut, ...l.debut, ...l.preuves, ...l.suite, l.fin].map(trous) };
}
process.stdout.write(JSON.stringify(fiches));
