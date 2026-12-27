// Ce qui est commencé n'est pas perdu : page rechargée, onglet vidé par le téléphone, réponse du serveur qui arrive pendant la saisie.
// Données fictives, serveur simulé, aucune requête sortie. Usage : node test-moteur/reprise-navigateur.mjs <dossier du site> <largeurs, ex. 320,390,1280> [mot d'une scène]
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = path.resolve(process.argv[2] || '.'), LARGEURS = (process.argv[3] || '390').split(','), FILTRE = process.argv[4] || '';
const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/json' };
const CV = 'Alpha Exemple\nalpha@exemple.invalid, 06 01 01 01 01\nExpériences professionnelles\n2021 - 2025 : Assistante de gestion, Entreprise Ormeau, Tours\n- Factures, relances des clients, tableaux de suivi, travail en équipe de six\nFormation\n2020 : BTS gestion de la PME, Lycée fictif, Tours\nCompétences\nExcel, Word, anglais B1';
const offre = (n) => `${n} (H/F)\nEntreprise fictive, Tours\n\nMissions\n- Suivre les factures et relancer les clients\n- Tenir les tableaux de suivi\n\nProfil\n- Maîtrise d'Excel exigée\n- Anglais courant exigé\n- Expérience de deux ans en gestion exigée`;
const OFFRE = offre('Assistant de gestion'), AUTRE = offre('Secrétaire comptable');
const lien = 'https://justecv.fr/app/#job=' + encodeURIComponent(JSON.stringify({ v: 1, title: 'Assistant de gestion', company: '', location: '', url: '', host: '', text: OFFRE })), APP = 'https://justecv.fr/app/', SALLE = 'https://justecv.fr/entretien.html';
const profil = { name: 'Alpha Exemple', city: 'Tours', email: 'alpha@exemple.invalid', phone: '06 01 01 01 01', cv: CV };
const Q = ['Combien de factures par mois ?', 'Quel logiciel de gestion ?', 'Quelle taille de clientèle ?'];
const juge = (j, note) => ({ juge: j, note, retenu: note >= 6, raisons: [{ titre: 'Chiffres absents', explication: 'Aucun volume.' }] });
const nav = await chromium.launch(), scenes = [], scene = (nom, f) => scenes.push([nom, f]); let sorties = 0;
const porte = () => { let ouvrir; const p = new Promise((ok) => { ouvrir = ok; }); return { p, ouvrir }; };

