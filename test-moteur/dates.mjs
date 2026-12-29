// Ce qui change avec le calendrier : node test-moteur/dates.mjs. L'horloge est déplacée ici, l'essai donne le même résultat toute l'année. CV fictifs.
const VRAIE = Date; let decalage = 0;
globalThis.Date = class extends VRAIE { constructor(...a) { if (a.length) super(...a); else super(VRAIE.now() + decalage); } static now() { return VRAIE.now() + decalage; } };
const le = (jour) => { decalage = VRAIE.parse(jour + 'T10:00:00Z') - VRAIE.now(); };
const { profilCible, ecart } = await import(process.env.MOTEUR || '../moteur/profil-cible.mjs');
let n = 0, ko = 0; const rater = (quoi, vu) => { ko++; if (ko < 25) console.log('KO', quoi, '|', vu); };
/** Le verdict d'une demande face à une rubrique Formation. */
const lire = (demande, formation, titre = 'Employé polyvalent H/F') => {
  const p = profilCible(`${titre}\n\nProfil recherché\n- ${demande}\n- Travail en équipe\n`), an = new Date().getFullYear();
  return ecart(p, `Lou Martin\nTours\n\nEXPÉRIENCES\n${an - 5} - ${an - 4} Employé, Tours\nAccueil des clients\n\nFORMATION\n${formation}\n\nLANGUES\nAnglais B1`).correspondances.find((c) => !/quipe/.test(c.competence));
};
const juger = (jour, demande, formation, attendu, titre) => { n++; const c = lire(demande, formation, titre), oui = c.statut === 'presente'; if (attendu === 'obtenu' ? !oui : attendu === 'en cours' ? oui : c.statut !== attendu) rater(`${jour} ${formation.replace(/\n/g, ' / ')} : ${attendu}`, `${c.statut}, ${c.note}`); if (/[\u2063]/.test(JSON.stringify(c))) rater('signe invisible à l\'écran', formation); };

