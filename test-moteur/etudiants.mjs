// Offres d'alternance, d'apprentissage et de stage : node test-moteur/etudiants.mjs. Annonces et CV fictifs.
import assert from 'assert/strict';
const { profilCible, ecart } = await import(process.env.MOTEUR || '../moteur/profil-cible.mjs');
let n = 0, ko = 0; const an = new Date().getFullYear();
/** Une offre d'une ou plusieurs lignes, un CV, et ce qui est attendu : « presente », « partielle », « absente », avec * si l'absence ne compte pas dans le score. */
const voir = (nom, titre, demande, cv, attendu, note) => { n++; try {
  const p = profilCible(`${titre}\n\nVotre profil\n- ${[].concat(demande).join('\n- ')}`), r = ecart(p, `Lou Martin\n${cv}`);
  assert.deepEqual(r.correspondances.map((c) => c.statut + (c.horsScore ? '*' : '')), [].concat(attendu)); if (note) assert.match(r.correspondances[0].note, note);
} catch (e) { ko++; console.log('KO', nom, '|', e.message.replace(/\s+/g, ' ').slice(0, 220)); } };
const ALT = 'Vendeur en alternance H/F', CDI = 'Vendeur H/F - CDI', STAGE = 'Stage assistant communication H/F';

// Le diplôme qu'on prépare répond à une offre qui cherche quelqu'un en train de le préparer.
for (const cv of ['BTS MCO, 1re année, en cours', 'Étudiante en BTS MCO', `BTS MCO, rentrée ${an + 1} (inscription validée)`]) voir('diplôme en cours, offre en alternance', ALT, 'Vous préparez un BTS MCO', cv, 'presente', /préparez/);
voir('initiales de la spécialité', 'Alternance technicien réseaux H/F', 'Vous entrez en Bachelor Administrateur systèmes et réseaux (bac+3)', `ALTERNANCE - Bachelor ASR (bac+3), rentrée ${an + 1}`, 'presente');
voir('étudiant au-dessus du niveau demandé', STAGE, 'Étudiant en design graphique (Bac+2 minimum)', 'Étudiante en 3e année de DN MADE Graphisme', 'presente');
voir('diplôme visé, pas encore inscrit', ALT, 'Vous préparez un BTS MCO', 'Projet : je voudrais préparer un BTS MCO', 'partielle', /visez/);
voir('bac seul : le niveau permet, rien ne le dit', ALT, 'Vous préparez un BTS MCO', 'Bac général obtenu en 2024', 'absente', /permet de préparer/);
voir('études arrêtées', ALT, 'Vous préparez un BTS MCO', 'BTS MCO abandonné en 2024', 'absente');
voir('autre spécialité en cours', 'Alternance chargé de communication H/F', 'Vous préparez un BTS Communication', 'BTS Comptabilité et gestion, 2e année, en cours', 'absente');
// Ailleurs, un diplôme en cours reste un diplôme en cours.
for (const titre of [CDI, 'Comptable H/F - CDI\nNotre entreprise forme chaque année 10 alternants', 'Chef de rang H/F\nCDI\nVous encadrez deux apprentis et un stagiaire', 'Formateur en apprentissage H/F', 'Responsable des stages et de l\'alternance H/F']) voir('CDI ou encadrement : le diplôme doit être obtenu', titre, 'BTS MCO obligatoire', 'BTS MCO, 2e année, en cours', 'absente', /pas encore obtenu/);
voir('diplôme obtenu', CDI, 'BTS MCO obligatoire', 'BTS MCO, 2022', 'presente');
voir('terminale : le bac se prépare', ALT, "Titulaire d'un baccalauréat", 'Terminale générale, en cours', 'partielle', /en cours/);
voir('« phase terminale » n\'est pas une classe', 'Aide-soignant H/F - CDI', 'Bac exigé', 'Accompagnement de patients en phase terminale', 'absente');

