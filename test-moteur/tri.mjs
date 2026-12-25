// Tri rapide des annonces (app/shared/job-fit.mjs) : node test-moteur/tri.mjs. Annonces et CV fictifs.
import assert from 'assert/strict';
const { jobFit, rankOffers, libellesDe } = await import('../app/shared/job-fit.mjs'), { profilCible } = await import('../moteur/profil-cible.mjs');
let n = 0, ko = 0; const ok = (nom, f) => { n++; try { f(); } catch (e) { ko++; console.log('KO', nom, e.message.slice(0, 200)); } };
const t = (text, cv, title = '') => jobFit(cv, { title, text });
const voir = (text, cv, score, common, missing, bonus = []) => ok(`${text} / CV ${cv}`, () => { const f = t(text, cv); assert.deepEqual([f.score, f.common, f.missing, f.bonus], [score, common, missing, bonus]); });
voir('SQL indispensable', 'SQL', 100, ['SQL'], []);
voir('SQL indispensable', 'Accueil', 0, [], ['SQL']);
voir('SQL non requis', 'SQL', null, [], []);
voir('SQL non requis', 'Accueil', null, [], []);
voir('VBA requis, SQL apprécié', 'SQL', 25, ['SQL'], ['VBA']);
voir('VBA requis, SQL apprécié', 'VBA', 100, ['VBA'], [], ['SQL']);
voir('VBA requis, SQL apprécié', 'VBA, SQL', 100, ['VBA', 'SQL'], []);
voir('VBA requis, SQL apprécié', 'Accueil', 0, [], ['VBA'], ['SQL']);
voir('Power BI souhaité', 'Power BI', 100, ['Power BI'], []);
voir('Power BI souhaité', 'Accueil', null, [], [], ['Power BI']);
voir('C# indispensable', 'C#', 100, ['C#'], []);
voir('C# indispensable', 'C++', 0, [], ['C#']);
voir('C++ indispensable', 'C#', 0, [], ['C++']);
voir('C++ requis, C# non requis', 'C++', 100, ['C++'], []);
voir('Langage C exigé', 'C++, C#', 0, [], ['Langage C']);
const NIV = {
  exige: ['X indispensable', 'X requis', 'X exigé', 'Maîtrise de X obligatoire', 'Il faut connaître X', 'Exigé : X', 'Prérequis : X'],
  plus: ['X apprécié', 'X souhaité', 'X serait un plus', 'X facultatif', 'Idéalement X', 'Un plus : X', 'X non exigé mais apprécié', 'Compétences appréciées :\n- X', 'Les plus :\n- X'],
  non: ['X non requis', 'X (non requis)', 'X : pas obligatoire', "X n'est pas exigé", 'Aucune connaissance de X requise', 'Pas besoin de X'],
};
const OUTILS = ['SQL', 'VBA', 'Power BI', 'C#', 'C++'];
ok('niveau lu, sans mot parasite, et le même que celui du moteur du site', () => { for (const [niv, l] of Object.entries(NIV)) for (const m of l) for (const x of OUTILS) {
  const a = m.replace('X', x), f = t(a, 'Accueil'); assert.deepEqual([f.missing, f.bonus], [niv === 'exige' ? [x] : [], niv === 'plus' ? [x] : []], a);
  const e = profilCible(`Assistant (H/F)\n\nProfil\n- Expérience en facturation exigée\n- ${a}`).exigences.find((y) => y.texte.replace(/\u00a0/g, ' ').includes(x));
  assert.equal(!e ? 'non' : e.facultatif ? 'plus' : e.niveau === 'obligatoire' ? 'exige' : 'demande', niv, 'moteur : ' + a);
} });
const BASE = "Assistant de gestion (H/F)\n\nMissions\n- Suivre les factures des fournisseurs\n- Relancer les clients par téléphone\n\nProfil\n- Maîtrise d'Excel exigée\n- Expérience en facturation\n- Sens de l'organisation", CVS = ['Assistante de gestion, factures, relances clients, Excel', 'Excel, SQL, Power BI, anglais, permis B', 'Cuisinier, plats du jour', ''];
ok('une mention facultative ou non requise ne fait jamais baisser le score ni reculer l\'annonce', () => { for (const cv of CVS) { const s = t(BASE, cv, 'Assistant de gestion'); for (const x of [...OUTILS, 'Anglais', 'Permis B', 'Expérience en comptabilité']) for (const m of [...NIV.plus, ...NIV.non]) {
  const a = BASE + '\n- ' + m.replace('X', x), f = t(a, cv, 'Assistant de gestion'); assert.ok((f.score ?? -1) >= (s.score ?? -1), `${a.slice(-60)} : ${s.score} -> ${f.score}`); assert.deepEqual(f.missing.filter((y) => !s.missing.includes(y)), [], a.slice(-60));
  assert.equal(rankOffers(cv, [{ id: 'avec', title: 'Assistant de gestion', text: a }, { id: 'sans', title: 'Assistant de gestion', text: BASE }])[0].id, 'avec', a.slice(-60)); } } });
