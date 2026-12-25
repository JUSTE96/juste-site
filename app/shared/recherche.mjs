// Ce qui est écrit dans la recherche d'offres, contrôlé avant tout envoi.

/** Départements (01 à 95, 2A, 2B, 971 à 974, 976) et collectivités d'outre-mer. « 20 », « 96 », « 99 » n'existent pas. */
const CONNUS = new Set([...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, "0")).filter((c) => c !== "20"), "2A", "2B",
  "971", "972", "973", "974", "975", "976", "977", "978", "986", "987", "988"]);

/** « 54 », « 54000 », « 2a », « 1 » → le code du département. Rien d'écrit → "". Un code qui n'existe pas → null. */
export function codeDepartement(saisie) {
  const s = String(saisie || "").replace(/\s+/g, "").toUpperCase();
  if (!s) return "";
  let code = /^\d$/.test(s) ? "0" + s : s;
  if (/^\d{5}$/.test(s)) code = /^20[01]/.test(s) ? "2A" : /^20[26]/.test(s) ? "2B" : /^9[78]/.test(s) ? s.slice(0, 3) : s.slice(0, 2);
  return CONNUS.has(code) ? code : null;
}

/** « 20 », ou un code postal en 20 dont le département ne se déduit pas : c'est la Corse, à la personne de dire laquelle. */
export const corseAPreciser = (saisie) => codeDepartement(saisie) === null && /^20(\d{3})?$/.test(String(saisie).replace(/\s+/g, ""));

export const METIERS_MAX = 3;
/** Les métiers écrits, sans doublon. Aucun n'est retiré en silence : c'est à l'écran de dire qu'il y en a trop. */
export function metiersEcrits(saisie) {
  const vus = new Set();
  return String(saisie || "").split(",").map((t) => t.trim().replace(/\s+/g, " ")).filter((t) => t && !vus.has(t.toLowerCase()) && vus.add(t.toLowerCase()));
}
