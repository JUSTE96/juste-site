// Comparer plusieurs offres avec un seul CV : même mesure que l'atelier, puis un ordre et ses raisons.
//   mesurerOffre()   une offre face au CV : score, critères exigés absents, point qui compte le plus
//   Un critère exigé que le CV ne cite pas est « à confirmer » : le silence du CV n'est pas une réponse.
//   classer()        l'ordre conseillé ; un critère exigé non obtenu fait passer l'offre après les autres
//   manquesCommuns() ce que plusieurs offres demandent et que le CV ne montre pas
import { profilCible, ecart } from "./profil-cible.mjs";
import { matchScore, WEIGHTS, CREDIT, ELIMINATORY_CAP } from "./match-score.mjs";
import { offerSignals } from "./offer-signals.mjs";
import { gains } from "./approfondir.mjs";
import { idees, enrichir, vues, fold } from "./mots.mjs";
import { sansFormule } from "./bases.mjs";

export const MAX_OFFRES = 8, MAX_TEXTE = 15000;
export const VERDICTS = {
  bonne: "Bonne base",
  renforcer: "À renforcer",
  confirmer: "À confirmer",
  verrou: "Critère exigé non obtenu",
  loin: "Loin de votre CV",
  illisible: "Trop peu de demandes lues",
};
const BONNE = 65, LOIN = 40;
/** Une demande comme on la citerait : sans « exigé », « serait un plus », ni point final. */
export const nette = (t) => sansFormule(String(t || "").trim()).replace(/[\s.;,]+$/, "");

const ARTICLE = /^(le |la |l |un |une |votre |etre )+/;
// Volontairement strict : un « non » ne déborde pas sur une autre demande.
const cleTexte = (t) => fold(nette(t)).replace(/[^a-z0-9]+/g, " ").trim().replace(ARTICLE, "").replace(/\bpermis de conduire\b/, "permis");

