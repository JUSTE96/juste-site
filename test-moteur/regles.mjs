// Règles générales du comparateur et lecture des dates d'un CV : node test-moteur/regles.mjs. Annonces et CV fictifs.
import assert from 'assert/strict';
const { profilCible, ecart } = await import(process.env.MOTEUR || '../moteur/profil-cible.mjs');
const { rangerCv, lireCv } = await import((process.env.MOTEUR || '../moteur/profil-cible.mjs').replace('profil-cible', 'lire-cv'));
let n = 0, ko = 0; const an = new Date().getFullYear();
const essai = (nom, f) => { n++; try { f(); } catch (e) { ko++; console.log('KO', nom, '|', e.message.replace(/\s+/g, ' ').slice(0, 260)); } };
/** Une demande, un CV, le verdict attendu : « presente », « partielle », « absente », avec * si l'absence ne compte pas dans le score. */
const voir = (nom, demande, cv, attendu, note) => essai(nom, () => {
  const r = ecart(profilCible(`Poste H/F - CDI\n\nVotre profil\n- ${[].concat(demande).join('\n- ')}`), `Lou Martin\n${cv}`);
  assert.deepEqual(r.correspondances.map((c) => c.statut + (c.horsScore ? '*' : '')), [].concat(attendu)); if (note) assert.match(r.correspondances[0].note, note); });
/** Une offre entière, et la liste des demandes lues avec leur niveau. */
const lues = (nom, offre, attendu) => essai(nom, () => assert.deepEqual(profilCible(offre).exigences.map((e) => `${e.niveau} ${e.texte}`.replace(/\u00a0/g, ' ')), attendu));
/** Un CV, et ses périodes : [début, fin ou null, extrait de l'intitulé]. */
const dates = (nom, cv, attendu) => essai(nom, () => { const e = rangerCv(cv).exps; assert.equal(e.length, attendu.length, `${e.length} expériences lues au lieu de ${attendu.length}`);
  attendu.forEach(([de, a, titre], i) => { const s = e[i].spans[0]; assert.deepEqual(s ? [Math.floor(s.de + 0.01), s.fin ? Math.ceil(s.a - 0.01) : null] : [e[i].seule, e[i].seule], [de, a ?? null]); assert.ok(e[i].tetes.join(' ').includes(titre), `« ${titre} » absent de « ${e[i].tetes.join(' ')} »`); }); });

// Diplômes : niveau, spécialité, alternatives.
voir('CAP d\'une autre spécialité', 'CAP Boulanger obligatoire', 'CAP Coiffure, 2019', 'absente');
voir('CAP de la bonne spécialité', 'CAP Boulanger obligatoire', 'CAP Boulanger, 2019', 'presente');
voir('SSIAP d\'un niveau en dessous', 'SSIAP 2 obligatoire', 'SSIAP 1 (2024)', 'absente');
voir('SSIAP du bon niveau', 'SSIAP 2 obligatoire', `SSIAP 2 (${an - 1})`, 'presente');
voir('une des spécialités entre parenthèses suffit', 'Bac +2 (comptabilité, gestion)', 'BTS Comptabilité et gestion, 2020', 'presente');

