// Vocabulaire du moteur : comment deux textes disent la même chose avec d'autres mots.
// SYNONYMES : même sens, dans les deux sens (« encaissement » et « tenue de caisse »).
// FAMILLES : un mot précis du CV prouve le mot général de l'offre (« serveuse » prouve la restauration, pas l'inverse).

/** Minuscules, sans accents ni apostrophes, et sans les marques d'écriture inclusive (« rigoureux(se) », « ponctuel·le »). */
export const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’'`´]/g, " ")
  .replace(/([a-z])\((?:e|ne|se|ve|le|te|fe|ere|euse|rice|trice|s|es|x)\)/g, "$1").replace(/([a-z])[·•‧](?:e|ne|se|ve|le|te|fe|he|que|ere|iere|euse|rice|trice|nes|les|ves|ses|euses|rices|trices|s|es)\b(?:[·•‧]s\b)?/g, "$1").replace(/([a-z]{4})\/(?:se|ne|euse|trice|ere|ve|e)\b/g, "$1");

export const STOP = new Set(("parfaitement avantage les des une un le la de du et en au aux pour par sur avec dans vous nous votre vos notre nos est sont ses son sa ce cette ces qui que dont ou plus moins tres bien etre avoir fait faire leur leurs afin chez entre sans sous tout tous toute toutes autre autres comme mais donc car pas ne se il elle ils elles on lui aussi selon vers depuis lors cas type "
  + "poste mission missions profil entreprise societe equipe equipes candidat candidate recherche recherchons recrute rejoindre rejoignez offre emploi travail sein cadre niveau "
  + "experience experiences minimum souhaite souhaitee souhaitees souhaites apprecie appreciee appreciees apprecies requis requise requises exige exigee exigees exiges indispensable indispensables obligatoire obligatoires imperatif imperative idealement serait seraient atout atouts bonus necessaire necessaires "
  + "assurer participer etes serez sera aurez avez devez devrez pouvez savoir capacite qualite qualites bonne bonnes bon bons grande grand nouveau nouvelle "
  + "maitrise maitriser connaissance connaissances connaitre disposez justifiez possedez titulaire idealement egalement notamment ainsi preference "
  + "premiere premier reussie significative similaire equivalent sens esprit bon bonne gout an ans annee annees mois validite aupres logiciel logiciels outil outils "
  + "the and for with you our").split(/\s+/));
/** Mots d'annonce qui entourent la demande sans la porter : « être à l'aise avec Excel » demande Excel. */
export const REMPLISSAGE = new Set(("aise notion notions pratique pratiquer utiliser utilisation utilisateur base bases solide solides reel reelle reels reelles vrai vraie parfait parfaite excellent excellente excellentes correct correcte forte fort divers diverses differents differentes environnement contexte tu toi ton ta tes te as es sais savez savoirs connais connaissez aimez aimes aime aimer justifies disposes maitrisez maitrises capable capables apte aptitude aptitudes "
  + "pouvoir peut peux peuvent faut fallait imperativement obligatoirement demande demandee demandes demandees attendu attendue attendus attendues essentiel essentielle essentiels essentielles important importante confirme confirmee confirmes veritable petit petite petits petites deja encore quelques tel telle telles tels jour lie liee lies liees relatif relatifs domaine domaines secteur metier metiers activite "
  + "ete une si vous meme ici tres peu assez faut simple simples principal principaux general generale rappel personne personnes gens quotidien quotidienne propre propres sait souhaitable permettant permettre maniere facon minimum nombreux nombreuses chaque travailler travaillez travailles contre pendant partir face besoin besoins point points pluridisciplinaire pluridisciplinaires fine pouvez venir compatible fonction suivi appris apprendre gestes geste reste montre juste quand regarde regardez joli jolie evidemment milieu qu soit derriere fera feront difference peur accepter acceptez acceptes occasionnel occasionnelle 1er 1ere 2e 2eme monde celui celle svp mode traditionnel traditionnelle artisanal artisanale classique moderne pro professionnel professionnelle professionnels professionnelles difficulte difficultes evidement quelqu rdv couramment vraiment utilisez utilises habitude habitudes partie non faible confirmee confirme bosse bosser bossez je aimerais aimerait aimerions souvent toujours passer mener situation situations rester contenir supporter gros grosse repete repetee repetes jongler jonglez familier familiers familiere sache saches puisse puisses soit ideal ideale aimerait aimerions voudrait voudrions ayez soyez inconnu inconnus inconnues ecris maison faites fais preuve servir limiter reglementation").split(/\s+/));

// Même idée sous deux formes : « rigoureux » dans le CV répond à « rigueur » dans l'offre.
const LEMMES = { __proto__: null, joue: "jouer", jouais: "jouer", joues: "jouer", jouez: "jouer", terminologie: "vocabulaire", resto: "restaurant", restos: "restaurant", rigoureux: "rigueur", rigoureuse: "rigueur", rapide: "rapidite", rapides: "rapidite", souriant: "sourire", souriante: "sourire",
  dynamique: "dynamisme", curieux: "curiosite", curieuse: "curiosite", motive: "motivation", motivee: "motivation",
  vendeur: "vente", buyer: "acheteur", buyers: "acheteur", acheteuse: "acheteur", achats: "acheteur", achat: "acheteur", sales: "commercial", waiter: "serveur", waitress: "serveur", driver: "chauffeur", developer: "developpeur", manager: "manager", vendeuse: "vente", vendre: "vente", vendu: "vente", vends: "vente", ventes: "vente", vendeurs: "vente", travailler: "travail",
  ponctuel: "ponctualite", ponctuelle: "ponctualite", autonome: "autonomie", autonomes: "autonomie", discret: "discretion", discrete: "discretion",
  organise: "organisation", organisee: "organisation", organiser: "organisation", reactif: "reactivite", reactive: "reactivite", patient: "patience", patiente: "patience",
  bienveillant: "bienveillance", bienveillante: "bienveillance", pedagogue: "pedagogie", aimable: "amabilite", gamin: "enfant", gamins: "enfant", gosses: "enfant", momes: "enfant", bambins: "enfant", marmots: "enfant", polyvalent: "polyvalence", polyvalente: "polyvalence",
  gerer: "gestion", gere: "gestion", gestionnaire: "gestion", conduire: "conduite", conducteur: "conduite", conductrice: "conduite", conduis: "conduite", rediger: "redaction", redige: "redaction", redactionnel: "redaction", redactionnelles: "redaction",
  livrer: "livraison", livreur: "livraison", livreuse: "livraison", livraisons: "livraison", peintre: "peinture", peindre: "peinture", lire: "lecture", lis: "lecture", lisez: "lecture", ecrire: "ecriture", ecrit: "ecriture", ecrits: "ecriture",
  souder: "soudure", soudeur: "soudure", soudeuse: "soudure", soudage: "soudure", soudures: "soudure", nettoyer: "nettoyage", encadrer: "encadrement", encadre: "encadrement", coiffeur: "coiffure", coiffeuse: "coiffure", coiffer: "coiffure",
  boucher: "boucherie", bouchere: "boucherie", boulanger: "boulangerie", boulangere: "boulangerie", patissier: "patisserie", patissiere: "patisserie", cuisinier: "cuisine", cuisiniere: "cuisine",
  accompagner: "accompagnement", accompagne: "accompagnement", former: "formation", formateur: "formation", formatrice: "formation", animer: "animation", animateur: "animation", animatrice: "animation", anime: "animation",
  negocier: "negociation", negociateur: "negociation", negociatrice: "negociation", concevoir: "conception", concu: "conception", planifier: "planification", planning: "planification", plannings: "planification",
  installer: "installation", installateur: "installation", reparer: "reparation", reparations: "reparation", controler: "controle", controleur: "controle", acheter: "achat", acheteur: "achat", acheteuse: "achat", achats: "achat",
  comptable: "comptabilite", comptables: "comptabilite", surveiller: "surveillance", surveillant: "surveillance", surveillante: "surveillance", analyser: "analyse", analyses: "analyse", analyste: "analyse", analyst: "analyse", prospecter: "prospection", carreleur: "carrelage", couvreur: "couverture", mecanicien: "mecanique", mecanicienne: "mecanique", secretaire: "secretariat", charpentier: "charpente", charpentiere: "charpente", demenageur: "demenagement", demenageuse: "demenagement", taille: "taille", tailler: "taille", braser: "brasure", brasage: "brasure", serveur: "service", serveuse: "service", juriste: "juridique", immobiliere: "immobilier" };
