// Jeu de contrôle : écrit après les réglages du moteur et jamais utilisé pour les régler.
// Sert à voir si les règles tiennent sur des offres qu'elles n'ont pas vues. Même format que cas.mjs.

export const CAS = [
  {
    id: "agent-securite", metier: "sécurité",
    offre: `Agent de sécurité incendie SSIAP 1 (H/F)
Centre commercial - Créteil - CDI 35h, horaires en 12h jour/nuit

Description du poste
Rondes de sécurité, surveillance du PC sécurité, levée de doute, accueil des secours.

Qualifications
SSIAP 1 à jour obligatoire
Carte professionnelle CNAPS en cours de validité exigée
SST apprécié
Une première expérience en centre commercial serait un plus
Vigilance et sang-froid`,
    attendu: [
      { re: /ssiap/, niveau: "obligatoire", elim: true },
      { re: /carte professionnelle/, niveau: "obligatoire", elim: true },
      { re: /\bsst\b/, niveau: "atout" },
      { re: /centre commercial/, niveau: "atout" },
      { re: /vigilance/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", ["presente", "partielle", "absente"]],
        cv: `Moussa Traoré
Expériences
2019 - 2025 Agent de sécurité SSIAP 1, centre commercial Créteil Soleil : rondes, PC sécurité, levée de doute
Formation
SSIAP 1 (recyclage 2024)
Carte professionnelle CNAPS valide jusqu'en 2027
SST, 2023` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", "absente", "absente", ["partielle", "absente"]],   // « Calme » répond à la moitié de « Vigilance et sang-froid »
        cv: `Bilal Kaci
Expériences
2023 - 2025 Employé de rayon, hypermarché, Vitry : mise en rayon, inventaires
Formation
Bac pro commerce, 2023
Qualités
Calme, ponctuel` },
    ],
  },
  {
    id: "boulanger", metier: "alimentaire",
    offre: `Boulanger (F/H)
Boulangerie artisanale - Angers
CDI, 39h, travail de nuit et le week-end

Ce que nous attendons :
- CAP boulanger indispensable
- 2 ans d'expérience en boulangerie artisanale
- Maîtrise de la viennoiserie appréciée
- Ponctualité et sens du travail bien fait`,
    attendu: [
      { re: /cap boulanger/, niveau: "obligatoire", elim: true },
      { re: /2 ans/, niveau: ["souhaitee", "obligatoire"] },
      { re: /viennoiserie/, niveau: "atout" },
      { re: /ponctualite/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", ["presente", "partielle"]],
        cv: `Pierre Lemoine
Expériences
2018 - 2025 Boulanger, boulangerie Au Bon Pain, Angers : pains de tradition, viennoiserie, travail de nuit
Formation
CAP boulanger, 2018
Qualités
Ponctuel, minutieux` },
      { nom: "partiel", plafond: true, statuts: ["absente", "partielle", "absente", "partielle"],
        cv: `Yohan Marchand
Expériences
2024 - 2025 Vendeur en boulangerie, Saumur : vente, mise en place de la vitrine, cuisson des baguettes en terminal
Formation
CAP pâtissier, 2024
Qualités
Ponctuel` },
    ],
  },
  {
    id: "secretaire-medicale", metier: "bureau",
    offre: `Secrétaire médicale H/F - Cabinet de radiologie - Metz - CDD 6 mois
Vous assurez l'accueil physique et téléphonique des patients, la prise de rendez-vous et la frappe des comptes rendus.
Vous êtes titulaire d'un titre de secrétaire médicale ou d'un Bac pro ASSP. La connaissance de la terminologie médicale est indispensable. Une expérience sur le logiciel Doctolib serait appréciée.
Rémunération : 1900 € brut.`,
    attendu: [
      { re: /secretaire medicale|assp/, niveau: "obligatoire", elim: true },
      { re: /terminologie/, niveau: "obligatoire" },
      { re: /doctolib/, niveau: "atout" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente"],
        cv: `Isabelle Henry
Expériences
2020 - 2025 Secrétaire médicale, centre d'imagerie, Thionville : accueil des patients, prise de rendez-vous sur Doctolib, frappe de comptes rendus
Formation
Titre professionnel secrétaire assistante médico-sociale, 2020
Compétences
Terminologie médicale, Word, Excel` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", "absente"],
        cv: `Kevin Muller
Expériences
2022 - 2025 Hôte de caisse, supermarché, Metz : encaissement, accueil
Formation
Bac STMG, 2022
Compétences
Word, Excel` },
    ],
  },
  {
    id: "magasinier", metier: "logistique",
    offre: `Magasinier cariste (H/F)
Distributeur de matériel électrique - Rouen - Intérim 6 mois

Missions :
- Réception et contrôle des marchandises
- Préparation des commandes clients au comptoir
- Saisie des mouvements de stock dans l'ERP

Profil recherché :
- CACES R489 catégorie 3 exigé
- Expérience de 1 an minimum en magasin ou en entrepôt
- À l'aise avec l'outil informatique
- Permis B souhaité`,
    attendu: [
      { re: /caces/, niveau: "obligatoire", elim: true },
      { re: /1 an/, niveau: "obligatoire" },
      { re: /informatique/, niveau: "souhaitee" },
      { re: /permis b/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", ["presente", "partielle", "absente"], "presente"],
        cv: `Damien Leroux
Expériences
2020 - 2025 Magasinier, Rexel, Rouen : réception des marchandises, préparation des commandes, saisie des stocks dans l'ERP
Formation
CACES R489 catégories 1 et 3 (2022)
Divers
Permis B` },
      // Étiquette revue le 24/12/2026 : un CACES R489 catégorie 1 n'autorise pas à conduire un chariot de catégorie 3.
      { nom: "partiel", plafond: true, statuts: ["absente", ["partielle", "presente"], "absente", "absente"],
        cv: `Théo Caron
Expériences
2024 - 2025 Préparateur de commandes, entrepôt Leclerc, Rouen : préparation au scanner, chargement des camions
Formation
CACES R489 catégorie 1, 2024` },
    ],
  },
  {
    id: "data-analyst", metier: "informatique",
    offre: `Data Analyst (H/F)
Assureur - Niort - CDI - Hybride

Vos missions : construire les tableaux de bord de suivi commercial, automatiser les extractions, présenter les analyses aux équipes métier.

Votre profil :
Formation Bac+5 en statistiques, data ou école d'ingénieur.
2 ans d'expérience minimum sur un poste similaire.
Maîtrise de SQL et de Power BI indispensable.
Python est un plus.
Bon relationnel et pédagogie.`,
    attendu: [
      { re: /bac\s*\+\s*5/, niveau: ["souhaitee", "obligatoire"] },
      { re: /2 ans/, niveau: "obligatoire" },
      { re: /sql/, niveau: "obligatoire" },
      { re: /python/, niveau: "atout" },
      { re: /relationnel/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "presente", "presente", "presente", ["presente", "partielle"]],
        cv: `Clara Fontaine
Expériences
2021 - 2025 Data analyst, mutuelle, Niort : tableaux de bord Power BI, requêtes SQL, automatisation en Python, présentations aux équipes métier
Formation
Master statistiques et science des données, 2021
Qualités
Relationnel, pédagogue` },
      { nom: "partiel", plafond: false, statuts: [["partielle", "absente"], ["partielle", "absente"], "partielle", "absente", ["partielle", "absente"]],   // un métier de contact laisse penser le relationnel, sans le prouver
        cv: `Adrien Morin
Expériences
2024 - 2025 Assistant commercial, concession automobile, Poitiers : suivi des ventes sous Excel, reporting mensuel
Formation
BTS NDRC, 2024
Formation en ligne SQL (Openclassrooms), 2025` },
    ],
  },
  {
    id: "atsem", metier: "petite enfance",
    offre: `ATSEM (H/F)
Commune de Saint-Herblain - Poste à temps complet

Missions
Assister l'enseignant dans l'accueil et l'hygiène des enfants de maternelle, préparer les ateliers, entretenir les locaux.

Profil
CAP AEPE obligatoire, concours d'ATSEM apprécié.
Expérience auprès d'enfants de 3 à 6 ans souhaitée.
Patience et sens du travail en équipe.`,
    attendu: [
      { re: /aepe/, niveau: "obligatoire", elim: true },
      { re: /concours/, niveau: "atout" },
      { re: /enfants de 3/, niveau: "souhaitee" },
      { re: /patience/, niveau: "souhaitee" },
    ],
    cvs: [
      { nom: "fort", plafond: false, statuts: ["presente", "absente", ["presente", "partielle"], "presente"],
        cv: `Nathalie Briand
Expériences
2019 - 2025 Agent d'animation périscolaire, école maternelle Jules Verne, Nantes : accueil des enfants de 3 à 6 ans, ateliers, hygiène
Formation
CAP accompagnant éducatif petite enfance, 2019
Qualités
Patience, travail en équipe` },
      { nom: "faible", plafond: true, statuts: ["absente", "absente", "absente", "absente"],
        cv: `Sabrina Roux
Expériences
2021 - 2025 Agent d'entretien, entreprise de nettoyage, Nantes : bureaux, sanitaires
Formation
Aucun diplôme
Qualités
Discrète, ponctuelle` },
    ],
  },
];
