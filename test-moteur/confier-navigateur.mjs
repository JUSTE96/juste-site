// Le CV confié d'une page à l'autre : c'est toujours le dernier qui part, ou rien. Données fictives, réseau simulé, aucune requête sortie.
// Usage : node test-moteur/confier-navigateur.mjs <dossier du site> <largeurs, ex. 320,390,1280> [mot d'une scène]
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = path.resolve(process.argv[2] || '.'), LARGEURS = (process.argv[3] || '390').split(','), FILTRE = process.argv[4] || '';
const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/json' };
const CHEZ = { Alpha: 'Ormeau', Beta: 'Tilleul' }, tel = { Alpha: '06 01 01 01 01', Beta: '06 02 02 02 02' };
const cv = (n, nom = true) => `${nom ? `${n} Exemple\n${n.toLowerCase()}@exemple.invalid, ${tel[n] || '06 03 03 03 03'}\n` : ''}Expériences professionnelles\n2021 - 2025 : Assistante de gestion, Entreprise ${CHEZ[n]}, Tours\n- Factures, relances des clients, tableaux de suivi, travail en équipe de six\nFormation\n2020 : BTS gestion de la PME, Lycée fictif, Tours\nCompétences\nExcel, Word, anglais B1`;
const OFFRE = 'Assistant de gestion (H/F)\nEntreprise fictive, Tours\n\nMissions\n- Suivre les factures et relancer les clients\n- Tenir les tableaux de suivi\n\nProfil\n- Maîtrise d\'Excel exigée\n- Anglais courant exigé\n- Expérience de deux ans en gestion exigée';
const lien = 'https://justecv.fr/app/#job=' + encodeURIComponent(JSON.stringify({ v: 1, title: 'Assistant de gestion', company: '', location: '', url: '', host: '', text: OFFRE }));
const profil = (n, plus = {}) => ({ name: `${n} Exemple`, city: 'Tours', email: `${n.toLowerCase()}@exemple.invalid`, phone: tel[n], cv: cv(n), ...plus });
const resultat = (n) => ({ score: 60, resume_match: `Résultat ${n}`, points_forts: [{ point: 'Suivi', preuve_cv: 'tableaux de suivi' }], ecarts: [], correspondances: [{ competence: 'Excel', exigence: 'obligatoire', statut: 'presente', preuve_cv: `Entreprise ${CHEZ[n]}` }], profil_cible: {}, cv_adapte: { titre: 'Assistante de gestion', experiences: [{ poste: 'Assistante de gestion', entreprise: `Entreprise ${CHEZ[n]}`, periode: '2021 - 2025', puces: ['Factures'] }], formations: [], competences: ['Excel'] }, questions: [{ question: 'Quel volume ?', pourquoi: 'x' }], remaining: 2 });
const nav = await chromium.launch(), scenes = [], scene = (nom, f) => scenes.push([nom, f]); let sorties = 0;