// Outils et gestes : le mot précis prouve le mot général, jamais l'inverse.
voir('Word et Excel répondent au Pack Office', 'Maîtrise du Pack Office', 'Logiciels : Word, Excel', 'presente');
voir('Pack Office cité', 'Maîtrise du Pack Office', 'Logiciels : Pack Office', 'presente');
voir('autolaveuse prouve la propreté', "Expérience de l'entretien des locaux", 'Agente de propreté\n2020 - 2024\nAutolaveuse, monobrosse', ['presente']);
voir('nettoyer une cuisine ne prouve pas l\'autolaveuse', "Savoir passer l'autolaveuse", 'Plongeur, nettoyage de la cuisine en fin de service', 'absente');
voir('PostgreSQL prouve les bases de données', 'Bases de données', 'Développeur : PostgreSQL, Redis', 'presente');
voir('« bases de données » ne suffit pas pour PostgreSQL', 'PostgreSQL', 'Notions de bases de données', 'partielle');
voir('une hygiène sans HACCP : à moitié, et on dit quoi écrire', 'Normes HACCP', "Plongeur, respect des règles d'hygiène en cuisine", 'partielle', /HACCP/);
voir('un ancien étudiant n\'est pas étudiant', 'Vous êtes étudiant (certificat de scolarité exigé)', 'Ancien étudiant en histoire (L1, 2015-2016)', 'absente*');
voir('un lycéen n\'est pas encore étudiant', 'Être étudiant(e), une carte étudiante sera demandée', '17 ans\nLycéenne en terminale générale', 'absente*');
voir('le DEA est le diplôme d\'État d\'ambulancier', 'Le DEA est obligatoire', "Diplôme d'État d'ambulancier, 2022", 'presente');
voir('auxiliaire ambulancier n\'est pas le DEA', 'Le DEA est obligatoire', 'Formation auxiliaire ambulancier, 70 heures, 2022', 'absente');
voir('l\'année de césure citée par l\'offre', 'En master 1, master 2 ou année de césure, en école de commerce', 'Étudiante en école de commerce, en année de césure', 'presente');
voir('âge mini et maxi : dedans', "Âge mini 16 ans, maxi 29 ans révolus", '17 ans', 'presente');
voir('âge mini et maxi : dehors', "Âge mini 16 ans, maxi 29 ans révolus", '41 ans', 'absente', /41 ans/);
voir('« bon relationnel » n\'est pas de la diplomatie', 'Vous savez dire non avec diplomatie', 'Rigoureux, motivé, bon relationnel', 'partielle', /situation délicate/);
voir('« dites-le moi » ne se juge pas', "Si vous savez conduire un tracteur dites le moi, ça m'intéresse", 'conduite du tracteur et de la remorque dans les parcelles', 'presente');
voir('l\'adresse du CV répond à « habiter près de… »', "Habiter à moins de 30 minutes d'Issoire", "Le Broc (63500), à 6 km d'Issoire", 'presente');
voir('une autre ville ne répond pas', "Habiter à moins de 30 minutes d'Issoire", '69003 Lyon', 'absente*');
voir('un service civique ne dit pas la motivation', 'Personne motivée et dynamique', 'Volontaire en service civique, maison de quartier', 'absente');
// Un métier prouve le geste qui le définit.
voir('le tractoriste conduit un tracteur', 'Conduite de tracteur', 'Tractoriste, 2019 - 2023', 'presente');
voir('le maçon ne taille pas la pierre', 'Taille de pierre', 'Maçon, 2019 - 2023', 'absente');
voir('« Titulaire du permis » : le permis B', 'Permis B', 'Titulaire du permis', 'presente');
voir('un permis moto n\'est pas le permis B', 'Permis B', 'Permis moto', 'absente');
voir('un permis à passer n\'est pas un permis', 'Permis B', 'Je passe le permis en mars', 'absente');
voir('le repassage du linge n\'est pas un permis à repasser', 'Repassage', 'Lingère : lavage et repassage', 'presente');

// Ce que le CV dit contre la demande.
voir('« du lundi au vendredi » contre le samedi', 'Travail le samedi', 'Disponible du lundi au vendredi', 'absente', /^Votre CV/);

