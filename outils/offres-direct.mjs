#!/usr/bin/env node
// Offres du moment, métier par métier, depuis l'API publique « Offres d'emploi v2 » de France Travail.
//
//   FT_CLIENT_ID=… FT_CLIENT_SECRET=… node outils/offres-direct.mjs DOSSIER_DE_SORTIE
//     --precedent DOSSIER   la dernière publication : un métier en échec y reprend sa dernière version valide, avec sa vraie date
//     --essai DOSSIER       réponses enregistrées, sans réseau (réponse manquante = collecte en échec)
//   node outils/offres-direct.mjs --verifier DOSSIER   (code 1 si l'index et les fichiers ne concordent pas)
//
// Écrit DOSSIER/<CODE ROME>.json (les offres les plus récentes et ce qu'elles demandent) et DOSSIER/index.json, où chaque métier est :
//   a-jour         relevé à ce passage ; total 0 veut dire zéro offre confirmé par France Travail
//   repris         relevé en échec, dernière version valide gardée telle quelle : `maj` est la date du vrai relevé
//   indisponible   relevé en échec et rien de valide depuis moins de FRAICHEUR_H heures : pas de fichier
// Le dossier n'apparaît qu'une fois complet et vérifié : une collecte interrompue ne laisse rien à publier.
// Les identifiants se demandent sur francetravail.io (application « Offres d'emploi v2 ») : depuis l'automne 2026, l'accès semble accordé sur demande.
// Ils ne vont jamais dans le site : le script tourne dans GitHub Actions et publie des fichiers JSON publics.
// Aucune donnée de candidat ici : uniquement des annonces publiques, reprises telles quelles.

import { readFile, writeFile, mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const option = (nom) => (process.argv.includes(nom) ? process.argv[process.argv.indexOf(nom) + 1] : null);
const essai = option("--essai"), precedent = option("--precedent"), aVerifier = option("--verifier");
const sortie = aVerifier || process.argv[2];
if (!sortie || sortie.startsWith("--")) { console.error("Usage : node outils/offres-direct.mjs DOSSIER_DE_SORTIE [--precedent DOSSIER] [--essai DOSSIER] | --verifier DOSSIER"); process.exit(2); }

const GARDEES = 24;          // offres détaillées par métier (les plus récentes)
const ECHANTILLON = 150;     // offres lues pour mesurer ce que le marché demande (le maximum d'un appel)
const TEXTE_MAX = 3500;      // texte de l'annonce gardé pour l'atelier
const PAUSE = 260;           // ms entre deux appels (l'API limite le débit)
const ATTENTE = 20000;       // ms au plus pour une réponse
const DUREE_MAX = 18 * 6e4;  // ms : au-delà, on cesse de lire et on publie ce qui est prêt (le travail est coupé à 25 minutes)
const FRAICHEUR_H = 72;      // heures : âge maximal d'une version reprise (même limite dans offres.js)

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
    return JSON.parse(await readFile(path.join(essai, `${code}.json`), "utf8"));
  }
  const url = `https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search?codeROME=${code}&range=0-${ECHANTILLON - 1}&sort=1`;
  let refus = "";
  for (let essaiN = 0; essaiN < 4; essaiN++) {
    let r;
    try { r = await fetch(url, { headers: { Authorization: `Bearer ${cle}`, Accept: "application/json" }, signal: AbortSignal.timeout(ATTENTE) }); }
    catch (e) { refus = `réseau (${e.name})`; await dormir(1500 * (essaiN + 1)); continue; }
    if (r.status === 204) return { resultats: [], total: 0 };    // zéro offre, dit par France Travail
    if (r.status === 429 || r.status >= 500) { refus = r.status; await dormir(1500 * (essaiN + 1)); continue; }
    if (!r.ok) throw new Error(`réponse ${r.status}`);
    const plage = r.headers.get("content-range") || "";          // « offres 0-149/2345 »
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j?.resultats)) throw new Error("réponse illisible");      // surtout pas « zéro offre »
    return { resultats: j.resultats, total: Math.max(Number(plage.split("/")[1]) || 0, j.resultats.length) };
  }
  throw new Error(`quatre essais sans réponse, dernier refus : ${refus}`);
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

/** Ce qui cloche dans le fichier d'un métier, ou une chaîne vide. Zéro offre n'est admis que confirmé : total 0 et liste vide. */
function defaut(f, code, limite = FRAICHEUR_H) {
  if (!f || typeof f !== "object" || f.code !== code) return "ce n'est pas le fichier de ce métier";
  const age = Date.now() - Date.parse(f.maj);
  if (!(age > -6e5)) return "date de relevé absente ou future";
  if (age > limite * 36e5) return `relevé du ${f.maj}, plus de ${limite} h`;
  if (!Array.isArray(f.offres) || f.offres.length > GARDEES || f.offres.some((o) => !o?.id || !o.titre)) return "liste d'offres invalide";
  if (!Number.isInteger(f.total) || f.total < f.offres.length || (f.total > 0) !== (f.offres.length > 0)) return "le total ne va pas avec la liste";
  if (f.offres.length + (f.ecartees || 0) < Math.min(f.total, GARDEES)) return `liste tronquée, ${f.offres.length} offres sur ${f.total}`;
  return f.marche && typeof f.marche === "object" ? "" : "mesures absentes";
}

