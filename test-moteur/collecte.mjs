// Renouvellement des offres : node test-moteur/collecte.mjs [dossier du site]   (code 1 si un essai échoue)
// Deux collectes successives de K1306 et M1101, avec pannes, réponses invalides et interruptions. Données factices, aucun réseau.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { banc } from './collecte-banc.mjs';

const RACINE = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..'));
const T1 = '2026-12-20T06:17:00.000Z', apres = (h) => new Date(Date.parse(T1) + h * 36e5).toISOString();
let n = 0, ko = 0;
const essai = (nom, f) => { const b = banc(RACINE); try { f(b); n++; console.log('ok ', nom); } catch (e) { ko++; console.log('KO ', nom, '|', e.message.split('\n').filter(Boolean).slice(0, 4).join(' ')); } finally { b.fin(); } };
const lots = (p, code) => (p?.[code + '.json'] ? p[code + '.json'].offres.map((o) => o.id.split('-')[1] + o.id.split('-')[2]).join(' ') || 'zéro' : 'absent');
const etat = (p, code) => p['index.json'].metiers[code]?.etat;
const heure = (p, code) => p[code + '.json'].maj.slice(0, 13);
/** L'index et les fichiers disent la même chose. */
function coherente(p) {
  const { metiers } = p['index.json'], codes = Object.keys(p).filter((f) => f !== 'index.json').map((f) => f.replace('.json', '')).sort();
  assert.deepEqual(Object.keys(metiers).sort(), ['K1306', 'M1101'], 'index incomplet');
  assert.deepEqual(codes, Object.keys(metiers).filter((c) => metiers[c].etat !== 'indisponible').sort(), 'fichiers et index différents');
  for (const c of codes) { assert.equal(metiers[c].total, p[c + '.json'].total); assert.equal(metiers[c].maj, p[c + '.json'].maj); }
}
const premiere = (b) => { const r = b.passage({ K1306: ['A', 2], M1101: ['A', 3] }, T1); assert.ok(r.publie, r.journal); return b.publication(); };

essai('première collecte : les deux métiers sont publiés', (b) => { const p = premiere(b); assert.equal(lots(p, 'K1306'), 'A1 A2'); assert.equal(lots(p, 'M1101'), 'A1 A2 A3'); });
essai('première collecte : index et fichiers cohérents', (b) => { const p = premiere(b); coherente(p); assert.equal(etat(p, 'K1306'), 'a-jour'); });

const PANNES = [503, 429, 400, 'coupure', 'muet', 'html', 'tronqué', 'sans liste', 'total sans offre', 'offres vides', ['T', 3, 9], ['T', 10, 2345]];
for (const [touche, autre, avant] of [['K1306', 'M1101', 'A1 A2'], ['M1101', 'K1306', 'A1 A2 A3']]) for (const panne of PANNES)
  essai(`deuxième collecte : ${touche} en échec (${Array.isArray(panne) ? `${panne[1]} offres reçues sur ${panne[2]}` : panne}), ${autre} se met à jour`, (b) => {
    const p1 = premiere(b), r = b.passage({ [touche]: panne, [autre]: ['B', 1] }, apres(6)); assert.ok(r.publie, r.journal); const p2 = b.publication();
    assert.equal(lots(p2, touche), avant, `${touche} a perdu sa dernière version valide`);
    assert.deepEqual(p2[touche + '.json'], p1[touche + '.json'], 'version gardée à l\'identique, avec sa vraie date');
    assert.equal(lots(p2, autre), 'B1'); assert.equal(heure(p2, autre), apres(6).slice(0, 13));
    coherente(p2); assert.equal(etat(p2, touche), 'repris'); assert.equal(etat(p2, autre), 'a-jour');
  });