// Le CV dit le geste en verbe, l'offre en nom, ou l'inverse.
for (const [d, l] of [['Préparation de commandes', 'Je prépare les commandes'], ['Contrôle des pièces', 'Contrôler les pièces'], ['Entretien du linge', "J'ai appris à laver et repasser le linge"], ['Taille de haies', 'Taille des haies'], ['Savoir poser du papier peint', 'Pose de papier peint'], ['Savoir tenir une caisse', 'Encaissement, clôture de caisse'], ['Savoir encaisser', 'Encaissement des clients']]) voir(`${d} / ${l}`, d, `EXPÉRIENCES\n${an - 4} - ${an - 1} Employé, SARL Vidal\n${l}`, 'presente');
voir('un mot anglais réservé au code ne casse rien', 'JavaScript', 'Inginer constructor\nJavaScript', 'presente');
// « ou expérience équivalente » : les années dans le métier remplacent le diplôme, une autre vie professionnelle non.
for (const d of ['Bac pro maintenance ou expérience équivalente', "Titulaire d'un bac pro maintenance ou justifiant d'une expérience équivalente", 'Diplôme en maintenance, ou à défaut une expérience professionnelle équivalente']) { voir(d, d, `EXPÉRIENCES\n${an - 9} - ${an - 1} Technicien de maintenance, papeterie`, 'presente', /à la place du diplôme/); voir(`${d} (coiffeur)`, d, `EXPÉRIENCES\n${an - 9} - ${an - 1} Coiffeur, Salon Lou`, 'absente'); }
voir('le BTS CG est le BTS comptabilité', 'Bac +2 en comptabilité', 'BTS CG, lycée Rabelais, 2018', 'presente');
voir('un CACES nacelle n\'est pas un CACES 3', 'CACES 3', `CACES nacelle R486 (${an - 1})`, 'absente', /pas la même conduite/);
voir('« permis de conduire » : le permis B', 'Permis de conduire obligatoire', 'Permis B', 'presente');
voir('« Expérience : 2 ans » se compte', 'Expérience : 2 ans', `EXPÉRIENCES\nseptembre ${an - 2} - mai ${an - 1} : Cuisinier, Le Pont`, 'partielle');
// Lire l'offre : niveaux, titres, phrases de tous les jours.
lues('l\'extrait de casier demandé hors rubrique', "Animateur H/F\nNous accueillons 60 enfants.\nUn extrait de casier judiciaire vous sera demandé.", ['souhaitee Un extrait de casier judiciaire vous sera demandé']);
lues('« On va bien s\'entendre si… » ouvre les demandes', "Technicien support H/F\n\nTes journées\n- Tu décroches et tu dépannes\n\nOn va bien s'entendre si...\n✅ tu as les bases : une adresse IP, un DNS\n✅ tu parles anglais\n✅ tu es patient", ['souhaitee une adresse IP, un DNS', 'souhaitee tu parles anglais', 'souhaitee tu es patient']);
lues('« ce qu\'on met sur la table » n\'est pas une demande', "Serveur H/F\n\nVotre profil\n- Première expérience exigée\n\nCe qu'on met sur la table\n- Deux jours de repos consécutifs\n- Repas sur place", ['obligatoire Première expérience exigée']);
lues('« vous gagnerez six mois » : un plus', "Gestionnaire H/F\n\nVotre profil\n- La DSN : si vous l'avez déjà pratiquée, vous gagnerez six mois", ["atout La DSN : si vous l'avez déjà pratiquée, vous gagnerez six mois"]);

