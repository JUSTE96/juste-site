// Banc d'essai du moteur local (moteur/profil-cible.mjs + match-score.mjs).
// Usage : node test-moteur/banc.mjs [--detail] [--json fichier.json] [--cas cas-controle.mjs] [--moteur dossier]
// --moteur : mesure une autre copie du moteur (par exemple l'ancienne version, pour comparer).
// Mesure : rappel et précision de l'extraction des exigences, justesse du niveau, du caractère éliminatoire,
// du statut CV, écart entre le score calculé et le score de référence (étiquettes), cohérence fort / faible, plafond.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const arg = (nom, defaut) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : defaut; };
const dossier = arg("--moteur", new URL("../moteur/", import.meta.url).pathname);
const charge = (f) => import(pathToFileURL(resolve(f)).href);
const { profilCible, ecart } = await charge(`${dossier}/profil-cible.mjs`);
const { matchScore } = await charge(`${dossier}/match-score.mjs`);
const { CAS } = await charge(new URL(arg("--cas", "cas.mjs"), import.meta.url).pathname);

const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`]/g, " ").replace(/\s+/g, " ");
const liste = (v) => Array.isArray(v) ? v : [v];
const detail = process.argv.includes("--detail");

const m = { attendus: 0, trouves: 0, extraits: 0, fauxPos: 0, niveauOk: 0, elimOk: 0, statuts: 0, statutOk: 0,
  ecartScore: 0, nScore: 0, paires: 0, pairesOk: 0, plafonds: 0, plafondsOk: 0, experienceOk: 0, experienceN: 0 };
const erreurs = [];

for (const cas of CAS) {
  const p = profilCible(cas.offre);
  const ex = p.exigences.map((e) => ({ e, f: fold(e.texte), pris: false }));
  // Appariement : chaque exigence attendue prend la première exigence extraite qui lui correspond.
  const lien = cas.attendu.map((a) => {
    const x = ex.find((x) => !x.pris && a.re.test(x.f)) || ex.find((x) => a.re.test(x.f));
    if (x) x.pris = true;
    return x || null;
  });
  // Les lignes « optionnelles » extraites ne comptent ni pour ni contre.
  cas.attendu.forEach((a, i) => {
    if (a.optionnel) return;
    m.attendus++;
    if (!lien[i]) { erreurs.push(`${cas.id} : exigence manquée ${a.re}`); return; }
    m.trouves++;
    if (liste(a.niveau).includes(lien[i].e.niveau)) m.niveauOk++; else erreurs.push(`${cas.id} : niveau ${lien[i].e.niveau} au lieu de ${a.niveau} (« ${lien[i].e.texte} »)`);
    if (!!a.elim === !!lien[i].e.eliminatoire) m.elimOk++; else erreurs.push(`${cas.id} : éliminatoire ${lien[i].e.eliminatoire} au lieu de ${!!a.elim} (« ${lien[i].e.texte} »)`);
  });
  m.extraits += ex.length;
  for (const x of ex) if (!x.pris) { m.fauxPos++; erreurs.push(`${cas.id} : extrait en trop « ${x.e.texte} »`); }

  const scores = {};
  for (const c of cas.cvs) {
    const r = ecart(p, c.cv);
    const parId = new Map(r.correspondances.map((k) => [k.id, k]));
    const ref = [];
    cas.attendu.forEach((a, i) => {
      const attendu = liste(c.statuts[i]);
      ref.push({ competence: String(a.re), exigence: liste(a.niveau)[0], statut: attendu[0], eliminatoire: !!a.elim });
      if (!lien[i] || a.optionnel) return;
      const k = parId.get(lien[i].e.id);
      m.statuts++;
      if (attendu.includes(k.statut)) m.statutOk++;
      else erreurs.push(`${cas.id}/${c.nom} : statut ${k.statut} au lieu de ${attendu.join("|")} (« ${k.texte} »)`);
    });
    const sRef = matchScore(ref.filter((x, i) => !cas.attendu[i].optionnel));
    const s = r.score;
    scores[c.nom] = s?.score ?? null;
    if (sRef && s) { m.ecartScore += Math.abs(s.score - sRef.score); m.nScore++; }
    m.plafonds++;
    // Critère éliminatoire repéré comme absent : c'est ce qui plafonne le score (ou le laisse sous 49 %).
    const plafonne = r.correspondances.some((k) => k.eliminatoire && k.statut === "absente");
    if (plafonne === !!c.plafond) m.plafondsOk++; else erreurs.push(`${cas.id}/${c.nom} : plafond ${plafonne} au lieu de ${!!c.plafond} (score ${s?.score})`);
    if (detail) {
      console.log(`\n## ${cas.id} / ${c.nom} : score ${s?.score ?? "-"} (référence ${sRef?.score ?? "-"})${plafonne ? " plafonné" : ""}`);
      for (const k of r.correspondances) console.log(`   ${k.niveau.padEnd(11)} ${k.categorie.padEnd(12)} ${k.eliminatoire ? "E" : " "} ${k.statut.padEnd(9)} ${k.texte}${k.note ? "  [" + k.note + "]" : ""}`);
    }
  }
  const noms = Object.keys(scores), fort = scores.fort;
  for (const n of noms) if (n !== "fort" && fort != null) {
    m.paires++;
    if (scores[n] == null || fort - scores[n] >= 20) m.pairesOk++; else erreurs.push(`${cas.id} : fort ${fort} contre ${n} ${scores[n]} (écart < 20)`);
  }
}

const pc = (a, b) => b ? Math.round((a / b) * 1000) / 10 : 0;
const res = {
  "rappel extraction (%)": pc(m.trouves, m.attendus),
  "précision extraction (%)": pc(m.extraits - m.fauxPos, m.extraits),
  "niveau juste (%)": pc(m.niveauOk, m.trouves),
  "éliminatoire juste (%)": pc(m.elimOk, m.trouves),
  "statut CV juste (%)": pc(m.statutOk, m.statuts),
  "écart moyen au score de référence (points)": m.nScore ? Math.round((m.ecartScore / m.nScore) * 10) / 10 : null,
  "fort > faible de 20 points (%)": pc(m.pairesOk, m.paires),
  "critère éliminatoire manquant juste (%)": pc(m.plafondsOk, m.plafonds),
};
console.log(`\n${CAS.length} offres, ${CAS.reduce((n, c) => n + c.cvs.length, 0)} CV, ${m.attendus} exigences attendues, ${m.extraits} extraites, ${m.statuts} statuts jugés`);
for (const [k, v] of Object.entries(res)) console.log(`  ${k.padEnd(44)} ${v}`);
console.log(`\n${erreurs.length} écarts :`);
for (const e of erreurs) console.log("  - " + e);
if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify({ metriques: res, erreurs }, null, 2) + "\n");
