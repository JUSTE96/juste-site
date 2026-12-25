// Comparer plusieurs offres avec un seul CV : même mesure que l'atelier, puis un ordre et ses raisons.
//   mesurerOffre()   une offre face au CV : score, critères exigés absents, point qui compte le plus
//   classer()        l'ordre conseillé ; un critère exigé absent fait passer l'offre après les autres
//   manquesCommuns() ce que plusieurs offres demandent et que le CV ne montre pas
import { profilCible, ecart } from "./profil-cible.mjs";
import { offerSignals } from "./offer-signals.mjs";
import { gains } from "./approfondir.mjs";
import { idees, enrichir, vues } from "./mots.mjs";
import { sansFormule } from "./bases.mjs";

export const MAX_OFFRES = 8, MAX_TEXTE = 15000;
export const VERDICTS = {
  bonne: "Bonne base",
  renforcer: "À renforcer",
  verrou: "Critère exigé absent",
  loin: "Loin de votre CV",
  illisible: "Trop peu de demandes lues",
};
const RANG = Object.keys(VERDICTS);
/** Une demande comme on la citerait : sans « exigé », « serait un plus », ni point final. */
export const nette = (t) => sansFormule(String(t || "").trim()).replace(/[\s.;,]+$/, "");

export function mesurerOffre(offre, cv) {
  const profil = profilCible(offre), r = ecart(profil, cv), s = r.score, cs = r.correspondances;
  const comptes = cs.filter((c) => !c.horsScore), manques = comptes.filter((c) => c.statut !== "presente");
  const verrous = comptes.filter((c) => c.eliminatoire && c.statut === "absente"), presque = comptes.filter((c) => c.eliminatoire && c.statut === "partielle");
  const g = gains(r);
  // Un critère exigé absent ne se rattrape pas par une ligne mieux écrite : le « point qui compte le plus » est ailleurs.
  const levier = manques.filter((c) => !verrous.includes(c)).map((c) => ({ texte: nette(c.texte), statut: c.statut, gain: g.get(c.id)?.gain || 0 })).filter((x) => x.gain > 0).sort((a, b) => b.gain - a.gain)[0] || null;
  const verdict = !s ? "illisible" : s.score < 40 ? "loin" : verrous.length ? "verrou" : s.score >= 65 ? "bonne" : "renforcer";
  return {
    intitule: profil.intitule, contrat: profil.contrat, demandes: comptes.length, score: s ? s.score : null, detail: s, verdict,
    verrous: verrous.map((c) => nette(c.texte)), presque: presque.map((c) => nette(c.texte)), levier, manques, correspondances: cs,
    confirmer: cs.filter((c) => c.horsScore).length,
    // Peu de demandes : chaque point pèse lourd, l'écart avec une offre détaillée ne veut pas dire grand-chose.
    fragile: !!s && s.total < 5,
    alertes: offerSignals(offre).items.filter((i) => i.tone === "alerte").map((i) => i.titre),
  };
}

/** Du plus indiqué au moins indiqué. `liste` : [{ id, m }] où m vient de mesurerOffre(). */
export const classer = (liste) => [...liste].sort((a, b) => RANG.indexOf(a.m.verdict) - RANG.indexOf(b.m.verdict) || (b.m.score ?? -1) - (a.m.score ?? -1));
/** Deux premières offres trop proches pour que la mesure les départage. */
export const coudeACoude = (ordre) => ordre.length > 1 && ordre[0].m.verdict === ordre[1].m.verdict && ordre[0].m.score !== null && ordre[0].m.score - ordre[1].m.score <= 5;

const SIMPLES = new Set(["permis", "langue"]);
function memeDemande(a, b) {
  const la = idees(nette(a.texte)), lb = idees(nette(b.texte)); if (!la.length || !lb.length) return false;
  const x = vues(la, enrichir(nette(b.texte))) / la.length, y = vues(lb, enrichir(nette(a.texte))) / lb.length;
  // « Permis B » et « Permis B et véhicule » : la même démarche. Ailleurs, les deux textes doivent se recouvrir.
  return a.categorie === b.categorie && SIMPLES.has(a.categorie) ? Math.max(x, y) === 1 : Math.min(x, y) >= 0.6;
}
/** [{ texte, offres: [id…], exige }] : les demandes non couvertes qui reviennent dans deux offres ou plus. */
export function manquesCommuns(liste, max = 4) {
  const groupes = [];
  for (const { id, m } of liste) for (const c of m.manques) {
    const g = groupes.find((x) => x.membres.some((y) => memeDemande(y, c)));
    if (g) { g.membres.push(c); g.offres.add(id); } else groupes.push({ membres: [c], offres: new Set([id]) });
  }
  return groupes.filter((g) => g.offres.size > 1).map((g) => ({
    texte: g.membres.map((c) => nette(c.texte)).sort((a, b) => a.length - b.length)[0], offres: [...g.offres],
    exige: g.membres.some((c) => c.eliminatoire), enPartie: g.membres.every((c) => c.statut === "partielle"),
  })).sort((a, b) => b.offres.length - a.offres.length || b.exige - a.exige).slice(0, max);
}