lues('les titres entre étoiles, à la façon des messageries', "Stage communication\n\n*Au programme*\n* préparer les argumentaires\n\n*Ton profil*\n* Un anglais solide\n* Le sens du détail\n\n*En échange*\n* 1 100 € brut par mois\n* des biscuits, beaucoup trop de biscuits", ['souhaitee Un anglais solide', 'souhaitee Le sens du détail', 'souhaitee préparer les argumentaires']);
// Dates du CV : mois sans année répétée, saisons, puces, dates seules sur leur ligne.
dates('mois à mois d\'une seule année', 'EXPÉRIENCES\noct. - nov. 2024     Récolte des châtaignes, Ferme du Serre\navril à juin 2023   Stagiaire, Cabinet Harcelin', [[2024, 2025, 'châtaignes'], [2023, 2024, 'Stagiaire']].map(([a, , t]) => [a, a + 1, t]));
dates('un hiver dure un hiver', 'EXPÉRIENCES\nhiver 2023 - 2024    Bûcheronnage, aide', [[2023, 2025, 'Bûcheronnage']]);
essai('deux mois d\'été ne font pas deux ans', () => { const [e] = rangerCv('EXPÉRIENCES\njuillet 2023 et juillet 2024 : vendeur de glaces, Chez Barnabé').exps; assert.equal(e.spans.length, 0); assert.equal(e.mois, 2); });
essai('« étés 2022 à 2024 » : trois étés', () => { const [e] = rangerCv('EXPÉRIENCES\nEquipier, saisons d\'été 2022 à 2024, Crozon').exps; assert.equal(e.spans.length, 0); assert.equal(e.mois, 6); });
essai('« 5 semaines » compte en mois', () => assert.equal(rangerCv('EXPÉRIENCES\nStage de cuisine, Le Vieux Lavoir, juin 2024, 5 semaines').exps[0].mois, 1.1));
essai('« bébé de 18 mois » n\'est pas une durée', () => assert.equal(rangerCv('EXPÉRIENCES\nGarde d\'enfants, famille T., bébé de 18 mois, été 2024').exps[0].mois, 2));
dates('stages en puces', 'Stages\n• 3 semaines chez SARL Vidal (mars 2024) : saignées\n• 3 semaines sur un chantier, Soleil du Quercy (nov 2024)', [[2024, 2024, 'Vidal'], [2024, 2024, 'Quercy']]);
dates('date seule, métier dessous, aucune rubrique', 'Nour PETIT\nPeintre en bâtiment\n06 39 98 11 22\nPermis : B\n\n2020 à aujourd\'hui\nPeintre, Façades du Midi\nRavalements\n\n2016 - 2020\nPeintre, Atelier Rousset', [[2020, null, 'Façades du Midi'], [2016, 2020, 'Rousset']]);
dates('« 1er septembre 2018 »', 'EXPÉRIENCES\nAgente administrative, mairie de Bréval, depuis le 1er septembre 2018', [[2018, null, 'Agente administrative']]);
dates('titre en capitales avec un complément', 'EXPÉRIENCES AUPRÈS D\'ENFANTS\ndepuis 2023 : cheffe louvette bénévole aux scouts\n2025 : aide aux devoirs, centre social', [[2023, null, 'louvette'], [2025, 2025, 'aide aux devoirs']]);
essai('un stage recherché n\'est pas une expérience', () => assert.equal(rangerCv(`Lou MARTIN\nLyon\nStage conventionné de six mois recherché, du 1er juillet au 31 décembre ${an + 1}\n\nFORMATION\nMaster 2 Droit social`).exps.length, 0));
essai('la rubrique « profil » ne devient pas une expérience', () => { const cv = lireCv('Coralie BENAMOU\nInfirmière\n\nProfil\nInfirmière depuis 2017, je souhaite me rapprocher de la naissance.\n\nExpérience professionnelle\nINFIRMIÈRE EN CHIRURGIE\nHôpital de Rumilly\n09/2017 - 12/2020\nPansements complexes'); assert.equal(cv.experiences.length, 1); assert.match(cv.profil, /depuis 2017/); });
essai('une pause n\'est pas un métier', () => assert.equal(rangerCv('PARCOURS\n2019 - 2023  Hotline informatique, Atos-Lyre\n2023 - 2025  pause (déménagement, proche aidante)').exps[1].pause, true));

