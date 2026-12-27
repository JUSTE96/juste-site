// Lecture des offres du moment, hors navigateur : node test-moteur/offres.mjs (code 1 si un essai échoue). Annonces fictives, aucun réseau.
import assert from 'node:assert/strict';
let corps = {}, appels, reponses, boite, maintenant = 1e12, n = 0, ko = 0, page = 0;
Date.now = () => maintenant;
globalThis.document = { documentElement: { dataset: { offres: 'https://exemple.invalid/' } }, querySelectorAll: () => [] };
globalThis.sessionStorage = { getItem: (k) => boite.get(k) ?? null, setItem: (k, v) => { boite.set(k, String(v)); } };
globalThis.fetch = async (url) => {
  const quoi = url.split('/').pop().replace('.json', ''), statut = reponses[quoi] ?? 200; appels.push(quoi);
  if (statut === 'panne') throw new TypeError('réseau');
  return { status: statut, ok: statut === 200, json: async () => corps[quoi] ?? { code: quoi, total: 1, maj: new Date(maintenant - 36e5).toISOString(), offres: [{ id: 'F1', titre: 'Fictive' }] } };
};
const ouvrir = async () => (await import(`../offres.js?page=${++page}`)).chargerOffres;   // une page neuve, le même onglet
const lire = async (code, page) => { const d = await (page || await ouvrir())(code); await new Promise((r) => setTimeout(r, 0)); return d?.offres.length ?? 0; };
const essai = async (nom, rep, f) => { appels = []; corps = {}; reponses = rep; boite = new Map(); try { await f(); n++; } catch (e) { ko++; console.log('KO', nom, e.message.split('\n').slice(0, 6).join(' ')); } };
const vus = (attendu) => assert.equal(appels.join(' '), attendu);

await essai('un métier absent ne masque pas les autres', { K1306: 404 }, async () => { assert.equal(await lire('K1306'), 0); assert.equal(await lire('M1101'), 1); assert.equal(await lire('K1306'), 0); vus('K1306 index M1101'); });
await essai('ordre inverse', { K1306: 404 }, async () => { assert.equal(await lire('M1101'), 1); assert.equal(await lire('K1306'), 0); assert.equal(await lire('M1101'), 1); vus('M1101 K1306 M1101'); });
await essai('plusieurs absents : la liste n\'est lue qu\'une fois', { K1306: 404, M1607: 404 }, async () => { await lire('K1306'); await lire('M1607'); await lire('K1306'); await lire('M1607'); vus('K1306 index M1607'); });
await essai('rien de publié : deux appels, puis plus aucun', { index: 404, K1306: 404, M1101: 404, M1607: 404 }, async () => { for (const c of ['K1306', 'M1101', 'M1607', 'K1306']) assert.equal(await lire(c), 0); vus('K1306 index'); });
await essai('les constats expirent après une demi-heure', { index: 404, K1306: 404 }, async () => { await lire('K1306'); maintenant += 29 * 6e4; assert.equal(await lire('M1101'), 0); reponses = {}; maintenant += 2 * 6e4; assert.equal(await lire('M1101'), 1); assert.equal(await lire('K1306'), 1); vus('K1306 index M1101 K1306'); });
for (const s of [500, 503, 429, 'panne']) await essai(`panne ${s} : rien n'est retenu`, { K1306: s }, async () => { assert.equal(await lire('K1306'), 0); assert.equal(await lire('M1101'), 1); reponses = {}; assert.equal(await lire('K1306'), 1); vus('K1306 M1101 K1306'); });
for (const s of [503, 'panne']) await essai(`liste illisible (${s}) : les autres métiers restent demandés`, { K1306: 404, index: s }, async () => { await lire('K1306'); assert.equal(await lire('M1101'), 1); await lire('K1306'); vus('K1306 index M1101'); });
await essai('même page : appels partagés, échec non figé', { K1306: 503 }, async () => { const p = await ouvrir(); assert.equal((await Promise.all([p('M1101'), p('M1101')])).filter(Boolean).length, 2); await lire('M1101', p); await lire('K1306', p); reponses = {}; assert.equal(await lire('K1306', p), 1); vus('M1101 K1306 K1306'); });
await essai('ancienne marque globale ignorée', {}, async () => { boite.set('juste.offres.absent', String(maintenant)); assert.equal(await lire('M1101'), 1); });
await essai('code invalide : aucun appel', {}, async () => { for (const c of ['', null, 'index', '../x', 'M110']) assert.equal(await lire(c), 0); vus(''); });
await essai('stockage refusé : la page s\'en souvient seule', { index: 404, K1306: 404, M1101: 404 }, async () => { boite = { get() { throw Error('refusé'); }, set() { throw Error('refusé'); } }; const p = await ouvrir(); await lire('K1306', p); await lire('K1306', p); await lire('M1101', p); vus('K1306 index'); });
const ilyaH = (h) => new Date(maintenant - h * 36e5).toISOString(), une = [{ id: 'F1', titre: 'Fictive' }];
const brut = async (code) => (await ouvrir())(code);
await essai('zéro offre confirmé : rendu avec sa date, et non comme une panne', {}, async () => { corps.K1306 = { code: 'K1306', total: 0, maj: ilyaH(2), offres: [] }; const d = await brut('K1306'); assert.equal(d.offres.length, 0); assert.equal(d.maj, ilyaH(2)); });
await essai('liste vide sans total, ou avec un total : indisponible', {}, async () => { for (const total of [undefined, null, 12]) { corps.K1306 = { code: 'K1306', total, maj: ilyaH(2), offres: [] }; assert.equal(await brut('K1306'), null); } });
await essai('limite de 72 heures, et date obligatoire', {}, async () => { for (const [maj, vu] of [[ilyaH(71), true], [ilyaH(73), false], [undefined, false], ['hier', false]]) { corps.K1306 = { code: 'K1306', total: 1, maj, offres: une }; assert.equal(!!(await brut('K1306')), vu, String(maj)); } });
await essai('le retard se dit à partir de 12 heures', {}, async () => { const { releve } = await import('../offres.js?page=releve'); assert.match(releve({ maj: ilyaH(7), offres: une }), /^Mis à jour il y a 7 h\.$/); assert.match(releve({ maj: ilyaH(30), offres: une }), /^Relevé du .* n'ont pas abouti\. Vérifiez que l'annonce est encore ouverte\.$/); assert.match(releve({ maj: ilyaH(30), offres: [] }), /n'ont pas abouti\.$/); });
console.log(`${n} essais passés, ${ko} en échec`); process.exit(ko ? 1 : 0);
