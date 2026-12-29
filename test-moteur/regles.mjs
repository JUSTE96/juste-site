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

console.log(`${n} essais, ${ko} en échec`); process.exitCode = ko ? 1 : 0;