// Un CV se lit phrase par phrase : ce qu'il nuance, ce qu'il dit autrement, ce qui se ressemble sans être pareil.
voir('« un peu de PHP » n\'est pas quatre ans de PHP', '3 ans de PHP minimum', `EXPÉRIENCES\n${an - 5} - ${an} : Graphiste, Studio Lune\nSites vitrines, retouche de thèmes, un peu de PHP`, 'partielle', /notions|bases/);
voir('« Anglais, notions » : le niveau après la virgule', 'Anglais courant exigé', 'LANGUES\nAnglais, notions', 'partielle');
voir('carte expirée : elle ne prouve plus le casier', 'Casier judiciaire vierge', 'FORMATION\ncarte professionnelle expirée depuis 2022', 'absente*');
voir('véhiculé, ou tout près', 'Habiter à proximité ou être véhiculé', 'Permis B, véhiculée', 'presente');
voir('« dépôt en grande distribution » : la supérette en est', 'Une première expérience en grande distribution', `EXPÉRIENCES\n${an - 3} - ${an} : Employée libre-service, Superette du Port`, 'presente');
voir('jQuery laisse penser au JavaScript', 'Des bases en JavaScript', 'COMPÉTENCES\nMenus et carrousels en jQuery', 'presente');
voir('accessibilité : le référentiel la dit', "Une sensibilité à l'accessibilité numérique", 'EXPÉRIENCES\nCorrections RGAA, contrastes et textes alternatifs', 'presente');
voir('une clinique vétérinaire n\'est pas un cabinet médical', 'Expérience d\'un an en cabinet médical ou en centre de santé', `EXPÉRIENCES\n${an - 4} - ${an} : Secrétaire d'accueil, Clinique vétérinaire des Trois Ponts\nplanning, téléphone`, 'absente');
voir('« secret » n\'est pas « secrétaire »', 'Respect absolu du secret professionnel', `EXPÉRIENCES\n${an - 4} - ${an} : Secrétaire, Garage Pellerin`, 'absente');
voir('« cabinet CAE » n\'est pas un certificat d\'anglais', 'Anglais courant', 'EXPÉRIENCES\n2021 : surveillance, rapports pour la CPE', 'absente');
lues('un permis collé à une compétence', "Maçon H/F\n\nVotre profil\n- Vous savez lire un plan et tracer une implantation, permis B obligatoire", ['souhaitee Vous savez lire un plan et tracer une implantation', 'obligatoire permis B obligatoire']);
lues('les consignes pour postuler ne sont pas des exigences', "Agent H/F\n\nVotre profil\n- SST à jour exigé\n- Dossier incomplet = non traité\n- Réponse sous dix jours", ['obligatoire SST à jour exigé']);

// Des titres et des justificatifs qui se ressemblent sans se valoir.
voir('le permis D demandé n\'est pas la FIMO marchandises', 'Le permis D et la FIMO voyageurs sont indispensables', 'PERMIS\nB, C, CE\nFIMO marchandises (2011)', 'absente');
voir('la FCO marchandises ne vaut pas celle des voyageurs', 'FCO voyageurs à jour exigée', `FCO marchandises renouvelée en ${an - 1}`, 'partielle', /voyageurs/);
voir('la carte renouvelée ne rajeunit pas le SSIAP', 'SSIAP 1 à jour de recyclage', `J'ai ma carte professionnelle, renouvelée en ${an - 1}. J'ai passé le SSIAP 1 en ${an - 9}.`, 'partielle', /Daté de/);
voir('ce qu\'on transmet au cabinet n\'est pas le métier du cabinet', 'Expérience de 2 ans en cabinet comptable', `EXPÉRIENCES\n${an - 4} - ${an} : Assistante, Verrerie du Val\nEnvoi des heures au cabinet comptable`, 'absente');
voir('le modèle de la voiture vaut le véhicule', 'Permis B et véhicule exigés', 'Permis B, Clio personnelle', 'presente');
voir('« 3 ans mini en atelier »', '3 ans mini en atelier', `EXPÉRIENCES\n${an - 5} - ${an} : Mécanicien, Garage du Pont\nentretien et réparation en atelier`, 'presente');
voir('un message en file d\'attente : RabbitMQ répond à Kafka', 'Avoir déjà manipulé Kafka ou un autre broker de messages', 'EXPÉRIENCES\nÉchanges entre modules via RabbitMQ', 'presente');
lues('« qui repasse son permis » ne demande pas de permis', "Moniteur H/F\n\nVotre profil\n- Autorisation d'enseigner exigée\n- S'adapter à la personne qui repasse son permis", ["obligatoire Autorisation d'enseigner exigée", "souhaitee S'adapter à la personne qui repasse son permis"]);
// L'intitulé, comme on le dirait.
const titre = (texte, attendu) => essai(`intitulé : ${attendu}`, () => assert.equal(profilCible(texte).intitule, attendu));
const SUITE = '\n\nVotre profil\n- Permis B exigé\n- Anglais courant';
titre(`ON RECRUTE : VENDEUR EN BOULANGERIE H/F${SUITE}`, 'Vendeur en boulangerie');
titre(`Le théâtre de la Halle recrute un·e\nRÉGISSEUR·SE LUMIÈRE${SUITE}`, 'Régisseur lumière');
titre(`[ALTERNANCE] Assistant RH H/F${SUITE}`, 'Assistant RH');
titre(`Cherche 8 personnes pour la récolte des asperges${SUITE}`, 'Récolte des asperges');
titre(`Psychologue\nPoste à temps partiel.\n\nIndispensable\n- Diplôme exigé`, 'Psychologue');

