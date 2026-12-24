// Vocabulaire du moteur : comment deux textes disent la même chose avec d'autres mots.
// SYNONYMES : même sens, dans les deux sens (« encaissement » et « tenue de caisse »).
// FAMILLES : un mot précis du CV prouve le mot général de l'offre (« serveuse » prouve la restauration, pas l'inverse).

/** Minuscules, sans accents ni apostrophes, et sans les marques d'écriture inclusive (« rigoureux(se) », « ponctuel·le »). */
export const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’'`´]/g, " ")
  .replace(/([a-z])\((?:e|ne|se|ve|le|te|fe|ere|euse|rice|trice|s|es|x)\)/g, "$1").replace(/([a-z])[·•‧](?:e|ne|se|ve|le|te|fe|ere|euse|rice|trice|s|es)\b(?:[·•‧]s\b)?/g, "$1").replace(/([a-z]{4})\/(?:se|ne|euse|trice|ere|ve|e)\b/g, "$1");

export const STOP = new Set(("les des une un le la de du et en au aux pour par sur avec dans vous nous votre vos notre nos est sont ses son sa ce cette ces qui que dont ou plus moins tres bien etre avoir fait faire leur leurs afin chez entre sans sous tout tous toute toutes autre autres comme mais donc car pas ne se il elle ils elles on lui aussi selon vers depuis lors cas type "
  + "poste mission missions profil entreprise societe equipe equipes candidat candidate recherche recherchons recrute rejoindre rejoignez offre emploi travail sein cadre niveau "
  + "experience experiences minimum souhaite souhaitee souhaitees souhaites apprecie appreciee appreciees apprecies requis requise requises exige exigee exigees exiges indispensable indispensables obligatoire obligatoires imperatif imperative idealement serait seraient atout atouts bonus necessaire necessaires "
  + "assurer participer etes serez sera aurez avez devez devrez pouvez savoir capacite qualite qualites bonne bonnes bon bons grande grand nouveau nouvelle "
  + "maitrise maitriser connaissance connaissances connaitre disposez justifiez possedez titulaire idealement egalement notamment ainsi preference "
  + "premiere premier reussie significative similaire equivalent sens esprit bon bonne gout an ans annee annees mois validite aupres logiciel logiciels outil outils "
  + "the and for with you our").split(/\s+/));
/** Mots d'annonce qui entourent la demande sans la porter : « être à l'aise avec Excel » demande Excel. */
export const REMPLISSAGE = new Set(("aise notion notions pratique pratiquer utiliser utilisation utilisateur base bases solide solides reel reelle reels reelles vrai vraie parfait parfaite excellent excellente excellentes correct correcte forte fort divers diverses differents differentes environnement contexte tu toi ton ta tes te as es sais savez savoirs connais connaissez aimez aimes aime aimer justifies disposes maitrisez maitrises capable capables apte aptitude aptitudes "
  + "pouvoir peut peux peuvent faut fallait imperativement obligatoirement demande demandee demandes demandees attendu attendue attendus attendues essentiel essentielle essentiels essentielles important importante confirme confirmee confirmes veritable petit petite petits petites deja encore quelques tel telle telles tels jour lie liee lies liees relatif relatifs domaine domaines secteur metier metiers activite "
  + "ete une si vous meme ici tres peu assez faut simple simples principal principaux general generale rappel personne personnes gens quotidien quotidienne propre propres sait souhaitable permettant permettre maniere facon minimum nombreux nombreuses chaque travailler travaillez travailles contre pendant partir face besoin besoins point points pluridisciplinaire pluridisciplinaires fine pouvez venir compatible fonction suivi appris apprendre gestes geste reste montre juste quand regarde regardez evidemment milieu qu soit derriere fera feront difference peur accepter acceptez acceptes occasionnel occasionnelle 1er 1ere 2e 2eme monde celui celle svp mode traditionnel traditionnelle artisanal artisanale classique moderne pro professionnel professionnelle professionnels professionnelles difficulte difficultes evidement quelqu rdv couramment vraiment utilisez utilises habitude habitudes partie non souvent toujours ideal ideale ecris maison faites fais preuve servir limiter reglementation").split(/\s+/));