async function jouer(largeur, nom, f) {
  const c = await nav.newContext({ viewport: { width: +largeur, height: 900 }, isMobile: +largeur < 500, hasTouch: +largeur < 500, reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  const x = { envois: [], lettres: [], mode: 'ok', lignes: [], erreurs: [] };
  x.ok = (v, m, d = '') => x.lignes.push([!!v, m, String(d).replace(/\s+/g, ' ').slice(0, 220)]);
  // refus : l'onglet refuse d'écrire (« plein ») ou l'ignore sans rien dire (« muet »), pour une clé.
  await c.addInitScript(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const r = window.refus; if (this === sessionStorage && r && r.cle === k) { if (r.mode === 'muet') return; throw new DOMException('plein', 'QuotaExceededError'); } s.call(this, k, v); }; });
  await c.route('**/*', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.host === 'justecv.alwaysdata.net') {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
      const corps = q.postDataJSON?.() || {};
      if (u.pathname === '/api/analyze') { x.envois.push(corps); if (x.reponse) return r.fulfill({ headers: h, ...x.reponse }); if (x.mode === 'panne') return r.fulfill({ status: 503, headers: h, json: { error: 'Serveur fictif en panne' } }); if (x.attente) await x.attente; return r.fulfill({ headers: h, json: resultat(/Entreprise Tilleul/.test(corps.cv) ? 'Beta' : 'Alpha') }); }
      if (/\/complete$/.test(u.pathname)) { x.reponses = corps.answers; const d = resultat('Alpha'); return r.fulfill({ headers: h, json: { cv: { cv_adapte: d.cv_adapte, questions: d.questions }, second: { retenus: 1, juges: [{}, {}] }, remaining: 1 } }); }
      if (u.pathname === '/api/letter') { x.lettres.push(corps); return r.fulfill({ headers: h, json: { texte: 'Lettre fictive', remaining: 2 } }); }
      return r.fulfill({ headers: h, json: { uid: 'essai', token: 'essai', remaining: 3 } });
    }
    if (u.origin !== 'https://justecv.fr') { sorties++; return r.abort(); }
    const g = path.join(SITE, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    if (u.pathname === '/vide') return r.fulfill({ contentType: 'text/html', body: '<title>vide</title>' });
    try { return r.fulfill({ body: readFileSync(g), contentType: T[g.split('.').pop()] || 'application/octet-stream' }); } catch { return r.fulfill({ status: 404, body: '' }); }
  });
  const p = x.p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', (e) => { if (!/Transition was/.test(e.message)) x.erreurs.push(e.message); });
  await p.goto('https://justecv.fr/vide');
  x.semer = (o) => p.evaluate((l) => { for (const [ou, k, v] of l) window[ou].setItem(k, JSON.stringify(v)); }, Object.entries(o).map(([k, v]) => [/^(larpeur\.(profile|last|deja))$/.test(k) ? 'localStorage' : 'sessionStorage', k, v]));
  x.lire = (k, ou = 'localStorage') => p.evaluate(([a, o]) => JSON.parse(window[o].getItem(a)), [k, ou]);
  x.vue = () => p.evaluate(() => document.body.dataset.view); x.attendreVue = (v) => p.waitForFunction((a) => document.body.dataset.view === a, v);
  x.studio = async (u = lien) => { await p.goto(u); await p.waitForFunction(() => document.body.dataset.view); await p.waitForTimeout(250); };
  x.qui = () => x.envois.map((e) => (/Entreprise Tilleul/.test(e.cv) ? 'Beta' : /Entreprise Ormeau/.test(e.cv) ? 'Alpha' : '?')).join(',') || 'aucun';
  x.large = async () => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); x.ok(d <= 0, 'rien ne déborde de l\'écran', d); };
  try { await f(x); } catch (e) { x.ok(false, 'scène interrompue', e.message); }
  if (x.erreurs.length) x.ok(false, 'erreur dans la page', x.erreurs.join(' / '));
  await c.close(); return { nom, lignes: x.lignes };
}

