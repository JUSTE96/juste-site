// Analyse approfondie de l'atelier : tout est compté sur le texte, rien n'est deviné ni ajouté au CV.
//   gains()        ce que rapporterait chaque point du plan, s'il est vrai et écrit (même calcul que le score)
//   lisibilite()   ce qu'un logiciel de tri et un recruteur pressé voient d'abord
//   motsOffre()    les mots qui reviennent dans l'offre et ceux que le CV ne contient pas
//   questions()    les questions d'entretien que l'offre et l'écart rendent probables
//   marcheCv()     ce que demandent les offres du moment pour ce métier, et ce que le CV en montre
import { matchScore } from "./match-score.mjs";
import { rubriqueCv } from "./lire-cv.mjs";
import { STOP, REMPLISSAGE, stem, enrichir, idees, vues } from "./mots.mjs";
import { repereMetier } from "./reperes.mjs";
import { citer, seRaconte, seMontre } from "./entretien.mjs";

const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VIDES = new Set(("les des une pour avec dans sur par aux est sont vous nous votre vos notre nos leur leurs ses son sa "
  + "qui que quoi dont ainsi afin selon entre chez sans sous plus tres bien etre avoir faire mettre etc cette ces cet "
  + "tout tous toute toutes autre autres poste postes offre offres profil missions mission entreprise societe equipe "
  + "recherche recherchons rejoindre candidat candidature date contrat temps heures salaire avantages lieu semaine mois "
  + "ans annee annees experience souhaitee souhaite exige exigee requis requise idealement minimum maximum niveau "
  + "h/f hf debutant accepte plein partiel cdi cdd interim").split(" "));
