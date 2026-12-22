// CV d'exemple pour les modèles : des personnages fictifs, rédigés pour montrer une page remplie.
// Numéros pris dans la tranche réservée aux fictions (06 39 98), adresses en exemple.fr. Portraits dessinés, jamais de photo d'une vraie personne.

const cv = (id, nom, titre, ville, profil, reste) => ({
  id, intitule: titre, dessin: reste.dessin,
  cv: { nom, titre, contact: `${ville} · 06 39 98 ${reste.tel} · ${nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, ".")}@exemple.fr`, profil,
    experiences: reste.exp.map(([dates, poste, lieu, ...details]) => ({ dates, poste, lieu, details })),
    formation: reste.formation, competences: reste.competences, qualites: reste.qualites, langues: reste.langues, divers: reste.divers },
});

export const EXEMPLES_CV = [
  cv("soin", "Inès Carlier", "Aide-soignante", "Nancy", "Aide-soignante diplômée, six ans auprès de personnes âgées, à domicile puis en établissement. Attentive aux gestes et aux transmissions.", {
    tel: "12 04", dessin: { peau: "#e8b796", cheveux: "#4a2c22", coupe: "chignon", haut: "#f4f7f7" },
    exp: [["2022 – Aujourd'hui", "Aide-soignante", "EHPAD Les Glycines, Nancy", "Soins d'hygiène et de confort de 12 résidents par service", "Transmissions écrites et orales à chaque relève", "Accompagnement des repas et des déplacements"],
      ["2019 – 2022", "Aide-soignante", "Clinique du Parc, Metz", "Surveillance de l'état de santé et alerte à l'infirmière", "Installation des patients avant et après les soins"],
      ["2018 – 2019", "Agente de service hospitalier", "CHR, Metz", "Entretien des chambres et du matériel"]],
    formation: ["Diplôme d'État d'aide-soignant (DEAS), 2019", "AFGSU niveau 2, 2023", "Bac professionnel ASSP, 2018"],
    competences: ["Soins d'hygiène", "Prévention des chutes", "Transmissions", "Aide au repas", "Logiciel de soins"], qualites: ["Écoute", "Patience", "Travail en équipe"], langues: ["Anglais (A2)"], divers: ["Permis B, véhicule personnel", "Disponible en horaires décalés"] }),
  cv("vente", "Malik Fontaine", "Responsable de boutique", "Lille", "Huit ans dans la vente de vêtements, dont trois à la tête d'une équipe. J'aime une boutique bien tenue et des clients qui reviennent.", {
    tel: "23 17", dessin: { peau: "#8d5a3b", cheveux: "#1c1512", coupe: "court", barbe: true, haut: "#2f3a4f" },
    exp: [["2022 – Aujourd'hui", "Responsable de boutique", "Maison Tilleul, Lille", "Encadrement de 5 vendeurs et planning de la semaine", "Suivi du chiffre d'affaires, commandes et inventaires", "Mise en place des vitrines à chaque saison"],
      ["2019 – 2022", "Vendeur conseil", "Atelier Nord, Roubaix", "Accueil, conseil et encaissement", "Réception et rangement des livraisons"],
      ["2017 – 2019", "Vendeur", "Halle aux tissus, Lille", "Mise en rayon et tenue de la caisse"]],
    formation: ["BTS Management commercial opérationnel, 2017", "Bac professionnel Commerce, 2015"],
    competences: ["Conseil client", "Merchandising", "Gestion des stocks", "Encaissement", "Animation d'équipe"], qualites: ["Sens du contact", "Organisation", "Calme"], langues: ["Anglais (B2)", "Arabe (courant)"], divers: ["Permis B"] }),
  cv("cuisine", "Louise Garnier", "Cheffe de partie", "Bordeaux", "Cuisinière formée au poste chaud, passionnée par les produits de saison. À l'aise dans une brigade comme dans une petite équipe.", {
    tel: "31 48", dessin: { peau: "#f0c6a6", cheveux: "#a4562a", coupe: "carre", haut: "#fbfbf8" },
    exp: [["2021 – Aujourd'hui", "Cheffe de partie", "Le Comptoir des Quais, Bordeaux", "Poste chaud, 80 couverts par service", "Élaboration des plats du jour avec les producteurs", "Formation de deux apprentis"],
      ["2018 – 2021", "Commise de cuisine", "Auberge du Lavoir, Libourne", "Préparations froides et desserts", "Réception des marchandises et contrôle des températures"],
      ["2016 – 2018", "Apprentie cuisinière", "Table d'Émile, Bergerac", "Mise en place et dressage"]],
    formation: ["CAP Cuisine, 2018", "Formation hygiène alimentaire (HACCP), 2021"],
    competences: ["Poste chaud", "Cuissons", "Dressage", "Fiches techniques", "Règles HACCP"], qualites: ["Rigueur", "Rapidité", "Esprit d'équipe"], langues: ["Anglais (B1)", "Espagnol (A2)"], divers: ["Disponible le soir et le week-end"] }),
  cv("conduite", "Bruno Lacaze", "Conducteur de bus", "Toulouse", "Conducteur de transport en commun depuis neuf ans, sans accident responsable. Ponctuel et à l'aise avec tous les publics.", {
    tel: "40 62", dessin: { peau: "#e3b08c", cheveux: "#8a8378", coupe: "court", haut: "#33506b" },
    exp: [["2019 – Aujourd'hui", "Conducteur de bus", "Réseau urbain, Toulouse", "Conduite sur 6 lignes, de jour et en soirée", "Information et accueil des voyageurs", "Contrôle du véhicule avant chaque départ"],
      ["2016 – 2019", "Conducteur de car scolaire", "Cars Occitans, Muret", "Circuits scolaires et sorties", "Tenue du carnet de bord"],
      ["2011 – 2016", "Chauffeur livreur", "Midi Colis, Toulouse", "Tournées de 60 points de livraison"]],
    formation: ["Permis D et FIMO voyageurs, 2016", "FCO voyageurs, 2021", "Sauveteur secouriste du travail, 2023"],
    competences: ["Conduite souple", "Règlementation sociale", "Accueil des voyageurs", "Contrôle du véhicule"], qualites: ["Ponctualité", "Sang-froid", "Courtoisie"], langues: ["Espagnol (B1)"], divers: ["Permis B et D en cours de validité"] }),
  cv("logistique", "Samira Haddad", "Cariste", "Lyon", "Cariste polyvalente, cinq ans en entrepôt. Habituée aux charges lourdes, au scan et aux inventaires tournants.", {
    tel: "57 33", dessin: { peau: "#c98f68", cheveux: "#231815", coupe: "long", haut: "#e06a1b" },
    exp: [["2022 – Aujourd'hui", "Cariste", "Entrepôt Rhône Logistique, Saint-Priest", "Chargement et déchargement de 25 camions par jour", "Rangement en hauteur jusqu'à 9 mètres", "Inventaires tournants chaque semaine"],
      ["2020 – 2022", "Préparatrice de commandes", "Dépôt Bellecombe, Lyon", "Préparation au scan, 140 lignes par heure", "Filmage et étiquetage des palettes"],
      ["2018 – 2020", "Agente de quai", "Transports Vial, Vénissieux", "Contrôle des bons de livraison"]],
    formation: ["CACES R489 catégories 1B, 3 et 5, 2022", "Titre professionnel Préparateur de commandes, 2020"],
    competences: ["Chariots élévateurs", "Préparation de commandes", "Inventaire", "Scanner", "Règles de sécurité"], qualites: ["Rigueur", "Endurance", "Travail en équipe"], langues: ["Arabe (courant)", "Anglais (A2)"], divers: ["Permis B", "Horaires en 2 × 8"] }),
  cv("web", "Théo Marchal", "Développeur web", "Rennes", "Développeur full-stack, cinq ans sur des applications utilisées chaque jour. Attentif à la lisibilité du code et aux tests.", {
    tel: "64 08", dessin: { peau: "#f1cdb0", cheveux: "#6b4326", coupe: "boucle", haut: "#23262f" },
    exp: [["2023 – Aujourd'hui", "Développeur full-stack", "Studio Granit, Rennes", "Refonte d'un espace client en React et Node.js", "Mise en place des tests automatiques", "Relecture de code et accueil des nouveaux"],
      ["2020 – 2023", "Développeur front-end", "Agence Pixel Ouest, Vannes", "Intégration de 20 sites accessibles", "Suivi des performances après mise en ligne"],
      ["2020", "Stagiaire développeur", "Coopérative Armor, Brest", "Outil interne de réservation en PHP"]],
    formation: ["Licence professionnelle Métiers du web, 2020", "BTS Services informatiques, 2019"],
    competences: ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL", "Git", "Docker"], qualites: ["Curiosité", "Autonomie", "Pédagogie"], langues: ["Anglais (C1)"], divers: ["Télétravail possible"] }),
  cv("compta", "Hélène Roussel", "Comptable", "Dijon", "Comptable en cabinet puis en entreprise. Je tiens une comptabilité générale jusqu'au bilan et j'aime les dossiers sans surprise.", {
    tel: "71 25", dessin: { peau: "#f2d0b6", cheveux: "#b9a58c", coupe: "carre", haut: "#3d5a4c" },
    exp: [["2020 – Aujourd'hui", "Comptable", "Menuiserie Aubry, Dijon", "Comptabilité générale de la saisie au bilan", "Déclarations de TVA et rapprochements bancaires", "Relance des clients, 40 comptes suivis"],
      ["2016 – 2020", "Collaboratrice comptable", "Cabinet Delorme, Beaune", "Tenue de 25 dossiers de petites entreprises", "Préparation des liasses fiscales"],
      ["2014 – 2016", "Assistante comptable", "Coopérative viticole, Beaune", "Factures fournisseurs et classement"]],
    formation: ["DCG, 2016", "BTS Comptabilité et gestion, 2014"],
    competences: ["Comptabilité générale", "TVA", "Rapprochements bancaires", "Bilan", "Excel", "Sage"], qualites: ["Rigueur", "Discrétion", "Méthode"], langues: ["Anglais (B1)"], divers: ["Permis B"] }),
  cv("ecole", "Camille Perrin", "Animatrice petite enfance", "Nantes", "Animatrice auprès des 3 à 10 ans. Je prépare des ateliers simples, dehors dès que possible, avec un cadre clair et beaucoup de jeux.", {
    tel: "82 91", dessin: { peau: "#e9bd9b", cheveux: "#d08b3c", coupe: "chignon", haut: "#f2b84b" },
    exp: [["2021 – Aujourd'hui", "Animatrice périscolaire", "École des Tilleuls, Nantes", "Accueil de 14 enfants matin et soir", "Ateliers lecture, jardinage et arts plastiques", "Échanges quotidiens avec les familles"],
      ["2019 – 2021", "Animatrice de centre de loisirs", "Ville de Rezé", "Projets d'été et sorties en plein air"],
      ["2017 – 2019", "Assistante maternelle remplaçante", "Crèche des Lutins, Nantes", "Jeux, repas et temps calmes"]],
    formation: ["BAFA, 2017", "CAP Accompagnant éducatif petite enfance, 2019", "Premiers secours (PSC1), 2022"],
    competences: ["Ateliers créatifs", "Jeux collectifs", "Sécurité des enfants", "Relation avec les familles"], qualites: ["Patience", "Imagination", "Bonne humeur"], langues: ["Anglais (B1)"], divers: ["Permis B", "Guitare"] }),
  cv("creation", "Jade Morel", "Graphiste", "Montpellier", "Graphiste pour l'édition et les lieux culturels. Je cherche l'idée juste avant la forme, puis je la tiens jusqu'à l'impression.", {
    tel: "93 56", dessin: { peau: "#f0c9ad", cheveux: "#1f1b24", coupe: "carre", haut: "#d9482b" },
    exp: [["2022 – Aujourd'hui", "Graphiste", "Studio Papier Vif, Montpellier", "Identités visuelles pour 9 lieux culturels", "Mise en page de catalogues et d'affiches", "Suivi de fabrication chez l'imprimeur"],
      ["2019 – 2022", "Graphiste junior", "Éditions du Mistral, Nîmes", "Couvertures et maquettes de collections", "Préparation des fichiers pour l'impression"],
      ["2018 – 2019", "Graphiste indépendante", "Montpellier", "Affiches et logos pour des associations"]],
    formation: ["DN MADE Graphisme, 2018", "Bac STD2A, 2015"],
    competences: ["Identité visuelle", "Mise en page", "InDesign", "Illustrator", "Photoshop", "Typographie"], qualites: ["Curiosité", "Exigence", "Écoute"], langues: ["Anglais (B2)", "Italien (B1)"], divers: ["Sérigraphie", "Portfolio sur demande"] }),
  cv("chantier", "Paulo Teixeira", "Chef d'équipe maçonnerie", "Angers", "Maçon depuis douze ans, chef d'équipe depuis quatre. Lecture de plans, implantation et respect des délais, du terrassement aux finitions.", {
    tel: "15 70", dessin: { peau: "#d6a077", cheveux: "#3a2a20", coupe: "court", barbe: true, haut: "#4a6a8f" },
    exp: [["2021 – Aujourd'hui", "Chef d'équipe maçonnerie", "Bâti Loire, Angers", "Encadrement de 4 compagnons sur maisons individuelles", "Lecture de plans et implantation des ouvrages", "Commandes de matériaux et suivi du planning"],
      ["2015 – 2021", "Maçon", "Anjou Construction, Saumur", "Murs en blocs, coffrage et dalles béton", "Reprise de façades anciennes"],
      ["2013 – 2015", "Apprenti maçon", "Entreprise Riva, Cholet", "Préparation du mortier et montage de murs"]],
    formation: ["BP Maçon, 2015", "CAP Maçon, 2013", "Travail en hauteur, 2022"],
    competences: ["Lecture de plans", "Implantation", "Coffrage", "Ferraillage", "Enduits"], qualites: ["Fiabilité", "Sens de l'équipe", "Précision"], langues: ["Portugais (langue maternelle)"], divers: ["Permis B et BE", "Sauveteur secouriste du travail"] }),
  cv("bureau", "Agathe Lemoine", "Assistante de direction", "Strasbourg", "Dix ans auprès de dirigeants. J'organise, j'anticipe et je garde confidentiel ce qui doit l'être.", {
    tel: "26 44", dessin: { peau: "#f3d2ba", cheveux: "#7a4a2b", coupe: "long", haut: "#1f2a44" },
    exp: [["2019 – Aujourd'hui", "Assistante de direction", "Groupe Vauban, Strasbourg", "Agenda et déplacements de deux directeurs", "Préparation des conseils et comptes rendus", "Suivi du budget de fonctionnement"],
      ["2015 – 2019", "Assistante administrative", "Chambre des métiers, Colmar", "Accueil, courrier et gestion des dossiers", "Organisation de 12 événements par an"],
      ["2013 – 2015", "Secrétaire", "Étude Kessler, Sélestat", "Rédaction et classement des actes"]],
    formation: ["BTS Assistant de manager, 2013", "Certification bureautique (TOSA), 2021"],
    competences: ["Gestion d'agendas", "Rédaction", "Organisation d'événements", "Excel", "Outils partagés"], qualites: ["Discrétion", "Anticipation", "Sens du service"], langues: ["Allemand (C1)", "Anglais (B2)"], divers: ["Permis B"] }),
  cv("commerce", "Adrien Vasseur", "Commercial B2B", "Reims", "Commercial terrain et à distance, habitué aux cycles longs. Je prépare mes rendez-vous et je tiens ce que je promets.", {
    tel: "38 19", dessin: { peau: "#edc3a3", cheveux: "#c08a4a", coupe: "court", haut: "#26365c" },
    exp: [["2021 – Aujourd'hui", "Commercial B2B", "Emballages Champenois, Reims", "Portefeuille de 90 clients industriels", "Prospection, devis et négociation", "Suivi des ventes dans le logiciel de relation client"],
      ["2018 – 2021", "Attaché commercial", "Fournitures Marne, Épernay", "Visites de clients sur trois départements", "Réponses aux appels d'offres"],
      ["2016 – 2018", "Conseiller de vente", "Bricolage Services, Reims", "Conseil et vente en rayon"]],
    formation: ["Licence professionnelle Commerce, 2018", "BTS Négociation et relation client, 2016"],
    competences: ["Prospection", "Négociation", "Devis", "Appels d'offres", "Relation client"], qualites: ["Écoute", "Ténacité", "Organisation"], langues: ["Anglais (B2)", "Allemand (A2)"], divers: ["Permis B, déplacements fréquents"] }),
];