essai('trois échecs de suite, puis reprise réussie', (b) => {
  premiere(b);
  for (const h of [6, 12, 18]) { b.passage({ K1306: 503, M1101: ['B' + h, 1] }, apres(h)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'A1 A2'); assert.equal(heure(p, 'K1306'), T1.slice(0, 13), 'la date ne rajeunit pas'); }
  b.passage({ K1306: ['C', 1], M1101: ['C', 1] }, apres(24)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'C1'); assert.equal(heure(p, 'K1306'), apres(24).slice(0, 13)); assert.equal(etat(p, 'K1306'), 'a-jour'); coherente(p);
});
essai('limite de fraîcheur : gardé à 71 h, retiré et dit indisponible à 73 h', (b) => {
  premiere(b); b.passage({ K1306: 503, M1101: ['B', 1] }, apres(71)); assert.equal(lots(b.publication(), 'K1306'), 'A1 A2');
  b.passage({ K1306: 503, M1101: ['C', 1] }, apres(73)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'absent'); assert.equal(etat(p, 'K1306'), 'indisponible'); assert.equal(p['index.json'].fraicheurHeures, 72); coherente(p);
  b.passage({ K1306: ['D', 1], M1101: ['D', 1] }, apres(78)); assert.equal(lots(b.publication(), 'K1306'), 'D1', 'reprise après la limite');
});
essai('limite atteinte pendant la collecte : la publication n\'est pas bloquée pour les autres', (b) => { premiere(b); const r = b.passage({ K1306: 503, M1101: ['B', 1] }, apres(71.95), { publierA: apres(72.2) }); assert.ok(r.publie, r.journal); assert.equal(lots(b.publication(), 'M1101'), 'B1'); });
essai('collecte trop longue : ce qui est lu est publié, le reste est repris', (b) => { premiere(b); const r = b.passage({ K1306: 'lent', M1101: ['B', 1] }, apres(6), { publierA: apres(6.4) }); assert.ok(r.publie, r.journal); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'L1'); assert.equal(lots(p, 'M1101'), 'A1 A2 A3'); assert.equal(etat(p, 'M1101'), 'repris'); coherente(p); });
essai('même limite dans la collecte et sur le site', () => { const h = (f, r) => Number(readFileSync(path.join(RACINE, f), 'utf8').match(r)?.[1]); const a = h('outils/offres-direct.mjs', /FRAICHEUR_H = (\d+)/); assert.ok(a > 0, 'aucune limite'); assert.equal(h('offres.js', /FRAICHEUR = (\d+) \* 36e5/), a); });
essai('zéro offre confirmé (204) remplace l\'ancienne liste', (b) => { premiere(b); b.passage({ K1306: 204, M1101: ['B', 1] }, apres(6)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'zéro'); assert.equal(p['K1306.json'].total, 0); assert.equal(etat(p, 'K1306'), 'a-jour'); coherente(p); });
essai('collecte indisponible sans version précédente : aucun faux zéro', (b) => { b.passage({ K1306: 'sans liste', M1101: ['A', 1] }, T1); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'absent'); assert.equal(etat(p, 'K1306'), 'indisponible'); coherente(p); });
essai('zéro confirmé, puis panne : zéro gardé avec sa date', (b) => { b.passage({ K1306: 204, M1101: ['A', 1] }, T1); b.passage({ K1306: 503, M1101: ['B', 1] }, apres(6)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'zéro'); assert.equal(heure(p, 'K1306'), T1.slice(0, 13)); assert.equal(etat(p, 'K1306'), 'repris'); });
essai('une offre abîmée ne fait pas perdre les bonnes', (b) => { premiere(b); b.passage({ K1306: 'une abîmée', M1101: ['B', 1] }, apres(6)); const p = b.publication(); assert.equal(lots(p, 'K1306'), 'B1'); assert.equal(etat(p, 'K1306'), 'a-jour'); assert.equal(p['K1306.json'].ecartees, 2, 'annonces écartées déclarées'); assert.equal(p['M1101.json'].ecartees, undefined); });
essai('grand métier : 24 offres gardées sur 2345', (b) => { b.passage({ K1306: ['A', 150, 2345], M1101: ['A', 1] }, T1); const p = b.publication(); assert.equal(p['K1306.json'].offres.length, 24); assert.equal(p['K1306.json'].total, 2345); assert.equal(etat(p, 'K1306'), 'a-jour'); });
essai('même taille de lot dans la collecte et sur le site', () => { const v = (f, r) => Number(readFileSync(path.join(RACINE, f), 'utf8').match(r)?.[1]); assert.equal(v('offres.js', /const LOT = (\d+)/), v('outils/offres-direct.mjs', /const GARDEES = (\d+)/)); });
essai('tout échoue : rien n\'est publié, la dernière publication reste', (b) => { premiere(b); const e = b.empreinte(), r = b.passage({ K1306: 503, M1101: 'coupure' }, apres(6)); assert.equal(r.publie, false); assert.equal(b.empreinte(), e); });
essai('identifiants refusés : rien n\'est publié', (b) => { premiere(b); const e = b.empreinte(); const r = b.passage({ jeton: 401 }, apres(6)); assert.ok(r.echec); assert.equal(b.empreinte(), e); });
essai('identifiants absents : arrêt sans erreur, rien n\'est publié', (b) => { const r = b.passage({}, T1, { environnement: { FT_CLIENT_ID: '', FT_CLIENT_SECRET: '' } }); assert.equal(r.echec, ''); assert.equal(r.publie, false); assert.equal(b.publication(), null); });
essai('collecte tuée en route : rien n\'est publié', (b) => { premiere(b); const e = b.empreinte(), r = b.passage({ K1306: ['B', 1], M1101: 'tué' }, apres(6)); assert.ok(r.echec); assert.equal(b.empreinte(), e); });
const ABIMER = {
  'fichier manquant': (d) => rmSync(path.join(d, 'M1101.json')),
  'fichier tronqué': (d) => writeFileSync(path.join(d, 'M1101.json'), readFileSync(path.join(d, 'M1101.json'), 'utf8').slice(0, 200)),
  'fichier d\'un autre relevé': (d) => { const f = path.join(d, 'M1101.json'), v = JSON.parse(readFileSync(f, 'utf8')); writeFileSync(f, JSON.stringify({ ...v, maj: T1 })); },
  'index tronqué': (d) => writeFileSync(path.join(d, 'index.json'), '{"maj":'),
  'index incomplet': (d) => { const f = path.join(d, 'index.json'), v = JSON.parse(readFileSync(f, 'utf8')); delete v.metiers.K1306; writeFileSync(f, JSON.stringify(v)); },
  'fichier inconnu de l\'index': (d) => writeFileSync(path.join(d, 'Z9999.json'), '{}'),
};
for (const [nom, f] of Object.entries(ABIMER)) essai(`dossier incohérent (${nom}) : l'envoi est refusé`, (b) => {
  premiere(b); const e = b.empreinte(), r = b.passage({ K1306: ['B', 1], M1101: ['B', 1] }, apres(6), { avant: { Publier: (t) => f(path.join(t, '_sortie/offres')) } });
  assert.equal(r.publie, false); assert.equal(b.empreinte(), e, 'la publication précédente a été remplacée'); });
