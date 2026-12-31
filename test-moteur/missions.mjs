// Le travail décrit par l'offre, comparé au CV : node test-moteur/missions.mjs. Annonces et CV fictifs.
// Hors score : une mission que le CV ne dit pas n'est jamais un manque, et l'outil dit « votre CV en parle » ou « pas repéré », jamais « vous savez faire ».
import assert from 'assert/strict';
const { profilCible, ecart, missionsVues } = await import(process.env.MOTEUR || '../moteur/profil-cible.mjs');
let n = 0, ko = 0;
const essai = (nom, f) => { n++; try { f(); } catch (e) { ko++; console.log('KO', nom, '|', e.message.replace(/\s+/g, ' ').slice(0, 260)); } };
// Trois demandes au moins dans le profil : en dessous, les missions servent de demandes et ne sont pas répétées à part.
const offre = (missions, profil = '- Permis B exigé\n- Anglais courant\n- CAP Vente\n- Excel') => `Employé polyvalent H/F\n\nVos missions\n${missions}\n\nVotre profil\n${profil}`;
const cv = (...lignes) => `Lou Martin\nLyon\n\nEXPÉRIENCES\n2022 - 2025 : Employé, Maison Exemple\n${lignes.map((l) => `- ${l}`).join('\n')}\n\nFORMATION\nBac général, 2021`;
/** Une mission, une ligne de CV, le verdict attendu. */
const voit = (nom, mission, ligne, attendu) => essai(nom, () => { const p = profilCible(offre(`- ${mission}\n- Balayer la cour`)); assert.equal(missionsVues(p, cv(...[].concat(ligne)))[0].statut, attendu); });
const relevees = (nom, texte, attendu) => essai(nom, () => assert.deepEqual(profilCible(texte).missions, attendu));

// Le même geste, d'autres mots.
voit('mise en rayon', 'Mettre en rayon les produits frais et secs', 'Mise en rayon, rotation des produits', 'presente');
voit('encaissement', 'Encaisser les clients', 'Tenue de caisse, espèces et cartes', 'presente');
voit('faux billets', 'Repérer les faux billets', 'détection des billets douteux', 'presente');
voit('les services REST d\'un développeur', 'Développer les API', 'Conception des services REST en Java', 'presente');
voit('la pâte à pizza', 'Préparer les pâtons', 'Pétrissage la veille, boulage', 'presente');
voit('dates courtes', 'Contrôler les dates de péremption', 'Rotation des stocks, DLC', 'presente');
// Le même geste sur un autre objet : en partie, jamais plus.
voit('installer des transats n\'est pas installer des machines', 'Installer les machines à laver et les fours', 'Installation des transats et des parasols', 'partielle');
// Rien de tel dans le CV.
voit('« des portes coupe-feu » n\'est pas une coupe de cheveux', 'Réaliser les coupes et les couleurs', 'Contrôle des portes coupe-feu', 'absente');
voit('« renseigner la main courante » n\'est pas renseigner un client', 'Renseigner la main courante', 'Accueil et conseil des clients', 'absente');
voit('aucun rapport', 'Conduire un tracteur et atteler les outils', 'Accueil des visiteurs au comptoir', 'absente');
voit('la négation ne prouve rien', 'Prendre les rendez-vous des patients', 'Conseil en boutique, sans rendez-vous', 'absente');
essai('ni un loisir ni un diplôme ne montrent un travail fait', () => { const p = profilCible(offre('- Préparer les pâtisseries\n- Balayer la cour')); assert.equal(missionsVues(p, 'Lou Martin\nLyon\n\nEXPÉRIENCES\n2022 - 2025 : Agent d\'accueil, Mairie\n- Standard\n\nLOISIRS\nPâtisserie, lecture')[0].statut, 'absente'); });
voit('fait par quelqu\'un d\'autre', 'Régler les brûleurs de chaudière', 'Appel du chauffagiste sous contrat en cas de panne de chaudière', 'absente');
voit('chez soi, ce n\'est pas un emploi', 'Faire les vidanges', 'Je fais moi-même la vidange de ma voiture', 'absente');
essai('le verdict ne dépend pas de ce qui a été lu avant', () => { const p = profilCible(offre('- Repérer les faux billets\n- Installer les machines à laver\n- Développer les API')), a = cv('détection des billets douteux', 'Conception des services REST'), b = cv('Installation des transats et des parasols, tenue de caisse, billets'), un = missionsVues(p, a); missionsVues(p, b); missionsVues(p, b); assert.deepEqual(missionsVues(p, a), un); });
// Ce que l'offre raconte, sous toutes ses formes.
relevees('puces', offre('- Accueillir les clients\n- Encaisser les achats'), ['Accueillir les clients', 'Encaisser les achats']);
essai('une phrase à la deuxième personne', () => { const m = profilCible('Serveur H/F\n\nTes journées\nTu dresses les tables, tu prends les commandes et tu encaisses.\n\nTon profil\n- Première expérience exigée\n- Anglais courant\n- Permis B\n- Excel').missions; assert.ok(m.length >= 3, m.join(' | ')); });
relevees('une liste dont chaque ligne commence par un article', 'Agent des espaces verts H/F\n\nVous intervenez sur :\n- la tonte et le débroussaillage\n- la taille des haies\n- l\'entretien du matériel\n\nVotre profil\n- Permis B exigé\n- Travail en extérieur\n- CAP jardinier\n- Autonomie', ['la tonte et le débroussaillage', 'la taille des haies', 'l\'entretien du matériel']);
relevees('« il s\'agira de… » : une tâche par verbe', 'Agent d\'entretien H/F\n\nIl s\'agira de vider les corbeilles, de dépoussiérer les bureaux et de laver les sols.\n\nVotre profil\n- Permis B exigé\n- Anglais courant\n- CAP Vente\n- Excel', ['vider les corbeilles', 'dépoussiérer les bureaux', 'laver les sols']);
essai('« suivre les absences » est une tâche, pas une formule', () => { const m = profilCible(offre('- Suivre les absences et les congés\n- Préparer les variables de paie\n- Classer les dossiers')).missions; assert.ok(m.some((x) => /^suivre les absences/i.test(x)), m.join(' | ')); });
essai('une offre sans missions n\'en invente pas', () => assert.deepEqual(profilCible('Cariste H/F\n\nVotre profil\n- CACES R489 exigé\n- Permis B exigé\n- Anglais apprécié').missions, []));
essai('ce que l\'entreprise offre n\'est pas une mission', () => { const m = profilCible(offre('- Accueillir les clients\n- Encaisser les achats') + '\n\nNous offrons\n- Mutuelle\n- Prime de fin d\'année').missions; assert.equal(m.length, 2, m.join(' | ')); });
// Le score ne bouge pas.
essai('hors score', () => { const c = cv('Accueil'), a = ecart(profilCible(offre('- Accueillir les clients\n- Encaisser les achats', '- Permis B exigé\n- Anglais courant\n- CAP Vente\n- Excel')), c).score, b = ecart(profilCible(offre('- Conduire un tracteur\n- Atteler les outils', '- Permis B exigé\n- Anglais courant\n- CAP Vente\n- Excel')), c).score; assert.deepEqual(a, b); });
essai('chaque verdict positif cite une ligne du CV', () => { const c = cv('Mise en rayon', 'Tenue de caisse'), p = profilCible(offre('- Mettre en rayon les produits\n- Encaisser les clients\n- Conduire un tracteur')); for (const m of missionsVues(p, c)) m.statut === 'absente' ? assert.equal(m.preuve, null) : assert.ok(c.includes(m.preuve.replace(/…$/, '')), m.preuve); });
// Une annonce qui ne dit que le travail : ses missions servent de demandes, sans être répétées dans les missions.
essai('annonce courte : le même geste dit autrement compte en partie', () => { const p = profilCible('Vendeur H/F\n\nVos missions\n- Repérer les faux billets\n- Conduire un tracteur\n\nVotre profil\n- Permis B exigé'); assert.deepEqual(p.missions, []); const c = ecart(p, cv('Détection des billets douteux')).correspondances; assert.deepEqual(c.map((x) => x.statut), ['absente', 'partielle', 'absente']); assert.match(c[1].preuve, /billets douteux/); });