/* ---------- de l'atelier au studio d'analyse ---------- */
scene('Alpha enregistré, Beta vient de l\'atelier', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.studio();
  x.ok(!x.envois.length && await x.vue() === 'setup', 'rien ne part avant le choix', x.qui()); x.ok((await x.p.inputValue('#cv')).startsWith('Beta'), 'Beta est affiché');
  x.ok(await x.p.inputValue('#name') === 'Beta Exemple' && await x.p.inputValue('#email') === 'beta@exemple.invalid' && await x.p.inputValue('#city') === '', 'pas les coordonnées d\'Alpha', await x.p.inputValue('#name')); await x.large();
  await x.p.click('#save'); await x.attendreVue('result'); x.ok(x.qui() === 'Beta', 'Beta est analysé', x.qui()); x.ok(!/Beta Exemple|beta@|06 02/.test(x.envois[0].cv) && !/Alpha|Ormeau/.test(JSON.stringify(x.envois)), 'sans son nom ni ses coordonnées', x.envois[0].cv.slice(0, 80));
  x.ok((await x.p.textContent('#cv-paper')).includes('Beta Exemple'), 'le CV adapté porte le nom de Beta'); x.ok(!await x.lire('larpeur.cvDraft', 'sessionStorage'), 'le CV confié ne revient pas');
  await x.p.reload(); await x.p.waitForTimeout(250); x.ok(await x.vue() === 'result' && x.envois.length === 1, 'rechargement : le résultat reste, aucune deuxième analyse', x.envois.length);
});
scene('Alpha enregistré, Beta vient de l\'atelier, on garde Alpha', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.studio();
  await x.p.focus('#setup-garder'); await x.p.keyboard.press('Enter'); await x.attendreVue('result'); x.ok(x.qui() === 'Alpha', 'Alpha est analysé, au clavier', x.qui()); x.ok((await x.lire('larpeur.profile')).cv.startsWith('Alpha'), 'Alpha reste enregistré');
});
scene('Rechargement pendant le choix', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.studio(); await x.p.reload(); await x.p.waitForTimeout(300);
  x.ok(await x.vue() === 'setup' && (await x.p.inputValue('#cv')).startsWith('Beta'), 'le choix est toujours là', await x.vue()); await x.p.click('#save'); await x.attendreVue('result'); x.ok(x.qui() === 'Beta', 'l\'offre n\'est pas perdue', x.qui());
});
scene('L\'onglet refuse de garder l\'offre pendant le choix', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.p.addInitScript(() => { window.refus = { cle: 'larpeur.pendingJob', mode: 'plein' }; }); await x.studio(); await x.p.click('#save'); await x.p.waitForTimeout(400);
  x.ok(x.qui() === 'Beta', 'l\'offre part quand même avec Beta', x.qui());
});
scene('Même CV des deux côtés', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Alpha').replace(/\n/g, '\n\n') }); await x.studio(); await x.attendreVue('result'); x.ok(x.qui() === 'Alpha', 'aucune question inutile', x.qui());
});
scene('Même personne, CV retouché', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Alpha') + '\nPermis B' }); await x.studio();
  const dit = await x.p.textContent('#setup-choix-texte'); x.ok(/1 ligne que l'autre n'a pas, «.Permis B.»/.test(dit), 'la différence entre les deux est montrée', dit); x.ok(await x.p.inputValue('#city') === 'Tours' && await x.p.inputValue('#name') === 'Alpha Exemple', 'coordonnées gardées', await x.p.inputValue('#city')); await x.p.click('#save'); await x.attendreVue('result'); x.ok(/Permis B/.test(x.envois[0].cv), 'la version retouchée part');
});
scene('CV sans nom venu de l\'atelier', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta', false) }); await x.studio(); x.ok(await x.p.inputValue('#name') === 'Alpha Exemple', 'coordonnées gardées, à vérifier'); x.ok(!x.envois.length, 'rien n\'est parti', x.qui());
});
scene('Première visite, rien d\'enregistré', async (x) => {
  await x.semer({ 'larpeur.cvDraft': cv('Beta') }); await x.studio(); x.ok(await x.p.isHidden('#setup-choix'), 'pas de choix à faire'); x.ok(await x.p.inputValue('#name') === 'Beta Exemple', 'nom repris du CV, pour le masquer', await x.p.inputValue('#name'));
  await x.p.click('#save'); await x.attendreVue('result'); x.ok(x.qui() === 'Beta' && !/Beta Exemple/.test(x.envois[0].cv), 'Beta part sans son nom', x.envois[0].cv.slice(0, 60));
});
scene('Ancien profil enregistré sans nom', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha', { name: '' }) }); await x.studio(); await x.attendreVue('result'); x.ok(!/Alpha Exemple/.test(x.envois[0].cv) && /Entreprise Ormeau/.test(x.envois[0].cv), 'le nom en tête du CV ne part pas', x.envois[0].cv.slice(0, 60));
});
scene('Arrivée sans offre', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.studio('https://justecv.fr/app/'); x.ok(await x.vue() === 'setup', 'le choix est proposé', await x.vue()); await x.p.click('#setup-garder'); x.ok(await x.vue() === 'home' && !x.envois.length, 'retour à l\'accueil, rien ne part', await x.vue());
});
scene('Offre trop courte et CV différent', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.cvDraft': cv('Beta') }); await x.studio('https://justecv.fr/app/#job=' + encodeURIComponent(JSON.stringify({ v: 1, title: 'x', text: 'Offre courte' }))); await x.p.click('#save'); x.ok(await x.vue() === 'home' && await x.p.inputValue('#paste') === 'Offre courte' && (await x.p.textContent('#paste-status')).length > 20, 'l\'offre et la raison sont affichées', await x.p.textContent('#paste-status'));
});
scene('Partage d\'une offre, sans passer par l\'atelier', async (x) => { await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.attendreVue('result'); x.ok(x.qui() === 'Alpha' && x.envois.length === 1, 'analyse directe, comme avant', x.qui()); });

