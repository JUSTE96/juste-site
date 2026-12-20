#!/usr/bin/env node
// Offres du moment, métier par métier, depuis l'API publique « Offres d'emploi v2 » de France Travail.
//
//   FT_CLIENT_ID=… FT_CLIENT_SECRET=… node outils/offres-direct.mjs DOSSIER_DE_SORTIE
//   node outils/offres-direct.mjs DOSSIER_DE_SORTIE --essai DOSSIER_DE_REPONSES   (réponses enregistrées, sans réseau)
//
// Écrit DOSSIER/<CODE ROME>.json (les offres les plus récentes et ce qu'elles demandent) et DOSSIER/index.json.
// Les identifiants s'obtiennent gratuitement sur francetravail.io (application « Offres d'emploi v2 »).
// Ils ne vont jamais dans le site : le script tourne dans GitHub Actions et publie des fichiers JSON publics.
// Aucune donnée de candidat ici : uniquement des annonces publiques, reprises telles quelles.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const sortie = process.argv[2];
const essai = process.argv.includes("--essai") ? process.argv[process.argv.indexOf("--essai") + 1] : null;
if (!sortie) { console.error("Usage : node outils/offres-direct.mjs DOSSIER_DE_SORTIE [--essai DOSSIER]"); process.exit(2); }

const GARDEES = 24;          // offres détaillées par métier (les plus récentes)
const ECHANTILLON = 150;     // offres lues pour mesurer ce que le marché demande (le maximum d'un appel)
const TEXTE_MAX = 3500;      // texte de l'annonce gardé pour l'atelier
const PAUSE = 260;           // ms entre deux appels (l'API limite le débit)

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function jeton() {
  const id = process.env.FT_CLIENT_ID, secret = process.env.FT_CLIENT_SECRET;
  if (!id || !secret) return null;
  const corps = new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "api_offresdemploiv2 o2dsoffre" });
  const r = await fetch("https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: corps });
  if (!r.ok) throw new Error(`jeton refusé (${r.status})`);
  return (await r.json()).access_token;
}

async function chercher(code, cle) {
  if (essai) {
    try { return JSON.parse(await readFile(path.join(essai, `${code}.json`), "utf8")); } catch { return { resultats: [], total: 0 }; }
  }
  const url = `https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search?codeROME=${code}&range=0-${ECHANTILLON - 1}&sort=1`;
  for (let essaiN = 0; essaiN < 4; essaiN++) {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${cle}`, Accept: "application/json" } });
    if (r.status === 204) return { resultats: [], total: 0 };
    if (r.status === 429 || r.status >= 500) { await dormir(1500 * (essaiN + 1)); continue; }
    if (!r.ok) throw new Error(`${code} : ${r.status}`);
    const plage = r.headers.get("content-range") || "";          // « offres 0-149/2345 »
    const j = await r.json();
    return { resultats: j.resultats || [], total: Number(plage.split("/")[1]) || (j.resultats || []).length };
  }
  throw new Error(`${code} : trop de refus`);
}

// ---------- mise en forme ----------
const propre = (s) => String(s ?? "").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
const ville = (o) => {
  const l = o.lieuTravail?.libelle || "";
  const m = l.match(/^(\d{2,3}|2A|2B)\s*-\s*(.+)$/);
  return m ? { lieu: m[2].replace(/\b(\w)(\w*)/g, (_, a, b) => a + b.toLowerCase()), dep: m[1] } : { lieu: l, dep: "" };
};

// Salaire indiqué → mensuel brut (milieu de la fourchette). Rien d'inventé : null si l'offre ne dit rien d'exploitable.
function mensuel(lib) {
  const t = String(lib || "").replace(/,/g, ".");
  const m = t.match(/(Mensuel|Annuel|Horaire)\s+de\s+([\d.]+)\s*Euros(?:\s+à\s+([\d.]+)\s*Euros)?/i);
  if (!m) return null;
  const a = parseFloat(m[2]), b = m[3] ? parseFloat(m[3]) : a, mil = (a + b) / 2;
  const v = /annuel/i.test(m[1]) ? mil / 12 : /horaire/i.test(m[1]) ? mil * 151.67 : mil;
  return v >= 500 && v <= 30000 ? Math.round(v) : null;
}

function texteOffre(o) {
  const lignes = [o.intitule, o.entreprise?.nom, o.lieuTravail?.libelle, o.typeContratLibelle, "", propre(o.description)];
  const liste = (titre, l) => l.length ? ["", titre, ...l.map((x) => "- " + x)] : [];
  const ex = (x) => x.exigence === "E" ? " (exigé)" : x.exigence === "S" ? " (souhaité)" : "";
  lignes.push(...liste("Profil recherché",
    [o.experienceLibelle ? `Expérience : ${o.experienceLibelle}${o.experienceExige === "E" ? " (exigée)" : o.experienceExige === "S" ? " (souhaitée)" : ""}` : null,
      ...(o.formations || []).map((f) => `Formation : ${[f.niveauLibelle, f.domaineLibelle].filter(Boolean).join(", ")}${ex(f)}`),
      ...(o.competences || []).map((c) => c.libelle + ex(c)),
      ...(o.permis || []).map((p) => `Permis ${p.libelle}${ex(p)}`),
      ...(o.langues || []).map((l) => `${l.libelle}${ex(l)}`)].filter(Boolean)));
  lignes.push(...liste("Savoir-être", (o.qualitesProfessionnelles || []).map((q) => q.libelle)));
  return propre(lignes.filter((x) => x !== undefined && x !== null).join("\n")).slice(0, TEXTE_MAX);
}

// Un lien d'annonce n'est gardé que s'il est en https : jamais de « javascript: » ni de « data: » dans les fichiers publiés.
const lienSur = (u) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };

function offre(o) {
  const v = ville(o);
  return {
    id: o.id, titre: o.intitule || "", entreprise: o.entreprise?.nom || "", lieu: v.lieu, dep: v.dep,
    contrat: o.typeContrat || "", contratLibelle: o.typeContratLibelle || "", duree: o.dureeTravailLibelleConverti || "",
    experience: o.experienceLibelle || "", salaire: o.salaire?.libelle || "", alternance: !!o.alternance,
    date: o.dateCreation || o.dateActualisation || "",
    url: lienSur(o.origineOffre?.urlOrigine) || `https://candidat.francetravail.fr/offres/recherche/detail/${encodeURIComponent(o.id)}`,
    texte: texteOffre(o),
  };
}

