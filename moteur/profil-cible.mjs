// Profil cible : ce que l'offre décrit, pièce par pièce.
// Calculé dans le navigateur, sans IA ni appel réseau.
// Le profil cible sert de référence. Il n'est jamais écrit dans le CV de la personne.

import { matchScore } from "./match-score.mjs";

const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[’'`]/g, " ");

const STOP = new Set(("les des une un le la de du et en au aux pour par sur avec dans vous nous votre vos notre nos est sont ses son sa ce cette ces qui que dont ou plus moins tres bien etre avoir fait faire leur leurs afin chez entre sans sous tout tous toute toutes autre autres comme mais donc car pas ne se il elle ils elles on lui aussi selon vers depuis lors cas type "
  + "poste mission missions profil entreprise societe equipe equipes candidat candidate recherche recherchons recrute rejoindre rejoignez offre emploi travail sein cadre niveau "
  + "experience experiences minimum souhaite souhaitee souhaitees souhaites apprecie appreciee appreciees apprecies requis requise requises exige exigee exigees exiges indispensable indispensables obligatoire obligatoires imperatif imperative idealement serait seraient atout atouts bonus necessaire necessaires "
  + "assurer participer etes serez sera aurez avez devez devrez pouvez savoir capacite qualite qualites bonne bonnes bon bons grande grand nouveau nouvelle "
  + "maitrise maitriser connaissance connaissances connaitre disposez justifiez possedez titulaire idealement egalement notamment ainsi preference "
  + "premiere premier reussie significative similaire equivalent sens esprit bon bonne gout an ans annee annees mois validite aupres logiciel logiciels outil outils "
  + "the and for with you our").split(/\s+/));

// Même idée sous deux formes : « rigoureux » dans le CV répond à « rigueur » dans l'offre.
const LEMMES = { rigoureux: "rigueur", rigoureuse: "rigueur", rapide: "rapidite", rapides: "rapidite", souriant: "sourire", souriante: "sourire",
  dynamique: "dynamisme", curieux: "curiosite", curieuse: "curiosite", motive: "motivation", motivee: "motivation",
  vendeur: "vente", vendeuse: "vente", vendre: "vente", ventes: "vente", travailler: "travail",
  ponctuel: "ponctualite", ponctuelle: "ponctualite", autonome: "autonomie", discret: "discretion", discrete: "discretion",
  organise: "organisation", organisee: "organisation", reactif: "reactivite", reactive: "reactivite", patient: "patience", patiente: "patience",
  bienveillant: "bienveillance", bienveillante: "bienveillance", pedagogue: "pedagogie", aimable: "amabilite", polyvalent: "polyvalence", polyvalente: "polyvalence" };
const words = (s) => fold(s).split(/[^a-z0-9+#]+/).map((w) => LEMMES[w] || w).filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
const stem = (w) => { const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };
const racinesDe = (s) => [...new Set(words(s).map(stem))];

// Équivalences sûres : un mot du CV prouve déjà ce que l'offre dit sous un autre nom (aucun ajout au CV).
const FAMILLES = [
  [/\b(excel|word|powerpoint|outlook)\b/, "office pack bureautique"],
  [/\b(salesforce|hubspot|zoho|pipedrive|dynamics)\b/, "crm"],
  [/\b(rh|ressources humaines)\b/, "rh ressources humaines"],
  [/\b(ehpad|geriatri\w*|personnes? agees?|maison de retraite)\b/, "geriatrie ehpad personnes agees"],
  [/\b(creches?|micro creches?|multi accueil|petite enfance|puericultu\w*|assistante? maternel\w*|jeunes enfants)\b/, "jeunes enfants petite enfance creche"],
  [/\b(entrepots?|logistique|preparat\w* de commandes|cariste|magasinier)\b/, "entrepot logistique"],
  [/\b(informatique|developpe\w*|logiciels?|numerique|programmation|web)\b/, "informatique developpement"],
  [/\b(restaurants?|restauration|brasserie|bistrot|pizzeria|creperie|traiteur|cuisine|cuisinier\w*|commis|serveu\w*)\b/, "restauration"],
  [/\b(chantiers?|btp|batiment|gros oeuvre|macon\w*|travaux publics|vrd|coffr\w*|charpent\w*|couvreur|plaquiste|electricien)\b/, "chantier btp batiment"],
  [/\b(magasins?|boutiques?|commerce|vente|vendeu\w*)\b/, "vente commerce magasin"],
];
/** Racines d'un texte, enrichies des équivalences sûres. */
function enrichir(texte) {
  const s = new Set(racinesDe(texte)), t = fold(texte);
  for (const [re, mots] of FAMILLES) if (re.test(t)) mots.split(" ").forEach((w) => s.add(stem(w)));
  return s;
}

/* ---------- repères ---------- */

const DIPLOMES = [
  { niveau: 3, re: /\b(cap|bep)\b/, nom: "CAP ou BEP" },
  { niveau: 4, re: /\b(bac pro|baccalaureat|bac)\b(?!\s*\+)|\b(brevet professionnel|bp (?!\d))/, nom: "Bac" },
  { niveau: 5, re: /\b(bac\s*\+\s*2|bts|dut|deust)\b/, nom: "Bac +2 (BTS, DUT)" },
  // « but » seul est aussi un mot courant (« dans le but de ») : on ne garde que le diplôme.
  { niveau: 6, re: /\b(bac\s*\+\s*3|licence|bachelor)\b|(?<!\b(le|ce|un|notre|votre|leur|son|mon|au|pour|seul|meme) )\bbut\b(?! (de|d|du|des|est|que|qu|n|c|premier|principal)\b)/, nom: "Bac +3 (licence, bachelor, BUT)" },
  { niveau: 7, re: /\b(bac\s*\+\s*5|master|mba|ingenieur|grande ecole|ecole de commerce)\b/, nom: "Bac +5 (master, école)" },
  { niveau: 8, re: /\b(doctorat|phd|these)\b/, nom: "Doctorat" },
];
// Diplômes nommés : on les cherche par leur nom, pas par leur niveau (un bac ne vaut pas un DEAS).
const NOMMES = {
  deas: /\bdeas\b|diplome d etat d aide.?soignant/, deaes: /\bdeaes\b|accompagnant educatif et social/,
  deap: /\bdeap\b|diplome d etat d auxiliaire de puericulture/, dei: /\bdei\b|diplome d etat d infirmier/,
  advf: /\badvf\b|assistant\w* de vie aux familles/, aepe: /\baepe\b|accompagnant\w* educatif\w* (de la )?petite enfance|cap petite enfance/,
  dcg: /\bdcg\b|diplome de comptabilite et de gestion/, dscg: /\bdscg\b/, cg: /\bcg\b|comptabilite et gestion/,
  sio: /\bsio\b|services informatiques aux organisations/, sisr: /\bsisr\b|solutions d infrastructure/, slam: /\bslam\b/,
  ndrc: /\bndrc\b|negociation et digitalisation/, mco: /\bmco\b|management commercial operationnel/, melec: /\bmelec\b|metiers de l electricite/,
  bpjeps: /\bbpjeps\b/, dejeps: /\bdejeps\b/, staps: /\bstaps\b/, crpe: /\bcrpe\b/,
};
const DIPLOME_NOMME = /\b(deas|deaes|deap|advf|aepe|dcg|dscg|titre professionnel|titre pro|diplome d etat|mention complementaire|brevet professionnel|bpjeps|dejeps|certificat de capacite|titre d assistant\w*)\b/;
const DIP_GENERIQUE = new Set("cap bep bp brevet bac pro bts dut but deust licence bachelor master mba ingenieur doctorat phd diplome diplomes etat titre professionnel formation niveau option ex equivalence general generale specialite filiere domaine superieur obtenu obtention ecole".split(" "));

const LANGUES = ["anglais", "espagnol", "allemand", "italien", "portugais", "arabe", "chinois", "mandarin", "japonais", "neerlandais", "russe", "polonais", "roumain", "turc", "langue des signes"];
const aLangue = (t, l) => new RegExp(`\\b${l}\\b`).test(t);

const SAVOIR_ETRE = [
  ["rigueur", /\brigour|rigueur|rigoureu/], ["autonomie", /\bautonom/], ["organisation", /\borganis[ea]|\bsens de l organisation/],
  ["esprit d'équipe", /esprit d equipe|travail en equipe|travailler en equipe/], ["sens du relationnel", /relationnel/],
  ["écoute", /\becoute\b/], ["adaptabilité", /adaptab|s adapter/], ["réactivité", /reactiv/], ["curiosité", /curios/],
  ["ponctualité", /ponctu/], ["polyvalence", /polyvalen/], ["dynamisme", /dynami/], ["sens du service", /sens du service|orientation client|sens client/],
  ["discrétion", /discret|confidentialit/], ["force de proposition", /force de proposition/], ["gestion du stress", /stress|sous pression/],
  ["aisance à l'oral", /aisance (a l )?oral|aisance relationnelle|communication orale/], ["esprit d'analyse", /analyse|analytique/],
  ["patience", /\bpatien/], ["bienveillance", /bienveill/], ["pédagogie", /pedagog/], ["sérieux", /\bserieu/], ["précision", /\bprecis(ion|e)?\b/],
  ["empathie", /empath/], ["amabilité", /\baimable|amabilit/],
];

const OUTILS = ["excel", "word", "powerpoint", "pack office", "suite office", "office 365", "google workspace", "outlook", "sap", "salesforce", "hubspot", "sage", "cegid", "quickbooks",
  "python", "java", "javascript", "typescript", "react", "angular", "vue", "node", "php", "sql", "power bi", "tableau", "figma", "photoshop", "illustrator", "indesign", "canva",
  "autocad", "revit", "solidworks", "catia", "jira", "notion", "wordpress", "shopify", "git", "docker", "kubernetes", "aws", "azure", "linux", "crm", "erp", "pao", "dao", "wms"];

// « Véhicule personnel » est une exigence de mobilité ; « entretien du véhicule » est une tâche.
const PERMIS = /\bpermis\b(?! (de (construire|demolir|travail|feu|visite)|d (amenager|exploitation))\b)|\bvehicule(e)?\b(?= (personnel|exige|indispensable|obligatoire|souhaite|necessaire|requis|apprecie))|^(un )?vehicule$|\b(avec|et|ou|posseder|disposer d|avoir) (un |votre |son )?vehicule\b(?! (de|du|des)\b)/;
const HABILITATION = /\b(caces(\s*r?\s*\d+)?|habilitations?( [a-z]+)?|sst|carte (professionnelle|de conducteur)|(formation|attestation|certificat|certification|habilitation) (a la methode |aux regles |aux normes |en )?haccp|haccp a jour|ssiap\s*\d?|bafa|bafd|cqp|fimo|fco|aipr|psc ?1|pse ?[12]|adr|inscription (a l |au )(ordre|barreau|orias)|(agrement|aptitude) \w+|concours|licence europeenne|permis d exploitation|badge d acces|autorisation d enseigner|certification de \w+ par|certification amf|capacite professionnelle|attestation d aptitude|attestation de (formation|collaborateur|connaissances))\b/;

const ATOUT = /\b(un plus|(un|est un|serait un|en) atout|apprecie\w*|bonus|idealement|souhaitable)\b/;
const SOUHAITEE = /\b(souhaite\w*|de preference|si possible|une premiere experience)\b/;
const OBLIGATOIRE = /\b(indispensables?|exige(e|s|es)?|obligatoires?|imperati(f|ve|fs|ves)|requis(e|es)?|necessaires?|vous devez|doit|doivent|minimum|au moins|maitris(e|ez|er)|titulaire|vous possedez|vous justifiez|(?<!\b(mise|mettre|tenir|tenue|remise) )a jour|en cours de validite)\b/;
// « souhaité mais pas obligatoire », « non exigé » : la négation retire le caractère obligatoire.
const NEGATION = /\b(pas|non|sans etre|ni)\s+(forcement\s+|obligatoirement\s+)?(obligatoire|exige|requis|indispensable|necessaire|imperati)\w*/g;
// « …, idéalement dans le textile » : la précision qui suit ne change pas le niveau de l'exigence principale.
const PRECISION = /\s*[,;(]\s*(idealement|de preference|si possible|voire|notamment|en particulier)\b.*$/;
// Ouverture de l'offre, pas une exigence : « débutant accepté », « pas de diplôme requis », « formation assurée ».
const OUVERTURE = /\b(debutant\w*( \w+)? accepte\w*|(pas|aucun\w*|sans) (de |d )?(diplome|experience|qualification)s?\b( \w+)?( (requis\w*|exige\w*|necessaire\w*|demande\w*))?|formation (\w+ )?assuree|nous vous formons|vous serez forme\w*)/;

const SECTION_PROFIL = /^(profil(\s+recherche)?|votre profil|qui (etes|sommes)[- ]vous|competences(\s+requises|\s+attendues)?|prerequis|pre-requis|requis|ce que nous attendons|vous avez|vous etes|qualifications?|savoir[- ]faire|savoir[- ]etre|exigences|criteres)\b/;
const SECTION_MISSIONS = /^(missions?|vos missions|descriptif|description du poste|le poste|vos responsabilites|responsabilites|activites|au quotidien|ce que vous ferez|mission principale)\b/;
const SECTION_AUTRE = /^(avantages?|ce que nous offrons|nous offrons|conditions|remuneration|salaire|informations complementaires|a propos|qui sommes[- ]nous|l entreprise|processus|modalites|lieu|contrat|pourquoi nous rejoindre)\b/;
// Petits intertitres des offres France Travail (« Expérience », « Formation », « Permis ») : on reste dans le profil.
const SOUS_RUBRIQUE = /^(experiences?|formations?|permis|langues?|competences|savoirs?( et savoir[- ]faire)?|qualifications?|diplomes?|certifications?)$/;
// Listes rangées par importance (« Indispensable », « Souhaité », « Un plus ») : l'intertitre donne le niveau des lignes qui suivent.
const RANG = [
  [/^((les )?(criteres |competences |points )?(indispensables?|obligatoires?|imperatifs?|exiges?|exigees?)|must have|ce qu il faut absolument)$/, "obligatoire"],
  [/^((les )?(criteres |competences |points )?(souhaite\w*|attendu\w*)|de preference)$/, "souhaitee"],
  [/^((les |ce qui serait )?(un |petits? )?plus|(les |vos )?(atouts?|bonus)|nice to have|(criteres |competences )?apprecie\w*|(ce qui )?serait un plus)$/, "atout"],
];
// « Salaire : … », « Lieu : … » : une information, pas une attente.
const INFO = /^(salaire|remuneration|taux horaire|horaires?|lieu( de travail)?|dates?( de debut| de prise de poste)?|type de contrat|contrat|duree( du travail| hebdomadaire)?|publie\w*|reference|statut|avantages?|poste a pourvoir|qualification|secteur d activite|temps de travail)\b/;
// Sans rubrique « profil » : une phrase qui exprime une attente.
const ATTENTE = /\b(experience|diplome|bac|permis|caces|maitrise|anglais|titulaire|connaissance|disponib\w*|a l aise|vous avez|vous etes (?!(charge|en charge|responsable|amene))|vous disposez)\b/;

/* ---------- lecture de l'offre ---------- */

function cleanLine(l) {
  return l.replace(/^[\s•·\-–—*▪►✓✔→>]+/, "").replace(/\s+/g, " ").trim();
}

/** Niveau porté par le texte lui-même, ou null s'il ne dit rien. */
function marqueur(t) {
  const u = t.replace(NEGATION, " "), v = u.replace(PRECISION, "") || u;
  if (ATOUT.test(v)) return "atout";
  if (OBLIGATOIRE.test(v)) return "obligatoire";
  if (SOUHAITEE.test(u)) return "souhaitee";
  return null;
}

/** Coupe une phrase longue en exigences plus courtes (« ; », phrases), puis « Permis B obligatoire, permis C apprécié ». */
function splitReq(line) {
  const phrases = line.length < 110 ? [line] : line.split(/\s*;\s*|\.\s+(?=[A-ZÉ])/).map((s) => s.trim()).filter((s) => s.length > 3);
  const out = [];
  for (const p of phrases) {
    const segs = p.split(/,\s+(?![^()]*\))/);
    // Un segment qui précise (« idéalement dans le textile ») reste attaché à l'exigence qui précède.
    const niv = segs.map((s) => /^\s*(idealement|de preference|si possible|voire|notamment|en particulier)\b/.test(fold(s)) ? null : marqueur(fold(s)));
    if (new Set(niv.filter(Boolean)).size < 2) { out.push(p); continue; }
    let cur = [];
    segs.forEach((s, i) => { cur.push(s); if (niv[i]) { out.push(cur.join(", ")); cur = []; } });
    if (cur.length) out[out.length - 1] += ", " + cur.join(", ");
  }
  return out;
}

/** Retire les formules d'ouverture ; null si la ligne n'exprime rien d'autre. */
function sansOuverture(part) {
  const morceaux = part.split(/\s*[,.;:]\s+|\s+mais\s+/);
  if (!morceaux.some((m) => OUVERTURE.test(fold(m)))) return part;
  const reste = morceaux.filter((m) => !OUVERTURE.test(fold(m)) && words(m).length);
  return reste.length ? reste.join(", ") : null;
}

function categorie(t) {
  if (DIPLOMES.some((d) => d.re.test(t)) || DIPLOME_NOMME.test(t) || /\b(diplome|formation (en|de)(?! (l|la|s|nouveaux?|\w+ (utilisateurs|salaries)) )|(?<!(sorties?|sortie|devoirs|a l|dans l) (d )?)ecole)\b/.test(t)) return "diplome";
  if (/\b\d+\s*(a\s*\d+\s*)?ans?\b/.test(t) && /experience/.test(t)) return "experience";
  if (/\bexperience\b/.test(t)) return "experience";
  if (LANGUES.some((l) => aLangue(t, l))) return "langue";
  // Un permis de conduire n'est pas une habilitation : il n'en prend ni la durée ni le financement.
  // Ligne mixte (« CACES ou permis B ») : on reste sur « habilitation », avec une piste neutre.
  if (PERMIS.test(t) && !HABILITATION.test(t)) return "permis";
  if (PERMIS.test(t) || HABILITATION.test(t)) return "habilitation";
  if (OUTILS.some((o) => new RegExp(`\\b${o}\\b`).test(t))) return "outil";
  if (SAVOIR_ETRE.some(([, re]) => re.test(t)) && words(t).length <= 6) return "savoir-etre";
  return "competence";
}

function intitule(lines) {
  for (const l of lines.slice(0, 6)) {
    const t = cleanLine(l);
    if (t.length >= 4 && t.length <= 80 && !/[.:]$/.test(t) && !SECTION_PROFIL.test(fold(t)) && !SECTION_MISSIONS.test(fold(t))) return t.replace(/\s*\((h\/f|f\/h)\)\s*/i, " ").replace(/\s+(h\/f|f\/h)\s*$/i, "").trim();
  }
  return "Poste sans intitulé";
}

/** Rubrique annoncée par un intertitre (« Votre profil », « Missions : »), ou null pour une phrase ordinaire. */
function rubrique(c, f) {
  for (const [nom, re] of [["profil", SECTION_PROFIL], ["missions", SECTION_MISSIONS], ["autre", SECTION_AUTRE]]) {
    const m = f.match(re); if (!m) continue;
    const reste = f.slice(m[0].length).replace(/[\s:?!.]+$/, "").trim();
    // « Vous êtes rigoureux » est une attente, « Vous êtes : » un intertitre.
    if (!reste || /[:?]$/.test(c) || (reste.split(" ").length <= 2 && !/^vous/.test(m[0]))) return nom;
  }
  return null;
}

/**
 * @param {string} texte texte de l'offre
 * @returns {{intitule, contrat, experienceAns, diplome, exigences: {id, texte, niveau, categorie, eliminatoire}[], missions: string[], savoirEtre: string[], outils: string[], langues: string[]}}
 */
export function profilCible(texte) {
  const raw = String(texte || "").replace(/\r/g, "");
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const t = fold(raw);

  let section = "inconnue", sous = null, rang = null;
  const rangs = new Map();
  const reqLines = [], missions = [], loose = [];
  for (const l of lines) {
    let c = cleanLine(l); const f = fold(c).replace(/[:\s]+$/, "").trim();
    // Un rang hors rubrique ouvre le profil ; dans les missions ou les avantages, ce n'est pas une exigence.
    const rg = c.length < 40 && section !== "autre" && RANG.find(([re]) => re.test(f));
    if (rg) { rang = rg[1]; section = "profil"; sous = null; continue; }
    if (c.length < 60) { const r = rubrique(c, f); if (r) { section = r; sous = null; rang = null; continue; } }
    // « Missions : accueil… » ou « Salaire : … » sur une seule ligne.
    const deux = c.indexOf(":");
    if (deux > 0 && deux < 40) {
      const tete = fold(c.slice(0, deux)).trim(), reste = c.slice(deux + 1).trim();
      const r = reste && tete.split(" ").length <= 4 ? rubrique(tete + ":", tete) : null;
      if (r === "profil" || r === "missions") { section = r; sous = null; rang = null; c = reste; }
      else if (INFO.test(tete) || r === "autre") continue;
    }
    if (SOUS_RUBRIQUE.test(f)) { sous = f; continue; }
    if (c.length < 3) continue;
    if (sous === "permis" && !/\bpermis\b/.test(fold(c))) c = "Permis " + c;
    if (section === "profil") { reqLines.push(c); if (rang) rangs.set(c, rang); }
    else if (section === "missions") missions.push(c);
    else if (section === "inconnue") loose.push(c);
  }
  const source = reqLines.length ? reqLines
    : loose.concat(missions).filter((c) => { const f = fold(c); return marqueur(f) || ATTENTE.test(f); });

  const exigences = []; const vus = new Set();
  for (const line of source) {
    for (const brut of splitReq(line)) {
      const part = sansOuverture(brut);
      if (!part) continue;
      const f = fold(part);
      // Clé de doublon : les lettres seules comptent (« permis B » n'est pas « permis C »).
      const cle = fold(part).split(/[^a-z0-9+#]+/).filter((w) => w && !STOP.has(w)).map(stem).sort().join(" ") || (SAVOIR_ETRE.some(([, re]) => re.test(f)) ? f : "");
      if (!cle || vus.has(cle) || (!words(part).length && !/\d\s*(ans?|mois)\b/.test(f) && !SAVOIR_ETRE.some(([, re]) => re.test(f)))) continue;
      vus.add(cle);
      const niveau = marqueur(f) || rangs.get(line) || "souhaitee";
      const cat = categorie(f);
      const eliminatoire = niveau === "obligatoire" && (cat === "diplome" || cat === "habilitation" || cat === "permis");
      exigences.push({ id: `e${exigences.length + 1}`, texte: part.replace(/[.;,]$/, ""), niveau, categorie: cat, eliminatoire });
      if (exigences.length >= 16) break;
    }
    if (exigences.length >= 16) break;
  }

  // Missions : on les garde comme compétences attendues si l'offre n'a presque rien dit du profil.
  if (exigences.length < 3) {
    for (const m of missions.slice(0, 6 - exigences.length)) {
      exigences.push({ id: `e${exigences.length + 1}`, texte: m.replace(/[.;,]$/, ""), niveau: "souhaitee", categorie: "competence", eliminatoire: false, deMission: true });
    }
  }

  const exp = t.match(/(\d{1,2})\s*(?:a|-|à)?\s*(?:\d{1,2}\s*)?ans?\s*(?:minimum\s*)?(?:d\s*)?experience|experience\s*(?:de|d au moins|minimum de|significative de)?\s*(\d{1,2})\s*ans?/);
  const experienceAns = exp ? Number(exp[1] || exp[2]) : (/debutant(e)?s? accepte|premiere experience|sans experience|aucune experience/.test(t) ? 0 : null);
  const dip = DIPLOMES.filter((d) => d.re.test(t)).sort((a, b) => a.niveau - b.niveau)[0] || null;
  const contrat = (t.match(/\b(cdi|cdd|alternance|apprentissage|stage|interim|freelance|contrat de professionnalisation)\b/) || [])[1] || null;

  return {
    intitule: intitule(lines),
    contrat: contrat ? contrat.toUpperCase().replace("INTERIM", "Intérim").replace("ALTERNANCE", "Alternance").replace("APPRENTISSAGE", "Apprentissage").replace("STAGE", "Stage").replace("FREELANCE", "Freelance") : null,
    experienceAns,
    diplome: dip ? { niveau: dip.niveau, nom: dip.nom } : null,
    exigences,
    missions: missions.slice(0, 8),
    savoirEtre: SAVOIR_ETRE.filter(([, re]) => re.test(t)).map(([n]) => n),
    outils: OUTILS.filter((o) => new RegExp(`\\b${o}\\b`).test(t)).map((o) => o.length <= 4 ? o.toUpperCase() : o[0].toUpperCase() + o.slice(1)),
    langues: LANGUES.filter((l) => aLangue(t, l)).map((l) => l[0].toUpperCase() + l.slice(1)),
  };
}

/* ---------- lecture du CV ---------- */

// Un diplôme ou un permis « en cours » n'est pas encore obtenu (« carte valide » n'est pas concernée).
const EN_COURS = /\ben cours\b(?! de validite)|\ben preparation\b|\bprevue?s?\b|\ba venir\b|\bexamen\b/;
const niveauDe_ = (t) => DIPLOMES.filter((d) => d.re.test(t)).reduce((m, d) => Math.max(m, d.niveau), 0);

/** Périodes datées du CV (« 2019 – 2023 ») avec le texte qui les décrit (la ligne et les lignes non datées qui suivent). */
function periodes(cv) {
  const now = new Date().getFullYear(), blocs = [];
  for (const l of String(cv).split("\n").map(fold)) {
    const spans = [];
    for (const m of l.matchAll(/\b((?:19|20)\d{2})\s*(?:-|–|—|a|au)\s*((?:19|20)\d{2}|aujourd hui|present|en cours|maintenant)\b/g)) {
      const a = Number(m[1]); const b = /^\d/.test(m[2]) ? Number(m[2]) : now;
      if (b >= a && b - a <= 45) spans.push([a, b]);
    }
    const mois = l.match(/\b(\d{1,2})\s*mois\b/);
    if (spans.length || (/\b(19|20)\d{2}\b/.test(l) && mois)) blocs.push({ spans, mois: spans.length ? 0 : Number(mois[1]), texte: l });
    else if (blocs.length && !/\b(19|20)\d{2}\b/.test(l)) blocs[blocs.length - 1].texte += " " + l;
  }
  return blocs;
}

/** Années d'expérience d'après les dates du CV, en ne gardant que les périodes qui passent le filtre. */
function annees(blocs, filtre = () => true) {
  const garde = blocs.filter((b) => filtre(b.texte));
  const spans = garde.flatMap((b) => b.spans).sort((x, y) => x[0] - y[0]);
  let total = 0, cur = null;
  for (const s of spans) {
    if (!cur || s[0] > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [...s]; } else cur[1] = Math.max(cur[1], s[1]);
  }
  if (cur) total += cur[1] - cur[0];
  return total + garde.reduce((n, b) => n + b.mois, 0) / 12;
}

/** Morceau du CV où le terme apparaît, pour montrer la preuve. */
function preuve(cv, termes) {
  const lignes = String(cv).split(/\n/).map((l) => l.trim()).filter(Boolean);
  let best = null, bestN = 0;
  for (const l of lignes) {
    const s = enrichir(l);
    const n = termes.filter((x) => s.has(x) || s.has(stem(x))).length;
    if (n > bestN) { best = l; bestN = n; }
  }
  return best && best.length > 140 ? best.slice(0, 137) + "…" : best;
}

/* ---------- comparaisons par type d'exigence (0 absente, 1 partielle, 2 présente) ---------- */

/** Mots de l'exigence, sans les formules de niveau. */
const termesDe = (s) => racinesDe(fold(s).replace(NEGATION, " ").replace(/\b(a jour|en cours de validite|un plus)\b/g, " "));

function parMots(ts, sCV) {
  const n = ts.filter((x) => sCV.has(x)).length, ratio = ts.length ? n / ts.length : 0;
  return (ts.length <= 2 ? n > 0 && n === ts.length : ratio >= 0.6) ? 2 : (n >= 1 && ratio >= 0.25) ? 1 : 0;
}

const CAT_PERMIS = { am: "am", a1: "a1", a2: "a2", a: "a", b: "b", be: "be", b96: "be", c1: "c1", c1e: "c1e", c: "c", ce: "ce", d1: "d1", d: "d", de: "de", pl: "c", spl: "ce", vl: "b", "poids lourd": "c", "poids lourds": "c" };
/** Catégories de permis citées (« permis B, C et CE », « permis poids lourd »), avec « ou » si l'une suffit. */
function permisCites(t) {
  const cats = new Set(); let ou = false;
  for (const m of t.matchAll(/\bpermis\s*:?\s*((?:(?:poids lourds?|b96|c1e|d1e|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b(?:\s|,|\/|-|\bet\b|\bou\b)*)+)/g)) {
    for (const c of m[1].match(/poids lourds?|\b(b96|c1e|d1e|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b/g) || []) cats.add(CAT_PERMIS[c] || c);
    if (/\bou\b|\//.test(m[1])) ou = true;
  }
  return { cats: [...cats], ou };
}
function parPermis(f, tcv) {
  const req = permisCites(f), vehicule = /\bvehicul\w*(?! leger)/.test(f.replace(/vehicule leger/g, ""));
  if (!req.cats.length && !vehicule) return null;
  const cv = new Set(permisCites(tcv).cats);
  // Un permis supérieur couvre le permis inférieur (CE comprend C, tout permis lourd suppose le B).
  const a = (c) => cv.has(c) || (c === "c" && cv.has("ce")) || (c === "c1" && (cv.has("c") || cv.has("ce"))) || (c === "b" && ["c", "ce", "c1", "d", "be"].some((x) => cv.has(x)));
  const n = req.cats.filter(a).length;
  const enCours = !n && /\bpermis (b )?en (cours|preparation)\b/.test(tcv);
  let niv = !req.cats.length ? 2 : (req.ou ? n > 0 : n === req.cats.length) ? 2 : n || enCours ? 1 : 0;
  if (niv === 2 && vehicule && !/\b(vehicul\w*|voiture)\b/.test(tcv)) niv = 1;
  return { niv, enCours, termes: ["permis"], note: enCours ? "Le CV indique un permis en cours : il n'est pas encore obtenu." : niv === 2 && /\bdepuis\b/.test(f) ? "L'ancienneté du permis ne se lit pas dans le CV : précisez l'année d'obtention." : "" };
}

/** CACES : les catégories demandées doivent toutes figurer dans le CV. */
function cacesCites(t) {
  const cats = new Set(); let vu = false;
  for (const m of t.matchAll(/\bcaces\b((?:\s|,|:|\(|\)|\.|\/|-|\bet\b|\bou\b|\br\s?\d{3}\b|\bcat\w*\b|\bn°?\s?|\b\d{1,2}[a-z]?\b(?!\s?(?:ans?|annees?|mois|jours?|heures?|postes?)\b))*)/g)) {
    vu = true;
    for (const c of m[1].replace(/\br\s?\d{3}\b/g, " ").match(/\b\d{1,2}[a-z]?\b/g) || []) cats.add(c);
  }
  return { vu, cats: [...cats] };
}
function parCaces(f, tcv) {
  const req = cacesCites(f); if (!req.vu) return null;
  const cv = cacesCites(tcv);
  const niv = !cv.vu ? 0 : !req.cats.length || req.cats.every((c) => cv.cats.includes(c)) ? 2 : 1;
  return { niv, termes: ["caces"], note: niv === 1 ? "Votre CV cite un CACES, mais pas toutes les catégories demandées." : "" };
}

// Mots qui entourent un sigle sans rien prouver à eux seuls (« permis ADR », « habilitation électrique BR »).
const GENERIQUE_TITRE = new Set("permis formation habilitation electrique certification carte attestation titre connaissance regle".split(" ").map(stem));
const PAS_SIGLE = new Set("cdi cdd hf fh cap bep bts dut but bac bp vl pl spl et ou".split(" "));
/** Sigles de l'exigence (AIPR, HACCP, B1V…) : ils doivent figurer tels quels dans le CV. */
function parSigles(texte, f, tcv, sCV) {
  const sigles = new Set((String(texte).match(/\b[A-Z][A-Z0-9]{1,6}\b/g) || []).map(fold).filter((s) => !PAS_SIGLE.has(s) && !CAT_PERMIS[s] && new RegExp(`\\b${s}\\b`).test(f)));
  for (const m of f.matchAll(/\b(haccp|sst|aipr|fimo|fco|ssiap|bafa|psc ?1|pse ?[12]|adr)\b/g)) sigles.add(m[1].replace(" ", ""));
  if (!sigles.size) return null;
  const jetons = new Set(tcv.replace(/\b(psc|pse) ([12])\b/g, "$1$2").split(/[^a-z0-9]+/));
  const l = [...sigles], n = l.filter((s) => jetons.has(s) || sCV.has(stem(s))).length;
  return { niv: n === l.length ? 2 : n ? 1 : 0, termes: l.map(stem), sigles: l.map(stem) };
}

/** Diplôme : niveau, nom (DEAS, BTS SIO…) et spécialité, alternative par alternative (« CAP X ou Bac pro Y »). */
function parDiplome(e, f, cv) {
  const lignes = cv.split("\n").map(fold).filter((l) => DIPLOMES.some((d) => d.re.test(l)) || DIPLOME_NOMME.test(l) || /\b(diplome|titre|formation|certificat|concours|cap|bts|dts|capes|cqp|bepecaser|licence|master)\b/.test(l) || Object.values(NOMMES).some((re) => re.test(l)));
  const acquis = lignes.filter((l) => !EN_COURS.test(l)).join("\n"), tous = lignes.join("\n");
  const sigles = (String(e.texte).match(/\b[A-Z][A-Z0-9]{1,6}\b/g) || []).map(fold).filter((s) => !PAS_SIGLE.has(s) && !NOMMES[s] && !DIP_GENERIQUE.has(s) && s !== "h" && s !== "f");
  const equivalent = /\bequivalen/.test(f), oblig = e.niveau === "obligatoire" && !equivalent;
  const sansPar = f.replace(/\([^)]*\)/g, " ");
  let alts = sansPar.split(/\s+ou\s+|\s*\/\s*(?=[a-z])/).map((a) => a.trim()).filter(Boolean);
  const info = alts.map((a) => {
    const niv = DIPLOMES.filter((d) => d.re.test(a)).map((d) => d.niveau);
    const noms = Object.entries(NOMMES).filter(([, re]) => re.test(a)).map(([k]) => k).concat(sigles.filter((s) => new RegExp(`\\b${s}\\b`).test(a)));
    const spec = noms.length ? [] : [...new Set(words(a).filter((w) => !DIP_GENERIQUE.has(w) && !/^bac/.test(w) && /[a-z]{2}/.test(w)).map(stem))];
    return { a, req: niv.length ? Math.min(...niv) : 0, noms, spec };
  }).filter((x) => x.req || x.noms.length || x.spec.length);
  // « CAP ou BEP maçonnerie » : la spécialité de la dernière alternative vaut pour les autres.
  const derniere = info[info.length - 1];
  for (const x of info) if (!x.spec.length && !x.noms.length && derniere?.spec.length) x.spec = derniere.spec;
  if (!info.length) {
    const ok = niveauDe_(acquis) > 0 || /\b(diplome|titre professionnel)\b/.test(acquis);
    return { niv: ok ? 2 : 0, termes: ["diplom"] };
  }
  const reNom = (k) => NOMMES[k] || new RegExp(`\\b${k}\\b`);
  const juge = (x, txt) => {
    const lvl = !x.req || niveauDe_(txt) >= x.req, nom = x.noms.every((k) => reNom(k).test(txt));
    const spec = !x.spec.length || x.spec.some((s) => enrichir(txt).has(s));
    return { lvl, nom, spec, ok: lvl && nom && spec, proche: x.req && niveauDe_(txt) === x.req - 1 };
  };
  let best = { niv: 0, termes: [], note: "" };
  for (const x of info) {
    const j = juge(x, acquis), termes = x.noms.length ? x.noms : x.spec.length ? x.spec : ["diplom"];
    let niv, note = "";
    if (j.ok) niv = 2;
    else if (juge(x, tous).ok) { niv = 1; note = "Le CV indique ce diplôme en cours : il n'est pas encore obtenu."; }
    else if (j.lvl && !x.noms.length && x.spec.length) { niv = oblig ? 0 : 1; note = "Le niveau y est, mais pas dans la spécialité demandée."; }
    else if (j.lvl && equivalent) niv = 1;
    else if (j.proche && j.nom && j.spec && !oblig) niv = 1;
    else { niv = 0; if (j.lvl && x.noms.length) note = "Le CV montre un diplôme de ce niveau, mais pas celui demandé."; }
    if (niv > best.niv || (!best.note && note && niv === best.niv)) best = { niv, termes, note, enCours: niv === 1 && !j.ok && juge(x, tous).ok };
  }
  const nivCV = niveauDe_(acquis);
  if (!best.note) best.note = nivCV ? `Niveau lu dans votre CV : ${DIPLOMES.find((d) => d.niveau === nivCV)?.nom}.` : best.niv ? "" : "Aucun diplôme reconnu dans le CV.";
  return best;
}

/** Expérience chiffrée : années (ou mois) demandées, comptées sur les périodes du CV qui parlent du même domaine. */
function parExperience(f, blocs, sCV) {
  // « 3 ans d'expérience », « expérience de 6 mois minimum », « au moins 1 an » ; pas « enfants de 3 à 6 ans ».
  const m = f.match(/(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\s*(?:minimum\s*|au moins\s*)?(?:d\s*|de\s*)?(experience|pratique|anciennete)/)
    || f.match(/experience\b((?:\s+\S+){0,5}?)\s+(?:de|d au moins|minimum de|d)\s+(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\b/)
    || f.match(/\b(?:au moins|minimum)\s+(\d{1,2})\s*(ans?|mois)\b|(\d{1,2})\s*(ans?|mois)\s+(?:minimum|au moins)\b/);
  if (!m || (m[0].startsWith("experience") && /enfant|age|jeune|eleve/.test(m[1]))) return null;
  const [nb, unite] = m[0].startsWith("experience") ? [m[2], m[3]] : m[1] ? [m[1], m[2]] : [m[3], m[4]];
  const req = Number(nb) / (unite === "mois" ? 12 : 1);
  const dom = racinesDe(f.replace(PRECISION, "").replace(/\b\d+\b/g, " ")).filter((w) => !/^(domain|secteu|metier|poste|confir)/.test(w));
  const total = annees(blocs);
  if (!blocs.length) return { niv: 1, termes: dom, note: "Le CV n'a pas de périodes datées : impossible de compter les années." };
  const juge = (ans) => ans >= req ? 2 : ans >= req / 2 && ans > 0 ? 1 : 0;
  const dit = (ans) => ans < 1 ? `${Math.round(ans * 12)} mois` : `${Math.round(ans * 10) / 10} an${ans >= 2 ? "s" : ""}`;
  if (!dom.length) return { niv: juge(total), termes: dom, note: `Environ ${dit(total)} d'après les dates de votre CV.` };
  const ans = annees(blocs, (txt) => { const s = enrichir(txt); return dom.some((w) => s.has(w)); });
  if (ans > 0) return { niv: juge(ans), termes: dom, note: `Environ ${dit(ans)} dans ce domaine d'après les dates de votre CV.` };
  if (dom.some((w) => sCV.has(w))) return { niv: 1, termes: dom, note: "Le domaine apparaît dans le CV, mais sans période datée." };
  return { niv: Math.min(juge(total), 1), termes: dom, note: `Environ ${dit(total)} d'expérience d'après les dates, mais pas dans le domaine demandé.` };
}

function parLangue(f, cv) {
  const l = LANGUES.find((x) => aLangue(f, x)), lignes = cv.split("\n").map(fold);
  const ligne = l && lignes.find((x) => aLangue(x, l));
  if (!ligne) return { niv: 0, termes: l ? [stem(l)] : [] };
  const faible = /\b(scolaire|notions?|debutant|bases?|a1|a2|b1)\b/.test(ligne) && !/\b(notions?|scolaire|bases?)\b/.test(f);
  const exige = /\b(courant|bilingue|c1|c2|b2|professionnel)\b/.test(f) && !/\b(courant|bilingue|c1|c2|b2|toeic|toefl|ielts|professionnel|maternel\w*|natif|native)\b/.test(ligne);
  return { niv: faible || exige ? 1 : 2, termes: [stem(l)], note: faible || exige ? "Le niveau indiqué dans le CV semble en dessous de celui demandé." : "" };
}

function parSavoirEtre(f, tcv) {
  const qualites = SAVOIR_ETRE.filter(([, re]) => re.test(f));
  if (!qualites.length) return null;
  const n = qualites.filter(([, re]) => re.test(tcv)).length;
  return { niv: n === qualites.length ? 2 : n ? 1 : 0, termes: [] };
}

/**
 * Compare le vrai CV au profil cible. Ne modifie rien, n'ajoute rien.
 * @returns {{correspondances, score, plan}}
 */
export function ecart(profil, cvTexte) {
  const cv = String(cvTexte || "");
  const tcv = fold(cv);
  const sCV = enrichir(cv);
  const blocs = periodes(cv);
  const nivCV = niveauDe_(cv.split("\n").map(fold).filter((l) => !EN_COURS.test(l)).join("\n"));
  const ansCV = blocs.length ? Math.round(annees(blocs) * 10) / 10 : null;

  const correspondances = profil.exigences.map((e) => {
    const f = fold(e.texte);
    let r = null;
    if (e.categorie === "diplome") r = parDiplome(e, f, cv);
    else if (e.categorie === "experience") r = parExperience(f, blocs, sCV);
    else if (e.categorie === "langue") r = parLangue(f, cv);
    if (!r) {
      // Une alternative suffit (« CACES ou permis B ») : on garde la meilleure.
      const alts = /\sou\s/.test(f) ? [f, ...f.split(/\s+ou\s+/)] : [f];
      for (const a of alts) {
        const ts = termesDe(a); if (!ts.length && a !== f) continue;
        const sp = parCaces(a, tcv) || (/\bpermis\b/.test(a) || e.categorie === "permis" ? parPermis(a, tcv) : null);
        let x = sp;
        if (!x) {
          const mots = parMots(ts, sCV), sig = parSigles(e.texte, a, tcv, sCV);
          // Sigle absent : une partie du crédit seulement si le reste de l'exigence est bien dans le CV (« règles d'hygiène HACCP »).
          const autour = sig ? ts.filter((w) => !sig.sigles.includes(w) && !GENERIQUE_TITRE.has(w)) : [];
          const qual = e.categorie === "savoir-etre" ? parSavoirEtre(a, tcv) : null;
          // Un sigle absent du CV ne peut pas être « présent » par les seuls mots qui l'entourent.
          x = { niv: sig ? (sig.niv || (autour.length && parMots(autour, sCV) === 2 ? 1 : 0)) : Math.max(mots, qual?.niv ?? 0), termes: sig?.niv ? sig.termes : ts };
        }
        if (!r || x.niv > r.niv) r = x;
      }
    }
    // Un titre exigé (diplôme, permis) seulement « en cours » ne lève pas le critère éliminatoire.
    if (r.enCours && e.eliminatoire) r.niv = 0;
    const statut = ["absente", "partielle", "presente"][r.niv];
    return { ...e, competence: e.texte, exigence: e.niveau, statut, note: r.note || "", preuve: statut !== "absente" ? preuve(cv, r.termes?.length ? r.termes : termesDe(e.texte)) : null };
  });

  const score = matchScore(correspondances);
  const plan = correspondances.filter((c) => c.statut !== "presente").map((c) => ({
    id: c.id, texte: c.texte, statut: c.statut, niveau: c.niveau, eliminatoire: c.eliminatoire,
    siDejaFait: dejaFait(c),
    sinon: piste(c),
  }));
  const poids = { obligatoire: 0, souhaitee: 1, atout: 2 };
  plan.sort((a, b) => (b.eliminatoire - a.eliminatoire) || (poids[a.niveau] - poids[b.niveau]));
  return { correspondances, score, plan, anneesCV: ansCV, niveauCV: nivCV };
}

/** Phrases « déjà fait ? » : celles qui se répètent d'un point à l'autre sont exportées pour être dites une seule fois. */
export const DEJA_FAIT = {
  partielle: "Si c'est vrai, reprenez les mots de l'offre dans la ligne qui en parle, avec un exemple concret.",
  absente: "Si vous l'avez déjà fait (stage, job, projet, bénévolat), ajoutez-le avec un exemple réel et daté.",
};
const parleVehicule = (c) => /\bvehicule/.test(fold(c.texte));

function dejaFait(c) {
  if (c.statut === "partielle") return DEJA_FAIT.partielle;
  // Un titre se possède, il ne « se fait » pas : on l'écrit tel quel, daté.
  if (c.categorie === "diplome" || c.categorie === "habilitation" || (c.categorie === "permis" && !parleVehicule(c))) return "Si vous l'avez, écrivez-le en toutes lettres avec l'année d'obtention.";
  if (c.categorie === "permis" || c.categorie === "langue") return "Si vous l'avez, écrivez-le en toutes lettres.";
  return DEJA_FAIT.absente;
}

function piste(c) {
  switch (c.categorie) {
    case "diplome": return "Regardez la VAE (validation des acquis) ou une formation certifiante. Vous pouvez aussi postuler en expliquant l'équivalent de votre parcours.";
    case "experience": return "Mettez en avant les missions qui s'en approchent (stages, jobs, alternance), sans gonfler les durées.";
    case "langue": return "Passez un test reconnu (TOEIC, Linguaskill, DELE…) pour pouvoir écrire un niveau vérifiable.";
    // Véhicule exigé : chercher un poste « sans voiture » contredirait l'offre ; pas de piste.
    case "permis": if (parleVehicule(c) && c.niveau === "obligatoire") return null;
      return parleVehicule(c)
      ? "Regardez si le poste est accessible sans voiture et dites-le dans votre candidature."
      : "Si vous le préparez, écrivez où vous en êtes (code obtenu, examen prévu). Sinon, regardez si le poste est accessible sans voiture et dites-le dans votre candidature.";
    case "habilitation": return PERMIS.test(fold(c.texte))
      ? "Renseignez-vous sur la formation correspondante et sur son financement."
      : "C'est souvent une formation courte. Vérifiez si l'employeur la finance après l'embauche.";
    case "outil": return "Un projet personnel ou un tutoriel certifiant suffit souvent à pouvoir l'écrire honnêtement.";
    case "savoir-etre": return "Ne l'écrivez pas comme un mot-clé : racontez une situation où vous l'avez montré.";
    default: return "Cherchez une mission, un projet ou une formation courte qui vous permettra de l'écrire honnêtement.";
  }
}