// Les annonces des mairies et des écoles parlent à la troisième personne ; les petites annonces, à l'infinitif.
relevees('troisième personne', "Agent d'accueil H/F\nMairie de Testville\n\nL'agent d'accueil reçoit le public, répond au téléphone et tient le registre des visites. Il ou elle classe les courriers et prépare les salles. L'équipe assure une permanence le samedi.\n\nProfil\n- Bac", ['reçoit le public', 'répond au téléphone', 'tient le registre des visites', 'classe les courriers', 'prépare les salles']);
relevees("une phrase d'infinitifs", 'Cherche pizzaiolo H/F\nFaire la pâte, garnir et cuire les pizzas, tenir le poste propre.\nExpérience obligatoire.', ['Faire la pâte', 'garnir et cuire les pizzas', 'tenir le poste propre']);
essai("ce que fait l'entreprise n'est pas une mission", () => { const m = profilCible("Boulanger H/F\nL'entreprise assure la formation. Le magasin accueille 300 clients.\n\nProfil\n- CAP Boulanger").missions; assert.deepEqual(m, []); });

// La ligne proposée pour le CV : la mission à l'infinitif, sans le « vous » de l'annonce, et un blanc que seule la personne peut remplir.
const { ligneMission } = await import((process.env.MOTEUR || '../moteur/profil-cible.mjs').replace('profil-cible', 'ligne-mission'));
for (const [mission, attendu] of [
  ['Vous réceptionnez et rangez les marchandises', 'Réceptionner et ranger les marchandises'], ['tu tiens la vitrine', 'Tenir la vitrine'], ["tu m'aides sur les compositions de deuil", 'Aider sur les compositions de deuil'],
  ['Vous encaissez les clients et tenez votre fond de caisse', 'Encaisser les clients et tenir le fond de caisse'], ['vous remplissez la fiche de suivi', 'Remplir la fiche de suivi'], ['vous reprenez les invendus', 'Reprendre les invendus'],
  ['Vous pourrez aussi porter secours à une victime', 'Porter secours à une victime'], ['vous conseillerez nos clients', 'Conseiller les clients'], ['Fidéliser ton portefeuille', 'Fidéliser le portefeuille'], ['Optimiser les requêtes de notre base', 'Optimiser les requêtes de la base'],
  ["vous l'accompagnez à ses rendez-vous", "L'accompagner à ses rendez-vous"], ['rendez-vous avec les parents', 'Rendez-vous avec les parents'], ['la réception des commandes et la gestion des périmés', 'Réception des commandes et gestion des périmés'], ['Dresser la salle', 'Dresser la salle'],
]) essai(`ligne « ${mission} »`, () => assert.equal(ligneMission(mission), `${attendu} : [nombre, fréquence ou résultat]`));

console.log(`${n} essais, ${ko} en échec`); process.exitCode = ko ? 1 : 0;