essai('dernière publication illisible : arrêt, sans rien effacer', (b) => { premiere(b); const e = b.empreinte(); const r = b.passage({ K1306: 503, M1101: ['B', 1] }, apres(6), { environnement: { DEPOT: 'essai/introuvable' } }); assert.ok(r.echec); assert.equal(b.empreinte(), e); assert.ok(!/^Publier/.test(r.echec), 'arrêt avant la collecte'); });
essai('version gardée abîmée : écartée, jamais republiée', (b) => { premiere(b); const r = b.passage({ K1306: 503, M1101: ['B', 1] }, apres(6), { avant: { 'Lire les offres': (t) => writeFileSync(path.join(t, '_precedent/offres/K1306.json'), '{"code":"K1306","offres":') } }); assert.ok(r.publie, r.journal); const p = b.publication(); assert.equal(etat(p, 'K1306'), 'indisponible'); coherente(p); });
essai('dossier de sortie qui contient autre chose : refus, rien n\'est effacé', (b) => { const garder = (t) => path.join(t, '_sortie/offres/notes.txt'); const r = b.passage({ K1306: ['A', 1], M1101: ['A', 1] }, T1, { avant: { 'Lire les offres': (t) => { mkdirSync(path.dirname(garder(t)), { recursive: true }); writeFileSync(garder(t), 'à garder'); } } }); assert.equal(readFileSync(garder(r.travail), 'utf8'), 'à garder'); assert.equal(r.publie, false); });
console.log(`\n${n} essais passés, ${ko} en échec`); process.exit(ko ? 1 : 0);