// Un diplôme abandonné n'est pas un diplôme, une licence de sport n'est pas une licence, un titre à recycler n'est plus à jour.
voir('diplôme non poursuivi', 'BP coiffure exigé', 'BP coiffure, 1re année (non poursuivi), 2020', 'absente', /n'a pas été obtenu/);
voir('diplôme abandonné', 'BP coiffure exigé', 'BP coiffure, 1re année, abandonné en 2020', 'absente', /n'a pas été obtenu/);
voir('un autre diplôme abandonné ne gêne pas', 'BP coiffure exigé', 'Licence de droit abandonnée, 2018\nBP coiffure, 2020', 'presente');
voir('licence de boxe', 'Baccalauréat exigé', 'Loisirs\nBoxe anglaise, 10 ans de licence', 'absente');
voir('licence universitaire', 'Baccalauréat exigé', 'Licence de droit, 2019', 'presente');
voir('SST à recycler', 'SST valide', 'SST 2022 (recyclage à prévoir)', 'partielle', /n'est plus à jour/);
voir('titre ancien mais recyclé, dit dans la même phrase', 'SSIAP 1 à jour (recyclage de moins de 3 ans)', `SSIAP 1 obtenu en mars ${an - 6}, recyclé en février ${an - 1}`, 'presente');
voir('« vous avez déjà passé trois ans en paie »', 'Vous avez déjà passé au moins trois ans en paie, de préférence en cabinet', `Expérience\nGestionnaire de paie, cabinet Test\n${an - 6} - ${an - 1}`, 'presente');
lues('« Conditions à remplir : … » sur une ligne', 'Surveillant H/F\nCollège Test\n\nConditions à remplir : être titulaire du baccalauréat, avoir 20 ans au moins et présenter un casier judiciaire vierge.', ['obligatoire être titulaire du baccalauréat', 'obligatoire avoir 20 ans au moins', 'obligatoire présenter un casier judiciaire vierge']);

// Ce qui est cité : la phrase qui prouve, telle qu'écrite dans le CV, sans coordonnées ni titre de rubrique.
const cite = (nom, demande, cv, attendu) => essai(nom, () => { const p = profilCible(`Employé H/F\n\nVotre profil\n- ${demande}\n- Autonomie`), c = ecart(p, cv).correspondances[0]; assert.ok(c.preuve && cv.includes(c.preuve.replace(/ ?…$/, "")), `« ${c.preuve} » n'est pas dans le CV`); assert.match(c.preuve, attendu); });
cite('une longue ligne est citée par la phrase qui prouve', 'Tenue de caisse', `Expériences\n${an - 3} - ${an}\nVendeur, Boutique Test\nJe compose les bouquets devant le client selon son budget et l'occasion. Deux fois par semaine je reçois le camion du grossiste. Je tiens la caisse et je ferme seule le soir.`, /^Je tiens la caisse/);
cite('le permis est cité sans le téléphone', 'Permis B', `Lou Martin\nLyon - 06 39 98 00 00 - lou@exemple.fr - Permis B, voiture\n\nExpériences\n${an - 3} - ${an} : Vendeur, Boutique Test`, /^(?!.*(?:06 39|@)).*Permis B/);
essai('un titre de rubrique n\'est pas une preuve', () => { const c = ecart(profilCible('Formateur H/F\n\nVotre profil\n- Titre professionnel de formateur exigé\n- Autonomie'), `Lou Martin\n\nFORMATION\nBac général, 2015\n\nEXPÉRIENCES\n${an - 3} - ${an} : Vendeur`).correspondances[0]; assert.notEqual(c.statut, 'presente'); });
// Le métier : ce que l'annonce cherche, pas l'enseigne ni une phrase.
titre('Boutique de fleurs cherche une fleuriste pour la saison !' + SUITE, 'Fleuriste');
titre('Faire preuve de rigueur et de ponctualité' + SUITE, 'Poste sans intitulé');
// Les années : le lieu où s'exerce le métier, et une phrase d'accroche datée.
essai('« deux ans de boutique » pour une fleuriste, « Fleuriste depuis … »', () => assert.equal(ecart(profilCible('Fleuriste H/F\n\nVotre profil\n- Deux ans de boutique\n- Autonomie'), `Lou Martin\nFleuriste depuis ${an - 5}, j'aime le contact.\n\nCe que j'ai fait\nAu Pré Test, Niort\ndepuis septembre ${an - 3}\nJe compose les bouquets.\n\nAtelier Test, Niort\nsept. ${an - 5} à août ${an - 3} - apprentie\nPréparation des feuillages.\n\nFormation\nCAP Fleuriste, ${an - 3}`).correspondances[0].statut, 'presente'));

// Un titre qu'on prévoit de passer n'est pas un titre qu'on a. « Recyclage prévu » parle d'un titre déjà obtenu.
const titreVu = (demande, ligne) => ecart(profilCible(`Agent H/F\n\nVotre profil\n- ${demande} exigé\n- Autonomie`), `Lou Martin\n\nEXPÉRIENCES\n${an - 3} - ${an} : Agent, Site Test\n- Rondes\n\nFORMATION\n${ligne}`).correspondances[0];
for (const [d, l] of [['SSIAP 1', `Formation SSIAP 1 envisagée en ${an + 1}`], ['SSIAP 1', `SSIAP 1 prévu en mars ${an + 1}`], ['CACES R489 catégorie 3', 'CACES R489 cat. 3 souhaité'], ['Permis B', 'Permis B envisagé'], ['CAP cuisine', 'CAP cuisine envisagé en candidat libre']]) essai(`prévu, pas obtenu : ${l}`, () => { const c = titreVu(d, l); assert.equal(c.statut, 'absente'); assert.ok(!c.preuve); assert.notEqual(c.absence, 'muet', 'le CV en parle : ce n’est pas un silence'); assert.ok(c.note); });
essai('le titre prévu est expliqué', () => assert.match(titreVu('SSIAP 1', `Formation SSIAP 1 envisagée en ${an + 1}`).note, /en projet/));
for (const [d, l] of [['SSIAP 1', 'Bac pro, 2018'], ['CACES R489 catégorie 3', 'CACES R489 cat. 5 souhaité'], ['Permis C', 'Permis B prévu en juin']]) essai(`un autre titre prévu ne répond pas à la place : ${d}`, () => { const c = titreVu(d, l); assert.deepEqual([c.statut, c.absence, c.note], ['absente', 'muet', '']); });
essai('un permis en projet ne retire pas celui que la personne a', () => assert.equal(titreVu('Permis B', 'Permis B\nPermis C envisagé').statut, 'presente'));
essai('un titre valable dont le renouvellement est prévu reste compté', () => assert.equal(titreVu('CACES R489 catégorie 3', `CACES R489 cat. 3, renouvellement prévu en ${an + 1}`).statut, 'presente'));

console.log(`${n} essais, ${ko} en échec`); process.exitCode = ko ? 1 : 0;
