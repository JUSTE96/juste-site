// Neuf offres et neuf CV d'exemple, un par situation (alternance, reconversion, après une pause…). Tout est inventé :
// ni vraies annonces, ni vraies personnes. Servent aux pages situations/ et à atelier.html?exemple=…
// Le CV donné ici est celui de départ ; la version réécrite est dans outils/situations-textes.mjs, et outils/situations.mjs
// fabrique les pages en mesurant les deux avec le même moteur que l'atelier.

const offre = (titre, ligne, missions, profil) =>
  `${titre} (H/F)\n${ligne}\n\nVos missions\n${missions.map((m) => "• " + m).join("\n")}\n\nVotre profil\n${profil.map((p) => "• " + p).join("\n")}`;

export const SITUATIONS = [
  {
    id: "sans-experience", nom: "Sans expérience", intitule: "Employé de libre-service", ligne: "CDI 30 h · Angers",
    offre: offre("Employé de libre-service", "CDI 30 h – Angers",
      ["Remplir les rayons et vérifier les dates", "Renseigner les clients", "Tenir la réserve propre et rangée"],
      ["Débutants acceptés", "Mise en rayon et rotation des produits", "Accueil et orientation des clients", "Disponible le samedi et tôt le matin", "Ponctualité et esprit d'équipe", "Une première pratique de la caisse serait un plus"]),
    cv: "Inès Morel\nAngers\nFormation\nBac pro Métiers du commerce et de la vente, 2026\nExpérience\nStages en magasin pendant le lycée\nCentres d'intérêt\nHandball, cuisine, sorties entre amis\nQualités\nMotivée, dynamique, souriante, j'apprends vite",
  },
  {
    id: "alternance", nom: "Alternance", intitule: "Vendeur conseil en alternance", ligne: "Apprentissage 24 mois · Lille",
    offre: offre("Vendeur conseil en alternance, BTS MCO", "Contrat d'apprentissage de 24 mois – Lille",
      ["Accueillir et conseiller les clients", "Mettre les produits en valeur", "Participer aux inventaires"],
      ["Préparer un BTS MCO à la rentrée", "Goût du contact et du conseil client", "À l'aise avec Excel et les réseaux sociaux", "Rythme : 2 jours au CFA, 3 jours en magasin", "Ponctualité et sens de l'organisation", "Permis B serait un plus"]),
    cv: "Yanis Perrin\nLycéen sérieux et motivé, à la recherche d'une entreprise pour une alternance\nFormation\nBac STMG, session 2027\nExpérience\nBaby-sitting\nCompétences\nInformatique, réseaux sociaux\nLoisirs\nFootball, jeux vidéo",
  },
  {
    id: "stage", nom: "Stage", intitule: "Stage assistant communication", ligne: "Stage de 4 mois · Nantes",
    offre: offre("Stage assistant communication", "Stage de 4 mois – Nantes",
      ["Rédiger des contenus pour le site et les réseaux sociaux", "Préparer la lettre d'information", "Suivre les statistiques de lecture"],
      ["Étudiant en communication, de Bac +3 à Bac +5", "Convention de stage obligatoire", "Rédaction de contenus web et réseaux sociaux", "Maîtrise de Canva", "Anglais courant", "Des notions de montage vidéo seraient un plus"]),
    cv: "Lina Faure\nÉtudiante dynamique et créative, je recherche un stage enrichissant\nFormation\nLicence\nExpérience\nHôtesse de caisse\nCompétences\nPack Office, Canva, anglais\nLoisirs\nVoyages, lecture, écriture",
  },
  {
    id: "reconversion", nom: "Reconversion", intitule: "Secrétaire médical", ligne: "CDI · Tours",
    offre: offre("Secrétaire médical", "CDI 35 h – Tours",
      ["Accueillir les patients", "Gérer les rendez-vous de trois médecins", "Saisir les comptes rendus"],
      ["Titre professionnel de secrétaire médical ou équivalent exigé", "Accueil physique et téléphonique", "Gestion des agendas et prise de rendez-vous", "Maîtrise de Word et saisie de courriers", "Discrétion et sang-froid", "Une expérience en cabinet médical serait un plus"]),
    cv: "Sandrine Colas\nProfessionnelle polyvalente et motivée, en reconversion\nExpériences\n2015 - 2025 Adjointe de magasin, opticien, Tours : vente, gestion\n2009 - 2015 Vendeuse, prêt-à-porter\nFormation\nFormation en 2026\nQualités\nDynamique, à l'écoute",
  },
  {
    id: "apres-une-pause", nom: "Après une pause", intitule: "Assistant comptable", ligne: "CDI · Dijon",
    offre: offre("Assistant comptable", "CDI – Dijon",
      ["Tenir la comptabilité fournisseurs", "Préparer les paiements", "Relancer les pièces manquantes"],
      ["BTS comptabilité et gestion ou équivalent exigé", "2 ans d'expérience en comptabilité fournisseurs", "Saisie des factures et rapprochements bancaires", "Maîtrise d'Excel et de Sage", "Rigueur et autonomie", "La connaissance de la facturation électronique serait un plus"]),
    cv: "Claire Besson\nExpériences\n2016 - 2022 Assistante comptable, négoce de matériaux, Dijon\nFormation\nBTS CGO, 2015\nCompétences\nInformatique, organisation\nQualités\nSérieuse et discrète, je souhaite reprendre une activité",
  },
  {
    id: "apres-50-ans", nom: "Après 50 ans", intitule: "Technicien de maintenance industrielle", ligne: "CDI · Saint-Étienne",
    offre: offre("Technicien de maintenance industrielle", "CDI – Saint-Étienne",
      ["Entretenir et dépanner quatre lignes de conditionnement", "Tenir à jour l'historique des interventions", "Proposer des améliorations"],
      ["Bac pro maintenance ou expérience équivalente", "Maintenance préventive et curative de lignes automatisées", "Habilitation électrique BR exigée", "Utilisation d'une GMAO", "Lecture de schémas électriques", "Des notions d'automates Siemens seraient un plus"]),
    cv: "Philippe Garnier\nNé le 12 mars 1969, marié, deux enfants\nExpériences\n2003 - 2025 Usine agroalimentaire, Saint-Étienne\n1996 - 2003 Mécanicien d'entretien, papeterie\n1991 - 1996 Mécanicien, garage automobile\n1990 - 1991 Service militaire\n1987 - 1990 Manutentionnaire\nFormation\nBac pro, 1995\nBEP mécanique, 1987\nDivers\nPermis B, Word",
  },
  {
    id: "job-etudiant", nom: "Job étudiant ou saisonnier", intitule: "Serveur, saison d'été", ligne: "CDD de 2 mois · La Rochelle",
    offre: offre("Serveur, saison d'été", "CDD de 2 mois – La Rochelle",
      ["Dresser les tables", "Servir en salle et en terrasse", "Encaisser"],
      ["Disponible du 1er juillet au 31 août", "Service en salle et prise de commandes", "Travail le week-end et les jours fériés", "Rapidité et esprit d'équipe", "Bonne présentation", "Anglais apprécié"]),
    cv: "Théo Blanc\nÉtudiant, je cherche un job pour cet été\nFormation\nLicence de géographie\nExpérience\nAide dans un restaurant\nLangues\nAnglais, espagnol\nLoisirs\nSurf, photo",
  },
  {
    id: "diplome-etranger", nom: "Diplôme étranger", intitule: "Conducteur de travaux", ligne: "CDI · Lyon",
    offre: offre("Conducteur de travaux", "CDI – Lyon",
      ["Préparer et suivre deux chantiers de logements", "Animer les réunions de chantier", "Tenir le budget"],
      ["Diplôme d'ingénieur en génie civil ou équivalent exigé", "3 ans d'expérience en suivi de chantier", "Planning, budget et coordination des sous-traitants", "Maîtrise d'AutoCAD et de MS Project", "Français courant", "Une connaissance des normes françaises (DTU) serait un plus"]),
    cv: "Elena Popescu\nInginer constructor\nExpériences\n2019 - 2025 Inginer de șantier, Cluj-Napoca\nFormation\nDiplomă de inginer, 2019\nLangues\nRoumain, français, anglais\nDivers\nPermis B, informatique, travail en équipe, grande capacité d'adaptation",
  },
  {
    id: "rqth", nom: "RQTH et handicap", intitule: "Conseiller clientèle à distance", ligne: "CDI · Rennes",
    offre: offre("Conseiller clientèle à distance", "CDI – Rennes, télétravail possible",
      ["Répondre aux clients par téléphone et par courriel", "Traiter les réclamations", "Mettre à jour les dossiers"],
      ["1 an d'expérience en relation client", "Traitement des réclamations par téléphone et par courriel", "Utilisation d'un CRM", "Qualité d'expression écrite", "Esprit d'équipe", "Anglais serait un plus"]),
    cv: "Julien Marchand\nTravailleur handicapé (RQTH)\nProblèmes de dos, station debout impossible\nExpériences\n2021 - 2025 Vendeur, électroménager, Rennes\nFormation\nBac STMG, 2019\nQualités\nSérieux, volontaire",
  },
];

export const situation = (id) => SITUATIONS.find((s) => s.id === id);