async function jouer(largeur, nom, f) {
  const c = await nav.newContext({ viewport: { width: +largeur, height: 900 }, isMobile: +largeur < 500, hasTouch: +largeur < 500, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const x = { envois: [], appels: [], lignes: [], erreurs: [], attend: {}, reponse: null };
  x.ok = (v, m, d = '') => x.lignes.push([!!v, m, String(d).replace(/\s+/g, ' ').slice(0, 260)]);
  await c.addInitScript(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === sessionStorage && localStorage.getItem('essai.refus') === k) throw new DOMException('plein', 'QuotaExceededError'); return s.call(this, k, v); }; });
  await c.route('**/*', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.host === 'justecv.alwaysdata.net') {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }).catch(() => {});
      const quoi = u.pathname.split('/').pop(), rendre = async (json, o = {}) => { if (x.attend[quoi]) await x.attend[quoi].p; return r.fulfill({ headers: h, json, ...o }).catch(() => {}); };
      x.appels.push(quoi);
      if (quoi === 'analyze') { x.envois.push(q.postDataJSON()); if (x.reponse === 'coupé') return r.abort().catch(() => {}); if (x.reponse) return rendre(x.reponse.json, { status: x.reponse.status }); return rendre({ score: 60, resume_match: 'Résultat fictif', points_forts: [{ point: 'Suivi', preuve_cv: 'tableaux de suivi' }], ecarts: [], correspondances: [{ competence: 'Excel', exigence: 'obligatoire', statut: 'presente', preuve_cv: 'Excel' }], profil_cible: {}, cvPending: 'essai1', remaining: 2 }); }
      if (quoi === 'cv') return rendre({ cv_adapte: { titre: 'Assistante de gestion', experiences: [{ poste: 'Assistante de gestion', entreprise: 'Entreprise Ormeau', periode: '2021 - 2025', puces: ['Factures'] }], competences: ['Excel'] }, questions: Q.map((question) => ({ question })) });
      if (quoi === 'jury') return rendre({ juges: [juge('ats', 7), juge('recruteur', 4)], retenus: 1 });
      if (quoi === 'second') return rendre({ juges: [juge('ats', 8), juge('recruteur', 6)], retenus: 2, potentiel: 2, questions_cles: [2] });
      if (quoi === 'complete') { x.recues = q.postDataJSON().answers; if (x.panne) return rendre({ error: 'Panne fictive' }, { status: 502 }); return rendre({ cv: { cv_adapte: { titre: 'Assistante de gestion', competences: ['Excel'] }, questions: Q.slice(1).map((question) => ({ question })) }, second: { juges: [juge('ats', 8), juge('recruteur', 6)], retenus: 2 }, remaining: 1 }); }
      return rendre({ uid: 'essai', token: 'essai', remaining: 3 });
    }
    if (u.origin !== 'https://justecv.fr') { sorties++; return r.abort(); }
    if (u.pathname === '/vide') return r.fulfill({ contentType: 'text/html', body: '<title>vide</title>' });
    const g = path.join(SITE, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    try { return r.fulfill({ body: readFileSync(g), contentType: T[g.split('.').pop()] || 'application/octet-stream' }); } catch { return r.fulfill({ status: 404, body: '' }); }
  });
  const p = x.p = await c.newPage(); p.setDefaultTimeout(4000); p.on('pageerror', (e) => { if (!/Transition was/.test(e.message)) x.erreurs.push(e.message); });
  await p.goto('https://justecv.fr/vide');
  x.semer = (o) => p.evaluate((l) => { for (const [k, v] of l) (/^larpeur\.(profile|last)$/.test(k) ? localStorage : sessionStorage).setItem(k, JSON.stringify(v)); }, Object.entries(o));
  x.vue = (v) => p.waitForFunction((a) => document.body.dataset.view === a, v); x.ou = () => p.evaluate(() => document.body.dataset.view);
  x.aller = async (u) => { await p.goto(u); await p.waitForTimeout(250); }; x.recharger = async () => { await p.reload(); await p.waitForTimeout(350); };
  x.voit = (q) => p.locator(q).first().isVisible(); x.val = (q) => p.locator(q).inputValue();
  x.large = async () => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); x.ok(d <= 0, 'rien ne déborde de l\'écran', d); };
  try { await f(x); } catch (e) { x.ok(false, 'scène interrompue', e.message.replace(/\u001b\[\d+m/g, '')); }
  if (x.erreurs.length) x.ok(false, 'erreur dans la page', x.erreurs.join(' / '));
  for (const g of Object.values(x.attend)) g.ouvrir(); await c.close(); return { nom, lignes: x.lignes };
}

