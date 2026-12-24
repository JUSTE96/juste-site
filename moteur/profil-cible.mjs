// Profil cible : ce que l'offre décrit, pièce par pièce.
// Calculé dans le navigateur, sans IA ni appel réseau.
// Le profil cible sert de référence. Il n'est jamais écrit dans le CV de la personne.

import { matchScore } from "./match-score.mjs";
import { rangerCv } from "./lire-cv.mjs";
import { fold, STOP, REMPLISSAGE, words, stem, racinesDe, enrichir, idees, vues } from "./mots.mjs";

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
  deap: /\bdeap\b|diplome d etat d auxiliaire de puericulture/, dei: /\bdei\b|diplome d etat d infirmier|infirmier\w* diplomee? d etat|\bide\b/,
  advf: /\badvf\b|assistant\w* de vie aux familles/, aepe: /\baepe\b|accompagnant\w* educatif\w* (de la )?petite enfance|cap petite enfance/,
  dcg: /\bdcg\b|diplome de comptabilite et de gestion/, dscg: /\bdscg\b/, cg: /\bcg\b|comptabilite et gestion/,
  sio: /\bsio\b|services informatiques aux organisations/, sisr: /\bsisr\b|solutions d infrastructure/, slam: /\bslam\b/,
  ndrc: /\bndrc\b|negociation et digitalisation/, mco: /\bmco\b|management commercial operationnel/, melec: /\bmelec\b|metiers de l electricite/,
  concours: /\bconcours\b/, dees: /\bdees\b|diplome d etat d educat\w* specialise/, deme: /\bdeme\b|diplome d etat de moniteur/, deavs: /\bdeavs\b|auxiliaire de vie sociale/, bpcoiffure: /\bbp coiffure\b|brevet professionnel (de )?coiffure/,
  bpjeps: /\bbpjeps\b/, dejeps: /\bdejeps\b/, staps: /\bstaps\b/, crpe: /\bcrpe\b/,
};
const DIPLOME_NOMME = /\b(deas|dees|deme|deavs|bpa|capa|crpe|deaes|deap|advf|aepe|dcg|dscg|titre professionnel|titre pro|diplome d etat|mention complementaire|brevet professionnel|bpjeps|dejeps|certificat de capacite|titre d assistant\w*)\b/;
const DIP_GENERIQUE = new Set("cap bep bp brevet bac pro bts dut but deust licence bachelor master mba ingenieur doctorat phd diplome diplomes etat titre professionnel formation niveau option ex equivalence general generale specialite filiere domaine superieur obtenu obtention ecole toute toutes tous filiere filieres cours titulaire formations minimum defaut justifiez reconnu reconnue universitaire master1 master2 pro etudes reussie reussi valide validee".split(" "));

const FRANCAIS = /\b(lire|ecrire|parler|parle|maitrise|oral|ecrit|niveau|langue|expression|comprendre)\b.{0,30}\bfrancais\b|\bfrancais (oral|ecrit|courant|lu|parle|correct)|^francais\b/;
const LANGUES = ["anglais", "espagnol", "allemand", "italien", "portugais", "arabe", "chinois", "mandarin", "japonais", "neerlandais", "russe", "polonais", "roumain", "turc", "langue des signes"];
const aLangue = (t, l) => new RegExp(`\\b${l}\\b`).test(t);

// Une qualité : son nom, ce qui la demande dans l'offre, ce qui la dit dans le CV (mêmes mots si rien n'est précisé).
const SAVOIR_ETRE = [
  ["rigueur", /\brigour|rigueur|rigoureu|minuti|\bsoigneu|\bsoin (apporte|du detail)/, /\brigour|rigueur|rigoureu|minuti|soigneu|\bsoin\b|travail bien fait|precis(ion|e)?\b/],
  ["autonomie", /\bautonom|travailler seule?\b|travaillez seule?\b/, /\bautonom(?!ie des)|(travaill\w*|seule?) seule?\b|\bseule? (la nuit|chez|dans|sur|en)\b|sans supervision/],
  ["organisation", /\borganis[ea]|\bsens de l organisation|methodique|sens des priorites/, /\borganis[ea]|methodique|planif|priorites/],
  ["esprit d'équipe", /esprit d equipe|(travail\w*|bosser|collabor\w*) en equipe|travail d equipe/, /esprit d equipe|en equipe|travail d equipe|equipe/],
  ["sens du relationnel", /relationnel|(bon |bonne |sens du |gout du |sens de la |aisance de )?(contact|relation) (humain|facile)|bon contact|gout du contact|aisance relationnelle|diplomat|\bsociable|\bpoli(e|s|tesse)?\b/, /relationnel|contact|relations? (avec|client)|clientele|a l aise avec (les |des )?(gens|clients|public)|sociable|diplomat|\bpoli(e|s|tesse)?\b|a l ecoute|aime (parler|echanger|conseiller|renseigner)|clients (reviennent|satisfaits)|avis (positifs|google)/],
  ["contact client", /contact (client|avec (la clientele|les clients|le public|du public))|relations? clients?\b/, /\bclient|public|patients|usagers|contact/],
  ["écoute", /\becoute\b/], ["adaptabilité", /adaptab|s adapter|flexib/, /adaptab|adapt|flexib|polyvalen/], ["réactivité", /reactiv|\breactif/, /reactiv|\breactif|urgence/], ["curiosité", /curios|\bcurieu/],
  ["ponctualité", /ponctu|assidu|a l heure\b/, /ponctu|assidu|a l heure\b|jamais (en retard|absent)/], ["polyvalence", /polyvalen/], ["dynamisme", /dynami|energi(que|e)\b|\bmotiv|enthousias|volontaire/, /dynami|energi|motiv|enthousias|volontaire|sportif|sportive/],
  ["sens du service", /sens du service|orientation client|sens client/, /sens du service|service client|satisfaction client|orientation client|sens client/],
  ["discrétion", /discret|confidentialit|secret professionnel/, /discret|confidentialit|confidentiel|secret (professionnel|bancaire|medical)/], ["force de proposition", /force de proposition|prise d initiative|sens de l initiative|initiatives?\b/, /force de proposition|initiative|propose/],
  ["calme", /sang froid|\bcalme\b|maitrise de soi|(gestion|resistance|resister|gerer) (du |au |le )?stress|sous pression|resistant\w* au stress/, /sang froid|\bcalme|maitrise de soi|stress|sous pression|gestion (de|des) conflits?|clients? agressif|sans incident|desescalade|situations? de crise|gerer les (gens|conflits)|patients inquiets/],
  ["aisance à l'oral", /aisance (a l )?oral|communication orale|bonne elocution|elocution|expression (ecrite et )?orale/, /oral|elocution|animation de reunions?|presentation|formations? (aux|des)|theatre|standard|telephoni/],
  ["esprit d'analyse", /(esprit|capacite|sens) (d |de l |de )?(analyse|synthese|critique)|analytique/, /analy|synthes|reporting|tableaux? de bord/],
  ["patience", /\bpatien(ce|t|te)\b/, /\bpatien(ce|te?)\b|douceur|calme/], ["bienveillance", /bienveill/, /bienveill|douceur|a l ecoute|empath/], ["pédagogie", /pedagog/, /pedagog|j aime expliquer|vulgaris|expliqu|formation des|tuteur|tutorat|formations? (mensuelles )?aux/], ["sérieux", /\bserieu|\bfiable|conscien(ce|cieu)/, /\bserieu|\bfiable|conscien(ce|cieu)|assidu|references|aucun accident|zero (accident|penalite)/],
  ["propreté", /\b(quelqu un|une personne) de propre|\bpropre (sur|et)\b/, /\bpropre|proprete|soigne/], ["précision", /\bprecis(ion|e)?\b/], ["empathie", /empath/, /empath|a l ecoute|bienveill|douceur/], ["amabilité", /\baimable|amabilit|souriant|\bsourire|bonne humeur/, /\baimable|amabilit|souri|bonne humeur|accueillant|sociable/],
  ["créativité", /\bcreati(f|ve|vite)|imagination/, /\bcrea(ti|tion)|imagin|invent|carte (du jour|de saison)|nouveaux plats/], ["goût du challenge", /challenge|gout du (defi|resultat)|esprit de competition|competiti(f|ve)/, /challenge|defis?\b|objectifs?|competiti|resultats/],
  ["présentation soignée", /presentation (soignee|correcte|impeccable)|bonne presentation|tenue (correcte|soignee)/, /presentation (soignee|correcte|impeccable)|bonne presentation|tenue (toujours )?(propre|soignee|correcte|impeccable)|impeccable/],
  ["orthographe", /orthograph|sans fautes?|qualites? redactionnelles?|aisance redactionnelle|capacites? redactionnelles?/, /orthograph|voltaire|redact|redig|comptes? rendus?|correct(rice|eur)/],
  ["condition physique", /condition physique|bonne resistance|resistance physique|station debout|endurant|port de charges|porter des charges|charges lourdes|physiquement/, /condition physique|resistant|endurant|port de charges|charges|manutention|demenag|portage|macon|chantier|plong|rugby|trail|musculation|marathon|crossfit|sportif|sportive|travail en exterieur|debout/],
  ["vigilance", /vigilan|respect des (regles|consignes) (de )?securite/, /vigilan|securite|\bepi\b|0 accident|aucun accident/],
];
const reCV = (q) => q[2] || q[1];

const OUTILS = ["excel", "word", "powerpoint", "pack office", "suite office", "office 365", "google workspace", "outlook", "sap", "salesforce", "hubspot", "sage", "cegid", "quickbooks",
  "python", "java", "javascript", "typescript", "react", "angular", "vue", "node", "php", "sql", "power bi", "tableau", "figma", "photoshop", "illustrator", "indesign", "canva",
  "autocad", "revit", "solidworks", "catia", "jira", "notion", "wordpress", "shopify", "git", "docker", "kubernetes", "aws", "azure", "linux", "crm", "erp", "pao", "dao", "wms", "node.js", "mews", "opera", "silae", "capcut", "autodesk", "sketchup", "gmao", "glpi"];