/* ---------- un résultat garde le CV dont il vient ---------- */
scene('Résultat d\'Alpha relu après le passage à Beta', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.attendreVue('result');
  x.mode = 'panne'; await x.p.goto('https://justecv.fr/vide'); await x.semer({ 'larpeur.cvDraft': cv('Beta') }); await x.studio(lien.replace('Tours', 'Nancy')); await x.p.click('#save'); await x.attendreVue('error'); await x.p.goto('https://justecv.fr/app/'); await x.p.waitForTimeout(200); await x.p.click('#last-result'); await x.attendreVue('result');
  const t = await x.p.textContent('#cv-paper'); x.ok(/Entreprise Ormeau/.test(t) && /Alpha Exemple/.test(t) && !/Beta|Tilleul/.test(t), 'le CV adapté d\'Alpha ne porte pas le nom de Beta', t.slice(0, 90));
  x.ok(/Entreprise Ormeau/.test(await x.p.textContent('#match-cv-text')), 'les passages cités sont ceux d\'Alpha'); await x.p.click('[data-tab="cv"]'); await x.p.click('#write-letter'); await x.p.waitForTimeout(300); x.ok(/Entreprise Ormeau/.test(x.lettres[0]?.cv) && !/Alpha Exemple/.test(x.lettres[0]?.cv), 'la lettre part du CV d\'Alpha', (x.lettres[0]?.cv || '').slice(0, 80));
});
scene('Téléphone ajouté après coup', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha', { phone: '' }) }); await x.studio(); await x.attendreVue('result'); await x.p.click('#go-profile'); await x.p.fill('#phone', '06 09 09 09 09'); await x.p.click('#save'); await x.p.click('#last-result'); await x.attendreVue('result'); x.ok((await x.p.textContent('#cv-paper')).includes('06 09 09 09 09'), 'le dernier résultat a les coordonnées à jour');
});
scene('CV changé pendant l\'analyse', async (x) => {
  let finir; x.attente = new Promise((r) => { finir = r; }); await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.p.click('#go-profile'); await x.p.fill('#cv', cv('Beta')); await x.p.fill('#name', 'Beta Exemple'); await x.p.click('#save'); finir(); await x.p.waitForTimeout(400); await x.p.click('#last-result'); await x.attendreVue('result');
  const t = await x.p.textContent('#cv-paper'); x.ok(/Entreprise Ormeau/.test(t) && /Alpha Exemple/.test(t) && !/Beta|Tilleul/.test(t), 'le résultat reste celui d\'Alpha', t.slice(0, 90));
});
scene('Résultat gardé par l\'ancienne version du site', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha'), 'larpeur.last': { result: resultat('Alpha'), job: { title: 'Essai', text: OFFRE }, at: Date.now() }, 'larpeur.cvDraft': cv('Beta') }); await x.studio('https://justecv.fr/app/'); await x.p.click('#save'); await x.p.click('#last-result'); await x.attendreVue('result');
  const t = await x.p.textContent('#cv-paper'); x.ok(/Alpha Exemple/.test(t) && !/Beta|Tilleul/.test(t), 'il reste au nom d\'Alpha', t.slice(0, 90));
});

