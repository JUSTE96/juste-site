// Banc d'essai de la collecte : joue les vraies étapes de .github/workflows/offres.yml avec un GitHub en dossier local
// et une API simulée. Deux métiers factices, aucun réseau, aucun identifiant. Utilisé par collecte.mjs et offres-navigateur.mjs.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const METIERS = [{ code: 'K1306', nom: 'Accompagnant éducatif et social' }, { code: 'M1101', nom: 'Acheteur' }];

// Remplace fetch, l'heure et les attentes dans le script de collecte. SCENARIO : { K1306: réponse, M1101: réponse, jeton: statut }.
const SIMULATEUR = `
const sc = JSON.parse(process.env.SCENARIO), D = Date, depart = D.now(); let la = D.parse(process.env.MAINTENANT);
globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(Date.now()); } static now() { return la + D.now() - depart; } };
const attendre = setTimeout; globalThis.setTimeout = (f, ms, ...a) => attendre(f, Math.min(ms, 1), ...a);
AbortSignal.timeout = () => { const c = new AbortController(); attendre(() => c.abort(new DOMException('trop long', 'TimeoutError')), 5); return c.signal; };
const vie = attendre(() => { console.error('banc : requête sans fin'); process.exit(9); }, 8000); vie.unref?.();
const offre = (code, lot, i) => ({ id: code + '-' + lot + '-' + i, intitule: 'Offre fictive ' + lot + '.' + i, description: 'Annonce fictive, lot ' + lot + '.\\nMissions\\n- Suivre les dossiers\\n- Préparer les réunions\\nProfil\\n- Première expérience souhaitée', dateCreation: process.env.MAINTENANT, lieuTravail: { libelle: '37 - TOURS' }, entreprise: { nom: 'Société Fictive' }, typeContrat: 'CDI', typeContratLibelle: 'CDI', origineOffre: { urlOrigine: 'https://exemple.invalid/' + code + i } });
const rep = (statut, corps, plage) => new Response(corps, { status: statut, headers: plage ? { 'content-range': plage } : {} });
globalThis.fetch = async (url, options = {}) => {
  if (/access_token/.test(url)) return sc.jeton && sc.jeton !== 200 ? rep(sc.jeton, '') : rep(200, '{"access_token":"factice"}');
  const code = new URL(url).searchParams.get('codeROME'), r = sc[code];
  if (!r) throw new Error('banc : métier imprévu ' + code);
  if (Array.isArray(r)) { const [lot, n, total = n] = r; return rep(total > n ? 206 : 200, JSON.stringify({ resultats: Array.from({ length: n }, (_, i) => offre(code, lot, i + 1)) }), 'offres 0-' + (n - 1) + '/' + total); }
  if (typeof r === 'number') return rep(r, r === 204 ? null : 'panne');
  if (r === 'coupure') throw new TypeError('fetch failed');
  if (r === 'muet') return new Promise((_, non) => { const t = attendre(() => {}, 9000); options.signal?.addEventListener('abort', () => { clearTimeout(t); non(options.signal.reason); }); });
  if (r === 'tué') { process.kill(process.pid, 'SIGKILL'); return new Promise(() => {}); }
  if (r === 'lent') { la += 20 * 6e4; return rep(200, JSON.stringify({ resultats: [offre(code, 'L', 1)] }), 'offres 0-0/1'); }
  if (r === 'html') return rep(200, '<html>Service en maintenance</html>');
  if (r === 'tronqué') return rep(200, '{"resultats":[{"id":"1","intitu');
  if (r === 'sans liste') return rep(200, '{"message":"erreur interne"}');
  if (r === 'total sans offre') return rep(206, '{"resultats":[]}', 'offres 0-0/500');
  if (r === 'offres vides') return rep(200, '{"resultats":[{},null]}', 'offres 0-1/2');
  if (r === 'une abîmée') return rep(200, JSON.stringify({ resultats: [null, { id: 'x' }, offre(code, 'B', 1)] }), 'offres 0-2/3');
  throw new Error('banc : réponse inconnue ' + r);
};`;

