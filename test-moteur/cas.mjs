// Banc d'essai du moteur : offres et CV rédigés pour le test (ni vraies annonces, ni CV de vraies personnes).
// Chaque exigence attendue est repérée par une expression sur le texte replié (sans accents, minuscules).
// niveau / statut : une valeur, ou une liste quand plusieurs lectures sont honnêtement défendables (la première sert au score de référence).
// optionnel : ligne qu'on accepte de voir extraite sans l'exiger (ni rappel, ni faux positif).
// plafond : le CV doit déclencher le plafond à 49 % (critère éliminatoire absent).

export const CAS = [
  {
    id: "aide-soignant", metier: "soin",
    offre: `Aide-soignant de nuit (H/F)
EHPAD Les Tilleuls - Vandœuvre-lès-Nancy
CDI - Temps plein - Travail de nuit

Au sein d'un EHPAD de 80 lits, vous assurez les soins d'hygiène et de confort des résidents la nuit, la surveillance et les transmissions à l'infirmière de jour.

Profil recherché :
- Diplôme d'État d'Aide-Soignant (DEAS) obligatoire
- Expérience en gériatrie de 1 an minimum
- Connaissance des transmissions ciblées
- Bienveillance, patience et discrétion
- Une expérience du travail de nuit serait appréciée

Rémunération : selon grille CCN 51 + prime de nuit`,
    attendu: [
      { re: /deas|aide.soignant/, niveau: "obligatoire", elim: true },
      { re: /geriatrie/, niveau: "obligatoire" },
      { re: /transmissions ciblees/, niveau: "souhaitee" },
      { re: /bienveillance/, niveau: "souhaitee" },
      { re: /travail de nuit/, niveau: "atout" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", ["presente", "partielle"], "presente"],
        cv: `Sophie Marchal
Aide-soignante diplômée
Expériences
2019 - 2025 Aide-soignante de nuit, EHPAD Saint-Rémy, Nancy : soins d'hygiène et de confort, surveillance des résidents, transmissions ciblées
2017 - 2019 Agent de service hospitalier, CHU de Nancy
Formation
Diplôme d'État d'aide-soignant (DEAS), 2019
Qualités
Patience, bienveillance, discrétion` },
      { nom: "faible", plafond: true, statuts: ["absente", ["presente", "partielle"], "absente", ["partielle", "presente"], "absente"],
        cv: `Julien Ferry
Expériences
2023 - 2025 Agent de service hospitalier, EHPAD Les Lilas, Toul : bionettoyage des chambres, service des repas aux résidents, aide aux soignants
2020 - 2023 Employé libre-service, supermarché
Formation
Bac pro commerce, 2020
Qualités
Patience, ponctualité` },
    ],
  },
  {
    id: "auxiliaire-de-vie", metier: "soin",
    offre: `Auxiliaire de vie sociale H/F - CDD 6 mois - Rennes
Notre association d'aide à domicile recherche une auxiliaire de vie pour accompagner des personnes âgées et en situation de handicap : aide au lever et au coucher, aide à la toilette, préparation des repas, courses.
Vous êtes titulaire du DEAES ou du titre professionnel ADVF. Le permis B et un véhicule sont indispensables (secteur rural, indemnités kilométriques). Une expérience auprès de personnes âgées dépendantes est souhaitée. Débutants motivés acceptés si diplômés.
Temps partiel 28h/semaine, salaire 12,10 € brut de l'heure.`,
    attendu: [
      { re: /deaes|advf/, niveau: "obligatoire", elim: true },
      { re: /permis b/, niveau: "obligatoire", elim: true },
      { re: /personnes agees dependantes/, niveau: "souhaitee" },
      { re: /aide au lever/, niveau: ["souhaitee", "atout"], optionnel: true },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente"],
        cv: `Nadia Leroy
Expériences
2021 - 2025 Aide à domicile, ADMR Rennes : aide au lever, à la toilette et aux repas de personnes âgées dépendantes, courses
2018 - 2021 Agent d'entretien
Formation
Titre professionnel ADVF, 2021
Divers
Permis B, véhicule personnel` },
      { nom: "faible", plafond: true, statuts: ["absente", ["absente", "partielle"], ["partielle", "absente"], "partielle"],
        cv: `Manon Girard
Expériences
2024 - 2025 Baby-sitting régulier, deux enfants de 4 et 7 ans : sorties d'école, repas, bain
2023 Bénévole, visites à des personnes âgées isolées avec une association de quartier
Formation
Bac général, 2023
Divers
Code de la route obtenu, permis en cours` },
    ],
  },
  {
    id: "macon-vrd", metier: "batiment",
    offre: `Maçon VRD (H/F)
Entreprise de travaux publics - Haute-Garonne
CDI

Missions :
- Pose de bordures et de réseaux d'assainissement
- Réalisation de regards et de petits ouvrages en béton
- Lecture de plans

Profil :
- CAP maçon ou CAP constructeur de routes exigé
- 3 ans d'expérience minimum en VRD
- Permis B obligatoire, permis C apprécié
- AIPR opérateur serait un plus
- Respect des consignes de sécurité`,
    attendu: [
      { re: /\bcap\b/, niveau: "obligatoire", elim: true },
      { re: /3 ans/, niveau: "obligatoire" },
      { re: /permis b/, niveau: "obligatoire", elim: true },
      { re: /permis c/, niveau: "atout" },
      { re: /aipr/, niveau: "atout" },
      { re: /securite/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "absente", "presente", "presente"],
        cv: `Rachid Amrani
Expériences
2016 - 2025 Maçon VRD, Colas, Toulouse : pose de bordures, réseaux d'assainissement, regards, lecture de plans, respect des consignes de sécurité
2014 - 2016 Manœuvre TP
Formation
CAP constructeur de routes, 2014
AIPR opérateur, 2022
Divers
Permis B` },
      { nom: "partiel", plafond: false, statuts: ["presente", "partielle", "presente", "absente", "absente", ["absente", "partielle"]],
        cv: `Kevin Lopez
Expériences
2022 - 2024 Maçon gros œuvre, Bâti 31, Muret : montage de murs en parpaings, coffrage, dalles
2021 - 2022 Apprenti maçon
Formation
CAP maçon, 2022
Divers
Permis B` },
    ],
  },
  {
    id: "electricien", metier: "batiment",
    offre: `Électricien bâtiment H/F
Intérim - mission longue - Lyon 7e
Vos missions : tirage de câbles, pose d'appareillages, raccordement de tableaux électriques en logement neuf.
Votre profil :
Titulaire d'un CAP électricien ou d'un Bac pro MELEC.
Habilitations électriques B1V BR à jour exigées.
Idéalement 2 ans d'expérience en électricité bâtiment.
Autonome et rigoureux.
Taux horaire : 13 à 15 € selon expérience.`,
    attendu: [
      { re: /cap electricien|melec/, niveau: "obligatoire", elim: true },
      { re: /habilitation/, niveau: "obligatoire", elim: true },
      { re: /2 ans/, niveau: ["souhaitee", "atout"] },
      { re: /autonome/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", ["presente", "partielle"]],
        cv: `Thomas Garnier
Expériences
2018 - 2025 Électricien, SPIE, Lyon : tirage de câbles, pose d'appareillages, raccordement de tableaux en logement neuf
Formation
Bac pro MELEC, 2018
Habilitation électrique B1V BR H0V, renouvelée en 2024
Qualités
Autonome, rigoureux` },
      { nom: "faible", plafond: true, statuts: [["partielle", "absente"], "absente", ["absente", "partielle"], "absente"],
        cv: `Mehdi Saïdi
Expériences
2022 - 2025 Manutentionnaire, entrepôt Geodis, Saint-Priest : chargement, déchargement, rangement
Formation
CAP électricien en cours (formation adulte, examen prévu en juin 2026)
Qualités
Ponctuel, motivé` },
    ],
  },
  {
    id: "commis-cuisine", metier: "restauration",
    offre: `Commis de cuisine (H/F)
Brasserie - Bordeaux centre - CDD saisonnier 4 mois

Missions
- Mise en place et préparations froides
- Plonge et entretien du poste
- Aide au chef pendant le service

Profil
- Débutant accepté
- Pas de diplôme requis
- Connaissance des règles d'hygiène HACCP souhaitée
- Disponible les week-ends et jours fériés
- Rapidité et esprit d'équipe`,
    attendu: [
      { re: /haccp/, niveau: "souhaitee" },
      { re: /week.?end/, niveau: ["obligatoire", "souhaitee"] },
      { re: /rapidite/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", ["partielle", "presente", "absente"], "presente"],
        cv: `Inès Garcia
Expériences
2023 - 2025 Employée polyvalente, restauration rapide, Bordeaux : préparations froides, plonge, respect des règles d'hygiène HACCP, service le week-end
Formation
CAP production et service en restaurations, 2023
Qualités
Rapide, esprit d'équipe` },
      { nom: "faible", plafond: false, statuts: ["absente", "absente", ["partielle", "absente"]],
        cv: `Lucas Bernard
Expériences
2024 - 2025 Livreur à vélo, plateforme de livraison
2023 Vendangeur, Saint-Émilion
Formation
Bac pro maintenance des véhicules, 2023
Qualités
Endurant, ponctuel` },
    ],
  },
  {
    id: "serveur", metier: "restauration",
    offre: `Serveur / Serveuse en restaurant traditionnel
CDI 39h - Annecy

Le poste
Accueil des clients, prise de commande, service en salle et en terrasse, encaissement.

Profil recherché
2 ans d'expérience en restauration traditionnelle exigés.
Anglais indispensable (clientèle touristique).
Le port de plateaux et le service à l'assiette n'ont pas de secret pour vous.
Sens du service et sourire.
Notions d'italien appréciées.`,
    attendu: [
      { re: /2 ans/, niveau: "obligatoire" },
      { re: /anglais/, niveau: "obligatoire" },
      { re: /plateaux/, niveau: "souhaitee" },
      { re: /sens du service/, niveau: "souhaitee" },
      { re: /italien/, niveau: "atout" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", "absente"],
        cv: `Camille Rey
Expériences
2020 - 2025 Serveuse, restaurant La Ferme, Annecy : service à l'assiette, port de plateaux, prise de commande, encaissement
2019 - 2020 Runner, brasserie
Langues
Anglais courant
Qualités
Sens du service, souriante` },
      { nom: "partiel", plafond: false, statuts: ["partielle", ["partielle", "presente"], "partielle", ["partielle", "absente"], "absente"],   // serveur : le sens du service se devine, il ne se lit pas
        cv: `Hugo Martin
Expériences
2024 - 2025 Serveur, pizzeria, Chambéry : prise de commande, port de plateaux, encaissement
Formation
Bac STHR, 2024
Langues
Anglais scolaire` },
    ],
  },
  {
    id: "cariste", metier: "logistique",
    offre: `Cariste H/F
Agence d'intérim - Plateforme logistique de Lesquin (59)
Mission de 3 mois renouvelable, horaires en 2x8

Vos missions :
- Chargement et déchargement des camions
- Mise en stock et réapprovisionnement des allées
- Inventaires tournants

Profil :
- CACES R489 catégories 3 et 5 en cours de validité obligatoire
- Expérience de 6 mois minimum en entrepôt
- La connaissance d'un WMS (Reflex) serait appréciée
- Rigueur et respect des règles de sécurité`,
    attendu: [
      { re: /caces/, niveau: "obligatoire", elim: true },
      { re: /6 mois/, niveau: "obligatoire" },
      { re: /wms|reflex/, niveau: "atout" },
      { re: /rigueur/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente"],
        cv: `Yanis Petit
Expériences
2021 - 2025 Cariste, entrepôt Kiabi, Lesquin : chargement et déchargement, mise en stock, inventaires sur WMS Reflex
Formation
CACES R489 catégories 1, 3 et 5 (renouvelés en 2023)
Qualités
Rigoureux, respect des règles de sécurité` },
      { nom: "faible", plafond: true, statuts: ["absente", ["partielle", "absente"], "absente", "absente"],
        cv: `Dylan Lefèvre
Expériences
2025 Préparateur de commandes (intérim, 4 mois), entrepôt Lidl : préparation au terminal de scan
2022 - 2024 Équipier, restauration rapide
Formation
Bac pro logistique, 2022
Qualités
Ponctuel` },
    ],
  },
  {
    id: "preparateur-ft", metier: "logistique",
    offre: `Préparateur de commandes (H/F)
Publié le 12/11/2026 - 62 - Lens
Au sein d'un entrepôt de produits frais, vous préparez les commandes des magasins à l'aide de la commande vocale, et vous filmez les palettes avant expédition. Travail au froid (2 à 4 °C).
Type de contrat : CDD - 6 Mois
Durée du travail : 35H/semaine, travail en horaires décalés
Salaire : 1850 € brut mensuel
Profil souhaité
Expérience
Débutant accepté
Formation
CACES R489 cat. 1 - Souhaité
Permis
B - Véhicule léger - Souhaité
Savoir-être professionnels
Faire preuve de rigueur et de précision
Travailler en équipe
Faire preuve de réactivité`,
    attendu: [
      { re: /caces/, niveau: "souhaitee" },
      { re: /^b\b|vehicule leger|permis/, niveau: "souhaitee" },
      { re: /rigueur/, niveau: "souhaitee" },
      { re: /equipe/, niveau: "souhaitee" },
      { re: /reactivite/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: [["presente", "partielle"], "presente", ["presente", "partielle"], "presente", ["presente", "partielle"]],
        cv: `Sarah Duval
Expériences
2022 - 2025 Préparatrice de commandes en froid positif, Stef, Arras : préparation à la commande vocale, filmage des palettes, travail en équipe
Formation
CACES R489 catégorie 1, 2023
Divers
Permis B
Rigoureuse, réactive` },
      { nom: "faible", plafond: false, statuts: ["absente", "absente", "absente", ["absente", "partielle"], "absente"],
        cv: `Lina Haddad
Expériences
2024 - 2025 Caissière, supermarché, Liévin : encaissement, accueil client
2023 Stage de vente en boulangerie
Formation
CAP équipier polyvalent du commerce, 2024
Qualités
Souriante, polie` },
    ],
  },
  {
    id: "vendeur-pap", metier: "commerce",
    offre: `Vendeur prêt-à-porter H/F - CDI 30h - Lille

Missions :
Accueillir et conseiller la clientèle, tenir la caisse, réceptionner les livraisons, participer aux inventaires.

Profil :
Vous avez au moins 1 an d'expérience dans la vente, idéalement dans le textile.
Vous êtes disponible le samedi.
Un bac pro commerce est souhaité mais pas obligatoire.
Aisance relationnelle et goût pour la mode.
L'anglais est un plus.`,
    attendu: [
      { re: /1 an/, niveau: "obligatoire" },
      { re: /samedi/, niveau: ["obligatoire", "souhaitee"] },
      { re: /bac pro/, niveau: "souhaitee" },
      { re: /aisance relationnelle/, niveau: "souhaitee" },
      { re: /anglais/, niveau: "atout" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", ["absente", "presente"], "presente", "presente", "absente"],
        cv: `Emma Roux
Expériences
2021 - 2025 Vendeuse, boutique Jules, Lille : accueil et conseil client, encaissement, réception des livraisons, inventaires
Formation
Bac pro métiers du commerce et de la vente, 2021
Qualités
Aisance relationnelle, passionnée de mode` },
      { nom: "partiel", plafond: false, statuts: ["partielle", "absente", ["absente", "partielle"], ["absente", "partielle"], "presente"],
        cv: `Lucie Moreau
Expériences
2025 Vendeuse saisonnière (6 mois), magasin de souvenirs, Le Touquet : accueil client, encaissement
2024 Job d'été, accueil en camping
Formation
Licence LEA anglais-espagnol, 2024
Langues
Anglais courant, espagnol B2` },
    ],
  },
  {
    id: "hote-caisse", metier: "commerce",
    offre: `Hôte / Hôtesse de caisse
Hypermarché - Villeneuve-d'Ascq - CDD 3 mois, 25h

Vous accueillez les clients, enregistrez les achats et encaissez les paiements. Vous veillez à la bonne tenue de votre caisse.
Aucune expérience exigée : une formation est assurée en magasin.
Vous êtes à l'aise avec les chiffres et le rendu de monnaie.
Ponctualité et amabilité sont indispensables.
Disponibilité en soirée et le samedi nécessaire.`,
    attendu: [
      { re: /chiffres|monnaie/, niveau: ["souhaitee", "obligatoire"] },
      { re: /ponctualite/, niveau: "obligatoire" },
      { re: /disponibilite/, niveau: "obligatoire" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: [["presente", "partielle"], ["presente", "partielle"], ["absente", "partielle"]],
        cv: `Aïcha Benali
Expériences
2024 - 2025 Hôtesse de caisse, supermarché, Roubaix : encaissement, rendu de monnaie, tenue de caisse, accueil client
Formation
Bac pro commerce, 2024
Qualités
Ponctuelle, aimable` },
    ],
  },
  {
    id: "comptable", metier: "bureau",
    offre: `Comptable général H/F
Cabinet d'expertise comptable - Nantes - CDI

Vos missions
- Tenue de la comptabilité d'un portefeuille de PME
- Préparation des déclarations de TVA
- Révision et établissement des bilans

Votre profil
- BTS CG ou DCG exigé
- 3 ans d'expérience minimum en cabinet
- Maîtrise de Sage et d'Excel indispensable
- La connaissance de Cegid serait un plus
- Rigueur et sens de l'organisation`,
    attendu: [
      { re: /bts|dcg/, niveau: "obligatoire", elim: true },
      { re: /3 ans/, niveau: "obligatoire" },
      { re: /sage/, niveau: "obligatoire" },
      { re: /cegid/, niveau: "atout" },
      { re: /rigueur/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "absente", "presente"],
        cv: `Claire Dubois
Expériences
2018 - 2025 Collaboratrice comptable, cabinet Fiducial, Nantes : tenue comptable de PME, déclarations de TVA, révision et bilans
Formation
DCG, 2018
BTS comptabilité et gestion, 2016
Logiciels
Sage, Excel (tableaux croisés)
Qualités
Rigueur, organisation` },
      { nom: "partiel", plafond: false, statuts: ["presente", "partielle", ["partielle", "presente"], "presente", "absente"],
        cv: `Romain Petit
Expériences
2023 - 2025 Assistant comptable, PME industrielle, Saint-Nazaire : saisie des factures, rapprochements bancaires
Formation
BTS comptabilité et gestion, 2023
Logiciels
Cegid, Excel` },
    ],
  },
  {
    id: "assistant-rh", metier: "bureau",
    offre: `Assistant RH (H/F)
Groupe industriel - Strasbourg - CDD 12 mois

Missions : suivi des dossiers du personnel, préparation des éléments de paie, organisation des visites médicales, accueil des nouveaux arrivants.

Compétences requises :
• Formation Bac+2/3 en ressources humaines
• Maîtrise du Pack Office
• Anglais courant souhaité
• Discrétion et sens de la confidentialité
• Une première expérience en RH est un atout`,
    attendu: [
      { re: /bac\s*\+\s*2|ressources humaines/, niveau: ["souhaitee", "obligatoire"] },
      { re: /pack office/, niveau: "obligatoire" },
      { re: /anglais/, niveau: "souhaitee" },
      { re: /discretion/, niveau: "souhaitee" },
      { re: /premiere experience/, niveau: "atout" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", "presente"],
        cv: `Julie Klein
Expériences
2022 - 2025 Assistante ressources humaines, Hager, Obernai : dossiers du personnel, éléments de paie, visites médicales
Formation
Licence professionnelle ressources humaines, 2022
BTS support à l'action managériale, 2021
Compétences
Word, Excel, PowerPoint, Outlook
Anglais courant (TOEIC 880)
Qualités
Discrétion, confidentialité` },
      { nom: "partiel", plafond: false, statuts: ["absente", "presente", "absente", ["presente", "partielle"], "absente"],
        cv: `Léo Schmitt
Expériences
2021 - 2025 Hôte d'accueil, salle de sport, Strasbourg : accueil, inscriptions, encaissements
Formation
Bac STMG, 2021
Compétences
Word, Excel
Qualités
Discret, souriant` },
    ],
  },
  {
    id: "chauffeur-pl", metier: "transport",
    offre: `Conducteur PL / SPL (H/F)
Transports régionaux - Base d'Orléans - CDI
Livraisons en messagerie sur la région Centre, retour au domicile tous les soirs.
Profil :
Permis C et CE obligatoires.
FIMO ou FCO à jour, carte conducteur en cours de validité.
2 ans d'expérience en messagerie exigés.
Le permis ADR serait un plus.
Ponctualité et sens du service.`,
    attendu: [
      { re: /permis c/, niveau: "obligatoire", elim: true },
      { re: /fimo|fco/, niveau: "obligatoire", elim: true },
      { re: /2 ans/, niveau: "obligatoire" },
      { re: /adr/, niveau: "atout" },
      { re: /ponctualite/, niveau: "souhaitee" },
      { re: /carte conducteur/, niveau: ["obligatoire", "souhaitee"], optionnel: true },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "absente", "presente"],
        cv: `Patrick Morel
Expériences
2015 - 2025 Conducteur SPL, Transports Lebrun, Orléans : messagerie régionale, livraisons et enlèvements
Formation
Permis B, C, CE
FIMO marchandises 2015, FCO renouvelée en 2023
Carte conducteur valide jusqu'en 2027
Qualités
Ponctuel, sens du service` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", ["partielle", "absente"], "absente", "partielle"],
        cv: `Antoine Roche
Expériences
2021 - 2025 Chauffeur livreur VL, Chronopost, Orléans : tournées de livraison de colis en utilitaire 20 m3
Formation
Permis B
Qualités
Ponctuel, autonome` },
    ],
  },
  {
    id: "livreur-vl", metier: "transport",
    offre: `Chauffeur livreur VL H/F
Livraison de colis en utilitaire - Toulouse nord - CDI 35h
Profil recherché :
- Permis B depuis plus de 3 ans exigé
- Une expérience en livraison est appréciée
- Bonne connaissance du secteur toulousain
- Port de charges (jusqu'à 30 kg)
- Sérieux et ponctualité`,
    attendu: [
      { re: /permis b/, niveau: "obligatoire", elim: true },
      { re: /livraison/, niveau: "atout" },
      { re: /secteur/, niveau: "souhaitee" },
      { re: /port de charges/, niveau: "souhaitee" },
      { re: /ponctualite/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", ["presente", "absente"], "presente"],
        cv: `Antoine Roche
Expériences
2021 - 2025 Chauffeur livreur VL, Chronopost, Toulouse : tournées de livraison de colis dans le secteur toulousain
Formation
Permis B (2016)
Qualités
Sérieux, ponctuel` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", "absente", "absente", "absente"],
        cv: `Noah Dupont
Expériences
2024 - 2025 Équipier polyvalent, restauration rapide, Montauban : préparation, caisse, nettoyage
Formation
CAP cuisine, 2024
Divers
Code de la route obtenu` },
    ],
  },
  {
    id: "agent-entretien", metier: "nettoyage",
    offre: `Agent d'entretien (H/F)
Entreprise de propreté - Bureaux à Montpellier - CDI temps partiel 20h, horaires de 6h à 10h
Missions
Nettoyage des bureaux, des sanitaires et des parties communes, vidage des corbeilles, utilisation d'une autolaveuse.
Profil
Débutant accepté, pas de diplôme requis.
Connaissance des produits d'entretien et des règles de dosage.
Autonomie et discrétion.
Le permis B est souhaité (plusieurs sites).`,
    attendu: [
      { re: /produits d entretien/, niveau: "souhaitee" },
      { re: /autonomie/, niveau: "souhaitee" },
      { re: /permis b/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente"],
        cv: `Fatou Diallo
Expériences
2019 - 2025 Agent de propreté, Onet, Montpellier : nettoyage de bureaux et sanitaires, autolaveuse, dosage des produits d'entretien
Divers
Permis B
Qualités
Autonome, discrète` },
      { nom: "faible", plafond: false, statuts: ["absente", "absente", "absente"],
        cv: `Kevin Morel
Expériences
2024 - 2025 Vendeur de journaux, kiosque, Montpellier
2023 Stage en magasin de sport
Formation
CAP vente, 2023
Qualités
Souriant` },
    ],
  },
  {
    id: "auxiliaire-puericulture", metier: "petite enfance",
    offre: `Auxiliaire de puériculture (F/H)
Multi-accueil municipal - 60 berceaux - Grenoble
Contrat : CDD 6 mois, temps complet

Missions
- Accueil des enfants et des familles
- Soins d'hygiène, repas, temps de sieste
- Animation d'activités d'éveil

Profil recherché
- Diplôme d'État d'auxiliaire de puériculture (DEAP) exigé
- Expérience auprès des jeunes enfants souhaitée
- Connaissance du développement de l'enfant
- Formation aux gestes de premiers secours (PSC1) appréciée
- Patience, douceur et travail en équipe`,
    attendu: [
      { re: /deap|auxiliaire de puericulture/, niveau: "obligatoire", elim: true },
      { re: /jeunes enfants/, niveau: "souhaitee" },
      { re: /developpement/, niveau: "souhaitee" },
      { re: /psc1|premiers secours/, niveau: "atout" },
      { re: /patience/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", ["presente", "partielle"], "presente", "presente"],
        cv: `Élodie Vidal
Expériences
2020 - 2025 Auxiliaire de puériculture, crèche Les Pitchouns, Grenoble : soins, repas, activités d'éveil adaptées au développement de l'enfant
Formation
Diplôme d'État d'auxiliaire de puériculture (DEAP), 2020
PSC1, 2022
Qualités
Patience, douceur, travail en équipe` },
      { nom: "partiel", plafond: true, statuts: ["absente", "presente", ["partielle", "absente"], "absente", ["presente", "partielle"]],
        cv: `Chloé Faure
Expériences
2022 - 2025 Agent petite enfance, micro-crèche Les Lutins, Échirolles : accueil des jeunes enfants, repas, change, activités d'éveil
Formation
CAP accompagnant éducatif petite enfance (AEPE), 2022
Qualités
Patience, travail en équipe` },
    ],
  },
  {
    id: "cap-aepe", metier: "petite enfance",
    offre: `Agent petite enfance - CAP AEPE (H/F)
Crèche associative - Lyon 8e - CDI 35h

Au quotidien : accueil des enfants de 10 semaines à 3 ans, change, repas, accompagnement à la sieste, entretien des locaux et du linge.

Votre profil
CAP AEPE (ex CAP Petite Enfance) obligatoire.
Vous avez idéalement une expérience en collectivité.
Le PSC1 serait apprécié.
Bienveillance et sens de l'observation.`,
    attendu: [
      { re: /aepe|petite enfance/, niveau: "obligatoire", elim: true },
      { re: /collectivite/, niveau: ["souhaitee", "atout"] },
      { re: /psc1/, niveau: "atout" },
      { re: /bienveillance/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "absente", "presente"],
        cv: `Chloé Faure
Expériences
2022 - 2025 Agent petite enfance, micro-crèche Les Lutins, Villeurbanne : accueil des enfants en collectivité, change, repas, sieste
Formation
CAP accompagnant éducatif petite enfance (AEPE), 2022
Qualités
Bienveillance, sens de l'observation` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", "absente", "absente"],
        cv: `Laura Petit
Expériences
2023 - 2025 Hôtesse de caisse, hypermarché, Vénissieux
Formation
CAP coiffure, 2022
Qualités
Souriante, ponctuelle` },
    ],
  },
  {
    id: "dev-web", metier: "informatique",
    offre: `Développeur Full Stack JavaScript (H/F)
ESN - Paris 9e - CDI - Télétravail 2 jours par semaine

Vos missions
- Développer de nouvelles fonctionnalités sur une application React / Node.js
- Écrire des tests unitaires
- Participer aux revues de code

Profil
- Bac+3 à Bac+5 en informatique
- 3 ans d'expérience minimum en développement JavaScript
- Maîtrise de React et Node.js
- Git indispensable
- Docker et AWS seraient un plus
- Anglais technique lu`,
    attendu: [
      { re: /bac\s*\+\s*3/, niveau: ["souhaitee", "obligatoire"] },
      { re: /3 ans/, niveau: "obligatoire" },
      { re: /react/, niveau: "obligatoire" },
      { re: /\bgit\b/, niveau: "obligatoire" },
      { re: /docker/, niveau: "atout" },
      { re: /anglais/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", "partielle", "presente"],
        cv: `Nicolas Blanc
Expériences
2019 - 2025 Développeur full stack, Octo, Paris : applications React et Node.js, tests unitaires avec Jest, revues de code sur GitLab
Formation
Master informatique, Université Paris-Saclay, 2019
Compétences
JavaScript, TypeScript, React, Node.js, Git, Docker
Langues
Anglais technique` },
      { nom: "partiel", plafond: false, statuts: ["presente", "partielle", "partielle", "presente", "absente", ["absente", "partielle"]],
        cv: `Sami Bouaziz
Expériences
2024 - 2025 Développeur front-end junior, start-up, Lille : intégration d'interfaces en React
2023 - 2024 Alternance développeur web, agence web
Formation
Licence professionnelle développement web, 2024
Compétences
HTML, CSS, JavaScript, React, Git` },
    ],
  },
  {
    id: "technicien-support", metier: "informatique",
    offre: `Technicien support informatique H/F
Collectivité territoriale - Angers - CDD 1 an

Missions : assistance aux utilisateurs (niveau 1 et 2), installation des postes de travail, gestion des comptes dans l'Active Directory.

Profil recherché :
BTS SIO option SISR ou équivalent exigé.
Bonne connaissance de Windows 11 et de l'Active Directory.
Une expérience en support utilisateurs est souhaitée.
Le permis B serait un plus pour les déplacements sur les sites.
Pédagogie et patience.`,
    attendu: [
      { re: /bts sio|sisr/, niveau: "obligatoire", elim: true },
      { re: /windows|active directory/, niveau: "souhaitee" },
      { re: /support utilisateurs/, niveau: "souhaitee" },
      { re: /permis b/, niveau: "atout" },
      { re: /pedagogie/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", "presente"],
        cv: `Maxime Robin
Expériences
2022 - 2025 Technicien support, mairie de Cholet : assistance aux utilisateurs niveau 1 et 2, installation de postes Windows 11, gestion des comptes Active Directory
Formation
BTS SIO option SISR, 2022
Divers
Permis B
Qualités
Pédagogue, patient` },
      { nom: "partiel", plafond: true, statuts: ["absente", "partielle", "absente", "absente", "absente"],
        cv: `Enzo Lambert
Expériences
2024 - 2025 Vendeur en rayon informatique, Boulanger, Angers : conseil sur les ordinateurs Windows, installation de logiciels pour les clients
Formation
Bac pro systèmes numériques, 2024` },
    ],
  },
];