// Même idée sous deux formes : « rigoureux » dans le CV répond à « rigueur » dans l'offre.
const LEMMES = { rigoureux: "rigueur", rigoureuse: "rigueur", rapide: "rapidite", rapides: "rapidite", souriant: "sourire", souriante: "sourire",
  dynamique: "dynamisme", curieux: "curiosite", curieuse: "curiosite", motive: "motivation", motivee: "motivation",
  vendeur: "vente", vendeuse: "vente", vendre: "vente", vendu: "vente", vends: "vente", ventes: "vente", vendeurs: "vente", travailler: "travail",
  ponctuel: "ponctualite", ponctuelle: "ponctualite", autonome: "autonomie", autonomes: "autonomie", discret: "discretion", discrete: "discretion",
  organise: "organisation", organisee: "organisation", organiser: "organisation", reactif: "reactivite", reactive: "reactivite", patient: "patience", patiente: "patience",
  bienveillant: "bienveillance", bienveillante: "bienveillance", pedagogue: "pedagogie", aimable: "amabilite", polyvalent: "polyvalence", polyvalente: "polyvalence",
  gerer: "gestion", gere: "gestion", gestionnaire: "gestion", conduire: "conduite", conducteur: "conduite", conductrice: "conduite", conduis: "conduite", rediger: "redaction", redige: "redaction", redactionnel: "redaction", redactionnelles: "redaction",
  livrer: "livraison", livreur: "livraison", livreuse: "livraison", livraisons: "livraison", peintre: "peinture", peindre: "peinture", lire: "lecture", lis: "lecture", lisez: "lecture", ecrire: "ecriture", ecrit: "ecriture", ecrits: "ecriture",
  souder: "soudure", soudeur: "soudure", soudeuse: "soudure", soudage: "soudure", soudures: "soudure", nettoyer: "nettoyage", encadrer: "encadrement", encadre: "encadrement", coiffeur: "coiffure", coiffeuse: "coiffure", coiffer: "coiffure",
  boucher: "boucherie", bouchere: "boucherie", boulanger: "boulangerie", boulangere: "boulangerie", patissier: "patisserie", patissiere: "patisserie", cuisinier: "cuisine", cuisiniere: "cuisine",
  accompagner: "accompagnement", accompagne: "accompagnement", former: "formation", formateur: "formation", formatrice: "formation", animer: "animation", animateur: "animation", animatrice: "animation", anime: "animation",
  negocier: "negociation", negociateur: "negociation", negociatrice: "negociation", concevoir: "conception", concu: "conception", planifier: "planification", planning: "planification", plannings: "planification",
  installer: "installation", installateur: "installation", reparer: "reparation", reparations: "reparation", controler: "controle", controleur: "controle", acheter: "achat", acheteur: "achat", acheteuse: "achat", achats: "achat",
  comptable: "comptabilite", comptables: "comptabilite", surveiller: "surveillance", surveillant: "surveillance", surveillante: "surveillance", analyser: "analyse", analyses: "analyse", analyste: "analyse", analyst: "analyse", prospecter: "prospection", carreleur: "carrelage", couvreur: "couverture", mecanicien: "mecanique", mecanicienne: "mecanique", secretaire: "secretariat", charpentier: "charpente", charpentiere: "charpente", demenageur: "demenagement", demenageuse: "demenagement", taille: "taille", tailler: "taille", braser: "brasure", brasage: "brasure", serveur: "service", serveuse: "service", juriste: "juridique", immobiliere: "immobilier" };