scene('Nom et prénom sur deux lignes, champ nom vide', async (x) => {
  await x.semer({ 'larpeur.profile': { ...profil('Alpha'), name: '', cv: `Nom : Durand\nPrénom : Camille\n${cv('Alpha', false)}\nRéférent : camille DURAND` } }); await x.studio(); await x.attendreVue('result'); x.ok(!/durand|camille/i.test(x.envois[0].cv), 'ni le nom ni le prénom ne partent', x.envois[0].cv.slice(0, 80));
});
for (const [autre, dit] of [['Alpha', 'rejoignent le CV enregistré'], ['Beta', 'ne touchent pas au CV de Beta']]) scene(`Réponses à garder, résultat d'Alpha, ${autre} enregistré`, async (x) => {
  await x.semer({ 'larpeur.profile': profil(autre), 'larpeur.last': { result: { ...resultat('Alpha'), analysisId: 'a1', completionsLeft: 2, analysisAt: Date.now() }, job: { title: 'Essai', text: OFFRE }, at: Date.now(), auteur: profil('Alpha') } }); await x.studio('https://justecv.fr/app/'); await x.p.click('#last-result'); await x.p.click('[data-tab="cv"]');
  await x.p.fill('#qa-box textarea[data-qa]', 'Trente dossiers par semaine'); const garder = x.p.locator('#qa-box [data-qa-keep]'); if (!await garder.isChecked()) await garder.check(); await x.p.click('#qa-box [data-qa-submit]'); await x.p.waitForTimeout(400);
  const p = (await x.lire('larpeur.profile')).cv; x.ok(x.reponses?.length === 1, 'la réponse part', x.reponses); x.ok(/Trente dossiers/.test(p) === (autre === 'Alpha') && p.startsWith(autre), `les réponses ${dit}`, p.slice(-60));
});