const mots = (s) => fold(s).split(/[^a-z0-9+#]+/).filter((w) => w.length >= 4 && !VIDES.has(w) && !/^\d+$/.test(w));
const racine = (w) => { const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };

/** Pour chaque point du plan : le score si ce seul point devenait « présent ». */
export function gains(r) {
  if (!r?.score) return new Map();
  const base = r.score.score, out = new Map();
  for (const c of r.correspondances) {
    if (c.statut === "presente") continue;
    const s = matchScore(r.correspondances.map((x) => (x.id === c.id ? { ...x, statut: "presente" } : x)));
    if (s) out.set(c.id, { apres: s.score, gain: s.score - base, plafond: !!s.eliminatoires });
  }
  return out;
}

// Le CV peut nommer ses rubriques autrement : « Mes jobs », « Ce que je sais faire », « Logiciels ».
const MEME = { experiences: "experience", savoir: "competences", qualites: "competences", permis: "permis" };

/** Points de lisibilité, chacun avec son constat chiffré. */
export function lisibilite(cv, profil) {
  const texte = String(cv || ""), lignes = texte.split("\n").map((l) => l.trim()).filter(Boolean);
  const nMots = texte.split(/\s+/).filter(Boolean).length;
  const points = [];
  const ok = (cle, bon, titre, detail) => points.push({ cle, ok: bon, titre, detail });

  const mail = /[\w.+-]+@[\w-]+\.[\w.]{2,}/.test(texte), tel = /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/.test(texte);
  ok("contact", mail && tel, "Coordonnées", mail && tel ? "E-mail et téléphone sont lisibles." :
    `${mail ? "" : "Pas d'adresse e-mail. "}${tel ? "" : "Pas de numéro de téléphone au format français. "}Le recruteur doit pouvoir vous joindre sans chercher.`);

  // Le même métier dit autrement compte : « Hôtesse de caisse » pour « Hôte de caisse », « Employée d'étage » pour « Valet de chambre ».
  const intitule = /^poste sans intitul/i.test(profil?.intitule || "") ? "" : String(profil?.intitule || ""), coeur = intitule.split(/\s*[,:(]|\s+à\s+(?=\p{Lu})/u)[0];
  const voulus = [...new Set([coeur, ...coeur.split(/\s*\/\s*/)])].filter((t) => t.trim().length > 3), haut = lignes.slice(0, 7).filter((l) => !rubriqueCv(l) && !/^(je|j['’]|en |passionn|motiv|apr[èe]s |fort|dipl[ôo]m)/i.test(l))
    // Une phrase d'accroche ne vaut titre que par son début : « Fleuriste depuis 2021, j'aime… ».
    .map((l) => (/\.$/.test(l) && l.length > 60 ? l.split(/,| depuis | avec /)[0] : l)).filter((l) => l.length <= 60 || !/\.$/.test(l)).flatMap((l) => l.split(/\s{3,}|\t|\s[-–|·]\s|,\s/)).filter((l) => /\p{L}{4}/u.test(l) && !/@|\d{2}[ .]\d{2}[ .]\d{2}|https?:/.test(l));
  const memeTitre = (t) => { const w = [...new Set(mots(t).map(racine))], l = idees(t), rome = repereMetier(t)?.rome; return haut.some((h) => { const m = mots(h).map(racine); return (w.length && w.filter((x) => m.includes(x)).length / w.length >= 0.6) || (l.length && l.every((g) => g[0][0] === "=") && vues(l, enrichir(h)) === l.length) || (rome && h.length < 70 && repereMetier(h)?.rome === rome); }); };
  if (voulus.length) { const bon = voulus.some(memeTitre); ok("titre", bon, "Titre du CV",
    bon ? `Le haut du CV annonce bien le métier de l'offre : « ${coeur} ».`
      : `Le haut du CV n'annonce pas « ${coeur} ». Si c'est le métier que vous visez et que vous l'avez exercé ou appris, écrivez-le en titre : c'est le premier mot que cherche un logiciel de tri.`); }

  const trouvees = new Set();
  for (const l of lignes) { const r = rubriqueCv(l)?.rub; if (r) trouvees.add(MEME[r] || r); }
  const manque = ["experience", "formation", "competences"].filter((k) => !trouvees.has(k));
  const NOMS = { experience: "Expérience", formation: "Formation", competences: "Compétences" };
  ok("rubriques", !manque.length, "Rubriques", !manque.length ? "Expérience, Formation et Compétences sont titrées."
    : `Pas de titre ${manque.map((k) => `« ${NOMS[k]} »`).join(manque.length > 2 ? ", " : " ni ").replace(/, (?=[^,]*$)/, " ni ")} repéré dans votre CV. Un logiciel de tri range le CV par rubriques : donnez un titre simple à chacune.`);

  const annees = (texte.match(/\b(19[6-9]\d|20[0-4]\d)\b/g) || []).length;
  ok("dates", annees >= 2, "Dates", annees >= 2 ? `${annees} dates repérées : le parcours se suit.` : "Presque aucune date : indiquez au moins l'année de début et de fin de chaque expérience et de chaque diplôme.");

  const chiffrees = lignes.filter((l) => {
    // Une date, un code postal, un âge ou un numéro de CACES ne sont pas un résultat.
    const sans = l.replace(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, "").replace(/\b\d{1,2}[/.](?:\d{1,2}[/.])?\d{2,4}\b|\b(?:19|20)\d{2}\b|\b\d{5}\b(?!\s*(?:€|euros?|pièces?|clients?|références?))|\(\d{2,3}\)|\b\d{2} ans\b(?=\s*(?:$|[,;·|-]))|\b[RHBN]\s?\d+\w*|\b(?:caces|cat[ée]gories?|cat\.?|ssiap|pse|psc|toeic|toefl|bac|windows|office|word|s7)\s*[-+]?\s?\d+\w*/gi, "");
    return /\d/.test(sans) && /(\d+\s?(%|€|k€|euros?|clients?|personnes?|patients?|lits?|colis|commandes?|ventes?|projets?|salariés?|collaborateurs?|heures?|h\b|jours?|semaines?|mois|m²|tonnes?|kg|appels?|dossiers?)|\d{2,})/i.test(sans);
  }).length;
  ok("chiffres", chiffrees >= 3, "Résultats chiffrés", chiffrees >= 3 ? `${chiffrees} lignes donnent un chiffre : volumes, effectifs, résultats.`
    : `${chiffrees ? `${chiffrees} ligne${chiffrees > 1 ? "s" : ""} avec un chiffre.` : "Aucune ligne ne donne un volume ou un résultat."} Un volume traité, une taille d'équipe ou un résultat vrai rend une ligne crédible.`);

  ok("longueur", nMots >= 150 && nMots <= 900, "Longueur", nMots < 150 ? `${nMots} mots : c'est court. Détaillez vos missions principales, avec ce que vous faisiez concrètement.`
    : nMots > 900 ? `${nMots} mots : au-delà de deux pages. Gardez le détail pour les expériences liées à l'offre.` : `${nMots} mots : une à deux pages, la bonne mesure.`);

  const longues = lignes.filter((l) => l.length > 260).length;
  ok("blocs", !longues, "Lecture en diagonale", !longues ? "Pas de paragraphe-bloc : les lignes se lisent d'un coup d'œil."
    : `${longues} paragraphe${longues > 1 ? "s" : ""} de plus de 260 caractères. Coupez en lignes courtes, une action par ligne.`);
  return points;
}

// Le décor d'une annonce : jours, heures, nombres, contrat, lieux. Les répéter dans un CV n'apprend rien au recruteur.
const DECOR = new Set(("lundi mardi mercredi jeudi vendredi samedi dimanche matin matins midi soir soirs jour jours heure heures semaine semaines deux trois quatre cinq dix quinze demi apres avant pendant toute "
  + "janvier fevrier mars avril juin juillet aout septembre octobre novembre decembre euros euro brut net prime primes mutuelle ticket tickets restaurant repas paniers panier salarie salaries horaire remuneration duree cdi cdd interim "
  + "contact contacter postuler appeler telephone mail lettre motivation candidats candidates candidatures inscription reponse reponses fourni fournis fournie fournies inclus participation contraintes "
  + "france region ville commune centre depart quartier rue avenue relais agence groupe reseau association clinique mairie marque rice rices trice euse femme homme madame monsieur maire "
  + "maintenant possible beaucoup mieux sinon passe charge interne externe type cherche cherchons tiens gardez partager proposer signaler choix pose autour environ sommes depuis lieux place sites haut bas petit").split(" "));
/** Mots les plus présents dans l'offre (hors mots vides, noms propres et décor de l'annonce), et ceux qui manquent au CV, écrits comme dans l'offre. */
export function motsOffre(offre, cv, profil = null, max = 14) {
  const compte = new Map(), formes = new Map(), lieux = new Map(), texte = String(offre || "").replace(/\S+@\S+|(?:https?:\/\/|www\.)\S+/g, " ");
  for (const x of texte.matchAll(/[\p{L}\p{N}+#]+/gu)) {
    const brut = x[0], w = fold(brut); if (w.length < 4 || VIDES.has(w) || STOP.has(w) || REMPLISSAGE.has(w) || DECOR.has(w) || /^\d+$/.test(w)) continue;
    const r = stem(w), mot = brut === brut.toUpperCase() && w.length > 5 ? brut.toLowerCase() : brut.charAt(0).toLowerCase() + brut.slice(1);
    compte.set(r, (compte.get(r) || 0) + 1); if (!formes.has(r)) formes.set(r, []); formes.get(r).push(brut === brut.toUpperCase() && w.length <= 5 ? brut : mot);
    // Une majuscule au milieu d'une phrase, ou deux mots de suite en majuscule : une entreprise ou une ville, sauf si l'offre le demande (Symfony, SAP).
    const av = texte.slice(Math.max(0, x.index - 12), x.index), milieu = /[\p{Ll}\d,)][ \u00a0-]+(?:[ld]['’])?$/u.test(av) || (/\p{Ll}/u.test(brut) && (/\p{L}[ \u00a0-]+$/u.test(av) || /^[ \u00a0-]\p{Lu}\p{Ll}/u.test(texte.slice(x.index + brut.length, x.index + brut.length + 3)))), l = lieux.get(r) || [0, 0]; l[/^\p{Lu}/u.test(brut) ? (milieu ? 0 : 2) : 1]++; lieux.set(r, l);
  }
  const demandes = new Set((profil?.exigences || []).flatMap((e) => fold(e.texte).split(/[^a-z0-9+#]+/)).map(stem)), propre = (r) => { const [maj, min] = lieux.get(r); return maj > 0 && !min && !demandes.has(r); };
  // La forme accentuée passe avant celle des titres en capitales, puis la plus courte.
  const forme = (l) => [...new Set(l)].sort((a, b) => /[^\x00-\x7F]/.test(b) - /[^\x00-\x7F]/.test(a) || a.length - b.length)[0];
  const cvS = enrichir(String(cv || "")), top = [...compte.entries()].filter(([r, n]) => n >= 2 && !propre(r)).sort((a, b) => b[1] - a[1]).slice(0, max)
    .map(([r, n]) => ({ mot: forme(formes.get(r)), n, vu: cvS.has(r) }));
  return { mots: top, couverture: top.length ? Math.round((100 * top.filter((m) => m.vu).length) / top.length) : null };
}

/** Questions probables, des plus sûres (un manque obligatoire) aux plus classiques. */
export function questions(profil, r) {
  const q = [], cs = r?.correspondances || [];
  for (const c of cs.filter((c) => c.statut !== "presente" && c.niveau === "obligatoire").slice(0, 2))
    q.push({ q: `L'offre demande ${citer(c.texte)}. Comment y répondez-vous ?`, aide: "Si vous l'avez, dites-le avec un fait et une date. Sinon, préparez une réponse honnête : ce que vous avez d'approchant, et ce que vous faites pour combler l'écart." });
  for (const c of cs.filter((c) => c.statut === "presente" && c.categorie === "experience").slice(0, 1))
    q.push({ q: "Parlez-moi de votre expérience la plus proche de ce poste.", aide: c.preuve ? `Appuyez-vous sur cette ligne de votre CV : « ${c.preuve} ».` : "" });
  for (const c of cs.filter((c) => c.statut === "presente" && seRaconte(c)).slice(0, 2))
    q.push({ q: `L'offre demande ${citer(c.texte)}. Donnez un exemple concret.`, aide: c.preuve ? `Votre CV le dit ici : « ${c.preuve.replace(/\s*\.$/, "")} ». Préparez la situation, ce que vous avez fait, le résultat.` : "" });
  for (const c of cs.filter(seMontre).slice(0, 1))
    q.push({ q: `L'offre demande ${citer(c.texte)}. Racontez une situation où vous l'avez montré.`, aide: "Un fait daté vaut mieux qu'un adjectif." });
  q.push({ q: "Pourquoi ce poste, et pourquoi chez nous ?", aide: "Reliez une mission de l'offre à ce que vous avez déjà aimé faire." });
  return q.slice(0, 6);
}

/** Compétences les plus demandées par les offres du moment, vues ou non dans le CV. */
export function marcheCv(donnees, cv) {
  const m = donnees?.marche; if (!m?.n) return null;
  const cvR = new Set(mots(cv).map(racine));
  const vu = (t) => { const ws = [...new Set(mots(t).map(racine))]; return ws.length ? ws.filter((w) => cvR.has(w)).length / ws.length >= 0.5 : false; };
  return { n: m.n, total: donnees.total, maj: donnees.maj,
    competences: m.competences.slice(0, 8).map(([t, n]) => ({ t, part: Math.round((100 * n) / m.n), vu: vu(t) })),
    salaires: m.salaires };
}
