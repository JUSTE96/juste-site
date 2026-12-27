// Ce que voit une personne selon la dernière collecte : node test-moteur/offres-navigateur.mjs [dossier du site] [dossier de la collecte]
// Chromium par Playwright (déjà installé), téléphone 390 px et ordinateur 1280 px, un seul onglet par scène. Les publications viennent
// du vrai script sur données factices (collecte-banc.mjs) ; GitHub est simulé et toute autre requête est coupée et comptée.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { banc } from './collecte-banc.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ICI = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.resolve(process.argv[2] || ICI), COLLECTE = path.resolve(process.argv[3] || SITE);
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json' };
const FICHES = { K1306: 'accompagnant-educatif-et-social', M1101: 'acheteur' }, NOMS = { K1306: 'Accompagnant éducatif et social', M1101: 'Acheteur' };
const ilYa = (h) => new Date(Date.now() - h * 36e5).toISOString();

/** Joue une suite de collectes [scénario, âge en heures] et rend la publication après chacune. */
function publications(...passages) {
  const b = banc(COLLECTE), l = [];
  try { for (const [sc, h] of passages) { b.passage(sc, ilYa(h)); l.push(b.publication() || {}); } } finally { b.fin(); }
  return l;
}
const A = { K1306: ['A', 2], M1101: ['A', 3] };
const P = {
  echecK: publications([A, 7], [{ K1306: 503, M1101: ['B', 1] }, 0.5], [{ K1306: ['C', 1], M1101: ['C', 2] }, 0.1]),
  invalideM: publications([A, 7], [{ K1306: ['B', 1], M1101: 'tronqué' }, 0.5]),
  retard: publications([A, 30], [{ K1306: 503, M1101: ['B', 1] }, 0.5]),
  limite: publications([A, 80], [{ K1306: 503, M1101: ['B', 1] }, 0.5]),
  arret: publications([A, 80]),
  zero: publications([A, 7], [{ K1306: 204, M1101: ['B', 1] }, 0.5]),
  fauxZero: publications([A, 7], [{ K1306: 'sans liste', M1101: ['B', 1] }, 0.5]),
};

const scenes = [], scene = (nom, f) => scenes.push([nom, f]);
const ordres = (nom, f) => { for (const o of [['K1306', 'M1101'], ['M1101', 'K1306']]) scene(`${nom} · ${o.join(' puis ')}`, (x) => f({ ...x, ordre: o })); };
/** Lit les deux fiches dans l'ordre donné et rend { K1306: vue, M1101: vue }. */
const deux = async (x) => { const v = {}; for (const c of x.ordre) v[c] = await x.fiche(c); return v; };