/** Les étapes « run » du workflow, dans l'ordre, avec leur condition. */
function etapes(racine) {
  const lignes = readFileSync(path.join(racine, '.github/workflows/offres.yml'), 'utf8').split('\n'), l = [];
  for (let i = 0; i < lignes.length; i++) {
    const nom = lignes[i].match(/^      - (?:name|uses): (.*)/); if (nom) l.push({ nom: nom[1], si: '', run: '' });
    const si = lignes[i].match(/^        if: (.*)/); if (si) l.at(-1).si = si[1];
    if (/^        run: \|/.test(lignes[i])) { while (/^( {10}|\s*$)/.test(lignes[i + 1] ?? 'fin')) l.at(-1).run += lignes[++i].slice(10) + '\n'; }
  }
  return l.filter((e) => e.run);
}

export function banc(racine) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'collecte-')), distant = path.join(tmp, 'distant'), depot = path.join(distant, 'essai/depot.git');
  mkdirSync(depot, { recursive: true });
  const env = { PATH: process.env.PATH, HOME: tmp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0',
    HTTPS_PROXY: 'http://127.0.0.1:9', HTTP_PROXY: 'http://127.0.0.1:9',              // toute vraie sortie échouerait
    GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.file://${distant}/.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/',
    DEPOT: 'essai/depot', JETON: 'factice', FT_CLIENT_ID: 'factice', FT_CLIENT_SECRET: 'factice' };
  const git = (...a) => execFileSync('git', ['--git-dir', depot, ...a], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  execFileSync('git', ['init', '-q', '--bare', depot], { env });
  writeFileSync(path.join(tmp, 'simulateur.mjs'), SIMULATEUR);
  let tour = 0;
  const b = {
    tmp,
    /** Un passage complet du workflow. `avant` : { 'nom d'étape': (dossier de travail) => … } pour abîmer quelque chose en chemin ; `publierA` : heure de la dernière étape. */
    passage(scenario, maintenant, { avant = {}, environnement = {}, publierA = maintenant } = {}) {
      const travail = path.join(tmp, `passage-${++tour}`); mkdirSync(path.join(travail, 'donnees'), { recursive: true });
      cpSync(path.join(racine, 'outils/offres-direct.mjs'), path.join(travail, 'outils/offres-direct.mjs'));
      writeFileSync(path.join(travail, 'donnees/rome-metiers.json'), JSON.stringify({ metiers: METIERS }));
      const r = { journal: '', echec: '', publie: false, travail };
      for (const e of etapes(racine)) {
        const attendu = e.si.match(/^hashFiles\('([^']+)'\) != ''$/);
        if (e.si && !attendu) throw new Error(`banc : condition inconnue ${e.si}`);
        if (attendu && !existsSync(path.join(travail, attendu[1]))) { r.journal += `[${e.nom} : non lancée]\n`; continue; }
        for (const [nom, f] of Object.entries(avant)) if (e.nom.startsWith(nom)) f(travail);
        const p = spawnSync('bash', ['-e', '-c', e.run], { cwd: travail, encoding: 'utf8', timeout: 30000, env: { ...env, SCENARIO: JSON.stringify(scenario), MAINTENANT: /^Publier/.test(e.nom) ? publierA : maintenant, NODE_OPTIONS: `--import=${path.join(tmp, 'simulateur.mjs')}`, ...environnement } });
        r.journal += `[${e.nom}]\n${p.stdout}${p.stderr}`;
        if (p.status !== 0) { r.echec = e.nom; break; }                                // une étape en échec arrête le travail
        if (/^Publier/.test(e.nom)) r.publie = true;
      }
      return r;
    },
    /** Ce que la branche publique contient : { 'K1306.json': objet, 'index.json': objet }, ou null si elle n'existe pas. */
    publication() {
      let noms; try { noms = git('ls-tree', '-r', '--name-only', 'offres-direct').trim().split('\n'); } catch { return null; }
      return Object.fromEntries(noms.map((n) => { const t = git('show', `offres-direct:${n}`); let v; try { v = JSON.parse(t); } catch { v = 'illisible'; } return [path.basename(n), v]; }));
    },
    empreinte() { try { return git('rev-parse', 'offres-direct').trim(); } catch { return ''; } },
    /** Copie la publication dans un dossier, pour le navigateur. */
    exporter(vers) { mkdirSync(vers, { recursive: true }); for (const [n, v] of Object.entries(b.publication() || {})) writeFileSync(path.join(vers, n), JSON.stringify(v)); return readdirSync(vers); },
    fin() { rmSync(tmp, { recursive: true, force: true }); },
  };
  return b;
}