function compte(liste) {
  const n = new Map();
  for (const x of liste) if (x) n.set(x, (n.get(x) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]);
}

function marche(rs) {
  const xp = (o) => o.experienceExige === "D" ? "Débutant accepté" : /mois/i.test(o.experienceLibelle || "") ? "Moins d'un an" :
    (() => { const a = parseInt(o.experienceLibelle, 10); return !a ? "Non précisé" : a < 2 ? "1 an" : a < 5 ? "2 à 4 ans" : "5 ans et plus"; })();
  const sal = rs.map((o) => mensuel(o.salaire?.libelle)).filter(Boolean).sort((a, b) => a - b);
  const q = (p) => sal[Math.min(sal.length - 1, Math.floor(p * (sal.length - 1)))];
  return {
    n: rs.length,
    contrats: compte(rs.map((o) => o.typeContrat === "MIS" ? "Intérim" : o.typeContrat === "SAI" ? "Saisonnier" : o.typeContrat)).slice(0, 6),
    tempsPlein: rs.filter((o) => /plein/i.test(o.dureeTravailLibelleConverti || "")).length,
    alternance: rs.filter((o) => o.alternance).length,
    experience: compte(rs.map(xp)),
    competences: compte(rs.flatMap((o) => (o.competences || []).map((c) => c.libelle))).slice(0, 14),
    qualites: compte(rs.flatMap((o) => (o.qualitesProfessionnelles || []).map((c) => c.libelle))).slice(0, 8),
    formations: compte(rs.flatMap((o) => (o.formations || []).map((f) => f.niveauLibelle))).slice(0, 5),
    permis: compte(rs.flatMap((o) => (o.permis || []).map((p) => p.libelle))).slice(0, 4),
    villes: compte(rs.map((o) => ville(o).lieu)).slice(0, 8),
    salaires: sal.length >= 5 ? { n: sal.length, bas: q(0.25), median: q(0.5), haut: q(0.75) } : { n: sal.length },
  };
}

async function main() {
  const { metiers } = JSON.parse(await readFile(path.join(RACINE, "donnees", "rome-metiers.json"), "utf8"));
  const cle = essai ? "essai" : await jeton();
  if (!cle) { console.log("FT_CLIENT_ID / FT_CLIENT_SECRET absents : rien à faire."); return; }
  await mkdir(sortie, { recursive: true });
  const maj = new Date().toISOString(), index = { maj, source: "France Travail, API Offres d'emploi v2", metiers: {} };
  let ok = 0, ko = 0;
  for (const m of metiers) {
    try {
      const { resultats, total } = await chercher(m.code, cle);
      const tri = [...resultats].sort((a, b) => String(b.dateCreation).localeCompare(String(a.dateCreation)));
      const fiche = { code: m.code, nom: m.nom, maj, total, offres: tri.slice(0, GARDEES).map(offre), marche: marche(resultats) };
      await writeFile(path.join(sortie, `${m.code}.json`), JSON.stringify(fiche));
      index.metiers[m.code] = total; ok++;
    } catch (err) { console.error(String(err.message || err)); ko++; }
    if (!essai) await dormir(PAUSE);
  }
  await writeFile(path.join(sortie, "index.json"), JSON.stringify(index));
  console.log(`${ok} métiers à jour, ${ko} en échec.`);
  if (!ok) process.exit(1);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