// « Véhicule personnel » est une exigence de mobilité ; « entretien du véhicule » est une tâche.
const PERMIS = /\bpermis\b(?! (de (construire|demolir|travail|feu|visite)|d (amenager|exploitation))\b)|\bvehicule(e)?\b(?= (personnel|exige|indispensable|obligatoire|souhaite|necessaire|requis|apprecie))|^(un )?vehicule$|\b(avec|et|ou|posseder|disposer d|avoir) (un |votre |son )?vehicule\b(?! (de|du|des)\b)/;
const HABILITATION = /\b(caces(\s*r?\s*\d+)?|habilitations?( [a-z]+)?|sst|carte (professionnelle|(de )?conducteur)|(formation|attestation|certificat|certification|habilitation) (a la methode |aux regles |aux normes |en )?haccp|haccp a jour|ssiap\s*\d?|bafa|bafd|cqp|fimo|fco|aipr|psc ?1|pse ?[12]|adr|inscription (a l |au )(ordre|barreau|orias)|(agrement|aptitude) \w+|concours|licence europeenne|permis d exploitation|badge d acces|autorisation d enseigner|certification de \w+ par|certification amf|capacite professionnelle|attestation d aptitude|attestation de (formation|collaborateur|connaissances))\b/;

const ATOUT = /\b((un|une?) (vrai |vraie |gros |reel |petit |serieux |grand |veritable |sacre |bel |precieux )?(plus|atout|avantage|bonus)\b|(sont|seront|seraient|font|feront) des atouts|en atout|appreci(e|es|ee|ees|able|ables)|bonus|idealement|dans l ideal|(est|serait|serai) (l )?ideal|souhaitable|c est (mieux|top|parfait|l ideal)|cerise sur le gateau|facultati\w*|fer(ont|a) la difference|votre candidature se demarquera)\b/;
const SOUHAITEE = /\b(souhaite(e|s|es)?|de preference|si possible|une premiere experience)\b/;
const FORT = /\b(indispensables?|exige(e|s|es)?|obligatoires?|obligatoirement|imperati(f|ve|fs|ves|vement)|requis(e|es)?|necessaires?|vous devez|tu dois|doit|doivent|il (te |vous )?faut|^faut|il faudra|non negociables?|on demande|(est|sont|etre) demandee?s?|demandees?$|essentiel(le|s|les)?|primordial\w*|incontournables?|eliminatoires?|sine qua non|s abstenir|c est la base)\b/;
// Une durée minimale ou une maîtrise demandée valent obligation, sauf si la phrase dit « souhaité ».
const IMPLICITE = /\b(minimum|au moins|au minimum|maitris(e|ez|er)(?! de soi)|titulaire|vous possedez|vous justifiez|(?<!\b(mise|mettre|tenir|tenue|remise) )a jour|en cours de validite)\b/;
// « souhaité mais pas obligatoire », « non exigé » : la négation retire le caractère obligatoire.
const NEGATION = /\b(pas|non|sans etre|ni)\s+(forcement\s+|obligatoirement\s+)?(obligatoire|obligatoirement|oblige|exige|requis|indispensable|necessaire|imperati|demande)\w*/g;
// « ADR non nécessaire », « un diplôme, on s'en fiche » : la phrase dit elle-même qu'elle ne demande rien.
const SANS_EXIGENCE = /\b(pas|non|ni)\s+(forcement\s+)?(obligatoire|oblige|exige|requis|indispensable|necessaire|demande)|\bon s en (fiche|moque|fout)|peu importe|sans importance/;
// « …, idéalement dans le textile » : la précision qui suit ne change pas le niveau de l'exigence principale.
const PRECISION = /\s*[,;(]\s*(idealement|de preference|si possible|voire|notamment|en particulier)\b.*$/;
// Ouverture de l'offre, pas une exigence : « débutant accepté », « pas de diplôme requis », « formation assurée ».
const OUVERTURE = /\b(debutant\w*( \w+)? (accepte|bienvenu)\w*|(nous|on) (formons|forme|te forme|vous forme)\b|tu seras forme\w*|(pas|aucun\w*|sans) (de |d )?(diplome|experience|qualification)s?\b( \w+)?( (requis\w*|exige\w*|necessaire\w*|demande\w*))?|formation (\w+ )?assuree|nous vous formons|vous serez forme\w*|seule votre experience compte|motivation suffit)/;

const SECTION_PROFIL = /^((le |votre |ton |notre )?profils?( (recherche|ideal|attendu|souhaite|type|du candidat|de poste))?|qui (etes|sommes)[- ]vous|qui es[- ]tu|tu es|tu as|vos? (competences|qualites|atouts|aptitudes|savoirs?)|(les |tes )?(competences|qualites|aptitudes|connaissances)(\s+(requises|attendues|recherchees|demandees|cles?|techniques|professionnelles|et qualites|personnelles))*|pre ?requis|pre-requis|requis|ce qu(e|i|on|il|elle|e l on)?\b.{0,45}\b(atten\w+|recherch\w+|cherch\w+|faut|apport\w+|demand\w+)( (chez|de) (toi|vous))?|(nous|on) (attendons|recherchons|cherchons|demandons|attend|cherche|recherche|demande)( de (vous|toi)| chez (vous|toi))?|vous avez|vous etes|qualifications?|savoirs?|savoirs?[- ]faire|savoirs?[- ]etre|exigences|criteres|formation et experience|experience et formation|conditions (requises|d acces)|aptitudes)\b/;
const SECTION_MISSIONS = /^((les |vos |tes |nos )?(missions?|taches?|responsabilites|activites)( principales?)?$|descriptif|description( du poste| de l offre| de la mission)?|le poste|(a propos de |details de )l offre( d emploi)?|au quotidien|(ton|votre) (quotidien|role)|ce que (vous ferez|tu feras).*|mission principale)\b/;
const SECTION_AUTRE = /^((les |vos |tes |nos )?avantages?|ce que (nous|l on|on) (vous |te |t )?(offrons|proposons|offre|propose)|(nous|on) (vous |te |t )?(offrons|proposons|offre|propose)|conditions( d exercice| de travail| proposees)?|remuneration|salaire|package|informations? (complementaires?|pratiques?)|a propos( de nous| de l entreprise| d \w+| du groupe)?|qui sommes[- ]nous|(l |notre |votre )?(entreprise|societe|etablissement|agence|structure)|contexte|process(us)?( de recrutement)?|notre process(us)?|modalites|lieu|contrat|pourquoi nous rejoindre|rejoindre .{0,30}c est( aussi)?|comment postuler|pour postuler|candidatures?|contacts?|date limite)\b/;
// Petits intertitres des offres France Travail (« Expérience », « Formation », « Permis ») : on reste dans le profil.
const SOUS_RUBRIQUE = /^(experiences?|formations?|permis|langues?|competences|savoirs?( et savoir[- ]faire)?|qualifications?|diplomes?|certifications?)$/;
// Listes rangées par importance (« Indispensable », « Souhaité », « Un plus ») : l'intertitre donne le niveau des lignes qui suivent.
const RANG = [
  [/^(pre ?requis|criteres?|competences?|conditions?) (obligatoires?|indispensables?|imperatifs?|exigees?)\b/, "obligatoire"],
  [/^((les )?(criteres |competences |points )?(indispensables?|obligatoires?|imperatifs?|exiges?|exigees?)|must have|ce qu il faut absolument|non negociables?)$/, "obligatoire"],
  [/^((les )?(criteres |competences |points )?(souhaite\w*|attendu\w*)|de preference)$/, "souhaitee"],
  [/^((les |ce qui serait )?(un |petits? )?plus|(les |vos )?(atouts?|bonus)|nice to have|(criteres |competences )?apprecie\w*|(ce qui )?serait un plus)$/, "atout"],
];
// « Salaire : … », « Lieu : … » : une information, pas une attente.
const INFO = /^(notre process\w*|process\w*|package|prise de poste|demarrage|candidatures?|contact|postuler|salaire|remuneration|taux horaire|horaires?|lieu( de travail)?|dates?( de debut| de prise de poste)?|type de contrat|contrat|duree( du travail| hebdomadaire)?|publie\w*|reference|statut|avantages?|poste a pourvoir|qualification|secteur d activite|temps de travail)\b/;
// Sans rubrique « profil » : une phrase qui exprime une attente.
const ATTENTE = /\b(experience|diplome|bac|permis|caces|maitrise|anglais|titulaire|connaissance|connaitre|disponib\w*|a l aise|sachant|savoir (?!plus)|profil|vous avez|tu as|tu es|vous etes (?!(charge|en charge|responsable|amene))|vous (disposez|justifiez|possedez|savez|aimez|parlez|connaissez|acceptez)|tu (sais|aimes|parles|connais|maitrises))\b/;
// Le site ou l'entreprise parle d'autre chose : jamais une attente envers la personne.
const BRUIT = /^(\W*((salaire|remuneration|traitement indiciaire|convention( collective)? \w+|pas de (travail|service|nuit|coupure|dimanche|week)|pour ca il (te|vous) faut$|(on|nous) (veut|voulons) une? \w+)\b|postuler|voir (plus|moins)|lire la suite|envoyer un message|sauvegarder|enregistrer|partager|signaler|suivre|publie\w* (il y a|le|hier|aujourd)|mis\w* en ligne (le|il y a|hier|aujourd)|il y a \d+|\d+ (candidat\w*|vues?|reactions?|commentaires?|abonnes?)|offre (verifiee|sponsorisee|d emploi n)|ref(erence)?\b.{0,30}\d|candidature (simplifiee|a (envoyer|transmettre|adresser))|(postule|postulez)\b|demarrage\b|date limite))|\b(envoy(er|ez|e|ons)|transmettre|adress(er|ez)|joindre|deposer|merci d)\b.{0,60}\b(cv|candidatures?|lettre|mail|courriel)\b|^cv\b.{0,25}\blettre|^[#@]\w+|^candidature\b.{0,60}@/;
const PAIE = /(€|\beuros?\b|\b(brut|net) (par |\/ ?)?(mois|an|heure|annuel|mensuel)|\b(13|14) ?e(me)? mois|tickets? resto|tickets? restaurants?|\bmutuelle\b|\brtt\b|\binteressement\b|\bprime(s)? (de|d|sur)|\bpanier\b|taux horaire|\bacompte|\bremuneration\b|\bsalaire\b|\blogement (possible|fourni)|majorations?\b|conges( payes)?\b|rifseep|\bcnas\b|\bteletravail\b)/;
// L'entreprise se présente : « Nous avons 20 ans d'expérience » n'est pas une exigence.
const EMPLOYEUR = /^((nous|on) (sommes|avons|comptons|proposons|offrons|est|a|aide)\b(?!.*\b(recherch|cherch|besoin))|notre (entreprise|societe|agence|groupe|maison|cabinet|equipe|boutique|savoir faire)|l (entreprise|agence|equipe)|la (societe|maison)|le (groupe|cabinet)|rejoi(gnez|ns)|acteur|leader|depuis \d|implante|avec \d+ ans)\b/;
// Ce qu'un CV ne dit presque jamais, même quand c'est vrai : à confirmer dans la candidature.
const CONDITION = /\b(disponib\w*|horaires?|(tot|tard) le (matin|soir)|week.?ends?|samedis?|dimanches?|jours feries|en soiree|travail (de nuit|poste|en \dx8|en equipe \dx8)|[235]x8|decouches?|astreintes?|deplacements?|mobil(e|ite)( geographique)?|casier( judiciaire)?|(entre |de )?\d{2} (a|et|ans et) \d{2} ans|majeur\w*|moyens? de (locomotion|transport)|propres moyens|aptitude medicale|visite medicale|references? (demandees?|exigees?|souhaitees?|controlables?)|habiter|resider)\b/;

/* ---------- lecture de l'offre ---------- */

function cleanLine(l) {
  return l.replace(/^[^\p{L}\p{N}(«"#@€+]+/u, "").replace(/^\d{1,2}(?:[.)]\d{0,2})+\s+(?=\p{Lu})/u, "").replace(/^\+\s+/, "").replace(/[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u, "").replace(/\s+/g, " ").trim();
}

/** Niveau porté par le texte lui-même, ou null s'il ne dit rien. */
function marqueur(t) {
  const u = t.replace(NEGATION, " "), v = u.replace(PRECISION, "") || u;
  if (ATOUT.test(v)) return "atout";
  if (FORT.test(v)) return "obligatoire";
  if (SOUHAITEE.test(u)) return "souhaitee";
  return IMPLICITE.test(v) ? "obligatoire" : null;
}

// Une abréviation ne finit pas une phrase.
const phrasesDe = (l) => l.split(/(?<!\b(?:ex|etc|env|min|max|cat|art|tel|n|M|Mme|St|Ste|réf|niv|h|bac|av|cf|sept|oct|nov|déc|janv|févr))[.!?;]+\s+(?=[\p{L}\p{Extended_Pictographic}«(])/u).map((s) => s.trim()).filter((s) => s.length > 3);
const VOUS = "(?:vous|tu) (?:avez|as|justifiez|justifies|disposez|disposes|possédez|maîtrisez|maîtrises|êtes|es|connaissez|connais|parlez|parles|savez|sais|acceptez|acceptes|aimez|aimes|faites)";
const VERBE = "(?:d['’e ]\\s?)?(?:savoir|connaître|connaitre|avoir|être|etre|pouvoir|parler|conduire|lire|écrire|maîtriser|accepter|aimer)";
/** Coupe une phrase longue en exigences plus courtes : phrases, « vous avez… », diplôme et expérience, puis « Permis B obligatoire, permis C apprécié ». */
function splitReq(line) {
  const out = [], phrases = line.length < 90 && !/[.!?]\s+\p{L}/u.test(line) ? [line] : phrasesDe(line);
  for (const p of phrases) {
    let bouts = [p];
    const couper = (re) => { bouts = bouts.flatMap((b) => b.split(re).map((s) => s.trim()).filter((s) => s.length > 2)); };
    if ((p.match(/ \+ (?=\p{L})/gu) || []).length && /\b(permis|caces|fimo|fco|carte|habilitation)/i.test(p)) couper(/\s\+\s(?=\p{L})/u);
    if (p.length >= 60) {
      couper(new RegExp(`(?:,\\s+(?:et |mais )?|\\s+(?:et|mais)\\s+)(?=${VOUS}\\b)(?![^(]*\\))`, "iu"));
      // « Il faut savoir tailler, d'avoir une bonne condition physique, et si possible de conduire… » : autant de demandes.
      if (/\b(il (te |vous )?faut|faut|on demande|vous devez|tu dois|savoir|devez)\b/i.test(p)) couper(new RegExp(`,\\s+(?:et\\s+)?(?=${VERBE}\\b)(?![^(]*\\))`, "iu"));
      couper(/,?\s+et (?=(?:si possible|idéalement)\b)(?![^(]*\))/iu);
      couper(/,\s+(?:tout comme|ainsi que|de même que)\s+(?=une? )(?![^(]*\))/iu);
      // Un diplôme et une expérience se jugent chacun de leur côté ; « ou à défaut » reste une alternative.
      bouts = bouts.flatMap((b) => { const m = /(?:,|\s+et)\s+(?:d['’])?(?=(?:une |un |\d+ (?:à \d+ )?ans?|au moins \d)[^,.(]{0,40}expérience)(?![^(]*\))/iu.exec(b); const t = m && fold(b.slice(0, m.index)); return m && (DIPLOMES.some((d) => d.re.test(t)) || DIPLOME_NOMME.test(t)) && !/\bou\b[^,]*$/.test(t) ? [b.slice(0, m.index), b.slice(m.index + m[0].length)] : [b]; });
    }
    const tete = marqueur(fold(bouts[0]).replace(PRECISION, "")), exige = /\b(il (te |vous )?faut|^faut|on demande|vous devez|tu dois|imperativement)\b/.test(fold(bouts[0]));
    bouts.forEach((b, i) => {
      const segs = b.split(/,\s+(?![^()]*\))/);
      // Un segment qui précise (« idéalement dans le textile ») reste attaché à l'exigence qui précède.
      const niv = segs.map((s) => /^\s*(idealement|de preference|si possible|voire|notamment|en particulier|ou|soit|du|de|des|d un\w*)\b/.test(fold(s)) ? null : marqueur(fold(s)));
      const herite = i && exige && !marqueur(fold(b)) && new RegExp(`^${VERBE}\\b`, "iu").test(b) ? tete : i && !marqueur(fold(b)) && /^une? /i.test(b) && tete === "atout" && !/^vous/i.test(b) && bouts.length === 2 && /tout comme|ainsi que|de même que/i.test(p) ? "atout" : null;
      if (niv.filter(Boolean).length < 2) { out.push({ t: b, niv: herite }); return; }
      let cur = []; const l = [];
      segs.forEach((s, k) => { cur.push(s); if (niv[k]) { l.push(cur.join(", ")); cur = []; } });
      if (cur.length) l[l.length - 1] += ", " + cur.join(", ");
      out.push(...l.map((t) => ({ t, niv: null })));
    });
  }
  return out;
}

/** Retire les formules d'ouverture ; null si la ligne n'exprime rien d'autre. */
function sansOuverture(part) {
  if (SANS_EXIGENCE.test(fold(part)) && !ATOUT.test(fold(part).replace(NEGATION, " ")) && !SOUHAITEE.test(fold(part))) {
    const l = part.split(/\s*[,.;]\s+/).filter((m) => !SANS_EXIGENCE.test(fold(m))); part = l.length && l.length < part.split(/\s*[,.;]\s+/).length && !/^[\p{Lu}]*\s*$/u.test(l.join("")) && !/^(anglais|un diplome)/.test(fold(part)) ? l.join(", ") : ""; if (!part) return null;
  }
  const morceaux = part.split(/\s*[,.;:]\s+|,?\s+mais\s+/);
  if (!morceaux.some((m) => OUVERTURE.test(fold(m)))) return part;
  const reste = morceaux.filter((m) => !OUVERTURE.test(fold(m)) && words(m).length);
  return reste.length ? reste.join(", ") : null;
}

/** Les qualités demandées dans une phrase, et ce que la phrase demande d'autre. */
function qualitesDe(phrase) {
  // « … pour vulgariser le droit », « … car le travail est dehors » : le motif ne se juge pas.
  const f = SAVOIR_ETRE.some(([, re]) => re.test(phrase.split(/ (?:pour|car|puisque|sans que|sans qu) /)[0])) ? phrase.split(/ (?:pour|car|puisque|sans que|sans qu) /)[0] : phrase;
  const q = SAVOIR_ETRE.filter(([, re]) => re.test(f)); let reste = f;
  for (const [, re] of q) reste = reste.replace(new RegExp(`(?:${re.source})\\w*`, "g"), " ");
  return { q, reste: idees(reste.replace(/\b(client\w*|clientele|service|physique|ecrite?|orale?|equipe|situations?|tendues?|consignes?|collegues?|gens|rapport|toute epreuve|humeur|matin|soir|securite|regles?|respect)\b/g, " ")).filter(([w]) => !/^[a-z]{1,2}$/.test(w)) };
}

function categorie(t) {
  if (/\b(licences?|qualifications?) (de |en )?(soud|cariste)/.test(t)) return "habilitation";
  if (/\bordre national|\ba l ordre\b/.test(t)) return "habilitation";
  if (/^\W*(au moins |minimum )?(\d+|une?|deux|trois|cinq) (ans?|annees?) (minimum )?(de |d )(metier|pratique|experience|anciennete)/.test(t)) return "experience";
  if (DIPLOMES.some((d) => d.re.test(t)) || DIPLOME_NOMME.test(t) || /\b(diplome|formation (en|de)(?! (l|la|s|nouveaux?|\w+ (utilisateurs|salaries)) )|(?<!(sorties?|sortie|devoirs|a l|dans l) (d )?)ecole)\b/.test(t)) return "diplome";
  if (/\b\d+\s*(a\s*\d+\s*)?ans?\b/.test(t) && /experience/.test(t)) return "experience";
  if (/\bexperience\b/.test(t) || /\b\d+ ans? (minimum |au moins |de |d )+(en|dans|sur|pratique|metier)\b/.test(t)) return "experience";
  if (LANGUES.some((l) => aLangue(t, l)) || FRANCAIS.test(t)) return "langue";
  // Un permis de conduire n'est pas une habilitation : il n'en prend ni la durée ni le financement.
  // Ligne mixte (« CACES ou permis B ») : on reste sur « habilitation », avec une piste neutre.
  if (PERMIS.test(t) && !HABILITATION.test(t)) return "permis";
  if (PERMIS.test(t) || HABILITATION.test(t)) return "habilitation";
  if (OUTILS.some((o) => new RegExp(`\\b${o}\\b`).test(t))) return "outil";
  if (CONDITION.test(t) && idees(t.replace(new RegExp(CONDITION.source, "g"), " ").replace(/\d+\s?h(\d\d)?\b/g, " ")).length <= 3) return "condition";
  const { q, reste } = qualitesDe(t);
  if (q.length && !/\b(manag|encadr)\w*/.test(t) && (words(t).length <= 6 || reste.length <= q.length)) return "savoir-etre";
  return "competence";
}

function intitule(lines) {
  for (const l of lines.slice(0, 6)) {
    const t = cleanLine(l);
    if (t.length >= 4 && t.length <= 80 && !/[.:]$/.test(t) && !SECTION_PROFIL.test(fold(t)) && !SECTION_MISSIONS.test(fold(t)) && !BRUIT.test(fold(t))) return t.replace(/\s*\((h\/f|f\/h)\)\s*/i, " ").replace(/\s+(h\/f|f\/h)\s*$/i, "").trim();
  }
  return "Poste sans intitulé";
}

/** Rubrique annoncée par un intertitre (« Votre profil », « Missions : »), ou null pour une phrase ordinaire. */
function rubrique(c, f) {
  for (const [nom, re] of [["profil", SECTION_PROFIL], ["missions", SECTION_MISSIONS], ["autre", SECTION_AUTRE]]) {
    const m = f.match(re); if (!m) continue;
    const reste = f.slice(m[0].length).replace(/[\s:?!.]+$/, "").trim();
    // « Vous êtes rigoureux » est une attente, « Vous êtes : » un intertitre.
    if (!reste || /[:?]$/.test(c) || (reste.split(" ").length <= 2 && !/^(vous|tu|on|nous|ce qu)/.test(m[0]))) return nom;
  }
  return null;
}

/**
 * @param {string} texte texte de l'offre
 * @returns {{intitule, contrat, experienceAns, diplome, exigences: {id, texte, niveau, categorie, eliminatoire}[], missions: string[], savoirEtre: string[], outils: string[], langues: string[]}}
 */
export function profilCible(texte) {
  const raw = String(texte || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const t = fold(raw), MAX = 20;

  let section = "inconnue", sous = null, rang = null;
  const rangs = new Map();
  const reqLines = [], missions = [], loose = [], ailleurs = [];
  const dehors = (c) => BRUIT.test(fold(c)) || EMPLOYEUR.test(fold(c));
  for (const l of lines) {
    let c = cleanLine(l); const f = fold(c).replace(/[:\s]+$/, "").trim();
    if (!c || BRUIT.test(f)) continue;
    // Un rang hors rubrique ouvre le profil ; dans les missions ou les avantages, ce n'est pas une exigence.
    const rg = (c.length < 40 || (/:$/.test(c) && c.length < 110)) && section !== "autre" && RANG.find(([re]) => re.test(f));
    if (rg) { rang = rg[1]; section = "profil"; sous = null; continue; }
    if (c.length < 70) { const r = rubrique(c, f); if (r) { section = r; sous = null; rang = null; continue; } }
    // « Missions : accueil… » ou « Salaire : … » sur une seule ligne.
    const deux = c.indexOf(":");
    if (deux > 0 && deux < 40) {
      const tete = fold(c.slice(0, deux)).trim(), reste = c.slice(deux + 1).trim();
      const r = reste && tete.split(" ").length <= 7 ? rubrique(tete + ":", tete) : null;
      if (r === "profil" || r === "missions") { section = r; sous = null; rang = null; c = reste; }
      else if (INFO.test(tete) || r === "autre") { ailleurs.push(reste); continue; }
    }
    if (SOUS_RUBRIQUE.test(f)) { sous = f; continue; }
    if (c.length < 3) continue;
    if (sous === "permis" && !/\bpermis\b/.test(fold(c))) c = "Permis " + c;
    if (section === "profil") { reqLines.push(c); if (rang) rangs.set(c, rang); }
    else if (section === "missions") missions.push(c);
    else if (section === "inconnue") loose.push(c);
    else ailleurs.push(c);
  }
  // Hors de la rubrique « profil », seules comptent les phrases qui expriment une attente.
  const libres = loose.concat(missions).flatMap((c) => (c.length > 90 ? phrasesDe(c) : [c]));
  const attend = (c) => { const f = fold(c); return !EMPLOYEUR.test(f) && (!PAIE.test(f) || (FORT.test(f) && ATTENTE.test(f))) && (marqueur(f) || ATTENTE.test(f) || SAVOIR_ETRE.some(([, re]) => re.test(f)) && /\b(vous|tu|quelqu un|une personne|etes|etre|sens|profil|attend\w*|demand\w*|recherch\w*|cherch\w*)\b/.test(f)); };
  const titres = (c) => { const f = fold(c); return FORT.test(f.replace(NEGATION, " ")) && !EMPLOYEUR.test(f) && ["diplome", "habilitation", "permis", "langue"].includes(categorie(f)); };
  const source = reqLines.length ? reqLines.concat(libres.filter(titres)) : libres.filter(attend);
  // Un permis exigé au détour d'un paragraphe sur les conditions compte autant que s'il était dans le profil.
  for (const c of ailleurs) for (const m of c.matchAll(/permis\s+[A-E]{1,2}\d?\b[^.,;()]*/gi)) if (FORT.test(fold(m[0]).replace(NEGATION, " "))) source.push(m[0]);

  const exigences = []; const vus = new Set(), title = new Set(racinesDe(intitule(lines)));
  boucle: for (const line of source) {
    if (reqLines.length && dehors(line)) continue;
    for (const { t: brut, niv } of splitReq(line)) {
      const part = sansOuverture(brut)?.replace(/^(et|mais|puis|donc|enfin|,)\s+/i, "");
      if (!part) continue;
      const f = fold(part), qual = SAVOIR_ETRE.some(([, re]) => re.test(f));
      if (BRUIT.test(f) || (PAIE.test(f) && !ATTENTE.test(f) && !FORT.test(f))) continue;
      // Clé de doublon : les lettres seules comptent (« permis B » n'est pas « permis C »).
      const cle = f.split(/[^a-z0-9+#]+/).filter((w) => w && !STOP.has(w)).map(stem).sort().join(" ") || (qual ? f : "");
      if (!cle || vus.has(cle) || (!words(part).length && !/\d\s*(ans?|mois)\b/.test(f) && !qual)) continue;
      vus.add(cle);
      const cat = categorie(f);
      // Sans rubrique « profil », la ligne qui ne fait que redire l'intitulé (« Cariste CACES 1-3-5 ») n'est pas une demande de plus.
      if (!reqLines.length && !marqueur(f) && line === loose[0] && racinesDe(part).some((w) => title.has(w)) && lines[0].includes(line.slice(0, 20))) continue;
      const niveau = marqueur(f) || niv || rangs.get(line) || "souhaitee";
      const eliminatoire = niveau === "obligatoire" && (cat === "diplome" || cat === "habilitation" || cat === "permis");
      exigences.push({ id: `e${exigences.length + 1}`, texte: part.replace(/[.;,]$/, ""), niveau, categorie: cat, eliminatoire });
      if (exigences.length >= MAX) break boucle;
    }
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
const EN_COURS = /^objectif|\balternance (en|de) (bts|but|licence|master|bac|cap)\b|\ben cours\b(?! de validite)|\ben preparation\b|\bprevue?s?\b|\ba venir\b|\bexamen\b|\bnon (termine|valide|obtenu|acheve)\w*|\bpas (termine|valide|obtenu|fini)\w*|\babandon|\bniveau (bac|bts|cap|bep|licence|dut)\b|\bannee ifsi\b/;
const niveauDe_ = (t) => DIPLOMES.filter((d) => d.re.test(t)).reduce((m, d) => Math.max(m, d.niveau), 0);

// Ce que le CV dit ne pas avoir, ou ne faire que souhaiter : « pas de CACES », « permis suspendu », « je souhaite devenir… ». Jamais une preuve.
const NIE = /^objectif|\b(pas (de|d|encore|le|la)|aucune?|jamais|sans (permis|diplome|experience|caces|vehicule|voiture)|n ai pas|n ayant pas|a (re)?passer|(suspen|annul|invalid|retir)\w*|repassage|je compte|j aimerais|je (souhaite|voudrais|veux|cherche|recherche)|souhait(e|ant) (devenir|evoluer|me|travailler|integrer|rejoindre|passer)|en recherche|a la recherche|mon objectif|projet de|recherche d emploi)\b(?! (de )?(retard|absence|accident|infraction|rappel)s?)/;
// Un acquis dit faible : « notions », « bases ». Il ne prouve pas une maîtrise.
const FAIBLE = /\b(notions?|bases?(?! de donnees)|debutant\w*|decouverte|initiation|introduction|quelques (requetes|pieces|visuels|notions|bases)|scolaire)\b/;
const PERIME = /(recyclage|renouvellement|mise a jour) (non|pas)\b|\bperime|\bexpire|\bplus valable|\bnon (recycl\w*|renouvel\w*|valide|a jour)/;

/** Le CV en morceaux qui comptent comme preuves, avec ses périodes. */
function lireLeCv(cv) {
  const lignes = cv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), dits = [], surs = [];
  for (const l of lignes) {
    const p = fold(l), nie = NIE.test(p);
    // Dans une ligne qui nie quelque chose, on garde les autres morceaux ; un permis suspendu ou un projet emporte toute la ligne.
    const garde = !nie ? l : /\b(suspen|annul|invalid|repass|a passer|a repasser|je compte|souhait|recherche)/.test(p) ? l.split(/\.\s+/).filter((x) => !NIE.test(fold(x))).join(". ") : l.split(/\s*[.,;(|]\s*|\s+mais\s+/).filter((x) => !NIE.test(fold(x))).join(", ");
    if (!garde.trim()) continue;
    dits.push(garde);
    const sur = FAIBLE.test(fold(garde)) ? garde.split(/\s*[,;|•·]\s*|\s{2,}|\)\s*/).filter((x) => !FAIBLE.test(fold(x))).join(", ") : garde;
    if (sur.trim()) surs.push(sur);
  }
  const { exps } = rangerCv(cv), now = new Date().getFullYear();
  const blocs = exps.filter((e) => !e.pause).map((e) => ({ spans: e.spans.map((s) => [s.de, s.a]), mois: e.spans.length ? 0 : e.mois || (e.seule && e.seule <= now ? 2 : 0), date: e.spans.length > 0 || !!e.seule, texte: e.texte }))
    .filter((b) => b.texte && (b.date || b.mois));
  // « 15 ans d'expérience », « déménageur depuis 6 ans » : ce que la personne affirme sans dates.
  const dit = Math.max(0, ...lignes.map((l) => { const m = /\b(\d{1,2})\s*ans? (d )?(experience|metier|pratique|anciennete)|\bdepuis (\d{1,2}) ans\b|(?:\||–|-)\s*(\d{1,2}) ans\s*$|\b(\d{1,2}) ans (aupres|dans|en|comme|chez) /.exec(fold(l)); return m && !/danse|boxe|sport|musique|foyer/.test(fold(l)) ? Number(m[1] || m[4] || m[5] || m[6]) : 0; }));
  const texte = dits.join("\n");
  return { cv, lignes: dits, texte, tcv: fold(texte), tout: fold(cv), sCV: enrichir(texte), surs: enrichir(surs.join("\n")), blocs, dit, sens: blocs.map((b) => enrichir(b.texte)) };
}

/** Années d'expérience d'après les dates du CV, en ne gardant que les périodes qui passent le filtre. */
function annees(blocs, filtre = () => true) {
  const garde = blocs.filter(filtre);
  const spans = garde.flatMap((b) => b.spans).sort((x, y) => x[0] - y[0]);
  let total = 0, cur = null;
  for (const s of spans) {
    if (!cur || s[0] > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [...s]; } else cur[1] = Math.max(cur[1], s[1]);
  }
  if (cur) total += cur[1] - cur[0];
  return total + garde.reduce((n, b) => n + b.mois, 0) / 12;
}

const abreger = (l) => (l && l.length > 140 ? l.slice(0, 137) + "…" : l);
/** Morceau du CV où le terme apparaît, pour montrer la preuve. */
function preuve(C, termes) {
  let best = null, bestN = 0;
  for (const l of C.lignes) {
    const s = enrichir(l);
    const n = termes.filter((x) => s.has(x) || s.has(stem(x))).length;
    if (n > bestN) { best = l; bestN = n; }
  }
  return abreger(best);
}

/* ---------- comparaisons par type d'exigence (0 absente, 1 partielle, 2 présente) ---------- */

/** L'exigence sans ses formules de niveau. */
const nue = (s) => fold(s).replace(/\((pas|nous|on|c est|car|debutants?)\b[^)]*\)/g, " ").replace(/\b(car|puisque|parce qu\w*)\b.*$/, " ").replace(NEGATION, " ").replace(/\b(a jour|en cours de validite|un (vrai |gros |petit )?plus|c est mieux|obligatoirement|imperativement|la base)\b/g, " ");
const ideesDe = (s) => { const l = idees(nue(s)); return l.length ? l : racinesDe(nue(s)).map((w) => [w]); };

function parMots(l, C) {
  if (!l.length) return { niv: 0 };
  const juge = (s) => { const n = vues(l, s), r = n / l.length; return (l.length <= 2 ? n === l.length : r >= 0.6) ? 2 : n >= 1 && r >= 0.25 ? 1 : 0; };
  const niv = juge(C.sCV);
  return { niv, faible: niv === 2 && juge(C.surs) < 2 };
}

const CAT_PERMIS = { am: "am", bsr: "am", a1: "a1", a2: "a2", a: "a", b: "b", be: "be", b96: "be", c1: "c1", c1e: "c1e", c: "c", ce: "ce", d1: "d1", d: "d", de: "de", pl: "c", spl: "ce", vl: "b", "poids lourd": "c", "poids lourds": "c" };
/** Catégories de permis citées (« permis B, C et CE », « permis poids lourd »), avec « ou » si l'une suffit. */
function permisCites(texte) {
  // « Permis B, c'est indispensable », « permis B à jour », « permis B d'au moins 3 ans » : ces lettres-là ne sont pas des catégories.
  const t = texte.replace(/\bc (est|etait)\b/g, "  $1").replace(/\ba (jour|l|la|minima|defaut|ce|partir)\b/g, "  $1").replace(/\bd (ici|au|un|une|autres?)\b/g, "  $1").replace(/\bde (vehicule|conduire|conduite|plus|moins|travail|3|2)\b/g, "  $1");
  const cats = new Set(); let ou = false;
  for (const m of t.matchAll(/\b(?:permis|bsr)\s*:?\s*((?:(?:poids lourds?|b96|c1e|d1e|bsr|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b(?:\s|,|\/|-|\+|&|\bet\b|\bou\b)*)+)/g)) {
    for (const c of m[1].match(/poids lourds?|\b(b96|c1e|d1e|bsr|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b/g) || []) cats.add(CAT_PERMIS[c] || c);
    if (/\bou\b|\//.test(m[1])) ou = true;
  }
  if (/\bbsr\b/.test(t)) { cats.add("am"); if (/\bou (le |un )?(bsr|permis am)/.test(t)) ou = true; }
  return { cats: [...cats], ou };
}
function parPermis(f, C) {
  const vu = f.replace(/vehicules? (leger|de (service|fonction|societe|l entreprise)|fourni\w*|mis a disposition)/g, "");
  const req = permisCites(f), vehicule = /\bvehicul\w*|\b(ta|votre) voiture\b/.test(vu);
  if (!req.cats.length && !vehicule) return null;
  const cv = new Set(permisCites(C.tcv).cats), enCoursCv = /\bpermis (b )?en (cours|preparation)\b/.test(C.tout);
  // Un permis supérieur couvre le permis inférieur (CE comprend C, tout permis lourd suppose le B).
  const a = (c) => cv.has(c) || (c === "c" && cv.has("ce")) || (c === "c1" && (cv.has("c") || cv.has("ce"))) || (c === "b" && ["c", "ce", "c1", "d", "be"].some((x) => cv.has(x))) || (c === "am" && ["a", "a1", "a2", "b"].some((x) => cv.has(x)));
  const n = req.cats.filter(a).length, enCours = !n && enCoursCv && !/suspen|repass|annul/.test(C.tout);
  const auto = /\b(vehicul\w*|voiture|scooter)\b/.test(C.tcv);
  // « Permis B depuis 3 ans » : l'année d'obtention, quand le CV la donne, tranche.
  const veut = /\bdepuis (?:plus de |au moins )?(\d) ans|(\d) ans de permis/.exec(f), obtenu = veut && C.lignes.map(fold).filter((l) => /\bpermis\b/.test(l)).map((l) => /(?:obtenu|depuis|en|\() ?(?:\w+ )?(20\d\d|19\d\d)/.exec(l)?.[1]).find(Boolean);
  const jeune = obtenu && new Date().getFullYear() - obtenu < Number(veut[1] || veut[2]);
  if (jeune) return { niv: 0, termes: ["permis"], note: `Permis obtenu en ${obtenu} d'après votre CV : l'offre demande ${veut[1] || veut[2]} ans.` };
  let niv = !req.cats.length ? (auto || cv.size ? (auto ? 2 : 1) : 0) : (req.ou ? n > 0 : n === req.cats.length) ? 2 : n || enCours ? 1 : 0;
  if (niv === 2 && vehicule && !auto) niv = 1;
  return { niv, enCours, termes: ["permis"], note: enCours ? "Le CV indique un permis en cours : il n'est pas encore obtenu." : /suspen|repassage|annul/.test(C.tout) && !n && /permis/.test(C.tout) ? "Votre CV parle d'un permis suspendu ou à repasser : il ne compte pas tant qu'il n'est pas rendu." : niv === 2 && /\bdepuis\b/.test(f) ? "L'ancienneté du permis ne se lit pas dans le CV : précisez l'année d'obtention." : "" };
}

/** CACES : les catégories demandées doivent toutes figurer dans le CV, dans la même norme (R489, R482…). */
function cacesCites(t) {
  const cats = new Set(), normes = new Set(); let vu = false;
  for (const m of t.matchAll(/\bcaces\b((?:\s|,|:|\(|\)|\.|\/|-|\bet\b|\bou\b|\br\s?\d{3}\b|\bcat\w*\b|\bn°?\s?|\b\d{1,2}[a-z]?\b(?!\s?(?:ans?|annees?|mois|jours?|heures?|postes?)\b)|\b[a-g]\d?\b(?! (?:jour|l|la|venir)\b))*)/g)) {
    vu = true;
    for (const r of m[1].match(/\br\s?\d{3}\b/g) || []) normes.add(r.replace(/\s/g, ""));
    for (const c of m[1].replace(/\br\s?\d{3}\b/g, " ").match(/\b\d{1,2}[a-z]?\b|\b[a-g]\d?\b/g) || []) cats.add(c);
  }
  return { vu, cats: [...cats], normes };
}
function parCaces(f, C) {
  const req = cacesCites(f); if (!req.vu) return null;
  const cv = cacesCites(C.lignes.map(fold).filter((l) => !PERIME.test(l)).join("\n"));
  if (cv.vu && req.normes.size && cv.normes.size && ![...req.normes].some((r) => cv.normes.has(r))) return { niv: 0, termes: ["caces"], note: `Votre CV cite un CACES ${[...cv.normes].join(", ").toUpperCase()}, l'offre demande ${[...req.normes].join(", ").toUpperCase()} : ce n'est pas la même conduite.` };
  const n = req.cats.filter((c) => cv.cats.includes(c)).length, niv = !cv.vu ? 0 : n === req.cats.length ? 2 : n || !cv.cats.length ? 1 : 0;
  return { niv, termes: ["caces"], note: cv.vu && niv < 2 ? "Votre CV cite un CACES, mais pas toutes les catégories demandées." : "" };
}

// Mots qui entourent un sigle sans rien prouver à eux seuls (« permis ADR », « habilitation électrique BR »).
const GENERIQUE_TITRE = new Set("permis formation habilitation electrique certification carte attestation titre connaissance regle niveau niveaux".split(" ").map(stem).concat("=elec"));
const PAS_SIGLE = new Set("cdi cdd hf fh cap bep bts dut but bac bp vl pl spl et ou rtt ok sas sarl srl tpe pme esn xp tu vous oui non jour".split(" "));
const MAJ = /\b[A-Z][A-Z0-9]{1,6}\b/g;
/** Sigles de l'exigence (AIPR, HACCP, B1V…) : ils doivent figurer tels quels dans le CV. */
function parSigles(texte, f, C) {
  // Une phrase tout en capitales n'est pas une suite de sigles.
  const brut = String(texte), cries = (brut.match(/\p{Lu}/gu) || []).length > (brut.match(/\p{Ll}/gu) || []).length;
  const sigles = new Set((cries ? [] : brut.match(MAJ) || []).map(fold).filter((s) => !PAS_SIGLE.has(s) && !STOP.has(s) && !REMPLISSAGE.has(s) && !CAT_PERMIS[s] && !FORT.test(s) && new RegExp(`\\b${s}\\b`).test(f)));
  for (const m of f.matchAll(/\b(haccp|sst|aipr|fimo|fco|ssiap|bafa|psc ?1|pse ?[12]|adr|afgsu|cnaps)\b/g)) sigles.add(m[1].replace(" ", ""));
  if (!sigles.size) return null;
  const jetons = new Set(C.tcv.replace(/\b(psc|pse) ([12])\b/g, "$1$2").split(/[^a-z0-9]+/));
  const l = [...sigles], sens = (s) => { const g = idees(s)[0]; return !!g && g[0].startsWith("=") && C.sCV.has(g[0]); };
  const TITRE = /^(haccp|sst|aipr|fimo|fco|ssiap|bafa|psc1|pse[12]|adr|afgsu|cnaps|ipaf|certiphyto|toeic)$/;
  const vus = l.filter((s) => jetons.has(s) || (!TITRE.test(s) && (C.sCV.has(stem(s)) || sens(s)))), n = vus.length;
  // « Notions réseau (TCP/IP, DNS, DHCP, VPN) » : des exemples, pas une liste à cocher. « Carte pro CNAPS » : l'un nomme l'autre.
  const suffit = n === l.length || (/\(/.test(brut) && n / l.length >= 0.5) || (/\bou\b|\btype\b|\bex\b|\bcomme\b/.test(f) && n > 0);
  let niv = suffit ? 2 : n ? 1 : 0, note = "";
  // « AFGSU niveau 2 » n'est pas « AFGSU niveau 1 ».
  const num = (t, s) => new RegExp(`\\b${s} ?(?:niveau )?(\\d)\\b`).exec(t)?.[1];
  for (const s of vus) { const a = num(f, s), b = num(C.tcv, s); if (niv === 2 && a && b && b < a) { niv = 1; note = `Votre CV indique le niveau ${b}, l'offre demande le niveau ${a}.`; } }
  return { niv, note, termes: l.map(stem), sigles: l.map(stem) };
}

// Durée de validité des titres qui se recyclent, en années.
const VALIDE = [[/\bsst\b/, 2], [/\bafgsu\b/, 4], [/\bssiap\b/, 3], [/\bfco\b|\bfimo\b|\bcaces\b/, 5]];
/** Un titre demandé « à jour » alors que le CV donne une date trop ancienne, ou dit qu'il est périmé. */
function perime(f, C) {
  const v = VALIDE.find(([re]) => re.test(f)); if (!v) return "";
  const l = C.cv.split("\n").map(fold).filter((x) => v[0].test(x)); if (!l.length) return "";
  if (l.some((x) => PERIME.test(x))) return "Votre CV dit que ce titre n'est plus à jour.";
  if (!/\b(a jour|validite|valide)\b/.test(f) || l.some((x) => /recycl|a jour|valable|valide|renouvel/.test(x))) return "";
  const an = Math.max(0, ...l.flatMap((x) => (x.match(/\b20\d{2}\b/g) || []).map(Number)));
  return an && new Date().getFullYear() - an > v[1] ? `Daté de ${an} dans votre CV : si vous l'avez recyclé depuis, écrivez l'année du recyclage.` : "";
}

const EXPERIENCE_VAUT = /\bou\b[^.]{0,30}\bexperience\b|\ba defaut\b[^.]*\bexperience\b/;
/** Diplôme : niveau, nom (DEAS, BTS SIO…) et spécialité, alternative par alternative (« CAP X ou Bac pro Y »). */
function parDiplome(e, f, C, profil) {
  const cv = C.cv, propres = new Set(C.lignes.map(fold));
  const dip = (l) => DIPLOMES.some((d) => d.re.test(l)) || DIPLOME_NOMME.test(l) || /\b(diplome|titre|formation|certificat|concours|cap|bep|bpa?|btsa?|dts|capes|cqp|bepecaser|licence|master)\b/.test(l) || Object.values(NOMMES).some((re) => re.test(l));
  const lignes = cv.split("\n").map(fold).filter(dip), dites = [...propres].filter(dip);
  // « Je compte passer… » ne compte pas ; « en cours » compte comme en cours.
  const acquis = dites.filter((l) => !EN_COURS.test(l)).join("\n"), tous = lignes.filter((l) => !/\bje (compte|souhaite|voudrais)|\bprojet\b|\bpas de diplome/.test(l)).join("\n");
  const demande = f.replace(EXPERIENCE_VAUT, " "), xp = EXPERIENCE_VAUT.test(f), enCoursOk = /en cours (d obtention|de preparation|de formation|de validation)/.test(f);
  const sigles = (String(e.texte).match(MAJ) || []).map(fold).filter((s) => !PAS_SIGLE.has(s) && !NOMMES[s] && !DIP_GENERIQUE.has(s) && !STOP.has(s) && !FORT.test(s) && !REMPLISSAGE.has(s) && s !== "h" && s !== "f");
  const equivalent = /\bequivalen/.test(f) && !xp, oblig = e.niveau === "obligatoire" && !equivalent;
  // « BTS SAM option RH, BUT GEA, licence pro » entre parenthèses : des exemples qui conviennent aussi.
  const exemples = [...demande.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split(/\s*,\s*|\s+ou\s+/)).filter((x) => (DIPLOMES.some((d) => d.re.test(x)) || DIPLOME_NOMME.test(x) || /^titre \w/.test(x)) && !/^ex\b/.test(x));
  const sansPar = demande.replace(/\([^)]*\)/g, " ").replace(/\bbac ?\+ ?(\d) ?(?:\/|a|ou) ?(?:bac ?)?\+? ?(\d)\b/g, "bac +$1");
  let alts = sansPar.split(/\s+ou\s+|\s*\/\s*(?=[a-z])|,\s+(?=(?:d un |du |de |d une |un |une |le |la )?(?:titre|cap|bep|bts|but|dut|licence|master|bac|de[a-z]{1,3}s?|dcg|dscg)\b)/).concat(exemples).map((a) => a.trim()).filter(Boolean);
  const info = alts.map((a) => {
    const niv = DIPLOMES.filter((d) => d.re.test(a)).map((d) => d.niveau);
    const noms = Object.entries(NOMMES).filter(([, re]) => re.test(a)).map(([k]) => k).concat(sigles.filter((s) => new RegExp(`\\b${s}\\b`).test(a)));
    const spec = noms.length ? [] : idees(a.split(" ").filter((w) => !DIP_GENERIQUE.has(w) && !/^bac/.test(w)).join(" ")).filter(([w]) => w.startsWith("=") || (/[a-z]{2}/.test(w) && !DIP_GENERIQUE.has(w)));
    return { a, req: niv.length ? Math.min(...niv) : 0, noms, spec };
  }).filter((x) => x.req || x.noms.length || x.spec.length);
  // « CAP ou BEP maçonnerie » : la spécialité de la dernière alternative vaut pour les autres.
  const derniere = info[info.length - 1 - exemples.length] || info[info.length - 1];
  for (const x of info) if (!x.spec.length && !x.noms.length && derniere?.spec.length) x.spec = derniere.spec;
  // Aucun diplôme, mais l'offre accepte l'expérience : elle se compte dans le même domaine.
  const parXp = () => {
    if (!xp) return null;
    const domaine = info.flatMap((x) => x.spec).filter((g, i, l) => l.findIndex((h) => h[0] === g[0]) === i), m = /a defaut\b.*|\bou\b[^.]*experience.*/.exec(f)?.[0] || "";
    const ans = Number(/(\d{1,2}) ans/.exec(m)?.[1] || 0), dans = /\b(aupres|dans|en|comme|avec) (de |d |des |du |le |la |les )?(.+)/.exec(m.replace(/en (equipe|cours)/, ""))?.[3];
    const l = dans && idees(dans).length ? idees(dans) : domaine.length ? domaine : idees(profil?.intitule || "").slice(0, 3), n = anneesDans(l, C);
    return n.fort >= (ans || 2) ? { niv: 2, termes: l.flat(), note: `L'offre accepte l'expérience à la place du diplôme : environ ${dire(n.fort)} dans ce domaine d'après vos dates.` } : n.fort > 0 ? { niv: 1, termes: l.flat(), note: `L'offre accepte l'expérience à la place du diplôme, mais vos dates n'en montrent qu'environ ${dire(n.fort)}.` } : null;
  };
  if (!info.length) {
    const ok = niveauDe_(acquis) > 0 || /\b(diplome|titre professionnel)\b/.test(acquis);
    return ok ? { niv: 2, termes: ["diplom"] } : parXp() || { niv: 0, termes: ["diplom"] };
  }
  const reNom = (k) => NOMMES[k] || new RegExp(`\\b${k}\\b`);
  const juge = (x, txt) => {
    const lvl = !x.req || niveauDe_(txt) >= x.req, nom = x.noms.every((k) => reNom(k).test(txt)), s = enrichir(txt);
    const spec = !x.spec.length || x.spec.some((g) => g.some((w) => s.has(w)));
    return { lvl, nom, spec, ok: lvl && nom && spec, proche: x.req && niveauDe_(txt) === x.req - 1 };
  };
  let best = { niv: 0, termes: [], note: "" };
  for (const x of info) {
    const j = juge(x, acquis), termes = x.noms.length ? x.noms : x.spec.length ? x.spec.flat() : ["diplom"];
    let niv, note = "";
    if (j.ok) niv = 2;
    else if (juge(x, tous).ok) { niv = enCoursOk ? 2 : 1; note = enCoursOk ? "" : /\bniveau (bac|bts|cap|bep|licence|dut)\b|non (obtenu|valide|termine)/.test(tous) ? "Le CV ne dit pas ce diplôme obtenu." : "Le CV indique ce diplôme en cours : il n'est pas encore obtenu."; }
    else if (j.lvl && !x.noms.length && x.spec.length) { niv = oblig ? 0 : 1; note = "Le niveau y est, mais pas dans la spécialité demandée."; }
    else if (j.lvl && equivalent) niv = 1;
    else if (j.proche && j.nom && j.spec && !oblig) niv = 1;
    else { niv = 0; if (j.lvl && x.noms.length) note = "Le CV montre un diplôme de ce niveau, mais pas celui demandé."; }
    if (niv > best.niv || (!best.note && note && niv === best.niv)) best = { niv, termes, note, enCours: niv === 1 && !j.ok && juge(x, tous).ok };
  }
  if (best.niv < 2) { const x = parXp(); if (x && x.niv > best.niv) return x; }
  const nivCV = niveauDe_(acquis);
  if (!best.note) best.note = nivCV ? `Niveau lu dans votre CV : ${DIPLOMES.find((d) => d.niveau === nivCV)?.nom}.` : best.niv ? "" : "Aucun diplôme reconnu dans le CV.";
  return best;
}

const dire = (ans) => ans < 1 ? `${Math.max(1, Math.round(ans * 12))} mois` : `${Math.round(ans * 10) / 10} an${ans >= 2 ? "s" : ""}`.replace(".", ",");
/** Années passées dans un domaine : « fort » quand la période en parle vraiment, « voisin » quand elle n'en partage qu'un mot. */
function anneesDans(l, C) {
  const seuil = l.length <= 2 ? 1 : 0.5, partout = l.length > 1 && vues(l, C.sCV) === l.length;
  // « Développement JavaScript » : la période dit développeur, la rubrique Compétences dit JavaScript.
  const part = C.sens.map((s) => { const n = l.length ? vues(l, s) / l.length : 0; return n >= 0.5 && partout && vues([l[0]], s) ? 1 : n; });
  const fort = annees(C.blocs, (b) => part[C.blocs.indexOf(b)] >= seuil), voisin = annees(C.blocs, (b) => part[C.blocs.indexOf(b)] > 0);
  // Une durée affirmée (« 8 ans auprès des anciens ») vaut quand les dates ne disent rien de plus.
  return { fort, voisin, n: part.filter((x) => x >= seuil).length };
}
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10 };
/** Expérience demandée : la durée se compte sur les périodes du CV qui parlent du même domaine. */
function parExperience(e, brut, C, profil) {
  const f = brut.replace(/\b(une?|deux|trois|quatre|cinq|six|sept|huit|dix)(?= (ans?|annees?)\b)/g, (x) => NOMBRES[x]).replace(/\(\s*(\d)/g, " $1");
  // « 3 ans d'expérience », « expérience de 6 mois minimum », « au moins 1 an » ; pas « enfants de 3 à 6 ans ».
  const m = f.match(/(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\s*(?:minimum\s*|au moins\s*)?(?:d\s*|de\s*)?(experience|pratique|anciennete)/)
    || f.match(/experience\b((?:\s+\S+){0,5}?)\s+(?:de|d au moins|minimum de|d)\s+(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\b/)
    || f.match(/\b(?:au moins|minimum|minimum de)\s+(\d{1,2})\s*(ans?|annees?|mois)\b|(\d{1,2})\s*(ans?|annees?|mois)\s+(?:minimum|au moins|et plus|reussis?)\b/);
  const chiffre = m && !(m[0].startsWith("experience") && /enfant|age|jeune|eleve/.test(m[1]));
  const [nb, unite] = !chiffre ? [0, ""] : m[0].startsWith("experience") ? [m[2], m[3]] : m[1] ? [m[1], m[2]] : [m[3], m[4]];
  const req = Number(nb) / (unite === "mois" ? 12 : 1);
  // Le domaine : ce qui suit « expérience en… », sans la précision ni la durée ; à défaut, le métier de l'offre.
  const net = f.replace(PRECISION, "").replace(/\b\d+ ?(a \d+ )?(ans?|annees?|mois)?\b/g, " ").replace(/\b(domaines?|secteurs?|metiers?|postes?|confirme\w*|alternances?|stages?|comprise?s?|inclus\w*|deja|vous|tu|sur (un |le |ce )?(poste|metier) \w+|jour|cette|appreci\w*|forme\w*|debutants?|bienvenus?|reussie?|jobs?|quel\w* que soit)\b/g, " ").replace(new RegExp(FORT.source, "g"), " ").replace(new RegExp(ATOUT.source, "g"), " ");
  const apres = /\bexperience\w*(?: \w+)?\s+(?:en|dans|aupres|de|d|du|des|comme|sur|avec|au|a)\b\s*(.*)$/.exec(net)?.[1].split(/[,;:.(]/)[0];
  const lister = (s) => s.split(/\s+ou\s+/).map((x) => idees(x)).filter((l) => l.length);
  let alts = apres ? lister(apres) : []; if (!alts.length) alts = lister(net.replace(/\([^)]*\)/g, " "));
  const metier = !alts.length; if (metier) { const l = idees((profil?.intitule || "").split(/\s[|·–—-]\s|,/)[0]).slice(0, 3); if (l.length && !/poste sans intitule/.test(fold(profil?.intitule))) alts = [l]; }
  const total = Math.max(annees(C.blocs), 0), termes = alts.flat(2);
  const juge = (ans) => ans >= req - 0.1 ? 2 : ans >= Math.min(req / 3, 0.45) && ans > 0 ? 1 : 0;
  if (!C.blocs.length) {
    if (C.dit && alts.some((l) => vues(l, C.sCV) / l.length >= 0.5)) return { niv: juge(C.dit), termes, note: `Votre CV annonce ${C.dit} ans, sans dates : ajoutez-les, un recruteur les cherche.` };
    return chiffre ? { niv: 1, termes, note: "Le CV n'a pas de périodes datées : impossible de compter les années." } : null;
  }
  if (!alts.length) return chiffre ? { niv: juge(total), termes, note: `Environ ${dire(total)} d'après les dates de votre CV.` } : null;
  let r = null;
  for (const l of alts) {
    const d = anneesDans(l, C); let x;
    if (d.fort > 0 || d.n) { const ans = Math.max(d.fort, C.dit && vues(l, C.sCV) / l.length >= 0.6 ? Math.min(C.dit, d.fort + 3) : 0); x = chiffre ? { niv: juge(ans), note: `Environ ${dire(ans)} dans ce domaine d'après les dates de votre CV.` } : { niv: 2, note: d.fort >= 0.5 ? `Environ ${dire(d.fort)} dans ce domaine d'après les dates de votre CV.` : "" }; }
    else if (d.voisin > 0) x = { niv: chiffre ? Math.min(juge(d.voisin), 1) : 1, note: `Environ ${dire(d.voisin)} dans un domaine voisin, pas exactement celui demandé.` };
    else if (vues(l, C.sCV) / l.length >= 0.5) x = { niv: 1, note: "Le domaine apparaît dans le CV, mais sans période datée." };
    else x = { niv: 0, note: total ? `Environ ${dire(total)} d'expérience d'après les dates, mais pas dans le domaine demandé.` : "" };
    // Une activité de quelques semaines ne vaut « une expérience » que si l'offre parle d'une première expérience.
    if (!chiffre && x.niv === 2 && d.fort < 0.4 && !/premiere|stage|benevol|alternance/.test(f)) x = { niv: 1, note: `Environ ${dire(d.fort)} dans ce domaine d'après les dates : c'est court, précisez ce que vous y avez fait.` };
    if (!r || x.niv > r.niv) r = x;
  }
  // Bon métier, autre environnement (« en cabinet » alors que la personne a fait de la comptabilité en entreprise).
  if (r.niv === 0 && !metier && chiffre) { const d = anneesDans(idees((profil?.intitule || "").split(/\s[|·–—-]\s|,/)[0]).slice(0, 1), C); if (d.fort > 0) r = { niv: 1, note: `Environ ${dire(d.fort)} dans ce métier, mais votre CV ne montre pas ce domaine précis.` }; }
  return { ...r, termes };
}

function parLangue(f, C) {
  const lignes = C.lignes.flatMap((l) => l.split(/\s*[,;|•·/]\s*|\)\s+|\.\s+/)).map(fold), l = LANGUES.filter((x) => aLangue(f, x));
  if (FRANCAIS.test(f)) l.push("francais");
  const un = (x) => {
    const brute = C.lignes.map(fold).find((y) => aLangue(y, x)), ligne = lignes.find((y) => aLangue(y, x) && /[abc][12]\b|courant|bilingue|maternel|notion|scolaire|lu\b|parle|technique|professionnel|toeic|conversation/.test(y)) || lignes.find((y) => aLangue(y, x)) || brute;
    if (x === "francais" && (!ligne || !/\b(a1|a2|debutant|notions?)\b/.test(ligne))) return { niv: 2, note: ligne ? "" : "Votre CV est écrit en français." };
    if (!ligne) return { niv: 0 };
    const faible = /\b(scolaire|notions?|debutant|bases?|a1|a2)\b/.test(ligne) && !/\b(notions?|scolaire|bases?)\b/.test(f) || /\bb1\b/.test(ligne) && !/\b(notions?|scolaire|bases?|technique|lire|lecture|b1)\b/.test(f);
    const exige = /\b(courant|bilingue|c1|c2|b2|professionnel)\b/.test(f) && !/\b(courant|bilingue|c1|c2|b2|toeic|toefl|ielts|professionnel|maternel\w*|natif|native)\b/.test(ligne);
    return { niv: faible || exige ? 1 : 2, note: faible || exige ? "Le niveau indiqué dans le CV semble en dessous de celui demandé." : "" };
  };
  const r = l.map(un); if (!r.length) return { niv: 0, termes: [] };
  const niv = /\bou\b/.test(f) && l.length > 1 ? Math.max(...r.map((x) => x.niv)) : r.every((x) => x.niv === 2) ? 2 : r.some((x) => x.niv) && !(l.length === 2 && l.includes("francais") && r.some((x) => !x.niv)) ? 1 : 0;
  return { niv, termes: l.map(stem), note: r.find((x) => x.note && (niv < 2 || l.length === 1))?.note || "" };
}

function parSavoirEtre(f, C, reste) {
  const { q } = qualitesDe(f); if (!q.length) return null;
  const n = q.filter((x) => reCV(x).test(C.tcv)).length, autour = reste.length > q.length ? vues(reste, C.sCV) / reste.length : 1;
  return { niv: (n === q.length || (n >= 3 && n / q.length >= 0.75)) && autour >= 0.5 ? 2 : n || (autour < 1 && autour > 0) ? 1 : 0, termes: [], re: q.map(reCV) };
}

// Une condition pratique : ce qui la demande dans l'offre, ce qui la confirme dans le CV.
const CONDITIONS = [
  [/samedi|week.?end/, /samedi|week.?end/], [/dimanche|jours? feries?/, /dimanche|week.?end|feries?/], [/(en |le )soir(ee|s)?\b/, /soir(ee|s)?\b|nuit|fermeture/], [/travail de nuit|la nuit|de nuit/, /\bnuits?\b/],
  [/tot le matin|le matin|\b[4-6] ?h(eures?)?\b/, /tot le matin|matin(al|ale|s)?\b|\b[2-6] ?h(eures?)?\b|ouverture|leve tot/], [/[235] ?x ?8|travail poste|equipes? (alternees?|successives?)/, /[235] ?x ?8|poste|equipes? alternees?|horaires decales/],
  [/deplacement|decouch|itineran|mobil(e|ite)/, /deplacement|decouch|longue distance|nuits? a l hotel|itineran|mobil(e|ite)|tournees?|chantiers? dans/], [/astreinte/, /astreinte/],
  [/casier/, /casier|cnaps|carte pro/], [/(entre |de )?\d{2} (a|et|ans et) \d{2} ans|majeur/, /\b(1[6-9]|[2-5]\d) ans\b(?! (d |de ))|\bnee? (le|en) |date de naissance/],
  [/moyens? de (locomotion|transport)|propres moyens|vehicul/, /vehicul|voiture|\bpermis b\b|scooter|velo|habite (a|sur)/], [/visite medicale|aptitude medicale/, /visite medicale|aptitude medicale/],
  [/references?/, /references?|recommand/], [/habiter|resider/, /habite|reside/],
];
function parCondition(f, C) {
  const l = CONDITIONS.filter(([re]) => re.test(f)); if (!l.length) return null;
  const bornes = /(\d{2}) (?:a|et|ans et) (\d{2}) ans/.exec(f), ne = /\bnee? (?:le |en )?(?:\d{1,2}[ /.-]\w+[ /.-])?((?:19|20)\d\d)/.exec(C.tcv), age = ne ? new Date().getFullYear() - ne[1] : Number(/(?:^|\n|\W)(1[6-9]|[2-6]\d) ans(?! (?:d |de |dans|en |chez))/.exec(C.tcv)?.[1] || 0);
  if (bornes && age) return { niv: age >= bornes[1] && age <= bornes[2] ? 2 : 0, termes: [], note: age >= bornes[1] && age <= bornes[2] ? "" : `Votre CV indique ${age} ans environ : vérifiez cette limite auprès de l'employeur.` };
  if (/samedi|week.?end|dimanche/.test(f) && /en semaine (uniquement|seulement)|sauf (le )?(samedi|week)/.test(C.tcv)) return { niv: 0, termes: [], note: "Votre CV dit que vous êtes disponible en semaine uniquement." };
  const n = l.filter(([, re]) => re.test(C.tcv)).length, libre = /\bdisponib\w*( immediatement| de suite| tout de suite| pour tout)?/.test(C.tcv);
  return { niv: n === l.length ? 2 : n || (libre && /disponib|horaire|samedi|dimanche|week|soir|matin/.test(f)) ? 1 : 0, termes: [], re: l.map(([, re]) => re).concat(libre ? [/disponib/] : []) };
}

/** Outils nommés : ils doivent être dans le CV ; « ou », « type », « équivalent » : un seul suffit. */
function parOutils(f, C) {
  const l = OUTILS.filter((o) => new RegExp(`\\b${o.replace(".", "\\.")}\\b`).test(f)); if (!l.length) return null;
  const MEME = /^(office 365|sql|git|typescript|node|node\.js|pack office|suite office|crm|wms|erp|gmao)$/;
  const a = (o, s) => ((MEME.test(o) || idees(o).every((g) => !g[0].startsWith("="))) && idees(o).every((g) => g.some((w) => s.has(w)))) || new RegExp(`\\b${o.replace(".", "\\.?\\s?")}\\b`).test(C.tcv);
  const n = l.filter((o) => a(o, C.sCV)).length, suffit = /\bou\b|\btype\b|\bsimilaire|\bequivalent|\bautre\b/.test(f) ? n > 0 : n === l.length;
  const faible = suffit && l.some((o) => a(o, C.sCV)) && !l.some((o) => idees(o).every((g) => g.some((w) => C.surs.has(w))));
  return { niv: suffit ? 2 : n ? 1 : 0, faible, termes: l.flatMap((o) => racinesDe(o)) };
}

/**
 * Compare le vrai CV au profil cible. Ne modifie rien, n'ajoute rien.
 * @returns {{correspondances, score, plan}}
 */
export function ecart(profil, cvTexte) {
  const cv = String(cvTexte || "").replace(/\u00a0/g, " "), C = lireLeCv(cv);
  const nivCV = niveauDe_(cv.split("\n").map(fold).filter((l) => !EN_COURS.test(l)).join("\n"));
  const ansCV = C.blocs.length ? Math.round(annees(C.blocs) * 10) / 10 : null;

  const correspondances = profil.exigences.map((e) => {
    const f = fold(e.texte), tolere = /\b(notions?|bases?|sensibilit\w*|initiation|connaissances? de base|un peu|debutant\w*)\b/.test(f);
    let r = null;
    if (e.categorie === "diplome") r = parDiplome(e, f, C, profil);
    else if (e.categorie === "experience") r = parExperience(e, f, C, profil);
    else if (e.categorie === "langue") r = parLangue(f, C);
    else if (e.categorie === "condition") r = parCondition(f, C);
    else if (e.categorie === "savoir-etre") r = parSavoirEtre(f, C, qualitesDe(f).reste);
    // Un concours se réussit : travailler dans le métier ne le remplace pas.
    const sansConcours = (x) => /\bconcours\b/.test(x) && !/\bconcours\b/.test(C.tcv);
    if (!r && sansConcours(f) && !/\sou\s/.test(f)) r = { niv: 0, termes: ["concou"] };
    if (!r) {
      // Une alternative suffit (« CACES ou permis B ») : on garde la meilleure.
      const alts = /\sou\s/.test(f) ? [f, ...f.split(/\s+ou\s+/)] : [f];
      // « Savoir utiliser un smartphone pour la télégestion » : le but ne se juge pas, l'outil si.
      if (/ pour /.test(f) && !/^pour\b/.test(f)) alts.push(f.split(/ pour /)[0]);
      for (const a of alts) {
        const l = ideesDe(a); if ((!l.length || sansConcours(a)) && a !== alts[alts.length - 1]) continue;
        let x = parCaces(a, C) || (/\bpermis\b|\bvehicule(e|\(e\))?\b(?! (de|du|des)\b)/.test(a) || e.categorie === "permis" ? parPermis(a, C) : null);
        if (!x) {
          const mots = parMots(l, C), sig = parSigles(e.texte, a, C);
          // Sigle absent : une partie du crédit seulement si le reste de l'exigence est bien dans le CV (« règles d'hygiène HACCP »).
          const autour = sig ? l.filter(([w]) => !sig.sigles.includes(w) && !GENERIQUE_TITRE.has(w)) : [];
          const out = e.categorie === "outil" ? parOutils(a, C) : null;
          // Un sigle absent du CV ne peut pas être « présent » par les seuls mots qui l'entourent.
          x = sig ? { niv: sig.niv || (autour.length && parMots(autour, C).niv === 2 ? 1 : 0), note: sig.note, termes: sig.niv ? sig.termes : l.flat() } : { ...mots, termes: l.flat() };
          if (out && out.niv > x.niv) x = out;
          else if (out && !out.niv && x.niv === 2) x = { ...x, niv: 1, note: "Votre CV montre le même type de travail, mais ne nomme pas cet outil." };
        }
        if (!r || x.niv > r.niv) r = x;
      }
    }
    // « Gestes de manutention (lève-personne, verticalisateur) » : le CV qui cite les exemples répond à la demande.
    const ex = r.niv === 1 && !r.note && ["competence", "outil"].includes(e.categorie) ? idees((/\(([^)]*)\)/.exec(f) || [])[1] || "") : [];
    if (ex.length && vues(ex, C.surs) === ex.length) r.niv = 2;
    if (r.niv === 2 && r.faible && !tolere) { r.niv = 1; r.note ||= "Votre CV parle de notions ou de bases : dites ce que vous savez vraiment faire."; }
    const vieux = r.niv === 2 && e.categorie !== "diplome" ? perime(f, C) : ""; if (vieux) { r.niv = 1; r.note = vieux; }
    // Un titre exigé (diplôme, permis) seulement « en cours » ne lève pas le critère éliminatoire.
    if (r.enCours && e.eliminatoire) r.niv = 0;
    const statut = ["absente", "partielle", "presente"][r.niv];
    const ligne = statut === "absente" ? null : r.re ? abreger(C.lignes.find((l) => r.re.some((re) => re.test(fold(l)))) || null) : preuve(C, r.termes?.length ? r.termes : ideesDe(e.texte).flat());
    return { ...e, competence: e.texte, exigence: e.niveau, statut, note: r.note || (statut === "absente" && e.categorie === "condition" ? "Un CV ne le dit pas toujours : si c'est votre cas, dites-le dans votre candidature." : ""), preuve: ligne };
  });

  // Une condition pratique que le CV ne dit pas (horaires, déplacements) reste à confirmer : elle ne fait pas baisser le score.
  for (const c of correspondances) c.horsScore = c.categorie === "condition" && c.statut === "absente" && !c.note.startsWith("Votre CV");
  const score = matchScore(correspondances) || matchScore(correspondances.map((c) => ({ ...c, horsScore: false })));
  const plan = correspondances.filter((c) => c.statut !== "presente").map((c) => ({
    id: c.id, texte: c.texte, statut: c.statut, niveau: c.niveau, eliminatoire: c.eliminatoire, horsScore: c.horsScore,
    siDejaFait: dejaFait(c),
    sinon: piste(c),
  }));
  const poids = { obligatoire: 0, souhaitee: 1, atout: 2 };
  plan.sort((a, b) => (a.horsScore - b.horsScore) || (b.eliminatoire - a.eliminatoire) || (poids[a.niveau] - poids[b.niveau]));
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
  if (c.categorie === "condition") return "Si c'est votre cas, dites-le dans votre candidature ou en une ligne du CV.";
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
    case "condition": return "Vérifiez que cette condition vous convient avant de postuler : elle sera posée dès le premier appel.";
    case "savoir-etre": return "Ne l'écrivez pas comme un mot-clé : racontez une situation où vous l'avez montré.";
    default: return "Cherchez une mission, un projet ou une formation courte qui vous permettra de l'écrire honnêtement.";
  }
}