// Statut, rythme, âge : à confirmer quand le CV n'en dit rien, jamais inventé.
voir('rythme écrit', ALT, 'Rythme : 2 jours au CFA, 3 jours en magasin', 'BTS MCO en alternance, 2 j école / 3 j entreprise', 'presente');
voir('rythme non dit', ALT, 'Rythme : 2 jours au CFA, 3 jours en magasin', 'Recherche alternance, BTS MCO en cours', 'absente*', /rythme/);
voir('convention de stage', STAGE, 'Convention de stage obligatoire', 'Licence communication, 3e année, en cours', 'presente');
voir('ancien étudiant', 'Vendeur H/F contrat étudiant', 'Être inscrit dans une école ou une université', 'Ancien étudiant en histoire (L1, 2021-2022)', 'absente*');
voir('âge suffisant', "Agent d'accueil H/F job d'été", 'Avoir 18 ans révolus', '19 ans', 'presente'); voir('trop jeune', "Agent d'accueil H/F job d'été", 'Avoir 18 ans révolus', '17 ans', 'absente', /17 ans/);
voir('entre deux âges', 'Mission de service civique', 'Ouvert aux jeunes de 16 à 25 ans', '19 ans', 'presente'); voir('au-delà', 'Mission de service civique', 'Ouvert aux jeunes de 16 à 25 ans', '27 ans', 'absente', /27 ans/); voir('âge non dit', 'Mission de service civique', 'Ouvert aux jeunes de 16 à 25 ans', 'Bac 2024', 'absente*');

// Ce que le CV dit contre l'horaire demandé.
for (const cv of ['Disponible en semaine, pas le week-end', 'Je suis pris les week-ends par la voile', 'Disponible du lundi au vendredi']) voir('week-end refusé', CDI, 'Disponible le week-end', cv, 'absente', /^Votre CV dit/);
voir('certains samedis, pas tous', CDI, 'Être disponible tous les samedis', 'Dispo : certains samedis', 'absente', /^Votre CV dit/);
voir('« pas de problème » n\'est pas un refus', CDI, 'Disponible le week-end', 'Disponible le week-end, pas de problème', 'presente');

// Permis récent, langue faible, outils écrits autrement.
voir('permis trop récent', 'Livreur H/F', 'Permis B de plus de 3 ans', `Permis B obtenu en ${an - 1}`, 'absente', /3 ans/); voir('permis ancien', 'Livreur H/F', 'Permis B de plus de 3 ans', 'Permis B (2012)', 'presente');
voir('langue : niveau lycée', CDI, "Bon niveau d'anglais", 'Anglais : niveau lycée', 'partielle');
voir('JS', STAGE, 'HTML, CSS et JavaScript', 'Portfolio en HTML / CSS / JS', 'presente'); voir('Node.js seul n\'est pas JavaScript et HTML', STAGE, 'HTML et JavaScript', 'Serveur Node.js', 'absente');
voir('Ai / Ps', STAGE, 'Illustrator et Photoshop', 'Logiciels : Ai / Ps', 'presente'); voir('j\'ai', STAGE, 'Illustrator et Photoshop', "J'ai aidé au montage d'une exposition", 'absente');
voir('un des outils cités en exemple', ALT, 'Tu connais un logiciel de facturation (EBP, Sage)', 'Factures sur EBP', 'presente');
voir('sport', ALT, 'Vous pratiquez un sport', 'Athlétisme en club', 'presente'); voir('sport absent', ALT, 'Vous pratiquez un sport', 'Lecture, cinéma', 'absente');

// La preuve citée est la bonne ligne : le bac obtenu, pas le BTS qu'on cherche à préparer.
n++; try { const r = ecart(profilCible(`${ALT}\n\nVotre profil\n- Titulaire d'un baccalauréat`), `Lou Martin\nRecherche alternance BTS MCO, rentrée ${an + 1}\nFormation\n2024 : Bac STMG obtenu`); assert.match(r.correspondances[0].preuve, /Bac STMG/); } catch (e) { ko++; console.log('KO preuve du bac', e.message.slice(0, 200)); }

