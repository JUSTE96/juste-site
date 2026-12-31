// Atelier collectif : une séance (l'offre à travailler) et un bilan (les statuts d'une personne) tiennent dans un lien.
// Tout est placé après le « # » de l'adresse : cette partie n'est jamais envoyée au serveur qui sert la page.
// Un bilan ne contient ni le CV, ni une ligne du CV : seulement les demandes de l'offre et leur statut.
import { profilCible } from "./profil-cible.mjs";
import { lireAdresse } from "./liens-offres.mjs";

/** L'adresse d'un lien à transmettre. Dans l'application mobile, les pages sont à « localhost » : ce lien ne s'ouvrirait chez personne d'autre. */
export const adresseATransmettre = (page, ici = location) => new URL(page, /^https?:$/.test(ici.protocol) && ici.hostname !== "localhost" ? ici.href : "https://justecv.fr/").href;
export const MAX_OFFRE = 12000, MAX_NOM = 60, MAX_LIGNES = 40;
const MAX_OCTETS = 60000;
const STATUTS = { presente: "p", partielle: "m", absente: "a", confirmer: "c" }, DE_STATUT = Object.fromEntries(Object.entries(STATUTS).map(([k, v]) => [v, k]));
const NIVEAUX = { obligatoire: "o", souhaitee: "s", atout: "u" }, DE_NIVEAU = Object.fromEntries(Object.entries(NIVEAUX).map(([k, v]) => [v, k]));