async function relever(m, cle) {
  const { resultats, total } = await chercher(m.code, cle);
  const bons = resultats.filter((o) => o?.id && o.intitule);     // une annonce abîmée ne fait pas perdre les autres
  const tri = [...bons].sort((a, b) => String(b.dateCreation).localeCompare(String(a.dateCreation)));
  const ecartees = resultats.length - bons.length;
  const fiche = { code: m.code, nom: m.nom, maj: new Date().toISOString(), total, ...(ecartees && { ecartees }), offres: tri.slice(0, GARDEES).map(offre), marche: marche(bons) };
  const d = defaut(fiche, m.code);
  if (d) throw new Error(d);
  return fiche;
}

/** La dernière version valide et assez récente d'un métier, sans y toucher ; null s'il n'y en a pas. */
async function reprendre(code) {
  if (!precedent) return null;
  let fiche;
  try { fiche = JSON.parse(await readFile(path.join(precedent, `${code}.json`), "utf8")); }
  catch (e) { console.error(`${code} : pas de version à reprendre (${e.code === "ENOENT" ? "aucun fichier" : "fichier illisible"})`); return null; }
  const d = defaut(fiche, code);
  if (d) console.error(`${code} : version précédente écartée, ${d}`);
  return d ? null : fiche;
}

/** Les désaccords entre l'index, les fichiers et la liste des métiers. Aucun = le dossier peut être publié. */
async function verifier(dossier, metiers) {
  const lire = async (f) => { try { return JSON.parse(await readFile(path.join(dossier, f), "utf8")); } catch { return null; } };
  const index = await lire("index.json"), l = [];
  if (!index?.metiers || !Date.parse(index.maj)) return ["index.json absent ou illisible"];
  const prevus = new Set(metiers.map((m) => m.code)), fichiers = new Set((await readdir(dossier)).filter((f) => f !== "index.json"));
  for (const code of Object.keys(index.metiers)) if (!prevus.has(code)) l.push(`${code} : métier inconnu dans l'index`);
  for (const code of prevus) {
    const e = index.metiers[code], present = fichiers.delete(`${code}.json`);
    if (e?.etat === "indisponible") { if (present) l.push(`${code} : dit indisponible, mais un fichier existe`); continue; }
    if (e?.etat !== "a-jour" && e?.etat !== "repris") { l.push(`${code} : absent de l'index`); continue; }
    const f = await lire(`${code}.json`), d = defaut(f, code, FRAICHEUR_H + 2);   // 2 h de marge : la limite a pu être atteinte pendant la collecte
    if (d) l.push(`${code} : ${d}`);
    else if (f.maj !== e.maj || f.total !== e.total) l.push(`${code} : l'index et le fichier ne viennent pas du même relevé`);
  }
  for (const f of fichiers) l.push(`${f} : fichier inconnu de l'index`);
  return l;
}

/** Le dossier de sortie sera remplacé : on refuse d'effacer autre chose qu'une ancienne sortie. */
async function verifierSortie() {
  const l = await readdir(sortie).catch((e) => { if (e.code === "ENOENT") return []; throw e; });
  const autre = l.find((f) => !/^([A-N]\d{4}|index)\.json$/.test(f));
  if (autre) throw new Error(`${sortie} contient autre chose que des offres (${autre}) : choisissez un autre dossier.`);
}

async function main() {
  const { metiers } = JSON.parse(await readFile(path.join(RACINE, "donnees", "rome-metiers.json"), "utf8"));
  if (aVerifier) {
    const l = await verifier(aVerifier, metiers);
    if (l.length) throw new Error(`${l.join("\n")}\nDossier incohérent : rien ne doit être publié.`);
    console.log(`Index et fichiers concordent (${metiers.length} métiers).`); return;
  }
  const cle = essai ? "essai" : await jeton();
  if (!cle) { console.log("FT_CLIENT_ID / FT_CLIENT_SECRET absents : rien à faire."); return; }
  const travail = `${sortie}.en-cours`, bilan = { "a-jour": 0, repris: 0, indisponible: 0 };
  const index = { maj: "", source: "France Travail, API Offres d'emploi v2", fraicheurHeures: FRAICHEUR_H, metiers: {} };
  const fin = Date.now() + DUREE_MAX;
  await verifierSortie();
  await rm(travail, { recursive: true, force: true }); await mkdir(travail, { recursive: true });
  for (const m of metiers) {
    let fiche, etat = "a-jour";
    try { if (Date.now() > fin) throw new Error("temps de collecte écoulé"); fiche = await relever(m, cle); }
    catch (err) { console.error(`${m.code} : ${err.message || err}`); fiche = await reprendre(m.code); etat = fiche ? "repris" : "indisponible"; }
    if (fiche) await writeFile(path.join(travail, `${m.code}.json`), JSON.stringify(fiche));
    index.metiers[m.code] = fiche ? { etat, total: fiche.total, maj: fiche.maj } : { etat };
    bilan[etat]++;
    if (!essai && Date.now() < fin) await dormir(PAUSE);
  }
  console.log(`${bilan["a-jour"]} métiers à jour, ${bilan.repris} repris de la publication précédente, ${bilan.indisponible} indisponibles.`);
  if (!bilan["a-jour"]) throw new Error("Aucun relevé réussi : rien à publier, la dernière publication reste en place.");
  index.maj = new Date().toISOString();
  await writeFile(path.join(travail, "index.json"), JSON.stringify(index));
  const l = await verifier(travail, metiers);
  if (l.length) throw new Error(l.join("\n"));
  await rm(sortie, { recursive: true, force: true });
  await rename(travail, sortie);                                 // le dossier attendu n'apparaît qu'ici, entier
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