/* ---------- atelier, modèles, comparateur : un refus se dit, l'ancien CV ne passe pas ---------- */
const mesurerAtelier = async (x) => { await x.p.goto('https://justecv.fr/atelier.html'); await x.p.fill('#offre', OFFRE); await x.p.click('#assembler'); await x.p.waitForSelector('#etape-cv:not([hidden])'); await x.p.fill('#cv', cv('Beta')); await x.p.click('#mesurer'); await x.p.waitForSelector('#ecart:not([hidden])'); await x.p.waitForTimeout(500); };
scene('Atelier puis studio, de bout en bout', async (x) => { await x.semer({ 'larpeur.profile': profil('Alpha') }); await mesurerAtelier(x); await x.p.click('#complet'); await x.p.waitForURL(/app/); await x.p.waitForTimeout(400); x.ok(!/Alpha/.test(x.qui()), 'Alpha ne part pas à la place', x.qui()); await x.p.click('#save'); await x.attendreVue('result'); x.ok(x.qui() === 'Beta', 'le CV mesuré est celui analysé', x.qui()); });
for (const mode of ['plein', 'muet']) scene(`Atelier : transmission refusée (${mode}), on continue`, async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha') }); await mesurerAtelier(x); await x.p.evaluate((m) => { window.refus = { cle: 'larpeur.cvDraft', mode: m }; }, mode); await x.p.click('#complet'); await x.p.waitForTimeout(300); x.ok(!/app/.test(x.p.url()), 'on reste sur l\'atelier', x.p.url());
  await x.p.getByRole('button', { name: 'Continuer et coller' }).click(); await x.p.waitForURL(/app/); await x.p.waitForTimeout(400); x.ok(!x.envois.length && await x.vue() === 'setup', 'le studio attend le CV collé', x.qui()); x.ok(!/coller/.test(x.p.url()), 'l\'adresse redevient propre', x.p.url());
  await x.p.fill('#cv', cv('Beta')); await x.p.fill('#name', 'Beta Exemple'); await x.p.click('#save'); await x.attendreVue('result'); x.ok(x.qui() === 'Beta', 'Beta est analysé', x.qui());
});
const modele = async (x) => { await x.semer({ 'juste.atelier': { offre: OFFRE, cv: cv('Beta'), annonce: { cle: 'x', entreprise: 'Entreprise fictive', lien: '' } } }); await x.p.goto('https://justecv.fr/modeles.html'); await x.p.waitForFunction(() => !document.getElementById('modele-mesurer').hidden); await x.p.evaluate((a) => sessionStorage.setItem('juste.atelier', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('juste.atelier')), cv: a })), cv('Alpha')); };
for (const mode of ['plein', 'muet']) scene(`Modèles : transmission refusée (${mode})`, async (x) => {
  await modele(x); await x.p.evaluate((m) => { window.refus = { cle: 'juste.atelier', mode: m }; }, mode); await x.p.click('#modele-mesurer'); await x.p.waitForTimeout(400); x.ok(/modeles/.test(x.p.url()), 'l\'atelier ne s\'ouvre pas avec l\'ancien CV', x.p.url()); x.ok(/refusé/.test(await x.p.textContent('#modele-mesurer-dit')), 'c\'est dit'); await x.large();
  await x.p.click('[data-geste="copier"]'); await x.p.waitForTimeout(150); x.ok(/Entreprise Tilleul/.test(await x.p.evaluate(() => navigator.clipboard.readText())), 'le texte du CV se copie'); await x.p.evaluate(() => { window.refus = null; }); await x.p.focus('[data-geste="encore"]'); await x.p.keyboard.press('Enter'); await x.p.waitForURL(/atelier/); await x.p.waitForTimeout(300); x.ok(/Entreprise Tilleul/.test(await x.p.inputValue('#cv')), 'nouvel essai au clavier : Beta arrive');
});
scene('Modèles : passage normal', async (x) => { await modele(x); await x.p.click('#modele-mesurer'); await x.p.waitForURL(/atelier/); await x.p.waitForTimeout(400); x.ok(/Entreprise Tilleul/.test(await x.p.inputValue('#cv')) && (await x.p.inputValue('#offre')) === OFFRE, 'CV et offre en place'); x.ok((await x.lire('juste.atelier', 'sessionStorage')).annonce?.entreprise === 'Entreprise fictive', 'le nom de l\'entreprise suit l\'offre'); });
const comparateur = async (x, texte = cv('Beta')) => { x.p.on('dialog', (d) => d.accept()); await x.semer({ 'juste.atelier': { offre: '', cv: cv('Alpha') }, 'juste.comparer': { cv: texte, offres: [{ id: 'a1', texte: OFFRE, entreprise: 'Entreprise fictive', lien: '' }], non: [], dits: [], brouillon: {} } }); await x.p.goto('https://justecv.fr/comparer.html'); await x.p.waitForSelector('[data-geste="atelier"]'); };
for (const mode of ['plein', 'muet']) scene(`Comparateur : transmission refusée (${mode})`, async (x) => { await comparateur(x); await x.p.evaluate((m) => { window.refus = { cle: 'juste.atelier', mode: m }; }, mode); await x.p.click('[data-geste="atelier"]'); await x.p.waitForTimeout(400); x.ok(/comparer/.test(x.p.url()), 'l\'atelier ne s\'ouvre pas avec l\'ancien CV', x.p.url()); x.ok(/refusé|bloqué/.test(await x.p.textContent('.offre-dit').catch(() => '')), 'c\'est dit'); });
scene('Comparateur : emoji à la limite', async (x) => { const t = cv('Beta') + '\n'; await comparateur(x, t + 'a'.repeat(29999 - t.length) + '😀 fin'); await x.p.click('[data-geste="atelier"]'); await x.p.waitForURL(/atelier/); await x.p.waitForTimeout(300); const v = await x.p.evaluate(() => { const t = document.getElementById('cv').value; return [t.length, t.charCodeAt(t.length - 1).toString(16)]; }); x.ok(v[0] >= 29999 && !/^d[89ab]/.test(v[1]), 'l\'emoji n\'est pas coupé en deux', v); });