/* ---------- texte <-> morceau d'adresse ---------- */
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function lireFlux(flux, max) {
  const r = flux.getReader(), morceaux = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read(); if (done) break;
    // Un lien fabriqué pour gonfler sans fin est abandonné avant de remplir la mémoire.
    n += value.length; if (n > max) { r.cancel().catch(() => {}); throw new Error("trop long"); }
    morceaux.push(value);
  }
  const u = new Uint8Array(n); let i = 0; for (const m of morceaux) { u.set(m, i); i += m.length; } return u;
}
export async function emballer(objet) {
  const u = new TextEncoder().encode(JSON.stringify(objet));
  if (typeof CompressionStream === "undefined") return "j" + b64(u);
  return "z" + b64(await lireFlux(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate-raw")), MAX_OCTETS));
}
export async function deballer(code) {
  const c = String(code || "").trim();
  if (!/^[zj][A-Za-z0-9_-]{8,40000}$/.test(c)) throw new Error("illisible");
  let u = deB64(c.slice(1));
  if (c[0] === "z") {
    if (typeof DecompressionStream === "undefined") throw new Error("navigateur");
    u = await lireFlux(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw")), MAX_OCTETS);
  }
  const o = JSON.parse(new TextDecoder().decode(u));
  if (!o || typeof o !== "object" || o.v !== 1) throw new Error("illisible");
  return o;
}

/* ---------- la séance ---------- */
// Le nom s'affiche chez les participants : une ligne, sans adresse web ni adresse e-mail, pour qu'un lien ne serve pas à autre chose.
export const nomPropre = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\b(https?:\/\/|www\.)\S*/gi, "").replace(/\S+@\S+/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_NOM);

export const seance = (nom, offre) => emballer({ v: 1, t: "s", n: nomPropre(nom), o: String(offre).trim().slice(0, MAX_OFFRE) });
export async function lireSeance(code) {
  const o = await deballer(code); if (o.t !== "s" || typeof o.o !== "string" || o.o.trim().length < 40) throw new Error("illisible");
  return { nom: nomPropre(o.n), offre: o.o.slice(0, MAX_OFFRE) };
}

/* ---------- une offre, partagée par quelqu'un ou envoyée depuis sa page ---------- */
// Le lien porte l'annonce et l'adresse de la page d'origine, jamais un CV. L'adresse est relue à l'arrivée : https seulement, et le site est nommé
// d'après son domaine. Un nom écrit dans le lien ne peut donc pas faire passer une page pour une autre.
const ligne = (s, max) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const annonce = ({ texte, lien = "", poste = "", entreprise = "", lieu = "" }) => emballer({ v: 1, t: "o", o: String(texte).trim().slice(0, MAX_OFFRE), l: lireAdresse(lien)?.url || "", i: ligne(poste, 140), e: ligne(entreprise, 120), w: ligne(lieu, 80) });
export async function lireAnnonce(code) {
  const o = await deballer(code); if (o.t !== "o" || typeof o.o !== "string" || o.o.trim().length < 40) throw new Error("illisible");
  return { texte: o.o.slice(0, MAX_OFFRE), lien: lireAdresse(o.l)?.url || "", poste: ligne(o.i, 140), entreprise: ligne(o.e, 120), lieu: ligne(o.w, 80) };
}

/**
 * L'offre réduite à son intitulé et à ses demandes, pour un QR code qui se scanne au fond de la salle.
 * Rend null si l'outil n'y relit pas exactement les mêmes demandes, au même niveau : mieux vaut alors le lien complet.
 */
export function offreCourte(offre) {
  const p = profilCible(offre); if (p.exigences.length < 3) return null;
  const groupe = (n) => p.exigences.filter((e) => e.niveau === n).map((e) => `- ${e.texte}`);
  const blocs = [["Indispensable", groupe("obligatoire")], ["Souhaité", groupe("souhaitee")], ["Un plus", groupe("atout")]].filter(([, l]) => l.length);
  const court = `${p.intitule}\n\nProfil recherché\n` + blocs.map(([t, l]) => `\n${t}\n${l.join("\n")}`).join("\n") + "\n";
  const cle = (x) => x.exigences.map((e) => `${e.niveau}|${e.texte}`).sort().join("\n"), q = profilCible(court);
  return cle(q) === cle(p) && court.length < offre.length ? court : null;
}

/* ---------- le bilan ---------- */
/** @param r résultat de ecart() ; prénom facultatif. Ni preuve, ni note, ni texte du CV. */
export const bilan = (prenom, intitule, r) => emballer({ v: 1, t: "b", n: nomPropre(prenom), i: String(intitule || "").slice(0, 120), s: r.score?.score ?? null,
  l: r.correspondances.slice(0, MAX_LIGNES).map((c) => [STATUTS[c.horsScore ? "confirmer" : c.statut] + (c.dit ? "*" : ""), NIVEAUX[c.niveau] || "s", c.texte.slice(0, 240)]) });
export async function lireBilan(code) {
  const o = await deballer(code); if (o.t !== "b" || !Array.isArray(o.l) || !o.l.length) throw new Error("illisible");
  const lignes = o.l.slice(0, MAX_LIGNES).map((l) => ({ statut: DE_STATUT[String(l?.[0] || "")[0]], dit: String(l?.[0] || "")[1] === "*", niveau: DE_NIVEAU[l?.[1]] || "souhaitee", texte: String(l?.[2] || "").slice(0, 240) })).filter((l) => l.statut && l.texte);
  if (!lignes.length) throw new Error("illisible");
  return { nom: nomPropre(o.n), intitule: String(o.i || "").slice(0, 120), score: Number.isInteger(o.s) && o.s >= 0 && o.s <= 100 ? o.s : null, lignes };
}

/** Tous les codes de bilan présents dans un texte collé (messages, liens, un ou plusieurs par ligne), sans doublon. */
export const codesBilan = (texte) => [...new Set([...String(texte || "").matchAll(/#bilan=([zj][A-Za-z0-9_-]{8,})/g)].map((m) => m[1]))];

/**
 * Les bilans d'un groupe, demande par demande, de la plus absente à la plus présente.
 * Seuls les bilans faits sur la même offre se comparent : on garde l'offre la plus fréquente, les autres sont comptés à part.
 */
export function rassembler(bilans) {
  const cle = (b) => b.lignes.map((l) => l.texte).sort().join("\n"), par = new Map();
  for (const b of bilans) { const k = cle(b); par.set(k, [...(par.get(k) || []), b]); }
  const groupe = [...par.values()].sort((a, b) => b.length - a.length)[0] || [], n = groupe.length;
  const lignes = (groupe[0]?.lignes || []).map(({ texte, niveau }) => {
    const c = { presente: 0, partielle: 0, absente: 0, confirmer: 0 }; for (const b of groupe) { const l = b.lignes.find((x) => x.texte === texte); if (l) c[l.statut]++; }
    const poids = { obligatoire: 3, souhaitee: 2, atout: 1 }[niveau];
    return { texte, niveau, ...c, n, manque: (c.absente + c.partielle / 2) / n, priorite: ((c.absente + c.partielle / 2) / n) * poids };
  }).sort((a, b) => b.priorite - a.priorite);
  const scores = groupe.map((b) => b.score).filter((x) => x !== null).sort((a, b) => a - b), m = scores.length >> 1;
  return { intitule: groupe[0]?.intitule || "", groupe, autres: bilans.length - n, lignes, mediane: scores.length ? (scores.length % 2 ? scores[m] : Math.round((scores[m - 1] + scores[m]) / 2)) : null };
}