/* ---------- studio : l'analyse ---------- */
const pret = (x) => x.semer({ 'larpeur.profile': profil });
scene('Analyse coupée par un rechargement', async (x) => {
  await pret(x); x.attend.analyze = porte(); await x.aller(lien); await x.vue('loading'); await x.recharger();
  x.ok((await x.ou()) === 'home', 'retour à l\'accueil', await x.ou()); x.ok(await x.voit('#reprise') && /Assistant de gestion/.test(await x.p.textContent('#reprise')), 'l\'offre interrompue est proposée par son nom');
  x.ok(x.envois.length === 1, 'rien ne repart sans un geste', x.envois.length); await x.large();
  x.attend.analyze.ouvrir(); await x.p.click('#reprise-oui'); await x.vue('result');
  x.ok(x.envois.length === 2 && JSON.stringify(x.envois[0]) === JSON.stringify(x.envois[1]), 'la même offre et le même CV repartent', x.envois.length);
  await x.p.click('#v-result [data-go="home"]'); x.ok(!(await x.voit('#reprise')), 'une fois finie, elle n\'est plus proposée');
});
scene('Analyse coupée, puis oubliée', async (x) => {
  await pret(x); x.attend.analyze = porte(); await x.aller(lien); await x.vue('loading'); await x.recharger(); await x.p.click('#reprise-non');
  x.ok(!(await x.voit('#reprise')), 'la proposition disparaît'); await x.recharger(); x.ok(!(await x.voit('#reprise')) && x.envois.length === 1, 'et ne revient pas');
});
scene('Réseau coupé, retour à l\'accueil', async (x) => {
  await pret(x); x.reponse = 'coupé'; await x.aller(lien); await x.vue('error'); await x.p.click('#err-accueil'); x.ok(await x.voit('#reprise'), 'l\'offre reste à portée'); await x.recharger(); x.ok(await x.voit('#reprise'), 'aussi après un rechargement');
});
scene('Quota fini', async (x) => { await pret(x); x.reponse = { status: 429, json: { error: 'Quota', code: 'quota_exhausted', remaining: 0 } }; await x.aller(lien); await x.vue('error'); await x.p.click('#err-accueil'); x.ok(!(await x.p.locator('#reprise:visible').count()), 'aucune reprise proposée'); });
scene('Résultat rechargé', async (x) => {
  await pret(x); await x.aller(lien); await x.vue('result'); await x.p.waitForTimeout(300); await x.recharger();
  x.ok((await x.ou()) === 'result', 'le résultat est toujours à l\'écran', await x.ou()); x.ok(x.envois.length === 1, 'sans nouvelle analyse', x.envois.length);
  await x.aller('https://justecv.fr/vide'); await x.aller(APP); x.ok((await x.ou()) === 'home', 'une nouvelle visite ouvre l\'accueil', await x.ou());
});
scene('Un autre onglet a fait une autre analyse', async (x) => {
  await pret(x); await x.aller(lien); await x.vue('result'); await x.p.waitForTimeout(300); await x.p.evaluate(() => { const l = JSON.parse(localStorage.getItem('larpeur.last')); l.job.title = 'Autre offre'; l.result.analysisId = 'autre'; localStorage.setItem('larpeur.last', JSON.stringify(l)); });
  await x.recharger(); x.ok((await x.ou()) === 'home' && await x.voit('#last-result'), 'son résultat ne prend pas la place de celui-ci', await x.ou());
});
scene('Résultat rechargé avant que le CV adapté soit prêt', async (x) => {
  await pret(x); x.attend = { cv: porte(), jury: porte(), second: porte() }; await x.aller(lien); await x.vue('result'); await x.recharger(); if ((await x.ou()) === 'home') await x.p.click('#last-result');
  for (const g of Object.values(x.attend)) g.ouvrir(); await x.p.waitForTimeout(400); await x.p.click('[data-tab="cv"]');
  x.ok(/Entreprise Ormeau/.test(await x.p.textContent('#cv-paper')), 'le CV adapté arrive quand même', await x.p.textContent('#cv-paper')); x.ok(/1\/2|2\/2/.test(await x.p.textContent('#count-jury')), 'le jury aussi', await x.p.textContent('#count-jury')); x.ok(x.envois.length === 1, 'sans nouvelle analyse', x.envois.length);
});
scene('Ancien résultat sans second passage', async (x) => {
  await x.semer({ 'larpeur.profile': profil, 'larpeur.last': { result: { score: 60, points_forts: [], ecarts: [], correspondances: [], profil_cible: {}, cv_adapte: { titre: 'Assistante' }, jury: { juges: [juge('ats', 7)], retenus: 1 }, analysisId: 'vieux', analysisAt: Date.now() - 36e5 }, job: { title: 'Essai', text: OFFRE }, at: Date.now(), auteur: profil } });
  await x.aller(APP); await x.p.click('#last-result'); await x.vue('result'); await x.p.waitForTimeout(200); x.ok(!(await x.p.locator('#tab-jury .pending').count()), 'le jury ne reste pas « en train de relire » sans fin', await x.p.textContent('#tab-jury')); x.ok(!x.appels.includes('second'), 'aucun appel pour une analyse trop ancienne');
});
/* ---------- studio : ce qui est écrit ---------- */
const reponses = async (x) => { await x.vue('result'); await x.p.click('[data-tab="cv"]'); await x.p.waitForSelector('[data-qa="0"]'); };
scene('Réponse en cours de frappe quand le jury revient', async (x) => {
  await pret(x); x.attend.second = porte(); await x.aller(lien); await reponses(x); await x.p.click('[data-qa="1"]'); await x.p.keyboard.type('Un tableur et'); await x.p.uncheck('[data-qa-keep]'); await x.p.focus('[data-qa="1"]');
  x.attend.second.ouvrir(); await x.p.waitForFunction(() => document.querySelector('.qa-badge')); await x.p.keyboard.type(' un logiciel de facturation');
  x.ok((await x.val('[data-qa="1"]')) === 'Un tableur et un logiciel de facturation', 'la phrase continue là où elle en était', await x.val('[data-qa="1"]')); x.ok(!(await x.p.isChecked('[data-qa-keep]')), 'la case décochée le reste'); x.ok(await x.p.evaluate(() => document.querySelector('[data-qa-keep]').getBoundingClientRect().width < 30), 'la case est à côté de son texte');
});
scene('Réponses retrouvées, puis envoyées', async (x) => {
  await pret(x); await x.aller(lien); await reponses(x); await x.p.waitForTimeout(200); await x.p.fill('[data-qa="0"]', 'Environ 40'); await x.p.fill('[data-qa="2"]', 'Une centaine'); await x.recharger(); if ((await x.ou()) === 'home') await x.p.click('#last-result');
  await reponses(x); x.ok((await x.val('[data-qa="0"]')) === 'Environ 40' && (await x.val('[data-qa="2"]')) === 'Une centaine', 'elles reviennent après un rechargement', await x.val('[data-qa="0"]'));
  x.panne = true; await x.p.click('[data-qa-submit]'); await x.p.waitForTimeout(250); x.ok((await x.val('[data-qa="0"]')) === 'Environ 40', 'elles restent si l\'envoi échoue'); x.panne = false; await x.p.click('[data-qa-submit]'); await x.p.waitForTimeout(300);
  x.ok(x.recues?.length === 2, 'les deux partent', x.recues?.length); x.ok((await x.val('[data-qa="0"]')) === '' && (await x.val('[data-qa="1"]')) === '', 'une fois envoyées, les champs sont vides', await x.val('[data-qa="1"]'));
});
scene('Avis d\'un juge ouvert quand le second passage arrive', async (x) => {
  await pret(x); x.attend.second = porte(); await x.aller(lien); await x.vue('result'); await x.p.waitForTimeout(200); await x.p.click('[data-tab="jury"]'); await x.p.locator('.judge summary').nth(1).focus(); await x.p.keyboard.press('Enter');
  x.attend.second.ouvrir(); await x.p.waitForFunction(() => document.querySelector('.j-after')); x.ok(await x.p.evaluate(() => document.querySelectorAll('.judge')[1].open && !document.querySelectorAll('.judge')[0].open), 'l\'avis lu reste ouvert'); x.ok(await x.p.evaluate(() => document.activeElement === document.querySelectorAll('.judge summary')[1]), 'le curseur aussi');
});
scene('Offre collée, page rechargée', async (x) => {
  await pret(x); await x.aller(APP); await x.p.fill('#paste', OFFRE); await x.recharger(); x.ok((await x.val('#paste')) === OFFRE, 'le texte est toujours là', (await x.val('#paste')).length);
  await x.p.click('#analyze-paste'); await x.vue('result'); await x.aller('https://justecv.fr/vide'); await x.aller(APP); x.ok((await x.val('#paste')) === '', 'analysée, elle ne revient plus');
});
scene('CV collé, pas encore enregistré', async (x) => {
  await x.aller(APP); await x.p.fill('#cv', CV); await x.p.fill('#city', 'Tours'); await x.recharger(); x.ok((await x.val('#cv')) === CV && (await x.val('#city')) === 'Tours', 'le CV et la ville sont toujours là', (await x.val('#cv')).length);
  x.ok(/pas encore enregistr/.test(await x.p.textContent('#setup-status')), 'on dit qu\'il n\'est pas enregistré', await x.p.textContent('#setup-status')); await x.p.click('#save'); await x.vue('home'); x.ok(await x.p.evaluate(() => !sessionStorage.getItem('larpeur.brouillon')), 'enregistré, le brouillon est effacé');
});
scene('CV modifié, puis abandonné', async (x) => {
  await pret(x); await x.aller(APP); await x.p.click('#go-profile'); await x.p.fill('#city', 'Blois'); await x.p.click('.brand'); await x.vue('home'); await x.p.click('#go-profile'); x.ok((await x.val('#city')) === 'Tours', 'quitter l\'écran abandonne la modification', await x.val('#city'));
});
/* ---------- entraînement à l'entretien ---------- */
const lancer = async (x, o = OFFRE) => { await x.aller(SALLE); await x.p.fill('#i-offre', o); await x.p.click('#i-form button[type=submit]'); await x.p.waitForSelector('#salle:not([hidden])'); };
const repondre = async (x, note) => { await x.p.click('#q-chrono'); await x.p.waitForTimeout(1700); await x.p.click('#q-fin'); await x.p.waitForSelector('#q-reponse:not([hidden])'); await x.p.fill('#q-notes', note); await x.p.locator('#q-relire input').nth(1).check(); };
const rang = (x) => x.p.textContent('#q-rang');
scene('Entretien rechargé en pleine séance', async (x) => {
  await lancer(x); await x.p.click('#q-suivante'); await repondre(x, 'Citer les 40 factures'); await x.recharger();
  x.ok(await x.voit('#salle') && /Question 2/.test(await rang(x)), 'on reprend à la même question', await rang(x)); x.ok(await x.voit('#q-reponse') && (await x.val('#q-notes')) === 'Citer les 40 factures', 'la note est là'); x.ok(await x.p.locator('#q-relire input').nth(1).isChecked().catch(() => false), 'le point coché aussi');
  x.ok(!/ [:;?!»]|« /.test(await x.p.textContent('#q-texte') + await x.p.textContent('#q-mesure')), 'aucun signe ne passe seul à la ligne'); x.ok(!(await x.voit('#q-son')), 'l\'enregistrement, lui, n\'est jamais gardé'); x.ok(await x.p.evaluate(() => localStorage.length === 0), 'rien hors de l\'onglet'); await x.large();
  while (!/bilan/.test(await x.p.textContent('#q-suivante'))) await x.p.click('#q-suivante'); await x.p.click('#q-suivante'); x.ok(/Citer les 40 factures/.test(await x.p.textContent('#b-liste')), 'le bilan la reprend'); await x.recharger(); x.ok(await x.voit('#bilan'), 'le bilan rechargé reste à l\'écran');
  x.ok(/onglet/.test(await x.p.textContent('#b-garde').catch(() => '')), 'la page dit ce qui est gardé'); await x.p.click('#b-autre'); await x.recharger(); x.ok(!(await x.voit('#salle')) && (await x.val('#i-offre')) === '', '« Préparer un autre poste » efface tout');
});
scene('Entretien : offre collée, pas encore lancée', async (x) => { await x.aller(SALLE); await x.p.fill('#i-offre', OFFRE); await x.p.click('#i-cv-bloc summary'); await x.p.fill('#i-cv', CV); await x.recharger(); x.ok((await x.val('#i-offre')) === OFFRE && (await x.val('#i-cv')) === CV, 'l\'offre et le CV sont toujours là', (await x.val('#i-offre')).length); x.ok(!(await x.voit('#salle')), 'sans lancer la séance'); });
scene('Entretien : aller-retour par l\'atelier', async (x) => {
  await x.semer({ 'juste.atelier': { offre: OFFRE, cv: CV } }); await x.aller(SALLE + '#atelier'); await repondre(x, 'Ma note'); await x.aller('https://justecv.fr/atelier.html'); await x.aller(SALLE + '#atelier'); x.ok((await x.val('#q-notes').catch(() => '')) === 'Ma note', 'même offre : les notes sont là', await x.val('#q-notes').catch(() => ''));
  await x.semer({ 'juste.atelier': { offre: AUTRE, cv: CV } }); await x.aller('https://justecv.fr/vide'); await x.aller(SALLE); x.ok((await x.val('#i-offre')) === AUTRE, 'nouvelle offre dans l\'atelier : c\'est elle qui arrive', (await x.val('#i-offre')).slice(0, 30));
  await x.aller('https://justecv.fr/vide'); await x.aller(SALLE + '#atelier'); x.ok(/Secrétaire comptable/.test(await x.p.textContent('#q-poste')) && (await x.val('#q-notes').catch(() => '')) === '', 'et la séance repart de zéro', await x.p.textContent('#q-poste'));
});
scene('Entretien : l\'onglet refuse de garder', async (x) => { await x.p.evaluate(() => localStorage.setItem('essai.refus', 'juste.entretien')); await lancer(x); await repondre(x, 'Note'); while (!/bilan/.test(await x.p.textContent('#q-suivante'))) await x.p.click('#q-suivante'); await x.p.click('#q-suivante'); x.ok(/Rien n\'est gardé/.test(await x.p.textContent('#bilan')), 'la page ne promet pas ce qu\'elle ne tient pas', (await x.p.textContent('#bilan')).slice(-160)); });

/* ---------- lancement : quatre scènes à la fois ---------- */
let total = 0;
for (const l of LARGEURS) {
  const liste = scenes.filter(([n]) => n.includes(FILTRE)), faits = []; let k = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (k < liste.length) { const i = k++; faits[i] = await jouer(l, ...liste[i]); } }));
  let ok = 0, ko = 0, bonnes = 0;
  for (const s of faits) { console.log(`# ${s.nom}`); for (const [v, m, d] of s.lignes) { console.log(`${v ? 'ok ' : 'KO '} ${m}${v || !d ? '' : ` | ${d}`}`); if (v) ok++; else ko++; } if (s.lignes.every((x) => x[0])) bonnes++; }
  console.log(`${l} px : ${ok} ok, ${ko} KO, ${bonnes} scènes sur ${faits.length}\n`); total += ko;
}
console.log(`requêtes vers un autre site : ${sorties}, toutes arrêtées`); await nav.close(); process.exit(total ? 1 : 0);