ok('compétences de la fiche : « (souhaité) » ne retire rien, « (exigé) » compte', () => { const f = (skills) => jobFit('Accueil', { title: 'Hôte de caisse', text: 'Accueil des clients', skills }); assert.ok(f(['Tenue de caisse (exigé)']).missing.includes('Tenue de caisse')); const s = f(['Tenue de caisse (souhaité)']); assert.equal(s.score, f([]).score); assert.ok(s.bonus.includes('Tenue de caisse')); });
ok('libellés structurés : même lecture que le texte libre', () => { for (const [skills, score, common, missing, bonus] of [
  [['SQL', 'VBA apprécié'], 100, ['SQL'], [], ['VBA']], [['SQL', 'VBA'], 50, ['SQL'], ['VBA'], []], [['SQL', 'VBA non requis'], 100, ['SQL'], [], []], [['SQL indispensable', 'C# apprécié'], 100, ['SQL'], [], ['C#']],
  [['SQL', 'Mise en rayon appréciée'], 100, ['SQL'], [], ['Mise en rayon']], [['SQL requis, VBA apprécié'], 100, ['SQL'], [], ['VBA']], [[{ libelle: 'SQL', exigence: 'E' }, { libelle: 'VBA', exigence: 'S' }], 100, ['SQL'], [], ['VBA']],
]) { const f = jobFit('SQL', { title: '', text: '', skills }); assert.deepEqual([f.score, f.common, f.missing, f.bonus], [score, common, missing, bonus], JSON.stringify(skills)); }
  assert.deepEqual(libellesDe(['SQL', 'VBA apprécié', { libelle: 'Excel', exigence: 'S' }]), ['SQL', 'VBA apprécié', 'Excel (souhaité)']); });
/* ---------- la saisie de la recherche, contrôlée avant l'envoi ---------- */
const { codeDepartement, corseAPreciser, metiersEcrits, METIERS_MAX } = await import('../app/shared/recherche.mjs');
ok('départements reconnus', () => { for (const [s, c] of [['', ''], ['  ', ''], ['54', '54'], ['54000', '54'], ['54 000', '54'], ['1', '01'], ['01', '01'], ['95', '95'], ['2a', '2A'], ['2B', '2B'], ['20000', '2A'], ['20137', '2A'], ['20200', '2B'], ['20600', '2B'], ['971', '971'], ['97400', '974'], ['97600', '976'], ['98800', '988']]) assert.equal(codeDepartement(s), c, s); });
ok('codes inconnus refusés', () => { for (const s of ['99', '00', '0', '20', '96', '97', '98', '970', '979', '540', '5400', '99000', '00000', '96000', '20500', '97000', 'abc', '2C', '54a', '-1', '5.4', '٥٤']) assert.equal(codeDepartement(s), null, s); });
ok('Corse : 2A ou 2B demandé seulement quand on ne peut pas le savoir', () => { for (const s of ['20', ' 20 ', '20303', '20 500']) assert.equal(corseAPreciser(s), true, s); for (const s of ['2A', '2b', '20000', '20200', '2', '200', '2000', '99', '99000', '', '54']) assert.equal(corseAPreciser(s), false, s); });
ok('101 départements', () => { const l = [...Array(1000).keys()].flatMap((i) => (i < 100 ? [String(i).padStart(2, '0')] : [String(i)])).concat('2A', '2B').filter((s) => codeDepartement(s) === s); assert.equal(l.filter((s) => !['975', '977', '978', '986', '987', '988'].includes(s)).length, 101); });
ok('métiers : aucun retiré en silence', () => { assert.deepEqual(metiersEcrits(' vendeur, caissier ,, Vendeur,livreur '), ['vendeur', 'caissier', 'livreur']); assert.equal(metiersEcrits('vendeur, caissier, livreur, cuisinier').length, METIERS_MAX + 1); assert.deepEqual(metiersEcrits(' , '), []); });
console.log(`${n} essais passés, ${ko} en échec`.replace(/^\d+/, n - ko)); process.exit(ko ? 1 : 0);