// Niveau et bruit.
const niveaux = (nom, offre, attendu) => { n++; try { assert.deepEqual(profilCible(offre).exigences.map((e) => `${e.niveau} ${e.texte}`.replace(/\u00a0/g, ' ')), attendu); } catch (e) { ko++; console.log('KO', nom, '|', e.message.replace(/\s+/g, ' ').slice(0, 260)); } };
niveaux('le diplôme préparé est obligatoire, « tant mieux » est un plus', `${ALT}\n\nVotre profil\n- Vous préparez un BTS MCO\n- Si vous parlez espagnol, tant mieux`, ['obligatoire Vous préparez un BTS MCO', 'atout Si vous parlez espagnol, tant mieux']);
niveaux('ni « envoie ton CV » ni « candidatures avant le… »', `${ALT}\n\nVotre profil\n- Anglais courant exigé\n- Envoie ton CV en MP\n- Candidatures à adresser avant le 31 mars\n- Pas sérieux s'abstenir`, ['obligatoire Anglais courant exigé']);

// Conditions écrites sous « CONDITIONS », titres en cours, horaires, qualités dites avec les mots de tous les jours.
niveaux('« CONDITIONS » suivi du profil', 'Surveillant de baignade H/F\n\nCONDITIONS\n- Avoir 18 ans révolus\n- Être titulaire du BNSSA, obligatoire\n\nRÉMUNÉRATION\n10 % de congés payés', ['obligatoire Avoir 18 ans révolus', 'obligatoire Être titulaire du BNSSA']);
niveaux('« Et moi, je peux y aller ? »', 'Mission de service civique\n\nQuoi ?\nRendre visite aux résidents\n\nEt moi, je peux y aller ?\nLe service civique est ouvert à tous les jeunes de 18 à 25 ans.\nIl faudra accepter de venir un samedi sur trois.', ['obligatoire Le service civique est ouvert à tous les jeunes de 18 à 25 ans', 'obligatoire Il faudra accepter de venir un samedi sur trois']);
voir('titre en cours de formation', 'Surveillant de baignade H/F', 'Être titulaire du BNSSA', 'En formation BNSSA avec mon club, examen en mai', 'partielle', /pas encore obtenu/);
voir('titre obtenu', 'Surveillant de baignade H/F', 'Être titulaire du BNSSA', 'BNSSA obtenu en mai 2025, recyclage en cours', 'presente');
voir('permis trop récent', 'Livreur H/F', "Permis B depuis plus d'un an", `Permis B obtenu en décembre ${an}`, 'absente', /Permis obtenu/);
voir('indisponible tôt le matin', 'Livreur H/F', 'Être disponible tôt le matin, prise de poste à 5 h', "Disponible à partir de 10 h, le matin j'accompagne mon frère", 'absente', /^Votre CV dit/);
voir('lever tôt sans difficulté', 'Livreur H/F', 'Être disponible tôt le matin, prise de poste à 5 h', "Lever à 4 h, ça ne me dérange pas", 'presente');
voir('un logiciel parmi plusieurs', 'Stage ingénieur calcul H/F', 'Un logiciel de simulation parmi Abaqus, Nastran ou Ansys', 'Calcul statique sous Abaqus', 'presente');
voir('QHSE en toutes lettres', 'Alternance QHSE H/F', 'Tu entres en licence pro QHSE', `Licence pro Qualité, hygiène, sécurité, environnement, rentrée ${an + 1}`, 'presente');
voir('diplôme à préparer déjà terminé', 'Alternance comptable H/F', 'Vous préparez un BTS Comptabilité et gestion', `BTS Comptabilité et gestion obtenu en ${an - 1}`, 'partielle', /déjà terminé/);
voir('n\'importe quel bac', 'Alternance comptable H/F', "Titulaire d'un baccalauréat, qu'il soit STMG, professionnel ou général", 'Bac pro AGOrA, 2025', 'presente');
voir('règle que le CV ne dit pas', 'Service civique', 'On ne peut faire qu\'un seul service civique : ne postulez pas si vous en avez déjà effectué un', 'Bac ST2S, 2025', 'absente*', /vérifiez que cette règle/);
niveaux('bas de page d\'un réseau social', `${ALT}\n\nVotre profil\n- Anglais courant exigé\n34 partages   Voir plus de commentaires\nNe pas jeter sur la voie publique`, ['obligatoire Anglais courant exigé']);