/* ---------- « Retirer ce CV » ---------- */
scene('Retour dans l\'atelier avec un CV', async (x) => {
  await x.semer({ 'juste.atelier': { offre: OFFRE, cv: cv('Beta') } }); await x.p.goto('https://justecv.fr/atelier.html'); await x.p.waitForTimeout(400); x.ok(await x.p.isVisible('#retirer-cv'), 'le retrait est proposé'); await x.large();
  await x.p.click('#retirer-cv', { timeout: 1500 }); x.ok(/CV retiré/.test(await x.p.textContent('#note-accueil-texte')) && await x.p.isVisible('#note-accueil'), 'le retrait est annoncé'); await x.p.reload(); await x.p.waitForTimeout(400); x.ok(await x.p.inputValue('#cv') === '' && await x.p.inputValue('#offre') === OFFRE, 'le CV ne revient pas, l\'offre reste'); x.ok(await x.p.isHidden('#note-accueil'), 'plus rien à retirer');
});
scene('CV vidé à la main', async (x) => { await x.semer({ 'juste.atelier': { offre: OFFRE, cv: cv('Beta') } }); await x.p.goto('https://justecv.fr/atelier.html'); await x.p.waitForTimeout(400); await x.p.click('#assembler'); await x.p.waitForSelector('#etape-cv:not([hidden])'); x.ok(await x.p.isVisible('#note-accueil'), 'la note est là'); await x.p.fill('#cv', ''); x.ok(await x.p.isHidden('#note-accueil'), 'puis elle disparaît'); });