// 1. Un diplôme dont les études ne sont pas finies n'est pas obtenu, où que sa date soit écrite.
const DIPLOMES = [['BTS Comptabilité et gestion', 2], ['CAP Cuisine', 2], ['Baccalauréat professionnel Commerce', 3], ['Licence professionnelle Logistique', 1], ['Master Ressources humaines', 2], ['BUT Informatique', 3], ["Diplôme d'État d'infirmier", 3], ['Titre professionnel Secrétaire comptable', 1]];
const FORMES = [(d, x) => [`${d}, ${x}`], (d, x) => [`${x} ${d}`], (d, x) => [d, x], (d, x) => [x, d], (d, x) => [d, 'Lycée Pasteur, Tours', x], (d, x) => [d, `Lycée Pasteur, Tours, ${x}`], (d, x) => [d, `Lycée Pasteur | ${x}`], (d, x) => [`Lycée Pasteur, ${x}`, d], (d, x) => [x, 'Lycée Pasteur', d]];
for (const jour of ['2026-10-05', '2026-12-29', '2027-01-03', '2027-04-10', '2027-06-20', '2027-07-05', '2027-08-20']) {
  le(jour); const d = new Date(), an = d.getFullYear(), fin = d.getMonth() < 6 ? an : an + 1;
  for (const [dip, duree] of DIPLOMES) for (const forme of FORMES) for (const suite of [[], ['', 'Baccalauréat général', 'Lycée Hugo', String(an - 6)]]) {
    const dater = (x) => [...forme(dip, x), ...suite].join('\n');
    juger(jour, `${dip} exigé`, dater(`${fin - duree} - ${fin}`), 'en cours'); juger(jour, `${dip} exigé`, dater(`sept. ${fin - duree} - juin ${fin}`), 'en cours'); juger(jour, `${dip} exigé`, dater(`${an + 2 - duree} - ${an + 2}`), 'en cours');
    juger(jour, `${dip} exigé`, dater(`${fin - 1 - duree} - ${fin - 1}`), 'obtenu'); juger(jour, `${dip} exigé`, dater(String(an - 2)), 'obtenu');
  }
}
// 2. Une année seule, un mois, « obtenu » : ce qui tranche en janvier, en juin et en juillet.
for (const [jour, demande, formation, attendu] of [
  ['2027-01-10', 'BTS MCO exigé', 'BTS MCO, 2027', 'en cours'], ['2027-07-05', 'BTS MCO exigé', 'BTS MCO, 2027', 'obtenu'], ['2027-01-10', 'BTS MCO exigé', 'BTS MCO, obtenu en 2027', 'obtenu'], ['2027-02-10', 'BTS MCO exigé', 'BTS MCO, session 2027', 'en cours'],
  ['2027-06-28', 'Baccalauréat exigé', 'Bac STMG, juin 2027', 'en cours'], ['2027-07-05', 'Baccalauréat exigé', 'Bac STMG, juin 2027', 'obtenu'], ['2027-01-10', 'Titre professionnel Secrétaire comptable exigé', 'Titre professionnel Secrétaire comptable, janvier 2027', 'obtenu'],
  ['2027-02-10', 'CACES 3 exigé', 'CACES R489 catégorie 3, 2027', 'obtenu'], ['2027-02-10', 'SST exigé', 'Sauveteur secouriste du travail (SST), 2027', 'obtenu'], ['2027-02-10', 'Permis B exigé', 'Permis B, 2027', 'obtenu'], ['2027-02-10', 'Habilitation électrique BR exigée', 'Habilitation électrique BR, janvier 2027', 'obtenu'],
  ['2027-02-10', "Diplôme d'ingénieur exigé", "Diplôme d'ingénieur, INSA Lyon, 2024 - 2027", 'en cours'], ['2027-10-05', "Diplôme d'ingénieur exigé", "Diplôme d'ingénieur, INSA Lyon, 2024 - 2027", 'obtenu'],
  ['2027-01-10', 'BTS MCO souhaité', "BTS MCO, 2026 - aujourd'hui", 'partielle'], ['2027-01-10', 'BTS MCO souhaité', "BTS MCO\nLycée Pasteur, Tours\n2026 - aujourd'hui", 'partielle'], ['2027-01-10', 'BTS MCO souhaité', 'BTS MCO\nLycée Pasteur\nEn cours', 'partielle'], ['2027-01-10', 'BTS MCO souhaité', 'BTS MCO\nLycée Pasteur\nDepuis septembre 2026', 'partielle'], ['2027-01-10', 'BTS MCO souhaité', 'BTS MCO\nLycée Pasteur\nPromotion 2027', 'partielle'],
  ['2027-01-10', 'Baccalauréat exigé', '2025 - 2027\nBTS MCO\nLycée Pasteur\n2022 - 2025\nBaccalauréat STMG\nLycée Hugo', 'obtenu'], ['2027-01-10', 'Licence exigée', 'MASTER 2 RESSOURCES HUMAINES\nIAE de Tours\nSept. 2026 – Juin 2027\nLICENCE AES\nUniversité de Tours\n2023 – 2026', 'obtenu'], ['2027-01-10', 'Baccalauréat obtenu ou en cours', 'Bac STMG\nLycée Hugo\n2024 - 2027', 'obtenu'],
  ['2027-01-10', "Diplôme d'État d'aide-soignant exigé", "DEAS, 2018\n2019 - aujourd'hui : aide-soignante DEAS, EHPAD", 'obtenu'],
]) { le(jour); juger(jour, demande, formation, attendu); }
// 3. Être étudiant : les études en cours le disent, un emploi dans une école non.
le('2027-02-10');
for (const [formation, attendu] of [['Licence 2 Droit\nUniversité de Tours\n2026 - 2027', 'obtenu'], ['Étudiante en L2 droit, Université de Lille (2026-2027)', 'obtenu'], ['Licence Droit\nUniversité de Tours\n2024 - 2027', 'obtenu'], ["Licence Anglais, 2019\n2021 - aujourd'hui : agente d'accueil, école Jules Ferry", 'absente'], ['Licence Anglais, 2019\n2021 - 2027 : agente d\'accueil, école Jules Ferry', 'absente']]) juger('2027-02-10', 'Être étudiant', formation, attendu, 'Job étudiant, vendeur H/F');
// 4. « 2025 - aujourd'hui », sans mois : pas une année de plus d'un jour à l'autre.
const ans = (dates) => ecart(profilCible("Vendeur H/F\nProfil\n- 2 ans d'expérience en vente exigés\n- Travail en équipe"), `Lou Martin\n\nEXPÉRIENCES\nVendeur, Boutique Lune, Tours\n${dates}\nAccueil et conseil des clients`).anneesCV;
for (const dates of ["2025 - aujourd'hui", 'Depuis 2025', '2022 - présent', "novembre 2025 - aujourd'hui"]) { n++; le('2026-12-31'); const a = ans(dates); le('2027-01-01'); const b = ans(dates); if (Math.abs(b - a) > 0.11) rater(`${dates} au 1er janvier`, `${a} puis ${b}`); }
// 5. La lettre ne dit « je l'ai » que d'un diplôme obtenu.
const base = process.env.MOTEUR ? process.env.MOTEUR.replace(/profil-cible\.mjs$/, '') : '../moteur/', { ecrireLettre } = await import(base + 'lettre.mjs'), { lireCv } = await import(base + 'lire-cv.mjs');
for (const [jour, formation, attendu] of [['2026-12-29', 'BTS MCO, 2025 - 2027', false], ['2027-01-03', 'BTS MCO, 2025 - 2027', false], ['2027-01-03', 'BTS MCO\nLycée Pasteur, Tours\n2025 - 2027', false], ['2027-01-03', "BTS MCO, 2025 - aujourd'hui", false], ['2027-01-03', 'BTS MCO, 2020 - 2022', true], ['2027-09-03', 'BTS MCO, 2025 - 2027', true]]) {
  n++; le(jour); const cv = lireCv(`Lou Martin\nVendeur\nTours\n\nEXPÉRIENCES\n2024 - 2025 Vendeur, Boutique Lune, Tours\nAccueil et conseil des clients\n\nFORMATION\n${formation}`), l = JSON.stringify(ecrireLettre(cv, { offre: 'Vendeur H/F\nProfil recherché\n- BTS MCO souhaité\n- Accueil des clients\n- Encaissement\n- Anglais' }));
  if (/je l.ai\s*:\s*BTS/.test(l) !== attendu) rater(`lettre du ${jour}`, formation);
}
console.log(`${n} essais, ${ko} en échec`); if (ko) process.exitCode = 1;