// Les vraies annonces écrivent des phrases : « Le permis B est indispensable pour les tournées ». On en tire l'intitulé, sans rien ajouter.
const PERMIS = /permis(?: de conduire)?(?: \(?cat[ée]gorie)? ((?:[A-E][1E]{0,2})(?:(?:, | et )[A-E][1E]{0,2}(?![\p{L}\d]))*)(?![\p{L}\d'’]| jour)/iu;
const INTITULE = /^(?:caces|cap|bep|bp|bts|but|dut|deust|licence|master|doctorat|bac|baccalauréat|diplôme|titre|brevet|certificat|certification|habilitations?|attestation|agrément|carte|cqp|de|deas|dees|deaes|afgsu|pse ?\d|sst|aipr|certiphyto|fimo|fco|bafa|bpjeps|inscription|autorisation)(?![\p{L}])/iu;
const sansParenthese = (t) => nette(t).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
const permisDe = (t) => { const m = PERMIS.exec(sansParenthese(t)); return m && m[1] === m[1].replace(/[a-e]/g, (x) => x.toUpperCase()).replace(/ ET /g, " et ") ? m[1] : ""; };
/** La ligne proposée après un « oui » : l'intitulé seul, ou rien quand l'annonce laisse un choix. La personne la corrige avant qu'elle entre dans son CV. */
export function ligneProposee(texte) {
  const p = permisDe(texte); if (p) return `Permis ${p}`;
  const t = sansParenthese(texte).replace(/^(?:vous êtes |tu es |être |une? )?titulaires? (?:du |de la |de l['’]|d['’]une? |des |de )/iu, "").replace(/^(?:le |la |l['’]|une? )/iu, "")
    .replace(/[\s,]+(?:en cours de validit[ée]|[àa] jour|valide|obligatoire|exig[ée]e?s?|indispensable|imp[ée]rati(?:f|ve)|requise?s?|n[ée]cessaires?)(?![\p{L}]).*$/iu, "").trim();
  if (t.length < 3 || t.length > 70 || !INTITULE.test(t) || /[,:;?!/]/.test(t) || /(?<![\p{L}])(?:ou|équivalente?s?|vous|tu|votre|ton|minimum|sont|est|doit|être|\+ ?\d)(?![\p{L}])/iu.test(t)) return "";
  return t.replace(/^./u, (x) => x.toUpperCase());
}
const CONDITION = /\b(depuis|ans?|annees?|mois|minimum|moins|plus|vehicule|voiture|boite|probatoire|remorque|casier|valid\w*)\b/;
/** La clé d'une demande. Un permis demandé sans autre condition a la même clé dans toutes les annonces ; « depuis 3 ans » ou « et un véhicule » restent à part. */
export const cleDe = (t) => { const p = permisDe(t); return p.length === 1 && !CONDITION.test(fold(sansParenthese(t)).replace(/vehicule leger/, "").replace(/en cours de validite/, "")) ? `permis ${p.toLowerCase()}` : cleTexte(t); };

/**
 * La mesure qui sert à ranger. Ce que l'annonce dit facultatif (« apprécié », « souhaité ») peut faire monter une offre, jamais la faire reculer.
 * Le pourcentage affiché, lui, reste celui de l'atelier : toutes les demandes, 3 / 2 / 1.
 */
function pourClasser(cs, detail) {
  if (!detail) return null;
  const l = cs.filter((c) => !c.horsScore); let g = 0, t = 0;
  const compter = (c) => { g += WEIGHTS[c.niveau] * CREDIT[c.statut]; t += WEIGHTS[c.niveau]; };
  l.filter((c) => !c.facultatif || c.statut === "presente").forEach(compter);
  for (const c of l) if (c.facultatif && c.statut === "partielle" && (!t || g / t < CREDIT.partielle)) compter(c);
  const brut = t ? Math.round((g / t) * 100) : 0;
  return l.some((c) => c.eliminatoire && c.statut === "absente") ? Math.min(brut, ELIMINATORY_CAP) : brut;
}

/** `non` : les demandes exigées pour lesquelles la personne a répondu qu'elle ne l'a pas (clés de cleDe). */
export function mesurerOffre(offre, cv, non = []) {
  const profil = profilCible(offre), r = ecart(profil, cv), s = r.score, cs = r.correspondances;
  const comptes = cs.filter((c) => !c.horsScore), manques = comptes.filter((c) => c.statut !== "presente");
  // Sans précision du moteur, le doute profite à la personne : on pose la question.
  const muet = (c) => (c.absence || "muet") === "muet", absents = comptes.filter((c) => c.eliminatoire && c.statut === "absente"), refus = new Set(non);
  // Un « non » vaut aussi là où le même titre n'est qu'un atout : on ne propose plus de l'écrire.
  const dite = (c) => c.statut === "absente" && refus.has(cleDe(c.texte));
  // Le CV n'en dit rien et la personne n'a pas répondu : c'est une question, pas un manque.
  const questions = absents.filter((c) => muet(c) && !refus.has(cleDe(c.texte))), verrous = absents.filter((c) => !questions.includes(c)), presque = comptes.filter((c) => c.eliminatoire && c.statut === "partielle");
  // Ce que donnerait la même mesure si chaque question recevait un « oui » écrit dans le CV.
  const supposees = questions.length ? cs.map((c) => (questions.includes(c) ? { ...c, statut: "presente" } : c)) : cs, si = questions.length && s ? matchScore(supposees) : s;
  const g = gains({ score: si, correspondances: supposees });
  // Un critère exigé absent ne se rattrape pas par une ligne mieux écrite : il a sa propre question, et le « point qui compte le plus » est ailleurs.
  const levier = manques.filter((c) => !absents.includes(c) && !dite(c)).map((c) => ({ texte: nette(c.texte), statut: c.statut, gain: g.get(c.id)?.gain || 0 })).filter((x) => x.gain > 0).sort((a, b) => b.gain - a.gain)[0] || null;
  const classement = pourClasser(supposees, si), classementSans = pourClasser(cs, s);
  const verdict = !s ? "illisible" : classement < LOIN ? "loin" : verrous.length ? "verrou" : questions.length ? "confirmer" : classementSans >= BONNE ? "bonne" : "renforcer";
  return {
    intitule: profil.intitule, contrat: profil.contrat, demandes: comptes.length, score: s ? s.score : null, detail: s, verdict,
    // `potentiel` : le pourcentage si la réponse aux questions est oui. Sans question, c'est le score.
    // `classement` : la même chose sans ce qui est facultatif et absent du CV ; c'est lui qui donne l'ordre.
    potentiel: s ? si.score : null, classement, classementSans, atouts: comptes.filter((c) => c.facultatif && c.statut === "presente").length, questions: questions.map((c) => ({ cle: cleDe(c.texte), texte: nette(c.texte), ligne: ligneProposee(c.texte) })),
    verrous: verrous.map((c) => ({ cle: cleDe(c.texte), texte: nette(c.texte), pourquoi: muet(c) ? "reponse" : c.absence, note: c.note })), presque: presque.map((c) => nette(c.texte)), levier, manques, dites: manques.filter(dite).map((c) => cleDe(c.texte)), correspondances: cs,
    confirmer: cs.filter((c) => c.horsScore).length,
    // Peu de demandes : chaque point pèse lourd, l'écart avec une offre détaillée ne veut pas dire grand-chose.
    fragile: !!s && s.total < 5,
    alertes: offerSignals(offre).items.filter((i) => i.tone === "alerte").map((i) => i.titre),
  };
}

// Une offre à confirmer passe après les offres prêtes. Elle passe devant celles à renforcer si un « oui » en ferait une bonne base.
const rang = (m) => ({ bonne: 0, renforcer: 2, verrou: 4, loin: 5, illisible: 6 })[m.verdict] ?? (m.classement >= BONNE ? 1 : 3);
/** Du plus indiqué au moins indiqué. `liste` : [{ id, m }] où m vient de mesurerOffre(). */
export const classer = (liste) => [...liste].sort((a, b) => rang(a.m) - rang(b.m) || (b.m.classement ?? -1) - (a.m.classement ?? -1) || (b.m.classementSans ?? -1) - (a.m.classementSans ?? -1) || b.m.atouts - a.m.atouts);
/** Deux premières offres trop proches pour que la mesure les départage. */
export const coudeACoude = (ordre) => ordre.length > 1 && ordre[0].m.verdict !== "verrou" && ordre[0].m.verdict === ordre[1].m.verdict && ordre[0].m.score !== null && ordre[0].m.classement - ordre[1].m.classement <= 5;

const SIMPLES = new Set(["permis", "langue"]);
function memeDemande(a, b) {
  const la = idees(nette(a.texte)), lb = idees(nette(b.texte)); if (!la.length || !lb.length) return false;
  const x = vues(la, enrichir(nette(b.texte))) / la.length, y = vues(lb, enrichir(nette(a.texte))) / lb.length;
  // « Permis B » et « Permis B et véhicule » : la même démarche. Ailleurs, les deux textes doivent se recouvrir.
  return a.categorie === b.categorie && SIMPLES.has(a.categorie) ? Math.max(x, y) === 1 : Math.min(x, y) >= 0.6;
}
/** [{ texte, offres: [id…], exige }] (`exige` : combien l'exigent) : les demandes non couvertes qui reviennent dans deux offres ou plus. */
export function manquesCommuns(liste, max = 4) {
  const groupes = [];
  // Ce que la personne a dit ne pas avoir n'est plus une ligne à ajouter au CV.
  for (const { id, m } of liste) for (const c of m.manques) {
    const cle = cleDe(c.texte); if (m.dites.includes(cle) || m.verrous.some((v) => v.cle === cle)) continue;
    const g = groupes.find((x) => x.membres.some((y) => memeDemande(y, c)));
    const x = g || { membres: [], offres: new Set(), exige: new Set() }; if (!g) groupes.push(x);
    x.membres.push(c); x.offres.add(id); if (c.eliminatoire) x.exige.add(id);
  }
  return groupes.filter((g) => g.offres.size > 1).map((g) => ({
    texte: g.membres.map((c) => nette(c.texte)).sort((a, b) => a.length - b.length)[0], offres: [...g.offres],
    exige: g.exige.size, enPartie: g.membres.every((c) => c.statut === "partielle"),
  })).sort((a, b) => b.offres.length - a.offres.length || b.exige - a.exige).slice(0, max);
}