/* ---------- finitions : panne, curseur, écran ---------- */
const actif = (x) => x.p.evaluate(() => { const a = document.activeElement; return a === document.body ? 'perdu' : (a.id || a.textContent.trim().slice(0, 40)); });
const visible = (x, q) => x.p.locator(q).isVisible();
scene('Panne du serveur, puis Réessayer', async (x) => {
  x.mode = 'panne'; await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.attendreVue('error');
  x.ok(await visible(x, '#err-encore'), 'un bouton Réessayer est proposé');
  x.ok((await x.p.locator('#v-error .btn-primary:visible').count()) === 1, 'un seul bouton plein');
  x.mode = 'ok'; await x.p.click('#err-encore'); await x.attendreVue('result');
  x.ok(x.envois.length === 2 && JSON.stringify(x.envois[0]) === JSON.stringify(x.envois[1]), 'la même offre et le même CV repartent, une seule fois', x.envois.length);
  x.ok((await actif(x)) === 'score-label', 'le curseur est sur le verdict', await actif(x)); await x.large();
});
scene('Deux pannes de suite', async (x) => {
  x.mode = 'panne'; await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.attendreVue('error');
  await x.p.locator('#err-encore').dblclick(); await x.p.waitForTimeout(400); await x.attendreVue('error');
  x.ok(x.envois.length === 2, 'un double appui ne part qu\'une fois', x.envois.length); x.ok(await visible(x, '#err-encore'), 'Réessayer reste proposé');
});
scene('Quota fini puis offre refusée : pas de Réessayer', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha') });
  for (const [status, json, dit] of [[429, { error: 'Quota', code: 'quota_exhausted', remaining: 0 }, 'quota fini'], [400, { error: 'Offre refusée', code: 'job_invalid' }, 'offre refusée']]) {
    x.reponse = { status, json }; await x.p.goto('https://justecv.fr/vide'); await x.studio(); await x.attendreVue('error');
    x.ok(!(await visible(x, '#err-encore')) && (await x.p.locator('#v-error .btn-primary:visible').textContent()) === 'Revenir à l\'accueil', `${dit} : retour à l'accueil seulement`);
  }
  x.reponse = { status: 429, json: { error: 'Trop de demandes', code: 'rate_limited' } }; await x.p.goto('https://justecv.fr/vide'); await x.studio(); await x.attendreVue('error'); x.ok(await visible(x, '#err-encore'), 'trop de demandes : Réessayer proposé');
});
scene('Le curseur suit l\'écran', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio('https://justecv.fr/app/');
  x.ok((await actif(x)) === 'perdu', 'à l\'arrivée, rien n\'est déplacé', await actif(x));
  for (const [geste, titre] of [['#v-home [data-go="guide"]', /Le bouton/], ['#v-guide [data-go="home"]', /Analysez une offre/], ['#v-home [data-mode="cv"]', /Des offres/], ['#v-jobs [data-go="home"]', /Analysez une offre/]]) {
    await x.p.locator(geste).first().focus(); await x.p.keyboard.press('Enter'); await x.p.waitForTimeout(150);
    x.ok(titre.test(await actif(x)), `après ${geste}, le titre du nouvel écran`, await actif(x));
  }
});
scene('Rien ne se voit au travers des barres', async (x) => {
  await x.semer({ 'larpeur.profile': profil('Alpha') }); await x.studio(); await x.attendreVue('result');
  const plein = (q) => x.p.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)).backgroundColor; const m = c.match(/[\d.]+/g); return !/rgba|\//.test(c) || +m.at(-1) === 1; }, q);
  for (const nuit of [false, true]) { await x.p.evaluate((n) => document.documentElement.toggleAttribute('data-nuit', n), nuit); for (const q of ['header.top', '.tabs', '.sticky-bar']) x.ok(await plein(q), `${q} ${nuit ? 'de nuit' : 'de jour'} : fond plein`); }
  await x.p.click('[data-tab="cv"]'); x.ok(await x.p.evaluate(() => [...document.querySelectorAll('.cv-coord')].length === 3 && [...document.querySelectorAll('.cv-coord')].every((e) => e.offsetHeight < 30)), 'le téléphone et l\'e-mail du CV tiennent sur une ligne');
  await x.p.evaluate(() => { document.querySelectorAll('.cv-coord')[1].textContent = 'prenom.nom-compose-tres-long@une-adresse-de-messagerie-longue.exemple.invalid'; }); await x.large(); x.ok(await x.p.evaluate(() => { const f = document.querySelector('#cv-paper'); return f.scrollWidth <= f.clientWidth; }), 'un e-mail très long reste dans la feuille');
  x.ok(!(await x.p.textContent('#cv-paper')).includes('—'), 'pas de tiret long ajouté au CV adapté');
});

/* ---------- lancement : trois scènes à la fois ---------- */
let total = 0;
for (const l of LARGEURS) {
  const liste = scenes.filter(([n]) => n.includes(FILTRE)), faits = []; let k = 0;
  await Promise.all([0, 1, 2].map(async () => { while (k < liste.length) { const i = k++; faits[i] = await jouer(l, ...liste[i]); } }));
  let ok = 0, ko = 0, bonnes = 0;
  for (const s of faits) { console.log(`# ${s.nom}`); for (const [v, m, d] of s.lignes) { console.log(`${v ? 'ok ' : 'KO '} ${m}${v || !d ? '' : ` | ${d}`}`); if (v) ok++; else ko++; } if (s.lignes.every((x) => x[0])) bonnes++; }
  console.log(`${l} px : ${ok} ok, ${ko} KO, ${bonnes} scènes sur ${faits.length}\n`); total += ko;
}
console.log(`requêtes vers un autre site : ${sorties}, toutes arrêtées`); await nav.close(); process.exit(total ? 1 : 0);
