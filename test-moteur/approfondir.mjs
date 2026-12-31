// Analyse approfondie de l'atelier : ce qu'un recruteur voit d'abord, mots de l'offre, questions d'entretien : node test-moteur/approfondir.mjs. Annonces et CV fictifs.
import assert from 'assert/strict';
const { lisibilite, motsOffre, questions } = await import('../moteur/approfondir.mjs');
const { profilCible, ecart } = await import('../moteur/profil-cible.mjs');
let n = 0, ko = 0; const essai = (nom, f) => { n++; try { f(); } catch (e) { ko++; console.log('KO', nom, '|', e.message.replace(/\s+/g, ' ').slice(0, 260)); } };
const point = (cle, cv, offre = '') => lisibilite(cv, offre ? profilCible(offre) : {}).find((x) => x.cle === cle);
const CV = (exp, form, comp) => `Lou Martin\nCaissière\nlou.martin@exemple.fr - 06 39 98 00 00\n\n${exp}\nCaissière, Marché Test, 2020 - 2024\n\n${form}\nCAP Commerce, 2019\n\n${comp}\nEncaissement`;

// Rubriques : un titre courant est reconnu, un titre absent est dit.
for (const [e, f, c] of [['EXPÉRIENCES', 'FORMATION', 'COMPÉTENCES'], ['Mon parcours', 'Diplômes', 'Ce que je sais faire'], ['Expérience professionnelle', 'Formations', 'Logiciels'], ['Mes jobs', 'Études', 'Savoir-faire']])
  essai(`rubriques « ${e}, ${f}, ${c} »`, () => { const x = point('rubriques', CV(e, f, c)); assert.ok(x.ok, x.detail); });
essai('rubrique Compétences absente', () => { const x = point('rubriques', 'Lou Martin\n\nExpérience\nCaissière, 2020 - 2024\n\nFormation\nCAP Commerce, 2019'); assert.ok(!x.ok); assert.match(x.detail, /^Pas de titre « Compétences » repéré dans votre CV\./); });

// Titre du CV : le même métier, au féminin ou dit autrement, est bien annoncé ; un autre métier ne l'est pas.
const offre = (t) => `${t} H/F\nCDI\n\nVotre profil\n- Autonomie`;
for (const [t, cv, bon] of [['Hôte de caisse', 'HÔTESSE DE CAISSE', true], ['Valet de chambre', "Employée d'étage", true], ['Mécanicien automobile', 'Mécano VL', true], ['Chauffeur-livreur', 'Chauffeuse-livreuse', true], ['Aide-soignant de nuit', 'Aide à domicile', false], ['Secrétaire médical', 'Serveuse', false], ['Magasinier', 'Vendeuse en prêt-à-porter', false]])
  essai(`titre : ${t} / ${cv}`, () => { const x = point('titre', `Lou Martin\n${cv}\nLille\n06 39 98 00 00`, offre(t)); assert.equal(x.ok, bon, x.detail); });
essai("sans intitulé lisible, rien n'est dit du titre", () => assert.equal(lisibilite('Lou Martin', { intitule: 'Poste sans intitulé' }).some((x) => x.cle === 'titre'), false));

// Résultats chiffrés : une date, un code postal, un âge ou un numéro de CACES n'en sont pas.
essai('dates et codes ne sont pas des résultats', () => { const x = point('chiffres', 'Lou Martin\n12/03/2020 - 04/2024\n59000 Lille\n34 ans\nCACES R489 1A et 3\nHabilitation B2VL'); assert.match(x.detail, /^Aucune ligne/); });
essai('un volume et un effectif sont des résultats', () => { const x = point('chiffres', 'Lou Martin\nPicking, 180 colis par heure\nÉquipe de 7 personnes\nPortefeuille de 750 clients'); assert.ok(x.ok, x.detail); });

// Mots qui reviennent : ni l'entreprise, ni la ville, ni le décor de l'annonce.
essai('les noms propres, les jours et les adresses ne sont pas des mots à reprendre', () => { const m = motsOffre('Laiterie du Vallon recrute\nCuisinier H/F\nLa Laiterie du Vallon, à Montrevel. Travail le lundi et le mardi, repos le lundi. Cuisine du marché, cuisine maison.\nrh@vallon.exemple.fr, Montrevel', 'Cuisine').mots.map((x) => x.mot); for (const x of ['vallon', 'montrevel', 'lundi']) assert.ok(!m.includes(x), m.join(', ')); assert.ok(m.includes('cuisine'), m.join(', ')); });
essai("un outil demandé reste, même s'il prend une majuscule", () => { const o = 'Développeur web H/F\nVous travaillez avec Symfony.\n\nProfil recherché\n- Pratique de Symfony'; assert.ok(motsOffre(o, '', profilCible(o)).mots.some((x) => /symfony/i.test(x.mot))); });

// Questions : la demande est citée telle quelle, et une condition physique ne se « raconte » pas.
essai("les questions citent l'offre entre guillemets", () => { const o = "Préparateur de commandes H/F\n\nVotre profil\n- Port de charges jusqu'à 15 kg\n- CACES 1 obligatoire\n- Ponctualité"; const p = profilCible(o), q = questions(p, ecart(p, 'Lou Martin\nPonctuel')).map((x) => x.q);
  assert.ok(q.every((x) => !/montré : |concret : /.test(x)), q.join(' / ')); assert.ok(!q.some((x) => /charges.*Racontez/.test(x)), q.join(' / ')); assert.ok(q.some((x) => /« Ponctualité »\. Racontez/.test(x)), q.join(' / ')); });
console.log(`${n} essais, ${ko} en échec`); process.exit(ko ? 1 : 0);
