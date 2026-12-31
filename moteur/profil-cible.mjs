// Profil cible : ce que l'offre décrit, pièce par pièce.
// Calculé dans le navigateur, sans IA ni appel réseau.
// Le profil cible sert de référence. Il n'est jamais écrit dans le CV de la personne.

import { matchScore } from "./match-score.mjs";
import { rangerCv, estPoste, rubriqueCv, depuisEuropass } from "./lire-cv.mjs";
import { gestesDe, lireMission, estVide, seSuffit } from "./gestes.mjs";
import { fold, STOP, REMPLISSAGE, words, stem, racinesDe, enrichir, idees, vues } from "./mots.mjs";

/* ---------- repères ---------- */

const DIPLOMES = [
  { niveau: 3, re: /\b(capa?|bepa?|bpa)\b/, nom: "CAP ou BEP" },
  { niveau: 4, re: /\b(bac pro|baccalaureat|bac)\b(?!\s*\+)|\b(brevet professionnel|bma|brevet des metiers d art|bp (?!\d))/, nom: "Bac" },
  { niveau: 5, re: /\b(bac\s*\+\s*2|btsa?|dut|deust|deug|dejeps|dma)\b/, nom: "Bac +2 (BTS, DUT)" },
  // « but » seul est aussi un mot courant (« dans le but de ») : on ne garde que le diplôme.
  { niveau: 6, re: /\bbut (?=(gea|tc|gaco|mmi|gmp|gim|geii|hse|qlio|gccd|mlt|cj|stid|sd|info|informatique|techniques|genie|carrieres|metiers|gestion)\b)|\b(bac\s*\+\s*3|(?<!\bans de )licence(?! (?:sportive|federale|club|de (?:taxi|transport|debit|boxe|foot\w*|judo|karate|rugby|tennis|natation|basket\w*|hand\w*|volley\w*|escrime|gymnastique|athletisme|tir|chasse|peche)|iv\b|4\b|ff\w+))|bachelor|dcg|dn ?made|dna|desjeps)\b|(?<!\b(le|ce|un|notre|votre|leur|son|mon|au|pour|seul|meme) )\bbut\b(?! (non lucratif|lucratif|de|d|du|des|est|que|qu|n|c|premier|principal)\b)/, nom: "Bac +3 (licence, bachelor, BUT)" },
  { niveau: 7, re: /\b(bac\s*\+\s*5|master|mastere|mba|dscg|dnsep|(?<!d etude |technicien |assistant )ingenieur|grande ecole|ecole de commerce)\b/, nom: "Bac +5 (master, école)" },
  { niveau: 8, re: /\b(doctorat|phd|these)\b/, nom: "Doctorat" },
];
// Diplômes nommés : on les cherche par leur nom, pas par leur niveau (un bac ne vaut pas un DEAS).
const NOMMES = {
  deas: /\bdeas\b|\bdiplome (d etat )?d ?aide.?soignant|aide.?soignant\w*.{1,4}(diplomee?s? d etat|d ?e\b)|diplome d etat d aide.?soignant/, deaes: /\bdeaes\b|accompagnant educatif et social/,
  deap: /\bdeap\b|diplome (d etat )?d auxiliaire de puericulture/, dea: /\bdea\b|diplome d etat d ambulancier|ambulanci\w+ (diplomee? d etat|d ?e\b)/, dei: /\bdei\b|diplome (d etat )?d infirmier|\bdiplomee?s? (d etat )?infirmier|infirmier\w* diplomee? d etat|\bide\b/,
  advf: /\badvf\b|assistant\w* de vie aux familles/, aepe: /\baepe\b|accompagnant\w* educatif\w* (de la )?petite enfance|cap petite enfance/,
  dcg: /\bdcg\b|diplome de comptabilite et de gestion/, dscg: /\bdscg\b/, cg: /\bcg\b|comptabilite et gestion/,
  sio: /\bsio\b|services informatiques aux organisations/, sisr: /\bsisr\b|solutions d infrastructure/, tssr: /\btssr\b|technicien\w* superieur\w* (en )?systemes? et reseaux?/, slam: /\bslam\b/,
  ndrc: /\bndrc\b|negociation et digitalisation/, mco: /\bmco\b|management commercial operationnel/, melec: /\bmelec\b|metiers de l electricite/,
  concours: /\bconcours\b/, deass: /\bdeass\b|diplome\w* d etat d assistant\w* (de |du )?(service )?social|assistant\w* (de |du )?(service )?social\w* diplomee? d etat/, cesf: /\b(de)?cesf\b|economie sociale (et )?familiale/, dees: /\bdees\b|diplome (d etat )?d educat\w* specialise|educat\w* specialisee? diplomee?/, deme: /\bdeme\b|diplome d etat de moniteur/, deeje: /\bdeeje\b|\bdiplome (d etat )?d educat\w* (de |des )?jeunes enfants|educat\w* (de |des )?jeunes enfants (diplomee?|d ?e\b)/, deavs: /\bdeavs\b|auxiliaire de vie sociale/, bpcoiffure: /\bbp coiffure\b|brevet professionnel (de )?coiffure/,
  qhse: /\b(qhse|qse|hse)\b|qualite.{0,3} (hygiene.{0,3} )?securite|hygiene.{0,3} securite/,
  aan: /\baan\b|activites aquatiques( et)? (de la )?natation|beesan/, bpjeps: /\bbpjeps\b/, dejeps: /\bdejeps\b/, staps: /\bstaps\b/, crpe: /\bcrpe\b/,
};
const DIPLOME_NOMME = /\b((?<=^|\b(?:le|du|l|un) )dea\b|deass|decesf|deas|dees|deeje|deets|dei|deme|deavs|bpa|capa|crpe|deaes|deap|advf|aepe|dcg|dscg|titre professionnel|titre pro|diplome d etat|mention complementaire|brevet professionnel|(?<=^|\b(?:un|le|votre|d un) )du (?=(de |d |en )?(plaie|soin|medec|gerontolog|douleur|addict|psych|hygien|cicatri))|diu|dn made|bpjeps|dejeps|certificat de capacite|titre d assistant\w*)\b/;
const DIP_GENERIQUE = new Set("alors cqp cap bep bp brevet bac pro bts dut but deust licence bachelor master mba ingenieur doctorat phd diplome diplomes etat titre professionnel formation niveau option ex equivalence general generale techno technologique entree rentree specialite filiere domaine superieur obtenu obtention ecole toute toutes tous filiere filieres cours titulaire formations minimum defaut justifiez reconnu reconnue universitaire master1 master2 pro etudes reussie reussi valide validee".split(" "));

const FRANCAIS = /\b(lire|ecrire|parler|parle|maitrise|oral|ecrit|niveau|langue|expression|comprendre)\b.{0,45}\bfrancais\b|\bfrancais (oral|ecrit|courant|lu|parle|correct)|^francais\b/;
const LANGUES = ["anglais", "espagnol", "allemand", "italien", "portugais", "arabe", "chinois", "mandarin", "japonais", "neerlandais", "russe", "polonais", "roumain", "turc", "langue des signes"];
const aLangue = (t, l) => new RegExp(`\\b${l === "anglais" ? "(?:anglais|english)" : l === "espagnol" ? "(?:espagnol|spanish)" : l === "allemand" ? "(?:allemand|german)" : l === "neerlandais" ? "(?:neerlandais|flamand)" : l === "langue des signes" ? "(?:langue des signes|lsf)" : l}\\b`).test(t);

// Une qualité : son nom, ce qui la demande dans l'offre, ce qui la dit dans le CV (mêmes mots si rien n'est précisé).
const SAVOIR_ETRE = [
  ["rigueur", /\brigour|rigueur|rigoureu|minuti|travail (bien fait|soigne|propre)|\bsoigneu|\bdu soin\b|\b(souci|soin|sens|gout|amour|aimer|aimez|aimes) (apporte|du detail|le detail)|verifi\w* deux fois/, /\brigour|rigueur|rigoureu|minuti|soigneu|\bsoin\b|travail (bien fait|soigne|propre)|finitions?\b|(verifi|control|vis|relu)\w* deux fois|double (controle|verification)|perfectionn|precis(ion|e)?\b|(zero|0|aucun|aucune|sans|\d) (erreur|litige|defaut|ecart|anomalie|non conformite|reclamation)/],
  ["autonomie", /\bautonom|travailler seule?\b|travaillez seule?\b/, /\bseule? (?:sur (?:le |la |un |les )?(?:site|chantier|poste|secteur)|ou avec|le matin)|en solo\b|\bautonom(?!ie des)|(travaill\w*|seule?) seule?\b|sans (collegues?|chef|aide|encadrement)\b|travail isole|\b(gere|gerais|assure|assurais|tenu|tenais|ouvert|ouvrais|ferme|fermais|mene|menais)\w* seule?\b|\b(suis|etais|etait) (la )?seule?\b|\bseule? personne\b|\bseule? (la nuit|chez|dans|sur|en|un (week|jour|soir)\w*|le (week|soir|matin|dimanche)\w*|au|aux|pendant)\b|sans supervision/],
  ["organisation", /\borganis[ea]|\bsens de l organisation|methodique|sens des priorites/, /\borganis[ea]|methodique|planif|priorites|un par un\b|tableaux? de suivi/],
  ["esprit d'équipe", /esprit d equipe|(travail\w*|bosser|collabor\w*) en equipe|travail d equipe/, /esprit d equipe|en equipe|travail d equipe|equipe|(travaill\w*|bosser) a plusieurs|binome|pluridisciplinaire|brigade|(ligne|chaine|a) (de )?\d+ (personnes|salaries|operateurs)|en lien avec|collegues|avec (l |la |le |les |des |un |une )(eje|directrice|kines?|medecins?|infirmi\w*|soignants?|ergotherapeutes?|educateurs?|enseignants?|techniciens?|bureau d etudes|ateliers?|developpeurs?|autres (services?|metiers?|corps d etat))/],
  ["sens du relationnel", /relationnel|(bon |bonne |sens du |gout du |sens de la |aisance de )?(contact|relation) (humain|facile)|bon contact|gout du contact|aim(e|er|ez|es|ent) (bien |beaucoup )?(le |les )?(contact|gens)|aisance relationnelle|courtois|diplomat|\bsociable|\bpoli(e|s|tesse)?\b/, /relationnel|contact|relations? (avec|client)|clientele|a l aise avec (les |des )?(gens|clients|public)|sociable|diplomat|courtois|\bpoli(e|s|tesse)?\b|a l ecoute|aime (parler|echanger|conseiller|renseigner)|clients (reviennent|satisfaits)|avis (positifs|google)/],
  ["contact client", /contact (client|avec (la clientele|les clients|le public|du public))|relations? clients?\b|a l aise avec (le |la |les )(public|clientele|clients|gens|visiteurs|usagers)|\bparler aux (gens|clients|familles|visiteurs)|\bparler avec (les |tout le )(gens|clients|monde)/, /\bclient|public|patients|usagers|contact|locataires|guichet|visiteurs|passagers|touristes|residents|adherents|\bfamilles/],
  ["écoute", /\becoute\b|\b(sai[st]|savoir|savez|savent) ecouter\b/, /\becoute\b|\b(re)?ecout(er|ais|ait|e|ant)\b/], ["adaptabilité", /adaptab|s adapter|flexib|varier les (approches|methodes)/, /adaptab|adapt|flexib|polyvalen|chang\w* de (methode|poste|site|equipe)|remplacements? (sur|dans) (plusieurs|differents)|selon les besoins/], ["réactivité", /reactiv|\breactif/, /reactiv|\breactif|urgence|vite sur place|\brapid(e|es|ement|ite)\b|quand ca sonne/], ["curiosité", /curios|\bcurieu/],
  ["ponctualité", /ponctu|assidu|a l heure\b/, /ponctu|assidu|a l heure\b|toujours en avance|jamais (rate|manque) un (depart|jour|service|cours)|sans (aucun |un seul |une seule )?(retard|absence)|jamais (en retard|absent)|((pas|jamais)( eu)?( de| un seul| une seule fois en)?|aucun|zero|0) retards?|aucune (absence|arrivee)|(toujours|tous les jours) (a l heure|present)|(horaires?|tournees?|arrets?) .{0,20}(tenus?|respectes?|a tenir)|compter sur moi/], ["polyvalence", /polyvalen/], ["fiabilité", /\bfiab|personne de confiance/, /\bfiab|sans (une |aucune )?absence|ponctu|assidu|jamais absent|compter sur moi|de confiance|\bcle(f|s)/], ["dynamisme", /dynami|energi(que|e)\b|\bmotiv(ee?s?|ation)\b|enthousias|volontaire/, /dynami|energi|motiv|enthousias|volontaire(?! (en|du|au) )|sportif|sportive/],
  ["sens du service", /sens du service|orientation client|sens client|service public/, /service public|service rendu|habitants|administres|usagers|sens du service|serviable|service (client|rendu)|satisf|orientation client|sens client|a l ecoute|au service d|bien (accueillir|recevoir)/],
  ["discrétion", /discret|confidentialit|secret professionnel|garder? pour (vous|soi|toi) ce que|devoir de reserve|(donnees|informations?|dossiers) (sensibles?|confidentiel\w*)/, /discret|confidentialit|confidentiel|reste (a la maison|entre nous|la bas|chez eux)|devoir de reserve|\bneutr(e|alite)\b|(donnees|informations?|dossiers) sensibles?|secret (professionnel|bancaire|medical)/], ["force de proposition", /force de proposition|prise d initiative|sens de l initiative|initiatives?\b/, /force de proposition|initiative|propose/],
  ["calme", /sang.froid|\bcalmes?\b|maitrise de soi|(gestion|resistance|resister|gerer|supporter) (du |au |le |la |son |ton |votre )?(stress|pression)|sous pression|resistant\w* au stress|(tenir|encaisser|supporter) (la |le )?(pression|rythme|coup de feu|rush)|ne pas (paniquer|s enerver)/, /sang.froid|\bcalme|maitrise de soi|stress|sous pression|gestion (de|des) conflits?|(clients?|appels?|publics?|personnes|gens) (agressi|difficile|mecontent|enerve)\w*|apais\w* (les |des )?(gens|personnes|clients|tensions|conflits)|se disputent|(hausser|elever) (le ton|la voix)|reclamations?|le ton monte|situations? (tendues?|conflictuelles?|difficiles?)|sans incident|sans que ca degenere|(trop bu|alcoolise)|desescalade|situations? de crise|gerer les (gens|conflits)|patients inquiets|craintif|redescendre la pression|tete froide|garde (mon|son|le) calme|coup de feu|desamorc\w*|\d+ couverts/],
  ["aisance au téléphone", /(aisance|a l aise) (\w+ )?(au |a l oral et au |par )?telephon/, /telephon|standard|appels|phoning|hotline|accueil/],
  ["aisance à l'oral", /aisance (a l )?oral|communication orale|bonne elocution|elocution|expression (ecrite et )?orale/, /oral|elocution|animation de reunions?|presentation|formations? (aux|des)|theatre|standard|telephoni/],
  ["esprit d'analyse", /(esprit|capacite|sens) (d |de l |de )?(analyse|synthese|critique)|(esprit|sens|profil|capacites?) analytique/, /analy|synthes|reporting|tableaux? de bord/],
  ["patience", /\bpatience\b|sans (s enerver|infantiliser)|(?<!\b(dossiers?|une?|la|le|du|de|au|chaque|parcours|relation|accueil|securite|droits?|medecin|soignant) )\bpatiente?\b/, /\bpatience\b|(?<!\b(dossiers?|une?|la|le|du|de|au|chaque|parcours|relation|accueil|securite|droits?|medecin|soignant) )\bpatiente?\b|douceur|calme/], ["bienveillance", /bienveill/, /bienveill|douceur|a l ecoute|empath/], ["pédagogie", /pedagog|\b(redire|reexpliquer|reformuler)\b|(talent|art|gout|facilite) (d |a )expliquer|\b(savoir|sait|sais|savez|aimer|aimez|aimes) (expliquer|transmettre|vulgariser|rendre .{3,40}comprehensible)/, /pedagog|j aime (expliquer|former|transmettre)|vulgaris|expliqu|explication|ateliers? .{0,25}(pour tous|aupres des)|formation des|tuteur|tutorat|formations? (mensuelles )?aux|comprehensible|pictogramme|consignes adaptees|presentations? (des chiffres|devant)|en langage clair/], ["sérieux", /\bserieu|\bfiable|conscien(ce|cieu)/, /\bserieu|\bfiable|conscien(ce|cieu)|assidu|references|aucun accident|zero (accident|penalite)/],
  ["propreté", /\b(quelqu un|une personne) de propre|\bpropre (sur|et)\b/, /\bpropre|proprete|soigne/], ["précision", /\bprecis(ion|e)?\b/], ["empathie", /empath/, /empath|a l ecoute|bienveill|douceur/], ["douceur", /\bdouceur\b|(quelqu ?u?n de|personne|etes|etre|es|soyez) (tres )?(doux|douce)\b/, /\bdouceur\b|\b(doux|douce)\b(?! (mobilite|energie))|bienveill|\bcalme|patien(te?|ce)\b(?! (de|du|des))/],
  ["amabilité", /\baimable|amabilit|souriant|\bsourire|bonne humeur|\bgentill?e?(?:sse)?\b/, /\bgentil|clients? (?:fideles|habitu\w*)|\baimable|amabilit|souri|bonne humeur|accueillant|sociable/],
  ["créativité", /\bcreati(f|ve|vite)|imagination/, /\bcrea(ti|tion)|imagin|invent|carte (du jour|de saison)|nouveaux plats|(de|a) (mon|ma) (idee|facon|creation)|personnalis/], ["goût du challenge", /challenge|gout du (defi|resultat)|esprit de competition|competiti(f|ve)/, /challenge|defis?\b|objectifs?|competiti|resultats/],
  ["présentation soignée", /presentation (soignee|correcte|impeccable|irreprochable)|bonne presentation|tenue (correcte|soignee|irreprochable)/, /presentation (soignee|correcte|impeccable)|bonne presentation|tenue (toujours )?(propre|soignee|correcte|impeccable)|impeccable|irreprochable|propre sur (moi|soi|lui|elle)|\bcostume\b|cravate/],
  ["orthographe", /orthograph|francais (ecrit )?(impeccable|irreprochable|parfait|soigne)|(ecri(vez|s|re)|redige\w*) sans faute|aisance (a l )?ecrit|ecri(vez|s) avec aisance|a l aise a l ecrit|belle plume|sans fautes?|qualites? redactionnelles?|aisance redactionnelle|capacites? redactionnelles?/, /orthograph|voltaire|redact|redig|comptes? rendus?|correct(rice|eur)/],
  ["condition physique", /condition physique|bonne resistance|resistance physique|station debout|endurant|port de charges|porter des charges|charges lourdes|physiquement|port(er|ez|es)? .{0,14}\b(sacs?|cartons?|colis|charges) de \d+/, /condition physique|forme physique|en (bonne|pleine) forme|\bmanut\b|(sacs?|cartons?|colis|caisses) .{0,24}\d+ ?(kg|kilos?)|(dechargement|chargement) (de|des|du) (camions?|palettes)|sacs de (terreau|ciment|farine|croquettes)|muscu\b|costaud|resistant|endurant|port de charges|charges|manutention|demenag|portage|macon|chantier|plongee|rugby|trail|musculation|marathon|crossfit|sportif|sportive|travail en exterieur|debout/],
  ["respect des délais", /respect\w* (des |les )?(delais|echeances)|ten(ir|ez|ant) (les |des )?delais/, /\bdelais?\b|echeances?|dans la journee|a temps|en temps|retard|boucl/],
  ["maturité", /\bmatur(e|ite)\b/, /\bmatur|responsable|pose\b|endeuill|serieu/],
  ["persévérance", /tenac|persever|niaque|determination|\bcombati/, /tenac|persever|niaque|determin|combati|lache (pas|rien)|objectifs?/],
  ["vigilance", /prudent|prudence|vigilan|respect des (regles|consignes) (de )?securite/, /prudent|vigilan|oeil ouvert|\battenti(f|ve)|observat(eur|rice)|(consignes?|regles?|respect|normes?|gestes?) (de |d |des |la )*(hygiene et (de )?)?securite|\bepi\b|0 accident|aucun accident/],
];
const reCV = (q) => q[2] || q[1];

const OUTILS = ["excel", "word", "powerpoint", "pack office", "suite office", "office 365", "google workspace", "outlook", "sap", "salesforce", "hubspot", "sage", "ebp", "cegid", "quickbooks",
  "python", "java", "javascript", "typescript", "react", "angular", "vue", "node", "php", "sql", "power bi", "tableau", "figma", "photoshop", "illustrator", "indesign", "canva",
  "autocad", "revit", "solidworks", "catia", "jira", "notion", "wordpress", "shopify", "git", "docker", "kubernetes", "aws", "azure", "linux", "crm", "erp", "pao", "dao", "wms", "node.js", "mews", "opera", "silae", "capcut", "autodesk", "sketchup", "gmao", "glpi"];

// « La vue du sang », « une sage-femme », « un tableau de bord » : ces mots-là ne nomment pas un logiciel.
const PAS_OUTIL = { vue: "(?= ?\\.?js|,|/| ou )", sage: "(?![ -]femme)", tableau: "(?! (de|d|electrique|croise))", opera: "(?! de)", erp: "(?<!(?:securite|classement|reglement\\w*|risques?|incendie|type)( (en|des|dans les|aux|pour les))? erp)(?! (de )?type)", word: "", go: "" };
const aOutil = (t, o) => new RegExp(`\\b${o.replace(".", "\\.")}\\b${PAS_OUTIL[o] || ""}`).test(t);

// « Véhicule personnel » est une exigence de mobilité ; « entretien du véhicule » est une tâche.
const PERMIS = /(?<!\b(?:passe|passent|passer|repasse|repassent|repasser|prepare|preparent|preparer) (?:son|leur|leurs|le) )(?:\b(le|du|ton|votre) be\b(?=.*remorque)|\bvoiture (perso\w*|indispensable|obligatoire|exigee|necessaire|requise)|\bpermis\b(?! (de (construire|demolir|travail|feu|visite)|d (amenager|exploitation))\b)|\bvehicule(e)?\b(?= (personnel|exige|indispensable|obligatoire|souhaite|necessaire|requis|apprecie|de preference|imperati|obligatoirement))|\bvehicule ?\(e\)|^(un )?vehicule$|\b(avec|et|ou|posseder|disposer d|avoir) (un |votre |son )?vehicule\b(?! (de|du|des)\b))/;
const HABILITATION = /\b(caces(\s*r?\s*\d+)?|habilitations?( [a-z]+)?|sst|carte (professionnelle|(de )?conducteur)|(formation|attestation|certificat|certification|habilitation) (a la methode |aux regles |aux normes |en )?haccp|haccp a jour|ssiap\s*\d?|bafa|bafd|cqp|fimo|fco|aipr|psc ?1|pse ?[12]|adr|inscription (a l |au )(ordre|barreau|orias)|agrement \w+|aptitude (medicale|prefectorale|a la conduite)|concours|licence europeenne|permis d exploitation|badge d acces|autorisation d enseigner|certification de \w+ par|certification amf|capacite professionnelle|attestation d aptitude|attestation d\w* \w+|afgsu|gestes et soins d urgence|r ?408|certiphyto|habilitation \w+)\b/;

const ATOUT = /(?<!\w)aide(?:rait|ra)? (?:souvent|beaucoup|bien)\b|\b(?:\w+ jours?|\w+ semaines?) suffi\w*\b|\b(regardee?s? avec (interet|attention|bienveillance)|(est|sera|serait|seront|sont) (tres |bien )?utiles?|bienvenues?$|si (t as|tu as|vous avez) deja (?!un|une|le|la|votre|ton)\w+|(le|du) gros lot|mieux paye\w*|si (vous|tu) .{3,70} c est (bien|super|top|parfait)$|(gros|vrai|sacre|petit) plus|si en plus (tu|vous)|(est|serai(t|ent)|sera) precieu(x|se|ses)|rendrai(t|ent) (bien )?service|mais (il|elle|cela|ca) facilite|optionnel(le|s|les)?|serai(t|ent) (vraiment |bien |tres )?(formidables?|genia(l|le|ux)|super|pratiques?|chouettes?)|c est (deja )?(du temps (de )?gagne|un bon point)|(nous|on) (en )?(serons|serions|serait|sera) ravis?|(on|nous) (a|avons|aurait|aurions) (tres |vraiment |bien )?envie de (te|vous)|nous interesserai(t|ent)|(gagner(ez|as|a|ont)|gagneriez) (du temps|.{2,12} (mois|semaines?|jours?))|(on|nous) (aura|aurons) des choses a|facilitera(it)? (votre|ta|la) (prise|integration)|(un|une?) (vrai |vraie |gros |reel |petit |serieux |grand |veritable |sacre |bel |precieux |joli |beau |bon )?(plus|atout|avantage|bonus)\b|(sont|seront|seraient|font|feront) des atouts|en atout|appreci(e|es|ee|ees|able|ables)|bonus|idealement|dans l ideal|(est|serait|serai) (l )?ideal|souhaitable|serai(t|ent) (un )?top|c (est )?(encore )?(mieux|top|parfait|l ideal)|(est|sont|serai(t|ent)|sera) (aussi |egalement |la |le )?bienvenue?s?|longueur d avance|fera(it)? gagner du temps|cerise sur le gateau|facultati\w*|fer(ont|a) la difference|votre candidature se demarquera|tant mieux|(on|nous) (adorerait|adorerions|appreci(ait|erait|erions|erons|era))|(on est|nous sommes) preneurs?|avec beaucoup d interet|de preference|retiendra (toute )?notre attention)\b/;
const SOUHAITEE = /\b(l ideal (est|c est|serait)|(on|nous) apprecions|(ce|ca) serait bien(?! entendu)|souhaite(e|s|es)?|de preference|si possible|une premiere experience)\b/;
// Dit facultatif avec un mot net. « Une première expérience » ou une ligne sans précision reste une vraie demande.
const DOUX = /\b(souhait\w*|de preference|si possible|(ce|ca) serait bien)\b/;
const FORT = /(?:je|on|nous) (?:ne )?(?:negocie|transige|discute)\w* (?:pas|jamais)\b|^(respect|application) stricte?\b|\b((est|sont) (une|des) conditions? (du poste|d embauche|pour)|(formation|diplome\w*|experience|bac|bts|master|licence|cap|permis)\b.{0,90} (est|sont) attendue?s?|(est|c est) un must|c est la loi|(est|sont) (pour nous |ici |chez nous )?(une|des) evidences?|sans (aucune )?exceptions?|tous les (samedis?|dimanches?|week ?ends?)|(disponib\w*|dispo|present\w*|libre) tout l ete|aucun conge|(jours feries|vacances( \w+)?|week ?ends?) (compris|inclus)(es)?|reservee?s? aux personnes|demandee?s? (avant|a) l embauche|faut (savoir|pas (craindre|avoir peur)|etre|avoir|aimer)|avoir (entre |au moins |plus de )?\d{2} (et \d{2} )?ans|c est tout ce que (je|nous|on) demand\w*|indispensables?|exige(e|s|es)?|obligatoires?|obligatoirement|imperati(f|ve|fs|ves|vement)|requis(e|es)?|necessaires?|vous devez|tu dois|doit|doivent|il (te |vous |nous |me )?faut|^faut|il faudra|redhibitoires?|merci de ne pas postuler|ne pas postuler s(ans|i)|critere n ?1|nous demandons (au moins |au minimum )?(un |une |le |la )?(master|licence|bac|bts|cap|bep|dut|diplome|titre|permis|caces|habilitation|experience)|\ba accepter\b|(non|pas) negociables?|on demande|(est|sont|etre) demandee?s?|demandees?$|essentiel(le|s|les)?|primordial\w*|(est|sont) (tres|vraiment) importante?s?|oblig|faut que (tu|vous)|sinon (c est |ce n est )?(meme )?pas la peine|(et|mais|puis) faut|incontournables?|eliminatoires?|sine qua non|s abstenir|c est la base|(le |au )?c(oe|œ)ur du (poste|metier|job)|transigerons pas|transige pas|devr(a|ez|as|ont) (etre|avoir|posseder|resider|disposer|justifier|maitriser))\b/;
// Une durée minimale ou une maîtrise demandée valent obligation, sauf si la phrase dit « souhaité ».
const IMPLICITE = /\b((ans?|mois) mini\b|tu maitrises|vous detenez|tu detiens|vous acceptez|tu acceptes|(\d+|deux|trois|quatre|cinq|dix) ans (ou|et) (plus|davantage)|minimum|au moins|au minimum|maitris(e|ez|er)(?! de soi)|titulaire|vous possedez|vous justifiez|(?<!\b(mise|mettre|tenir|tenue|remise) )a jour|en cours de validite|(permis|carte|caces|habilitations?|agrement|autorisation)\b[^,.;]{0,40}\b(valides?|en regle))\b/;
// « souhaité mais pas obligatoire », « non exigé » : la négation retire le caractère obligatoire.
const NEGATION = /\b(pas|non|sans etre|ni)\s+(forcement\s+|obligatoirement\s+)?(obligatoire|obligatoirement|oblige|exige|requis|indispensable|necessaire|imperati|demande)\w*/g;
// « ADR non nécessaire », « un diplôme, on s'en fiche » : la phrase dit elle-même qu'elle ne demande rien.
// Le bonjour d'un message, la passation, « l'expérience compte tout autant » : on ne demande rien de plus à la personne.
const PAS_UNE_DEMANDE = /^(?:bonjour|bonsoir|salut|hello|coucou)\b(?!.*\b(?:permis|experience|diplome|cap|bep|bac|bts|anglais|caces|vehicul\w*|ans|disponib\w*|autonome|serieu\w* et)\b)|^(?:l )?(?:experience|motivation|parcours) (?:compte|importe|vaut) (?:tout )?(?:autant|plus)\b|\b(?:mois|semaines?|jours?) en (?:double|binome|tuilage)\b|\bavant son depart\b/;
const SANS_EXIGENCE = /\b(pas|non|ni)\s+(forcement\s+)?(obligatoire|oblige|exige|requis|indispensable|necessaire|demande)|\bon s en (fiche|moque|fout)|peu importe|sans importance|pas grave|ne (te |vous )?(demande|demandons|demande ?t on) pas|\bje m en (fiche|moque|fous)|\bou pas\b|\b(?:nous |on |je )?(?:n (?:attend\w*|exig\w*)|ne (?:cherch\w*|regard\w*)) (?:pas|aucune?|plus) (?:d |de |le |la |les )?(?:annees?|diplome|experience|formation|cv|permis|niveau)\b|\baucune? (permis|diplome|caces|certificat|habilitation|qualification)( [a-z0-9]+){0,2} (n est )?(demande|exige|requis|necessaire|obligatoire)|\baucune? (connaissance|competence|experience|maitrise|formation|notion|pratique)s?\b[^,;.]{0,40} (n est )?(demande|exige|requis|necessaire|obligatoire|attendu)|\bsans (permis|diplome|caces)( [a-e]\d?)? (accepte|bienvenu|possible)|debutant\w* (sont |est )?(les |la |le )?(bienvenu|accepte)|pas besoin d|\b(n est|ne sont|ne sera|ne seront) (pas )?(une condition|demande)|\bsera pas (une condition|demande)/;
// « …, idéalement dans le textile » : la précision qui suit ne change pas le niveau de l'exigence principale.
const PRECISION = /\s*[,;(]\s*(idealement|de preference|si possible|voire|notamment|en particulier)\b.*$/;
// Ouverture de l'offre, pas une exigence : « débutant accepté », « pas de diplôme requis », « formation assurée ».
const OUVERTURE = /\b(n (avez|as) pas (forcement|encore) d experience|jeunes? diplome\w*\b(?! (d|en|du|de)\b)( \w+)?|debutant\w*( \w+)? (accepte|bienvenu)\w*|(nous|on) (formons|forme|te forme|vous forme)\b|tu seras forme\w*|(pas|aucun\w*|sans) (de |d )?(diplome|experience|qualification)s?\b( \w+)?( (requis\w*|exige\w*|necessaire\w*|demande\w*))?|formation (\w+ )?assuree|nous vous formons|vous serez forme\w*|seule votre experience compte|motivation suffit)/;

const SECTION_PROFIL = /^((et )?(toi|vous)$|(pour (nous rejoindre|ce poste|postuler|candidater),? )?(il (te |vous )?(faut|faudra)|(on|nous) (demande|demandons|veut|voulons))( \w+){0,3}$|(le |votre |ton |notre )?profils?( (recherche|ideal|attendu|souhaite|type|du candidat|de poste))?|qui (etes|sommes)[- ]vous|qui es[- ]tu|tu es|tu as|vos? (competences|qualites|atouts|aptitudes|savoirs?)|(les |tes )?(competences|qualites|aptitudes|connaissances)(\s+(requises|attendues|recherchees|demandees|cles?|techniques|professionnelles|et qualites|personnelles))*|pre ?requis|pre-requis|requis|ce qu(e|i|on|il|elle|e l on)?\b.{0,45}\b(atten\w+|recherch\w+|cherch\w+|faut|apport\w+|demand\w+)( (chez|de) (toi|vous))?|(nous|on) (attendons|recherchons|cherchons|demandons|attend|cherche|recherche|demande)( de (vous|toi)| chez (vous|toi))?|vous avez|vous etes|qualifications?|savoirs?(?=\W*$| (requis|attendus|demandes|cles?|techniques|professionnels|et )\b)|savoirs?[- ]faire(?! (le|la|les|l|un|une|du|des) )|savoirs?[- ]etre|exigences|formation et experience|experience et formation|conditions (requises|d acces)|aptitudes)\b/;
const ANNONCE_TRAVAIL = /^(?!.*\b(?:si|avoir|justifi\w*|posseder|etre (?!amene|charge)|maitriser|disposer|connaitre|retenue?s?|formee?s?|remuner\w*|accompagnee?s?|beneficier)\b)(?:au (?:sein|coeur) .{3,60}|sous .{3,60}|en tant que .{3,40}|rattachee? .{3,60}|a ce titre|dans ce cadre|concretement|au quotidien)?,? ?(?:vous|tu|(?:l |notre |le |la )?(?:agent\w*|salarie\w*|titulaire|personne recrutee|technicien\w*|employe\w*))\b(?! (?:aimez|aimes|avez|as|etes (?!charge|en charge|amene)|es (?!charge|en charge|amene)|savez|sais|connai\w*|maitris\w*|possed\w*|justifi\w*|dispos\w*|benefici\w*|parl\w*|recevr\w*)\b).{0,20}\b(?:interven\w*|intervi\w*|assur\w*|realis\w*|effectu\w*|particip\w*|aurez (?:pour|a|en)|auras (?:pour|a|en)|charge\w*|serez|seras|amenee?s?|occup\w*|ger\w*|prenez en|prends en|contribu\w*|ferez|feras|devrez|devras)\b.{0,50}$/;
const SECTION_MISSIONS = /^((les |vos |tes |nos )?(missions?|taches?|responsabilites|activites)( principales?)?$|descriptif|description( du poste| de l offre| de la mission)?|le poste|(a propos de |details de )l offre( d emploi)?|au quotidien|(ton|votre) (quotidien|role)|ce que (vous ferez|tu feras).*|mission principale)\b/;
const SECTION_AUTRE = /^((en (echange|contrepartie)$|(et )?chez nous|de notre cote|nous)$|(les |vos |tes |nos )?avantages?|ce qu(e|on) ?(nous|l on|on)? ?(vous |te |t )?(offrons|proposons|offre|propose)|nous vous proposons|elements de remuneration|contraintes?|pourquoi (nous|\w+)|comment candidater|avantages .{2,30}|(nous|on) (vous |te |t )?(offrons|proposons|offre|propose|fournit|fournissons)|(le )?deroulement( (des? |du )(entretiens?|recrutement|selection))?|(les |nos )?etapes (du|de) (recrutement|selection)|ce qu on (vous |te |t )?(offre|propose|garantit|apporte)|conditions( d exercice| de travail| proposees)?|remuneration|salaire|package|notre offre|ce que (tu gagnes|vous gagnez|vous y gagnez)|la suite|bienvenue chez .{2,40}|criteres|(informations?|infos) (complementaires?|pratiques?|utiles?)|(le |notre )?(cadre( de travail)?|recrutement)$|a propos( de nous| de l entreprise| d \w+| du groupe)?|qui sommes[- ]nous|(l |notre |votre )?(entreprise|societe|etablissement|agence|structure)(?! (de|du|des|d) (devis|budgets?|factures?|plannings?|bulletins?|contrats?|paies?|rapports?|dossiers?))|contexte|process(us)?( de recrutement)?|notre process(us)?|modalites|lieu|contrat|pourquoi nous rejoindre|rejoindre .{0,30}c est( aussi)?|comment postuler|pour postuler|candidatures?|contacts?|date limite)\b/;
// Petits intertitres des offres France Travail (« Expérience », « Formation », « Permis ») : on reste dans le profil.
const SOUS_RUBRIQUE = /^(experiences?|formations?|permis|langues?|competences|savoirs?( et savoir[- ]faire)?|qualifications?|diplomes?|certifications?|habilitations)$/;
// Listes rangées par importance (« Indispensable », « Souhaité », « Un plus ») : l'intertitre donne le niveau des lignes qui suivent.
const RANG = [
  [/^(pre ?requis|criteres?|competences?|conditions?) (obligatoires?|indispensables?|imperatifs?|exigees?)\b/, "obligatoire"],
  [/^((les )?(criteres |competences |points )?(indispensables?|obligatoires?|imperatifs?|exiges?|exigees?)|must have|ce qu il faut absolument|non negociables?|(qualifications?|exigences?) (minimales?|minimums?|de base|requises?))$/, "obligatoire"],
  [/^((les )?(criteres |competences |points )?(souhaite\w*|attendu\w*)|de preference)$/, "souhaitee"],
  [/^((ce qui |et ce qui )?fer(ait|a|ont|aient) la difference|(on|nous) (adorer|aimer|apprecier)(ait|ions)( aussi| egalement)?|(les |ce qui serait )?(un |petits? )?plus|(les |vos )?(atouts?|bonus)|nice to have|(criteres |competences )?apprecie\w*|(ce qui )?serait un plus|(qualifications?|competences?|experiences?) (preferees?|souhaitables?|bonus|supplementaires?)|points? bonus)$/, "atout"],
];
// « Salaire : … », « Lieu : … » : une information, pas une attente.
const INFO = /^(renseignements?|notre process\w*|process\w*|package|prise de poste|demarrage|candidatures?|contact|postuler|salaire|remuneration|taux horaire|horaires?|lieu( de travail)?|dates?( de debut| de prise de poste)?|type de contrat|contrat|duree( du travail| hebdomadaire)?|publie\w*|reference|statut|avantages?|poste a pourvoir|qualification|secteur d activite|temps de travail)\b/;
// Sans rubrique « profil » : une phrase qui exprime une attente.
const ATTENTE = /\b(c est mieux$|(fait|font) partie d(e|u) (vos|tes|ton|votre) (outils?|quotidien)|ne (vous|te|t) (effraient?|fait|font) pas|dispo|avec aisance|couramment|(vraie |reelle |de l |grande )aisance|compt(e|ent) (pour nous|beaucoup|enormement|autant)|peur d(e|es|u)|faut que (tu|vous)|(deuxieme|seconde|troisieme|autre) langue|quelqu ?u?n (de|qui)|une personne|(reserve\w*|ouvert) aux? (personnes?|titulaires?|candidat\w*)|eligib\w*|bonne pratique|aller de soi|(la|une) capacite a|espagnol|allemand|italien|il nous faut|on aimerait|on espere|vertige|cap|bep|bts|but|licence|master|ecole d|dn made|\d+ ans de (metier|pratique|bouteille|terrain)|experience|diplome|bac|permis|caces|maitrise|anglais|titulaire|connaissance|connaitre|disponib\w*|a l aise|sachant|savoir (?!plus)|profil|vous avez|tu as|tu es|vous etes (?!(charge|en charge|responsable|amene))|vous (disposez|justifiez|possedez|savez|aimez|parlez|connaissez|acceptez)|tu (sais|aimes|parles|connais|maitrises))\b/;
// Le site ou l'entreprise parle d'autre chose : jamais une attente envers la personne.
const BRUIT = /^(la|ici)[- ]dessus,? (je|on|nous) .{3,40}$|^pas encore (le |la |de )?(permis|diplome|experience)\b.{0,30}$|^(regardez|voir|consultez|decouvrez) (plutot |aussi |egalement )?(notre|nos|les|l) (autres? )?(offres?|annonces?)\b|^entretiens? (prevus?|programmes?|en visio|semaine \d|(le|du|des le|a partir du) \d)|^recrutement par voie\b|^(a l oral |a l ecrit )?on s en (passe|passera)\b|^(votre|ton|le) rythme$|^(ca|cela) (te|vous) (parle|tente|dit|interesse|branche)\b|^mets? .{1,20} en commentaire|^(un )?seminaires? .{0,25}(tous les|chaque|par an|annuel|entreprise)|^dossier incomplet|^comment (ca|cela) se passe|^reponse (a tout le monde|a tous|sous)\b|^inscription en agence\b|^ferme(ture)? (annuelle|\w+ semaines?|en (aout|juillet|decembre))|\bca coute cher$|^(c est |seule? |surtout )?(votre|ta|la) (motivation|envie|personnalite|savoir.faire) (qui |nous |qui nous )?(compte|prime|interesse|importe|fait la difference)\b|^c est votre savoir.faire qui compte|^(c est un (cdi|cdd|temps partiel|contrat)\b|cdi,|candidature\b.{0,110}\badresser\b|passez (au|a|chez|nous|en) (?!le permis)|rattachee? (a|au)\b(?!.*\b(vous|tu) )|contact et modalites|travailleurs handicapes ?:|.{0,40}ouverts? (a tous(?! les)|aux personnes en situation de handicap)|(afficher|voir) (moins|plus)$|j insiste\b|appelle[ -]?moi\b|appelez[ -]?moi\b|(les )?conditions$|(tous|toutes) les talents|pas de (cv|profil|candidat) parfait|(on|nous) pa(ie|yons)\b|(on|nous) verifi\w+\b(?!.*\bque\b)|a bientot\b|cordialement\b|bien a (vous|toi)\b|gratification\b|tel(ephon\w*)? (au|a|le|entre)\b|(depose|deposez|passe|passez|viens|venez|laisse|laissez)\b.{0,30}\bcv\b|une? (essai|test|mise en situation)\b.{0,60}\b(prevue?|entretien)|(poste|offre|emploi|recrutement) (est )?(ouvert\w*|accessible\w*) (a |aux )(toutes? |tous )?(les )?(personnes? |candidat\w* |travailleurs? )?(en situation de handicap|handicape\w*|rqth)|.{0,60}\b(part|partent|depart) (a|en) la? ?retraite\b|tous les talents|(les |vos |toutes les )?candidatures? (sont |seront )?(etudiees?|examinees?|traitees?|lues?|au fil)\b|renseignements? (aupres|au|par|complementaires?)\b|merci d (ecrire|envoyer|indiquer|preciser|joindre|avance)\b|(notre|nos|le|les) (logiciels?|outils?|progiciels?)\b.{0,30}\bs apprend\w*|(debut|demarrage|prise de poste) (en|le|au|des|souhaite\w*|prevu\w*|immediat\w*)\b(?!.*\b(diplome|permis|experience)\b)|(parfait|ideal) pour (un|une|les|des|completer)\b|ce dont (on|nous|je) (se|nous|me) (fiche|fichons|moque|moquons|fout)|vous (etes|serez) (deux|trois|quatre|cinq|six|\d+) ?:|une? (visite|test|formation) .{0,60}\b(est|sera) (passee?|prevue?|organisee?|faite?|propose[er]?)\b|(seule )?(ta|votre|la) motivation (compte|suffit|fera)|seule la motivation|le process\w*( de recrutement)? ?:|promis\W*$|\d+ (partages?|vues?)\b|ne pas jeter|reunion d information|(alors )?(ce|cette) (poste|job|stage|offre|mission) est fait\w* pour (vous|toi)|vous connaissez quelqu ?un que|partagez la\b|toute candidature incomplete|(les |la |votre )?candidatures?\b.{0,60}\b(avant le|adresse[er]|envoye[er]|au plus tard)\b|(en )?(mp|dm)\b|envie\W*$|(envoie|envoyez)( moi| nous)? (ton|ta|votre|vos|un|une)\b|stage (non )?gratifie|hebergement (non |pas )?(fourni|possible|assure)|pas serieu\w* s abstenir|\d+ j aime|vous,? .{0,60}\bet \d+ autres|association reconnue|puisqu|offre (vue|deposee|publiee|mise|en ligne|consultee)\b|envoyer a un ami|(recommander|parrainer) un ami|deposer ma candidature|toutes (les|nos) candidatures|toutes nos (missions|offres)|(un|votre) (cv|mot|message)\b.{0,30}(en (message|mp|prive)|et on s |suffi)|pas de lettre( de motivation)?\b|candidature spontanee|test (de|d) \w+.{0,30}(organise|prevu|avant la (mission|prise))|interesse\w*$|cliquez\b|nous contacter\b|contactez\b|agences? (s abstenir|\w+ s abstenir)|\W*((\d+ )*\d+ (commentaires?|reactions?|republications?)|top commentaires?|si ce n est pas pour (toi|vous)|pratique pour \d|je (postule|candidate)|ajouter aux favoris|imprimer|repondre a cette offre|voir le numero|(recherches|offres|annonces) similaires|ces offres|vos donnees|mentions legales|gerer mes cookies|vous devez creer un compte|(type|nature) de contrat|contrat (travail|a duree)|secteur d activite|temps (plein|partiel)$|travail (a|en journee)$|duree du travail|j aime\b|qualification :|conseils de securite|type (d emploi|de poste)|niveau d etudes$|partagez\b|voir la traduction|activer une alerte|sans reponse|localiser|(question|raconte)\b.{0,60}\b(preselection|interesse)|(tes|vos) soins offerts|(ce|vous vous) reconnaissez|appelez|ecrivez a|c(di|dd)( |$)(?!.{60})|sur site$|(salaire|remuneration|traitement indiciaire|convention( collective)?(?! (de stage|tripartite)\b) \w+|pas de (travail|service|nuit|coupure|dimanche|week)|pour ca il (te|vous) faut$|(on|nous) (veut|voulons) une? \w+(?!.{0,40}\bqui\b))\b|postuler|voir (plus|moins)|lire la suite|envoyer un message|sauvegarder|enregistrer|portes ouvertes|partager(?! (nos|notre|les|des|vos|votre|une?)\b)|signaler(?= (l |cette |une? |le )?(offre|annonce|erreur|probleme|abus)|$)|suivre(?= (l |la |cette |notre )?(entreprise|page|societe|recruteur|offre|annonce)\b|$)|publie\w* (il y a|le|hier|aujourd)|mis\w* en ligne (le|il y a|hier|aujourd)|il y a \d+|\d+ (candidat\w*|vues?|reactions?|commentaires?|abonnes?)|offre (verifiee|sponsorisee|d emploi n)|ref(erence)?\b.{0,30}\d|candidature (simplifiee|a (envoyer|transmettre|adresser))|(on|nous) (veut|voulons|souhaitons|avons hate de) vous rencontrer|.{0,60}\bs engage (en faveur|pour (l |la |le )?(egalite|diversite|inclusion|emploi))|.{0,80}\ba l essai\b|(postule|postulez)\b|demarrage\b|date limite))|\b(envoy(er|ez|e|ons)|transmettre|adress(er|ez)|joindre|deposer|merci d)\b.{0,60}\b(cv|candidatures?|lettre|mail|courriel)\b|^cv\b.{0,25}\blettre|^[#@]\w+|^candidature\b.{0,60}@/;
const PAIE = /(\bde remise\b|\ben repos$|€|\b\d{3,5} ?(brut|net)s?\b|\bfixe \d|\beuros?\b|\b(brut|net) (par |\/ ?)?(mois|an|heure|annuel|mensuel)|\b(13|14) ?e(me)? mois|tickets? resto|tickets? restaurants?|\bmutuelle\b|\brtt\b|\binteressement\b|\bprime(s)? (de|d|sur)|\bpanier\b|taux horaire|\bacompte|\bremuneration\b|\bsalaire\b|\blogement (possible|fourni)|majorations?\b|conges( payes)?\b|rifseep|\bcnas\b|\bteletravail\b)/;
// L'entreprise se présente : « Nous avons 20 ans d'expérience » n'est pas une exigence.
const EMPLOYEUR = /^(l |la |le |les |notre )?(association|entreprise|societe|groupe|maison|fondation|cabinet|agence|clinique|cooperative|mutuelle|etablissement|mairie|residence)\b(?=.*\b(depuis (19|20)\d\d|a but non lucratif|cree\w* en (19|20)\d\d|emploie \d+|compte \d+))(?!.*\b(vous|experience|diplome|permis|maitrise)\b)|^(l[ea]s? (notre|notres)\b|(nous|on) (sommes|avons|comptons|proposons|offrons|est|a|aide)\b(?!.*\b(recherch|cherch|besoin|faut|devez))|notre (entreprise|societe|agence|groupe|maison|cabinet|equipe|boutique|savoir faire)|l (entreprise|agence|equipe)|la (societe|maison)|le (groupe|cabinet)|rejoi(gnez|ns)|acteur|leader|(la|une) formation (reglementaire )?(est|sera) (dispensee|assuree|prevue|prise en charge)|un binome|depuis \d|implante|avec \d+ ans)\b/;
// Ce qu'un CV ne dit presque jamais, même quand c'est vrai : à confirmer dans la candidature.
const CONDITION = /\b(vertige|ressortissant\w*|nationalite (francaise|europeenne)|disponib\w*|horaires?|(tot|tard) le (matin|soir)|week.?ends?|samedis?|dimanches?|jours feries|en soiree|travail (de nuit|poste|en \dx8|en equipe \dx8)|[235]x8|decouches?|astreintes?|deplacements?|(?<!aide(r)? a la )mobil(e|ite)( geographique)?(?! reduite)|casier( judiciaire)?|(entre |de )?\d{2} (a|et|ans et) \d{2} ans|majeur\w*|moyens? de (locomotion|transport)|propres moyens|aptitude medicale|visite medicale|non.?fumeu\w*|tout l ete|juillet et aout|references? (demandees?|exigees?|souhaitees?|controlables?)|habiter|resider|autorisation de travail\w*|eligib\w*|permis de travail|titre de sejour|extrait de casier.*|dispo)\b/;

// Alternance, apprentissage, stage : l'offre s'adresse à quelqu'un qui étudie encore. Le diplôme cité est alors souvent celui qu'on prépare.
const POUR_ETUDIANT = /\b(alternan(ce|te?s?)|apprenti(e|s|ssage)?|contrat (d |de |en )?(apprentissage|professionnalisation|alternance)|contrat pro|stage|stagiaire)\b/;
// « Vous préparez un BTS », « étudiant en licence », « inscrit en école » : un diplôme en cours répond à la demande.
const PREPARE = /\b((etes|es) (actuellement )?en (licence|master|bts|but|l[123]|m[12]|bac ?\+|(premiere|deuxieme|troisieme|derniere|1 ?re|2 ?e|3 ?e) annee)|prepar(ez|es|ant|er|e|ation)|en (preparation|formation)|en cours (de|d)|inscrite?s?|integr(ez|es|er|ant|es)|(tu |vous )(suis|suivez|visez|vises|entrez|entres|rentrez|rentres|commencez|commences|poursuivez|poursuis)|etudiante?s?|eleves?|en vue (d|de)|souhait\w+ (preparer|integrer|suivre|obtenir|passer)|pour (preparer|obtenir)|a la rentree|cursus|actuellement en)\b/;
const OBTENU = /\b(titulaires?|obtenue?s?|validee?s?|(etes|es|etre|jeunes?|deja|sois|soyez) diplomee?s?|(possed|dispos)(ez|es)|avez (deja )?(un|le|votre)|deja (un|le|en poche)|en poche)\b/;
// Ce qui tient au statut d'étudiant ou à l'âge : un CV le dit rarement, il se confirme.
const STATUT = /\bage mini\w*|\bmini\w* 1[4-8] ans\b|\bmaxi\w* [23]\d ans\b|\brythme\b(?=.*\b(alternance|cours|ecole|entreprise|cfa|semaines?|jours?)\b)|\bconventions? (de stage|tripartite)|\b(inscrite?s?|scolarisee?s?)\b(?=.*\b(ecole|etablissement|cfa|cursus|formation|universite|organisme)\b)|\b((re)?cherch(ez|es|ant)|souhait(ez|es)|dans le cadre d) (effectuer |realiser |faire )?(un|une|d un|d une|votre|ton)? ?(stage|alternance|apprentissage|contrat (d |en |de )\w+)\b|(?<!enfants (de|des) .{0,14})\b(avoir|vous avez|tu as|etre age\w*( d)?|age\w* d|des|au moins|minimum|plus de|moins de)( au moins| au minimum| minimum)? (1[5-8]|2[0-9]|30) ans\b(?! (d |de )?(experience|metier|pratique|dans|en|sur))|\b1[5-8] ans (revolus?|minimum|au moins|et plus|obligatoire\w*|imperati\w*)|\bmajeure?s?\b(?! (partie|projet|enjeu))|\bstatut (d )?etudiant\b|^(vous etes |tu es |etre )(un |une |actuellement )?etudiante?\b(?! (en|de|d|a|dans|au)\b)/;

// « BTS abandonné en 2024 », « non obtenu » : on ne le prépare plus.
const ARRETE = /\babandon|\b(arrete|interrompu)e?s?\b|\b(non|pas) (termine|valide|obtenu|acheve|fini)|\bsans (le |avoir le )?diplome\b|\bniveau (bac|bts|cap|bep|bp|brevet pro\w*|licence|dut|master)\b|\bannee (suivie|seulement|uniquement)\b/;
/**
 * L'offre s'adresse-t-elle à quelqu'un qui étudie ? Le titre, l'étiquette du contrat ou la phrase de recrutement le disent.
 * « CDI, vous encadrez deux apprentis », « formateur en CFA », « responsable des stages » : non.
 */
function estPourEtudiant(lines, t) {
  const tete = lines.slice(0, 6), titre = fold(tete[0] || ""), contrat = /\bcontrat (d |de |en )?(apprentissage|professionnalisation|alternance)\b|\bcontrat pro\b/.test(t);
  if (/\b(formateur|formatrice|enseignant\w*|tuteur|tutrice|maitre d apprentissage|responsable (de |des |du )?(l )?(stages?|alternance|apprentissage)|developpeu\w* (de |des )?(l )?(apprentissage|alternance)|(charge|conseill)\w* (de|des|en) (l )?(apprentissage|stages?|alternance|relations?))\b/.test(titre)) return false;
  const duTitre = POUR_ETUDIANT.test(titre) || tete.some((l) => l.length < 100 && /^(offre (d |de )?)?(alternan(ce|te?)|apprentie?|apprentissage|stage|stagiaire)\b/.test(fold(l))), cdi = tete.some((l) => /\bcdi\b/.test(fold(l)));
  if (cdi && !duTitre && !contrat) return false;
  // « Foulée & Cie · Angers (49) · Alternance · 24 mois », « Contrat : stage » : l'étiquette, pas une phrase.
  const etiquette = tete.some((l) => l.split(/\s*[·|•,:()\/]\s*|\s+[-–—]\s+/).some((x) => /^(contrat |offre |type |en |d |de |un |une )*(alternance|apprentissage|stage|contrat pro|professionnalisation)( (de|a partir|des|\d).*)?$/.test(fold(x).trim())));
  return duTitre || etiquette || contrat || /\b(offre|proposition|recherch\w+|recrut\w+|cherch\w+|propos\w+|accueill\w+)( d| de| en| un| une| e| notre| son| sa| nos| ses)* (futur\w* |jeunes? )?(stage|stagiaires?|alternan\w+|apprenti\w*)\b/.test(t);
}

/* ---------- lecture de l'offre ---------- */

const puceDe = (l) => /^\s*([-–—•▪*✅✓✔➡👉>·○●◦])/u.exec(l || "")?.[1] || "";
function cleanLine(l) {
  return l.replace(/^\s*o\s+(?=[\p{Lu}\d])/u, "").replace(/\s+;\s*$/, "").replace(/^[^\p{L}\p{N}(«"#@€+]+/u, "").replace(/^\d{1,2}(?:[.)]\d{0,2})+\s+(?=\p{Lu})/u, "").replace(/^\+\s+/, "").replace(/[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u, "").replace(/\s+/g, " ").trim();
}

/** Niveau porté par le texte lui-même, ou null s'il ne dit rien. */
function marqueur(t) {
  t = t.replace(/\b(un|gros|petit|vrai) \+(?!\s?[\w(])/g, "$1 plus"); // « = un + »
  const u = t.replace(NEGATION, " "), v = u.replace(PRECISION, "") || u;
  // « Il faut connaître l'hygiène (HACCP, un plus) » : le plus ne vaut que pour la parenthèse.
  const hors = v.replace(/\([^)]*\)/g, " "); if (hors !== v && ATOUT.test(v) && !ATOUT.test(hors) && FORT.test(hors)) return "obligatoire";
  if (ATOUT.test(v.replace(/\b(votre|vos|ta|ton|tes)\b.*\bfer(a|ont) la difference\b/, " "))) return "atout";
  if (FORT.test(v)) return "obligatoire";
  if (SOUHAITEE.test(u)) return "souhaitee";
  return IMPLICITE.test(v) ? "obligatoire" : null;
}

// Une abréviation ne finit pas une phrase.
const phrasesDe = (l) => l.split(/(?<!\b(?:ex|etc|env|min|max|cat|art|tel|n|M|Mme|St|Ste|réf|niv|h|bac|av|cf|sept|oct|nov|déc|janv|févr))[.!?;]+\s+(?=[\p{L}\p{Extended_Pictographic}«(]|\d+ (?:ans|sites?|jours?|soirs?|heures?|personnes?|postes?|magasins?|chantiers?)\b)/u).map((s) => s.trim()).filter((s) => s.length > 3);
const VOUS = "(?:vous|tu) (?:avez|as|justifiez|justifies|disposez|disposes|possédez|affichez|affiches|présentez|cumulez|totalisez|détenez|maîtrisez|maîtrises|êtes|es|connaissez|connais|parlez|parles|savez|sais|acceptez|acceptes|aimez|aimes|faites)";
const VERBE = "(?:d['’e ]\\s?)?(?:savoir|connaître|connaitre|avoir|être|etre|pouvoir|parler|conduire|lire|écrire|maîtriser|accepter|aimer)";
/** Coupe une phrase longue en exigences plus courtes : phrases, « vous avez… », diplôme et expérience, puis « Permis B obligatoire, permis C apprécié ». */
// « VBA requis et SQL apprécié », « Excel souhaité, VBA non requis » : chaque bout nomme son sujet et dit son niveau.
const NIVEAU_SEUL = /\b(?:n est|ne sont|est|sont|serait|seraient|absolument|imperativement|forcement|pas|non|ni|un|plus|atout|requis|exige|obligatoire|indispensable|imperatif|imperative|necessaire|demande|souhaite|souhaitable|apprecie|facultatif|facultative)(?:e?s)?\b/g;
const sujetDe = (f) => f.replace(NIVEAU_SEUL, " ").replace(/[^a-z0-9+#]+/g, " ").trim();
function chacunSonNiveau(line) {
  const l = line.split(/\s*(?:,|\s(?:et|mais)\s)\s*(?![^(]*\))/i);
  if (l.length < 2 || line.length > 120) return null;
  return l.every((b) => { const f = fold(b).trim(), sujet = sujetDe(f); return sujet && sujet !== f.replace(/[^a-z0-9+#]+/g, " ").trim() && !/^(du|de|des|d|a|au|aux|en|sur|avec|pour|dans)\b/.test(f) && f.split(/\s+/).length <= 7 && (marqueur(f) || NON_DEMANDE.test(f)); }) ? l : null;
}
function splitReq(line) {
  // « Idéalement, vous avez déjà travaillé… » : le mot d'ouverture dit le niveau, il reste avec la demande.
  line = line.replace(/(?<=^|[.!?]\s)(Idéalement|Dans l['’]idéal|De préférence|Si possible),\s+(?=(?:vous|tu)\s)/giu, "$1 ");
  const seuls = chacunSonNiveau(line); if (seuls) return seuls.map((t) => ({ t, niv: null }));
  if (/^savoir lire, [ée]crire(,| et) (et )?(compter|parler)/iu.test(line)) return [{ t: line, niv: null }];
  line = line.replace(/(?:^|(?<=[.!?]\s))[^.!?]*\?\s+(?:ça|ca|cela) (?:nous )?(?:va|convient|marche)(?: aussi)?[.!]?/giu, " ").trim(); if (!line) return [];
  const out = [], phrases = line.length < 90 && !/[.!?;]\s+(?:\p{L}|\d+ (?:ans|sites?|jours?|soirs?|heures?|personnes?|postes?|magasins?|chantiers?)\b)/u.test(line) ? [line] : phrasesDe(line);
  for (const p of phrases) {
    // « …, à défaut, un bac +2 » : la suite de la même demande.
    if (out.length && (/^(à|a) défaut\b/i.test(p) || /^(les |un |une |le |la )?(autres )?(diplômes?|titres?|formations?|profils?)\b.{0,60}\b(également|aussi)\b.{0,12}(recevables?|accept|admis|bienvenu)/i.test(p) || (/^une? (cap|bep|bac|bts|titre|dut|but|licence)\b.{0,90}\b(va|convient|vont|conviennent|marche|passe)( aussi| également| très bien)*\.?$/iu.test(p) && DIPLOMES.some((d) => d.re.test(fold(out[out.length - 1].t)))))) { if (/\bavec\b.*\bans\b/i.test(p)) continue; // « Un CAP avec cinq ans de dépannage nous va aussi » : une autre voie, pas une demande de plus
      out[out.length - 1].t += ", " + p.charAt(0).toLowerCase() + p.slice(1); continue; }
    let bouts = [p];
    const couper = (re) => { bouts = bouts.flatMap((b) => b.split(re).map((s) => s.trim()).filter((s) => s.length > 2 || /^[CF]#$/.test(s))); };
    if ((p.match(/ \+ (?=\p{L})/gu) || []).length && /\b(permis|caces|fimo|fco|carte|habilitation|autorisation|dipl[oô]me|[êe]tre DE\b)/i.test(p)) couper(/\s\+\s(?=\p{L})(?![^(]*\))/u);
    couper(/,\s+et\s+(?=quelqu['’]un )/iu);
    // « Vous maîtrisez Cegid, et Excel n'a pas de secret pour vous », « à l'aise avec l'informatique et la connaissance de SAP est un plus » : deux demandes.
    if (OUTILS.some((o) => aOutil(fold(p).split(/ et (?=[^,]{2,30} n (?:a|ont) (?:pas|plus))/)[1]?.split(" n ")[0] || "", o))) couper(/,?\s+et\s+(?=[^,]{2,30} n['’](?:a|ont) (?:pas|plus|aucun) (?:de )?secrets? pour (?:vous|toi))/iu);
    couper(/,?\s+et\s+(?=(?:la |une )(?:connaissance|maîtrise|pratique) [^,]{3,40} (?:est|serait|sera) (?:un |une )?(?:vrai |gros |petit |réel )?(?:plus|atout|bonus|appréci))/iu);
    couper(/,?\s+et\s+(?=(?:deux|trois|des|\d) r[ée]f[ée]rences\b)/iu);
    couper(/,\s+et\s+(?=(?:le |l['’]|la )?(?:français|anglais|allemand|espagnol|italien)\b)/iu);
    couper(/,?\s+et\s+(?=[^,]{4,60} ne (?:vous|te|t['’]|vous fait|te fait) ?(?:dérange|gêne|rebute|effraie|fait|fasse)\w* pas\b)/iu);
    couper(/,\s+(?=(?:le|la|l['’]|les|un|une)\s?[^,]{2,30} (?:est|sont|serait|seraient|sera|seront) (?:(?:le|la|les|un|une) )?(?:bienvenue?s?|plus|atout|bonus|appréci\p{L}*|bien pratique)\b)/iu);
    // « Titulaire du bac, vous intégrez un BTS à la rentrée » : un diplôme obtenu et un diplôme à préparer.
    bouts = bouts.flatMap((b) => { const m = /,?\s+(?:et\s+)?(?=(?:vous|tu) (?:prépar|intégr|souhait|vis|entr|rentr|commenc|poursui|(?:êtes|es) inscrit))/iu.exec(b), a = m && fold(b.slice(0, m.index)), z = m && fold(b.slice(m.index)); return m && DIPLOMES.some((d) => d.re.test(a)) && DIPLOMES.some((d) => d.re.test(z)) ? [b.slice(0, m.index), b.slice(m.index + m[0].length)] : [b]; });
    couper(/,\s+(?=(?:le|la|l['’]|un|une)\s?(?:permis|caces|anglais|bafa|ssiap)\b[^,]{0,20} (?:est|serait|sera) (?:un |une )?(?:plus|atout|bonus|appréci))/iu);
    if (/^[^:]{4,45}\s:\s/.test(p) && (p.match(/,\s+(?:une?|des|de la|du)\s/giu) || []).length > 1) couper(/,\s+(?=(?:une?|des|de la|du)\s)/iu);
    if ((p.match(/\s·\s/g) || []).length > 1) couper(/\s·\s(?![^(]*\))/u);
    if (/\b(quelqu['’]un|une personne|il (nous|te|vous) faut)\b/i.test(p)) couper(/,\s+(?:et\s+)?(?=qui (?:connaît|connait|sait|a|est|maîtrise|aime|parle)\b)/iu);
    // « Nous attendons un bon usage d'Excel, une expression orale soignée et le respect du secret bancaire » : un outil et des qualités se jugent à part.
    { const m = /^(?:.{0,40}?\b(?:attend|demand|recherch|appréci)\p{L}*)(?: aussi| également)? (?=(?:une?|des?|du|le|la|l['’])\s?)/iu.exec(p), l = m && p.slice(m[0].length).split(/,\s+(?:et\s+)?(?=(?:une?|des|du|le|la|de la|de l['’]|l['’])\s?)|\s+et\s+(?=(?:une?|des|du|le|la|de la|de l['’]|l['’])\s?)/iu), k = l && l.length > 1 ? l.map((x) => categorie(fold(x))) : []; if (k.includes("savoir-etre") && k.some((x) => ["outil", "langue", "permis", "habilitation", "diplome"].includes(x)) && !l.some((x) => marqueur(fold(x)))) bouts = l; }
    // « Sachant lire un plan, permis B obligatoire » : deux demandes.
    bouts = bouts.flatMap((b) => { const m = /,\s+(?=permis (?:de conduire )?[A-E]{1,2}\b[^,]{0,30}$)/iu.exec(b), a = m && fold(b.slice(0, m.index)); return m && !marqueur(a) && a.split(" ").length > 2 && ["competence", "outil", "savoir-etre"].includes(categorie(a)) ? [b.slice(0, m.index), b.slice(m.index + m[0].length)] : [b]; });
    if (p.length >= 60) {
      couper(new RegExp(`(?:,\\s+(?:et |mais )?|\\s+(?:et|mais)\\s+)(?=${VOUS}\\b)(?![^(]*\\))`, "iu"));
      couper(/,\s+et\s+(?=(?:vous \p{L}+ez|tu \p{L}+s)\s)(?![^(]*\))/iu);
      if (/^(?:vous (?:connaissez|maîtrisez|savez|possédez)|tu (?:connais|maîtrises|sais))\s/iu.test(p)) couper(/\s+et\s+(?=(?:vous vous (?:débrouillez|servez|exprimez)|vous (?:maîtrisez|savez|connaissez|parlez|êtes à l['’]aise)|tu te (?:débrouilles|sers)|tu (?:maîtrises|sais|connais|parles|es à l['’]aise))\s)(?![^(]*\))/iu);
      // « Manager de terrain, vous savez motiver une équipe » : une apposition n'est pas une demande à part.
      if (bouts.length > 1 && bouts[0].split(" ").length <= 4 && !/^(vous|tu|on|nous)\b/i.test(bouts[0]) && !marqueur(fold(bouts[0])) && !SAVOIR_ETRE.some(([, re]) => re.test(fold(bouts[0])))) bouts.splice(0, 2, `${bouts[0]}, ${bouts[1]}`);
      // « Il faut savoir tailler, d'avoir une bonne condition physique, et si possible de conduire… » : autant de demandes.
      if (/\b(il (te |vous )?faut|faut|on demande|vous devez|tu dois|savoir|devez)\b/i.test(p)) couper(new RegExp(`,\\s+(?:et\\s+)?(?=${VERBE}\\b)(?![^(]*\\))`, "iu"));
      couper(/,?\s+et (?=(?:si possible|idéalement)\b)(?![^(]*\))/iu);
      couper(/,\s+(?:tout comme |ainsi que |ainsi qu['’]|de même que |de même qu['’])(?=(?:une?|la|le|quelques|des) |l['’])(?![^(]*\))/iu);
      couper(/,\s+(?:et )?(?:après|avec) (?=(?:un|une|ton|votre) (?:bac|bts|but|dut|licence|cap|dipl))/iu);
      // « Vous savez utiliser Canva, et si vous maîtrisez aussi InDesign, tant mieux » : la seconde moitié est un plus.
      couper(/,\s+et\s+(?=si (?:vous|tu) )(?![^(]*\))/iu);
      // Un diplôme et une expérience se jugent chacun de leur côté ; « ou à défaut » reste une alternative.
      bouts = bouts.flatMap((b) => { const m = /(?:,|\s+et)\s+(?:d['’])?(?=(?:(?:une |un |\d+ (?:à \d+ )?ans?|au moins \d)[^,.(]{0,40}expérience|(?:au moins |minimum )?(?:\d+|deux|trois|quatre|cinq|six|dix) ans? (?:minimum )?(?:de |d['’])(?:expérience|pratique|métier|terrain|atelier|chantier|cuisine|route|labo|plateau)))(?![^(]*\))/iu.exec(b); const t = m && fold(b.slice(0, m.index)), dernier = m && /\bou\b([^,]*)$/.exec(t); return m && (DIPLOMES.some((d) => d.re.test(t)) || DIPLOME_NOMME.test(t)) && (!dernier || DIPLOMES.some((d) => d.re.test(dernier[1])) || DIPLOME_NOMME.test(dernier[1])) ? [b.slice(0, m.index), b.slice(m.index + m[0].length)] : [b]; });
    }
    // « Enfin, deux choses qui ne s'apprennent pas dans les livres : la discrétion et la pédagogie » : on garde ce qui est demandé.
    bouts = bouts.map((b) => { const m = /^([^:]{25,}?)\s?:\s+([^:]{4,80})$/u.exec(b); if (!m) return b; const a = fold(m[1]), z = qualitesDe(fold(m[2])); return !qualitesDe(a).q.length && z.q.length > 0 && z.reste.length < z.q.length && categorie(a) === "competence" && !marqueur(a) && /\b(choses?|qualites?|points?|mots?|criteres?|tenons|compte\w*)\b/.test(a) ? m[2] : b; });
    const tete = marqueur(fold(bouts[0]).replace(PRECISION, "")), exige = /\b(il (te |vous )?faut|^faut|on demande|vous devez|tu dois|imperativement)\b/.test(fold(bouts[0]));
    bouts.forEach((b, i) => {
      const segs = b.split(/,\s+(?![^()]*\))/);
      // Un segment qui précise (« idéalement dans le textile ») reste attaché à l'exigence qui précède.
      const niv = segs.map((s) => /^\s*(idealement|de preference|si possible|voire|notamment|en particulier|ou|soit|du|de|des|d un\w*|a l (oral|ecrit)|(est|sont) \w+$|imperativement$|obligatoirement$|sans (aucune )?exceptions?|aucun conge|c est la loi|condition \w+|(imperativement|obligatoirement) (en|dans|sur|avec))\b/.test(fold(s)) ? null : marqueur(fold(s)));
      const herite = i && exige && !marqueur(fold(b)) && new RegExp(`^${VERBE}\\b`, "iu").test(b) ? tete : i && !marqueur(fold(b)) && /^(une? |l['’]|la |le )/i.test(b) && tete === "atout" && !/^vous/i.test(b) && bouts.length === 2 && /tout comme|ainsi qu|de même qu/i.test(p) ? "atout" : null;
      if (niv.filter(Boolean).length < 2) { out.push({ t: b, niv: herite }); return; }
      let cur = []; const l = [];
      segs.forEach((s, k) => { cur.push(s); if (niv[k]) { l.push(cur.join(", ")); cur = []; } });
      if (cur.length) l[l.length - 1] += ", " + cur.join(", ");
      out.push(...l.map((t) => ({ t, niv: null })));
    });
  }
  return out.flatMap(chaqueTitre);
}
/** « Permis B, attestation préfectorale et AFGSU 2 à jour », « le diplôme d'État et l'inscription à l'Ordre sont obligatoires » : chaque titre se vérifie à part. */
function chaqueTitre({ t, niv }) {
  const m = /^((?:le |un |votre )?permis (?:de conduire )?[A-E]{1,2}\b[^,;()]{0,40}),\s+(?=(?:l['’]|une? |la |le )?(?:attestation|carte|afgsu|fimo|fco|caces|casier|visite|psc|sst)\b)/iu.exec(t);
  if (m) return [{ t: m[1], niv }, { t: t.slice(m[0].length), niv }];
  const d = /^(.*\bdipl[oô]me d['’][EÉée]tat [^,;()]{4,60}?)(?:,| et)\s+(?:l['’]|une |votre )?(inscription (?:à|au) .*)$/iu.exec(t), dit = d && marqueur(fold(t)), net = (x) => x.replace(/\s+(?:sont|est) (?:absolument )?(?:obligatoires?|exigée?s?|requise?s?|indispensables?|nécessaires?|appréciée?s?|souhaitée?s?)\.?$/iu, "");
  return d ? [{ t: d[1], niv: niv || dit }, { t: net(d[2]).replace(/^i/, "I"), niv: niv || dit }] : [{ t, niv }];
}

// « Permis B : pas obligatoire », « CACES (non requis) » : un titre seul, aussitôt déclaré sans objet.
const TITRE_LIBRE = /^(le |la |l |un |une )?(permis|diplome|caces|bafa|ssiap|sst|fimo|fco|habilitation|certificat)( (de|conduire|conduite|categorie|professionnel|r?\d{1,3}[a-z]?|[a-e]\d?|be|ce|pl|spl))* (est |sont |n est )?(pas|non) (forcement |obligatoirement )?(obligatoire|oblige|exige|requis|indispensable|necessaire|demande)\w*$/;
/** Retire les formules d'ouverture ; null si la ligne n'exprime rien d'autre. */
// « SQL (non requis) », « Power BI : pas obligatoire » : la même chose pour toute demande courte, sans autre avis dans la ligne.
const NON_DEMANDE = /[\s(:,–-]*\b(?:(?:n est|ne sont|est|sont) )?(?:pas|non) (?:forcement |obligatoirement )?(?:obligatoire|oblige|exige|requis|indispensable|necessaire|demande)e?s?\)?$/;
function nonDemande(part) {
  const f = fold(part).replace(/\s+/g, " ").trim(), reste = f.replace(NON_DEMANDE, "");
  return reste !== f && reste.split(" ").length <= 6 && !/[,;.]/.test(reste) && !ATOUT.test(reste) && !FORT.test(reste);
}
function sansOuverture(part) {
  part = part.replace(/,?\s*peu importe (?:le|la|les)quel(?:le)?s?\b/iu, ""); // « Premiere ou Resolve, peu importe lequel » demande bien l'un des deux
  const net = part.replace(/\s*\((?:niveau )?débutant[^)]*accept[^)]*\)/iu, ""); if (words(net).length) part = net;
  if (nonDemande(part)) return null;
  if (TITRE_LIBRE.test(fold(part).replace(/[^a-z0-9]+/g, " ").trim())) return null;
  if (SANS_EXIGENCE.test(fold(part).replace(/\([^)]*\)/g, " ")) && !ATOUT.test(fold(part).replace(NEGATION, " ")) && !SOUHAITEE.test(fold(part))) {
    const l = part.split(/\s*[,.;:]\s+/).filter((m) => !SANS_EXIGENCE.test(fold(m))); const utile = (m) => { const g = fold(m); return marqueur(g) || ATTENTE.test(g) || SAVOIR_ETRE.some(([, re]) => re.test(g)) || categorie(g) !== "competence"; };
    part = l.length && l.some(utile) && l.length < part.split(/\s*[,.;:]\s+/).length && !/^[\p{Lu}]*\s*$/u.test(l.join("")) && (!/^(anglais|un diplome)/.test(fold(part)) || l.some((m) => marqueur(fold(m))) || part.split(/\s*[,.;:]\s+/).every((m) => !SANS_EXIGENCE.test(fold(m)) || sujetDe(fold(m)))) ? l.join(", ") : ""; if (!part) return null;
  }
  const morceaux = part.split(/\s*[,.;:]\s+|,?\s+mais\s+|\s+[-–—]\s+/);
  if (!morceaux.some((m) => OUVERTURE.test(fold(m)))) return part;
  const reste = morceaux.filter((m) => !OUVERTURE.test(fold(m)) && words(m).length);
  return reste.length ? reste.join(", ") : null;
}

/** Les qualités demandées dans une phrase, et ce que la phrase demande d'autre. */
const MOTIF = /,? (?:parce qu\w*|y compris|quoi qu il arrive|meme (?:au|a|quand|si|en|dans|avec|le|la|les|apres|sous))\b| : | ; /;
function qualitesDe(phrase) {
  const tete = phrase.split(MOTIF)[0]; if (tete !== phrase && tete.length > 8 && SAVOIR_ETRE.some(([, re]) => re.test(tete))) phrase = tete;
  // « … pour vulgariser le droit », « … car le travail est dehors » : le motif ne se juge pas.
  phrase = phrase.replace(/^(on dit (de|que) (vous|toi) (que )?(vous etes|tu es)?|(on|nous) (attend\w*|recherch\w*|cherch\w*|prefer\w*) (quelqu ?u?n|une personne) (de |qui )?)/, " ").replace(/\bquand (le|la|les|l|un|une|ca|tout) .*$/, " ");
  const f = SAVOIR_ETRE.some(([, re]) => re.test(phrase.split(/ (?:pour|car|puisque|sans que|sans qu|sans te|sans se|sans vous|face aux?|face a) /)[0])) ? phrase.split(/ (?:pour|car|puisque|sans que|sans qu|sans te|sans se|sans vous|face aux?|face a) /)[0] : phrase;
  const q = SAVOIR_ETRE.filter(([, re]) => re.test(f)); let reste = f;
  for (const [, re] of q) reste = reste.replace(new RegExp(`(?:${re.source})\\w*`, "g"), " ");
  return { q, reste: idees(reste.replace(/\b(client\w*|clientele|on|confie\w*|donnees?|cles?|negociable|donc|imprevus?|allie\w*|meilleurs?|qualites?|attendu\w*|aptitude|capacite|travailler|pluridisciplinaire|vrai\w*|service|physique|ecrite?|orale?|equipe|situations?|tendues?|consignes?|collegues?|gens|rapport|toute epreuve|humeur|matin|soir|securite|regles?|respect)\b/g, " ")).filter(([w]) => !/^[a-z]{1,2}$/.test(w)) };
}

function categorie(t) {
  if (/^\W*(?:(?:il faut |faut )?savoir |capacite a )s adapter\b/.test(t)) return "savoir-etre";
  if (STATUT.test(t) && !DIPLOMES.some((d) => d.re.test(t)) && !DIPLOME_NOMME.test(t) && !PERMIS.test(t)) return "condition";
  if (/\bvaccin\w*\b/.test(t) && !/\b(infirm|soin|campagne|animal|chien)/.test(t)) return "condition";
  if (/^\W*((il |vous |tu )?(faut|devez|dois) )?(etre )?(dispo|libre|presente?)\b.*\b(samedis?|dimanches?|week ?ends?|soirs?|vendredis?)\b/.test(t)) return "condition";
  if (/^\W*(au moins )?(une|deux|trois|\d) saisons? (en|dans|d|de|au|a) (?!apres)/.test(t)) return "experience";
  t = t.replace(/\b(une?|deux|trois|quatre|cinq|six|sept|huit|dix)(?= (ans?|annees?)\b)/g, (x) => NOMBRES[x]).replace(/(\d) annees?\b/g, "$1 ans");
  if (/\b(licences?|qualifications?) (de |en )?(soud|cariste|tig|mig|mag|arc|141|135|136|111)/.test(t)) return "habilitation";
  if (/^(l |le |la |un |une |votre )?(certificat|certif) (de |d |general |restreint )(qualification|conduite|competences?|matelot|radio\w*|aptitude|capitaine|patron|general|restreint|de )/.test(t)) return "habilitation";
  if (/\bordre national|\ba l ordre\b/.test(t)) return "habilitation";
  if (/\bprojets? a (nous |me )?montrer\b/.test(t)) return "competence";
  if (/^\W*((il |vous |tu )?(faut|devez|dois) |absolument |vous |tu )*(habit(er|ez|es)|resid(er|ez|es))\b/.test(t)) return "condition";
  if (/^\W*(prevoir |prevois |prevoyez |avoir )?(ton |votre |une? )?(moyen de transport|(voiture|vehicule) (conseille|souhait|recommand|necess|utile|indispens)\w*)|\bvenir sur place\b/.test(t)) return "condition";
  if (/\btu te leves tot|vous vous levez tot|\b(tu travailles|vous travaillez) (le|les|un|une|certains) (samedi|dimanche|week)/.test(t)) return "condition";
  if (/\b\d+ ans? (au moins|minimum)$/.test(t.trim()) && !DIPLOMES.some((d) => d.re.test(t)) && !PERMIS.test(t) && !HABILITATION.test(t)) return "experience";
  if (/^(garder|rester|etre|faire preuve)\b/.test(t) && qualitesDe(t.split(/ (?:meme|pour|car|quand) /)[0]).q.length) return "savoir-etre";
  if (/^(un |le |tout )?(premier |petit )?(job|emploi|boulot) (au contact|en contact|dans|en|de|d) /.test(t)) return "experience";
  if (/^(organisation|gestion|reservation|planification) (de |des |du |d )/.test(t) && /\bdeplacements?\b/.test(t) && t.length < 70) return "competence";
  if (/\bbesoin de (toi|vous)\b.{0,30}\b(tout de suite|jusqu)/.test(t)) return "condition";
  if (/^\W*(un |votre )?(moyens? de (transport|locomotion)|vehicule) (personnel|perso|autonome)/.test(t) || /\bmoyens? de (transport|locomotion) (personnel|perso)\b/.test(t)) return "condition";
  if (/\bcasier judiciaire|\bautorisation de travailler\b|\bressortissant|\b(ouvert\w*|reserve\w*|accessible\w*) (a tous |aux |a )?(les )?(jeunes|personnes|candidats) (de|entre|ages?) .{0,12}\d{2} ans|\b\d{2} ans revolus|ne postule[zs] pas si (?!.*\b(permis|caces|diplome|habilitation|anglais|experience|carte)\b)/.test(t)) return "condition";
  if (/\b(deuxieme|seconde|troisieme|autre) langue\b|\blangues? etrangeres?\b/.test(t)) return "langue";
  if (/^\W*(au moins |minimum )?(\d+|une?|deux|trois|cinq) (ans?|annees?) (minimum )?(de |d )(metier|pratique|experience|anciennete|bouteille|terrain)/.test(t) || /\b\d+ ans? (minimum )?(de |d )(atelier|chantier|cuisine|route|scene|plateau|labo\w*|terrain|salle)\b/.test(t)) return "experience";
  if (/\b(?:\d+|une?|deux|trois|quatre|cinq) (?:ans?|annees?) (?:mini\w* |au moins )?(?:dans|de) (?:le |la |ce )?(?:metier|profession|partie)\b/.test(t)) return "experience";
  if (/^\W*(?:au moins |minimum |mini )?(?:\d+|une?|deux|trois|quatre|cinq) (?:ans?|annees?) (?:mini\w* )?(?:derriere|dans|en|au|aux|sur|a) (?!formation|bac)/.test(t) && !/\bpermis\b/.test(t)) return "experience";
  if (/^\W*(une? )?((premiere|bonne|solide|reelle) )?experience\b/.test(t) && !DIPLOMES.some((d) => d.re.test(t)) && !DIPLOME_NOMME.test(t) && !/\bdiplome/.test(t)) return "experience";
  if (DIPLOMES.some((d) => d.re.test(t)) || DIPLOME_NOMME.test(t) || /\b(diplome|formation superieure|formation (en|de)(?! (l|la|s|nouveaux?|\w+ (utilisateurs|salaries)) )|(?<!(sorties?|sortie|devoirs|a l|dans l) (d )?)ecole)\b/.test(t)) return "diplome";
  if (/\b\d+\s*(a\s*\d+\s*)?ans?\b/.test(t) && /experience/.test(t)) return "experience";
  if (/\b(au moins|minimum|avoir fait|deja fait) (\d+|une?|deux|trois|quatre|cinq|six|sept|huit|dix) (campagnes?|saisons?|hivers?)\b(?! et)/.test(t)) return "experience";
  if (/\bexperience\b/.test(t) || /\b\d+ ans? (minimum |au moins )?((de |d )?(en|dans|sur|pratique|metier|bouteille|terrain)|comme|de (?!\d|permis|moins|plus))\b/.test(t)) return "experience";
  if (/\b(avez|as|ayant|avoir|a) (deja )(travaille|bosse|exerce|tenu|occupe)\b.{0,50}\b(?:\d+|une?|deux|trois|quatre|cinq) (?:ans?|annees?|mois)\b/.test(t)) return "experience";
  if (/\b(avez|as|ayant|avoir) (deja )?(travaille|bosse|exerce|tenu|occupe|pratique|vendu|vecu)\b|debutant\w*\W+s abstenir/.test(t)) return "experience";
  if (LANGUES.some((l) => aLangue(t, l)) || FRANCAIS.test(t)) return "langue";
  // Un permis de conduire n'est pas une habilitation : il n'en prend ni la durée ni le financement.
  // Ligne mixte (« CACES ou permis B ») : on reste sur « habilitation », avec une piste neutre.
  if (PERMIS.test(t) && !HABILITATION.test(t)) return "permis";
  if (PERMIS.test(t) || HABILITATION.test(t)) return "habilitation";
  if (OUTILS.some((o) => aOutil(t, o))) return "outil";
  if (DISPO.test(t) && t.length < 170 && new RegExp(`\\b(libre|disponib\\w*|dispo|present\\w*) (?:du|de|des|d|en|a partir)\\b.{0,20}\\b${UN_MOIS}\\b`).test(t)) return "condition";
  if (/^\W*(moyens? de (locomotion|transport)|disponib\w*|etre disponib\w*|casier|propres moyens)/.test(t)) return "condition";
  if (CONDITION.test(t) && idees(t.replace(/\([^)]*\)/g, " ").replace(/\b(nous|on) demand\w+ (juste |simplement |seulement )?(que |d )?(tu |vous )?accept\w*/g, " ").replace(new RegExp(CONDITION.source, "g"), " ").replace(/\d+\s?h(\d\d)?\b/g, " ")).length <= 3) return "condition";
  const { q, reste } = qualitesDe(t), tete = t.split(/ ?: /)[0];
  // « Bonne condition physique : travail dehors, port de charges » : la qualité, puis ce qui l'explique.
  if (tete !== t && tete.length > 5 && qualitesDe(tete).q.length && !qualitesDe(tete).reste.length) return "savoir-etre";
  if (q.length && !/\b(manag|encadr)\w*/.test(t) && (words(t).length <= 6 || reste.length <= q.length)) return "savoir-etre";
  return "competence";
}

// Ce qui entoure l'intitulé sans en faire partie : contrat, rythme, lieu, date.
const PAS_TITRE = /^((?:(?:pas |non )?(?:indispensables?|obligatoires?|souhaitee?s?|apprecie?e?s?|necessaires?|exigee?s?|requis\w*)|un plus|pour|de|du|avec|et|ou|au|aux|dans|sans|par|depuis|theatre|musee|camping|boulangerie|boucherie|clinique)\b|perles?|pepites?|talents?|personnes?|profils?|collegues?|collaborateurs?$|renfort|cdi|cdd|interim|alternance|apprentissage|stage|mission|temps (plein|partiel)|\d+ ?h\b|\d+ mois|urgent|nouveau|poste|offre|annonce|recrutement|avis de recrutement|fiche de poste|offre d emploi|filiere|categorie|secteur|rayon|agence|magasin|region|regional|ville|commune|mairie|departement|direction|service|centre|groupe|cabinet|societe|entreprise|sarl|sas|association|maison|hotel|restaurant|domaine|rejoi|bonjour|coucou|hello|salut|nous|on|vous|tu|notre|envoie|appel|ref|bts|cap|capa|bep|bac|diplom\w*|permis|titulaire|experience|sur site|hybride|a distance|teletravail|\d)/;
const EN_CONTRAT = /\s+(en (cdi|cdd|alternance)|cdi|cdd)\b.*$/iu, SIGLES_TITRE = /^(RH|SPL|PL|VL|TIG|MIG|CNC|ATSEM|AESH|AES|ASH|IDE|IT|SI|QA|QSE|HSE|BTP|VRD|SAV|ADV|BI|UX|UI|CVC|DSI|DAF|DRH|B2B|BTOB|SEO|CMS|VTC|TP|GMS|IARD|VIE|CPE|EHPAD|MECS|SMR|SSR|SSIAP|USLD|SSIAD|IME|ESAT|ULIS|AED|CNRACL|HACCP|HTA|BT|MCO|GPEC|ITV|SQL|PHP|HTML|CSS|II|III|N\d)$/i;
/** L'intitulé tel qu'on le dirait : sans « (H/F) », sans marques inclusives, sans contrat ni ville, et pas en capitales. */
function nettoyerTitre(s, long = false) {
  let t = String(s).replace(/^\W*(?:urgent|nouveau|important)\b[\s!*:–-]*/i, "").replace(/^\d{1,2}\s+(?=\p{L}{4})/u, "").replace(/[\p{Extended_Pictographic}\uFE0F★☆]/gu, " ").replace(/\(?\b[hfmx]\s?[\/.]\s?[hfmx](\s?[\/.]\s?[hfmx])?\b\)?/gi, "  ").replace(/([\p{L}])\((?:e|ne|se|ve|le|te|fe|FE|E|NE|ère|ere|ÈRE|euse|EUSE|rice|trice|TRICE|ière|ienne)\)/gu, "$1").replace(/([\p{L}]{2,})[·•‧.](?:e|ne|se|ve|le|te|fe|ère|euse|rice|trice|ière|ienne)(?:[·•‧.]s)?(?!\p{L})/giu, "$1").replace(/\((?![A-Z]{2,6}\))[^)]*\)/g, " ");
  t = t.replace(/^[\s[(*!-]*(?:on recrute|nous recrutons|recrutement|recrute|stages?(?= *[\])]| \p{Lu}| *[:–-])|alternance|cdi|cdd|int[ée]rim|jobs? (?:[ée]tudiant|d['’][ée]t[ée])s?|objet)\b[\s\]):!*–-]*(?=[\p{L}]{4})/iu, "");
  t = t.split(/(?<=\S{4})\s+[–—|•·-]\s+|\s+[|•·]\s*|\s{3,}|,\s+(?=(?:un |une |à |en |pour |dans |secteur |port |quartier )|\d)|\s+(?=(?:à partir d|pour (?:son|sa|ses|nos|notre|un|une|l['’]|le|la|les|mon|ma)(?!\p{L})|\d+ ?h ?(?:\/|par) ?sem|caces \d))/iu).map((x) => x.trim()).filter(Boolean).sort((x, y) => estTitre(y) - estTitre(x))[0] || "";
  t = t.replace(/^(?:(?:re)?cherch(?:e|ons|ent)|embauch(?:e|ons))\s+(?=\p{L})/iu, "").replace(/^(un ou une|un[·.(]e\)?|(?:son|sa|une?) ou (?:sa|son|une?)|une?|le|la|l['’]|son|sa|notre|nos|des|deux|trois|quatre|cinq|six|sept|huit|dix|plusieurs|mon|ma|\d{1,2})\s+(?:(?:nouve\p{L}+|futur\p{L}*)\s+)?/iu, "").replace(EN_CONTRAT, "").replace(/^(poste|intitulé( du poste)?|recrute|recherche|recrutement|offre d['’]emploi|métier|emploi)\s*[:–-]?\s*(d['’]|de |une? )?/iu, "");
  // « Conseiller / Conseillère clientèle », « coiffeur ou coiffeuse » : un seul des deux.
  t = t.replace(/([\p{L}-]{4,})(\s*\/\s*|\s+ou\s+(?:(?:une?|son|sa|notre|le|la)\s+)?(?:(?:nouve\p{L}+|futur\p{L}*)\s+)?)([\p{L}-]{4,})/giu, (m, a, _, b) => (fold(a).slice(0, 4) === fold(b).slice(0, 4) ? a : m));
  const deux = /^(\p{L}{5,})(.*?)\s*(?:\/|\bou\b|\bet\b)\s*(\p{L}{5,})(.*)$/iu.exec(t); if (deux && fold(deux[1]).slice(0, 5) === fold(deux[3]).slice(0, 5)) t = deux[2].trim().length > 1 ? deux[1] + deux[2] : deux[1].replace(/s$/, "") + deux[4];
  t = t.replace(/[\s,;:!?./–—-]+$/, "").replace(/^[\s,;:!?./–—-]+/, "").replace(/\s+/g, " ").trim();
  // Tout en capitales : on ne garde que les sigles.
  t = t.replace(/^(?:(?:j['’]ai|on a|nous avons|avons)\s+)?(?:besoin\s+)?d(?:['’]une?|e la|u)\s+(?=\p{L}{4})/iu, "").replace(/,?\s+(?:dispo(?:nibles?)?|libres?|motivée?s?|de suite|tout de suite|asap)(?!\p{L}).*$/iu, "").replace(/(?:,|\s[-–])\s*\p{Lu}[\p{L}' -]{2,30}$/u, (x) => (/\(\d\d[\dAB]?\)\W*$/.test(String(s).trim()) ? "" : x)).replace(/\s+à\s+(?!Distance|Domicile|Temps|Mi)\p{Lu}\p{Ll}[\p{L}' -]*(?:,.*)?$/u, "");
  if ((t.match(/\p{Lu}/gu) || []).length > (t.match(/\p{Ll}/gu) || []).length && t.length > 5) t = t.split(" ").map((w) => ((SIGLES_TITRE.test(w) && !/ de VIE\b/i.test(t)) || /\d|^\([A-Z]{2,5}\)$/.test(w) ? w : w.toLowerCase())).join(" ");
  // « MAÇON confirmé », « 3 préparateurs de commandes » : un métier, dit simplement.
  t = t.replace(/(?<!\p{L})\p{Lu}{5,}(?!\p{L})/gu, (w) => (SIGLES_TITRE.test(w) ? w : w.toLowerCase())).replace(/^(\p{L}{3,}(?:eur|euse|rice|ier|ière|iste|aire|ien|ienne|ant|ante|agent|vendeu|on))s(?= (?:de|d['’]|en|du|au)|$)/iu, "$1");
  t = t.replace(/^(\p{L}{4,}(?:eur|euse|ier|ière|iste|aire|ien|ienne|ant|agent))s (\p{L}{4,})s$/iu, "$1 $2");
  return (long || t.length <= 80) && t.length > 2 ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}
const estTitre = (x) => (estPoste(fold(x)) ? 2 : 0) - (PAS_TITRE.test(fold(x)) ? 1 : 0);
/** L'intitulé du poste : la ligne qui porte « H/F », celle qui nomme un métier, ou « nous recherchons un… » au fil du texte. */
function intitule(lines) {
  let best = "", note = 0;
  const voir = (brut, n) => { const t = nettoyerTitre(brut); if (!t || t.length < 3 || (t.length < 5 && !estPoste(fold(t))) || /@|\bhttps?\b/.test(t)) return; const v = n + (estPoste(fold(t)) ? 5 : 0) - (PAS_TITRE.test(fold(t)) ? 4 : 0) - (t.split(" ").length > 9 ? 2 : 0); if (v > note) { best = t; note = v; } };
  lines.slice(0, 25).forEach((l, i) => {
    // Fil d'Ariane d'un site carrière (« Carrières > Fonctions support > Documentation ») : jamais l'intitulé.
    const c = cleanLine(l), f = fold(c); if (!c || /\S\s*[>›]\s*\S.*\S\s*[>›]\s*\S/.test(l)) return;
    // « … recrute un·e » en fin de ligne, puis l'intitulé seul sur la suivante.
    const annonce = i > 0 && /\b(?:recrut|recherch|cherch|embauch)\p{L}*(?: (?:une?|un[·.(]e\)?|un ou une|son|sa|notre))?\W*$/iu.test(lines[i - 1]) && lines[i - 1].length < 130 ? 4 : 0;
    const hf = /\b[hfx]\s?[\/.]\s?[hfx]\b/i.test(c), tete = c.split(/\s[–—|-]\s/)[0], court = (hf && tete.length < 70 && /\b[hfx]\s?[\/.]\s?[hfx]\b/i.test(tete)) || c.length <= (/^une?\b/i.test(c) ? 150 : 95) && !/[.:]$/.test(c), loin = Math.min(i, 12) * 0.25;
    if (i < 14 && court && !(SECTION_PROFIL.test(f) && !hf) && !SECTION_MISSIONS.test(f) && (hf || !BRUIT.test(f)) && !/^(bonjour|coucou|hello|salut|rejoi|nous recrutons|on recrute|postul|depuis|chez nous)/.test(f) && !/\brecrute(nt|z)?\W*$/.test(f)) voir(c, (hf ? 6 : i ? 0.5 : 3) + annonce - loin);
    // « On recrute ! Commercial terrain », « Job étudiant : aide aux devoirs » : l'intitulé suit l'annonce, sur la même ligne.
    const suite = /^\W*(?:on recrute|nous recrutons|recrutement|jobs? (?:étudiant|d['’]été)s?|objet)[^\p{L}\d]*[^\p{L}\d\s][^\p{L}\d]*(\p{L}.{4,120})$/iu.exec(c); if (suite && i < 6) voir(suite[1].split(/(?<=\p{L}{3})\s*[!?]|\s(?:à (?!domicile|main)|chez)\s?/iu)[0], 6 - loin);
    const m = /^(?:(?:nous |on )?recrut(?:ons|e)|nous recherchons|recrutement|poste(?: à pourvoir| proposé| recherché)?|intitulé(?: du poste| de l['’]offre)?|fiche de poste|offre d['’]emploi|métier|emploi|fonction)\s*[:–-]\s*(.{4,90})/iu.exec(c); if (m) voir(m[1], 7 - loin);
    for (const r of c.matchAll(/(?:recrut|recherch|cherch|embauch|on veut|nous voulons|besoin d)[\p{L}'’]*(?:(?!\spour\s)[^.!?;]){0,70}?\s(?:(?:son|sa|une?) ou (?:sa|son|une?)|une?(?:\(e\)|·e)?|notre|nos|son\/sa|sa\/son|un\/une|son|sa|leur|des|d['’]une?|futur(?:\(e\))?|\d{1,3})\s+(?:nouve\w+\s+|futur\w*\s+)?([^.,;!?:\n]{4,90})/giu)) if (!/quelqu|personne\b/i.test(r[0].slice(0, 60))) voir(r[1].split(/\s(?:pour|afin|qui|dont|en (?:cdi|cdd|intérim|alternance|vue|charge)|à (?!domicile|main)|au |dans|sur|chez|expériment\p{L}*|confirmé\p{L}*|motivé\p{L}*|disponible|capable|basé\p{L}*|souhaitant|avec|afin|d['’]ici|dès|h\/f)(?=\s|$|\p{L})/iu)[0], 4.5 - loin);
    const sans = /(?:recrut|recherch|cherch)\w*\s+(?:un ou une\s+)?(?!un\b|une\b|des\b|notre\b|nos\b|son\b|sa\b|quelqu|personne\b)([\p{L}][^.,;!?:\n]{3,60})/iu.exec(c); if (sans && estPoste(fold(sans[1]).slice(0, 40).replace(/(?<=\w{4})s\b/g, ""))) voir(sans[1].split(/\s(?:pour|afin|qui|à |dans|sur|chez|avec)(?=\s|$)/i)[0], 4 - loin);
    // « Cherche personne pour ménage de bureaux » : pas de nom de métier, on garde le travail demandé.
    const pour = /cherch\w*\s+(?:une\s+)?(?:personne|quelqu['’]un)\s+pour\s+(?!\p{L}+(?:er|ir|re)\s|s['’])([^.,;!?:\n]{4,60})/iu.exec(c); if (pour) voir(pour[1].split(/\s(?:à|au|du|chez|dans)\s/i)[0], 6);
    // « Cherche 8 personnes pour la récolte des asperges », « C'est un poste d'employé polyvalent en restauration rapide ».
    const nb = /cherch\p{L}*\s+(?:\d+|deux|trois|quatre|plusieurs|du|des)?\s*(?:personnes|monde|bras|renforts?)\s+pour\s+(?:la |le |les |l['’])?([^.,;!?:\n]{4,60})/iu.exec(c); if (nb && i < 6) voir(nb[1].split(/\s(?:et|du \d|de (?:mi|fin|début)|à partir|pour|chez|dans)\s/i)[0], 5 - loin);
    const poste = /\b(?:c['’]est|pour|propos\p{L}+|sur) un (?:poste|emploi|job) d(?:e |['’])([^.,;!?:\n]{4,70})/iu.exec(c); if (poste && i < 10) voir(poste[1].split(/\s(?:pour|à (?!domicile)|dans|chez|avec|en (?:cdi|cdd))\s/iu)[0], 5 - loin);
  });
  // « Boutique de fleurs », « Bistrot du port » : c'est l'employeur. Le métier se lit alors plus loin, dans le diplôme demandé ou la place à prendre.
  const fb = fold(best), sur = best && !VERBE_TITRE.test(fb) && (estPoste(fb) || !(LIEU_TITRE.test(fb) || PHRASE_TITRE.test(fb)));
  return accents(sur ? best : metierDuTexte(lines) || (PHRASE_TITRE.test(fb) ? "" : best)) || "Poste sans intitulé";
}
// « L'institut ouvre une cabine et cherche sa perle », « Faire preuve de rigueur » : une phrase, pas un métier.
const VERBE_TITRE = /^(?:faire|avoir|etre|savoir|travailler|gerer|participer|assurer|rejoindre|venir)\b/, PHRASE_TITRE = /^(?:faire|avoir|etre|savoir|travailler|gerer|participer|assurer|rejoindre|venir)\b|\S \S.*\b(?:ouvre|cherche|recrute|recherche|agrandit|renforce|embauche|a besoin)\b/;
const LIEU_TITRE = /^(?:(?:petite?|grande?|belle|jolie?|ma|mon|notre) )?(?:boutiques?|magasins?|commerces?|restos?|restaurants?|bistrots?|bars?|cafes?|brasseries?|salons?|instituts?|garages?|ateliers?|hotels?|campings?|fermes?|domaines?|cabinets?|mairies?|communes?|villes?|colleges?|lycees?|ecoles?|cliniques?|hopita\w+|creches?|residences?|associations?|agences?|entreprises?|societes?|pharmacies?|boulangeries?|boucheries?|epiceries?|supermarches?|foyers?|chantiers?)\b/;
const PLACES = [[/^(?:au service )?en salle\b|^au service\b|^pour (?:le|faire le) service\b/, "Serveur"], [/^en cuisine\b|^aux fourneaux\b/, "Cuisinier"], [/^a la plonge\b/, "Plongeur"], [/^(?:au|derriere le) bar\b/, "Barman"], [/^(?:a la|en) caisse\b/, "Hôte de caisse"], [/^(?:a|au) (?:l )?accueil\b/, "Agent d'accueil"], [/^(?:a la|en) vente\b|^en magasin\b|^en boutique\b/, "Vendeur"], [/^au (?:menage|nettoyage)\b|^pour (?:le|faire le) menage\b/, "Agent d'entretien"]];
const SPECIALITES = { coiffure: "Coiffeur", boulangerie: "Boulanger", patisserie: "Pâtissier", boucherie: "Boucher", cuisine: "Cuisinier", esthetique: "Esthéticien", maconnerie: "Maçon", plomberie: "Plombier", electricite: "Électricien", menuiserie: "Menuisier", carrelage: "Carreleur", couverture: "Couvreur", peinture: "Peintre", mecanique: "Mécanicien", poissonnerie: "Poissonnier", charcuterie: "Charcutier", chocolaterie: "Chocolatier", fleuristerie: "Fleuriste", vente: "Vendeur" };
function metierDuTexte(lines) {
  for (const l of lines.slice(0, 25)) {
    const c = cleanLine(l), q = /(?:cherch|recrut|recherch|besoin d|manque)[^.!?]{0,40}?(?:quelqu['’]un|une personne|du monde|un renfort|des bras)\s+([^.!?]{4,60})/iu.exec(c), p = q && PLACES.find(([re]) => re.test(fold(q[1])))?.[1]; if (p) return p;
    const d = /\b(?:CAP|BEP|BP|BTM|brevet professionnel|titre pro(?:fessionnel)?|métier|poste|place|comme)\s+(?:de |d['’])?(\p{L}[\p{L}-]{4,}(?:\s+(?:de |du |en |d['’])?\p{Ll}[\p{L}-]{3,})?)/iu.exec(c); if (d) for (const x of [d[1], d[1].split(/\s/)[0]]) { const f = fold(x), t = estPoste(f) ? nettoyerTitre(x) : /\b(?:CAP|BEP|BP|titre pro\w*|brevet)/i.test(d[0]) ? Object.entries(SPECIALITES).find(([s]) => f.startsWith(s))?.[1] : ""; if (t) return t; }
  }
  return "";
}
// Une annonce en capitales perd ses accents : « AGENT DE SECURITE ». On les rend aux mots de métier qui n'ont qu'une écriture.
const ACCENTS = new Map("aéronautique aéroport affréteur agréé âgées aménagement bénévole bâtiment bâtiments béton bibliothécaire bûcheron café chargé chargée chaîne clientèle collège comptabilité contrôle contrôleur créateur création décorateur découpe découverte déménageur dépanneur dépannage déploiement développement développeur développeuse diététicien ébéniste échafaudeur éducateur éducatrice éducatif électricien électricienne électricité électrique électromécanicien électromécanique électronicien électronique électrotechnicien élagueur élèves élevage employé employée énergie enquêteur entrepôt épicier équipe équipement équipements équipier équipière ergothérapeute esthéticien esthéticienne étanchéité étanchéiste études évènement événementiel expédition expéditeur extérieur façade façadier façonnage financière génie géomètre gérant général générale gériatrie hébergement hôpital hôte hôtel hôtelier hôtelière hôtellerie hôtesse hygiène immobilière industrialisation ingénierie ingénieur ingénieure intégrateur intérieur intérim intérimaire itinérant kinésithérapeute lycée légumes maçon maçonnerie maître maîtresse maraîcher marée matériaux matériel mécanicien mécanicienne mécanique médecin médiateur médiathèque médical médicale médico ménage ménager ménagère métallerie métallier métallurgie métier métreur numérique opérateur opératrice opérations pâtisserie pâtissier pâtissière pépiniériste périscolaire polyvalent préparateur préparatrice préparation prévention propreté prothésiste psychomotricité puériculture puéricultrice qualité réception réceptionnaire réceptionniste régisseur régleur remplaçant rénovation réparateur représentant réseau réseaux réservation résidence santé secrétaire secrétariat sécurité séjour sidérurgie spécialisé spécialisée spécialiste stratégie supermarché système systèmes technicité télécom téléconseiller téléconseillère télésecrétaire télévente thérapeute tôlerie tôlier trésorerie végétaux véhicule véhicules vélo vérificateur vétérinaire vidéo vidéosurveillance".split(" ").map((w) => [fold(w), w]));
const accents = (t) => String(t || "").replace(/[a-z]{4,}/gi, (w, i, s) => { if (/\p{L}/u.test(s[i - 1] || "") || /\p{L}/u.test(s[i + w.length] || "")) return w; const a = ACCENTS.get(w.toLowerCase()); return a && a !== w.toLowerCase() ? (/[A-Z]/.test(w[0]) ? a[0].toUpperCase() + a.slice(1) : a) : w; });

// Un intertitre court, reconnu en entier : « Le profil que nous recherchons », « Rémunération et avantages », « Vos principales missions ».
const ART = "(?:(?:l|le|la|les|un|une|votre|vos|ton|ta|tes|notre|nos|le la) )?", LIEN = "(?: ?(?:et|ou|&|/|,|-) ?(?:l |le |la |les |vos |votre |tes |d )?)";
const N_PROFIL = "(?:profils?|attentes|criteres de selection|pre ?requis|candidat\\w*|personne|parcours|talents?|bagage|personnalite|experiences?|formations?|diplomes?|competences?|qualites?|aptitudes?|savoirs?(?:[- ](?:faire|etre))?|connaissances?|qualifications?|exigences?|soft skills?|hard skills?)";
const N_MISSION = "(?:missions?|taches?|responsabilites|activites|job|role|fonctions?|quotidien|poste|challenges?|programme|perimetre|travail)", N_AUTRE = "(?:remuneration|salaires?|avantages?|process\\w*|engagements?|valeurs|package|benefices|conditions? (?:salariales?|proposees?|de travail)|contexte|procedure|calendrier|environnement de travail|(?<=^(?:la|le|ta|votre|ton|notre) )(?:paie|paye|suite|cadre|demarche|environnement)|(?:petits )?plus du poste|\\+ du poste|primes?|perspectives?)";
const Q_PROFIL = "(?: (?:recherche\\w*|ideal\\w*|requis\\w*|attendu\\w*|souhaite\\w*|demande\\w*|exige\\w*|indispensables?|necessaires?|techniques?|professionnel\\w*|comportemental\\w*|humaines?|personnel\\w*|cles?|type|du (?:candidat\\w*|poste|profil)|(?:que|dont|qu) (?:nous|on|l on) .{3,28}|pour (?:ce poste|le poste|nous rejoindre|reussir)))";
const TITRES = [
  ["profil", new RegExp(`^(?:description (?:du |de ))?${ART}${N_PROFIL}${Q_PROFIL}*(?:${LIEN}${N_PROFIL}${Q_PROFIL}*)*$|^(?:vous|tu) (?:correspond|ressembl|es|etes)\\w* .{0,40}\\b(?:si|quand|car)$|^(?:ce|le) (?:poste|job|role) est (?:fait )?pour (?:vous|toi) si$|^(?:on|nous|tu|vous|ca) .{4,45}\\bsi$|^(?:nos|vos|les) criteres$|^(?:est ce que )?c est (?:peut etre )?(?:toi|vous)(?: si)?$|^(?:et si c etait|serait ce) (?:toi|vous)$|^(?:vos|tes) (?:forces|cartes|armes)(?: .{0,25})?$|^(?:contraintes?|specificites?|particularites?|sujetions?)(?: (?:du poste|liees? .{0,20}|particulieres?))?$|^pour (?:reussir|exceller|qui)(?: .{0,25})?$|^ce qu il (?:te |vous |nous |me )?faut (?:avoir|etre)(?: .{0,40})?$|^ce (?:que|qu) (?:nous |on |l on |je )?(?:regard|verifi)\\w*(?! .*\\bpas\\b)(?: .{0,45})?$|^(?:vous|tu) (?:etes|es)${LIEN}(?:vous|tu) (?:avez|as)$`)],
  ["autre", new RegExp(`^${ART}${N_AUTRE}(?:${LIEN}${N_AUTRE})*(?: (?:sociaux|proposes?|salariaux|de recrutement|lies? (?:au|a la) .{3,15}))?$|^nos petits plus$|^ce (?:que|qu) (?:nous |on |l on )?(?:met|mettons|pose|posons) sur la table$|^comment (?:ca|cela) se passe$|^ce qu (?:on|nous) (?:ne )?(?:regarde\\w*|demande\\w*) pas$|^ce dont (?:on|nous|je) (?:se|nous|me) (?:fiche|fichons|moque|moquons|fout|fous)$|^ce que (?:nous|on) (?:ne )?(?:regardons|demandons) pas$|^(?:et )?(?:apres|ensuite)$|^ce que (?:vous|tu) (?:trouver|gagner|aur|decouvrir)\\w*(?: .{0,25})?$`)],
  ["missions", new RegExp(`^${ART}(?:principales? |futures? |prochaines? )?${N_MISSION}(?: (?:principales?|quotidiennes?|du poste|au quotidien|confiees?))?(?:${LIEN}${N_MISSION}(?: principales?)?)*$|^au programme$|^ce qui (?:vous|t) attend$|^(?:a quoi ressembl\\w* .{4,30}|(?:tes|vos|une?) journees?(?: type)?)$`)],
];
// Ceux-là disent en plus à quel point : « Bienvenu mais pas obligatoire », « C'est mieux si », « Ce qu'il me faut », « Impératif ».
const TITRES_RANG = [
  [/^(?:(?:ce |se )?(?:qui |que )?(?:c est |serait |serai |est )?(?:bienvenue?s?|mieux|bien|apprecie\w*|un plus|top|ideal|cool)(?: (?:mais|et) (?:pas|non) (?:obligatoires?|indispensables?|exige\w*|requis\w*|necessaires?|redhibitoires?))?(?: si| aussi)?|(?:ca|ce qui|cela|voila ce qui) (?:fait|fera|ferait|peut faire) (?:toute )?(?:la|une) (?:vraie )?difference|ce qui (?:fait|fera|ferait) pencher la balance|ce qui (?:me|nous) (?:ferait|fera|plairait) .{0,20}en (?:plus|bonus)|(?:(?:ca |ce )?(?:serait|sera|c est) )?(?:la |les )?cerises?(?: sur le gateau)?|c est (?:encore )?(?:mieux|un plus|top) si(?: .{0,20})?|(?:un |les |vos |tes )?(?:vrais?|gros|petits?|reels?) (?:plus|atouts?)|(?:pas|non) (?:obligatoires?|indispensables?|exiges?|requis) mais .{4,24}|cerise sur le gateau|en bonus|facultatif|optionnel)$/, "atout"],
  [/^(?:(?:c est )?(?:imperatifs?|indispensables?|obligatoires?|exiges?|requis|incontournables?)|pre ?requis|(?:les |nos |vos )pre ?requis|ce qu il (?:me|nous) faut(?: (?:vraiment|absolument))?|(?:ce que |se que )(?:je|nous|on) (?:demand|exig|veu)\w*|sans ca c est non|les incontournables|le minimum|criteres? eliminatoires?|(?:pour (?:postuler|candidater) )?(?:il (?:vous )?faut|vous devez|avoir) (?:imperativement|obligatoirement|absolument))$/, "obligatoire"],
  [/^(?:on|nous|j) (?:aimerais?|aimerait|aimerions|adorerait|adorerions|souhaiterait|souhaiterions|voudrait|voudrions)(?: bien)? (?:trouver|retrouver|voir|avoir)(?: .{0,20})?$|^ce qui (?:me|nous) (?:ferait|ferai|plairait|seduirait|ravirait)(?: .{0,20})?$/, "souhaitee"],
];
const titreEntier = (f) => (SOUS_RUBRIQUE.test(f) ? null : TITRES.find(([, re]) => re.test(f))?.[0] || null);
/** Une ligne courte, détachée du reste, suivie d'autre chose : elle a l'allure d'un intertitre. */
function intertitre(lines, debuts, i) {
  const l = lines[i], c = cleanLine(l); if (!i || i + 1 >= lines.length || c.length < 3 || c.length > 60 || /[.;,!]$/.test(c) || /^\s*[-–—•▪*✅✓➡>·○●◦]/u.test(l) || c.split(/\s+/).length > 9) return false;
  if (!/[:?]$/.test(c) && !/\b(faut|faudra)$/.test(fold(c)) && (demande(c) || marqueur(fold(c)))) return false; // « HABILITATION B0 À JOUR » est une demande, pas un titre
  return /[:?]$/.test(c) || debuts[i] || (/\p{Lu}/u.test(c) && c === c.toUpperCase());
}
/** La phrase parle-t-elle de la personne attendue ? */
const PERSONNE = /\b(vous|tu) (etes|es|avez|as|savez|sais|aimez|aimes|parlez|parles|connaissez|connais|maitrisez|maitrises|justifiez|justifies|possedez|possedes|disposez|disposes|preparez|prepares|entrez|entres|sortez|sors|acceptez|acceptes)\b(?! (en charge|charge|responsable|amene|rattache|accompagne|forme|integre|encadre|assiste))/;
const NOMINALE = /^(etre|avoir|savoir|aimer|posseder|justifier|disposer|maitriser|connaitre|garder|titulaire|(une? )?(bon|bonne|reelle?|vraie?|grande?|solides?) |(le |du |un )?(sens|gout) d|(l |une? )?(envie|capacite|aisance|curiosite|patience|rigueur)|(la |les |des |de )?(bonnes )?(connaissances?|notions?|maitrise|bases) |pas (de |le )?vertige)\b/;
function demande(p) {
  const f = fold(p); if (BRUIT.test(f) || EMPLOYEUR.test(f) || INFO.test(f) || /\b(payee?|fournie?|offerte?|finance?e|prise? en charge)s?\b|\bcv\b|\btel\b/.test(f) || (PAIE.test(f) && !FORT.test(f)) || (/^(nous|on|notre|nos)\b/.test(f) && !/\b(attend|recherch|cherch|demand)/.test(f))) return false;
  if (PERSONNE.test(f) || NOMINALE.test(f)) return true;
  if (/\b(notre|nos|nous|on|l association|l entreprise|la societe)\b/.test(f) && !/\b(attend|recherch|cherch|demand|exig)/.test(f)) return false;
  return ["diplome", "habilitation", "permis", "langue", "experience", "savoir-etre"].includes(categorie(f)) || (!!marqueur(f) && ATTENTE.test(f));
}
const suite = (lines, debuts, i) => { const bloc = []; for (let j = i + 1; j < lines.length && !intertitre(lines, debuts, j) && bloc.length < 14; j++) { const c = cleanLine(lines[j]), f = fold(c).replace(/[:\s]+$/, ""); if (titreEntier(f) || (c.length < 60 && rubrique(c, f))) break; bloc.push(...(c.length > 90 ? phrasesDe(c) : [c])); } return bloc; };
/** … ou de ce que l'employeur offre ? */
const blocOffre = (lines, debuts, i) => { const b = suite(lines, debuts, i); return b.length > 0 && !b.some(demande) && b.filter((p) => PAIE.test(fold(p))).length >= b.length / 2; };
/** Le bloc qui suit l'intertitre i parle-t-il surtout de la personne attendue ? */
function blocDemande(lines, debuts, i, seuil = 0.5, mini = 1) {
  const bloc = suite(lines, debuts, i); const oui = bloc.filter(demande).length; return oui > 0 && oui >= bloc.length * seuil && oui >= mini;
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

/* ---------- les missions : ce que la personne ferait, tel que l'offre le décrit ---------- */
// « Vous êtes… », « vous avez… » parlent de la personne ; « vous assurez… », « tu prépares… » du travail.
const PAS_UN_GESTE = /^(?:allez|vas|etes|es|avez|as|aurez|auras|aimez|aimes|savez|sais|souhait\w*|voul\w*|veux|cherch\w*|recherch\w*|poss\w*|justifi\w*|dispos\w*|maitris\w*|connai\w*|parl(?:ez|es)|rejoi\w*|integr\w*|benefici\w*|travaill\w*|pouvez|peux|pourrez|pourras|devez|dois|devrez|recevrez|gagn\w*|venez|viens|serez|seras|etiez|habit\w*|pens\w*|sentez|reconnai\w*|correspond\w*|postul\w*|envoy\w*|commenc\w*|debut\w*|adher\w*|evolu\w*|verr\w*|voyez|vois|trouv\w*|appreci\w*|dites|dis|chez|assez|tres|mais|plus|sans|dans|des|les|vous|nous|pas|tes|ses|nos|vos)$/;
const CHARGE = /^(?:vous|tu) (?:serez|seras|etes|es) (?:aussi |egalement )?(?:l |le |la )(?:interlocut\w*|referente?|garante?|relais|lien)\b|^(?:vous|tu|(?:l |le |la )?\w+(?: \w+)?) (?:serez|seras|sera|etes|es|est|aurez|auras|aura|avez) (?:(?:en )?charg\w*|responsable d\w*|amenee?s? a|(?:pour|comme) (?:mission|role|tache|principales? mission)s?)\b/;
const VOUS_FAITES = /^(?:vous|tu) (?:(?:y|en|l|les?|la|nous|m|me) )?([a-z]+(?:ez|es|is|ds|ts|iens))\b/, FAITES = /^([a-z]{3,}ez|faites)\b/, FAIRE = /^(?:s |se )?((?:re)?faire|[a-z]{2,}(?:er|ir|oir|dre|tre|(?<!a)ire|vre|ure))\b/;
const NOMS_EN_RE = /^(?:maniere|matiere|premiere|derniere|carriere|centre|cadre|titre|membre|lettre|notre|votre|autre|entre|contre|etre|salaire|horaire|semaine|octobre|decembre|novembre|septembre|livre|chambre|mercredi|hier|papier|metier|atelier|chantier|janvier|fevrier|courrier|cuisinier|premier|dernier|quartier|avenir|loisir|nature|voiture|culture|structure|facture|couverture|cloture|infirmier|ouvrier|conseiller|gestionnaire|poissonnier|boucher|boulanger|patissier|menuisier|plombier|ambulancier|carrossier|officier|barbier|jardinier|particulier|dossier|sanitaire|complementaire)$/;
const UN_GESTE = /^(?!(?:garages?|stages?|villages?|etages?|avantages?|logements?|agences?|appartements?|batiments?|etablissements?|departements?|natures?|voitures?|structures?|regions?|images?|assurances?|alternances?|residences?|fermetures?|ouvertures? (?:du|de la|le)|experiences?|competences?|formation|remuneration)\b)(?:transports?|gardes?|astreintes?|brancardage|toilettes?|courses|menage|repas|cours|gros oeuvre|ventes?|encaissements?|accueil|rondes?|interventions?|aide|assistance|gestion|tenue|mise|pose|prise|remise|suivi|conseil|vente|entretien|soins?|controles?|cuisson|reception|saisie|service|travaux|depannage|appui|soutien|surveillance|maintenance|collecte|livraison|encadrement|participation|reprises?|commandes?|caisse|relances?|veille|etudes?|montage|frappe|plonge|dressage|tri|classement|remplacement|tournees?|visites?|animation|redaction|coulage|[a-z]{3,}(?:tions?|sions?|ages?|ements?|ances?|ures?))\b/;
// « Suivre les congés », « préparer les salaires » : le travail d'un service, pas un avantage.
const GERER_PAIE = /\b(?:suiv\w*|ger\w*|gestion|saisi\w*|trait\w*|etabli\w*|calcul\w*|prepar\w*|planifi\w*|valid\w*)\b.{0,40}\b(?:conges|salaires?|mutuelle|rtt|primes?|acomptes?|remuneration)\b/;
const HORAIRE = /\b\d{1,2} ?h(?:\d\d)?\b.*\b\d{1,2} ?h|\b(?:samedis?|dimanches?|lundi|week-?ends?|roulement|astreintes?|repos|35 ?h|39 ?h|jours? feries?|tele-?travail)\b/;
const PAR_VOUS = /(?<!(?:^|[\s'’])(?:que|quand|si|où|dont|comme|lorsque|puisque)),?\s+(?:et\s+|puis\s+)?(?=(?:vous|tu)\s+(?!(?:êtes|es|avez|as|aurez|auras)\b)(?:les?|la|l['’]|m['’]|me|y|en|nous)?\s*\p{L}+(?:ez|es|is|ds|ts|iens)\b)/iu;
const POURREZ = /^(?:vous|tu) (?:allez|vas|pourrez|pourras|devrez|devras|devez|aurez a|auras a|aurez pour mission de) (?:aussi |egalement |parfois |notamment )?(?!(?:postuler|candidater|adorer|aimer|integrer|vous |voir|apprendre|gagner|recevoir|evoluer|beneficier|choisir|rejoindre|compter|decouvrir|avoir|etre|disposer|justifier|venir|travailler|posseder|savoir)\b)[a-z]{3,}(?:er|ir|oir|re)\b/;
const geste = (f) => { if (POURREZ.test(f)) return true; const v = (VOUS_FAITES.exec(f) || FAITES.exec(f))?.[1], i = FAIRE.exec(f)?.[1]; return CHARGE.test(f) || (v && !PAS_UN_GESTE.test(v)) || (i && !NOMS_EN_RE.test(i)) || /^(?:l agent|le titulaire|la personne|le ou la)\b.{0,40}\b[a-z]{4,}e\b/.test(f); };
/** « Accueil des patients, prise de rendez-vous, encaissement et télétransmission » : quatre missions, si chaque morceau est bien un geste. */
function enumeration(t) {
  const tete = /^(?:vous|tu) (?:aurez|auras|serez|seras|avez|êtes) (?:en charge|chargée?s?(?:\(e\))?|responsable)\s+(?:de la|de l'|des|du|de|d')?\s*|^(?:vous |tu )?(?:assurez|assures|assurer|gérez|gérer)\s+(?=(?:la|le|les|l').*,.*,)/iu.exec(t), corps = tete ? t.slice(tete[0].length) : t;
  const m = corps.split(/,\s+(?:et\s+)?(?![^()]*\))|\s+et\s+(?=(?:la|le|les|l'|de la|des|du)?\s*\p{L}+(?:tion|age|ment|sion)s?\b)/iu).map((x) => x.replace(/^(?:la|les?|l'|de la|des|du|un|une)\s*(?=\p{L}{3})/iu, "").trim());
  const bons = m.filter((x) => { const f = fold(x); return x.replace(/\([^)]*\)/g, "").length < 60 && x.split(/\s+/).length > 1 && (UN_GESTE.test(f) || geste(f)); }).length;
  return m.length > 2 && bons >= (m.length > 4 ? m.length - 1 : m.length) && m.every((x) => x.length < 80) ? m : [t];
}

const UNE_ACTION = /^(?:vous|tu) /;
/** Deux gestes ou plus à la deuxième personne, sans mot d'exigence : la phrase décrit le poste. */
function duTravail(e) {
  const f = fold(e.texte).replace(/\bmaitrise d (oeuvre|ouvrage|œuvre)\b/g, " "); if ((e.niveau !== "souhaitee" && !marqueur(fold(e.texte))) || e.categorie !== "competence" || marqueur(f) || ATTENTE.test(f)) return false;
  const m = e.texte.split(PAR_VOUS).map(fold).filter((x) => /^(?:vous|tu) /.test(x)); return m.length > 1 && m.every(geste);
}
// « L'agent assure l'accueil et tient le registre », « Il ou elle contrôle les entrées » : les annonces des mairies, des écoles et des hôpitaux parlent à la troisième personne.
const TROISIEME = { __proto__: null, tient: "tenez", fait: "faites", met: "mettez", suit: "suivez", conduit: "conduisez", entretient: "entretenez", intervient: "intervenez", repond: "repondez", saisit: "saisissez", instruit: "instruisez", sert: "servez", nettoie: "nettoyez", vend: "vendez", etablit: "etablissez", remplit: "remplissez", garantit: "garantissez", maintient: "maintenez", prend: "prenez", recoit: "recevez" };
const enVous = (v) => TROISIEME[v] || (/^(?:assure|accueille|surveille|controle|aide|participe|realise|effectue|gere|prepare|veille|organise|accompagne|anime|encadre|coordonne|redige|elabore|contribue|range|verifie|distribue|installe|monte|livre|conseille|encaisse|traite|renseigne|oriente|classe|pose|repare|reparent|plante|taille|tond|transmet|dresse|execute|applique|evalue|propose|enseigne|soigne|administre|cuisine|charge|decharge|conditionne|trie|patrouille|filtre)$/.test(v) ? v.replace(/e?$/, "ez") : null);
const SUJET = /^(?:il ou elle|elle ou il|il\/elle|elle\/il|(?:l['’]|la |le |un |une )(?:agent|assistant|salari[ée]|employ[ée]|titulaire|technicien|animat|gestionnaire|charg[ée]|secr[ée]taire|personne recrut[ée]e|apprenti|ouvrier|jardinier|cuisini|aide|auxiliaire|infirmi|conduct|chauffeur|vende|aed|atsem)[\p{L}()·/.-]*(?:\s+(?:d['’]|de |du |des |en |au |aux |[àa] )?[\p{Ll}(][\p{L}()'’·-]*){0,4}?)\s+/iu;
function enTierce(l) {
  const sujet = SUJET.exec(l); if (!sujet) return [];
  for (let i = sujet[0].length, n = 0; n < 5 && i < l.length; n++) {   // le verbe est l'un des mots qui suivent le début du sujet
    const mot = /^\S+/.exec(l.slice(i))?.[0]; if (!mot) return [];
    if (enVous(fold(mot))) { const m = l.slice(i).split(/(?:,\s+(?:puis\s+|et\s+)?|\s+et\s+|\s+puis\s+)(?=\p{Ll}+\s)/u), out = []; for (const x of m) { if (enVous(fold(x.split(" ")[0]))) out.push(x); else if (out.length) out[out.length - 1] += l.slice(l.indexOf(x) - (/(?:,\s+(?:puis\s+|et\s+)?|\s+et\s+|\s+puis\s+)$/.exec(l.slice(0, l.indexOf(x)))?.[0].length || 1), l.indexOf(x)) + x; } return out; }
    i += mot.length + 1;
  }
  return [];
}
/** Une mission par ligne, dans l'ordre de l'offre : ni horaires, ni salaire, ni présentation de l'entreprise, ni demande déjà relevée. */
function missionsDe(missions, autres, exigences, enumerees = new Set()) {
  const prises = exigences.map((e) => fold(e.texte)), deja = new Set(), out = [];
  // « Le travail : servir, trancher, nettoyer », « Vos tâches seront les suivantes : contrôle des accès, rondes » : la liste suit les deux points.
  const ANNONCE = /^(?:(?:le|ton|votre|vos|tes|les|au|en|dans)\s+)?(?:principales?\s+)?(?:travail|taches?|tâches?|missions?|activités?|programme|quotidien|poste|rôle|responsabilités|journée)\b[^:.]{0,45}:\s+/iu;
  // « Vous montez les murs, coulez dalles et chapes, faites les enduits et posez les linteaux » : quatre missions.
  const verbes = (l) => { const m = /^(?:vous) /i.test(l) ? l.split(/,\s+(?=\p{L}{3,}ez\s)|\s+et\s+(?=\p{L}{3,}ez\s)|,\s+(?=faites\s)|\s+et\s+(?=faites\s)/u) : [l]; return m.length > 2 ? m : [l]; };
  const ouvrir = (l) => { const m = phrasesDe(l); return m.some((x) => ANNONCE.test(x)) ? m.map((x) => x.replace(ANNONCE, "")) : [l]; }; const dites = autres.filter((l) => l.length > 60).flatMap(phrasesDe).filter((x) => ANNONCE.test(x) && (x.match(/,/g) || []).length > 1).map((x) => x.replace(ANNONCE, ""));
  missions = missions.flatMap(ouvrir).concat(dites); autres = autres.flatMap(ouvrir);
  const infinis = (l) => {
    const m = /^(.{0,140}?)(?:\b(?:il (?:s'agit|s'agira|faudra)|(?:mission|rôle|travail|tâche|quotidien)s?(?: principales?)? (?:est|sera|consiste(?:ra)?)|consiste(?:ra)?|vous (?:serez|êtes) chargée?s?(?:\(e\))?|tu (?:seras|es) chargée?) (?:de |d'|à )|:\s(?:.{0,45},\s)?)(?=(?:de |d')?[\p{Ll}\p{M}]{3,}(?:er|ir|re)\s)(.+)$/iu.exec(l); if (!m) return [l];
    const x = m[2].split(/,\s+(?:et\s+)?(?:de |d'|à )?(?=\p{L}{3,}(?:er|ir|re)\s)|\s+et\s+(?:de |d'|à )(?=(?:les? |la |l')?\p{L}{3,}(?:er|ir|re)\s)/u).map((t) => t.replace(/^(?:de |d'|à )/, ""));
    return x.length > 1 && x.every((t) => { const i = FAIRE.exec(fold(t).replace(/^(?:les?|la|l) /, ""))?.[1]; return i && !NOMS_EN_RE.test(i); }) ? x : [l];
  };
  const couper = (l0) => infinis(l0).flatMap((l) => l.length > 90 ? phrasesDe(l).flatMap(infinis).flatMap((x) => x.split(PAR_VOUS)) : l.split(PAR_VOUS)).flatMap(verbes).flatMap(enumeration);
  const poser = (l) => {
    const t = l.replace(/^(?:et|puis|enfin|ainsi que)\s+/i, "").replace(/[\s.;,]+$/, "").trim(), f = fold(t);
    if (t.length < 8 || t.length > 260 || /[:?]$/.test(t) || deja.has(f) || BRUIT.test(f) || PAIE.test(f.replace(GERER_PAIE, " ")) || EMPLOYEUR.test(f) || !idees(f).length) return;
    if (HORAIRE.test(f) && idees(f.replace(HORAIRE, " ")).length < 4) return;
    if (prises.some((p) => p === f || (p.length > 14 && (f.includes(p) || p.includes(f))))) return;
    deja.add(f); out.push(t);
  };
  // « Essais sur route et contrôle final » entre deux tâches à puces en est une aussi, même sans verbe reconnu.
  const dite = (l) => { const f = fold(l); return geste(f) || UN_GESTE.test(f) || UN_GESTE.test(f.replace(/^(?:la|les?|l|une?|des|de la|de l|du) /, "").replace(/^(?:participation|contribution) \w+ (?=au?x? )/, "participation ")); }, puces = missions.filter((l) => enumerees.has(l)), suivies = puces.length > 2 && puces.filter(dite).length * 3 >= puces.length;
  for (const m of missions) for (const l of couper(m)) if (dite(l) || (suivies && l === m && enumerees.has(m) && m.split(/\s+/).length > 1 && !/^(?:une?|vous|tu|nous|on|notre|nos|votre|vos|ton|tes|le poste|la societe)\b/.test(fold(m)))) poser(l);
  // « Vous pourrez aussi porter secours à une victime » : une tâche annoncée, où qu'elle soit écrite.
  for (const l of autres.flatMap(phrasesDe)) if (POURREZ.test(fold(l))) poser(l);
  // Pas de rubrique « Missions » : les phrases qui disent ce que la personne fera, où qu'elles soient.
  if (out.length < 2) {
    // « Transport assis et couché, brancardage, désinfection du véhicule, garde de nuit » : une phrase qui n'est qu'une liste de tâches.
    for (const l of autres.flatMap(phrasesDe)) { const m = enumeration(l); if (m.length > 2 && !marqueur(fold(l)) && m.every((x) => UN_GESTE.test(fold(x)) && categorie(fold(x)) === "competence" || /^(?:garde|astreinte)/.test(fold(x)))) m.forEach(poser); }
    for (const l of autres.flatMap(phrasesDe)) { const m = l.split(/,\s+(?:et\s+)?/).map((x) => x.trim()), verbe = (x) => { const i = FAIRE.exec(fold(x))?.[1]; return !!i && !NOMS_EN_RE.test(i) && geste(fold(x)); }; if (m.length > 2 && !marqueur(fold(l)) && verbe(m[0]) && m.filter(verbe).length > 1 && m.every((x) => x.length < 90)) m.forEach(poser); }
    for (const l of autres.concat(missions).flatMap(phrasesDe)) if (!marqueur(fold(l))) for (const x of enTierce(l)) { const f = fold(x); if (geste("vous " + f.replace(/^\S+/, enVous))) poser(x); }
    const lues = autres.flatMap(couper).filter((l) => !enTierce(l).length), infinitif = (f) => { const i = FAIRE.exec(f)?.[1]; return !!i && !NOMS_EN_RE.test(i); }, seul = lues.filter((l) => infinitif(fold(l))).length < 2;
    for (const l of lues) { const f = fold(l); if (geste(f) && !(seul && infinitif(f)) && !/\bh ?\/ ?f\b|\bf ?\/ ?h\b/.test(f) && !/\bquoi$/.test(f) && !/^(?:cree|clique|active|telecharg|inscri|rejoin|integr|benefici|postul|envoy|decouvr|profit|contact|appel|cliqu|voir|partager|sauvegard|enregistr|candidat|adress|merci|obten|recev)/.test(f)) poser(l); }
  }
  return out.slice(0, 10);
}

/**
 * @param {string} texte texte de l'offre
 * @returns {{intitule, contrat, experienceAns, diplome, exigences: {id, texte, niveau, categorie, eliminatoire}[], missions: string[], savoirEtre: string[], outils: string[], langues: string[]}}
 */
export function profilCible(texte) {
  const raw = String(texte || "").replace(/\r/g, "").replace(/\u00a0/g, " ").replace(/^[ \t]*([*_])(?![*_\s])([^*_\n]{3,60}[^*_\s])\1[ \t]*$/gm, "\n$2");
  const debuts = []; let devine = false, sur = false; // debuts[i] : la ligne i vient après une ligne vide ; devine : le profil n'a été reconnu qu'à son contenu
  // Une ligne coupée au milieu d'une phrase (« … réussie en / relation client ») se recolle ; « exigé,prise de poste » reprend son espace.
  // « Dresser les tablesCet élément est obligatoire » : la copie depuis France Travail colle parfois la mention à la ligne.
  const lines = raw.replace(/(?<=[\p{L}\d)])(?=Cet(?:te)? (?:élément|expérience|formation|langue|compétence|permis) est )/gu, " ").replace(/([\p{L})]),(?=\p{L})/gu, "$1, ").replace(/(\s(?:en|de|du|des|la|le|les|et|ou|à|au|aux|un|une|pour|par|avec|sur|dans|votre|notre|son|sa|ses|nos|vos|badge)|[\p{L}],)[ \t]*\n[ \t]*(?=\p{Ll})/gu, "$1 ")
    .replace(/^[ \t]*(profil|missions?)\s*[-–]\s*(?=\p{L})/gimu, "$1 : ").split("\n").map((l) => l.trim()).filter((l, i, tous) => l && debuts.push(!i || !tous[i - 1]))
    // « CONDITIONS », puis « Avoir 18 ans », « Être titulaire du BNSSA » : c'est le profil demandé, pas les conditions de travail.
    .map((l, i, tous) => (/^(les |nos )?conditions?( d acces| de candidature| pour postuler)?[\s:]*$/.test(fold(cleanLine(l))) && tous.slice(i + 1, i + 5).some((x) => /^(avoir|etre|titulaire|posseder|justifier|disposer|permis|diplome)\b/.test(fold(cleanLine(x)))) ? "Profil recherché" : l));
  // « Karim » tout seul à la fin : la signature de la personne qui recrute.
  for (let k = lines.length - 1; k >= Math.max(3, lines.length - 2); k--) if (/^\p{Lu}[\p{Ll}\p{M}]+(?:[- ]\p{Lu}[\p{L}\p{M}.]+)?[.!]?$/u.test(lines[k]) && /\b(envoi\w*|envoyez|appel\w*|sms|passe[rz]?|ecri\w*|contact\w*|a bientot|merci|telephon\w*|mail|cv)\b/.test(fold(lines[k - 1])) && categorie(fold(lines[k])) === "competence" && !OUTILS.some((o) => aOutil(fold(lines[k]), o))) { lines.splice(k, 1); break; }
  const t = fold(raw), MAX = 20;

  let section = "inconnue", sous = null, rang = null;
  const rangs = new Map(), doux = new Set(); let rangDoux = false; // doux : demandes rangées sous « souhaité », sans que la ligne le redise
  const reqLines = [], missions = [], loose = [], ailleurs = [], enumerees = new Set();
  const dehors = (c) => BRUIT.test(fold(c)) || EMPLOYEUR.test(fold(c));
  for (const [i, l] of lines.entries()) {
    let c = cleanLine(l), f = fold(c).replace(/[:\s]+$/, "").trim();
    // Une liste numérotée ou à puces annoncée « il faut impérativement » s'arrête avec elle : la phrase qui suit la ligne vide n'est plus impérative.
    if (rang === "obligatoire" && debuts[i] && i > 1 && /^\s*(?:\d{1,2}[).]\s|[-•*·–])/.test(lines[i - 1]) && !/^\s*(?:\d{1,2}[).]\s|[-•*·–])/.test(l) && c.length > 45) rang = null;
    const enListe = section === "profil" && !!puceDe(l) && puceDe(lines[i - 1]) === puceDe(l) && !debuts[i] && (i + 1 >= lines.length || debuts[i + 1] || puceDe(lines[i + 1]) === puceDe(l)) && !/:\s*$/.test(c);
    // France Travail : « Cette expérience est indispensable » donne le niveau de la ligne au-dessus (ou de la même ligne).
    const juge = /\bce(?:t|tte)? (?:experience|element|formation|diplome|permis|competence|langue|qualification|qualite|critere|habilitation) est (indispensable|obligatoire|requise?|imperati(?:f|ve)|exigee?|souhaitee?)\W*$/.exec(f);
    if (juge) {
      const rg = juge[1][0] === "s" ? "souhaitee" : "obligatoire"; c = c.replace(/\s*[-–]?\s*ce(?:t|tte)? \p{L}+ est \p{L}+\W*$/iu, "").trim();
      if (!c) { const k = reqLines[reqLines.length - 1]; if (k) { rangs.set(k, rg); if (rg === "souhaitee") doux.add(k); else doux.delete(k); } continue; }
      f = fold(c); rangs.set(c, rg); if (rg === "souhaitee") doux.add(c);
    }
    if (c && !enListe && c.length < 70 && (!/[.;,]$/.test(c) || /[.…]{2,}$/.test(c))) { const net = f.replace(/(?<=[a-z])[-'’](?=[a-z])/g, " ").replace(/^[^a-z0-9+]+|[^a-z0-9+)]+$/g, "").replace(/\s*,\s*/g, " "), avecRang = section !== "autre" || !loose.length ? TITRES_RANG.find(([re]) => re.test(net)) : null;
      if (avecRang) { section = "profil"; rang = avecRang[1]; rangDoux = !/attendu/.test(net); sous = null; continue; }
      if (/^(?:conditions?|criteres?) (?:pour (?:postuler|candidater|etre (?:retenue?|embauchee?|prise?))|a remplir|d (?:acces|embauche|admission))$/.test(net)) { section = "profil"; rang = "obligatoire"; rangDoux = false; sous = null; continue; }
      const r = titreEntier(net); if (r) { section = r === "autre" && blocDemande(lines, debuts, i, 0.6, 2) ? "profil" : r; sous = null; rang = r === "profil" && /^ce qu il .{0,6}\bfaut\b/.test(net) ? "faut" : null; continue; } }
    if (/:$/.test(c) && c.length < 120 && /\b(il (nous|me) faut|(nous|on|je) (re)?cherch\w*|ideal\w*)\b.{0,40}\b(quelqu ?un|une? (personne|collegue|profil|candidat\w*)|celui|celle)\b.{0,20} qui$/.test(f)) { section = "profil"; sous = null; rang = null; continue; }
    // « Vous intervenez sur : », « L'agent assure : » puis des puces : c'est le travail, même sans titre « Missions ».
    if (/:\s*$/.test(c) && c.length < 110 && section === "inconnue" && puceDe(lines[i + 1] || "") && ANNONCE_TRAVAIL.test(f)) { section = "missions"; sous = null; rang = null; continue; }
    if (!c || BRUIT.test(f)) continue;
    if (sous === "experience" && /^\d+ ?(a \d+ )?(ans?|mois)\b/.test(f.replace(/\(s\)/, ""))) { const ligne = c.replace(/^(\d+(?:\s*à\s*\d+)?)\s*(an|mois)(?:\(s\)|s)?\s*[-–]?\s*/i, (_, n, u) => `${n} ${u.toLowerCase()}${u.toLowerCase() === "an" && n !== "1" ? "s" : ""} d'expérience `).trim(); if (rangs.has(c)) rangs.set(ligne, rangs.get(c)); c = ligne; f = fold(c); }
    // « Qu'est-ce que vous attendez de moi ? » : une question courte est un intertitre, jamais une exigence.
    if (/^(et )?(toi|vous)\b.*\?$/.test(f + "?") && /\?$/.test(c) && c.length < 45) { section = "profil"; sous = null; rang = null; continue; }
    if (/\?$/.test(c) && c.length < 75 && !/\bvous (etes|avez|aimez)\b|\btu (es|as|aimes)\b/.test(f)) { section = /\b(je|moi)\b.*\b(y aller|postuler|candidater)|\b(qui peut|pour qui)\b|\bc (est|etait) (pour )?(toi|vous)$|attend|diplome|experience|langue|cherch|faut|profil|competence|qui (es|etes)/.test(f) ? "profil" : /\b(job|poste|role|mission|quotidien|metier)\b/.test(f) ? "missions" : blocDemande(lines, debuts, i) ? "profil" : "autre"; sous = null; rang = null; continue; }
    if (/^(les |nos )?(petits? )?(bonus|plus|atouts?)\b( qui (feront|font|fera|feraient) la difference)?( \(.*\))?$/.test(f)) { section = "profil"; rang = "atout"; sous = null; continue; }
    // Un rang hors rubrique ouvre le profil ; dans les missions ou les avantages, ce n'est pas une exigence.
    const dit = /^([^:]{3,40}):\s*(\S.*)$/.exec(c), nomme = OUTILS.some((o) => aOutil(f, o)) || /(?:^|[^a-z0-9])(?:[cf]#|c\+\+|vba|\.net)(?![a-z0-9+#])/.test(f);
    // « Prérequis : SQL » : le niveau et la demande sur la même ligne.
    if (dit && nomme && section !== "autre" && !marqueur(fold(dit[2])) && !/,\s+(?:une?|des|de la|du)\s/i.test(dit[2])) { const tete = fold(dit[1]).trim(), x = /^(les )?pre ?requis$/.test(tete) ? [0, "obligatoire"] : RANG.find(([re]) => re.test(tete)); if (x) { section = "profil"; sous = null; reqLines.push(dit[2]); if (x[1] === "souhaitee" && !/attendu/.test(tete)) doux.add(dit[2]); rangs.set(dit[2], x[1] === "faut" ? "obligatoire" : x[1]); continue; } }
    const rg = !nomme && (c.length < 40 || (/:$/.test(c) && c.length < 110)) && section !== "autre" && RANG.find(([re]) => re.test(f));
    if (rg) { rang = rg[1]; rangDoux = !/attendu/.test(f); section = "profil"; sous = null; continue; }
    if (/^(on s en|je m en) (fiche|moque|fout|fous)\b/.test(f) && c.length < 90) continue;
    if (/^(competences?|conditions?|qualites?|aptitudes?)( et (competences?|conditions?|qualites?|aptitudes?))? (requises?|attendues?|demandees?|souhaitees?)$/.test(f.replace(/[\s:]+$/, ""))) { section = "profil"; sous = null; rang = null; continue; }
    if (!enListe && c.length < 70 && !(nomme && /\b(faut|faudra)\b/.test(f))) { const r = rubrique(c, f); if (r) { section = r === "autre" && blocDemande(lines, debuts, i, 0.6, 2) ? "profil" : r; sous = null; rang = r === "profil" && /\b(faut|faudra)$/.test(f) ? "faut" : null; continue; } }
    // « Conditions à remplir : être titulaire du bac, avoir 20 ans au moins, présenter un casier vierge. » : autant de demandes, toutes exigées.
    const cond = /^(?:conditions?|crit[èe]res?) (?:[àa] remplir|requise?s?|exig[ée]e?s|d['’](?:acc[èe]s|embauche|admission|[ée]ligibilit[ée])|de recrutement|pour (?:postuler|candidater))\s*:\s*(.{20,})$/iu.exec(c);
    if (cond) { const [tete, ...suite] = phrasesDe(cond[1]), l = tete.split(/(?:[,;]\s+(?:et\s+)?|\s+et\s+)(?=(?:[êe]tre|avoir|jouir|poss[ée]der|justifier|disposer|d[ée]tenir|savoir|pr[ée]senter|ne pas)\s)/iu); if (l.length > 1) { for (const x of l) { const t = x.replace(/[\s.;,]+$/, ""); reqLines.push(t); rangs.set(t, "obligatoire"); } loose.push(...suite); continue; } }
    // « Missions : accueil… » ou « Salaire : … » sur une seule ligne.
    const deux = c.indexOf(":");
    if (deux > 0 && deux < 40) {
      const tete = fold(c.slice(0, deux)).trim(), reste = c.slice(deux + 1).trim();
      const r = reste && tete.split(" ").length <= 7 ? rubrique(tete + ":", tete) : null;
      if (r === "profil" || r === "missions") { section = r; sous = null; rang = null; c = reste; }
      else if (INFO.test(tete) || r === "autre" || /^rythme/.test(tete)) { ailleurs.push(/^rythme/.test(tete) ? c : reste); continue; }
    }
    if (SOUS_RUBRIQUE.test(f)) { sous = f; continue; }
    // Intertitre inconnu (« Ce qu'on regarde dans un dossier », « Et côté humain ») : c'est ce qui le suit qui dit de quoi il parle.
    if (intertitre(lines, debuts, i)) { if (blocDemande(lines, debuts, i)) { section = "profil"; devine ||= !sur; sous = null; rang = /\b(faut|faudra)\b/.test(f) ? "faut" : /\bnegoci\w* pas\b|\bsans (ca|cela)\b|indispens|obligat|imperat|exig/.test(f) ? "obligatoire" : /\b(plus|bonus|atouts?|ideal\w*|top|mieux)\b/.test(f) ? "atout" : null; continue; } if (section === "autre") section = "inconnue"; else if (section === "profil" && blocOffre(lines, debuts, i)) { section = "autre"; sous = null; rang = null; continue; } if (section === "profil" && /:$/.test(c) && c.length < 40 && !demande(c) && !nomme) continue; }
    if (section === "profil" && !devine) sur = true;
    if (c.length < 3 && !/^[CF]#$/.test(c)) continue;
    if (sous === "permis" && !/\bpermis\b/.test(fold(c))) { if (rangs.has(c)) rangs.set("Permis " + c, rangs.get(c)); c = "Permis " + c; }
    if (section === "profil") { reqLines.push(c); if (rang) rangs.set(c, rang); if (rang === "souhaitee" && rangDoux) doux.add(c); }
    else if (section === "missions") { missions.push(c); const p = puceDe(l) || (/^\s*\d{1,2}[.)]\s/.test(l) && "n"), meme = (x) => !!p && (puceDe(x) || (/^\s*\d{1,2}[.)]\s/.test(x || "") && "n")) === p; if (meme(lines[i - 1]) || meme(lines[i + 1])) enumerees.add(c); }
    else if (section === "inconnue") loose.push(c);
    else ailleurs.push(c);
  }
  // Hors de la rubrique « profil », seules comptent les phrases qui expriment une attente.
  const libres = loose.concat(missions).flatMap((c) => (c.length > 90 ? phrasesDe(c) : [c]));
  const attend = (c) => { const f = fold(c); return !EMPLOYEUR.test(f) && (!PAIE.test(f) || (FORT.test(f) && ATTENTE.test(f))) && (marqueur(f) || ATTENTE.test(f) || OUTILS.filter((o) => aOutil(f, o)).length > 1 || SAVOIR_ETRE.some(([, re]) => re.test(f)) && /\b(vous|tu|quelqu un|une personne|etes|etre|sens|profil|attend\w*|demand\w*|recherch\w*|cherch\w*)\b/.test(f) || /^(garder|rester|aimer|etre|faire preuve)\b/.test(f) && SAVOIR_ETRE.some(([, re]) => re.test(f)) || f.length < 90 && SAVOIR_ETRE.filter(([, re]) => re.test(f)).length > 1 && !/\b(vous|nous|on|notre|nos)\b/.test(f)); };
  const titres = (c) => { const f = fold(c); return marqueur(f) && !EMPLOYEUR.test(f) && (["diplome", "habilitation", "permis", "langue"].includes(categorie(f)) || (marqueur(f) === "atout" && !PAIE.test(f) && !BRUIT.test(f) && c.length < 170 && (categorie(f) === "experience" || /^(une?|la|le|l|des|avoir|savoir|si (vous|tu)) .{4,}/.test(f) && !/\b(notre|nos|nous (proposons|offrons|avons)|offert|fourni)/.test(f)))); };
  const dites = (c) => { const f = fold(c); return (c.length < 130 && !/^(vous|tu|le|la|les|l|notre|nos|nous|on|port|respect) /.test(f) && /\b(indispensables?|imperati\w+|obligatoires?|exigee?s?|demandee?s? a l embauche|est une condition (du poste|d embauche))\W*$/.test(f) && !PAIE.test(f) && !EMPLOYEUR.test(f) && !BRUIT.test(f) && categorie(f) !== "competence") || /\b(tu te leves|vous vous levez) tot\b/.test(f) && c.length < 200 || /\b(prevois|prevoyez|prevoir) (ton|votre|un) moyen de transport/.test(f) && c.length < 200 || (/^(nous|on) (attend|recherch|cherch)\w* (une personne|quelqu ?un|des personnes)\b/.test(f) && c.length < 200 && SAVOIR_ETRE.some(([, re]) => re.test(f))) || (/\bcasier (judiciaire )?(vierge|b[23])|\bextrait (de |du )casier|(on|nous) (a|avons) besoin de (toi|vous) .{0,30}\b(tout de suite|des |jusqu)|\bbulletin (n )?[23]\b.{0,20}\bvierge/.test(f) && c.length < 260) || /\b(poste|emploi|contrat|offre) (est )?reserve\w* aux?\b|\bvous devez (donc |egalement |aussi )?(avoir|etre (titulaire|eligible|disponible|inscrit\w*)|posseder|justifier|disposer)\b/.test(f) && c.length < 260 || !EMPLOYEUR.test(f) && !PAIE.test(f) && c.length < 170 && (/^(et |mais )?(il (te |vous )?faut|faut) (imperativement |absolument |aussi |egalement |surtout )?(savoir|avoir|etre|connaitre|aimer)\b/.test(f) || (c.length < 130 && /\b(sont|est) utilise\w* (tous les jours|au quotidien|chaque jour|quotidiennement|en permanence)|\b(nous|on) (travaill\w+|utilis\w+) (surtout |principalement |beaucoup )?(sous|sur|avec) /.test(f) && (OUTILS.some((o) => aOutil(f, o)) || /(?:travaillons|travaille|utilisons|utilise) (?:surtout |principalement |beaucoup )?(?:sous|sur|avec) \p{Lu}[\p{L}\d]/u.test(c))) || (/^(une? (bonne |premiere )?)?(la )?(connaissance|maitrise|pratique) (de|du|des|d)\b/.test(f) && marqueur(f)) || (/^(vous|tu) (faites|fais) preuve d/.test(f) && SAVOIR_ETRE.some(([, re]) => re.test(f)))); };
  const secondaire = reqLines.length && reqLines.every((c) => ["atout", "souhaitee"].includes(rangs.get(c)));
  const voisine = (c, i) => [i - 1, i - 2, i - 3].some((k) => k >= 0 && (titres(libres[k]) || dites(libres[k]))) && c.length < 130 && demande(c) && !/^(tu|vous) (assur|particip|veill|trait|gere|prepar|redig|suiv|aid|repond|accueill)/.test(fold(c));
  const source = reqLines.length ? reqLines.concat(libres.filter((c, i) => titres(c) || dites(c) || voisine(c, i) || ((secondaire || (devine && !sur)) && attend(c)))) : libres.filter((c) => attend(c) || dites(c));
  // Un permis exigé au détour d'un paragraphe sur les conditions compte autant que s'il était dans le profil.
  for (const c of ailleurs) for (const m of c.matchAll(/permis\s+[A-E]{1,2}\d?\b[^.,;()]*/gi)) if (FORT.test(fold(m[0]).replace(NEGATION, " "))) source.push(m[0]);
  // « Les soins commencent à 6 h, moyen de transport conseillé » : dit au détour d'une phrase, c'est aussi une demande.
  if (!source.some((c) => /\bmoyens? de (transport|locomotion)|\bvehicul/.test(fold(c)))) for (const c of ailleurs.concat(loose, missions)) { const m = /\bmoyens? de (?:transport|locomotion)(?: \p{L}+)? (?:conseill|souhait|recommand|indispens|n[ée]cess|exig|oblig)\p{L}*/iu.exec(c); if (m) { source.push(m[0]); break; } }
  // « Un extrait de casier judiciaire vous sera demandé » : une condition, où que l'offre la dise.
  if (!source.some((c) => /\bcasier\b/.test(fold(c)))) { const c = ailleurs.concat(loose, missions).flatMap(phrasesDe).find((x) => /\bcasier\b/.test(fold(x)) && dites(x)); if (c) source.push(c); }
  // « Une première expérience auprès de personnes handicapées est un plus », sous « Ce que nous ne demandons pas ».
  for (const c of ailleurs.flatMap(phrasesDe)) { const f = fold(c); if (!source.includes(c) && c.length < 170 && marqueur(f) === "atout" && !PAIE.test(f) && !EMPLOYEUR.test(f) && !BRUIT.test(f) && ["diplome", "habilitation", "experience", "langue", "permis"].includes(categorie(f)) && !/\b(prime|formations? (interne|assuree|offerte)|nous (vous )?(form|financ))/.test(f)) source.push(c); }
  // « Pontier élingueur obligatoire. Lecture de plan. » : une demande brève entre deux autres.
  if (!reqLines.length) for (const c of loose) { const p = phrasesDe(c); p.forEach((x, i) => { if (x.split(/\s+/).length <= 5 && /^(lecture|maitrise|connaissance|notions?|pratique|utilisation|conduite|sens|respect)\b/.test(fold(x)) && !source.includes(x) && [p[i - 1], p[i + 1]].some((y) => y && attend(y))) source.push(x); }); }

  // Rythme d'alternance, âge demandé : dits dans les informations pratiques, ils comptent autant que dans le profil.
  const pourEtudiant = estPourEtudiant(lines, t);
  const pratiques = [...new Set(ailleurs.concat(loose, missions))].flatMap((c) => (c.length > 90 ? phrasesDe(c) : [c])).filter((c) => { const f = fold(c); return (pourEtudiant && /^rythme/.test(f) && STATUT.test(f)) || /\b(ouvert|reserve|accessible|destine)\w* (aux?|a) .{0,30}\d{2} (a|et) \d{2} ans/.test(f); });
  for (const c of pratiques) if (!source.includes(c)) source.push(c);

  const exigences = []; const vus = new Set(), title = new Set(racinesDe(intitule(lines)));
  boucle: for (const line of source) {
    if (reqLines.length && dehors(line)) continue;
    for (const { t: brut, niv } of splitReq(line)) {
      const part = sansOuverture(brut)?.replace(/^(et|mais|puis|donc|enfin|,)\s+/i, "");
      if (!part) continue;
      const f = fold(sigleDip(part)), qual = SAVOIR_ETRE.some(([, re]) => re.test(f));
      // « C'est la cerise sur le gâteau », « Ce serait l'idéal » : la phrase juge la demande qui précède.
      if (/^(la dessus|sur ce point|sur ca),? (on|nous|je) (ne )?(transige\w*|negocie\w*) pas\b|^c est (notre|le|mon) (premier |principal )?critere\b|^c est la base (du|de)\b|^(indispensable|obligatoire|imperatif|exige)s? (a|pour|car|des)\b|^(ce point|cela|ceci|ca|cette condition|ce critere),? (c est|est|n est pas|sera|serait) (pas )?(non )?(negociable|obligatoire|imperatif|indispensable|eliminatoire|exige)/.test(f)) { const d = exigences[exigences.length - 1]; if (d) { d.niveau = "obligatoire"; d.eliminatoire = ["diplome", "habilitation", "permis"].includes(d.categorie); } continue; }
      if (/^si (vous|tu) (l |le |la |les )(avez|as|connai|maitris|poss|pratiqu)/.test(f) && marqueur(f) === "atout" && exigences.length) { Object.assign(exigences[exigences.length - 1], { niveau: "atout", eliminatoire: false, facultatif: true }); continue; }
      if (/^(ca )?(c est|ce serait|ca serait|cela serait) /.test(f) && marqueur(f) && !idees(f.replace(new RegExp(ATOUT.source, "g"), " ").replace(new RegExp(FORT.source, "g"), " ").replace(/\brien\b|\bplus\b|\bca\b|\bbase\b|\bpeine\b|\bmeme\b/g, " ")).length) { const d = exigences[exigences.length - 1]; if (d) { d.niveau = marqueur(f); d.eliminatoire = false; } continue; }
      // « 3 ans d'expérience, c'est indispensable pour être autonome » : un avis sur la demande d'avant, pas une demande de plus.
      if (/^c est (absolument |vraiment |tres )?(indispensable|obligatoire|necessaire|imperatif|important|essentiel) (pour|car|afin|parce|vu)\b/.test(f)) { const d = exigences[exigences.length - 1]; if (d) { d.niveau = marqueur(f) || d.niveau; continue; } }
      if (/^ni (d |de |des |du |aucun)/.test(f) || /^disons\b/.test(f) || /\bne (convien\w*|suffi\w*|sera\w*) pas( retenue?s?)?\W*$|\b(donnee?|delivree?|assuree?|passee?) (a l arrivee|en interne|par nos soins)\W*$/.test(f) || /\bpeuvent (egalement|aussi) (postuler|candidater)/.test(f)) continue;
      if (/\S@\S/.test(part) || /^(votre |ton |un |le )?((cv|dossier de candidature|candidature) (a|et|avec|par)|dossier( de candidature| complet)?[\s,:]+(cv|lettre)|cv[\s,]+(lettre|pretentions))\b/.test(f)) continue;
      if (PAS_UNE_DEMANDE.test(f)) continue;
      if (BRUIT.test(f) || (PAIE.test(f) && !ATTENTE.test(f) && !FORT.test(f))) continue;
      // Clé de doublon : les lettres seules comptent (« permis B » n'est pas « permis C »).
      const cle = f.split(/[^a-z0-9+#]+/).filter((w) => w && !STOP.has(w)).map(stem).sort().join(" ") || (qual || /experience/.test(f) ? f : "");
      if (!cle || vus.has(cle) || (!words(part).length && !/\d\s*(ans?|mois)\b|\bexperience (significative|reussie|confirmee|similaire)|\b(premiere|solide|bonne|reelle) experience\b|poste (similaire|equivalent)/.test(f) && !qual)) continue;
      vus.add(cle);
      const cat = categorie(f);
      // Sans rubrique « profil », la ligne qui ne fait que redire l'intitulé (« Cariste CACES 1-3-5 ») n'est pas une demande de plus.
      if (!reqLines.length && !marqueur(f) && line === loose[0] && racinesDe(part).some((w) => title.has(w)) && lines[0].includes(line.slice(0, 20))) continue;
      // « … et vous êtes déjà inscrit dans un centre de formation » : la même demande que le diplôme préparé, dite une fois de plus.
      const avant = exigences[exigences.length - 1];
      if (cat === "condition" && /\binscri/.test(f) && avant?.categorie === "diplome" && PREPARE.test(fold(avant.texte))) continue;
      const rythme = cat === "condition" && pourEtudiant && /\brythme\b/.test(f) && !/souhait/.test(f);
      const aPreparer = cat === "diplome" && pourEtudiant && PREPARE.test(f) && !OBTENU.test(f) && !/\b(ou|minimum) (equivalent|plus)\b/.test(f);
      const rg = rangs.get(line); const dite = marqueur(f); let niveau = (dite === "obligatoire" && rg === "atout" && !FORT.test(f.replace(NEGATION, " ")) ? "atout" : dite) || niv || ((aPreparer || rythme) && !rg && "obligatoire") || (rg === "faut" ? (["savoir-etre", "competence"].includes(cat) ? null : "obligatoire") : rg) || "souhaitee";
      if (niveau === "souhaitee" && !marqueur(f) && !DOUX.test(f) && /\b(\d{2} ans revolus|(etre|etes|es) majeure?|(ne |n )?en avoir (deja|jamais)|ouvert\w* (a tous )?(aux |les )?jeunes de \d{2}|condition d acces|ne postule[zs] pas si)\b/.test(f)) niveau = "obligatoire";
      const eliminatoire = niveau === "obligatoire" && (cat === "diplome" || cat === "habilitation" || cat === "permis");
      exigences.push({ id: `e${exigences.length + 1}`, texte: part.replace(/[.;,]$/, ""), niveau, categorie: cat, eliminatoire, ...(niveau === "atout" || (niveau === "souhaitee" && (DOUX.test(f) || (!marqueur(f) && doux.has(line)))) ? { facultatif: true } : {}) });
      if (exigences.length >= MAX) break boucle;
    }
  }

  // « Vous étudiez les dossiers, vous chiffrez, vous planifiez trois équipes » : c'est le travail, pas une demande, même au milieu du profil.
  const travail = exigences.filter((e) => duTravail(e));
  if (travail.length && exigences.length - travail.length >= 3) {
    for (const e of exigences) if (!travail.includes(e) && e.niveau === "souhaitee" && e.categorie === "competence" && UNE_ACTION.test(fold(e.texte)) && geste(fold(e.texte)) && !marqueur(fold(e.texte)) && !ATTENTE.test(fold(e.texte))) travail.push(e);
    if (exigences.length - travail.length >= 3) { missions.push(...travail.map((e) => e.texte)); exigences.splice(0, exigences.length, ...exigences.filter((e) => !travail.includes(e))); }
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
  // « Au moins un an d'alternance », « alternance comprise », « 13h-20h en alternance » : un parcours ou des horaires, pas le contrat proposé.
  const contrat = (t.replace(/\b(?:\d+|une?|deux|trois|six) (?:ans?|annees?|mois) (?:d |de |d['’])(?:alternance|apprentissage)\b|\b(?:alternances?|stages?|apprentissages?) (?:non |pas )?(?:compris|inclus|accept|bienvenu)\w*|\b(?:deja|as|avez|avoir) (?:fait|suivi|effectue)\b.{0,40}\b(?:alternance|stage|apprentissage)\b|\d ?h ?\d* en alternance\b/g, " ").match(/\b(cdi|cdd|alternance|apprentissage|stage|interim|freelance|contrat de professionnalisation)\b/) || [])[1] || null;

  return {
    pourEtudiant,
    intitule: intitule(lines),
    contrat: contrat ? contrat.toUpperCase().replace("INTERIM", "Intérim").replace("ALTERNANCE", "Alternance").replace("APPRENTISSAGE", "Apprentissage").replace("STAGE", "Stage").replace("FREELANCE", "Freelance") : null,
    experienceAns,
    diplome: dip ? { niveau: dip.niveau, nom: dip.nom } : null,
    exigences,
    missions: missionsDe(missions, loose.concat(ailleurs), exigences, enumerees),
    savoirEtre: SAVOIR_ETRE.filter(([, re]) => re.test(t)).map(([n]) => n),
    outils: OUTILS.filter((o) => aOutil(t, o)).map((o) => o.length <= 4 ? o.toUpperCase() : o[0].toUpperCase() + o.slice(1)),
    langues: LANGUES.filter((l) => aLangue(t, l)).map((l) => l[0].toUpperCase() + l.slice(1)),
  };
}

/* ---------- lecture du CV ---------- */

// Un diplôme ou un permis « en cours » n'est pas encore obtenu (« carte valide » n'est pas concernée).
const EN_COURS = /^objectif(?!s? .{0,20}\b(atteint|depasse|realise))|\bmon projet\b|\bm inscrirai\b|\balternance (en|de) (bts|but|licence|master|bac|cap)\b|\ben cours\b(?! (de validite|du soir|particuliers|collectifs))|\ben preparation\b|\bprevue?s?\b|\benvisage\w*|\ba venir\b|\bexamen\b|\bnon (termine|valide|obtenu|acheve|poursuivi)\w*|\bpas (termine|valide|obtenu|fini)\w*|\babandon|\b(arrete|interrompu)e?s?\b|\b(premiere|deuxieme|seconde|1 ?re|2 ?e|2 ?eme) annee (suivie|seulement|uniquement)\b|\bsans (le |avoir le )?diplome\b|\bniveau (bac|bts|cap|bep|bp|brevet pro\w*|licence|dut|master)\b|\bannee ifsi\b/;
const niveauDe_ = (t) => DIPLOMES.filter((d) => d.re.test(t)).reduce((m, d) => Math.max(m, d.niveau), 0);

// Ce que le CV dit ne pas avoir, ou ne faire que souhaiter : « pas de CACES », « permis suspendu », « je souhaite devenir… ». Jamais une preuve.
const NIE = /^souhaits?\b(?! (?:realise|exauce))|^objectif(?!s? .{0,20}\b(atteint|depasse|realise))|^(je )?(passer|preparer|obtenir) (le|la|l|un|une|mon|mes) (titre|diplome|permis|cap|bep|bts|bac|bp|deas|caces|concours|certif\w*|formation)\b|\b(pas (de|d|encore|le|la)|aucune? (permis|diplome|caces|experiences?|formation|connaissances?|notions?|certif\w*|habilitation|qualification|competence|maitrise|pratique|bts|bac|cap|vehicule|voiture|langue|anglais|logiciel|contact|autre)|jamais(?! (fume|rate|manque|absent|malade|en retard|rendu|eu (de |d |un |une |le moindre )?(accident|retard|absence|litige|penalite)))|sans (permis|diplome|experience|caces|vehicule|voiture)|n ai pas|n ayant pas|a (re)?passer(?! (le |du |les |la )?(linge|vetements?|chemises?|commandes?|caisse|aspirateur|serpilliere|balai))|(suspen|annul|invalid|retir)\w*|repassage (de|du) (permis|code|caces|examen)|je compte|j aimerais|je (souhaite|voudrais|veux|cherche|recherche)|souhait(e|ant) (devenir|evoluer|me|travailler|integrer|rejoindre|passer)|en recherche|a la recherche|mon objectif|projet de|recherche d emploi|(me|en) former (a|au|aux))\b(?! (eu )?(de |un seul |une seule |aucun |aucune )?(retard|absence|accident|infraction|rappel)s?)/;
// Un acquis dit faible : « notions », « bases ». Il ne prouve pas une maîtrise.
const FAIBLE = /\b(notions|notion (?=(?:de|d|en|du|des)\b)|vue?s? (en|pendant la|lors d une) formation|un peu(?! (plus|partout))|bases?(?! de donnees)|debutant\w*|decouverte|initiation|introduction|quelques (?!annees?|mois|semaines?|jours|saisons?|exemples?|references?|chiffres|clients?|collegues|uns?|unes|mots|kilometres?|km|minutes|heures)[a-z]+|(?<!(soutien|accompagnement|aide|suivi|restauration|restaurant|transport|transports|cantine|etablissement|groupe|car|cuisine|vie|milieu|assistante?|surveillante?|securite|education|agent|animation|temps|centre) )scolaire)\b/;
// « BTS Tourisme, 2025 - 2027 » : l'année de fin n'est pas arrivée. Une date de validité (« valable jusqu'en 2028 ») n'en est pas une.
const aVenir = (t0, t = t0.replace(/\b(inscriptions?|admissions?|candidatures?|dossiers?) (valide|confirme|accepte)\w*/g, " ")) => !/valable|valid|jusqu|recycl|expire|a jour/.test(t) && Math.max(0, ...(t.match(/\b20\d\d\b/g) || []).map(Number)) > new Date().getFullYear();
// « BTS, 2025 - 2027 » lu en février 2027 : les examens sont en juin, il n'est pas encore obtenu. À partir de juillet, il compte ; un mois écrit tranche, « obtenu » aussi.
const MOIS_LUS = ["jan", "fev", "mar", "avr", "mai", "juin", "juil", "aou", "sep", "oct", "nov", "dec"], SCOLAIRE = /\b(bac|baccalaureat|bts|btsa|but|dut|cap|capa|bep|licence|bachelor|master|mastere|m2|l3|ingenieur|dcg|dscg|dnb|dnmade)\b/;
const pasEncore = (t) => {
  const d = new Date(), an = d.getFullYear(), a = [...new Set((t.match(/\b(?:19|20)\d\d\b/g) || []).map(Number))];
  if (!a.length || Math.max(...a) !== an || /\b(obtenue?|validee?|recue?|diplomee|diplome (?:en|depuis)|titulaire|mention|en poche|reussie?|decroche|valable|validite|jusqu|recycl\w*|expire|a jour|sst|ssiap|pse|caces|afgsu|fco|fimo|habilitation|haccp|permis)\b/.test(t)) return false;
  const m = new RegExp(`(?:\\b(janv?|fevr?|mars|avr|mai|juin|juil|aout|sept?|oct|nov|dec)[a-z]*\\.?|\\b(0?[1-9]|1[0-2]) ?[/.-]) ?${an}\\b`).exec(t);
  const cursus = a.length > 1 || /\b(session|promo(tion)?) /.test(t) || SCOLAIRE.test(t);
  if (m) { const reste = (m[1] ? MOIS_LUS.findIndex((x) => m[1].startsWith(x)) : m[2] - 1) - d.getMonth(); return reste > 0 || (cursus && !reste); }
  return d.getMonth() < 6 && cursus;
};
// « BTS MCO, 2026 - aujourd'hui » : il se prépare. « Professeur en BTS, 2019 - aujourd'hui » est un emploi.
const OUVERTE = /\b(19|20)\d\d ?(?:[-–—]|a|au|jusqu a)? ?(aujourd hui|present|ce jour|maintenant|actuel\w*|en cours)\b/, sePrepare = (t) => OUVERTE.test(t) && SCOLAIRE.test(t) && (/^[\W\d]*(?:(?:aujourd hui|present|ce jour|a|au)\b[\W\d]*)*(?:preparation |formation )?(?:d un |du |de |au )?[a-z]+/.exec(t)?.[0].match(SCOLAIRE) || !estPoste(t));
// « Étudiante en BTS », « licence, 2e année », « terminale » : en cours, sauf si les dates de la ligne sont passées.
const TERMINALE = /(?<!phase )\bterminale\b/;
/** « Terminale, 2025-2026 » : à partir de septembre 2026, cette année-là est finie. */
const anneeFinie = (t) => { const a = (t.match(/\b(?:19|20)\d\d\b/g) || []).map(Number), d = new Date(); return a.length > 1 && Math.max(...a) === d.getFullYear() && d.getMonth() > 7 && !/\ben cours\b|\bprevu|\bdepuis\b/.test(t); };
const DERNIERE = /\b(master ?2|m2|licence ?3|l3)\b/;
const ETUDIE = /\b(en|annee de) cesure\b|\bfutur(e|s|es)? (etudiante?|alternante?|apprentie?)\b|\badmise?\b(?= (en|au|a)\b|\))|\b(etudiante?|eleve|apprentie?|alternante?|inscrite?) (en|a)\b|\b(1 ?(re|ere)|premiere|2 ?(e|nde|eme)|deuxieme|seconde|3 ?(e|eme)|troisieme) annee\b|\b(bts|but|licence|bachelor|master|bac pro|cap|dut) ?(1|2|3)\b(?! ?\w*[-\/]|\d)|(?<!phase )\bterminale\b|\b(l[123]|m[12]|b[123])\b(?= |,|$)|\bdepuis (sept|octobre|la rentree)|\bactuellement\b/;
const finie = (t) => { const a = (t.match(/\b(?:19|20)\d\d\b/g) || []).map(Number), an = new Date().getFullYear(); return a.length > 0 && Math.max(...a) < an && !/\bdepuis\b/.test(t); };
const enCours = (t) => EN_COURS.test(t) || aVenir(t) || pasEncore(t) || sePrepare(t) || (ETUDIE.test(t.replace(DERNIERE, " ")) && !finie(t) && !/\b(obtenue?|validee?|diplomee?|mention)\b/.test(t));
const PERIME = /(recyclage|renouvellement|mise a jour) (non|pas)\b|\b(recyclage|renouvellement|mac) (a (prevoir|faire|refaire|planifier|programmer)|necessaire|en retard)\b(?! ?(en|avant|debut|fin|pour|d ici)? ?(\w+ )?20\d\d)|\ba (recycler|renouveler)\b(?! ?(en|avant|debut|fin|pour|d ici)? ?(\w+ )?20\d\d)|\bperime|\bexpire|\bplus valable|\bnon (recycl\w*|renouvel\w*|valide|a jour)/;

const LOISIRS = /^(mes )?(loisirs?|centres? d ?interets?|hobb(y|ies)|passions?|activites? (extra ?professionnelles?|personnelles?)|sports?( et loisirs?)?)\b/;
/** Les lignes de loisirs : « cuisine italienne, voyages » ne prouve pas la restauration. */
function lignesLoisirs(lignes) {
  const s = new Set(); let dedans = false;
  for (const l of lignes) {
    const f = fold(l).replace(/^[^a-z]+/, "");
    if (LOISIRS.test(f)) { dedans = !/^[^:]{3,40}:\s*\S/.test(l); if (!dedans || f.length > 30) s.add(l); if (f.length > 45) dedans = false; continue; }
    if (dedans && (rubriqueCv(l) || /@|\bpermis\b|(19|20)\d\d\s*[-–à]/.test(l))) dedans = false;
    if (dedans) s.add(l);
  }
  return s;
}
// « (la partie frigo était faite par une autre entreprise) », « bilan établi par l'expert-comptable » : fait par quelqu'un d'autre, ce n'est pas une preuve.
const AUTRUI = /\b(faite?s?|geree?s?|realisee?s?|assuree?s?|effectuee?s?|etablie?s?|confiee?s?|traitee?s?) (par|a) (une? autre|l|le|la|les|des|un|une|notre) ?(autre )?(entreprise|prestataire|expert|service|collegue|sous traitant|cabinet|equipe d a cote|fournisseur|siege)/;
// « BTS Comptabilité », « Lycée Pasteur », « 2026 - 2028 » sur trois lignes : la date est celle du diplôme. Elle suit la ligne derrière un signe invisible, retiré avant l'affichage.
const JOINT = "\u2063", sansDate = (l) => (l ? l.split(JOINT)[0].trimEnd() : l), DATE_DIP = /\b(?:19|20)\d\d\b|^\W*(?:en cours|depuis la rentree)\b/;
const MOTS_DATE = /\b(?:depuis|a|au|ce jour|maintenant|en cours|aujourd hui|present|actuel\w*|obtenue?|validee?|prevue?|session|mention|non|pas|janv?\w*|fevr?\w*|mars|avr\w*|mai|juin|juil\w*|aout|sept\w*|oct\w*|nov\w*|dec\w*|la rentree|(?:\d{1,2}[/.-])?(?:19|20)\d\d)\b/g;
function datesDiplomes(lignes) {
  const dates = new Map(), dip = (l) => niveauDe_(l) > 0 || DIPLOME_NOMME.test(l), poser = (L) => {
    const seche = (x) => !x.dip && DATE_DIP.test(x.f), premier = L.find((x) => seche(x) || (x.dip && !DATE_DIP.test(x.f))), pas = premier && !premier.dip ? -1 : 1;
    L.forEach((x, i) => { if (!x.dip || DATE_DIP.test(x.f)) return; for (let k = 1; k < 4; k++) { const y = L[i + k * pas]; if (!y || y.dip) return; if (seche(y)) return dates.set(x.l, (y.f.match(MOTS_DATE) || []).join(" ")); } });
  };
  let L = null; for (const l of [...lignes, "Expériences"]) { const r = l.trim() && rubriqueCv(l); if (r && !(r.rub === "formation" && r.reste)) { if (L) poser(L); L = r.rub === "formation" ? [] : null; continue; } if (L && l.trim()) { const f = fold(l).trim(); L.push({ l: l.trim(), f, dip: dip(f) }); } }
  return dates;
}
// « Appel du service maintenance », « envoi des pièces au cabinet comptable » : le service prévenu n'est pas le métier exercé.
const TIERS = /((?:^|[^\p{L}])(?:appel|transm|envo|prévien|préven|remont|remis)\p{L}*\s[^.\n;]{0,70}?)(?:aux?|à la|à l['’]|du|de la|le|la|l['’])\s?(?:service(?! clients?| clientèle| à la)|cabinet|technicien|expert|chauffagiste|prestataire|dépanneur|électricien|plombier)s?(?!\p{L})[^.\n;,]*/giu;
const sansTiers = (t) => (/service|cabinet|technicien|expert|chauffagiste|prestataire|dépanneur|électricien|plombier/i.test(t) ? t.replace(TIERS, "$1 ") : t);
/** Le CV en morceaux qui comptent comme preuves, avec ses périodes. */
// Les exigences puis les missions lisent le même CV : il n'est découpé qu'une fois.
let dernierLu = ["", null];
function lireLeCv(cv) { if (dernierLu[0] !== cv || !dernierLu[1]) dernierLu = [cv, decouperCv(cv)]; return dernierLu[1]; }
// « FORMATION », « Mon parcours » : un titre de rubrique ne prouve rien, même s'il ressemble à « formateur ».
const sansNie = (l) => { const x = l.split(/(\s*[.,;(|]\s*|\s+mais\s+)/); let s = ""; for (let i = 0; i < x.length; i += 2) if (x[i].trim() && !NIE.test(fold(x[i]))) s += (s ? (/mais|\(/.test(x[i - 1]) ? ", " : x[i - 1]) : "") + x[i]; return s; };
// « Formation SSIAP 1 envisagée en 2027 », « CACES 3 prévu en mars » : un projet, pas un titre. « Recyclage prévu » parle d'un titre qu'on a déjà.
const PREVU = "Votre CV dit que ce titre est en projet : il n'est pas encore obtenu.";
const TITRE_VISE = "(?:ssiap|caces|sst|pse ?[12]?|psc ?1|afgsu|fimo|fco|haccp|habilitations?|certiphyto|cqp|permis|bafa|bafd|certificat\\w*|certifications?|carte pro\\w*|formations?|titre)\\b";
const PROJETE = /\b(?:envisage\w*|en projet|prevue?s?|programmee?s? (?:en|pour|le|au)|souhaitee?s?|a venir|prochainement|bientot)\b/, DEJA = /\b(?:renouvel\w*|recycl\w*|mac|visite|a jour|valable|valide|obtenue?s?|validee?s?|passee?s?|suivie?s?)\b/;
const VISE = new RegExp(`^\\W*(?:(?:formation|passage|inscription|preparation|projet)\\W+(?:(?:du|de|de la|des|au|a la|d une?|le|la)\\W+)?)?${TITRE_VISE}`), CITE = new RegExp(`\\b${TITRE_VISE}`);
const vise = (l) => { const p = fold(l).trim(); return p.length < 90 && PROJETE.test(p) && VISE.test(p) && !DEJA.test(p) && !niveauDe_(p); };
const sansVise = (l) => (vise(l) ? "" : !PROJETE.test(fold(l)) ? l : l.split(/(\s*[.;|]\s+)/).filter((x, i, a) => i % 2 || !(PROJETE.test(fold(x)) && CITE.test(fold(x)) && vise(x))).join(""));
const seulTitre = (l) => { const r = l.length < 46 && rubriqueCv(l); return !!r && !r.reste && !r.enLigne; };
function decouperCv(cv) {
  cv = depuisEuropass(cv).split("\n").map((l) => { if (!AUTRUI.test(fold(l))) return l; const r = l.replace(/\([^)]*\)/g, (x) => (AUTRUI.test(fold(x)) ? "" : x)); return AUTRUI.test(fold(r)) ? "" : r; }).join("\n");
  const lignes = cv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), dits = [], surs = [], loisirs = lignesLoisirs(cv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)), jeux = new Set(), titres = new Set();
  for (const l of lignes) {
    const p = fold(l), nie = NIE.test(p);
    // Dans une ligne qui nie quelque chose, on garde les autres morceaux ; un permis suspendu ou un projet emporte toute la ligne.
    if (seulTitre(l)) titres.add(l);
    const garde = !nie ? sansVise(l) : /\b(suspen|annul|invalid|a passer|a repasser|repassage (de|du) (permis|code|caces|examen)|je compte|souhait|recherche)/.test(p) ? l.split(/\.\s+/).filter((x) => !NIE.test(fold(x))).join(". ") : sansNie(l);
    if (!garde.trim()) continue;
    dits.push(garde); if (loisirs.has(l)) { jeux.add(garde); continue; }
    const sur = FAIBLE.test(fold(garde)) ? garde.split(/\s*[,;|•·]\s*|\s{2,}|\)\s*/).filter((x) => !FAIBLE.test(fold(x))).join(", ") : garde;
    if (sur.trim() && !titres.has(l)) surs.push(sur);
  }
  const { exps } = rangerCv(cv), now = new Date().getFullYear(), dates = datesDiplomes(cv.split("\n")), dater = (l) => (dates.has(l.trim()) ? `${l.trim()} ${JOINT}${dates.get(l.trim())}` : l);
  const blocs = exps.filter((e) => !e.pause).map((e) => ({ spans: e.spans.map((s) => [s.de, s.a]), mois: e.spans.length ? 0 : e.mois || (e.seule && e.seule <= now ? 2 : 0), date: e.spans.length > 0 || !!e.seule, texte: e.texte, tete: enrichir((e.tetes || []).join(" ")) }))
    .filter((b) => b.texte && (b.date || b.mois));
  // « 15 ans d'expérience », « déménageur depuis 6 ans » : ce que la personne affirme sans dates.
  const dit = Math.max(0, ...lignes.map((l) => { const m = /\b(\d{1,2})\s*ans? (d )?(experience|metier|pratique|anciennete)|\bdepuis (\d{1,2}) ans\b|(?:\||–|-)\s*(\d{1,2}) ans\s*$|\b(\d{1,2}) ans (aupres|dans|en|comme|chez) /.exec(fold(l)); return m && !/danse|boxe|sport|musique|foyer|basket|foot|tennis|judo|karate|rugby|natation|guitare|piano|chant|hand|volley|escalade|randonnee|course a pied|en club|mariee?\b|habite/.test(fold(l)) ? Number(m[1] || m[4] || m[5] || m[6]) : 0; }));
  const texte = dits.join("\n"), ansDits = lignes.map((l) => { const x = fold(l), y = /\b(?:travaille|exerce|suis|metier|pratique|m occupe)\b.{3,70}\bdepuis (?:\w+ )?((?:19|20)\d\d)\b/.exec(x)?.[1] || metierDepuis(l); return [Number(/\b(\d{1,2}) ans? (d |de )(experience|metier|pratique)/.exec(x)?.[1] || (y ? Math.max(0, new Date().getFullYear() - y) : 0)), l]; }).filter(([n]) => n).map(([n, l]) => ({ n, sens: enrichir(l) }));
  const metier = dits.filter((l) => !jeux.has(l) && !titres.has(l)).join("\n"), vecus = new Set(exps.flatMap((e) => String(e.texte || "").split("\n").map((x) => fold(x).trim())));
  const tetes = new Set(exps.flatMap((e) => (e.tetes || []).map((x) => fold(x).trim())));
  return { ansDits, jeux, titres, tetes, vecus, cv: cv.split("\n").map(dater).join("\n"), lignes: dits.map(dater), texte, tcv: fold(texte), tmetier: fold(exps.map((e) => e.texte).join("\n")), tout: fold(cv), sCV: enrichir(sansTiers(metier)), surs: enrichir(sansTiers(surs.join("\n"))), blocs, dit, sens: blocs.map((b) => enrichir(sansTiers(b.texte))) };
}

/** « Fleuriste depuis 2021, j'aime le contact » : un métier en tête de phrase, et l'année où il commence. */
function metierDepuis(l) {
  const m = /^\s*(?:[-–•*]\s*)?(\p{L}[^,;:.()\d]{3,50}?),? depuis (?:l['’]année |le mois de |\p{L}{3,9}\.? )?((?:19|20)\d\d)(?!\d)/iu.exec(l);
  return m && estPoste(m[1]) ? m[2] : null;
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
/**
 * Une longue ligne ne se cite pas depuis son début : on montre la phrase qui prouve et, si elle est longue elle aussi, à partir du morceau qui le dit.
 * Toujours un passage exact du CV, pour que l'atelier puisse le surligner. `note` compte ce qu'un morceau contient de la demande.
 */
const COORDONNEE = /@\w|\b(?:0|\+33 ?)[1-9](?:[ .-]?\d\d){4}\b/;
function extrait(l, note) {
  // « 06 39 98 00 00 - lou@exemple.fr - Permis B, véhiculé » : ni le téléphone ni l'adresse ne prouvent quoi que ce soit.
  if (l && COORDONNEE.test(l)) { const x = l.split(/\s+[-–—|/.•·]\s+|\s{3,}|\t+|\s*[|•·]\s*|,\s+/).filter((y) => y.trim() && !COORDONNEE.test(y)), n = x.map(note), k = n.indexOf(Math.max(...n)); if (x.length && n[k] > 0) return x[k].trim(); }
  if (!l || l.length <= 140) return l;
  const mieux = (x) => { let a = x[0], n = note(a); for (const b of x.slice(1)) { const m = note(b); if (m > n) { a = b; n = m; } } return n ? a : null; };
  const phrase = mieux(l.split(/(?<=[.;!?])\s+/)); if (!phrase || phrase.length <= 140) return phrase || abreger(l);
  const bout = mieux(phrase.split(/(?<=[,:])\s+|\s+(?=(?:et|puis) )/)), i = bout ? phrase.indexOf(bout) : 0;
  return abreger(i + bout?.length > 137 ? phrase.slice(i) : phrase);
}
const combien = (termes) => (x) => { const s = enrichir(x); return termes.filter((w) => s.has(w) || s.has(stem(w))).length; };
/** Morceau du CV où le terme apparaît, pour montrer la preuve. */
function preuve(C, termes, parmi = null) {
  let best = null, bestN = 0;
  for (const l of C.lignes) {
    if (C.jeux.has(l) || C.titres.has(l) || (parmi && !parmi(l))) continue;
    const s = enrichir(l);
    const n = termes.filter((x) => s.has(x) || s.has(stem(x))).length;
    if (n > bestN) { best = l; bestN = n; }
  }
  return extrait(best, combien(termes));
}

/* ---------- comparaisons par type d'exigence (0 absente, 1 partielle, 2 présente) ---------- */

/** L'exigence sans ses formules de niveau. */
const nue = (s) => fold(s).replace(/^a defaut,? /, " ").replace(/,? (?:et|mais) (?:vous |tu )?appren(?:ez|ds) vite\b.*$/, " ").replace(/,? mais (?:nous|on) (?:etudi|accept|regard|consider|accueill|form)\w* (?:aussi|egalement|volontiers)?.*$/, " ").replace(/^((?:il faut |faut )?(?:savoir |capacite a )s adapter)\b.*$/, "$1").replace(/,? ?\bdelivree?s? par [^,;.(]+/, " ").replace(/,? ?\ben cours de validite\b/, " ").replace(/,? ?(?:la|ici)?[- ]?dessus,? (?:je|on|nous) .{3,30}\b(?:pas|jamais)\b.*$/, " ").replace(/\b(?:tu |vous )?(?:les? |la )?(?:connais|connaissez|connaitre) (?:par c(?:oe|œ)ur|sur le bout des doigts)\b/g, " ").replace(/\b(?:est |sont )?(?:donc )?non negociables?\b/g, " ").replace(/^connaissances? du fonctionnement d/, "connaissance d").replace(/\b(?:etes |es |etre )?(?:parfaitement|totalement|vraiment) a l aise\b/g, " a l aise").replace(/^(.{6,}?) (?:bien )?(?:maitrisee?s?|acquise?s?|assimilee?s?)$/, "$1").replace(/^((si |d )?(avoir|vous avez|tu as) )?(deja )?travaille sur des dossiers /, " ").replace(/,? sinon (ca|cela|c est|inutile|pas la peine)\b.*$/, " ").replace(/^(nous|on) (travaillons|travaille|bosse) (sur|avec|sous) /, " ").replace(/^(d )?(avoir|ayant|a|vous avez|tu as|si tu as) deja (travaille|bosse|exerce|oeuvre|evolue) (en|dans|chez|comme|au|a|sur) /, " ").replace(/^(.{14,}?),? (?:c est|ce serait|ca serait|serait) (?:mieux|bien|un plus|top|ideal) mais\b.*$/, "$1").replace(/\bsans (se |te |vous )?tromper\b/, " ").replace(/^(une |de la |avoir une |vous avez une )?(vraie |reelle |bonne |forte )?(sensibilite|appetence) (particuliere )?(a|aux|au|pour) (l |la |le |les )?/, " ").replace(/\((la|le|les|l) \w+ (est|sont|n est)\b[^)]*\)/g, " ").replace(/,? \b(dites|dis|signalez|precisez|parlez|parle)[ -](le|la|les|nous|moi|m)([ -](le|la|les|moi|nous|en))?\b(,? (ca|cela) (m|nous) interesse\w*)?.*$/, " ").replace(/\bmaladies? (d |de )(?=alzheimer|parkinson)/g, " ").replace(/^(on dit (de|que) (vous|toi) (que )?(vous etes|tu es)?|(on|nous) (attend\w*|recherch\w*|cherch\w*|prefer\w*) (quelqu ?u?n|une personne) (de |qui )?)/, " ").replace(/,? (et )?(pas|non) (seulement|uniquement) .*$|\bsans (etre )?tenue?s? par la main\b|,? sinon (on|nous) .*$|\b(prendre|prise|prenez|prends) en charge\b|\bquand (le|la|les|l|un|une|ca|tout) .*$/g, " ").replace(/^(.{10,}?), (?:notre|nos|aucun\w*|cote|la navette|le parking|le bus|la gare|les rangs) \w*.{0,60}\b(?:est|sont|s arrete|se fait|se font|coulisses)\b.*$/, "$1").replace(/,? ?\b(avec (de la bouteille|du metier|du vecu)|sans qu on (lui|vous|te|t) (tienne|prenne) (par )?la main|(alors )?la c est (le jackpot|top|parfait)|tout seule?|c est (mieux paye|bien|super|top)$|(mais|et) (ca|cela) (peut|pourra) (se )?(passer|faire|attendre) apres|apres,? si .*$|(et|mais) leur \w+ (peut|pourra|sera) (etre )?(pris\w*|finance\w*) .*$|(qui se sert|se servir|vous servir) d(e|es|u|)\b)/g, " ").replace(/\b(connaissance|connaitre|maitrise|maitriser|connaissez) (bien )?(des|de la|de l|les|la|l|du|le) ?(regles?|normes?|reglementations?|principes?|univers|monde|milieu|secteur) (de|du|des|d)\b/g, "$1 $5").replace(/^(.{12,}?)(?:, (?:on|elle|il|je|mes|nos|nous|mais si|c est|que ce soit|pas seulement|peu importe|ca m)|,? sinon| ?: (?:incontournable|indispensable|obligatoire|imperatif|exige|c est|ce point|cela|ca|nous|on|parce|tout notre)) .*$/, "$1").replace(/\bl application (des|de la|du) /g, " ").replace(/\b(realiser|effectuer|executer|assurer) (des |les |de |d )?((petits |gros )?travaux (de |d |en )?)?/g, " ").replace(/\b(appliquer|respecter|renseigner|completer) (les |des |le |la |l )(regles |documents |procedures )?(de |d |du )?/g, " ").replace(/\b(connaissance|maitrise) (des|d un|de l) (equipements?|materiels?|outils?|solutions?) /g, " ").replace(/\((pas|nous|on|c est|car|debutants?|certificat|justificatif|attestation)\b[^)]*\)|\((\d+ (a|ou|et) )?\d+ [a-z]+\)/g, " ").replace(/\b(car|puisque|parce qu\w*)\b.*$/, " ").replace(NEGATION, " ").replace(/\b(a jour|en cours de validite|un (vrai |gros |petit )?plus|c est mieux|obligatoirement|imperativement|la base|valides?|valables?|cet element est (obligatoire|indispensable|requis|souhaite|exige)|sur le bout des doigts|(nous |me )?(parait|paraissent|va|vont|semble) (aller )?de soi|(n a|n ont) (plus|pas) de secrets?( pour (vous|toi))?|sans difficultes?|(demandee?s?|exigee?s?) par notre \w+|de moins de (\d+|un|deux|trois|cinq) ans)\b/g, " ").replace(/\(\d+[a-z]? (et|ou) (\+|plus)[^)]*\)/g, " ");
const TITRE_VIDE = new Set("agent technicien charge responsable employe assistant conseiller gestionnaire operateur chef adjoint controleur mecanicien animateur coordinateur charge specialiste".split(" ").map(stem));
const metierOffre = (profil, n) => { const l = idees((profil?.intitule || "").split(/\s[|·–—-]\s|,/)[0]), u = l.filter(([w]) => !TITRE_VIDE.has(w)); return (u.length ? u : l).slice(0, n); };
const ideesDe = (s) => { const l = idees(nue(s)); return l.length ? l : racinesDe(nue(s)).map((w) => [w]); };

const PASSE_PARTOUT = new Set("lecture gestion suivi conduite formation technique installation realisation preparation travail organisation materiel systeme service".split(" ").map(stem));
const PEU_SUR = /\b(j aid(e|ais) (a|au|aux|la|le|les)|vue?s? (en|pendant|lors d)|jamais pratique\w*|notions|notion (?:de|d|en)|bases?|initiation|debutante?|decouverte|observation|je (souhaite|voudrais|bricole)|en (cours|autonomie d apprentissage)|envie (de|d))\b/;
function parMots(l, C, exact) {
  if (!l.length) return { niv: 0 };
  const juge = (s) => { const n = vues(l, s), r = n / l.length; return (l.length <= 2 ? n === l.length : r >= 0.6) ? 2 : n >= 1 && r >= 0.25 && (l.length < 2 || vues(l.filter(([w]) => !PASSE_PARTOUT.has(w)), s) > 0) ? 1 : 0; };
  const niv = juge(C.sCV);
  // Deux idées propres à la demande réunies sur une même ligne du CV : c'est bien de cela qu'il parle, même dit autrement.
  if (niv === 1 && l.length > 2 && !exact) {
    C.sLignes ||= C.lignes.filter((x) => !PEU_SUR.test(fold(x))).map((x) => enrichir(x));
    const fortes = l.filter(([w]) => !PASSE_PARTOUT.has(w) && !/\d/.test(w));
    if (fortes.length > 1 && C.sLignes.some((x) => { const n = vues(fortes, x); return n >= 2 && n / l.length >= 0.3; })) return { niv: 2, faible: false };
  }
  return { niv, faible: niv === 2 && juge(C.surs) < 2 };
}

const CAT_PERMIS = { am: "am", bsr: "am", a1: "a1", a2: "a2", a: "a", b: "b", be: "be", b96: "be", c1: "c1", c1e: "c1e", c: "c", ce: "ce", d1: "d1", d: "d", de: "de", pl: "c", spl: "ce", vl: "b", "poids lourd": "c", "poids lourds": "c" };
// « Permis de conduire B », « permis (catégorie B) », « permis de conduire (B) » : la même chose que « permis B ».
const permisSimple = (t) => t.replace(/\bpermis[\s(]+(?:de (?:conduire|conduite)[\s(]+)?(?:de )?(?:(?:la )?categorie\s+)?(?=(?:b96|c1e|d1e|a1|a2|be|c1|ce|d1|a|b|c|d)\b(?! (?:l|la|jour|partir)\b))/g, "permis ");
/** Catégories de permis citées (« permis B, C et CE », « permis poids lourd »), avec « ou » si l'une suffit. */
function permisCites(texte) {
  // « Permis B, c'est indispensable », « permis B à jour », « permis B d'au moins 3 ans » : ces lettres-là ne sont pas des catégories.
  const t = permisSimple(texte).replace(/\bc (est|etait)\b/g, "  $1").replace(/\ba (jour|l|la|minima|defaut|ce|partir)\b/g, "  $1").replace(/\bd (ici|au|un|une|autres?)\b/g, "  $1").replace(/\bde (vehicule|conduire|conduite|plus|moins|travail|3|2)\b/g, "  $1");
  const cats = new Set(); let ou = false;
  for (const m of t.matchAll(/\b(?:permis|bsr)\s*:?\s*((?:(?:poids lourds?|b96|c1e|d1e|bsr|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b(?:\s|,|\/|-|\+|&|\(?\b(?:19|20)\d\d\b\)?|\bet\b|\bou\b)*)+)/g)) {
    for (const c of m[1].match(/poids lourds?|\b(b96|c1e|d1e|bsr|am|a1|a2|be|c1|ce|d1|de|spl|pl|vl|a|b|c|d)\b/g) || []) cats.add(CAT_PERMIS[c] || c);
    if (/\bou\b|\//.test(m[1])) ou = true;
  }
  if (/\bbsr\b/.test(t)) { cats.add("am"); if (/\bou (le |un )?(bsr|permis am)/.test(t)) ou = true; }
  return { cats: [...cats], ou };
}
function parPermis(f, C) {
  f = f.replace(/^le (be|b96|d|c|ce)\b(?=.*\b(remorque|permis|ideal|plus|atout))/, "permis $1");
  f = f.replace(/\bd ?un an\b/, "de 1 ans").replace(/\b(deux|trois|quatre|cinq)(?= ans\b)/g, (x) => NOMBRES[x]).replace(/hors periode probatoire/, "depuis 3 ans");
  const vu = f.replace(/\(?assurance\w* (du |de |des )?(vehicule|voiture|camion)s?\)?/g, "").replace(/vehicules? (leger|de (service|fonction|societe|l entreprise)|fourni\w*|mis a disposition)/g, "");
  const req = permisCites(f); if (!req.cats.length && /\bpermis (de conduire|vl)\b(?! (un|une|des|les|le) )/.test(f)) req.cats.push("b");
  const vehicule = /\bvehicul\w*|\b(ta|votre|une) voiture\b|\bvoiture (perso|indispens|oblig|exig|necess|requise)/.test(vu);
  if (!req.cats.length && !vehicule) return null;
  const cv = new Set(permisCites(permisSimple(C.tcv).replace(/\bpermis [a-e]{1,2}\d?\b[^\n,;.]{0,20}\b(en (cours|preparation)|code obtenu|prevu|a passer)\b/g, " ")).cats), prepare = /\bpermis (?:([a-e]{1,2}\d?) )?en (?:cours(?! de valid)|preparation)\b/.exec(permisSimple(C.tout)), enCoursCv = !!prepare && (!prepare[1] || !req.cats.length || req.cats.includes(prepare[1]));
  // Un permis supérieur couvre le permis inférieur (CE comprend C, tout permis lourd suppose le B).
  const a = (c) => cv.has(c) || (c === "c" && cv.has("ce")) || (c === "c1" && (cv.has("c") || cv.has("ce"))) || (c === "b" && ["c", "ce", "c1", "d", "be"].some((x) => cv.has(x))) || (c === "am" && ["a", "a1", "a2", "b"].some((x) => cv.has(x)));
  // « Titulaire du permis », « Permis, véhicule » : sans lettre, c'est le permis B.
  if (!cv.size && !enCoursCv && req.cats.length === 1 && req.cats[0] === "b" && C.lignes.map(fold).some((x) => /\bpermis( de conduire)?\b(?! (de (?!conduire)|d |am\b|bateau|cotier|moto|a[12]?\b|c|d))/.test(x) && !/\b(pas|sans|aucun|code|passer|passe|cours|preparation|prevu|suspen|annul|inscri|bientot|non)\b/.test(x))) cv.add("b");
  const n = req.cats.filter(a).length, enCours = !n && enCoursCv && !/suspen|repass|annul/.test(C.tout);
  const auto = /\b(vehicul\w*|voiture|scooter|fourgon(nette)?|camionnette|utilitaire|motorisee?|(clio|twingo|megane|kangoo|scenic|captur|zoe|logan|sandero|duster|dacia|renault|peugeot|citroen|berlingo|partner|picasso|c[1-5]|20[5-8]|30[678]|golf|polo|fiesta|corsa|yaris|punto|panda|fiat|toyota|opel|ford) (?:perso\w*|en bon etat|essence|diesel|break|assuree?)|(?:auto|moto) perso\w*)\b(?! en ce moment)/.test(C.tcv.replace(/\b(pas (de|d une?)|sans) (voiture|vehicule)\b/g, " "));
  // « Permis B depuis 3 ans » : l'année d'obtention, quand le CV la donne, tranche.
  const veut = /\bdepuis (?:plus de |au moins )?(\d) ans|(\d) ans de permis|\bpermis [a-e]{1,2} (?:obtenu |valide )?(?:de |d |depuis )?(?:plus de |au moins |minimum )(\d) ans/.exec(f), obtenu = veut && C.lignes.map(fold).filter((l) => /\bpermis\b/.test(l)).map((l) => /(?:obtenu|depuis|en|\() ?(?:[a-z]+ ){0,3}(20\d\d|19\d\d)/.exec(l)?.[1]).find(Boolean);
  const jeune = obtenu && new Date().getFullYear() - obtenu < Number(veut[1] || veut[2] || veut[3]);
  if (jeune) return { niv: 0, termes: ["permis"], note: `Permis obtenu en ${obtenu} d'après votre CV : l'offre demande ${veut[1] || veut[2] || veut[3]} ans.` };
  let niv = !req.cats.length ? (auto || cv.size ? (auto ? 2 : 1) : 0) : (req.ou ? n > 0 : n === req.cats.length) ? 2 : n || enCours ? 1 : 0;
  if (niv === 2 && vehicule && !auto) niv = 1;
  if (niv === 2 && /boite manuelle/.test(f) && /boite auto/.test(C.tcv)) return { niv: 1, termes: ["permis"], note: "Votre CV indique un permis boîte automatique : l'offre demande de conduire une boîte manuelle." };
  return { niv, enCours, termes: ["permis"], ligne: niv ? C.lignes.find((x) => permisCites(fold(x)).cats.some((c) => req.cats.includes(c))) || C.lignes.find((x) => /\bpermis\b(?! (feu|de|d))/.test(fold(x))) : null, note: enCours ? "Le CV indique un permis en cours : il n'est pas encore obtenu." : /suspen|repassage|annul/.test(C.tout) && !n && /permis/.test(C.tout) ? "Votre CV parle d'un permis suspendu ou à repasser : il ne compte pas tant qu'il n'est pas rendu." : niv === 2 && /\bdepuis\b/.test(f) ? "L'ancienneté du permis ne se lit pas dans le CV : précisez l'année d'obtention." : "" };
}

/** CACES : les catégories demandées doivent toutes figurer dans le CV, dans la même norme (R489, R482…). */
function cacesCites(t) {
  t = t.replace(/\bcaces (nacelle|pemp)s?\b/g, "caces r486").replace(/\bcaces (engins? de chantier|engins|pelle|mini pelle)\b/g, "caces r482").replace(/\bcaces (chariots?|cariste)\b/g, "caces r489").replace(/\bcaces (grue auxiliaire)\b/g, "caces r490");
  const cats = new Set(), normes = new Set(); let vu = false;
  for (const m of t.matchAll(/(?:\bcaces\b|\b(?=r ?(?:48[2-9]|490|372|389)m?\b))((?:\s|,|:|\(|\)|\.|\/|-|\bet\b|\bou\b|\br\s?\d{3}\b|\bcat\w*\b|\bn°?\s?|\b\d{1,2}[a-z]?\b(?!\s?(?:ans?|annees?|mois|jours?|heures?|postes?)\b)|\b[a-g]\d?\b(?! (?:jour|l|la|venir)\b))*)/g)) {
    vu = true;
    for (const r of m[1].match(/\br\s?\d{3}\b/g) || []) normes.add(r.replace(/\s/g, ""));
    for (const c of m[1].replace(/\br\s?\d{3}\b/g, " ").match(/\b\d{1,2}[a-z]?\b|\b[a-g]\d?\b/g) || []) cats.add(c);
  }
  return { vu, cats: [...cats], normes, ou: /\bcat\w* [a-g\d]\w? ou [a-g\d]/.test(t) };
}
/** Le CACES cité dans `b` répond-il à celui de `a` ? Même norme quand les deux la donnent, et une catégorie commune quand les deux en donnent. */
const memeCaces = (a, b) => a.vu && b.vu && (!a.normes.size || !b.normes.size || [...a.normes].some((x) => b.normes.has(x))) && (!a.cats.length || !b.cats.length || a.cats.some((x) => b.cats.includes(x)));
function parCaces(f, C) {
  const req = cacesCites(/^cat(egories?)? ([a-g]\d?|\d[ab]?)\b/.test(f) ? "caces " + f : f); if (!req.vu) return null;
  const cv = cacesCites(C.lignes.map(fold).filter((l) => !PERIME.test(l)).join("\n"));
  if (cv.vu && req.normes.size && cv.normes.size && ![...req.normes].some((r) => cv.normes.has(r))) return { niv: 0, termes: ["caces"], note: `Votre CV cite un CACES ${[...cv.normes].join(", ").toUpperCase()}, l'offre demande ${[...req.normes].join(", ").toUpperCase()} : ce n'est pas la même conduite.` };
  if (cv.vu && !req.normes.size && req.cats.length && req.cats.every((c) => /^[1-6]$/.test(c)) && cv.normes.size && [...cv.normes].every((r) => /^r(486|386)m?$/.test(r))) return { niv: 0, termes: ["caces"], note: "Votre CV cite un CACES nacelle, l'offre demande un autre CACES : ce n'est pas la même conduite." };
  const n = req.cats.filter((c) => cv.cats.includes(c) || (/^\d$/.test(c) && cv.cats.some((x) => x[0] === c && /^\d[ab]$/.test(x)))).length, niv = !cv.vu ? 0 : n === req.cats.length || (req.ou && n) ? 2 : n || !cv.cats.length ? 1 : 0;
  return { niv, termes: ["caces"], note: cv.vu && niv < 2 ? "Votre CV cite un CACES, mais pas toutes les catégories demandées." : "" };
}

// Mots qui entourent un sigle sans rien prouver à eux seuls (« permis ADR », « habilitation électrique BR »).
const GENERIQUE_TITRE = new Set("permis formation habilitation electrique certification carte attestation titre connaissance regle niveau niveaux".split(" ").map(stem).concat("=elec"));
const PAS_SIGLE = new Set("rh si btp cdi cdd hf fh cap bep bts dut but bac bp vl pl spl et ou rtt ok sas sarl srl tpe pme esn xp tu vous oui non jour".split(" "));
const MAJ = /\b[A-Z][A-Z0-9]{1,6}\b/g;
/** Sigles de l'exigence (AIPR, HACCP, B1V…) : ils doivent figurer tels quels dans le CV. */
function parSigles(texte, f, C) {
  // Une phrase tout en capitales n'est pas une suite de sigles.
  const brut = String(texte), cries = (brut.match(/\p{Lu}/gu) || []).length > (brut.match(/\p{Ll}/gu) || []).length && !/^(?:\p{Lu}{3,4}[ /]?){1,2}(?: \p{Ll}+)*$/u.test(brut.trim());
  const sigles = new Set((cries ? [] : brut.match(MAJ) || []).map(fold).filter((s) => !PAS_SIGLE.has(s) && !STOP.has(s) && !REMPLISSAGE.has(s) && !CAT_PERMIS[s] && !FORT.test(s) && new RegExp(`\\b${s}\\b`).test(f)));
  for (const m of f.matchAll(/\b(haccp|sst|aipr|fimo|fco|ssiap|bafa|psc ?1|pse ?[12]|adr|afgsu|cnaps|certiphyto|bepecaser)\b/g)) sigles.add(m[1].replace(" ", ""));
  if (!sigles.size) return null;
  const EN_ENTIER = { aps: /agent\w* de prevention et (de )?securite/, afgsu: /gestes et soins d urgence/, sst: /sauveteur\w* (et )?secouriste/, psc1: /(prevention et )?secours civiques?/, aipr: /proximite des reseaux/, certiphyto: /certificat individuel.{0,25}phyto/, acaced: /attestation de connaissances? .{0,20}animaux/, bafa: /aptitude aux fonctions d animat/, fimo: /formation initiale minimale/, fco: /formation continue obligatoire/, ssiap: /securite incendie et (d )?assistance/, adr: /(transport (de |des )?)?mati?eres dangereuses/ };
  const jetons = new Set(Object.keys(EN_ENTIER).filter((s) => EN_ENTIER[s].test(C.tcv)).concat(C.tcv.replace(/\b(psc|pse) ([12])\b/g, "$1$2").split(/[^a-z0-9]+/)));
  const l = [...sigles], sens = (s) => { const g = idees(s)[0]; return !!g && g[0].startsWith("=") && C.sCV.has(g[0]); };
  const TITRE = /^(haccp|sst|aipr|fimo|fco|ssiap|bafa|psc1|pse[12]|adr|afgsu|cnaps|ipaf|certiphyto|toeic)$/;
  const vus = l.filter((s) => jetons.has(s) || (!TITRE.test(s) && (C.sCV.has(stem(s)) || sens(s)))), n = vus.length;
  // « Notions réseau (TCP/IP, DNS, DHCP, VPN) » : des exemples, pas une liste à cocher. « Carte pro CNAPS » : l'un nomme l'autre.
  const suffit = n === l.length || (/\(/.test(brut) && (n / l.length >= 0.5 || (n > 0 && /\b(notions?|bases?)\b/.test(f)))) || (/\bou\b|\btype\b|\bex\b|\bcomme\b/.test(f) && n > 0);
  let niv = suffit ? 2 : n ? 1 : 0, note = "";
  // « AFGSU niveau 2 » n'est pas « AFGSU niveau 1 ».
  const num = (t, s) => new RegExp(`\\b${s} ?(?:niveau )?(\\d)\\b`).exec(t)?.[1];
  for (const s of vus) { const a = num(f, s), b = num(C.tcv, s); if (niv === 2 && a && b && b < a) { niv = 1; note = `Votre CV indique le niveau ${b}, l'offre demande le niveau ${a}.`; } }
  // « Notions d'hygiène HACCP vues pour l'examen » ne prouve pas la maîtrise de la méthode.
  const faible = niv === 2 && vus.length > 0 && !/\b(notions?|bases?|sensibilit\w*|initiation)\b/.test(f) && vus.every((s) => !(EN_ENTIER[s]?.test(C.tcv) && !/notions?|\bvues? (pour|en|pendant)/.test(C.tcv)) && !C.surs.has(stem(s)) && !(idees(s)[0] || []).some((w) => C.surs.has(w)));
  if (!niv && l.length === 1 && l[0] === "haccp" && C.sCV.has("=haccp")) return { niv: 1, note: "Votre CV parle d'hygiène sans nommer la méthode HACCP : si vous l'appliquez, écrivez-le.", termes: ["=haccp"], sigles: l.map(stem) };
  return { niv, note, faible, termes: l.map(stem), sigles: l.map(stem) };
}

// Durée de validité des titres qui se recyclent, en années.
const VALIDE = [[/\bpse ?[12]?\b/, 1], [/\bsst\b/, 2], [/\bafgsu\b/, 4], [/\bssiap\b/, 3], [/\bfco\b|\bfimo\b|\bcaces\b/, 5]];
/** Un titre demandé « à jour » alors que le CV donne une date trop ancienne, ou dit qu'il est périmé. */
function perime(f, C, exige) {
  const v = VALIDE.find(([re]) => re.test(f)); if (!v) return "";
  const l = C.cv.split(/\n|(?<=\p{L}{3}[.;]|\d{4}[.;,])\s+(?!\(?(?:et |puis |dernier |derni[èe]re )?(?:recycl|renouvel|mis\w* [àa] jour|MAC\b|[àa] jour|valable|valide|jusqu))/iu).map(fold).filter((x) => v[0].test(x)); if (!l.length) return "";
  if (l.some((x) => PERIME.test(x))) return "Votre CV dit que ce titre n'est plus à jour.";
  if ((!/\b(a jour|validite|valide)\b/.test(f) && !(exige && /\b(sst|ssiap|pse ?[12]?)\b/.test(f))) || l.some((x) => /recycl|a jour|valable|valide|renouvel/.test(x))) return "";
  const an = Math.max(0, ...l.flatMap((x) => (x.match(/\b20\d{2}\b/g) || []).map(Number)));
  return an && new Date().getFullYear() - an > v[1] ? `Daté de ${an} dans votre CV : si vous l'avez recyclé depuis, écrivez l'année du recyclage.` : "";
}

// « Infirmier D.E. », « le DE de masseur-kiné », « DU Kinésithérapie du sport » : en capitales, ce sont des diplômes.
const sigleDip = (s) => String(s).replace(/(?<![\p{Lu}]{3} )(?<=(?:\ble|\bun|\bton|\bvotre|\bson|[êe]tre|\p{L}{4,}) )D\.?E\b\.?(?! \p{Lu}{3})/gu, "diplôme d'État").replace(/(?<=(?:^|[-–:,(\/])\s?)DE (?=\p{Ll}{4,}|d['’]\p{Ll}{4}|de \p{Ll}{4})/gu, "diplôme d'État ").replace(/(?<=^|[:\s])(?:DU|D\.U\.|DIU) (?=\p{Lu}?\p{Ll}|d['’]|en )/gu, "diplôme universitaire ");
const NON_OBTENU = "Votre CV dit que ce diplôme n'a pas été obtenu.";
const DIP_PROPRE = /\b(titre|cap|bep|bac|bts|dut|but|licence|master|cqp|certificat|brevet)\b/;
const EXPERIENCE_VAUT = /,? ?\bou (alors )?[^.]{0,30}\bappris (le|ce|son|votre) metier\b.*$|\bou (plus de |au moins |minimum )?(\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|dix) ans\b.*$|\bou\b[^.]{0,30}\bexperience\b( (professionnelle|equivalente?|similaire|significative|comparable|reussie|confirmee|averee|solide|exigee?|requise?|obligatoire|souhaitee?|demandee?))*|\ba defaut\b[^.]*\bexperience\b( (professionnelle|equivalente?|similaire|significative|comparable))*/;
/** Diplôme : niveau, nom (DEAS, BTS SIO…) et spécialité, alternative par alternative (« CAP X ou Bac pro Y »). */
/** « Bachelor Administrateur systèmes et réseaux » s'écrit « Bachelor ASR » dans bien des CV. */
const initiales = (a) => { const m = a.replace(/^.*\b(bts|but|licence( pro\w*)?|bachelor|master|titre( pro\w*)?|bac pro|cap)\b/, "").split(/[^a-z0-9+]+/).filter((w) => w.length > 2 && !STOP.has(w) && !DIP_GENERIQUE.has(w)).map((w) => w[0]).join(""); return m.length >= 3 && m.length <= 5 ? [m] : []; };
const SIGLES_DIP = { __proto__: null, cg: "comptabilite gestion", cgo: "comptabilite gestion organisations", mco: "management commercial operationnel commerce", muc: "management unites commerciales commerce", ndrc: "negociation relation client commerce", nrc: "negociation relation client commerce", gpme: "gestion pme", sam: "support action manageriale assistant", ci: "commerce international", sio: "services informatiques", gea: "gestion entreprises administrations", tc: "techniques commercialisation commerce", gaco: "gestion administrative commerciale", mmi: "multimedia internet", hse: "hygiene securite environnement", gmp: "genie mecanique productique", gim: "genie industriel maintenance", geii: "genie electrique informatique industrielle", qlio: "qualite logistique", gtla: "gestion transports logistique", tpl: "transport logistique", ms: "maintenance systemes", mei: "maintenance equipements industriels", mspc: "maintenance systemes production", cprp: "conception processus realisation produits", crsa: "conception realisation systemes automatiques", melec: "metiers electricite", eleec: "electrotechnique electricite energie", assp: "accompagnement soins services personne", agora: "gestion administration assistance", ga: "gestion administration", sp3s: "sanitaire social", esf: "economie sociale familiale", mhr: "management hotellerie restauration", ciel: "informatique reseaux electronique", fed: "fluides energies domotique", tma: "menuisier agenceur", tisec: "installation systemes energetiques climatiques", mcad: "conseil" };
const EN_SIGLE = [[/\bdiplome de comptabilite et de gestion\b/, "dcg"], [/\bdiplome superieur de comptabilite et de gestion\b/, "dscg"], [/\bbrevet professionnel de la jeunesse\b/, "bpjeps"], [/\bagent de prevention et de securite\b/, "aps"]];
const enLettres = (t) => EN_SIGLE.reduce((s, [re, k]) => (re.test(s) ? s.replace(re, `$& ${k}`) : s), t).replace(/\b(bts|dut|but|bac pro|bachelor|licence pro\w*|titre pro\w*)( en)? ([a-z][a-z0-9]{1,4})\b/g, (m, a, b, s) => (SIGLES_DIP[s] ? `${m} ${SIGLES_DIP[s]}` : m));
function parDiplome(e, f, C, profil) {
  f = f.replace(/,? qu (il|elle) soit\b.*$/, "");
  const cv = sigleDip(C.cv.split("\n").filter((l) => !seulTitre(l.trim())).join("\n")), propres = new Set(C.lignes.filter((l) => !C.titres.has(l)).map((l) => fold(sigleDip(l))));
  const dip = (l) => DIPLOMES.some((d) => d.re.test(l)) || DIPLOME_NOMME.test(l) || /\b(diplome|titre|formation|certificat|concours|cap|bep|bpa?|btsa?|dts|dma|bma|capes|cqp|bepecaser|licence|master)\b/.test(l) || Object.values(NOMMES).some((re) => re.test(l)) || /\b(bafa|bafd|psc ?1|sst|ssiap)\b/.test(l);
  // « Terminale générale » : le bac se prépare, même si le mot n'y est pas.
  const lignes = cv.split("\n").map(fold).map((l) => (TERMINALE.test(l) && !/\bbac\b/.test(l) ? l + " bac" : l)).filter(dip), dites = [...propres].filter(dip);
  // « Je compte passer… » ne compte pas ; « en cours » compte comme en cours.
  const acquis = dites.filter((l) => !enCours(l) && (!TERMINALE.test(l) || /\b(obtenue?|mention|en poche)\b/.test(l))).join("\n"), tous = lignes.filter((l) => !/\bje (compte|souhaite|voudrais)|\bprojet\b|\bpas de diplome|^(rejoindre|integrer|trouver)\b/.test(l)).join("\n");
  const prefere = /^(.{0,60}\bbac ?\+ ?\d.{0,25}?)(?:,| \() ?(?:idealement|de preference|si possible|dans l ideal)\b.*$/.exec(f); if (prefere) f = prefere[1];
  // « un diplôme qui permet d'encadrer : CQP escalade, BPJEPS ou licence STAPS » : la liste dit les diplômes acceptés.
  const enListe = /^([^:]{10,110}?) ?: (.+)$/.exec(f); if (enListe && /\bdiplome/.test(enListe[1]) && !DIPLOMES.some((d) => d.re.test(enListe[1])) && (enListe[2].match(/\b(cqp|cap|bep|bac|bts|but|dut|licence|master|titre|bpjeps|dejeps|deust|staps)\b/g) || []).length > 1) f = enListe[2].replace(/,? et (la|le|une?|votre) (carte|permis|casier)\b.*$/, "").replace(/, (?=(cqp|cap|bep|bac|bts|but|dut|licence|master|titre|bpjeps|dejeps|deust)\b)/g, " ou ");
  const demande = f.replace(EXPERIENCE_VAUT, " "), xp = EXPERIENCE_VAUT.test(f), enCoursOk = /en cours (d obtention|de preparation|de formation|de validation)|\b(obtenue?|validee?) ou (en cours|en preparation|a venir|prepare)|\ben cours ou (deja )?(obtenu|valide)/.test(f) || (!OBTENU.test(f) && (PREPARE.test(f) || !!profil?.pourEtudiant));
  // « … de service social (DEASS), article L.411-1 du CASF » : l'abréviation répète le nom, l'article de loi n'est pas un diplôme.
  const sansLoi = String(e.texte).replace(/,?\s*\b(articles?|art\.|loi|d[ée]cret|arr[êe]t[ée])\s+(n°|[LRD]\.|du |\d).*$/iu, ""), repete = new Set([...sansLoi.matchAll(/\p{Ll}\s\(([A-Z]{2,7})\)/gu)].map((m) => fold(m[1])));
  const sigles = (sansLoi.match(MAJ) || []).map(fold).filter((s) => !repete.has(s) && !PAS_SIGLE.has(s) && !NOMMES[s] && !DIP_GENERIQUE.has(s) && !STOP.has(s) && !FORT.test(s) && !REMPLISSAGE.has(s) && s !== "h" && s !== "f");
  const equivalent = /\bequivalen/.test(f) && !xp, oblig = e.niveau === "obligatoire" && !equivalent;
  // « BTS SAM option RH, BUT GEA, licence pro » entre parenthèses : des exemples qui conviennent aussi.
  const exemples = [...demande.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split(/\s*,\s*|\s+ou\s+/)).filter((x) => (DIPLOMES.some((d) => d.re.test(x)) || DIPLOME_NOMME.test(x) || /^titre \w/.test(x)) && !/^ex\b/.test(x));
  const sansPar = demande.replace(/\([^)]*\)/g, " ").replace(/\bbac ?\+ ?(\d) ?(?:\/|a|ou) ?(?:bac ?)?\+? ?(\d)\b/g, "bac +$1");
  let alts = sansPar.split(/\s+ou\s+|\s*\/\s*(?=[a-z])|,\s+(?=(?:d un |du |de |d une |un |une |le |la )?(?:titre|cap|bep|bts|but|dut|licence|master|bac|de[a-z]{1,3}s?|dcg|dscg|dma|bma|dn made|bpjeps|dejeps|cqp|deust)\b)/).concat(exemples).map((a) => a.trim()).filter(Boolean);
  const info = alts.map((a) => {
    const niv = DIPLOMES.filter((d) => d.re.test(a)).map((d) => d.niveau);
    const noms = Object.entries(NOMMES).filter(([, re]) => re.test(a)).map(([k]) => k).concat(sigles.filter((s) => new RegExp(`\\b${s}\\b`).test(a)));
    const spec = noms.length ? [] : idees(a.replace(/\b(avec \d+ ans?|parce qu\w*|car|puisque)\b.*$/, "").split(" ").filter((w) => !DIP_GENERIQUE.has(w) && !/^bac/.test(w)).join(" ")).filter(([w]) => w.startsWith("=") || (/[a-z]{2}/.test(w) && !DIP_GENERIQUE.has(w)));
    return { a, req: niv.length ? Math.min(...niv) : 0, noms, spec };
  }).filter((x) => x.req || x.noms.length || x.spec.length);
  // « licence 3 ou master (banque, finance, gestion) » : les spécialités entre parenthèses, l'une suffit.
  { const m = /\(([^()]*,[^()]*)\)/.exec(demande), l = m && !DIPLOMES.some((d) => d.re.test(m[1])) && !DIPLOME_NOMME.test(m[1]) && !/\b(ex|type|comme|obligatoire|souhaite\w*|minimum)\b|\d/.test(m[1]) ? idees(m[1]).filter(([w]) => !DIP_GENERIQUE.has(w)).flat() : []; if (l.length > 1) for (const x of info) if (!x.spec.length && !x.noms.length && x.req) x.spec = [l]; }
  // « CAP ou BEP maçonnerie » : la spécialité de la dernière alternative vaut pour les autres.
  const derniere = info[info.length - 1 - exemples.length] || info[info.length - 1];
  for (const x of info) if (!x.spec.length && !x.noms.length && derniere?.spec.length) x.spec = derniere.spec;
  // « Formation supérieure en finance (Bac +5 : DSCG, master) » : la parenthèse donne le niveau.
  const nivPar = exemples.flatMap((x) => DIPLOMES.filter((d) => d.re.test(x)).map((d) => d.niveau)), nivEx = nivPar.length ? Math.min(...nivPar) : /\bformation superieure\b/.test(f) ? 5 : 99;
  if (nivEx < 99 && info[0] && !info.some((x, i) => i < info.length - exemples.length && (x.req || x.noms.length))) info[0].req = nivEx;
  info.forEach((x, i) => { if (!x.spec.length && !x.noms.length && x.req) { const y = [...info.slice(0, i)].reverse().find((z) => z.spec.length); if (y) x.spec = y.spec; } });
  // « Bac pro ou BTS froid et climatisation, ou CAP avec 5 ans de pratique » : la spécialité dite au milieu vaut pour tous.
  info.forEach((x, i) => { if (!x.spec.length && !x.noms.length && x.req) { const y = info.slice(i + 1).find((z) => z.spec.length); if (y) x.spec = y.spec; } });
  // « Bac +2 commerce ou logistique » : le niveau dit une fois vaut pour les autres spécialités. Un titre a son propre niveau.
  info.forEach((x, i) => { if (i && !x.req && !x.noms.length && !/\b(titre|cqp)\b|diplome d etat/.test(x.a)) x.req = info[i - 1].req; });
  // Aucun diplôme, mais l'offre accepte l'expérience : elle se compte dans le même domaine.
  const parXp = () => {
    if (!xp) return null;
    const domaine = info.flatMap((x) => x.spec).filter((g, i, l) => l.findIndex((h) => h[0] === g[0]) === i), m = /a defaut\b.*|\bou\b[^.]*experience.*|\b(\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|dix) ans\b.*/.exec(f)?.[0] || "", meme = /\b(poste|metier|fonction|emploi)s? (equivalent|similaire|identique|comparable)|\bdans le metier\b/.test(m), valent = /ans (?:de |d )(.{4,50}?) (?:valent|vaut|remplacent?|suffisent|font l affaire)\b/.exec(m)?.[1];
    const ans = Number(/(\d{1,2}) ans/.exec(m.replace(/\b(une?|deux|trois|quatre|cinq|six|sept|huit|dix)(?= ans?\b)/g, (x) => NOMBRES[x]))?.[1] || 0), dans = /\b(aupres|dans|en|comme|avec) (de |d |des |du |le |la |les |l )?(.+)/.exec(m.replace(/en (equipe|cours)/, ""))?.[3].replace(/\b(accueil) (du|de) (public|clientele)\b/, "$1");
    const l = valent && idees(valent).length ? idees(valent) : meme && metierOffre(profil, 2).length ? metierOffre(profil, 2) : dans && idees(dans).length ? idees(dans) : domaine.length ? domaine : idees(profil?.intitule || "").slice(0, 3), n = anneesDans(l, C, /poste sans intitule/.test(fold(profil?.intitule)) ? "" : "!" + fold(profil?.intitule));
    return n.fort >= (ans || 2) ? { niv: 2, termes: l.flat(), note: `L'offre accepte l'expérience à la place du diplôme : environ ${dire(n.fort)} dans ce domaine d'après vos dates.` } : n.fort > 0 ? { niv: 1, termes: l.flat(), note: `L'offre accepte l'expérience à la place du diplôme, mais vos dates n'en montrent qu'environ ${dire(n.fort)}.` } : null;
  };
  if (!info.length) {
    const ok = niveauDe_(acquis) > 0 || /\b(diplome|titre professionnel)\b/.test(acquis);
    return ok ? { niv: 2, termes: ["diplom"] } : parXp() || { niv: 0, termes: ["diplom"] };
  }
  const reNom = (k) => NOMMES[k] || new RegExp(`\\b${k}\\b${SIGLES_DIP[k] ? "|" + SIGLES_DIP[k].split(" ").slice(0, 3).join("\\w*\\b.{0,12}\\b") : ""}`);
  const juge = (x, txt) => {
    txt = enLettres(txt);
    const lvl = !x.req || niveauDe_(txt) >= x.req, nom = x.noms.every((k) => reNom(k).test(txt)), s = enrichir(txt);
    // « Master en droit social » : un master en droit des affaires n'est qu'une partie de la réponse.
    const touche = x.spec.filter((g) => g.some((w) => s.has(w))).length, deux = x.spec.length === 2 && /\b(droit|genie) |\b(secreta\w*|assistante?s?) (medica|dentaire|juridi|veterinaire|sociale?\b|medico)|\bhistoire (de l |des |du )|\bcommerce d(es?|u) /.test(x.a), spec = !x.spec.length || (deux ? touche === 2 : touche > 0 && (x.spec.length < 3 || !/\btitre\b/.test(x.a) || touche >= x.spec.length / 2)) || initiales(x.a).some((k) => new RegExp(`\\b${k}\\b`).test(txt));
    return { lvl, nom, spec, demi: lvl && nom && deux && touche === 1, ok: lvl && nom && spec, proche: x.req && niveauDe_(txt) === x.req - 1 };
  };
  // « Diplôme d'État d'ambulancier » : une formation d'auxiliaire ambulancier n'est pas ce diplôme.
  const etatDit = /diplome\w* d etat/.test(demande), prouve = C.lignes.filter((o) => { const l = fold(sigleDip(o)); return dip(l) && !enCours(l) && ((/dipl[oô]me|dipl[oô]m[eé]e?s? d['’ ][EÉ]tat/i.test(o) || /\bD\.?E\b/.test(o)) && !/coll[eè]gue/i.test(o) || /\b(ifsi|ifas|ide|titulaire|deas|dei|deaes|deap|dees|deeje|deme|deavs|dejeps|dea)\b/.test(l)); }).map(fold).join("\n");
  const suivis = tous.split("\n").filter((l) => !ARRETE.test(l)).join("\n");
  let best = { niv: 0, termes: [], note: "" };
  // « Master 1, master 2 ou année de césure » : l'année de césure est l'une des réponses attendues.
  if (/\bcesure\b/.test(f)) { const l = C.lignes.find((o) => /\bcesure\b/.test(fold(o)) && !ARRETE.test(fold(o))); if (l) return { niv: 2, termes: ["cesure"], note: "", ligne: l }; }
  for (const x of info) {
    // « Titre professionnel… ou diplôme d'État… » : l'exigence d'un diplôme d'État ne vaut que pour l'alternative qui le dit.
    const etat = etatDit && (/diplome\w* d etat/.test(x.a) || !DIP_PROPRE.test(x.a)), j = juge(x, etat && !x.noms.length ? prouve : acquis), termes = x.noms.length ? x.noms : x.spec.length ? x.spec.flat() : ["diplom"];
    let niv, note = "";
    const lignesDip = acquis.split("\n"), avecSpec = x.spec.length && x.req ? lignesDip.filter((l) => juge(x, l).spec) : [], memeLigne = !avecSpec.length || avecSpec.some((l) => !niveauDe_(l) || niveauDe_(l) >= x.req);
    if (j.ok && memeLigne && profil?.pourEtudiant && PREPARE.test(f) && !OBTENU.test(f) && x.req && niveauDe_(acquis) === x.req && !juge(x, suivis.split("\n").filter((l) => enCours(l)).join("\n")).ok && lignesDip.some((l) => juge(x, l).ok && (finie(l) || anneeFinie(l) || /\bobtenu/.test(l)))) { niv = 1; note = "Votre CV montre ce diplôme déjà terminé, alors que l'offre cherche quelqu'un qui le prépare : dites ce que vous préparez maintenant."; }
    else if (j.ok && memeLigne) niv = 2;
    else if (j.ok) { niv = 1; note = "Le niveau y est, mais pas dans la spécialité demandée."; }
    else if (juge(x, etat && !x.noms.length ? tous.split("\n").filter((l) => enCours(l)).join("\n") : tous).ok && !(PREPARE.test(f) && !OBTENU.test(f) && !juge(x, suivis).ok)) { const suivi = enCoursOk && juge(x, suivis).ok; niv = suivi ? 2 : 1; note = suivi ? "Votre CV dit que vous le préparez : c'est ce que cette offre demande." : tous.split("\n").some((l) => /\bnon (obtenu|valide|termine|acheve|poursuivi)|\bpas (obtenu|valide|termine)|\babandon/.test(l) && juge(x, l).ok) ? NON_OBTENU : /\bniveau (bac|bts|cap|bep|bp|brevet pro\w*|licence|dut|master)\b/.test(tous) ? "Le CV ne dit pas ce diplôme obtenu." : suivis.split("\n").some((l) => pasEncore(l) && juge(x, l).ok) ? `Le CV indique ce diplôme en cours, avec une fin en ${new Date().getFullYear()} : s'il est déjà obtenu, écrivez-le.` : "Le CV indique ce diplôme en cours : il n'est pas encore obtenu."; }
    // « CAP maçonnerie » apprécié, « Titre professionnel Maçon » dans le CV : le même métier, au même niveau.
    else if (x.req === 3 && !x.noms.length && x.spec.length && lignesDip.some((l) => /\btitre pro\w*\b/.test(l) && juge(x, l).spec)) { niv = oblig ? 1 : 2; note = "Votre CV montre un titre professionnel du même métier : dites-le à côté du diplôme demandé."; }
    else if (j.demi) { niv = 1; note = "Le niveau y est et la spécialité est proche, mais pas exactement celle demandée."; }
    else if (x.req && j.lvl && !x.noms.length && x.spec.length) { niv = oblig || (x.req <= 4 && /\b(cap|bep|bac pro|bp|cqp|bma)\b/.test(x.a)) ? 0 : 1; note = "Le niveau y est, mais pas dans la spécialité demandée."; } // un CAP d'un autre métier ne remplace pas ce CAP ; un bac +2 garde sa valeur de niveau
    else if (j.lvl && equivalent) { niv = 0; note = "Le niveau y est, mais pas dans la spécialité demandée."; }
    else if (j.proche && j.nom && j.spec && e.niveau !== "obligatoire" && x.spec.length) niv = 1;
    else { niv = 0; if (etat && !x.noms.length && juge(x, acquis).ok) note = "Votre CV montre une formation proche, mais pas le diplôme d'État demandé."; else if (j.lvl && x.noms.length) note = "Le CV montre un diplôme de ce niveau, mais pas celui demandé."; }
    // « Vous préparez un BTS » : le CV qui dit vouloir ce diplôme répond à moitié ; un bac seul ne dit rien, on le signale.
    if (!niv && enCoursOk && (PREPARE.test(f) || !oblig)) {
      const vise = C.cv.split("\n").map(fold).find((l) => /\b(objectif|projet|rejoindre|integrer|recherch\w*|cherch\w*|voudrais|souhait\w*|veux|aimerais)\b/.test(l) && (!x.req || niveauDe_(l) === x.req || (!niveauDe_(l) && /\balternance\b/.test(l))) && (!x.spec.length || vues(x.spec, enrichir(l))) && x.noms.every((k) => reNom(k).test(l)));
      if (vise) { niv = 1; note = "Votre CV dit que vous visez ce diplôme : ajoutez l'école et l'inscription dès qu'elles sont faites."; }
      else if (x.req >= 5 && niveauDe_(tous) >= Math.max(4, x.req - (/\b(but|licence)\b/.test(x.a) ? 2 : 1))) note = "Votre niveau permet de préparer ce diplôme, mais le CV ne dit pas que vous y êtes inscrit : ajoutez-le si c'est le cas.";
    }
    if (niv > best.niv || (!best.note && note && niv === best.niv)) best = { niv, termes, note, ligne: niv ? (j.ok && C.lignes.find((o) => { const l = fold(o); return dip(l) && !enCours(l) && juge(x, l).ok; })) || C.lignes.find((o) => { const l = fold(o); return dip(l) && juge(x, l).ok; }) || C.lignes.find((o) => { const l = fold(o); return x.req && dip(l) && niveauDe_(l) >= x.req; }) : null, enCours: niv === 1 && !j.ok && (note === NON_OBTENU || note.startsWith("Le CV indique ce diplôme en cours")) };
  }
  if (best.niv < 2) { const x = parXp(); if (x && x.niv > best.niv) return x; }
  const nivCV = niveauDe_(acquis);
  if (best.niv && !best.ligne && !best.note.startsWith("L'offre accepte")) best.ligne = C.lignes.find((o) => { const l = fold(o); return dip(l) && nivCV && niveauDe_(l) === nivCV; }) || C.lignes.find((o) => dip(fold(o)) && !NIE.test(fold(o))) || null;
  if (!best.note) best.note = best.niv === 2 && best.ligne ? "" : nivCV ? `Niveau lu dans votre CV : ${DIPLOMES.find((d) => d.niveau === nivCV)?.nom}.` : best.niv ? "" : "Aucun diplôme reconnu dans le CV.";
  return best;
}

const dire = (ans) => ans < 1 ? `${Math.max(1, Math.round(ans * 12))} mois` : `${Math.round(ans * 10) / 10} an${ans >= 2 ? "s" : ""}`.replace(".", ",");
// « Responsable comptable » : avoir été comptable, c'est voisin, pas encore responsable.
const CHEF = [stem("responsable"), stem("chef"), stem("directeur")];
/** Années passées dans un domaine : « fort » quand la période en parle vraiment, « voisin » quand elle n'en partage qu'un mot. */
function anneesDans(l, C, titre = "") {
  const seuil = l.length <= 2 ? 1 : 0.5, partout = l.length > 1 && vues(l, C.sCV) === l.length;
  // « Développement JavaScript » : la période dit développeur, la rubrique Compétences dit JavaScript.
  const part = C.sens.map((s) => { const n = l.length ? vues(l, s) / l.length : 0; return n >= 0.5 && partout && vues([l[0]], s) ? 1 : n; });
  // Années « de métier » : l'intitulé de la période doit le dire (« ! » : on écarte seulement la vente et l'encadrement). Vendre en boulangerie ou poser un joint d'étanchéité, c'est voisin.
  if (titre) C.blocs.forEach((b, i) => { if (part[i] >= seuil && ((titre[0] !== "!" && b.tete.size && !vues(l, b.tete)) || (b.tete.has("vente") && !/vend|vente|commerc/.test(titre)) || (b.tete.size && CHEF.some((w) => l.some((g) => g.includes(w))) && !CHEF.some((w) => b.tete.has(w))))) part[i] = seuil * 0.8; });
  const fort = annees(C.blocs, (b) => part[C.blocs.indexOf(b)] >= seuil), voisin = annees(C.blocs, (b) => part[C.blocs.indexOf(b)] > 0);
  // Une durée affirmée (« 8 ans auprès des anciens ») vaut quand les dates ne disent rien de plus.
  return { fort, voisin, n: part.filter((x) => x >= seuil).length };
}
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10 };
const AU_CONTACT = /accueil|vendeu|serveu|\bvente|caisse|guichet/, PUBLIC = /\b(?:au |en |le |de )contact (?:avec le |avec du |du |de |des )?(?:grand )?public\b|\baccueil (?:du |de |des )?public/, CLIENTS = /\b(?:au |en |le |de )contact (?:avec le |avec du |du |de |des )?(?:grand )?public\b|\b(relations?|contacts?|service|accueil) (avec )?(la |les |des |du |de )?client\w*|\bexperience (d |en |dans l |de l )accueil\b|\baccueil (du |de )?(public|clientele)/;
const LIEU_DU_METIER = /\b(?:ans?|annees?|mois|experience|saisons?) (?:de |d |en |dans |au |a )?(?:la |l |le |une? |un )?(?:boutique|magasin|atelier|salon|garage|fournil|chantier|terrain|comptoir|rayon|institut|spa|officine)s?\b(?! (?:de|d|du|des)\b)/;
/** « Magasin d'optique » et « opticien », « salon de coiffure » et « coiffeur » : le lieu porte le nom du métier. */
const lieuDuMetier = (f, l) => { const x = /\b(?:boutique|magasin|atelier|salon|institut|rayon|commerce) (?:de |d |du |des )(\w{5,})/.exec(f)?.[1]; return !!x && l.flat().some((w) => { const k = Math.min(w.length, x.length, 5); return k >= 4 && w.slice(0, k === 5 && !/^(?:opti|vent)/.test(w) ? 5 : 4) === x.slice(0, k === 5 && !/^(?:opti|vent)/.test(w) ? 5 : 4); }); };
// Un « établissement recevant du public », dit par son nom : la personne qui y a surveillé ne pense pas toujours à écrire « ERP ».
const ERP = /\b(erp|etablissements? recevant du public)\b/, UN_ERP = /\b(centres? commercia\w+|galeries? marchandes?|hypermarches?|supermarches?|hopita\w+|chu\b|cliniques?|musees?|stades?|theatres?|cinemas?|salles? de (?:spectacle|concert)s?|parcs? (?:des )?expositions?|universites?|mairies?|gares?|aeroports?|hotels?|magasins?|casinos?|bibliotheques?|mediatheques?)\b/, SURVEILLE = /\b(securite|surveillance|rondes?|ssiap|incendie|filtrage|vigile|gardien\w*|videosurveillance)\b/;
/** Expérience demandée : la durée se compte sur les périodes du CV qui parlent du même domaine. */
function parExperience(e, brut, C, profil) {
  brut = brut.replace(/^(?:vous avez |tu as |avoir )?(?:deja )?passe (?=(?:au moins |plus de |minimum )?(?:\d+|une?|deux|trois|quatre|cinq|six|dix) (?:ans?|annees?|mois)\b)/, "").replace(/,? mais (?:nous|on) (?:etudi|accept|regard|consider|accueill|form)\w*\b.*$/, "").replace(/\bmini\b/g, "minimum").replace(/\b(derriere (?:le |un )?(?:fauteuil|comptoir|billot|volant|bar|fourneaux?)|au fourneau|en poste)\b/g, "metier").replace(/,? (?:alternance|stages?)(?: et (?:alternance|stages?))? (?:non |pas )?comprise?s?\b/g, " ").replace(/\b(?:un |des |de |du )?publics? (?:fragil\w*|dependants?|vulnerables?)/g, " personnes agees ou handicap ou malades ou precarite").replace(/\bpublics? (?=en situation|fragil|specifique|adulte|jeune|scolaire|handicap|en difficulte)/g, " ").replace(/\ben situation d(?:e )?/g, " ").replace(/\b(?:un|le|du|votre) service(?= \w)/g, " ");
  const f = brut.replace(/^(.{20,}?) ?: (?:on|nous|le|la|les|il|elle|c est|car|sinon|ici|chez)\b.*$/, "$1").replace(/\bune saison( complete| entiere)?\b/g, "2 mois d experience").replace(/,? ?(\b(apres|mais|et|sinon) )?,? ?\bsi (t|tu|vous|on|motive)\b.*\b(discute\w*|parle\w*|pourquoi pas|voir|regarde\w*)\b.*$/, "").replace(/\b(\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|dix) (?:campagnes|saisons|hivers|rentrees)\b(?: completes?| pleines?)?/g, "$1 ans d experience").replace(/(\d)\s*\+\s*(?=ans?\b|annees?\b)/g, "$1 ").replace(/\b(une?|deux|trois|quatre|cinq|six|sept|huit|dix)(?= (ans?|annees?)\b)/g, (x) => NOMBRES[x]).replace(/\(\s*(\d)/g, " $1");
  // « 3 ans d'expérience », « expérience de 6 mois minimum », « au moins 1 an » ; pas « enfants de 3 à 6 ans ».
  brut = brut.replace(/^(.{20,}?) ?: (?:on|nous|le|la|les|il|elle|c est|car|sinon|ici|chez)\b.*$/, "$1");
  if (/debutant\w*\W+s abstenir/.test(brut)) return parExperience(e, "experience", C, profil);
  const m = f.match(/(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\s*(?:minimum\s*|au moins\s*)?(?:d\s*|de\s*|en\s*)?(experience|pratique|anciennete|metier|bouteille|terrain|vente|conduite|atelier|chantier|cuisine|route|scene|plateau|labo\w*|salle)/)
    || f.match(/experience\b((?:\s+\S+){0,5}?)\s+(?:de|d au moins|minimum de|d)\s+(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\b/)
    || f.match(/experience\b((?:\s+[a-z]+){0,2}?)\s*[: ]\s*(\d{1,2})\s*(?:a\s*\d{1,2}\s*)?(ans?|annees?|mois)\b/)
    || f.match(/\b(?:au moins|minimum|minimum de)\s+(\d{1,2})\s*(ans?|annees?|mois)\b|(\d{1,2})\s*(ans?|annees?|mois)\s+(?:minimum|au moins|et plus|reussis?)\b/)
    // « 3 ans de PHP minimum », « 2 ans en EHPAD » : le nombre d'années, puis le domaine.
    || f.match(/^(?:au moins |minimum )?(\d{1,2})\s*(ans?|annees?|mois) (?:de|d|en|dans|sur)\b(?! (?:moins|plus|formation|validite|recul))/);
  const chiffre = m && !(m[0].startsWith("experience") && /enfant|age|jeune|eleve/.test(m[1]));
  const [nb, unite] = !chiffre ? [0, ""] : m[0].startsWith("experience") ? [m[2], m[3]] : m[1] ? [m[1], m[2]] : [m[3], m[4]];
  const req = Number(nb) / (unite === "mois" ? 12 : 1);
  // Le domaine : ce qui suit « expérience en… », sans la précision ni la durée ; à défaut, le métier de l'offre.
  const net = f.replace(/,? dont (un|une) (passage|partie|periode|experience|annee)\b.*$/, "").replace(/\b(en gros|quelqu ?u?n (de|qui a|qui)|il nous faut)\b/g, " ").replace(PRECISION, "").replace(/\b(apres|post|hors|depuis) (le |la |l |votre |ton |un )?(cap|bep|bac|bts|diplome|formation|apprentissage|alternance|etudes)\b(?: \w+$)?/g, " ").replace(/\b\d+ ?(a \d+ )?(ans?|annees?|mois)?\b/g, " ").replace(/\b(domaines?|secteurs?|metiers?|postes?|confirme\w*|alternances?|stages?|comprise?s?|inclus\w*|deja|vous|tu|sur (un |le |ce )?(poste|metier) \w+|jour|cette|appreci\w*|forme\w*|debutants?|bienvenus?|travaille\w*|bosse\w*|exerce\w*|tenu|occupe\w*|saisons?|moins|plus|pendant|reussie?|jobs?|quel\w* que soit|en tant qu\w*|affichez|affiches|presentez|cumulez|totalisez|detenez)\b/g, " ").replace(new RegExp(FORT.source, "g"), " ").replace(new RegExp(ATOUT.source, "g"), " ");
  const apres = /\bexperience\w*(?: \w+)?\s+(?:en|dans|aupres|de|d|du|des|comme|sur|avec|au|a)\b\s*(.*)$/.exec(net)?.[1].split(/[,;:.(]/)[0];
  const lister = (s) => s.split(/\s+ou\s+/).map((x) => idees(x)).filter((l) => l.length);
  let alts = apres ? lister(apres) : []; if (!alts.length) alts = lister(net.replace(/\([^)]*\)/g, " "));
  // « un public fragilisé (handicap, protection de l'enfance, CHRS) » : chaque exemple convient.
  const listes = [...net.matchAll(/\(([^)]*,[^)]*)\)/g)].flatMap((x) => x[1].split(/\s*,\s*|\s+ou\s+/)).filter((x) => /[a-z]{3}/.test(x) && x.split(" ").length <= 4).map((x) => idees(x)).filter((l) => l.length);
  if (alts.length) alts = alts.concat(listes);
  // « 3 ans de métier minimum, je peux pas être derrière » : le métier de l'offre, rien d'autre.
  if (/\b\d+ ans? (minimum )?(de |d |en )?(metier|bouteille|terrain|pratique|atelier|chantier|route|scene|plateau)\b(?! (de|d|en|dans|comme|du|des)\b)|\b(?:ans?|annees?) (?:minimum |au moins )?dans (?:le |la |ce )(?:metier|profession|partie)\b/.test(f)) alts = [];
  const metier = !alts.length; if (metier) { const l = idees((profil?.intitule || "").split(/\s[|·–—-]\s|,/)[0]).slice(0, 3); if (l.length && !/poste sans intitule/.test(fold(profil?.intitule))) alts = l.length > 1 && !TITRE_VIDE.has(l[0][0]) && !PASSE_PARTOUT.has(l[0][0]) && !/^(vente|commer|aide|projet|cadre|profes|encadr|ouvrie)/.test(l[0][0]) ? [l, [l[0]]] : [l]; }
  // « … sur un poste similaire en hôtellerie » : le métier de l'offre, où qu'il ait été exercé.
  if (!metier && /\b(postes?|fonctions?|metiers?) (similaires?|equivalente?s?|identiques?|comparables?)\b/.test(brut)) { const l = idees((profil?.intitule || "").split(/\s[|·–—-]\s|,/)[0]).slice(0, 2); if (l.length && !/poste sans intitule/.test(fold(profil?.intitule))) alts.push(l); }
  // « Deux ans de boutique derrière toi », pour une place de fleuriste : la boutique, c'est là que le métier s'exerce.
  if (!metier) { const l = metierOffre(profil, 2); if (l.length && (LIEU_DU_METIER.test(f) || lieuDuMetier(f, l)) && !/poste sans intitule/.test(fold(profil?.intitule))) alts.push(l); }
  const total = Math.max(annees(C.blocs), 0), termes = alts.flat(2);
  const juge = (ans) => ans >= req - 0.1 ? 2 : ans >= Math.min(req / 3, 0.45) && ans > 0 ? 1 : 0;
  if (!C.blocs.length) {
    if (C.dit && alts.some((l) => vues(l, C.sCV) / l.length >= 0.5)) return { niv: juge(C.dit), termes, note: `Votre CV annonce ${C.dit} ans, sans dates : ajoutez-les, un recruteur les cherche.` };
    return chiffre ? { niv: 1, termes, note: "Le CV n'a pas de périodes datées : impossible de compter les années." } : null;
  }
  // Le métier n'est nommé nulle part : on ne sait pas si ces années sont les bonnes.
  if (!alts.length && chiffre && /\b(?:metier|profession)\b/.test(f)) return { niv: Math.min(juge(total), 1), termes, note: `Environ ${dire(total)} d'après les dates de votre CV. L'offre ne nomme pas le métier : vérifiez que ces années comptent.` };
  if (!alts.length) return chiffre ? { niv: juge(total), termes, note: `Environ ${dire(total)} d'après les dates de votre CV.` } : null;
  let r = null;
  for (const l of alts) {
    const d = anneesDans(l, C, metier ? fold(profil?.intitule) : ""); let x;
    // « Cheffe de projet SI, 11 ans d'expérience » : l'affirmation compte si les dates du CV la rendent possible.
    const affirme = Math.min(Math.max(0, ...C.ansDits.filter((a) => vues(l, a.sens) / l.length >= 0.6).map((a) => a.n)), total + 1); if (affirme > d.fort) { d.fort = affirme; d.n ||= 1; }
    if (d.fort > 0 || d.n) { const ans = Math.max(d.fort, C.dit && vues(l, C.sCV) / l.length >= 0.6 ? Math.min(C.dit, d.fort + 3) : 0); x = chiffre ? { niv: juge(ans), note: `Environ ${dire(ans)} dans ce domaine d'après les dates de votre CV.` } : { niv: 2, note: d.fort >= 0.5 ? `Environ ${dire(d.fort)} dans ce domaine d'après les dates de votre CV.` : "" }; }
    else if (d.voisin > 0) x = { niv: chiffre ? Math.min(juge(d.voisin), 1) : 1, note: `Environ ${dire(d.voisin)} dans un domaine voisin, pas exactement celui demandé.` };
    else if (vues(l, C.sCV) / l.length >= 0.5) x = { niv: 1, note: "Le domaine apparaît dans le CV, mais sans période datée." };
    else x = { niv: 0, note: total ? `Environ ${dire(total)} d'expérience d'après les dates, mais pas dans le domaine demandé.` : "" };
    // Une activité de quelques semaines ne vaut « une expérience » que si l'offre parle d'une première expérience.
    if (!chiffre && x.niv === 2 && d.fort < 0.4 && !/premiere|stage|benevol|alternance|\bmeme (le temps|un|une|courte|breve|petite|quelques)\b|job d ete/.test(f)) x = { niv: 1, note: `Environ ${dire(d.fort)} dans ce domaine d'après les dates : c'est court, précisez ce que vous y avez fait.` };
    if (!r || x.niv > r.niv) r = x;
  }
  // « Expérience en relation client » : vendre, servir ou accueillir met au contact de clients, même si le CV ne le dit pas.
  if (r.niv === 0 && !metier && CLIENTS.test(net)) {
    const ans = annees(C.blocs, (b) => AU_CONTACT.test(fold(b.texte)));
    if (ans > 0 && PUBLIC.test(net)) return { niv: chiffre ? juge(ans) : ans < 0.15 ? 1 : 2, termes: [], re: [AU_CONTACT], vecu: true, note: `Environ ${dire(ans)} au contact du public d'après les dates de votre CV.` };
    if (ans > 0) return { niv: chiffre ? Math.min(juge(ans), 1) : 1, termes: [], re: [AU_CONTACT], vecu: true, note: `Environ ${dire(ans)} au contact de clients d'après vos dates, mais le CV ne parle pas de relation client : dites-le.` };
  }
  if (r.niv === 0 && ERP.test(f)) { const ans = annees(C.blocs, (b) => { const t = fold(b.texte); return UN_ERP.test(t) && SURVEILLE.test(t); }); if (ans > 0) return { niv: 1, termes: [], re: [UN_ERP], vecu: true, note: `Environ ${dire(ans)} dans un lieu ouvert au public d'après vos dates : c'est un ERP, écrivez le mot.` }; }
  // Bon métier, autre environnement (« en cabinet » alors que la personne a fait de la comptabilité en entreprise).
  if (r.niv === 0 && !metier && chiffre) { const d = anneesDans(metierOffre(profil, 1), C); if (d.fort > 0) r = { niv: 1, note: `Environ ${dire(d.fort)} dans ce métier, mais votre CV ne montre pas ce domaine précis.` }; }
  // « Un peu de PHP » dans une période de quatre ans n'en fait pas quatre ans de PHP.
  if (chiffre && r.niv === 2 && !metier && alts.length && alts.every((l) => vues(l, C.surs) < l.length && vues(l, C.sCV) === l.length)) r = { ...r, niv: 1, note: "Votre CV parle de notions ou de bases dans ce domaine : dites ce que vous savez vraiment faire." };
  return { ...r, termes };
}

function parLangue(f, C) {
  // « des échanges avec un fournisseur néerlandais » : la nationalité d'un partenaire n'est pas une langue demandée.
  f = f.replace(new RegExp(`\\b((?:fournisseurs?|clients?|clientele|filiales?|partenaires?|collegues?|equipes?|usines?|siege|marches?|groupe|societe|bureau|site|actionnaire)(?: \\w+)?) (?:${LANGUES.join("|")})e?s?\\b`, "g"), "$1");
  const lignes = C.lignes.map((l) => l.replace(new RegExp(`(${LANGUES.join("|")}|français)\\s*[,(:–-]\\s*(?:niveau\\s+)?(?=(?:notions?(?! (?:de|d['’]|en))|courant|bilingue|maternel|scolaire|débutant|intermédiaire|professionnel|technique|[ABC][12])\\b)`, "giu"), "$1 ")).flatMap((l) => l.split(/\s*[,;|•·/]\s*|\)\s+|\.\s+/)).map(fold).map((y) => y.replace(/\bnative or bilingual\b/, "bilingue").replace(/\bfull professional\b/, "courant").replace(/\bprofessional working\b/, "professionnel").replace(/\blimited working\b|\belementary\b/, "notions")), l = LANGUES.filter((x) => aLangue(f, x));
  if (FRANCAIS.test(f)) l.push("francais");
  // « TOEIC 940 », « Cambridge Advanced » : un certificat dit la langue et le niveau, même sans le mot « anglais ».
  const toeic = Number(/\btoeic\b\D{0,25}(\d{3})\b/.exec(C.tcv)?.[1] || /\b(\d{3})\b.{0,12}\btoeic\b/.exec(C.tcv)?.[1] || 0), certif = { anglais: toeic ? (toeic >= 785 ? 3 : toeic >= 550 ? 2 : 1) : /\b(cambridge|first certificate|toefl|ielts|linguaskill|bulats)\b|\b(anglais|english|certificat\w*)\b[^\n]{0,25}\b(cae|cpe|fce)\b|\b(cae|cpe|fce)\b[^\n]{0,15}\b(anglais|english|[bc][12])\b/.test(C.tcv) ? 3 : 0, espagnol: /\bdele\b/.test(C.tcv) ? 3 : 0, allemand: /\bgoethe\b/.test(C.tcv) ? 3 : 0 };
  const PAYS = { anglais: /\b(londres|dublin|edimbourg|manchester|new york|sydney|melbourne|toronto|angleterre|royaume.uni|irlande|ecosse|australie|etats.unis|nouvelle.zelande|working holiday)\b/, espagnol: /\b(madrid|barcelone|seville|valence \(espagne|espagne|mexique|argentine|chili|colombie)\b/, allemand: /\b(berlin|munich|hambourg|vienne \(autriche|allemagne|autriche)\b/, italien: /\b(rome|milan|turin|florence \(|italie)\b/, portugais: /\b(lisbonne|porto|portugal|bresil)\b/ };
  const un = (x) => {
    if (certif[x] && !lignes.some((y) => aLangue(y, x))) { const fort = /\b(courant|bilingue|c1|c2|b2|professionnel)\b/.test(f); return { niv: certif[x] === 3 || !fort ? 2 : 1, note: "Votre CV cite un certificat de langue : écrivez aussi le niveau (B2, C1…)." }; }
    if (PAYS[x] && !lignes.some((y) => aLangue(y, x))) { const o = C.lignes.map(fold).find((y) => PAYS[x].test(y) && /\b(ans?|mois|annees?|semestre|erasmus|sejour|working)\b|(19|20)\d\d/.test(y)); if (o) return { niv: 1, note: "Votre CV parle d'un séjour dans un pays où l'on parle cette langue : écrivez votre niveau si vous la parlez." }; }
    const brute = C.lignes.map(fold).find((y) => aLangue(y, x)), ligne = lignes.find((y) => aLangue(y, x) && /[abc][12]\b|courant|bilingue|maternel|notion|scolaire|lu\b|parle|technique|professionnel|toeic|conversation/.test(y)) || lignes.find((y) => aLangue(y, x)) || brute;
    // « Votre français écrit est impeccable » : un CV écrit en français ne suffit pas à le prouver, un métier de l'écrit si.
    if (x === "francais" && /impeccable|irreprochable|parfait\w*|sans faute|qualite de (la |votre )?plume|excellent/.test(f) && !/redact|redig|journalis|edition|editorial|relecture|correct(eur|rice)|voltaire|lettres/.test(C.tcv)) return { niv: 1, note: "Votre CV est en français, mais rien n'y montre la qualité de votre écrit : citez des textes que vous avez écrits." };
    if (x === "francais" && (!ligne || !/\b(a1|a2|debutant|notions?)\b/.test(ligne))) return { niv: 2, note: ligne ? "" : "Votre CV est écrit en français." };
    if (!ligne) return { niv: 0 };
    const faible = /\b(scolaire|notions?|debutant|bases?|a1|a2|debrouille|niveau (college|lycee|bac))\b/.test(ligne) && !/\b(notions?|scolaire|bases?|un peu|quelques mots)\b/.test(f) || /\bb1\b/.test(ligne) && !/\b(notions?|scolaire|bases?|technique|lire|lecture|b1|un peu|un plus|un atout|apprecie\w*|bienvenue?)\b/.test(f);
    const exige = /\b(courant|bilingue|c1|c2|b2|professionnel)\b/.test(f) && !/\b(courant|bilingue|c1|c2|b2|toeic|toefl|ielts|professionnel|maternel\w*|natif|native|quotidien\w*|tous les jours|chaque jour|sans (y penser|effort|accent)|(mere|pere|famille|parents?) (anglais|irlandais|americain|espagnol|allemand|italien|portugais)\w*|(ans?|mois|annees?) (a l etranger|en (angleterre|irlande|australie|allemagne|espagne|italie)|a (londres|dublin|new york|sydney|madrid|berlin)))\b/.test(ligne), sansNiveau = exige && !faible && !/\b([ab][12]|scolaire|notions?|debutant|bases?|intermediaire|moyen|correct|technique|lu\b|conversation\w*)\b/.test(ligne);
    return { niv: faible || exige ? 1 : 2, note: sansNiveau ? "Le CV cite la langue sans dire votre niveau : écrivez-le (B2, courant, bilingue…)." : faible || exige ? "Le niveau indiqué dans le CV semble en dessous de celui demandé." : "" };
  };
  const rangLangue = /\b(deuxieme|2 ?(e|eme|nde)|seconde|autre)\b/.test(f) ? 2 : /\btroisieme\b/.test(f) ? 2 : 0;
  if (rangLangue && !l.length) { const su = LANGUES.filter((x) => x !== "francais" && lignes.some((y) => aLangue(y, x) && !/\b(notions?|scolaire|debutant|bases?)\b/.test(y))), peu = LANGUES.filter((x) => x !== "francais" && lignes.some((y) => aLangue(y, x))); return { niv: su.length >= rangLangue ? 2 : peu.length >= rangLangue ? 1 : 0, termes: (su.length >= rangLangue ? su : peu).map(stem) }; }
  if (!l.length && /langues? etrangeres?/.test(f)) { const su = LANGUES.filter((x) => x !== "francais" && lignes.some((y) => aLangue(y, x))); return { niv: su.length ? 2 : 0, termes: su.map(stem) }; }
  if (rangLangue && l.length > 1 && /\(|\bcomme\b|exemple|\bou\b/.test(f)) { const o = l.map((x) => [x, un(x)]).filter(([, y]) => y?.niv).sort((a, b) => b[1].niv - a[1].niv)[0]; if (o) return { ...o[1], termes: [stem(o[0])] }; }
  const r = l.map(un); if (!r.length) return { niv: 0, termes: [] };
  // « Une langue étrangère, l'allemand serait idéal » : l'anglais du CV répond à la première moitié.
  if (r.every((x) => !x.niv) && /\b(une|d une) (autre |deuxieme |seconde )?langue\b/.test(f) && /\b(ideal\w*|notamment|de preference|par exemple|comme|un plus|surtout)\b/.test(f)) { const su = LANGUES.filter((x) => x !== "francais" && lignes.some((y) => aLangue(y, x) && !/\b(notions?|scolaire|debutant|bases?)\b/.test(y))); if (su.length) return { niv: 1, termes: su.map(stem), note: "Votre CV montre une autre langue que celle préférée par l'offre." }; }
  const niv = (/\bou\b/.test(f) || /\blangues? etrangeres?\b|\bune (autre |deuxieme |seconde )?langue\b/.test(f)) && l.length > 1 ? Math.max(...r.map((x) => x.niv)) : r.every((x) => x.niv === 2) ? 2 : r.some((x) => x.niv) && !(l.length === 2 && l.includes("francais") && r.some((x) => !x.niv)) ? 1 : 0;
  return { niv, termes: l.map(stem), note: r.find((x) => x.note && (niv < 2 || l.length === 1))?.note || "" };
}

/** Ce qu'un parcours laisse penser sans le dire : au contact de clients, on a le sens du service. Vaut « en partie », jamais « présent ». */
const INDICES = {
  "condition physique": /\bcharg(e|er|eons|ement)\b.{0,25}(camion|cageots|palettes)|cageots|vendang|bucheron|cueillette|recolte|brancard|manutentionnaire|elagage|terrassement|\btoilettes, |ferrail/,
  "propreté": /\bnettoi|\bnettoy|remise en etat/,
  "sérieux": /\bles cles\b|code (des|de l) alarmes?|remise des cles/,
  "rigueur": /controles? (qualite|d|des|visuel|dimensionnel)|\bverifi|laboratoire|dosage|titrages?|\baudit|inventaire|constats?\b|tracabilite|\bnormes?\b|\bhaccp|relecture|releves? (de|d)/,
  "organisation": /planning|coordin|gestion de \d|suivi d|\bagenda|logistique|preparation d|\bdossiers\b|\bprets?\b/,
  "réactivité": /astreinte|urgences?\b|depann|coup de feu|en flux|\d+ (appels|couverts|clients)|\brush\b/,
  "amabilité": /accueil|recepti|hotesse|serveu|vendeu|satisf|guichet/,
  "douceur": /creche|bebes?|petite enfance|assistante? maternel|jeunes enfants|ehpad|personnes agees/,
  "sens du relationnel": /\bclient|patient(s|e|ele)|usagers|residents|visiteurs|accueil|vendeu|serveu|\bvente|familles|eleves|enfants/,
  "contact client": /accueil|vendeu|serveu|\bvente|caisse|livreu|guichet/,
  "sens du service": /\bclient|patients?\b|usagers|residents|visiteurs|accueil|serveu|vendeu|familles|personnes agees/,
  "patience": /enfants|cours particuliers|dyslexi|personnes agees|residents|eleves|handicap|anim(er|ation|ateur|atrice)|creche|ehpad/,
  "discrétion": /\bles cles\b|code (des|de l) alarmes?|donnees (confidentielles|personnelles)|dossiers? (du personnel|medica|patients)|\bpaie\b|notaire|huissier/,
  "écoute": /accompagn\w* (des |de |d )?(familles|personnes|jeunes|patients|residents)|soutien|entretiens? (individuel|avec)|conseil/,
  "esprit d'équipe": /encadr|referent|\bchefs? d|responsable d|tuteur|tutorat|coordin|formation des nouveaux|collegues|\bservices? de soins|chantiers?|cuisine/,
  "calme": /urgences|\bdu 15\b|detresse|coup de feu|\d+ couverts|reanimation|conflit|agress|reclamations?|litiges?/,
  "orthographe": /rapports?\b|articles?|bilans? ecrits?|e-?mails|syntheses?|transmissions? ecrites?/,
  "aisance à l'oral": /cours|formateur|formatrice|enseign|anim(er|ation)|\bvente|commercial|rendez-vous/,
  "goût du challenge": /commercial|\bvente|vendeu|prospect|negoci/,
  "présentation soignée": /accueil|recepti|hotel|serveu|vendeu|luxe|hotesse/,
  "pédagogie": /form(er|ation) (des|de|d)|encadr|enseign|\bcours\b|apprentis?|stagiaires/,
  "vigilance": /securite|controles?|surveill|conduite|chauffeur|conduct/,
};
function parSavoirEtre(f, C, reste) {
  const court = nue(f).split(/ (?:meme (?:un|une|quand|si|les|le)|sans (?:te|se|vous)) /)[0], net = qualitesDe(court), { q } = net.q.length ? net : qualitesDe(f); if (!q.length) return null;
  if (net.q.length) reste = net.reste;
  const n = q.filter((x) => reCV(x).test(C.tcv)).length, autour = reste.length > q.length ? vues(reste, C.sCV) / reste.length : 1;
  if (!n) { const ind = q.map(([k]) => INDICES[k]).filter((re) => re?.test(C.tmetier.length < 60 ? C.tcv : C.tmetier)); if (ind.length && ind.length >= q.length / 2) return { niv: 1, termes: [], re: ind, vecu: true, note: "Votre parcours le laisse penser, mais le CV ne le dit pas : ajoutez un exemple précis." }; }
  if (n === 1 && q.length === 1 && /\bdiplomat/.test(f) && !/\b(diplomat|mediat|negoci|conflit|reclamation|litige|mecontent|difficile|apais|desamorc)/.test(C.tcv)) return { niv: 1, termes: [], re: q.map(reCV), note: "Votre CV dit une qualité proche : ajoutez un exemple de situation délicate que vous avez gérée." };
  // « Calme » écrit dans un CV ne dit pas à lui seul qu'on tient sous la pression.
  if (n === 1 && q.length === 1 && /\b(stress|pression)\b/.test(f) && !/\bstress|pression|sang.froid|urgences?\b|agress|conflit|coup de feu|\brush\b/.test(C.tcv)) return { niv: 1, termes: [], re: q.map(reCV), note: "Votre CV dit une qualité proche : ajoutez un exemple de situation tendue que vous avez gérée." };
  return { niv: (n === q.length || (n >= 3 && n / q.length >= 0.75)) && autour >= 0.5 ? 2 : n || (reste.length > q.length && autour > 0) ? 1 : 0, termes: [], re: q.map(reCV) };
}

// Une condition pratique : ce qui la demande dans l'offre, ce qui la confirme dans le CV.
const CONDITIONS = [
  [/\b(dispo\w*|libre) (tout de suite|de suite|immediat\w*|des (que possible|maintenant))/, /\b(dispo\w*|libre) (tout de suite|de suite|immediat\w*|des maintenant|sans preavis)/], [/samedi|week.?end/, /samedi|week.?end/], [/dimanche|jours? feries?/, /dimanche|week.?end|feries?/], [/(en |le )soir(ee|s)?\b/, /soir(ee|s)?\b|nuit|fermeture/], [/travail de nuit|la nuit|de nuit/, /\bnuits?\b/],
  [/tot le matin|le matin|\b[4-6] ?h(eures?)?\b/, /tot le matin|matin(al|ale|s)?\b|\b[2-6] ?h(eures?)?\b|ouverture|leve tot/], [/[235] ?x ?8|travail poste|equipes? (alternees?|successives?)/, /[235] ?x ?8|\bposte\b|equipes? (alternees?|du (matin|soir))|horaires decales/], [/horaires (decales|variables|irreguliers|atypiques)/, /[235] ?x ?8|\bposte\b|equipes? alternees?|horaires (decales|variables|irreguliers|atypiques)|\bnuits?\b|week.?ends?/],
  [/deplacement|decouch|itineran|mobil(e|ite)(?! reduite)/, /deplacement|decouch|longue distance|nuits? a l hotel|itineran|mobil(e|ite)|tournees?|chantiers? dans/], [/astreinte/, /astreinte|permanences? (telephonique|de nuit|le week|du week|soir|nuit)|\bgardes? (de|du|le) (nuit|week|\d)/], [/eligib|insertion par l activite|pass iae/, /pass iae|\brsa\b|demandeur d emploi|rqth|travailleur handicape|inscrite? a france travail|eligib/],
  [/vertige/, /\b(pas|sans|aucun)\b.{0,12}vertige|en hauteur|echafaudage|toiture|echelle|nacelle|cordiste/], [/ressortissant|nationalite (francaise|europeenne)/, /nationalite|ressortissant|citoyen/],
  [/casier/, /casier|cnaps|carte pro/], [/vaccin/, /vaccin/], [/(entre |de )?\d{2} (a|et|ans et) \d{2} ans|majeur/, /\b(1[6-9]|[2-5]\d) ans\b(?! (d |de ))|\bnee? (le|en) |date de naissance/],
  [/^\W*(un |une |votre |ton )?(vehicule|voiture)( (personnel\w*|perso|indispensables?|obligatoires?|exigee?s?|necessaires?|requise?s?|souhaitee?s?))*\W*$/, /vehicul|voiture|fourgon/],
  [/moyens? de (locomotion|transport)|propres moyens|vehicul|voiture|venir sur place/, /vehicul|voiture|fourgon|\bmoto\b|\bpermis b\b|scooter|velo|habite (a|sur)/], [/visite medicale|aptitude medicale/, /visite medicale|aptitude medicale/],
  [/disponib\w* (de suite|immediat\w*|rapidement|tout de suite)|\bde suite\b/, /disponib\w* (de suite|immediat\w*|rapidement|tout de suite|des |a partir|sous)|libre (de suite|tout de suite|immediat\w*|des (maintenant|aujourd))|dispo (de suite|tout de suite|des|immediat\w*)/],
  [/autorisation de travail/, /autorisation de travail|nationalite|titre de sejour|citoyen/],
  [/toute la saison/, /libre (du|de|toute)|disponib\w* (du|de|toute|pour)|toute la saison/],
  [/non.?fumeu/, /non.?fumeu|jamais fume|(ne|n) fume (pas|plus)/], [/tout l ete|juillet et aout/, /juillet .{0,12}aout|tout l ete|juin .{0,12}(aout|septembre)/],
  [/references?/, /references?|recommand|d accord pour que vous l\w* (appel|contact)|(peut|peuvent|pourra) (le )?(confirmer|temoigner)|numeros? (de mes|des) (anciens )?employeurs/], [/habite[rz]|reside[rz]/, /habite|reside/],
];
/** Statut d'étudiant et âge : ce que le CV en dit, sans rien deviner. */
function parStatut(f, C) {
  const etudie = C.cv.split("\n").some((l) => { const p = fold(l); return enCours(p) && !/\bpermis\b/.test(p) && (niveauDe_(p) > 0 || DIPLOME_NOMME.test(p) || /\b(etudiante?|eleve en|apprentie?|alternante?|terminale)\b/.test(p) || !pasEncore(p) && !OUVERTE.test(p) && /\b(formation|ecole|universite|cfa|lycee|terminale|etudiante?)\b/.test(p)) && !/\bancien/.test(p) && !anneeFinie(p) && !ARRETE.test(p); }), cherche = /\b(alternance|apprentissage|contrat pro\w*)\b/.test(C.tout) || /\b(recherche|cherche|disponible|souhaite)\b.{0,60}\bstage\b/.test(C.tout);
  const mini = /\b(1[5-8]|2\d) ans\b/.exec(f), plafond = /\bmoins de (\d{2}) ans/.exec(f), seuil = plafond ? 0 : /\bmajeur/.test(f) ? 18 : mini ? Number(mini[1]) : 0;
  const bornes = /(\d{2}) (?:a|et|ans et) (\d{2}) ans/.exec(f) || /mini\w* (\d{2})(?: ans)?\b.{0,15}maxi\w* (\d{2}) ans/.exec(f);
  if (seuil || plafond || bornes) {
    const ne = /\bnee? (?:le |en )?(?:\d{1,2}[ /.-]\w+[ /.-])?((?:19|20)\d\d)/.exec(C.tcv), age = ne ? new Date().getFullYear() - ne[1] : Number(/(?:^|\n|\W)(1[4-9]|[2-6]\d) ans(?! (?:d |de |dans|en |chez|aupres))/.exec(C.tcv)?.[1] || 0);
    if (!age) return { niv: 0, termes: [] };
    const bon = bornes ? age >= bornes[1] && age <= bornes[2] : plafond ? age < Number(plafond[1]) : age >= seuil; return { niv: bon ? 2 : 0, termes: [], re: [/\bnee? |\b(1[4-9]|[2-6]\d) ans\b/], note: bon ? "" : `Votre CV indique ${age} ans environ : vérifiez cette limite auprès de l'employeur.` };
  }
  // Un rythme se lit : « 2 jours au CFA, 3 jours en magasin », « 1 sem. / 3 sem. ». Chercher une alternance ne le dit pas.
  if (/\brythme\b/.test(f)) {
    const dit = /\brythme\b|\b\d ?(j|jours?|sem|semaines?)\b.{0,30}\b\d ?(j|jours?|sem|semaines?)\b/.test(C.tout);
    return { niv: dit ? 2 : 0, termes: [], re: [/\brythme\b|\b\d ?(j|jours?|sem|semaines?)\b.{0,30}\b\d ?(j|jours?|sem|semaines?)\b/], note: dit ? "" : cherche || etudie ? "Le CV ne dit pas votre rythme d'alternance : écrivez celui de votre école." : "" };
  }
  const alterne = /alternance|apprentissage/.test(f), lycee = /\betudiante?\b/.test(f) && !/\blyceen/.test(f) && /\blyceen\w*|\ben terminale\b/.test(C.tcv) && !/\betudiante?\b/.test(C.tcv), ok = lycee ? false : alterne ? cherche && etudie || /\ben alternance\b|\bcfa\b/.test(C.tout) : etudie || (cherche && !/\bdiplomee? (en|depuis)\b|\bcdi\b/.test(C.tout));
  // À confirmer plutôt qu'à moitié vrai : le silence d'un CV sur ce point ne doit pas faire baisser le score.
  return { niv: ok ? 2 : 0, termes: [], note: !ok && etudie ? "Le CV montre une formation en cours, mais ne parle pas d'alternance : dites que vous en cherchez une." : !ok && cherche ? "Le CV ne dit pas la formation que vous préparez : ajoutez l'école et le diplôme visé." : "", re: [/alternance|apprentissage|stage|en cours|etudiant|annee|bts|but|licence|bachelor|master|bac|cap/] };
}
const MOIS = "janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split(" "), UN_MOIS = `(?:${MOIS.join("|")})`;
/** Une période de l'année dite en toutes lettres (« du 1er avril au 30 septembre », « à partir de mi-mai ») : [début, fin] en mois, ou null. */
function periode(t, ouverte) {
  const QUAND = `(?:(?:le|la|l|mi|debut|fin|du|de|courant)[ -])*(?:(\\d{1,2})(?:er)? )?(${UN_MOIS})(?: 20\\d\\d)?`, val = (s, j, m, fin) => MOIS.indexOf(m) + 1 + (j ? j / 31 : /\bmi\b/.test(s) ? 0.5 : /\bfin\b/.test(s) ? (fin ? 1 : 0.8) : /\bdebut\b/.test(s) ? (fin ? 0.2 : 0) : fin ? 1 : 0);
  let m = new RegExp(`\\b(du|de|des|d|entre|partir de|partir du|depuis) (${QUAND})(?: inclus)?,? (?:et )?(?:au|a|et|jusqu(?: a| au| en| a la)?) (${QUAND})`).exec(t);
  if (m) { const a = val(m[2], +m[3], m[4]), b = val(m[5], +m[6], m[7], true); return [a, b < a ? b + 12 : b]; }
  m = new RegExp(`\\b(${UN_MOIS})(?: et |[ -/]+)(${UN_MOIS})\\b`).exec(t); if (m) { const a = val("", 0, m[1]), b = val("", 0, m[2], true); return [a, b < a ? b + 12 : b]; }
  m = ouverte && new RegExp(`\\b(?:a partir|des|libre|disponible|dispo)(?: du| de| des| le| en| d)* (${QUAND})`).exec(t); if (m) { const a = val(m[1], +m[2], m[3]); return [a, a + 12]; }
  return null;
}
const DISPO = /\b(libre|disponib\w*|dispo|present\w*)\b/;
function parCondition(f, C, brut = "") {
  const logis = /\b(habit(er|ez|ant)|resid(er|ez|ant)|domicilie\w*)\b/.exec(f);
  if (logis) { const lieux = [...brut.slice(logis.index).matchAll(/(?<=\s(?:de|à|sur|vers|du|près de)\s|\s[dl]['’]|[(,/]\s?)\p{Lu}[\p{L}'’-]{3,}/gu)].map((m) => fold(m[0])), l = lieux.length && C.lignes.slice(0, 9).find((o) => { const p = fold(o); return !/\b(19|20)\d\d\b/.test(p) && lieux.some((v) => new RegExp(`(^|[^a-z])${v.replace(/[^a-z ]/g, ".")}([^a-z]|$)`).test(p)); }); if (l) return { niv: 2, termes: [], note: "", ligne: l }; }
  // « Moyen de locomotion indispensable, la zone n'est pas desservie le matin » : la raison n'est pas une demande de plus.
  f = f.replace(/^[^:]{6,}\b(?:desserv\w*|transports?|bus|gare|isolee?|acces)\b[^:]*: (?=.*\b(?:moyens? de (?:locomotion|transport)|vehicul\w*|voiture)\b)/, "");
  f = f.replace(/^([^,(]*\b(?:moyens? de (?:locomotion|transport)|vehicule\w*)\b[^,(]*)[,(].*$/, "$1");
  f = f.replace(/\(repos[^)]*\)|\brepos (le |les )?(samedi|dimanche|lundi)s?( (et|\+) (le |les )?(samedi|dimanche|lundi)s?)?/g, " ");
  // « Libre du 1er avril au 30 septembre » : les dates du CV se comparent à celles de l'offre.
  const voulu = DISPO.test(f) && periode(f);
  if (voulu) {
    const l = C.lignes.find((x) => { const p = fold(x); return (DISPO.test(p) || /\bcherche\b.*\b(job|emploi|saison)/.test(p)) && periode(p, true); }), a = l && periode(fold(l), true);
    if (a) { const dec = [0, 12, -12].map((d) => [a[0] + d, a[1] + d]), tout = dec.some(([x, y]) => x <= voulu[0] + 0.15 && y >= voulu[1] - 0.15), part = dec.some(([x, y]) => Math.min(y, voulu[1]) - Math.max(x, voulu[0]) > 0.3); return { niv: tout ? 2 : part ? 1 : 0, termes: [], ligne: l, note: tout ? "" : part ? "Vos dates ne couvrent pas toute la période demandée : dites si vous pouvez rester plus longtemps." : "Les dates de votre CV ne tombent pas sur la période demandée." }; }
    return { niv: 0, termes: [], note: "" };
  }
  const autres = f.replace(new RegExp(STATUT.source, "g"), " ");
  if (STATUT.test(f)) { const s = parStatut(f, C), reste = CONDITIONS.some(([re]) => re.test(autres)) ? parCondition(autres.replace(/\bmajeur\w*/g, " "), C) : null; return !reste ? s : { ...s, niv: s.niv === 2 && reste.niv === 2 ? 2 : s.niv || reste.niv ? 1 : 0, note: s.note || reste.note || "", re: [...(s.re || []), ...(reste.re || [])] }; }
  // « Je suis pris les week-ends », « pas le soir », « du lundi au vendredi » : le CV dit lui-même que cela ne va pas.
  const contre = CONDITIONS.slice(0, 6).filter(([re]) => re.test(f)).map(([, re]) => C.cv.split(/\n|\. |,(?= je)/).find((l) => { const p = fold(l).replace(/\b(ne |n )?(me |m )?(derange|gene|pose|fait|effraie|rebute)\w* (pas|aucun)( (de )?(probleme|peur|souci))?/g, " "); return (/\btot\b|\ble matin|\b[3-7] ?h\b/.test(f) && /\b(disponib\w*|dispo|libre)\b.{0,20}\b(a partir de|des|pas avant) (9|1\d) ?h|\bpas (disponib\w* )?avant (9|1\d) ?h/.test(p) && !/\bsoir/.test(p)) || (/[235] ?x ?8|\bnuit|\bsoir/.test(f) && /\ben journee (uniquement|seulement)|\b(uniquement|seulement|que) (aux |en )?horaires de bureau|horaires de bureau (uniquement|seulement)/.test(p)) || (/\b(tous|toutes|chaque|ces)\b/.test(f) && re.test(p) && /\bcertaine?s\b/.test(p)) || (re.test(p) && /\b(pas|ni|sauf|hors|indisponible|impossible|(suis|je) prise?|garde (de|d)|excepte)\b(?! (de |d )?(probleme|souci|contrainte|soucis))/.test(p)) || (/samedi|dimanche|week/.test(re.source) && /\b(disponib\w*|dispo|libre|cherche)\b/.test(p) && (/lundi (au|a) vendredi|en semaine\b/.test(p) && !re.test(p) || /lundi (au|a) vendredi (?!et |ou |plus |\+)/.test(p + " ") && !/\b(ouvert|aussi|possible|egalement)\b/.test(p))); })).find(Boolean);
  if (contre) return { niv: 0, termes: [], note: `Votre CV dit : « ${abreger(contre.trim())} ». Vérifiez que l'horaire vous convient.` };
  // Un seul service civique par personne : le CV qui en montre un déjà fait ne répond pas à la demande.
  const fait = /\b(un seul|pas encore|jamais|deja)\b.*service civique|service civique.*\b(un seul|pas encore|jamais|deja)\b/.test(f) && C.lignes.find((o) => { const p = fold(o); return /\bservice civique\b/.test(p) && !/\b(cherch|recherch|souhait|voudr|aimer|premier|projet|objectif|candidat|motiv|pourquoi)/.test(p); });
  if (fait) return { niv: 0, termes: [], note: `Votre CV montre déjà un service civique : « ${abreger(fait.trim())} ». Vérifiez que cette offre vous reste ouverte.` };
  // « Habiter pas loin ou être véhiculé » : l'un des deux suffit.
  if (/^[^()]{6,}\sou\s[^()]{6,}$/.test(f) && /\bvehicul/.test(f) && /\b(habit|resid|proximite|loin)/.test(f) && /\bvehicul\w*|\bvoiture\b/.test(C.tcv.replace(/\b(pas|sans) (de |d une? )?(voiture|vehicule)\b/g, " "))) return { niv: 2, termes: [], re: [/\bvehicul\w*|\bvoiture\b/], note: "" };
  const l = CONDITIONS.filter(([re]) => re.test(f)); if (!l.length) return null;
  const bornes = /(\d{2}) (?:a|et|ans et) (\d{2}) ans/.exec(f), ne = /\bnee? (?:le |en )?(?:\d{1,2}[ /.-]\w+[ /.-])?((?:19|20)\d\d)/.exec(C.tcv), age = ne ? new Date().getFullYear() - ne[1] : Number(/(?:^|\n|\W)(1[6-9]|[2-6]\d) ans(?! (?:d |de |dans|en |chez))/.exec(C.tcv)?.[1] || 0);
  if (bornes && age) return { niv: age >= bornes[1] && age <= bornes[2] ? 2 : 0, termes: [], note: age >= bornes[1] && age <= bornes[2] ? "" : `Votre CV indique ${age} ans environ : vérifiez cette limite auprès de l'employeur.` };
  if (/samedi|week.?end|dimanche/.test(f) && /en semaine (uniquement|seulement)|sauf (le )?(samedi|week)/.test(C.tcv)) return { niv: 0, termes: [], note: "Votre CV dit que vous êtes disponible en semaine uniquement." };
  const encoreBon = C.lignes.map(fold).filter((x) => !PERIME.test(x)).join("\n"), n = l.filter(([ou, re]) => re.test(/casier/.test(ou.source) ? encoreBon : C.tcv)).length, libre = /\bdisponib\w*( immediatement| de suite| tout de suite| pour tout)?/.test(C.tcv);
  return { niv: n === l.length ? 2 : n || (libre && /disponib|horaire|samedi|dimanche|week|soir|matin/.test(f) && !(/samedi|dimanche|week|soir|matin|nuit/.test(f) && !/disponib\w*\b(?! (immediatement|de suite|tout de suite|rapidement|des|a partir|sous|en|le))/.test(C.tcv))) ? 1 : 0, termes: [], re: l.map(([, re]) => re).concat(libre ? [/disponib/] : []) };
}

/** Outils nommés : ils doivent être dans le CV ; « ou », « type », « équivalent » : un seul suffit. */
function parOutils(f, C) {
  const l = OUTILS.filter((o) => aOutil(f, o)); if (!l.length) return null;
  // Debian ou Ubuntu, c'est Linux : le nom précis vaut le nom général.
  const VAUT = { html: /\bhtml ?5\b/, css: /\bcss ?3\b/, linux: /\b(debian|ubuntu|red ?hat|rhel|centos|fedora|suse)\b/, git: /\b(github|gitlab|bitbucket)\b/, sql: /\b(postgres\w*|mysql|mariadb|sql server|pl ?sql|t ?sql)\b/ };
  const MEME = /^(office 365|sql|git|typescript|node|node\.js|pack office|suite office|crm|wms|erp|gmao)$/;
  const a = (o, s) => (idees(o).length > 0 && (MEME.test(o) || idees(o).every((g) => !g[0].startsWith("="))) && idees(o).every((g) => g.some((w) => s.has(w)))) || new RegExp(`\\b${o.replace(".", "\\.?\\s?")}\\b`).test(C.tcv);
  // « HTML / CSS / JS » dit JavaScript ; « Node.js » non.
  const js = /(^|[^.a-z0-9])js\b/m.test(C.tcv), adobe = /\b(ai|ps|id|ae|pr|lr) ?[\/|,] ?(ai|ps|id|ae|pr|lr)\b/.test(C.tcv) ? { illustrator: "ai", photoshop: "ps", indesign: "id", "after effects": "ae", "premiere pro": "pr", lightroom: "lr" } : {}, vu = (o) => a(o, C.sCV) || !!VAUT[o]?.test(C.tcv) || (o === "javascript" && js) || (!!adobe[o] && new RegExp(`\\b${adobe[o]}\\b`).test(C.tcv));
  const n = l.filter(vu).length, suffit = /\bou\b|\btype\b|\bsimilaire|\bequivalent|\bautre\b/.test(f) ? n > 0 : /\([^)]*,[^)]*\)/.test(f) ? n / l.length >= 0.5 : n === l.length;
  // « Word et Excel » demandés, « Pack Office » dans le CV : la suite, sans dire lequel.
  if (!n && l.every((o) => /^(word|excel|powerpoint|outlook)$/.test(o)) && /\b(pack office|suite office|office 365|microsoft 365|suite bureautique|bureautique)\b/.test(C.tcv)) return { niv: 1, termes: [stem("office"), stem("bureautique")], note: "Votre CV parle de la suite bureautique sans nommer ce logiciel : nommez-le et dites ce que vous en faites." };
  const faible = suffit && l.some((o) => a(o, C.sCV)) && !l.some((o) => idees(o).every((g) => g.some((w) => C.surs.has(w))));
  return { niv: suffit ? 2 : n ? 1 : 0, faible, termes: l.flatMap((o) => racinesDe(o)) };
}

// « Je n'ai pas le permis B », « pas de CACES », « sans diplôme d'État » : la personne le dit elle-même.
const REFUS = /\b(pas (encore )?(de|d|le|la|l|mon|ma)|aucune?|sans|n ai pas|n ayant pas|non titulaire|a (re)?passer)\b/;
/** Le CV dit-il que la personne n'a pas ce titre ? Seul un refus qui le nomme compte ; le silence n'en est pas un. */
function dementi(e, cv) {
  const f = fold(e.texte), cats = e.categorie === "permis" ? permisCites(f).cats : [], l = ideesDe(e.texte);
  return cv.split(/\n|[.;,•|](?=\s)|\smais\s/).some((x) => {
    const t = fold(x); if (!REFUS.test(t)) return false;
    if (e.categorie === "permis") { if (!/\bpermis\b/.test(t)) return false; const c = permisCites(t).cats; return !c.length || !cats.length || c.some((y) => cats.includes(y)); }
    return l.length > 0 && vues(l, enrichir(x)) / l.length >= 0.6;
  });
}

/**
 * Compare le vrai CV au profil cible. Ne modifie rien, n'ajoute rien.
 * @returns {{correspondances, score, plan}}
 */
const SPORTS = /\b(sporti(f|ve)|athletisme|football|foot|rugby|handball|basket\w*|volley\w*|tennis|natation|judo|karate|boxe|escalade|gymnastique|musculation|fitness|crossfit|cyclisme|vtt|course a pied|running|marathon|trail|triathlon|equitation|escrime|aviron|voile|surf|ski|danse|badminton|randonnee)\b/;
export function ecart(profil, cvTexte) {
  const cv = String(cvTexte || "").replace(/\u00a0/g, " "), C = lireLeCv(cv);
  const nivCV = niveauDe_(C.cv.split("\n").map(fold).filter((l) => !enCours(l)).join("\n"));
  const ansCV = C.blocs.length ? Math.round(annees(C.blocs) * 10) / 10 : null;

  // « 2 ans d'expérience en espaces verts Cet élément est obligatoire » : la mention de France Travail dit le niveau, déjà lu, pas une compétence.
  const MENTION = /(?<=.{8})[\s.,:(–-]*\bcet(?:te)? (?:élément|expérience|diplôme|compétence|formation|qualité|critère) est (?:obligatoire|indispensable|impérati(?:f|ve)|souhaitée?|exigée?|requise?)\)?\.?/i;
  const correspondances = profil.exigences.map((e0) => {
    const e = MENTION.test(e0.texte) ? { ...e0, texte: e0.texte.replace(MENTION, "") } : e0, f = fold(e.categorie === "diplome" ? sigleDip(e.texte).replace(/\b((?:CAP|BEP|BP|bac pro)(?:\s*(?:ou|\/|,)\s*(?:CAP|BEP|BP|bac pro))*(?: (?:et|ou) équivalents?)?) (?:en )?service(?: (?:en )?salle)?\b(?! (?:à|de|et|aux))/i, "$1 restauration") : e.texte), tolere = /\b(notions|notion(?= (de|d|en)\b)|bases?|sensibilit\w*|initiation|connaissances? de base|un peu|debutant\w*|deja (fait|vu|touche|essaye|mis))\b/.test(f);
    let r = null;
    if (e.categorie === "diplome") { r = parDiplome(e, f, C, profil);
      // « … ou, à défaut, 3 années d'expérience auprès d'un public fragile » : les années suffisent.
      const k = r.niv < 2 && /\bou\b[^.]{0,45}?\b((?:\d+|une?|deux|trois|quatre|cinq) (?:ans?|annees?) (?:minimum )?d experience\b.*)$/.exec(f), z = k && parExperience({ ...e, texte: k[1], categorie: "experience" }, k[1], C, profil); if (z?.niv > r.niv) r = z; const m = r.niv < 2 && /^((?:une? )?(?:premiere |bonne |solide )?experience\b.{8,80}?) ou (?:une? |le |d une? )/.exec(f), y = m && parExperience({ ...e, texte: String(e.texte).split(/\sou\s/)[0], categorie: "experience" }, m[1], C, profil); if (y && y.niv > r.niv) r = y; }
    else if (e.categorie === "experience") { r = parExperience(e, f, C, profil); if (r?.niv === 2 && /\bcaces\b/.test(f) && (parCaces(f, C)?.niv ?? 0) < 2) r = { ...r, niv: 1 }; }
    else if (e.categorie === "langue") { r = parLangue(f, C); const { q } = qualitesDe(f); if (r.niv === 2 && q.length > 1 && /\bfrancais\b/.test(f) && !q.some((x) => reCV(x).test(C.tcv))) r = { ...r, niv: 1, note: "Le français y est, mais le CV ne dit rien des autres qualités demandées." }; }
    else if (e.categorie === "condition") r = parCondition(f, C, String(e.texte));
    else if (e.categorie === "savoir-etre") {
      r = parSavoirEtre(f, C, qualitesDe(f).reste);
      // Aucun mot de caractère dans le CV, mais il parle bien de la même chose : « en partie », jamais « présent ».
      if (r && !r.niv) { const l = ideesDe(e.texte), x = parMots(l, C); if (x.niv) r = { niv: 1, termes: l.flat(), note: "" }; }
    }
    // « Jouer d'un instrument ou connaître la langue des signes » : l'autre moitié n'est pas une langue.
    if (e.categorie === "langue" && r?.niv < 2 && /\sou\s/.test(f)) for (const a of f.split(/\s+ou\s+/)) if (!LANGUES.some((x) => aLangue(a, x)) && ideesDe(a).length) { const x = parMots(ideesDe(a), C); if (x.niv > r.niv) r = { ...x, termes: ideesDe(a).flat() }; }
    // Un concours se réussit : travailler dans le métier ne le remplace pas.
    const sansConcours = (x) => /\bconcours\b/.test(x) && !/\bconcours\b/.test(C.tcv);
    if (!r && sansConcours(f) && !/\sou\s/.test(f)) r = { niv: 0, termes: ["concou"] };
    if (!r && /^(il (te |vous )?faut |faut |vous devez |tu dois )?savoir (lire|compter)\b/.test(f) && !/\b(plans?|schemas?|cartes?|partitions?|isometr\w*|cotes?|dessins?|tableaux?|bilans?|notices?|ordonnances?|fiches?|dosages?|gammes?|mesures?|codes?|radios?|ecg|musique)\b/.test(f) && !LANGUES.some((x) => x !== "francais" && aLangue(f, x)) && nue(f).replace(/\([^)]*\)/g, "").replace(/, (la|le|les|l) .*$/, "").length < 60) r = { niv: 2, termes: [], note: "Votre CV est écrit : c'est déjà une preuve." };
    if (!r && /\blire (un |des |les |le |de )*plans?\b/.test(f) && !C.sCV.has("=plans") && C.sCV.has("plan")) r = { niv: 1, termes: ["plan"], note: "Votre CV parle de plans : dites que vous savez les lire." };
    if (!r && /^(un |ton |votre |le )?(portfolio|book)\b/.test(f)) r = { niv: /\b(portfolio|book|behance|dribbble)\b/.test(C.tcv) ? 2 : 0, termes: [], re: [/\b(portfolio|book|behance|dribbble)\b/], note: "" };
    if (!r && /\b(pratiqu\w+|aim\w+|faites|fais|passion\w*|gout)\b.{0,20}\bsports?\b|\b(etes|es|profil|temperament|plutot|quelqu un de) sporti(f|ve)\b/.test(f) && f.length < 90 && SPORTS.test(C.tcv)) r = { niv: 2, termes: [], re: [SPORTS] };
    if (!r) {
      // Une alternative suffit (« CACES ou permis B ») : on garde la meilleure.
      const alts = /\sou\s/.test(f) ? [f, ...f.split(/\s+ou\s+/)] : [f];
      // « un logiciel parmi Abaqus, Nastran ou Ansys » : un seul suffit.
      const parmi = /\bparmi (.+ ou .+)$/.exec(f); if (parmi) alts.push(...parmi[1].split(/\s*,\s*|\s+ou\s+/).slice(0, 8));
      if (e.categorie === "competence" && /,[^,]{3,40} ou /.test(f) && !/ et /.test(f)) alts.push(...f.split(/\s*,\s*|\s+ou\s+/).slice(0, 6));
      // « Autorisation d'enseigner (carte de la préfecture) » : la parenthèse redit la même chose, elle n'ajoute pas de demande.
      const redite = /^([^(]{8,})\(([^),\d]{4,40})\)\s*$/.exec(f); if (redite && !MAJ.test(String(e.texte).split("(")[1] || "")) alts.push(redite[1].trim()); MAJ.lastIndex = 0;
      // « Savoir utiliser un smartphone pour la télégestion » : le but ne se juge pas, l'outil si.
      if (/ pour /.test(f) && !/^pour\b/.test(f)) alts.push(f.split(/ pour /)[0]);
      const cites = /\(([^()]*(?:\bou (?:équivalent|equivalent|similaire|autre)\p{L}*|\betc\b|\.\.\.|…)[^()]*)\)/iu.exec(String(e.texte)), nomme = cites && cites[1].replace(/^(?:ex|type|par exemple|comme)\b[ .:]*/i, "").split(/\s*[,/]\s*|\s+ou\s+/).map((x) => x.replace(/[.…]+$/, "").trim()).filter((x) => /^[\p{Lu}\d]/u.test(x) && x.length > 1 && !/^(équivalent|equivalent)/i.test(x)).find((x) => new RegExp(`(?<![a-z0-9])${fold(x).replace(/[^a-z0-9 ]/g, ".?")}(?![a-z0-9])`).test(C.tcv));
      if (nomme) r = { niv: 2, termes: racinesDe(nomme), note: "" };
      else for (const a of alts) {
        const l = ideesDe(a); if ((!l.length || sansConcours(a)) && a !== alts[alts.length - 1]) continue;
        let x = parCaces(a, C) || (/\bpermis\b|\bvehicule(e|\(e\))?\b(?! (de|du|des)\b)/.test(a) || e.categorie === "permis" ? parPermis(a, C) : null);
        if (!x) {
          const deux = l.length < 7 && a.split(/ et (?:l |le |la |les |de |d |des |du |un |une )/).map(ideesDe).filter((x) => x.length), unCote = deux && deux.length === 2 && deux.some((x) => { const y = x.filter(([w]) => !PASSE_PARTOUT.has(w)); return y.length && !vues(y, C.sCV); });
          const mots = parMots(l, C, unCote || /\b(certif\w*|titulaire|diplom\w*|habilit\w*)\b/.test(a) || OUTILS.some((o) => aOutil(a, o) && !aOutil(C.tcv, o))), sig = parSigles(e.texte, a, C);
          if (unCote && mots.niv === 2 && l.length < 5) mots.niv = 1;
          // Sigle absent : une partie du crédit seulement si le reste de l'exigence est bien dans le CV (« règles d'hygiène HACCP »).
          const autour = sig ? l.filter(([w]) => !sig.sigles.includes(w) && !GENERIQUE_TITRE.has(w)) : [];
          const out = e.categorie === "outil" ? parOutils(a, C) : null;
          // Un sigle absent du CV ne peut pas être « présent » par les seuls mots qui l'entourent.
          x = sig ? { niv: sig.niv || (autour.length && parMots(autour, C).niv === 2 ? 1 : 0), note: sig.note, termes: sig.niv ? sig.termes : l.flat(), faible: sig.faible } : { ...mots, termes: l.flat() };
          if (out && out.niv > x.niv) x = out;
          else if (out && !out.niv && x.niv === 2) x = { ...x, niv: 1, note: "Votre CV montre le même type de travail, mais ne nomme pas cet outil." };
        }
        if (!r || x.niv > r.niv) r = x;
      }
    }
    const agre = ["agre", "assermente"].filter((w) => new RegExp(`\\b${w}(e|ee|ment)?s?\\b`).test(f));
    if (agre.length) { const la = agre.filter((w) => new RegExp(`\\b${w}`).test(C.tcv)).length;
      if (la === agre.length && r.niv === 1) r = { ...r, niv: 2, note: "" };
      else if (!la) r = { ...r, niv: Math.min(r.niv, anneesDans(metierOffre(profil, 2), C).fort > 0.5 ? 1 : 0), note: "Votre CV ne dit pas cet agrément : s'il est à jour, écrivez-le avec sa date." }; }
    if (e.categorie === "competence" && r.niv < 2) { const { q, reste } = qualitesDe(nue(f)), vu = q.filter((x) => reCV(x).test(C.tcv)), fait = q.length && reste.length && vues(reste, C.sCV) === reste.length;
      // « Management bienveillant d'une équipe » : le CV prouve l'encadrement, l'adjectif ne se prouve pas.
      if (vu.length || (fait && q.length === 1)) { const n = (vu.length === q.length && q.length > 1) || (fait && (vu.length || r.niv)) ? 2 : 1; if (n > r.niv) r = { niv: n, termes: [], re: vu.map(reCV), note: "" }; } }
    // « Gestes de manutention (lève-personne, verticalisateur) » : le CV qui cite les exemples répond à la demande.
    const ex = r.niv === 1 && !r.note && ["competence", "outil"].includes(e.categorie) ? idees((/\(([^)]*)\)/.exec(f) || [])[1] || "") : [];
    if (ex.length && vues(ex, C.surs) === ex.length) r.niv = 2;
    if (r.niv === 2 && r.faible && !tolere) { r.niv = 1; r.note ||= "Votre CV parle de notions ou de bases : dites ce que vous savez vraiment faire."; }
    // « SSIAP 2 » demandé, « SSIAP 1 » dans le CV : le niveau en dessous n'est pas le titre.
    for (const [s, nom] of [["ssiap", "SSIAP"], ["pse", "PSE"]]) { const n = Number(new RegExp(`\\b${s} ?(\\d)\\b`).exec(f)?.[1] || 0), a = n && r.niv ? C.lignes.map(fold).filter((l) => !enCours(l)).flatMap((l) => [...l.matchAll(new RegExp(`\\b${s} ?(\\d)\\b`, "g"))].map((m) => Number(m[1]))) : []; if (a.length && Math.max(...a) < n) r = { ...r, niv: 0, faible: false, note: `Votre CV montre le ${nom} ${Math.max(...a)}, l'offre demande le ${nom} ${n}.` }; }
    // Un titre que le CV dit expiré : il ne vaut plus, mais la personne l'a eu.
    if (!r.niv && !r.note && ["habilitation", "competence"].includes(e.categorie)) { const t = ideesDe(e.texte).filter(([w]) => !GENERIQUE_TITRE.has(w)), x = t.length && t.length < 4 && C.cv.split("\n").find((l) => PERIME.test(fold(l)) && vues(t, enrichir(l)) === t.length); if (x) r = { ...r, niv: 1, ligne: x.trim(), note: "Votre CV dit que ce titre n'est plus à jour." }; else if (t.length && t.length < 4) { const y = C.cv.split("\n").find((l) => vise(l) && vues(t, enrichir(l)) === t.length); if (y) r = { ...r, ligne: y.trim(), note: PREVU }; } }
    // « Permis B envisagé », « CACES 3 souhaité » : le CV en parle, comme d'un projet. Ce n'est pas un silence.
    if (!r.niv && !r.note && !r.enCours && ["permis", "habilitation", "competence"].includes(e.categorie)) { const p = permisCites(f).cats, k = cacesCites(f), y = C.cv.split("\n").find((l) => vise(l) && ((p.length && permisCites(fold(l)).cats.some((x) => p.includes(x))) || (/\bcaces\b/.test(f) && memeCaces(k, cacesCites(fold(l)))))); if (y) r = { ...r, ligne: y.trim(), note: PREVU }; }
    // « Le permis D et la FIMO voyageurs » : sans le permis cité, la demande n'est pas remplie, même si le reste y est.
    if (r.niv === 2 && e.categorie !== "permis" && permisCites(f).cats.length && !/\sou\s.{0,20}\bpermis\b|\bpermis\b.{0,12}\sou\s/.test(f) && parPermis(f, C)?.niv === 0) r = { ...r, niv: 1, note: "Votre CV ne cite pas le permis demandé." };
    const sorte = /\b(fimo|fco)\b/.test(f) && /\b(voyageurs|marchandises)\b/.exec(f)?.[1]; if (r.niv && sorte) { const autre = sorte === "voyageurs" ? "marchandises" : "voyageurs", l = C.lignes.map(fold).filter((x) => /\b(fimo|fco)\b/.test(x)); if (l.length && l.every((x) => x.includes(autre) && !x.includes(sorte))) r = { ...r, niv: r.niv - 1, note: `Votre CV cite la FIMO ou la FCO ${autre} : l'offre demande celle des ${sorte}.` }; }
    const vieux = r.niv === 2 && (e.categorie !== "diplome" || /\bssiap\b/.test(f)) ? perime(f, C, e.niveau === "obligatoire") : ""; if (vieux) { r.niv = 1; r.note = vieux; }
    if (r.niv === 2 && ["habilitation", "competence", "permis"].includes(e.categorie)) {
      const titres = [...f.matchAll(/\b(bnssa|bafa|bafd|psc ?1|pse ?[12]|sst|ssiap ?[123]?|haccp|aipr|fimo|fco|adr|afgsu|cnaps|certiphyto|acaced|caces|permis bateau|carte pro\w*)\b/g)].map((m) => m[1].replace(" ", " ?"));
      const lus = titres.length === 1 ? C.lignes.map(fold).filter((l) => new RegExp(`\\b${titres[0]}`).test(l)) : [];
      if (lus.length && lus.every((l) => /\ben formation\b|\bexamen\b|\ben cours\b(?! de valid)|\ben preparation\b|\binscrite? (a|au)\b/.test(l) && !/recycl|valable|valide|renouvel|a jour|\bobtenu|formation continue/.test(l))) r = { ...r, niv: 1, enCours: true, note: "Le CV indique ce titre en cours : il n'est pas encore obtenu." };
    }
    // Un titre exigé (diplôme, permis) seulement « en cours » ne lève pas le critère éliminatoire.
    if (r.enCours && e.eliminatoire && !profil.pourEtudiant) r.niv = 0;
    const statut = ["absente", "partielle", "presente"][r.niv];
    // Un critère exigé absent n'est pas forcément un critère que la personne n'a pas : le CV peut n'en rien dire.
    const absence = !e.eliminatoire || r.niv ? undefined : r.note === NON_OBTENU || r.note === PREVU ? "note" : r.enCours ? "encours" : /^Permis obtenu|suspendu/.test(r.note || "") ? "note" : dementi(e, cv) ? "nie" : "muet";
    const vecue = (l) => C.vecus.has(fold(l).trim()) || [...C.vecus].some((v) => v.length > 12 && fold(l).includes(v)), dit = (l) => r.re.some((re) => re.test(fold(l)));
    // Un indice tiré du parcours se montre dans le parcours : le métier visé en titre n'est pas une preuve.
    const ligne = sansDate(statut === "absente" ? null : r.ligne ? extrait(sansDate(r.ligne), combien(ideesDe(e.texte).flat())) : r.re ? extrait(sansDate((r.vecu && C.lignes.find((l) => vecue(l) && dit(l))) || C.lignes.find((l) => dit(l) && !C.titres.has(l)) || C.lignes.find(dit) || null), (x) => r.re.filter((re) => re.test(fold(x))).length) : (e.categorie === "experience" && preuve(C, r.termes || [], vecue)) || preuve(C, r.termes?.length ? r.termes : ideesDe(e.texte).flat()));
    return { ...e0, competence: e0.texte, exigence: e0.niveau, statut, ...(absence && { absence }), note: r.note || (statut === "absente" && e.categorie === "condition" && /ne postule[zs] pas si|jamais (fait|effectue|eu)/.test(fold(e.texte)) ? "Un CV ne le dit pas : vérifiez que cette règle vous permet de postuler." : statut === "absente" && e.categorie === "condition" ? "Un CV ne le dit pas toujours : si c'est votre cas, dites-le dans votre candidature." : ""), preuve: ligne };
  });

  // Une annonce courte ne dit que le travail : ses missions servent alors de demandes. Le même geste, dit avec d'autres mots, compte « en partie ».
  const muettes = correspondances.filter((c) => c.deMission && c.statut === "absente");
  if (muettes.length) missionsVues({ missions: muettes.map((c) => c.texte) }, cv).forEach((m, i) => { if (m.statut !== "absente") Object.assign(muettes[i], { statut: "partielle", preuve: m.preuve, note: "Votre CV montre un travail proche, avec d'autres mots : s'il s'agit bien de cela, reprenez ceux de l'offre." }); });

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

/** Ce qui précise sans changer la tâche : « main courante électronique », « DSN mensuelles et événementielles ». */
const NUANCE = /^(?:electron|inform|numeriq|mensue|hebdom|annuel|trimest|evenem|quotid|reguli|automat|manuel|mecaniq|dispos|courant|periodi|ponctue|divers|ensembl|collegu|general|neces|princip|simple|petit|grand|nouve|existan|interne|externe|eventu)/;
/** Les missions de l'offre, une par une, avec la ligne du CV qui montre que c'est déjà fait. Hors score : l'offre les décrit, elle ne les exige pas. */
// « Le réglage étant fait par le technicien », « des bouquets à la maison », « la vidange de ma voiture » : pas un travail que la personne a fait.
const PAR_AUTRUI = /[^,;.(]{0,140}\p{L}{3}(?:é|ée|és|ées|it|its|ite|ites)\s+par\s+(?:le|la|les|l['’]|un|une|notre|des)\s?(?:technicien|chauffagiste|électricien|plombier|comptable|cabinet|médecin|infirmi|titulaire|prestataire|sous-traitant|fournisseur|autre)[^,;.)]*/giu, CHEZ_SOI = /\b(?:a la maison|chez moi|mon jardin|ma (?:propre )?(?:voiture|moto)|mes (?:amis|proches|enfants|voisins)|en famille|pour (?:le |mon )?plaisir)\b/;
export function missionsVues(profil, cvTexte) {
  if (!profil.missions?.length) return [];
  const C = lireLeCv(String(cvTexte || "").replace(/\u00a0/g, " ")), vide = (g) => g.every((w) => estVide(w) || (w.length < 3 && !/\d/.test(w)));
  // Ce qui montre un travail fait : les expériences et les compétences. Ni les loisirs, ni l'adresse, ni un diplôme seul.
  const tete = new Set(C.lignes.slice(0, 4).filter((l) => !C.vecus.has(fold(l).trim()))), lignes = C.lignes.filter((l) => !C.jeux.has(l) && !C.titres.has(l) && !(tete.has(l) && C.lignes.length > 8)).flatMap((l) => (l.length > 150 || CHEZ_SOI.test(fold(l)) ? l.split(/(?<=[.;!?])\s+/) : [l])).map((l) => { const n = sansTiers(l.replace(PAR_AUTRUI, " ")); return { l, f: fold(n), s: enrichir(n) }; })
    .filter(({ l, f }) => !CHEZ_SOI.test(f) && !/@|\b0[1-9](?:[ .]?\d\d){4}\b/.test(l) && !(/\bpermis\b/.test(f) && f.length < 60) && !(/^(?:\W*(?:19|20)\d\d\W+)*(?:cap|bep|bac|bts|but|dut|licence|master|titre pro|diplome|brevet)\b/.test(f)) && !/^(?:je cherche(?! les? (?:pannes?|fuites?|defauts?))|recherche(?! (?:de |des |d )(?:pannes?|fuites?|defauts?|causes?|infos?|informations?|candidats?|fournisseurs?|clients?|prospects?|partenaires?|financements?))|objectif|disponib)/.test(f))
    .map((x) => ({ ...x, g: gestesDe(x.f), faible: PEU_SUR.test(x.f) }));
  const faits = new Set(lignes.filter((x) => !x.faible).flatMap((x) => [...x.g])), mots = new Set(lignes.flatMap((x) => [...x.s]));
  return profil.missions.map((texte, i) => {
    // Le but, le cadre et ce qui décrit l'objet ne sont pas la tâche : « des API qui alimentent l'application voyageurs », c'est écrire des API.
    const net = texte.replace(/\([^)]*\)/g, " "), court = net.replace(/^(.{14,}?),? (?:qui |dont |pour|afin d|selon|suivant|conformément|dans le respect|en respectant|sous l[ae'’]|dans une? |chaque|pendant|quand|lorsque|avec (?:le|la|les|l['’]|un|une|moi|nous)|en tenant compte|avant [dl]|au moment d|lors d(?!es changements? de (?:format|série|outil))|jusqu['’])(?:(?<=\s)|(?![\p{Ll}\p{M}])).*$/iu, "$1");
    // « Vous assurez votre service en respectant l'itinéraire » : si la tâche est dans la suite, on relit la phrase entière.
    let { gestes: g, reste } = lireMission(fold(court)); if (!g.length && court !== texte) { for (const t of [net, texte]) { const x = lireMission(fold(t)); if (x.gestes.length && !g.length) ({ gestes: g, reste } = x); } }
    const r = idees(reste).filter((x) => !vide(x) && !(g.length && x.every((w) => NUANCE.test(w) || estVide(w)))), poids = !g.length ? 1 : g.some(seSuffit) ? Math.min(0.35, 0.5 / (r.length || 1)) : 0.35, precis = g.some(seSuffit), pese = (k) => (precis && !seSuffit(k) ? 0.4 : 1), somme = (l) => l.reduce((n, k) => n + pese(k), 0), total = somme(g) + r.length * poids, dans = (k, s) => [...k].some((x) => s.has(x));
    let best = null, haut = 0;
    for (const x of lignes) { const n = somme(g.filter((k) => dans(k, x.g))) * (x.faible ? 0.5 : 1) + r.filter((h) => dans(h, x.s)).length * poids - (C.tetes.has(fold(x.l).trim()) ? 0.01 : 0); if (n > haut) { haut = n; best = x; } }
    const vus = g.filter((k) => dans(k, faits)), gn = vus.length, rn = r.filter((h) => dans(h, mots)).length, taux = total ? Math.max(somme(vus) + rn * poids * 0.7, haut) / total : 0;
    // Le même geste sur un autre objet (« installer des transats » pour « installer les appareils ») : en partie seulement.
    const ailleurs = r.length > 0 && !rn && ((r.length > 1 && gn < 2) || !g.some((k) => seSuffit(k) && dans(k, faits)));
    const statut = !best || taux < 0.28 ? "absente" : taux >= 0.62 && !ailleurs && (g.length ? g.some((k) => dans(k, best.g)) : haut >= Math.min(2, r.length)) ? "presente" : "partielle";
    return { id: `m${i + 1}`, texte, statut, preuve: statut === "absente" ? null : extrait(sansDate(best.l), (x) => { const k = gestesDe(fold(x)), s = enrichir(x); return g.filter((y) => dans(y, k)).length * 2 + r.filter((h) => dans(h, s)).length; }) };
  });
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