export const words = (s) => fold(s).split(/[^a-z0-9+#]+/).map((w) => LEMMES[w] || w).filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
// Le métier et son domaine ont la même racine : maçon et maçonnerie, plombier et plomberie, menuisier et menuiserie.
const metierDe = (w) => { const m = /^(chant|quart|dern|entr|atel|part)ier/.test(w) ? null : /^([a-z]{4,}?)(n)?\2?(erie|iere|ier)s?$/.exec(w); return m ? m[1] + (m[2] || "") : w; };
export const stem = (x) => { const w = metierDe(x); const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };
export const racinesDe = (s) => [...new Set(words(s).map(stem))];

const FAMILLES = [
  [/\bdemenag\w*/, "manutention"],
  [/\b(excel|word|powerpoint|outlook|pack office|suite office|bureautique)\b/, "office pack bureautique informatique =ordinateur"],
  [/\b(sap|sage|cegid|odoo|navision|divalto|ebp|dynamics|oracle)\b/, "erp"],
  [/\b(salesforce|hubspot|zoho|pipedrive|dynamics)\b/, "crm"],
  [/\b(rh|ressources humaines)\b/, "rh ressources humaines"],
  [/\b(ehpad|geriatri\w*|personnes? agees?|maison de retraite)\b/, "geriatrie ehpad personnes agees"],
  [/\b(creches?|micro creches?|multi accueil|petite enfance|puericultu\w*|assistante? maternel\w*|jeunes enfants|atsem|maternelle)\b/, "jeunes enfants petite enfance creche"],
  [/\b(entrepots?|logistique|preparat\w* de commandes|cariste|magasinier)\b/, "entrepot logistique"],
  [/\b(informatique|developpe\w*|logiciels?|numerique|programmation|web|si|systemes? d informations?|ordinateurs?|full stack|front|back|react|javascript|php|python)\b/, "informatique developpement"],
  [/\b(restaurants?|restauration|brasserie|bistrot|pizzeria|creperie|traiteur|cuisine|cuisinier\w*|commis|serveu\w*|plongeu\w*|chef\w* de (rang|partie))\b/, "restauration"],
  [/\b(chantiers?|btp|batiment|gros oeuvre|macon\w*|travaux publics|vrd|coffr\w*|charpent\w*|couvreur|plaquiste|electricien)\b/, "chantier btp batiment"],
  [/\b(magasins?|boutiques?|commerce|vente|vendeu\w*)\b/, "vente commerce magasin"],
  [/\b(serveu\w*|chef\w* de rang|barman|barmaid|limonadier)\b/, "service salle bar"],
  [/\b(prospect\w*|commercia(l|le|ux)\b(?! aide)|attach\w* commercial\w*|negociateur)\b/, "commercial vente client negociation"],
  [/\b(infirmier\w*|aide soignant\w*|ide\b|ash\b|hopital|clinique|ehpad|ssr|chu)\b/, "soins sante hospitalier medical"],
  [/\b(tig|mig|mag|arc|semi auto)\b(?=.*soud|.*inox|.*acier)|\bsoud\w*/, "soudure"],
  [/\b(ecole|college|lycee|scolaire|classe|eleves?)\b/, "scolaire ecole enseignement"],
  [/\b(usine|laiterie|abattoir|ligne (de production|de conditionnement|automatisee?s?)|production|agroalimentaire|conditionnement|3x8|2x8)\b/, "industrie industriel production usine"],
  [/\b(alimentaire|agroalimentaire|agro ?alimentaire|laiteries?|fromageries?|abattoirs?|industrie alimentaire)\b/, "alimentaire agroalimentaire"],
  [/\b(mairie|communaute (de communes|d agglomeration)|agglomeration|conseil (departemental|regional)|departement|prefecture|metropole|collectivite\w*|ville de)\b/, "collectivite territoriale territorial administration publique"],
  [/\b(tableaux? croises?|tcd|recherchev|vlookup|macros?|vba)\b/, "excel tableaux croises dynamiques"],
  [/\b(camion|poids lourds?|spl|pl\b|semi|porteur|fco|fimo)\b/, "conduite poids lourd routier"],
  [/\b(guard|securite|gardiennage|agent de prevention|rondes?|cnaps|ssiap|portier|videur)\b/, "securite surveillance gardiennage"],
];
const SYNONYMES = {
  langagec: /\b(langages? c|c embarque|embarque en c|(maitrise|developpement|programmation|notions|bases) (du|en|de) c)(?![\w' .+#-])|\blangages? ?: ?c\b|[,:(] ?c, ?c\+\+|\bc ?(\/|et) ?c\+\+/g,
  immeuble: /\b(gardien\w* d (immeubles?|une? residence)|gardiennage d immeubles?|concierges?)\b/g,
  betail: /\b(betes|animaux|troupeaux?|vaches?|bovins?|elevages?|betail|eleveurs?)\b/g,
  traite: /\b((la|de|salle de|robot de|a la) traites?|traire|(deja|sais|savoir) (trait|traire))\b/g,
  conflits: /\b(conflits?|desescalade|mediation|tensions?|agressi(f|fs|ve|ves|vite|ons?)|incivilites?)\b/g,
  texte: /\b(traitements? de textes?|word|libre ?office|open ?office|google docs)\b/g,
  tao: /\b(tao|trados|memoq|wordfast|multiterm)\b/g,
  precarite: /\b((publics?|personnes) (eloigne\w*|fragil\w*|vulnerab\w*|precai\w*|en (grande )?difficultes?)( de l emploi)?|insertion( professionnelle| sociale)?|rsa|precarite|sans abri|chrs|iae)\b/g,
  sourcing: /\b(sourc(er|ing)|cvtheques?|chass(e|er) (de tetes|sur linkedin)|linkedin recruiter|approche directe)\b/g,
  delai: /\b(delais?|echeances?|dates? limites?)\b/g,
  btob: /\b(b ?(to|2) ?b|(clients?|clientele|cible|marche) (professionnel\w*|pros?|entreprises?)|aux (pros|professionnels|entreprises)|a des (pros|professionnels)|grands comptes)\b/g,
  ratios: /\b(food ?cost|ratios? matieres?|couts? matieres?)\b/g,
  eurocode: /\b(eurocodes?( \d)?|ec ?[2-8])\b/g,
  integration: /\b(integration continue|ci ?\/ ?cd|gitlab ci|github actions|jenkins|fastlane)\b/g,
  hotellerie: /\b(hotels?|hotellerie|hotelier\w*|gouvernant\w*|femme de chambre|valet de chambre)\b/g,
  douane: /\b(douan\w*|dedouan\w*|incoterms?|eur ?1|transit(aires?)?)\b/g,
  ordinateur: /\b(ordis?|ordinateurs?|l informatique|outils? informatiques?|(outils? )?bureautiques?)\b/g,
  epi: /\b(epi|equipements? de protection|gilet|chaussures de securite|casque|harnais)\b/g,
  proprete: /\b(nettoy\w*|menages?|entretien des (locaux|bureaux|surfaces|chambres|parties communes)|proprete|bio ?nettoyage|agent\w* d entretien|agent\w* de (service|proprete)|hygiene des locaux|technicien\w* de surface|femme de (menage|chambre)|autolaveuse|monobrosse)\b/g,
  caisse: /\b(encaiss\w*|(tenue |gestion |hote\w* )?(de |d )?(la )?caisse|caissi\w*)\b/g,
  rayon: /\b(mise en rayons?|mettre en rayons?|reassort\w*|facing|approvisionnement (des|du) rayons?|remplissage (des|du) rayons?|rayons?)\b/g,
  accueil: /\b(accueil\w*|standard( telephonique)?|receptionn?istes?|reception(?! (de|des|du) (marchandises?|livraisons?|commandes?|colis|stocks?|chantiers?))|renseign\w* (le |les |des |aux |la )?(clients?|clientele|public|visiteurs?|usagers?|patients?))\b/g,
  charges: /\b(port(er)? (de |des )?charges( lourdes)?|charges lourdes|manutention\w*|portage)\b/g,
  picking: /\b(picking|preparat\w* (et \w+ )?de(s)? commandes?)\b/g,
  chariot: /\b(caristes?|chariots?( elevateurs?)?|gerbeurs?|mat retractable)\b/g,
  equipe: /\b(manag\w*|encadrement|encadr\w*|chef\w* d equipe|responsable d equipe|equipe de \d+|(animation|gestion|direction|animer|coordonner|coordination|diriger|motiver) (et \w+ )?(d |l |une |des |les |mes )*equipes?)\b/g,
  redaction: /\b(redact\w*|redig\w*|ecrits? professionnels?|notes? de synthese|notes? d incidents?|rapports?|comptes? rendus?|rendre compte( par ecrit)?|courriers?|syntheses?|expression ecrite)\b/g,
  client: /\b(relations? clients?|service clients?|contacts? clients?|clients?|clientele|clientes?|sav|(contact|accueil|relation)( avec)?( du| le| de)? public)\b/g,
  paie: /\b(paie|paye|bulletins? de salaire|silae|dsn|variables de paie)\b/g,
  bilan: /\b(bilans?|liasses?( fiscales?)?|clotures?( comptables?| mensuelles?| annuelles?)?)\b/g,
  chauffage: /\b(chauffag\w*|chaudieres?|pompes? a chaleur|pac|cvc|clim\w*)\b/g,
  depannage: /\b(depann\w*|pannes?|reparation|reparer|maintenance|curatif|curative|diagnosti\w*)\b/g,
  elec: /\b(electri\w*|cablage|cabler|tableaux? electriques?|courants? (forts?|faibles?))\b/g,
  vert: /\b(espaces? verts?|paysag\w*|jardin\w*|tonte|taille de haies|tondeuse|elagage|vegeta(l|ux))\b/g,
  vigne: /\b(vignes?|vignobles?|viticol\w*|viticult\w*|vendang\w*|guyot|ebourgeonn\w*|palissage)\b/g,
  aines: /\b(seniors?|personnes? agees?|ehpad|geriatr\w*|maison de retraite|aines|residents? ages?|perte d autonomie|dependantes?|personnes? (dependantes?|fragiles))\b/g,
  handicap: /\b(handicap\w*|autis\w*|ime|itep|esat|polyhandicap\w*)\b/g,
  ados: /\b(ados?|adolescents?|jeunes( majeurs)?(?! (enfants?|diplome\w*|conduct\w*|pousses?|parents?))|mineurs?|mecs|15 18 ans|12 17 ans)\b/g,
  enfance: /\b(jeunes enfants|petite enfance|creches?|micro creches?|puericult\w*|multi accueil|tout petits|bebes?|nourrissons?|maternelles?|atsem)\b/g,
  charcuterie: /\b(charcut\w*|terrines?|pates? (en croute|de campagne|et saucisses?)|saucisses?|boudins?|rillettes?)\b/g,
  personnel: /\b((administration|gestion( administrative)?|dossiers) du personnel|dpae|soldes? de tout compte|contrats? de travail|entrees? et sorties?|adp)\b/g,
  pelle: /\b(pelles?( a (chenilles|pneus))?|mini ?pelles?|pelleteuses?|pellistes?)\b/g,
  zinc: /\b(zing\w*|zinc|gouttieres?|noues|solins)\b/g,
  hauteur: /\b((travail|travaux) en hauteur|harnais|vertige|nacelles?|echafaudages?|cordiste)\b/g,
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
  reseaux: /\b(reseaux sociaux|instagram|insta|facebook|tiktok|community manag\w*|meta ads|facebook ads)\b/g,
  assistance: /\b(support( n\d| technique| utilisateurs?| informatique)?|help ?desk|hotline|assistance( aux| technique)?( utilisateurs)?|tickets?|glpi)\b/g,
  annuaire: /\b(active directory|ad(?! hoc)|azure ad|entra( id)?|comptes ad)\b/g,
  microsoft365: /\b(microsoft 365|office 365|o365|m365)\b/g,
  tests: /\b(tests?( unitaires| automatises)?|vitest|jest|playwright|cypress|pytest)\b/g,
  sql: /\b(sql|postgres\w*|mysql|mariadb|bigquery|bases? de donnees)\b/g,
  typescript: /\b(typescript|ts)\b/g,
  agile: /\b(agiles?|scrum|kanban|sprints?)\b/g,
  marches: /\b(marches? publics?|commande publique|appels? d offres?|cctp|dce)\b/g,
  territorial: /\b(collectivites?( territoriales?)?|territoria(l|le|ux|les)|mairies?|agglomeration|conseil departemental|departement de|communaute de communes)\b/g,
  haccp: /\b(haccp|pms sanitaire|regles d hygiene( alimentaire)?|hygiene alimentaire|securite alimentaire|normes d hygiene|consignes d hygiene|hygiene)\b/g,
  hotel: /\b(pms|opera|mews|fidelio|protel|logiciels? hoteliers?)\b/g,
  entrepot: /\b(wms|(logiciels? de )?gestion d entrepot|reflex|infolog|manhattan)\b/g,
  scan: /\b(scan\w*|douchettes?|pda|terminal (de scan|embarque|portable)|flasher)\b/g,
  frigo: /\b(frigo\w*|froid|temperature dirigee|chaine du froid|relev\w* (de|des) temperatures?)\b/g,
  loin: /\b(decouch\w*|longue distance|national|international|nuits? a l hotel|deplacements?)\b/g,
  articule: /\b(semi( remorque)?s?|spl|super lourds?|ensemble articule|ensemble routier)\b/g,
  plans: /\b((lecture|lire|lis) (de |des |les |d )?(plans?|isos?|isometri\w*)( isometri\w*| d execution)?|plans? (d execution|isometri\w*|techniques?))\b/g,
  gms: /\b(grande distribution|gms|grandes? surfaces?|hypers?|hypermarches?|supermarches?|carrefour|leclerc|auchan|intermarche|lidl|aldi|casino|monoprix|super u|hyper u)\b/g,
  mode: /\b(prets? a porter|vetements?|habillement|collections?|textiles?|boutique de mode|jennyfer|camaieu|zara|kiabi|celio)\b/g,
  merch: /\b(merch\w*|vitrines?|implantation( des collections| des produits)?|facing)\b/g,
  medical: /\b(medica(l|le|ux|les)|medicaux|cabinet (medical|dentaire|de kine\w*|de radiologie)|imagerie|polyclinique|clinique|patients?|medecins?)\b/g,
  teletrans: /\b(teletransmission|sesam|vitale|carte vitale|fse|feuilles? de soins)\b/g,
  immo: /\b(immobili\w*|mandats?|transactions?( immobilieres?)?|agence immobiliere|locations?)\b/g,
  prospection: /\b(prospect\w*|phoning|porte a porte|demarch\w*)\b/g,
  telephone: /\b(telephon\w*|appels?( sortants?| entrants?)?|standard)\b/g,
  banque: /\b(banqu\w*|bancaires?|credit (mutuel|agricole|lyonnais)|bnp|lcl|caisse d epargne)\b/g,
  assurance: /\b(assurances?|assureur|mutuelles?|sinistres?|maif|macif|axa|groupama)\b/g,
  solaire: /\b(photovolta\w*|panneaux solaires|solaires?)\b/g,
  toilette: /\b(toilettes?|soins d hygiene|aide a la toilette|soins de nursing)\b/g,
  transferts: /\b(transferts?|leve (malade|personne)|verticalisateur|lit fauteuil)\b/g,
  cocktails: /\b(cocktails?|mixologie)\b/g,
  coupe: /\b(coupes?|degrades?|brushings?)\b/g,
  couleur: /\b(couleurs?|colorations?|meches|balayages?)\b/g,
  inventaire: /\b(inventaires?|gestion (des|de) stocks?|stocks?)\b/g,
  ordre: /\b(ordre (national )?(des )?(infirmiers?|medecins?|pharmaciens?|kine\w*)|oni|rpps|adeli|inscri\w* a l (ordre|oni))\b/g,
  incendie: /\b(incendies?|evacuation|extincteurs?)\b/g,
  automate: /\b(automat(e|es|isme|ismes)|siemens|tia portal|schneider|step ?7|s7 \d+)\b/g,
  mecanique: /\b(mecani\w*|roulements?|courroies?)\b/g,
  soudage: /\b(soudure|tig|mig|mag|brasage|braser|brasure)\b/g,
  relevage: /\b(tracteurs?|enjambeurs?|engins agricoles)\b/g,
  phyto: /\b(certiphyto|phytosanitaires?|traitements phyto\w*)\b/g,
  collectif: /\b(cse|relations? (collectives?|sociales?)|irp|negociations? d accords?|instances representatives)\b/g,
  rgpd: /\b(rgpd|protection des donnees|anonymis\w*|donnees personnelles)\b/g,
  enseigner: /\b(pedagog\w*|vulgaris\w*|expliquer|explications?|formations? (aux|des) (managers|equipes|utilisateurs))\b/g,
};
// Un sens lu dans un texte devient un mot commun aux deux textes, noté « =sens ».
export const sensDe = (f) => { const s = new Set(); for (const [k, re] of Object.entries(SYNONYMES)) { re.lastIndex = 0; if (re.test(f)) s.add(k); } return s; };
/** Racines d'un texte, enrichies des équivalences sûres. */
const memo = (fn) => { const m = new Map(); return (t) => { const k = String(t || ""); let v = m.get(k); if (v === undefined) { if (m.size > 3000) m.clear(); m.set(k, v = fn(k)); } return v; }; };
export const enrichir = memo((texte) => {
  const s = new Set(racinesDe(texte)), t = fold(texte);
  for (const [re, mots] of FAMILLES) if (re.test(t)) mots.split(" ").forEach((w) => s.add(w[0] === "=" ? w : stem(w)));
  for (const k of sensDe(t)) s.add("=" + k);
  return s;
});
/** Les idées d'une exigence : chaque groupe est vu si l'un de ses mots est dans le CV. « Lecture de plans » compte pour une idée. */
export const idees = memo((texte) => {
  let f = fold(texte); const l = [];
  for (const [k, re] of Object.entries(SYNONYMES)) { re.lastIndex = 0; const m = f.match(re); if (m) { l.push(["=" + k]); f = f.replace(re, " "); } }
  for (const w of new Set(words(f).filter((w) => !REMPLISSAGE.has(w)).map(stem))) l.push([w]);
  return l;
});
export const vues = (l, s) => l.filter((g) => g.some((w) => s.has(w))).length;