// Et l'inverse : ce que ces règles ne doivent pas faire.
voir('un ancien horaire n\'est pas un refus', 'Opérateur H/F', 'Travail en 2x8', 'Horaires de bureau chez Exemple de 2019 à 2021\nOpérateur en 3x8, usine fictive', 'presente');
voir('un service du soir n\'est pas un refus du matin', 'Serveur H/F', 'Être disponible tôt le matin, dès 6 h', 'Service du soir à partir de 18 h, brasserie fictive', 'absente*');
voir('« se spécialiser » n\'est pas le sigle QSE', 'Secrétaire H/F', 'Licence pour se spécialiser en paie', 'Licence paie, 2020', 'presente');
voir('master HSE pour un master QHSE', 'Cadre QHSE H/F - CDI', 'Master QHSE exigé', 'Master Hygiène, sécurité, environnement, 2020', 'presente');
voir('master Qualité seul', 'Cadre QHSE H/F - CDI', 'Master QHSE exigé', 'Master Qualité, 2020', 'absente');
voir('« ne postulez pas si » avec un permis', 'Livreur H/F', "Ne postulez pas si vous n'avez pas le permis B", 'Permis B', 'presente');
niveaux('« le process » d\'un métier n\'est pas du bruit', "Opérateur H/F\n\nVotre profil\n- Le process de fabrication du verre n'a pas de secret pour vous", ["souhaitee Le process de fabrication du verre n'a pas de secret pour vous"]);

// Un intertitre jamais vu : c'est ce qui le suit qui dit s'il parle de la personne attendue.
niveaux('« Pour monter à bord, il faut »', 'Conducteur de bus H/F\n\nCOMMENT ÇA SE PASSE\nVous suivez une formation de 3 mois, payée par nous.\n\nPOUR MONTER À BORD, IL FAUT\n- avoir 21 ans révolus\n- avoir le permis B en cours de validité\n\nET APRÈS ?\n12,95 € brut de l\'heure, 13e mois', ['obligatoire avoir 21 ans révolus', 'obligatoire avoir le permis B en cours de validité']);
niveaux('« Ce qu\'on regarde dans un dossier », puis l\'offre de l\'employeur', "Technicien éolien H/F\n\nCE QU'ON REGARDE DANS UN DOSSIER\n- Savoir lire un schéma électrique est indispensable\n- Permis B obligatoire\n\nCE QU'ON MET SUR LA TABLE\nFormations payées par nous, panier repas de 11 €, 13e mois, véhicule de service", ['obligatoire Savoir lire un schéma électrique est indispensable', 'obligatoire Permis B obligatoire']);
niveaux('un intertitre inconnu qui parle de l\'entreprise', 'Vendeur H/F\n\nLE PITCH\nNotre boutique vend des vélos depuis 2010.\n\nVotre profil\n- Anglais courant exigé', ['obligatoire Anglais courant exigé']);
niveaux('« peu importe lequel » demande bien l\'un des deux', 'Stage montage H/F\n\nVotre profil\n- Tu montes déjà sous Premiere Pro ou DaVinci Resolve, peu importe lequel', ['souhaitee Tu montes déjà sous Premiere Pro ou DaVinci Resolve']);
voir('service civique déjà fait', 'Mission de service civique', "Vous avez entre 16 et 25 ans et vous n'avez pas encore fait de service civique", '22 ans\n2025 : volontaire en service civique, association fictive', 'absente', /^Votre CV montre déjà/);
voir('premier service civique', 'Mission de service civique', "Vous avez entre 16 et 25 ans et vous n'avez pas encore fait de service civique", '22 ans\nJe cherche mon premier service civique', 'presente');

console.log(`${n} essais, ${ko} en échec`); process.exitCode = ko ? 1 : 0;