ordres('Deux générations, K1306 en échec à la seconde', async (x) => {
  x.S.pub = P.echecK[0]; let v = await deux(x); x.ok(v.K1306.lots === 'A1 A2' && v.M1101.lots === 'A1 A2 A3', 'première collecte : les deux métiers', `${v.K1306.lots} / ${v.M1101.lots}`);
  x.S.pub = P.echecK[1]; v = await deux(x);
  x.ok(v.K1306.lots === 'A1 A2', 'K1306 garde sa liste', v.K1306.lots || v.K1306.etat); x.ok(/il y a 7 h/.test(v.K1306.source), 'avec sa vraie date', v.K1306.source); x.ok(v.M1101.lots === 'B1' && /moins d'une heure/.test(v.M1101.source), 'M1101 est à jour', `${v.M1101.lots}, ${v.M1101.source}`);
  x.S.pub = P.echecK[2]; await x.avancer(31); v = await deux(x); x.ok(v.K1306.lots === 'C1' && v.M1101.lots === 'C1 C2', 'reprise réussie : les deux à jour', `${v.K1306.lots} / ${v.M1101.lots}`);
});
ordres('M1101 illisible à la seconde collecte', async (x) => { x.S.pub = P.invalideM[1]; const v = await deux(x); x.ok(v.M1101.lots === 'A1 A2 A3' && /il y a 7 h/.test(v.M1101.source), 'M1101 garde sa liste et sa date', `${v.M1101.lots}, ${v.M1101.source}`); x.ok(v.K1306.lots === 'B1', 'K1306 est à jour', v.K1306.lots); });
ordres('Liste reprise depuis 30 heures', async (x) => { x.S.pub = P.retard[1]; const v = await deux(x); x.ok(v.K1306.lots === 'A1 A2' && /Relevé du \d+ \S+ à \d\d:\d\d, les mises à jour suivantes n'ont pas abouti\. Vérifiez/.test(v.K1306.source), 'K1306 : le retard est écrit', v.K1306.source); x.ok(/Mis à jour/.test(v.M1101.source), 'M1101 : pas d\'alerte', v.M1101.source); });
ordres('Limite de 72 heures dépassée pour K1306', async (x) => { x.S.pub = P.limite[1]; const v = await deux(x); x.ok(!v.K1306.lots && /pas disponibles pour le moment/.test(v.K1306.etat) && v.K1306.liens >= 3, 'K1306 : indisponible, liens conservés', v.K1306.etat); x.ok(v.M1101.lots === 'B1', 'M1101 reste visible', v.M1101.lots); });
scene('Collectes arrêtées depuis 80 heures', async (x) => { x.S.pub = P.arret[0]; for (const c of ['K1306', 'M1101']) { const v = await x.fiche(c); x.ok(!v.lots && /pas disponibles pour le moment/.test(v.etat), `${c} : une liste de 80 heures n'est plus montrée`, v.lots || v.etat); } });
ordres('Zéro offre confirmé pour K1306', async (x) => { x.S.pub = P.zero[1]; const v = await deux(x); x.ok(/^Aucune offre ouverte sur France Travail pour ce métier\. Mis à jour il y a moins d'une heure\./.test(v.K1306.etat) && v.K1306.liens >= 3, 'K1306 : zéro est dit, avec sa date', v.K1306.etat); x.ok(v.M1101.lots === 'B1', 'M1101 est à jour', v.M1101.lots); });
scene('Réponse sans liste : ce n\'est pas zéro offre', async (x) => { x.S.pub = P.fauxZero[1]; const v = await x.fiche('K1306'); x.ok(v.lots === 'A1 A2', 'K1306 garde sa liste', v.lots || v.etat); });
ordres('404 isolé sur K1306', async (x) => { x.S.pub = P.echecK[1]; x.S.statut.K1306 = 404; const v = await deux(x); x.ok(!v.K1306.lots && /pas disponibles/.test(v.K1306.etat), 'K1306 : indisponible', v.K1306.etat); x.ok(v.M1101.lots === 'B1', 'M1101 visible', v.M1101.lots); const n = x.S.appels.length; await x.fiche('K1306'); x.ok(x.S.appels.length === n, 'K1306 non redemandé', x.S.appels.join(' + ')); });
ordres('503 sur K1306, puis retour', async (x) => { x.S.pub = P.echecK[1]; x.S.statut.K1306 = 503; const v = await deux(x); x.ok(!v.K1306.lots && v.M1101.lots === 'B1', 'M1101 visible malgré la panne', `${v.K1306.etat.slice(0, 40)} / ${v.M1101.lots}`); delete x.S.statut.K1306; const r = await x.fiche('K1306'); x.ok(r.lots === 'A1 A2', 'K1306 revient dès la panne finie', r.lots); });
scene('Atelier : repris, à jour, zéro, indisponible', async (x) => {
  x.S.pub = P.retard[1]; await x.p.goto('https://justecv.fr/atelier.html'); await x.p.waitForTimeout(250);
  let t = await x.metier('K1306'); x.ok(/Offre fictive A\.1/.test(t) && /2 offres ouvertes\. Relevé du .* n'ont pas abouti/.test(t), 'K1306 : liste gardée, retard écrit', t); t = await x.metier('M1101'); x.ok(/^1 offre ouverte\. Mis à jour/.test(t), 'M1101 : à jour', t);
  x.S.pub = P.zero[1]; await x.p.reload(); await x.p.waitForTimeout(250); t = await x.metier('K1306'); x.ok(/^Aucune offre ouverte sur France Travail pour ce métier\. Mis à jour/.test(t) && /Coller mon annonce/.test(t), 'zéro offre : dit, avec une suite utile', t);
  x.S.pub = P.limite[1]; await x.p.reload(); await x.p.waitForTimeout(250); t = await x.metier('K1306'); x.ok(/pas disponibles pour le moment/.test(t) && /Coller mon annonce/.test(t), 'indisponible : dit autrement', t);
});

for (const [nom, casser] of Object.entries({
  '503': (S) => { S.statut.K1306 = 503; }, 'coupure': (S) => { S.statut.K1306 = 'coupure'; },
  'JSON illisible': (S) => { S.pub = { ...S.pub, 'K1306.json': JSON.stringify(S.pub['K1306.json']).slice(0, 300) }; },
  'fichier d\'Acheteur': (S) => { S.pub = { ...S.pub, 'K1306.json': S.pub['M1101.json'] }; },
  'zéro offre sur 9': (S) => { S.pub = { ...S.pub, 'K1306.json': { ...S.pub['K1306.json'], total: 9, offres: [] } }; },
  'deux offres sur 9': (S) => { S.pub = { ...S.pub, 'K1306.json': { ...S.pub['K1306.json'], total: 9 } }; },
})) scene(`Atelier jamais rechargé · ${nom}, puis fichier valide`, async (x) => {
  x.S.pub = P.echecK[0]; casser(x.S); await x.p.goto('https://justecv.fr/atelier.html'); await x.p.waitForTimeout(250); await x.p.evaluate(() => { window.memePage = true; });
  let t = await x.metier('K1306'); x.ok(/pas disponibles pour le moment/.test(t) && !/Offre fictive/.test(t), 'K1306 : indisponible, aucune offre d\'un autre métier', t);
  t = await x.metier('M1101'); x.ok(/^3 offres ouvertes/.test(t), 'M1101 : visible', t);
  x.S.pub = P.echecK[0]; delete x.S.statut.K1306; const n = x.S.appels.length; t = await x.metier('K1306');
  x.ok(/^2 offres ouvertes/.test(t), 'K1306 choisi à nouveau : les offres arrivent', t); await x.metier('K1306'); x.ok(x.S.appels.length === n + 1 && await x.p.evaluate(() => window.memePage), 'un seul nouvel appel, sans rechargement', x.S.appels.join(' + '));
});
ordres('Fichier d\'Acheteur reçu pour K1306', async (x) => { x.S.pub = { ...P.echecK[0], 'K1306.json': P.echecK[0]['M1101.json'] }; const v = await deux(x); x.ok(!v.K1306.lots && /pas disponibles/.test(v.K1306.etat), 'K1306 ne montre pas les offres d\'Acheteur', v.K1306.lots || v.K1306.etat); x.ok(v.M1101.lots === 'A1 A2 A3', 'M1101 visible', v.M1101.lots); });

async function jouer(nav, L, [nom, f]) {
  const sortie = [`\n# ${nom}`], bilan = { ko: 0, sortie }, ok = (c, m, d = '') => { sortie.push(`${c ? 'ok ' : 'KO '} ${m} | ${String(d).replace(/\s+/g, ' ').slice(0, 170)}`); if (!c) bilan.ko++; };
  const c = await nav.newContext({ viewport: { width: L, height: 900 }, isMobile: L < 500, hasTouch: L < 500, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' });
  const S = { pub: {}, statut: {}, appels: [], dehors: 0, erreurs: [] };
  await c.route('**/*', async (r) => {
    const u = new URL(r.request().url()), f = path.basename(u.pathname);
    if (u.hostname === 'raw.githubusercontent.com') { const q = f.replace('.json', ''), v = S.pub[f]; S.appels.push(q); const statut = S.statut[q] || (v ? 200 : 404); if (statut === 'coupure') return r.abort(); return r.fulfill({ status: statut, headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: statut !== 200 ? String(statut) : typeof v === 'string' ? v : JSON.stringify(v) }); }
    if (u.origin !== 'https://justecv.fr') { S.dehors++; return r.abort(); }
    const d = path.join(SITE, decodeURIComponent(u.pathname)); return existsSync(d) ? r.fulfill({ body: readFileSync(d), contentType: TYPES[d.split('.').pop()] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
  });
  await c.addInitScript(() => { const d = Date.now.bind(Date); Date.now = () => d() + Number(localStorage.getItem('essai.avance') || 0); });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => { if (!/Transition was/.test(e.message)) S.erreurs.push(e.message); });
  const texte = async (s) => (await p.locator(s).count() ? (await p.locator(s).first().textContent()).replace(/\s+/g, ' ').trim() : '');
  const x = { p, S, ok,
    fiche: async (code) => { await p.goto(`https://justecv.fr/metiers/${FICHES[code]}.html`); await p.waitForFunction(() => document.querySelector('.offre, .coller-offre')); await p.waitForTimeout(60);
      return { lots: (await p.$$eval('.offre strong', (l) => l.map((e) => e.textContent.replace('Offre fictive ', '').replace('.', '')))).join(' '), etat: await texte('[data-etat]'), source: await texte('.offres-liste .src'), liens: await p.locator('.liens-direct a').count() }; },
    metier: async (code) => { await p.fill('#metier-direct', ''); await p.waitForTimeout(280); await p.fill('#metier-direct', NOMS[code]); await p.waitForFunction(() => document.querySelector('#offres-direct .offres-mini, #coller-offre')); return texte('#offres-direct'); },
    avancer: (min) => p.evaluate((m) => localStorage.setItem('essai.avance', Number(localStorage.getItem('essai.avance') || 0) + m * 6e4), min) };
  try { await f(x); } catch (e) { ok(false, 'scène interrompue', e.message.split('\n')[0]); }
  ok(!S.dehors && !S.erreurs.length, 'aucune requête extérieure, aucune erreur de page', `${S.dehors} ${S.erreurs.join(' ; ')}`);
  await c.close(); return bilan;
}
const nav = await chromium.launch(); let total = 0;
for (const L of [390, 1280]) {
  const res = []; let i = 0;
  await Promise.all([1, 2, 3].map(async () => { while (i < scenes.length) { const k = i++; res[k] = await jouer(nav, L, scenes[k]); } }));
  const ko = res.reduce((s, r) => s + r.ko, 0); total += ko;
  console.log(`\n=== ${L} px${res.map((r) => r.sortie.join('\n')).join('\n')}\n\n${L} px : ${res.reduce((s, r) => s + r.sortie.filter((l) => l.startsWith('ok')).length, 0)} ok, ${ko} KO`);
}
await nav.close(); process.exit(total ? 1 : 0);