export const words = (s) => fold(s).replace(/\blibre[ -]service\b/g, "libreservice").split(/[^a-z0-9+#]+/).map((w) => LEMMES[w] || w).filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
// Le métier et son domaine ont la même racine : maçon et maçonnerie, plombier et plomberie, menuisier et menuiserie.
const metierDe = (w) => { const m = /^(chant|quart|dern|entr|atel|part)ier/.test(w) ? null : /^([a-z]{4,}?)(n)?\2?(erie|iere|ier)s?$/.exec(w); return m ? m[1] + (m[2] || "") : w; };
// Six lettres suffisent presque toujours à reconnaître un mot sous ses formes ; ces paires-là se confondaient (« secrétaire » et « secret »).
const DISTINCTS = /^(informati[qc]|particulier|conditionn|comptag|secreta|chauffeur|international|interieur|fourniss|fournitu|fournil|montagn|materiau|transpal|etablissem|reservat|marchand|contrast|creativ|partiel|equipem)/;
export const stem = (x) => { const k = DISTINCTS.exec(x); if (k) return k[1] + "_"; const w = metierDe(x); const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };
export const racinesDe = (s) => [...new Set(words(s).map(stem))];

const FAMILLES = [
  // Un métier prouve le geste qui le définit : le carreleur pose, le cariste conduit, le tuteur encadre.
  [/\b(carreleu(r|se)s?|soliers?|plaquistes?|menuisi(er|ere)s?|poseu(r|se)s?|couvreu(r|se)s?|vitriers?|chauffagistes?|installat(eur|rice)s?|facadiers?|moquettistes?)\b/, "pose installation montage"],
  [/\b(soudeu(r|se)s?)\b/, "soudure"],
  [/\b(employe\w* (commercial\w*|(de )?libre service|de rayon)|rayons? (frais|cremerie|surgeles?|epicerie|boissons?|liquides?|fruits et legumes|boucherie)|elss?)\b/, "=gms"],
  [/\b(meubles? froids?|temperatures? (des|de la|du) (meubles?|vitrines?|chambres?|frigos?))\b/, "=frigo"],
  [/\bequipes? tournantes?\b|\bmatin\b.{0,14}\bapres midi\b.{0,8}\bnuit\b/, "3x8 horaires"],
  [/\b(jquery|react(\.?js)?|vue\.?js|angular|typescript)\b/, "javascript"],
  [/\b(crm|signature electronique|agenda partage|pack office|suite office|office 365|excel|google workspace|bureautique)\b/, "=numerique"],
  [/\bfournil\b/, "boulangerie"],
  [/\b(double ecran|mots?( par| ?\/ ?)? ?min\w*|salesforce|hubspot|crm)\b/, "=ordinateur"],
  // La preuve concrète, et le mot général que l'offre emploie.
  [/\b(commercia\w*|vendeu\w*|technico commercia\w*) itinerant\w*|\bporte a porte\b|\bportes? poussees?\b|\bchez le (client|prospect)\b|\bzones? (industrielles?|artisanales?|commerciales?)\b/, "terrain"],
  [/\bobjectifs? .{0,14}(atteints?|depasses?|realises?)\b|\b(atteint|depasse|realise) (mes |les |tous )*objectifs\b/, "objectifs atteindre vente"],
  [/\b(parpaings?|briques?|moellons?|agglos?)\b/, "maconnerie"],
  [/\b(pose|raccordement|installation|remplacement|depannage)\b.{0,30}\b(lavabos?|wc|douches?|baignoires?|chauffe.?eau|mitigeurs?)\b/, "raccordement appareils sanitaires pose installation"],
  [/\bsaisi(e|s|r|es)\b.{0,25}\b(commandes?|factures?|dossiers?|fiches?|informatique|bons?)\b/, "saisie donnees"],
  [/\b(leve.?personne|leve.?malade|verticalisateur|aide a la marche|aide aux transferts?|transferts? (lit|fauteuil|au leve))\b/, "mobilite mobilisation aide deplacement"],
  [/\b(menage|repassage|nettoyage)\b.{0,30}\b(chez (les |des )?particuliers|a domicile|chez .{0,12}personnes agees)\b/, "=logement entretien logement domicile"],
  [/\blivr\w+\b.*\bparticuliers\b/, "livraison domicile"],
  [/\b(livreu(r|se)s?|livraisons?|chauffeu(r|se)s?)\b.*\b(vl|fourgons?|camionnette|utilitaires?|vehicules? legers?)\b/, "conduite vehicule leger"],
  [/\b(installat\w*|installe\w*|configur\w*|prepar\w*|masteris\w*)\b.{0,25}\b(pc|ordinateurs?|postes? (de travail|informatiques?|utilisateurs?))\b/, "installation postes travail informatique"],
  [/\b(appels? sortants?|phoning|teleprospect\w*|cold ?call\w*)\b/, "=prospection =telephone prospection telephone"],
  [/\bnegoci\w*\b.{0,20}\b(contrats?|prix|tarifs?|achats?|clients?|fournisseurs?|conditions|marges?)\b/, "=negociation negociation commerciale"],
  [/\bcommunity manage\w*\b/, "gestion animation"],
  [/\b(repassages?|repasser|repasseu(r|se)s?)\b/, "=linge linge"],
  [/\b(linger(e|ie|ier)s?|blanchisserie|blanchisseu\w+|pressing|entretien (du |de )?linge|traitement du linge)\b/, "=repassagelinge"],
  [/\b(tontes?|tondeuses?|tondre|tailles? (de |des |d une )?(haies?|arbustes?)|tailles? haies?)\b/, "=vert"],
  [/\b(jardinier\w*|paysagiste\w*|entretien (de |des |d )?(espaces? verts?|jardins?|parcs?)|(ouvrier\w*|agent\w*) (des |d |en )?espaces? verts?)\b/, "=haies =tontepelouse"],
  [/\b(articles?|newsletters?|fiches? produits?)\b.{0,20}\b(blogs?|newsletters?|sites?|web|linkedin|seo)\b/, "=contenus redaction contenus web"],
  [/\b(cueill\w*|recolt\w*|ramass\w*|vergers?)\b.{0,30}\b(pommes?(?! de terre)|cerises?|fraises?|peches?|abricots?|poires?|prunes?|kiwis?|framboises?|melons?)\b/, "fruits"],
  [/\b(traites?|alimentation|nourri\w*|paillage|pansage|elevage|soins?)\b.{0,30}\b(vaches?|brebis|chevres?|troupeaux?|porcs?|truies?|volailles?|chevaux|veaux?|genisses?|bovins?)\b/, "soins animaux"],
  [/\b(tele ?conseill\w+|teleoperat\w+|televendeu\w+|charge\w* de clientele a distance)\b/, "telephone relation client appels"],
  [/\b(mecanicien(ne)?s? d entretien|agents? d entretien industriel(le)?|electromecanicien(ne)?s?|depanneu(r|se)s? industriel(le)?s?)\b/, "maintenance"],
  [/\b(cableu(r|se)s?|tableautiers?)\b/, "cablage armoire tableau electrique"],
  [/\b(caristes?)\b/, "conduite chariot elevateur"],
  [/\b(tractoristes?)\b/, "conduite tracteur"],
  [/\b(chauffeu(r|se)s?|conduct(eur|rice)s?|livreu(r|se)s?|routi(er|ere)s?|ambulanci(er|ere)s?|taxi|vtc)\b/, "conduite"],
  [/\b(livreu(r|se)s?)\b/, "livraison colis"],
  [/\b(employe\w* (de rayon|(en |de )?libre service|commercia\w+)|mise en rayon|vendeu(r|se)s?|caissi(er|ere)s?|hote\w* de caisse)\b/, "magasin"],
  [/\b(tuteurs?|tutrices?|tutorat|maitres? d apprentissage)\b/, "encadrement formation apprenti"],
  [/\b(auxiliaires? de vie|aides? a domicile|aides?[ -]soignant\w*|aesh|avs|advf)\b/, "accompagnement aide"],
  [/\b(aesh|esat|ime|itep|ulis|foyer de vie)\b/, "handicap handicape accompagnement"],
  [/\b(auxiliaires? de puericulture|assistantes? maternelles?)\b/, "change biberon soins bebe"],
  [/\b(professeur\w*|enseignante?s?|institut(eur|rice)s?|profs?)\b/, "enseignement =enseigner"],
  [/\b(patissi(er|ere)s?|patisserie)\b/, "dessert patisserie"],
  [/\b(ssiap)\b/, "securite incendie"],
  [/\b(bio ?nettoyage)\b/, "surface desinfection"],
  [/\b(tours? cn|tourneu(r|se)s?|fraiseu(r|se)s?|fraisage|centres? d usinage)\b/, "usinage"],
  [/\b(sage(?! femme)|cegid|ebp|ciel compta|quadra\w*|isacompta|pennylane|quickbooks|coala)\b/, "logiciel comptabilite comptable compta"],
  [/\b(html ?5)\b/, "html"],
  [/\b(css ?3)\b/, "css"],
  [/\b(power ?bi|tableau software|statisti\w+|data analyst\w*|sql)\b/, "donnee"],
  [/\b((responsable|chef\w*|directeur|directrice|manager|gerante?)\b.{0,50}\b\d+ (vendeu\w+|personnes|salaries|collaborat\w+|agents|employes|techniciens|ouvriers)|\d+ (personnes|salaries|collaborat\w+|agents) (encadre\w*|sous ma responsabilite)|chef\w* d equipe|chef de rayon)\b/, "=equipe"],
  // Outils et gestes de métier : le mot précis du CV prouve le mot général de l'offre, jamais l'inverse.
  [/\b(autolaveuses?|monobrosses?|bionettoyage|desinfection)\b/, "=proprete hygiene desinfection"],
  [/\b(react|vue ?js|angular|svelte|next ?js)\b/, "framework front frontend javascript"],
  [/\b(spring( boot)?|django|laravel|symfony|express|rails|nest ?js|flask|fastapi)\b/, "framework back backend"],
  [/\b(docker|kubernetes|podman|openshift)\b/, "conteneur conteneurisation orchestration"],
  [/\b(aws|azure|gcp|google cloud)\b/, "cloud hebergement"],
  [/\b(terraform|ansible|puppet|chef infra)\b/, "automatisation infrastructure"],
  [/\b(vmware|vsphere|hyper ?v|proxmox)\b/, "virtualisation serveur"],
  [/\b(cisco|vlans?|switchs?|routeurs?|firewalls?|pare ?feux?|dhcp|dns|vpn)\b/, "reseau reseaux informatique"],
  [/\b(zabbix|nagios|centreon|grafana|prometheus)\b/, "supervision"],
  [/\b(mongodb|postgres\w*|mysql|mariadb|oracle|sql server)\b/, "donnee base sgbd"],
  [/\b(power ?bi|looker|qlik\w*|metabase|tableau software|data ?studio)\b/, "visualisation dataviz decisionnel =reporting"],
  [/\b(abaqus|ansys|nastran)\b/, "calcul simulation"],
  [/\b(fanuc|heidenhain|siemens 8\d\d)\b/, "commande numerique usinage programmation"],
  [/\b(pieds? a coulisse|micrometres?|metrologie|projecteurs? de profil|tridimensionnelle)\b/, "mesure metrologie =controlequalite"],
  [/\b(mini[ -]?pelles?|pelleteuses?|chargeuses?|tombereaux?|compacteurs?|tractopelles?|manitou|telescopiques?)\b/, "engin conduite chantier"],
  [/\b(saignees?|tirages? de cables?|passages? de (gaines|cables)|appareillages? electriques?)\b/, "=elec"],
  [/\b(cuissons?|grillades?|grill|sauces?|entrees froides|plats chauds)\b/, "cuisine preparation cuisson"],
  [/\b(photoshop|illustrator|indesign|canva|affinity)\b/, "graphisme creation visuel pao"],
  [/\b(developpeu\w*|full ?stack|devops|programmeu\w*)\b/, "informatique"],
  [/\b(isometriques?|(schemas?|plans?) (unifilaires?|d execution|electriques?))\b/, "=plans"],
  [/\b(photoshop|illustrator|indesign|lightroom|premiere pro|after effects)\b/, "adobe suite creative"],
  [/\b(cordistes?|couvreurs?|couvreuses?|echafaud\w*|nacelles?|elagueurs?|elagueuses?|elagage|charpentier\w*|eoliennes?)\b/, "=hauteur"],
  [/\b(sanitaires|robinetterie|chauffe[ -]?eau|reseaux? d eau|canalisations?|plombiers?)\b(?! et sociales)/, "plomberie"],
  [/\bbarb(ier|ière|iere|er)s?\b/, "=coupe homme barbe"],
  [/\b(baby[ -]?sitt\w*|nounou|nourrice|assistante? maternel\w*|garde periscolaire)\b/, "garde enfant enfants"],
  [/\b(blogs?|seo|newsletters?|sites? (web|internet))\b/, "web"],
  [/\b(secretari\w*|secretaires?|assistante? (administrati\w*|de direction)|agente? administrati\w*)\b/, "administratif administrative gestion"],
  [/\b(esc|hec|essec|edhec|escp|kedge|neoma|skema|audencia|em (lyon|normandie)|grande ecole|business school|ecole (superieure )?de commerce)\b/, "commerce ecole management"],
  [/\b(mco|ndrc|muc|nrc)\b/, "commerce commercial vente"], [/\b(bts|btsa|but|dut|titre|bac pro) (tc|techniques? de commercialisation)\b/, "commerce commercial vente marketing"],
  [/\bgpme\b/, "gestion pme administratif"], [/\b(bts|titre) sam\b/, "administratif gestion"], [/\b(but|dut) gea\b/, "gestion entreprise administration"], [/\b(bts|btsa) gtla\b/, "transport logistique"], [/\b(but|dut) mmi\b/, "multimedia web communication"], [/\b(but|dut) gaco\b/, "gestion administratif commercial"], [/\bsp3s\b/, "sanitaire social"], [/\bbts sio\b/, "informatique"], [/\b(bts|bac pro) mhr\b/, "hotellerie restauration"], [/\bbts pi\b/, "immobilier"], [/\bbts esf\b/, "social"],
  [/\b(google analytics|ga4|matomo)\b/, "analytics audience statistique web"],
  [/\b(saisie (de |des |d )?(factures?|ecritures?)|rapprochements? bancaires?|lettrage|comptabilite (clients?|fournisseurs?))\b/, "comptabilite comptable"],
  [/\b(workday|sirh|lucca|adp|peopledoc|talentsoft)\b/, "sirh logiciel"],
  [/\b(biberons?|changes|goutes?|siestes?)\b/, "enfants soins bebe"],
  [/\b((circuits?|ramassages?|transports?) (scolaires?|colleges?)|collegiens?|lyceens?|minimes|benjamins|poussins|colonies? de vacances|colos?|periscolaire|centres? de loisirs|baby.?sitting|scouts?)\b/, "enfants jeunes =ados"],
  [/\b(dsn|silae)\b/, "=paie"],
  [/\b(netsoins|titanweb|osiris|dxcare|hopital manager|crossway|teranga)\b/, "logiciel soins =dossierpatient"],
  [/\b(aide a la toilette|toilettes?(?= ?(,|au lit|completes?|des (residents|patients)))|escarres?|nursing|changes)\b/, "confort soins =toilette"],
  [/\b(troubles cognitifs|deambulation|unites? protegees?|cantou|demences?)\b/, "alzheimer"],
  [/\b(tia portal|step ?7|simatic)\b/, "automate automatisme siemens"],
  [/\b(lightspeed|l addition|zelty|tiller|cashpad)\b/, "caisse tactile =caisse"],
  [/\b(diagnostics? financiers?|analyses? financieres?|etudes? des comptes|bfr|soldes intermediaires)\b/, "=bilan compte resultat"],
  [/\bdemenag\w*|\bmanut\b/, "manutention"],
  [/\b(excel|google sheets?|libreoffice calc)\b/, "=tableur"],
  [/\b(jira|mantis|redmine|bugzilla|youtrack|trello)\b/, "=suivibugs"],
  [/\b(dcg|dscg|expertise comptable)\b/, "comptabilite gestion finance"],
  [/\b(repar(e|er|es|ation|ations)|retap\w*|remis\w* en etat|renov\w*|bricol\w*)\b/, "=bricolage"],
  [/\binjecteurs?\b|\bmoteurs? diesel\b/, "diesel"],
  [/\brobots? cartesiens?\b/, "axe"],
  [/\bmaintenance des (vehicules|materiels|systemes|equipements)\b/, "=mecanique"],
  [/\basvp\b/, "surveillance securite"],
  [/\bnatation scolaire|\b(cours|lecons?) (de natation|d aqua\w+)/, "enseignement enfants natation"],
  [/\b(chef\w*(?! (de (rang|partie|projets?|chantier|cuisine|produits?)|d (equipe|atelier)))|responsable)\b/, "chef responsable"],
  [/\b(epi|equipements? de protection|gilet|chaussures de securite|casque|securite)\b/, "=consignes"],
  [/\b(excel|word|powerpoint|outlook|pack office|suite office|bureautique)\b/, "office pack bureautique informatique =ordinateur"],
  [/\b(pack office|suite office|office 365|microsoft 365)\b/, "=texte =tableur messagerie"],
  [/\b(sap|sage|cegid|odoo|navision|divalto|ebp|dynamics|oracle|sylob|proginov)\b/, "erp =ordinateur"],
  [/\b(salesforce|hubspot|zoho|pipedrive|dynamics)\b/, "crm"],
  [/\b(rh|ressources humaines)\b/, "rh ressources humaines"],
  [/\b(ehpad|geriatri\w*|personnes? agees?|maison de retraite)\b/, "geriatrie ehpad personnes agees"],
  [/\b(creches?|micro creches?|multi accueil|petite enfance|puericultu\w*|assistante? maternel\w*|jeunes enfants|atsem|maternelle)\b/, "jeunes enfants petite enfance creche"],
  [/\b(entrepots?|logistique|preparat\w* de commandes|cariste|magasinier|palettiers?|picking|mise en stock|depots? de (pieces|materiaux|marchandises|stockage)|quais? de (chargement|dechargement)|manutentionnaire)\b/, "entrepot logistique"],
  [/\b(informatique|developpe\w*|logiciels?|numerique|programmation|web|si|systemes? d informations?|ordinateurs?|full stack|front|back|react|javascript|php|python)\b/, "informatique developpement"],
  [/\b(restaurants?|restauration|brasserie|bistrot|pizzeria|creperie|traiteur|cuisine|cuisinier\w*|commis|serveu\w*|plongeu\w*|chef\w* de (rang|partie))\b/, "restauration"],
  [/\b(chantiers?|btp|batiment|gros oeuvre|macon\w*|travaux publics|vrd|coffr\w*|charpent\w*|couvreur|plaquiste|electricien)\b/, "chantier btp batiment"],
  [/\b(magasins?|boutiques?|commerce|vente|vendeu\w*)\b/, "vente commerce magasin"],
  [/\b(serveu\w*|chef\w* de rang|barman|barmaid|limonadier)\b/, "service salle bar"],
  [/\b(prospect(?!us)\w*|commercia(l|le|ux)\b(?! aide)|attach\w* commercial\w*|negociateur)\b/, "commercial vente client negociation"],
  [/\b(infirmier\w*|aide soignant\w*|ide\b|ash\b|hopital|clinique(?! veterinaire)|ehpad|ssr|chu)\b/, "soins sante hospitalier medical"],
  [/\b(tig|mig|mag|arc|semi auto)\b(?=.*soud|.*inox|.*acier)|\bsoud\w*/, "soudure"],
  [/\b(ecole|college|lycee|scolaire|classe|eleves?)\b/, "scolaire ecole enseignement"],
  [/\b(usine|laiterie|abattoir|conserverie|biscuiterie|cartonnerie|papeterie industrielle|fonderie|scierie|sucrerie|raffinerie|imprimerie|ligne (de production|de conditionnement|automatisee?s?)|production|agroalimentaire|conditionnement|3x8|2x8)\b/, "industrie industriel production usine"],
  [/\b(alimentaire|agroalimentaire|agro ?alimentaire|laiteries?|fromageries?|abattoirs?|conserveries?|biscuiteries?|salaisons?|sucreries?|minoteries?|chocolateries?|industrie alimentaire)\b/, "alimentaire agroalimentaire"],
  [/\b(mairie|communaute (de communes|d agglomeration)|agglomeration|conseil (departemental|regional)|departement|prefecture|metropole|collectivite\w*|ville de)\b/, "collectivite territoriale territorial administration publique"],
  [/\b(tableaux? croises?|tcd|recherchev|vlookup|macros?|vba)\b/, "excel tableaux croises dynamiques"],
  [/\b(camion|poids lourds?|spl|pl\b|semi|porteur|fco|fimo)\b/, "conduite poids lourd routier"],
  [/\b(guard|securite|gardiennage|agent de prevention|rondes?|cnaps|ssiap|portier|videur)\b/, "securite surveillance gardiennage"],
];
const SYNONYMES = {
  // Laver n'est pas repasser, tondre n'est pas tailler une haie : chaque geste a son groupe, et le métier vaut les deux (voir FAMILLES).
  repassagelinge: /\b(repassages?( (de |du )?linge)?|repasser( (le |du |les |des )?(linge|vetements?|chemises?))?)\b/g,
  haies: /\b(tailles? (de |des |d une )?(haies?|arbustes?|buissons?)( et (de |des |d )?(haies?|arbustes?|buissons?))?|tailles? haies?|(?:taill\w*|tailles?) (?:de |des |les |d )?(?:haies?|arbustes?|rosiers?|buissons?|arbres?))\b/g,
  tontepelouse: /\b(tontes?( (de |des |du |d une )?(pelouses?|gazons?|espaces verts))?|tondeuses?|tondre( (les |des |la |le |une )?(pelouses?|gazons?))?)\b/g,
  vitrine: /\b((tenue|gestion|mise en place|realisation|montage|decoration|amenagement) (de |des |du )?vitrines?|merchandis\w*|vitrines?)\b/g,
  prisecommande: /\bprises? (de |des )?commandes?\b/g,
  receptionmarchandises: /\b((reception|receptionner|dechargement)( et (le |la |du |de )?(controle|rangement|stockage|verification))? (de |des |du )?(marchandises?|livraisons?|commandes? fournisseurs?|arrivages?))\b/g,
  courrier: /\b((gestion|traitement|tri|distribution|ouverture|enregistrement|affranchissement|envoi)( et (le |la |l )?\w+)? (de |des |du )?(courriers?|plis))\b/g,
  cloture: /\b((participation (a |aux? )(la |les )?)?clotures? (mensuelles?|annuelles?|comptables?|trimestrielles?|(de |des |d )(comptes|exercice|bilans?))( et (mensuelles?|annuelles?))?|arretes? (de |des )?comptes|liasses? fiscales?)\b/g,
  transmissions: /\btransmissions? ((ecrites?|orales?|ciblees?|quotidiennes?)( et (ecrites?|orales?))?|d informations|(a l |aux? )?(equipes?|collegues|infirmi\w+))\b/g,
  sanitairesnet: /\b((nettoyage|entretien|desinfection|lavage) (de |des |du )?(\w+ et (de |des )?)?(sanitaires|toilettes|wc))\b/g,
  resa: /\b((gestion|prises?|saisie|suivi|enregistrement) (de |des )?reservations?|reservations? (par|sur|telephoniques?|en ligne|clients?)|reservations?|booking)\b/g,
  logement: /\b(entretien (de |des |du )?(logements?|domiciles?|maisons?|cadre de vie|lieu de vie)|menage (a domicile|chez .{0,14}(particuliers|personnes agees))|aide menagere)\b/g,
  recolte: /\b(recoltes?|cueillettes?|cueill\w+|vendang\w*|moissons?|ramassages? (de|des) (fruits|legumes|pommes))\b/g,
  linge: /\b((entretien|lavage|repassage|traitement|tri|pliage) (du |de )?linge|repassage|repasser|linger(e|ie|ier)s?|blanchisserie|blanchisseu\w+|pressing)\b/g,
  arrivees: /\b(check[ -]?(in|out)s?|arrivees? et (des |les )?departs?|accueil des arrivants)\b/g,
  prethabitat: /\b((credits?|prets?) (immobiliers?|habitat))\b/g,
  contenus: /\b((creation|production|redaction|conception) (de |des |d )?(contenus?|posts?|publications?|videos?)|creat(eur|rice)s? de contenus?|contenus? (editoriaux|web|videos?|digita\w+))\b/g,
  voyages: /\b((organisation|reservations?|gestion|planification) (de |des |les |du |d )*(deplacements?|voyages?|trains?|hotels?|billets?( de (train|avion))?))\b/g,
  numerique: /\b((commandes?|tours?|fraiseuses?|machines?|centres?) (numeriques?|cn|cnc)|cnc|cn)\b/g,
  manuel: /\b((travail|travaux|metiers?|activites?) manuel(le)?s?|manuel(le)?s$|bricol(age|er)\w*)\b/g,
  // Gestes de métier dits autrement, par domaine.
  constantes: /\b((prises? (de |des )?)?(constantes|(tension|pouls|temperature|saturation|glycemie)( et (la |le )?|,? )(tension|pouls|temperature|saturation|glycemie)|parametres vitaux|signes vitaux)|tension arterielle|saturation)\b/g,
  viequotidienne: /\b((actes?|gestes?|taches?) (essentiels? )?(de |de la )?(la )?vie (quotidienne|courante)|aide(r)? (au|aux) (lever|coucher|levers?|couchers?)|lever,? coucher|aide a l habillage|habillage)\b/g,
  findevie: /\b(fins? de vie|soins? palliatifs?|palliatifs?)\b/g,
  projetperso: /\b(projets? (de vie|de soins?|d accompagnement|personnalises?|individualises?|educatifs?( individualises?)?))\b/g,
  fidelite: /\b(fidelis\w*|cartes? de fidelite|programmes? de fidelite)\b/g,
  additionnel: /\b(ventes? (additionnelles?|complementaires?|croisees?)|cross ?sell\w*|up ?sell\w*)\b/g,
  ouverturefermeture: /\b(ouverture,? (et )?(la )?fermeture|(ouvertures?|fermetures?)( et (de |la |les )?(ouvertures?|fermetures?))? (du|de la|de l|de|des) (magasin|boutique|caisses?|restaurant|salon|etablissement|point de vente|site))\b/g,
  reporting: /\b(reportings?|kpis?|indicateurs?( de (performance|vente|suivi|gestion|production|qualite))?|tableaux? de bord)\b/g,
  agenda: /\b(((gestion|tenue|organisation|suivi|prise) (de |des |d |du |l |les )*)?(agendas?|rendez[ -]vous|rdv))\b/g,
  archivage: /\b(archiv\w*|classements?( des? (dossiers?|documents?|factures?))?|numerisation)\b/g,
  compterendu: /\b(comptes? rendus?|proces verba(l|ux)|pv de (reunion|seance|chantier))\b/g,
  notefrais: /\b(notes? de frais|ordres? de missions?)\b/g,
  fiscal: /\b((declarations? (de |fiscales? )?)?tva|declarations? fiscales?|liasses? fiscales?)\b/g,
  rapprochement: /\b(rapprochements? (bancaires?|comptables?)|lettrages?)\b/g,
  accueilnouveaux: /\b(onboarding|(accueil|integration|formation) (des |de |du |d )*(nouve\w+|arrivants?|recrues?)( \w+)?)\b/g,
  api: /\b(apis?( rest\w*)?|graphql|web ?services?)\b/g,
  reglage: /\b(reglages?|changements? (de |d )(series?|formats?|outils?|outillages?|fabrication)|smed)\b/g,
  gammeoperatoire: /\b(gammes? (operatoires?|de (fabrication|montage|maintenance|usinage))|modes? operatoires?|fiches? techniques?|dossiers? de fabrication|fiches? (d instructions?|de poste))\b/g,
  tachygraphe: /\b((chrono)?tachygraphes?|rse transport|temps de conduite)\b/g,
  arrimage: /\b(arrim\w*( (du |de |des |le |les |la )?(chargements?|charges?|marchandises?|colis))?|sanglages?|bachages?|calages?)\b/g,
  doctransport: /\b(lettres? de voiture|cmr|documents? de (transport|livraison|bord)|bons? de livraison)\b/g,
  quai: /\b((gestion|preparation|suivi|organisation) des (?=expeditions?\b))?((receptions?|dechargements?|chargements?)( et (l )?expeditions?)? (de |des |d )*(marchandises?|colis|livraisons?|camions?)|expeditions?( de (colis|marchandises|commandes))?)\b/g,
  ensalle: /\b((dress(age|er)|mise en place) (de |des |la |les )*(tables?|salles?)|debarrass\w*)\b/g,
  plonge: /\b(plonges?|plongeu(r|se)s?|lave vaisselle|batterie de cuisine)\b/g,
  petitdej: /\b(petits? dejeuners?|buffets?)\b/g,
  vin: /\b(vins?|sommell\w*|oenolog\w*|accords? mets)\b/g,
  vitres: /\b((nettoyages?|lavages?|entretien) (de |des |du )?(vitres?|vitreries?|baies vitrees)|vitres?|vitreries?|laveu(r|se) de vitres)\b/g,
  eveil: /\b((activites?|ateliers?|jeux) (d eveil|manuel\w*|ludiques?|educati\w+|creati\w+|de loisirs?|de motricite)|grands jeux|motricite)\b/g,
  controleacces: /\b(controles? d acces|filtrages?|palpations?)\b/g,
  maincourante: /\b(mains? courantes?|rapports? d (incident|intervention)s?)\b/g,
  videosurveillance: /\b(videosurveillance|videoprotection|cameras?|pc securite)\b/g,
  culturelegumes: /\b(semis|repiquages?|desherbages?|binages?|cultures? (maraicheres?|legumieres?|sous serre)|maraich\w*)\b/g,
  irrigation: /\b(irrigation|arrosages?)\b/g,
  charte: /\b(chartes? graphiques?|identites? visuelles?|logotypes?|logos?)\b/g,
  relationpresse: /\b((communiques?|dossiers?|relations?) (de |avec la )?presse|attachee? de presse)\b/g,
  evenement: /\b(evenements?|evenementiels?|seminaires?|salons? (professionnels?|etudiants?)|festivals?)\b/g,
  appro: /\b(approvisionnements?|approvisionn\w*|commandes? fournisseurs?|passations? de commandes?|reappro\w*)\b/g,
  autolaveuse: /\b(autolaveuses?|monobrosses?)\b/g,
  murs: /\b(toiles? de verre|fibres? (de verre|a peindre)|intisses?|papiers? peints?|revetements? muraux|tapisser)\b/g,
  parquet: /\b(parquets?|stratifies?|parqueteur)\b/g,
  soutienscolaire: /\b(soutien scolaire|cours particuliers|aide aux devoirs|accompagnement (a la scolarite|scolaire))\b/g,
  tableur: /\btableurs?\b/g,
  suivibugs: /\b((outils? |logiciels? )?(de |d )?(suivi|gestion|remontee) (de |des |d )(bugs?|anomalies|tickets)|bug ?track\w*)\b/g,
  bricolage: /\b(bricol\w*)\b/g,
  cpg: /\b(chromatographie (en )?phase gazeuse|cpg|gc ?(ms|fid))\b/g,
  clhp: /\b(chromatographie (en phase )?liquide( haute performance)?|u?hplc|clhp)\b/g,
  etalonnage: /\b(etalon(s|n\w*)?|calibr(age|ages|er|ation|ations)|(verifi\w*|controle) .{0,14}(balances?|ph ?metres?|appareils? de mesure|instruments? de mesure)|appareils? de mesure)\b/g,
  chimiques: /\b(produits? (chimiques?|cmr|dangereux)|fds|fiches? de donnees de securite|dechets chimiques|risques? chimiques?)\b/g,
  demat: /\b((plateformes? |portails? |outils? )?(de |des )?dematerialis\w*|profils? (d )?acheteurs?|chorus( pro)?|plis electroniques)\b/g,
  pontroulant: /\b((autorisation (de conduite )?|conduite )?((de|d|du|des|un|au|le|les) )*(ponts? roulants?|pontiers?|r ?484)|au (palan et au )?pont(?= ?(,|et|\n|$))|au palan)\b/g,
  elingage: /\beling\w*\b/g,
  bruit: /\b(bruit|bruyante?s?|bouchons moules|protections? auditives?)\b/g,  depinfo: /\b((depann\w*|repar\w*) (et \w+ )?(de |d |un |des |les |l )?(ordinateurs?|pc|telephones?|smartphones?|imprimantes?|materiel informatique)|(technicien\w*|assistance|support|maintenance|depannage) (informatique|de proximite|support|utilisateurs?|bureautique)|help ?desk|hotline informatique)\b/g,
  logicielofficine: /\b(lgpi|winpharma|pharmagest|smart ?rx|leo officine|logiciels? d officine)\b/g,
  cordes: /\b(cordistes?|travaux? (en hauteur )?sur cordes?|acces (sur )?cordes?|catc)\b/g,
  couture: /\b(coutur\w*|metiers de la mode|piqueu(se|r)s?( plate)?|surjet\w*|modelis(te|me)\w*|retouch(es|euses?|eurs?)|patronnage|confection textile|en confection|confection de (vetements?|robes?|sacs?|costumes?|rideaux))\b/g,
  coderoute: /\b(code de la route|verbalis\w*|contraventions?|auto.?ecole|securite routiere)\b/g,
  tig: /\b(tig|(procede )?141)\b/g,
  isometrique: /\b((plans?|schemas?|lecture d|lecture de plans?) (iso(metriques?)?)|isometriques?|isos?(?= du bureau))\b/g,
  etatcivil: /\b(etat civil|actes? (de |d )?(naissances?|deces|mariage|etat civil)|livrets? de famille|filiation|pacs|publication des bans|reconnaissances? .{0,12}deces)\b/g,
  habilelec: /\b(habilitations? electriques?( \w{2,3})?|b1v|b2v|h0b0|h0v|h1v|b0v|br et b1v|bs be)\b/g,
  topographie: /\b(topograph\w*|geometres?|stations? (robotisees?|totales?)|tacheometres?|theodolites?|trimble|leica|gnss|(recepteurs? )?gps|leves? topo\w*|bornages?)\b/g,
  demarches: /\b(demarches? (administratives?|en ligne)|france services|sites? administratifs?|ameli|caf|ants|cartes? grises?|declarations? de revenus|aidants connect)\b/g,
  piluliers: /\b(piluliers?|doses? a administrer|(mise )?(en |sous )?blisters?)\b/g,
  conseilbeaute: /\b(dermo ?cosmetiq\w*|parapharmacie|soins? du visage|diagnostic de peau|cosmetiques?|complements? alimentaires?|vitamines)\b/g,
  roulement: /\b(astreintes?|par roulement|permanences? telephoniques?|numero d urgence|gardes? de nuit)\b/g,
  toilettage: /\b(toilett(age|eur|euse)\w*|esthetique canine|trimming|tonte (de chiens?|canine))\b/g,
  drone: /\b(drones?|telepilotes?)\b/g,
  regie: /\b(regie|regisseu\w*|plans? de feux?|console (lumiere|son)|grandma\d?|eclairagiste|sonorisat\w*)\b/g,
  metre: /\b(metres?(?= (tce|quantitati\w*|chiffrage))|(de|du|le|les|des|un) metres?(?! (de|du|carres?|cubes?|au|en|et demi)\b)|(releves?|prises?|prendre|relever) (de |des |les |d )?(cotes|mesures|mesurages))\b/g,
  cyber: /\b(cyber\w*|securite (informatique|des systemes?( d information)?|reseaux?|applicative)|chiffrement|cryptograph\w*|pare ?feux?|firewalls?|pentest\w*|iso ?27001|siem|ssi)\b/g,
  opensource: /\b(open ?source|logiciels? libres?|pull requests?|github)\b/g,
  ble: /\b(ble|bluetooth( low energy| basse consommation)?)\b/g,
  iot: /\b(iot|objets connectes|lora(wan)?|sigfox|capteurs? connectes?|domotique)\b/g,
  typo: /\b(typos?|typographi\w*)\b/g,
  funeraire: /\b(funerai\w*|pompes funebres|obseques|defunts?|mortuaires?|endeuille\w*|cremation|crematorium|thanatop\w*)\b/g,
  armee: /\b(armees?( de (terre|l air))?|militaires?|regiments?|gendarme\w*|marine nationale|legion etrangere)\b/g,
  saas: /\b(saas|(editeurs? de )?logiciels? (par|sur|en) abonnement|editeurs? de logiciels?|solutions? logicielles?)\b/g,
  cao: /\b(cao|dao|autocad|solidworks|catia|revit|sketchup|archicad|inventor|topsolid|winner|2020 design|logiciels? de (conception|dessin|plans?)|(plans?|dessins?|perspectives?|modelisation|conception) (et \w+ )?(en )?(3d|2d))\b/g,
  monitoring: /\b(monitoring|rythme cardiaque f\w*|rcf|cardiotoco\w*|enregistrements? cardiaques?)\b/g,
  orthese: /\b(orthes\w*|attelles?|thermoform\w*|appareillages? sur mesure)\b/g,
  facturation: /\b(factur\w*|avoirs clients?)\b/g,
  recouvrement: /\b(recouvrement\w*|relances? (clients?|impayes|des impayes|factures?)|impayes?)\b/g,
  budget: /\b(budgets?|budgetaires?|compte d exploitation|compte de resultat|p ?& ?l|centre de profit)\b/g,
  devis: /\b(((etablissement|elaboration|redaction|realisation|preparation|etablir|rediger|realiser|faire) (de |des |les |d |du |un )*)?devis|chiffrages?|chiffrer|metrage|estimations? de prix|deviseur)\b/g,
  tutorat: /\b(tut(eur|rice|orat|orer)\w*|maitre d apprentissage|former (les |des |un |une )?(nouveaux?|nouvelles?|arrivants?|stagiaires?|apprentis?|equipiers?|collegues)|formation des (nouveaux|arrivants|stagiaires|apprentis|equipiers)|integration des nouveaux|parrain\w*|encadrement de (stagiaires|apprentis))\b/g,
  tricv: /\b(((pre)?selection|sourcing|tri|prequalification|analyse|reception)( et \w+)? (de |des |du |d )?(cv|candidats?|candidatures?)|prequalification|preselection|tri de cv)\b/g,
  annonceemploi: /\b((redaction|diffusion|publication|redige\w*|diffuse\w*)( et (la )?\w+)? (de |des |d |les |l )?(annonces?|offres? d emplois?))\b/g,
  absences: /\b((suivi|gestion|saisie) (de |des |du )?(absences?|conges|absenteisme)( et (de |des |les )?(arrets? maladie|absences?|conges|retards?))?|arrets? maladie|conges payes)\b/g,
  recrutement: /\b(recrut\w*|entretiens? d embauche|(?:acquisition|chasseu\w*|chasse) (?:de |d )(?:talents?|tetes?)|talent acquisition)\b/g,
  seo: /\b(seo|referencement( naturel)?|semrush|search console)\b/g,
  sea: /\b(sea|google ads|adwords|liens sponsorises|publicite en ligne|campagnes? (payantes?|publicitaires?))\b/g,
  emailing: /\b(emailings?|e mailings?|newsletters?|mailchimp|brevo|sendinblue|mailjet|infolettres?)\b/g,
  siteweb: /\b(wordpress|cms|drupal|webflow|prestashop|shopify|(gestion|mise a jour|animation|administration) (du|de|d un) site( internet| web)?)\b/g,
  retouche: /\b(photoshop|lightroom|retouches? (photo|d images?))\b/g,
  usinage: /\b(usinage|usineur|tournage(?! (video|photo|de film))|fraisage|tourneur\w*|fraiseur\w*|cnc|commande numerique|centre d usinage)\b/g,
  hydraulique: /\b((verins? |distributeurs? )?hydrauli\w*)\b/g,
  pneumatique: /\b((verins? |distributeurs? )?pneumatiques?)\b/g,
  gmao: /\b(gmao|coswin|carl source|dimo maint|mainti4)\b/g,
  placo: /\b(placo\w*|plaquistes?|cloisons? (seches?|en plaques?)|plaques de platre|faux plafonds?|doublages?)\b/g,
  enduit: /\b(enduits?|ragreage|ratissage|rebouchage|poncage)\b/g,
  carrelage: /\b(carrel\w*|faience|chape)\b/g,
  bois: /\b(menuis\w*|ebenist\w*|charpent\w*|ossature bois|agencement|parquet)\b/g,
  coffrage: /\b(coffr\w*|banches?|ferraillages?|beton arme|beton banche)\b/g,
  tournees: /\b(tournees?|dernier kilometre|coursier|livraisons? (a|chez))\b/g,
  bagage: /\b(bagages?|bagagiste|check ?in|enregistrement des (passagers|voyageurs)|embarquement|escale)\b/g,
  repas: /\b(preparation des repas|repas|aide aux repas|courses et repas|plats)\b/g,
  prelevement: /\b(prelevements?( sanguins?| veineux)?|prises? de sang|ponction veineuse)\b/g,
  pansement: /\b(pansements?|plaies?|cicatrisation|refection)\b/g,
  labo: /\b(laboratoires?|labo|analyses? (biologiques?|medicales?|physico chimiques?|microbiologiques?)|biochimie|hematologie|microbiologie|paillasse)\b/g,
  iso: /\b(iso ?\d{4,5}|certification iso|audits? (qualite|internes?|fournisseurs?|clients?)|systeme de management de la qualite|smq)\b/g,
  controlequalite: /\b(controles? (qualite|dimensionnels?|visuels?|des pieces|en cours de production)|metrologie|micrometre|pied a coulisse|mesure tridimensionnelle)\b/g,
  lean: /\b(lean|5s|kaizen|amelioration continue|six sigma)\b/g,
  creationoffre: /\b(argumentaires?|propositions? commerciales?|offres? commerciales?)\b/g,
  negociation: /\b(negoci(er|e|ation|ations|atrice|ateur))\b/g,
  linux: /\b(linux|ubuntu|debian|red ?hat|rhel|centos|unix|suse)\b/g,
  shell: /\b((scripts? )?(shell|bash|ksh|zsh))\b/g,
  transpalette: /\b((transpalettes?|tire.palettes?)( (manuels?|electriques?))?)\b/g,
  secourisme: /\b((attestation |brevet |formation |certificat |diplome )?(de |d |au |aux |en )?(secouris\w*|premiers secours|gestes et soins d urgence|gestes qui sauvent|sauveteur\w*( secouriste\w*)?( du travail)?|sst|psc ?1|afgsu|pse ?[12]))\b/g,
  dehors: /\b(pas peur (du |de la |ni du |ni de la )+(froid|pluie|boue|chaleur)|(dehors|chantiers?|en exterieur) (ete comme hiver|toute l annee|par tous les temps)|par tous les temps|(craindre|crains|craignez|craint) (ni )?(le |la |l )?(froid|pluie|vase|boue|humidite|intemperies)( ni (le |la |l )?(froid|pluie|vase|boue|humidite|chaleur))?|(pluie|froid) compris(e)?|mauvais temps|quand il pleut|sous la pluie|(travail |travailler |activite )?(en exterieur|dehors|plein air)( (par|en) tou(t|s|te) (les )?(temps|saisons?|meteos?))?|par tou(t|s) (les )?temps|intemperies|dehors toute l annee)\b/g,
  balisage: /\b(balisages?|baliser|(regles? (de |d )?)?signalisation (temporaire|de chantier|routiere)( de chantiers?)?( sur (la )?(route|voirie))?|alternats?)\b/g,
  dossierpatient: /\b(dossiers? (patients?|de soins|medical)( informatises?)?|dpi|logiciels? (de soins|medica(l|ux)|metier sante)|osiris|dxcare|crossway|orbis|easily|mediboard|obstetrix|hopital manager|netsoins|titan|sillage|cariatides)\b/g,
  pizza: /\b(pizzas?|pizzerias?|pizzaiol\w*)\b/g,
  langagec: /\b(langages? c|c embarque|embarque en c|(maitrise|developpement|programmation|notions|bases) (du|en|de) c)(?![\w' .+#-])|\blangages? ?: ?c\b|[,:(] ?c, ?c\+\+|\bc ?(\/|et) ?c\+\+/g,
  immeuble: /\b(gardien\w* d (immeubles?|une? residence)|gardiennage d immeubles?|concierges?)\b/g,
  traite: /\b((la|de|salle de|robot de|a la) traites?|traites? (de |des |du )(vaches?|brebis|chevres?|troupeaux?)|traire( (les |des |la |le |une |un )?(vaches?|brebis|chevres?|troupeaux?))?|(deja|sais|savoir) (trait|traire))\b/g,
  betail: /\b(betes|animaux|troupeaux?|vaches?|bovins?|elevages?|betail|eleveurs?)\b/g,
  conflits: /\b(conflits?|conflictuel\w*|(se )?disput(ent|es?)|desamorc\w*|apais\w* (les |des )?(personnes|gens|clients)|desescalade|mediation|tensions?|agressi(f|fs|ve|ves|vite|ons?)|incivilites?)\b/g,
  texte: /\b(traitements? de textes?|word|libre ?office|open ?office|google docs)\b/g,
  consignes: /\b((consignes?|regles?|normes?|gestes) (et \w+ )?(de |d )?securite( au travail)?|respect\w* (des|les) (regles|consignes)(?! (d|de|du|des)\b))\b/g,
  trier: /\b(tri(er|e|es|ons|ez)?|triage|separ(er|ation) (les|des|par|de))\b/g,
  smartphone: /\b(smartphones?|tablettes?( tactiles?)?|(sur|via) (l |une |son )?appli(cation)?|applications? mobiles?)\b/g,
  autoenseigner: /\b(expliqu(e|es|ais|ait|ant|ez)|non (informaticiens?|techniciens?|specialistes?|inities?)|pas (du tout )?(informaticiens?|techniciens?|specialistes?|du metier)|ce n est pas le metier|formations? a la prise en main|autorisation d enseigner)\b/g,
  instrument: /\b((jou\w+ (d |de l |du |de la )?(un )?)?(instruments?( de musique)?|guitar\w*|piano|violon\w*|flute|ukulele|accordeon|saxophone|trompette|clarinette|batterie(?! de)|percussions?))\b/g,
  chant: /\b(chant(e|er|es|ez|ait|ais|eu(r|se)s?|s)?|chorales?|comptines?)\b/g,
  asso: /\b(associati(f|fs|ve|ves)|associations?|ong|fondations?|benevol\w*|service civique|humanitaires?)\b/g,
  tao: /\b(tao|trados|memoq|wordfast|multiterm)\b/g,
  precarite: /\b((publics?|personnes) (eloigne\w*|fragil\w*|vulnerab\w*|precai\w*|en (grande )?difficultes?)( de l emploi)?|insertion( professionnelle| sociale)?|rsa|precarite|sans abri|chrs|iae)\b/g,
  sourcing: /\b(sourc(er|ing)|cvtheques?|chass(e|er) (de tetes|sur linkedin)|linkedin recruiter|approche directe)\b/g,
  delai: /\b(delais?|echeances?|dates? limites?)\b/g,
  btob: /\b(b ?(to|2) ?b|(clients?|clientele|cible|marche) (professionnel\w*|pros?|entreprises?)|(aux|pour) (les )?(pros|professionnels|entreprises)|a des (pros|professionnels)|grands comptes)\b/g,
  ratios: /\b(food ?cost|ratios?( matieres?)?|couts? matieres?)\b/g,
  eurocode: /\b(eurocodes?( \d)?|ec ?[2-8])\b/g,
  integration: /\b(integration continue|ci ?\/ ?cd|gitlab ci|github actions|jenkins|fastlane)\b/g,
  hotellerie: /\b(residences? de tourisme|auberges? de jeunesse|night audit\w*|hotels?|hotellerie|hotelier\w*|gouvernant\w*|femme de chambre|valet de chambre)\b/g,
  douane: /\b(douan\w*|dedouan\w*|incoterms?|eur ?1|transit(aires?)?)\b/g,
  ordinateur: /\b(ordis?|ordinateurs?|l informatique|outils? informatiques?|(outils? )?bureautiques?)\b/g,
  epi: /\b(epi|equipements? de protection|gilet|chaussures de securite|casque|harnais)\b/g,
  proprete: /\b(nettoy\w*( (des |de |du |d )(les |la )?(locaux|bureaux|surfaces|sols?|parties communes|batiments?))?|menages?|entretien des? (locaux|bureaux|surfaces|chambres|parties communes)|proprete|bio ?nettoyage|agent\w* d entretien|agent\w* de (service|proprete)|hygiene des locaux|technicien\w* de surface|femme de (menage|chambre)|autolaveuse|monobrosse)\b/g,
  caisse: /\b(rendu (de )?(la )?monnaie|rendre la monnaie|encaiss\w*( (le |les |un |des )?(montants?|paiements?|reglements?|ventes?)( (d |de |des )(une |la |les )?(ventes?|achats?|prestations?|consommations?))?)?|(tenir|tenez|tiens|tenais) (une |la |sa |votre )?caisse|(tenue |gestion |hote\w* )?(de |d )?(la )?caisse|caissi\w*)\b/g,
  rayon: /\b(mise en rayons?|mettre en rayons?|reassort\w*|facing|approvisionnement (des|du) rayons?|remplissage (des|du) rayons?|rayons?)\b/g,
  accueil: /\b(accueil\w*(?! (?:des|de) secours\b)( (du|de|des|d un) (public|visiteurs?|usagers?|clients?|clientele))?|standard( telephonique)?|receptionn?istes?|reception(?! (et (le |la |du |de )?\w+ )?(de|des|du) (marchandises?|livraisons?|commandes?|colis|stocks?|chantiers?))|renseign\w* (le |les |des |aux |la )?(clients?|clientele|public|visiteurs?|usagers?|patients?))\b/g,
  charges: /\b(port(er)? (de |des )?charges( lourdes)?|charges lourdes|manutention\w*|portage|(cartons|sacs|colis) de \d+ ?kg)\b/g,
  picking: /\b(picking|preparat\w* (et \w+ )?de(s)? commandes?)\b/g,
  chariot: /\b(caristes?|chariots?( elevateurs?)?|gerbeurs?|mat retractable)\b/g,
  equipe: /\b((?<!community )manag\w*|(anim|dirig|coordonn|motiv|pilot|gere)(e|es|ez|er|ant|r|ais|ait)? (et \w+ )?(d |l |une |des |les |mes |la |petite )*equipes?|(repartition|repartir|supervision|superviser|controle|suivi) (et (le )?\w+ )?(du |de |le )?travail (de|d|des)|encadrement|encadr\w*|chef\w* d equipe|responsable d equipe|equipe de \d+|(animation|gestion|direction|animer|coordonner|coordination|diriger|motiver) (et \w+ )?(d |l |une |des |les |mes )*equipes?)\b/g,
  redaction: /\b(redact\w*|redig\w*|ecrits? professionnels?|notes? de synthese|notes? d incidents?|rapports?|comptes? rendus?|rendre compte( par ecrit)?|(?<!\b(tri|distribution|ouverture|enregistrement|affranchissement|envoi|releve|remise|reception)( et (la |le |l )?\w+)? (de |des |du )?)courriers?|syntheses?|expression ecrite|(projet |certificat )?voltaire|(cahier|carnet|journal) de (bord|chantier|liaison|transmission|suivi)|(fiches?|bons?|feuilles?) (de |d )(travail|travaux|intervention|suivi|route)|transmissions? (ecrites?|orales?))\b/g,
  client: /\b(relations? clients?|service clients?|contacts? clients?|clients?|clientele|clientes?|sav|(contact|accueil|relation)( avec)?( du| le| de)? public)\b/g,
  paie: /\b(((gestion|etablissement|traitement|elaboration|edition) (de |des |la |les |du )*)?(paies?|paye|bulletins? de (salaire|paie)|variables de paie))\b/g,
  bilan: /\b(bilans?|liasses?( fiscales?)?|clotures?( comptables?| mensuelles?| annuelles?)?)\b/g,
  chauffage: /\b(chauffag\w*|chaudieres?|pompes? a chaleur|pac|cvc|clim\w*)\b/g,
  depannage: /\b(depann\w*|pannes?|reparation|reparer|maintenance(?! informatique)|curatif|curative|diagnosti\w*)\b/g,
  elec: /\b(electri\w*|electrotech\w*|eleec|melec|cablage|cabler|tableaux? electriques?|courants? (forts?|faibles?))\b/g,
  vert: /\b(espaces? verts?|paysag\w*|jardin\w*|tonte|tailles? de haies?|tondeuse|elagage|vegeta(l|ux))\b/g,
  vigne: /\b(vignes?|vignobles?|viticol\w*|viticult\w*|vendang\w*|guyot|ebourgeonn\w*|palissage)\b/g,
  aines: /\b(seniors?|personnes? agees?|ehpad|geriatr\w*|maison de retraite|aines|residents? ages?|retraites|perte d autonomie|dependantes?|personnes? (dependantes?|fragiles))\b/g,
  handicap: /\b((personnes? )?(a |en )?mobilite reduite|pmr|fauteuils? roulants?|handicap\w*|autis\w*|ime|itep|esat|polyhandicap\w*)\b/g,
  ados: /\b(ados?|adolescents?|jeunes( majeurs)?(?! (enfants?|diplome\w*|conduct\w*|pousses?|parents?))|mineurs?|mecs|15 18 ans|12 17 ans)\b/g,
  enfance: /\b(jeunes enfants|petite enfance|creches?|micro creches?|puericult\w*|multi accueil|tout petits|bebes?|nourrissons?|maternelles?|atsem)\b/g,
  charcuterie: /\b(charcut\w*|terrines?|pates? (en croute|de campagne|et saucisses?)|saucisses?|boudins?|rillettes?)\b/g,
  personnel: /\b((administration|gestion( administrative)?|dossiers) du personnel|dpae|soldes? de tout compte|contrats? de travail|entrees? et sorties?|adp)\b/g,
  pelle: /\b(pelles?( a (chenilles|pneus))?|mini[ -]?pelles?|pelleteuses?|pellistes?)\b/g,
  zinc: /\b(zing\w*|zinc|gouttieres?|noues|solins)\b/g,
  hauteur: /\b((travail|travaux) en hauteur|harnais|vertige|nacelles?|echafaudages?)\b/g,
  officine: /\b(officine|pharmacies?|pharmaceuti\w*)\b/g,
  spa: /\b(spas?|thalasso\w*|thalazur|institut de beaute|esthetic\w*)\b/g,
  garage: /\b(garages?|mecanicien\w* (auto\w*|vl|pl)|centre auto|carrosserie)\b/g,
  sanitaire: /\b(ambulanc\w*|transports? sanitaires?|vsl|vsav)\b/g,
  fortinet: /\b(forti\w+)\b/g,
  scolaire: /\b(scolaires?|ecoles? (primaires?|maternelles?|elementaires?)|colleges?|lycees?|collegiens?|lyceens?)\b/g,
  projet: /\b((conduite|gestion|pilotage|chef\w*|direction|conduire|piloter|gerer)( de| des| du)? projets?|chefferie de projet)\b/g,
  git: /\b(git|github|gitlab)\b/g,
  cyclev: /\b(cycle en v|projets? en v)\b/g,
  galerie: /\b(centres? commercia(l|ux)|galeries? marchandes?)\b/g,
  image: /\b(photos?|videos?|premiere pro|reels?|montage video|stories|tournages?|tournes?)\b/g,
  reseaux: /\b(((l )?(tenue|animation|gestion) (de |du |des |d )|tenir |animer |gerer |alimenter )?(une |la |le |les |des |notre |nos |un )?(pages?|comptes?) (instagram|insta|facebook|tiktok|linkedin)|reseaux sociaux|instagram|insta|facebook|tiktok|community manag\w*|meta ads|facebook ads)\b/g,
  assistance: /\b(support( n\d| technique| utilisateurs?| informatique)?|help ?desk|hotline|assistance( aux| technique)?( utilisateurs)?|tickets?|glpi)\b/g,
  annuaire: /\b(active directory|ad(?! hoc)|azure ad|entra( id)?|comptes ad)\b/g,
  microsoft365: /\b(microsoft 365|office 365|o365|m365)\b/g,
  tests: /\b(tests?( unitaires| automatises)?|vitest|jest|playwright|cypress|pytest)\b/g,
  sql: /\b(sql|postgres\w*|mysql|mariadb|bigquery|bases? de donnees)\b/g,
  typescript: /\b(typescript|ts)\b/g,
  debout: /\b((stations?|positions?|postures?|travail|rester) )?debout\b/g,
  autoformation: /\b(portfolios?|book en ligne|projets? (personnels?|perso|a (nous |me )?montrer))\b/g,
  assistanceit: /\b(supports? (utilisateurs?|informatiques?|techniques?|bureautiques?|it|n ?[12]|niveau [12])|assistance (aux )?(utilisateurs?|informatique)|help ?desks?|hotline( informatique)?|service ?desk|depannage informatique|technicien\w* (informatique|support|de proximite|help ?desk|hotline))\b/g,
  gaspillage: /\b(anti ?gaspi\w*|gaspillages?|pertes( (matieres?|alimentaires?))?)\b/g,
  plannings: /\b((gestion|elaboration|etablissement|suivi|tenue|realisation|organisation|creation|preparation|mise a jour|gerer|etablir|elaborer) (de |des |du |d |les? |la )*)?plannings?\b/g,
  reunions: /\b(conduite|animation|organisation|tenue|pilotage|preparation|animer|conduire|organiser|anim(e|ais)) (de |des |d |les |la )*reunions?\b/g,
  budgets: /\b(gestion|suivi|elaboration|pilotage|tenue|construction|gerer|suivre) (de |des |du |d |les? |un )*budgets?\b/g,
  dossiers: /\b((gestion|suivi|traitement|constitution|instruction|montage|tenue|gerer|traiter|suivre|instruire) (de |des |du |d |les? )*)?dossiers?\b/g,
  reclamations: /\b((gestion|traitement|suivi|gerer|traiter) (de |des |du |d |les? )*)?(reclamations?|litiges?)\b/g,
  agile: /\b((methodes?|methodologies?|environnements?|mode) )?(agiles?|scrum|kanban|sprints?)\b/g,
  marches: /\b(marches? publics?|commande publique|appels? d offres?|cctp|dce)\b/g,
  territorial: /\b(collectivites?( territoriales?)?|territoria(l|le|ux|les)|mairies?|agglomeration|conseil departemental|departement de|communaute de communes)\b/g,
  haccp: /\b(haccp|pms sanitaire|regles d hygiene( alimentaire)?|hygiene alimentaire|securite alimentaire|normes d hygiene|consignes d hygiene|(?<!soins d )hygiene)\b/g,
  hotel: /\b(pms|opera|mews|fidelio|protel|logiciels? hoteliers?)\b/g,
  entrepot: /\b(wms|(logiciels? de )?gestion d entrepot|reflex|infolog|manhattan)\b/g,
  scan: /\b(scan\w*|douchettes?|pda|(terminal|terminaux) (de scan|embarques?|portables?|code barres?)|lecteurs? (de )?code barres?|guns?|commande vocale|flasher)\b/g,
  numerique: /\b((les |des |l |tous les )?(outils?|applis?|applications?|logiciels?) (numeriques?|informatiques?|digita(l|ux|les)))\b/g,
  accessibilitenum: /\b(accessibilite( (numerique|web))?(?! (pmr|des (personnes|batiments|locaux)|aux|du batiment))|rgaa|wcag|opquast|textes? alternatifs?)\b/g,
  frigo: /\b(surgel\w*|grand froid|frigo\w*|(?<!\b(prospect\w*|appels?|demarch\w*|vente|phoning|appeler|contacts?) a )froid( (commercial|industriel))?|chambres? froides?|vitrines? refrigerees?|refrigera\w*|temperature dirigee|chaine du froid|relev\w* (de|des) temperatures?)\b/g,
  loin: /\b(decouch\w*|longue distance|national|international|nuits? a l hotel|deplacements?)\b/g,
  articule: /\b(semi( remorque)?s?(?! (de|des|du|et repiquage)\b)|spl|super lourds?|ensemble articule|ensemble routier)\b/g,
  plans: /\b((a partir (de|des|d un)|d apres|selon) (les |des |le )?(plans?|schemas?)|(lecture|lire|lis) (de |des |les |d )?(plans?|isos?|isometri\w*)( isometri\w*| d execution)?|(lecture|lire|lis) (de |des |les |d |un |le )*(schemas?|plans?)|plans? (d execution|isometri\w*|techniques?|electriques?|hydrauliques?|mecaniques?|clients?)|sur schemas?|(cablage|montage|implantation|fabrication|debit) sur plans?|schemas? (electriques?|hydrauliques?|pneumatiques?))\b/g,
  gms: /\b(grande distribution|gms|grandes? surfaces?|hypers?|hypermarches?|supermarches?|superettes?|libres? services?|hard discount|carrefour|leclerc|auchan|intermarche|lidl|aldi|casino|monoprix|franprix|leader price|super u|hyper u|u express|cora)\b/g,
  mode: /\b(prets? a porter|vetements?|habillement|collections?|textiles?|boutique de mode|jennyfer|camaieu|zara|kiabi|celio)\b/g,
  merch: /\b(merch\w*|vitrines?|implantation( des collections| des produits)?|facing)\b/g,
  hcr: /\b(hcr|hotels?,? cafes?,?( et)? restaurants?|chr)\b/g,
  voyageurs: /\b(transports? (de |des |en )?(personnes|voyageurs|passagers|commun|scolaires?)|voyageurs|passagers|autocars?|autobus|conducteur\w* (de |d )(bus|car|tram\w*)|taxis?|vtc|ambulanci\w*|navettes? (hotel|aeroport|gare))\b/g,
  broker: /\b(kafka|rabbitmq|activemq|pulsar|brokers?( de messages?)?|files? de messages|message queue)\b/g,
  visio: /\b(visio\w*|teams|zoom|google meet|webex|skype|a distance sur \w+)\b/g,
  cartebtp: /\bcartes? (?:d identification )?(?:professionnelle )?btp\b/g,
  medical: /\b(medicalise\w*|medico( sociale?s?)?|maisons? (medicales?|de sante)|centres? (de sante|de radiologie|medica(l|ux))|medica(l|le|ux|les)|medicaux|cabinet (medical|dentaire|de kine\w*|de radiologie)|imagerie|polyclinique|clinique(?! veterinaire)|patients?|medecins?)\b/g,
  teletrans: /\b(teletransmission|sesam|vitale|carte vitale|fse|feuilles? de soins)\b/g,
  immo: /\b(immobili\w*|mandats?|transactions?( immobilieres?)?|agence immobiliere|locations?)\b/g,
  prospection: /\b((vrai |ame de |esprit |profil |temperament de )chasseu(r|se)( dans l ame)?|prospect(?!us)\w*( a froid)?|phoning|porte a porte|portes? poussees?|pousser des portes|appels? a froid|demarch\w*)\b/g,
  telephone: /\b(telephon\w*|appels?( sortants?| entrants?)?|standard)\b/g,
  banque: /\b(banqu\w*|bancaires?|credit (mutuel|agricole|lyonnais)|bnp|lcl|caisse d epargne)\b/g,
  assurance: /\b(assurances?|assureur|mutuelles?|sinistres?|maif|macif|axa|groupama)\b/g,
  solaire: /\b(photovolta\w*|panneaux solaires|solaires?)\b/g,
  toilette: /\b(toilettes?|soins d hygiene|aide a la toilette|soins de nursing)\b/g,
  transferts: /\b(transferts?|install(er|ation|e) (d |de |des |les |la |une? )*(personnes?|patients?|residents?)(?! dans (l |les )?(emploi|logement))|leve (malade|personne)|verticalisateur|lit fauteuil)\b/g,
  cocktails: /\b(cocktails?|mixologie)\b/g,
  coupe: /\b(coupes?(?! (de |du |des |d |la |le |les )?(bois|arbres?|haies?|herbes?|gazon|metal|metaux|toles?|tubes?|tissus?|cuirs?|pieces?|profiles?|viandes?|legumes|pain|fromages?|charcuterie|verre|carrelage|carreaux|cartons?|papier|placo|menuiseries?))|degrades?|brushings?)\b/g,
  couleur: /\b(couleurs?|colorations?|meches|balayages?)\b/g,
  inventaire: /\b(inventaires?|gestion (des|de) stocks?|stocks?)\b/g,
  ordre: /\b((tableau de l )?ordre (national |departemental )?(des )?(infirmiers?|medecins?|pharmaciens?|kine\w*|masseurs?|sages? femmes?|architectes?|avocats?|dentistes?|veterinaires?|experts? comptables?)|oni|rpps|adeli|inscri\w* (a l |au (conseil \w+ de l |tableau de l )?)(ordre|oni))\b/g,
  incendie: /\b(incendies?|evacuation|extincteurs?)\b/g,
  automate: /\b(automat(e|es|isme|ismes)|siemens|tia portal|schneider|step ?7|s7 \d+)\b/g,
  mecanique: /\b(mecani\w*|roulements?|courroies?|(entretien|revisions?|reparation) (des |de |du |d )?moteurs?)\b/g,
  soudage: /\b(soudure|tig|mig|mag|brasage|braser|brasure)\b/g,
  relevage: /\b(tracteurs?|enjambeurs?|engins agricoles)\b/g,
  phyto: /\b(certiphyto|phytosanitaires?|traitements phyto\w*)\b/g,
  collectif: /\b(cse|relations? (collectives?|sociales?)|irp|negociations? d accords?|instances representatives)\b/g,
  rgpd: /\b(rgpd|protection des donnees|anonymis\w*|donnees personnelles)\b/g,
  enseigner: /\b(pedagog\w*|j aime transmettre|transmettre (mes|mon|son|ses|un|des|le|les) (savoirs?|connaissances?|savoir faire)|ateliers? .{0,25}(pour tous|aupres des)|vulgaris\w*|expliquer|explications?|formations? (aux|des) (managers|equipes|utilisateurs))\b/g,
};
// Des centaines de motifs, mais presque tous commencent par un début de mot connu : on n'essaie que ceux dont le début est dans le texte. Même résultat, moins d'attente sur téléphone.
/** Les deux premières lettres possibles d'un motif « \\b(a|b|c)… », ou null s'il peut commencer autrement. */
function debutsDe(source) {
  const couper = (t) => { const l = [""]; let n = 0, crochet = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === "\\") { l[l.length - 1] += c + (t[++i] ?? ""); continue; } if (crochet) crochet = c !== "]"; else if (c === "[") crochet = true; else if (c === "(") n++; else if (c === ")") n--; if (c === "|" && !n && !crochet) l.push(""); else l[l.length - 1] += c; } return l; };
  const groupe = (t) => { if (t[0] !== "(") return null; let n = 0; for (let i = 0; i < t.length; i++) { if (t[i] === "\\") { i++; continue; } if (t[i] === "(") n++; else if (t[i] === ")" && !--n) return [t.slice(1, i).replace(/^\?:/, ""), t.slice(i + 1)]; } return null; };
  const lire = (t, s) => couper(t).every((a) => { if (/^[a-z0-9]{2}(?![?*{])/.test(a)) return s.add(a.slice(0, 2)); const g = groupe(a); return !!g && !/^\?[=!<]/.test(g[0]) && !/^[?*{]/.test(g[1]) && lire(g[0], s); });
  const s = new Set(); if (couper(source).length > 1 || !source.startsWith("\\b(")) return null;
  return lire(source.slice(2), s) ? s : null;
}
/** Des motifs [clé, expression, …] prêts à être essayés : `candidats(entrées)(texte)` rend, dans le même ordre, ceux qui ont une chance. */
export const debutsDuTexte = (f) => new Set(f.match(/\b\w\w/g));
export const preparer = (entrees, i = 1) => entrees.map((e) => { const d = debutsDe(e[i].source); return { e, d: d && [...d] }; });
export const possible = (x, debuts) => !x.d || x.d.some((a) => debuts.has(a));
const SENS = preparer(Object.entries(SYNONYMES));
// Un sens lu dans un texte devient un mot commun aux deux textes, noté « =sens ».
export const sensDe = (f) => { const s = new Set(), d = debutsDuTexte(f); for (const x of SENS) { if (!possible(x, d)) continue; const [k, re] = x.e; re.lastIndex = 0; if (re.test(f)) s.add(k); } return s; };
/** Racines d'un texte, enrichies des équivalences sûres. */
const memo = (fn) => { const m = new Map(); return (t) => { const k = String(t || ""); let v = m.get(k); if (v === undefined) { if (m.size > 3000) m.clear(); m.set(k, v = fn(k)); } return v; }; };
// « Je prépare les commandes », « contrôler les pièces » : un CV parle souvent en verbes, l'offre en noms. Les groupes de synonymes se cherchent aussi dans la forme nominale.
const NOMS_DE_VERBES = "prepar:preparation ebarb:ebavurage piqu:piqure coll:collage filtr:filtrage fabriqu:fabrication appliqu:application expliqu:explication control:controle lav:lavage charg:chargement decharg:dechargement class:classement repass:repassage taill:taille nettoy:nettoyage rang:rangement encaiss:encaissement emball:emballage etiquet:etiquetage tri:tri livr:livraison pos:pose mont:montage demont:demontage depann:depannage repar:reparation regl:reglage conseill:conseil factur:facturation relanc:relance ger:gestion soud:soudure ponc:poncage perc:percage coup:coupe sci:sciage pli:pliage usin:usinage cabl:cablage plant:plantation recolt:recolte elagu:elagage arros:arrosage desherb:desherbage vidang:vidange prospect:prospection form:formation anim:animation encadr:encadrement surveill:surveillance gard:garde aid:aide accompagn:accompagnement redig:redaction archiv:archivage numeris:numerisation negoci:negociation achet:achat reception:reception expedi:expedition approvisionn:approvisionnement desinfect:desinfection dress:dressage epluch:epluchage decoup:decoupe faconn:faconnage dessin:dessin developp:developpement install:installation configur:configuration planifi:planification chiffr:chiffrage calcul:calcul analys:analyse distribu:distribution coiff:coiffure mass:massage maquill:maquillage epil:epilation facon:faconnage collect:collecte recrut:recrutement organis:organisation coordonn:coordination programm:programmation debogu:debogage soign:soins assembl:assemblage emboit:emboitage palettis:palettisation conditionn:conditionnement remplac:remplacement chang:changement pes:pesee dos:dosage mesur:mesure trac:tracage coffr:coffrage ferraill:ferraillage maconn:maconnerie carrel:carrelage isol:isolation jardin:jardinage pilot:pilotage gr:grutage ouvr:ouverture"
  .split(" ").map((x) => x.split(":"));
const VERBES = Object.assign(Object.create(null), Object.fromEntries(NOMS_DE_VERBES)), RE_VERBE = new RegExp(`\\b(?:(?:j ai|j avais|je|j|tu|on|nous|vous) (${NOMS_DE_VERBES.map(([r]) => r).join("|")})(?:e|es|ez|ais|ait|ons|ions|ee|ees)|(${NOMS_DE_VERBES.map(([r]) => r).join("|")})(?:er|ez|ais))\\b(?: (les|des|mes|nos|vos|le|du|la|l|une|un)\\b)?(?= (?!et |ou |a |au |aux |en |sur |avec |dans |pour |par )[a-z0-9])`, "g");
const ARTICLE = { le: "du", du: "du", la: "de la", l: "de l", un: "d un", une: "d une" };
const AUTRES_VERBES = [[/\btest(?:er|ez|ais)\b(?= (?:\w+ )?(?:logiciels?|applications?|applis?|sites?|api|code|programmes?|versions?|fonctionnalites?)\b)/g, "tests"], [/\b(?:tenir|tiens|tenais|tenu|tenez)\b/g, "tenue"], [/\b(?:lire|lis|lisez)\b/g, "lecture"], [/\b(?:conduire|conduis|conduisais|conduisez)\b/g, "conduite"], [/\b(?:coudre|couds)\b/g, "couture"], [/\bpeindre\b/g, "peinture"], [/\b(?:tondre|tonds|tondu)\b/g, "tonte"], [/\b(?:traire|trais)\b/g, "traite"], [/\babattre\b/g, "abattage"], [/\b(?:vendre|vends|vendais|vendu)\b/g, "vente"], [/\b(?:cueillir|cueilli)\b/g, "cueillette"], [/\b(?:cuire)\b/g, "cuisson"], [/\b(?:saisir|saisis|saisissais)\b/g, "saisie"], [/\b(?:accueillir|accueille|accueillais|accueilli|accueillez)\b/g, "accueil"], [/\b(?:entretenir|entretenais|entretenu|entretenez)\b/g, "entretien"], [/\b(?:mettre|mettais|mets|mis|mettez)(?= (?:les |des |le |la |l )?(?:\w+ )?en (?:rayon|place|caisse|bouteille|page|service|route))\b/g, "mise"], [/\b(?:prendre|prenais|prends|pris|prenez)(?= (?:les |des |le |la |l )?(?:rendez|rdv|commande|note))/g, "prise"], [/\b(?:etablir|etablis|etabli)\b/g, "etablissement"], [/\b(?:petrir|petris)\b/g, "petrissage"]];
// Les verbes dont le nom ne se devine pas à l'œil : « cuire » et « cuisson », « traire » et « traite ».
const NOM_SEUL = Object.assign(Object.create(null), Object.fromEntries("tenir:tenue tenais:tenue cuire:cuisson semer:semis semez:semis traire:traite trais:traite abattre:abattage abats:abattage enduire:enduit enduis:enduit saisir:saisie traduire:traduction traduis:traduction petrir:petrissage petris:petrissage coudre:couture couds:couture peindre:peinture peins:peinture tondre:tonte tonds:tonte vendre:vente vends:vente vendais:vente cueillir:cueillette lire:lecture conduire:conduite conduis:conduite conduisais:conduite accueillir:accueil entretenir:entretien produire:production produis:production teindre:teinture teins:teinture polir:polissage vernir:vernissage repondre:reponse fournir:fourniture".split(" ").map((x) => x.split(":"))));
const nomDe = (w) => NOM_SEUL[w] || VERBES[w.replace(/(er|ez|e|ee|ais)$/, "")];
const SIMPLE = /(?<=[a-z]{4} )(des|du|de la|de l|d une|d un)\b/g; // « taille des haies » se lit comme « taille de haies »
/** Le même texte dit en noms : « je prépare les commandes » donne « preparation des commandes » et « preparation de commandes ». */
function enNoms(t) {
  // « Je charge et décharge les camions » : les deux verbes ont le même complément.
  t = t.replace(/\b(je|j ai|nous|vous|tu) ([a-z]+) (?:et|puis) ([a-z]+(?:e|es|ez|ais|ons)) ((?:les|des|le|la|l|mes|un|une) [a-z]+)/g, "$1 $2 $4 et $1 $3 $4");
  let a = t.replace(RE_VERBE, (_, x, y, art) => `${VERBES[x || y]} ${art ? ARTICLE[art] || "des" : "de"}`);
  for (const [re, nom] of AUTRES_VERBES) a = a.replace(re, nom);
  if (a === t) { const c = t.replace(SIMPLE, "de"); return c === t ? [] : [c]; }
  a = a.replace(/\b(tenue|lecture|conduite|couture|peinture|tonte|traite|abattage|vente|cueillette|cuisson|saisie|accueil|entretien|prise|etablissement|petrissage) (les|des|mes|nos|vos|le|du|la|l|une|un)\b/g, (_, n, art) => `${n} ${ARTICLE[art] || "des"}`);
  const b = a.replace(SIMPLE, "de"); return b === a ? [a] : [a, b];
}
const groupesDe = memo((w) => Object.entries(SYNONYMES).filter(([, re]) => { re.lastIndex = 0; return w.replace(re, "") === ""; }).map(([k]) => k));
export const enrichir = memo((texte) => {
  const s = new Set(racinesDe(texte)), t = fold(texte);
  // Le mot ajouté peut lui-même appartenir à un groupe de synonymes (« soudure », « tracteur ») : on ajoute aussi le groupe.
  for (const [re, mots] of FAMILLES) if (re.test(t)) mots.split(" ").forEach((w) => { s.add(w[0] === "=" ? w : stem(w)); if (w[0] !== "=") for (const k of groupesDe(w)) s.add("=" + k); });
  // « poser » dans le CV, « pose » dans l'offre : le nom du geste compte aussi.
  for (const w of t.split(/[^a-z]+/)) { const v = nomDe(w); if (v && (w.length > 4 || NOM_SEUL[w])) { s.add(stem(v)); if (NOM_SEUL[w]) for (const k of groupesDe(v)) if (k !== "articule" && k !== "espacesverts") s.add("=" + k); } }
  for (const u of [t, ...enNoms(t)]) for (const k of sensDe(u)) s.add("=" + k);
  return s;
});
/** Les idées d'une exigence : chaque groupe est vu si l'un de ses mots est dans le CV. « Lecture de plans » compte pour une idée. */
export const idees = memo((texte) => {
  const f = fold(texte), groupes = (l) => l.filter(([w]) => w[0] === "=").length; let l = ideesDans(f);
  // L'offre peut aussi parler en verbes : « préparer les commandes » est la même demande que « préparation de commandes ». On garde la forme la mieux comprise.
  for (const u of enNoms(f)) { const m = ideesDans(u), a = groupes(m), b = groupes(l); if (a && m.length <= l.length && (a > b || m.length < l.length)) l = m; }
  return l;
});
const ideesDans = (f) => {
  const l = [];
  let d = debutsDuTexte(f); for (const x of SENS) { if (!possible(x, d)) continue; const [k, re] = x.e; re.lastIndex = 0; const m = f.match(re); if (m) { l.push(["=" + k]); f = f.replace(re, " "); d = debutsDuTexte(f); } }
  for (const w of new Set(words(f).filter((w) => !REMPLISSAGE.has(w)))) { const v = NOM_SEUL[w] || (/(er|ez)$/.test(w) && VERBES[w.slice(0, -2)]), g = v && stem(v) !== stem(w) ? [stem(w), stem(v)] : [stem(w)]; if (!l.some((x) => x[0] === g[0])) l.push(g); }
  return l;
};
export const vues = (l, s) => l.filter((g) => g.some((w) => s.has(w))).length;
