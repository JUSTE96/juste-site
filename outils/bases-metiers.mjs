// Compile donnees/bases/*.txt en moteur/bases/<famille>.json, chargés à la demande par le site.
//   node outils/bases-metiers.mjs [--verifier]
// Format de sortie : {"N1101": [[niveau, lettre, attente, ligne de CV], …], …}. Écriture des sources : donnees/bases/LISEZ-MOI.txt.
// La ligne de CV doit contenir assez des mots de l'attente pour qu'un logiciel de tri fasse le lien : sinon elle est précédée
// de l'attente (« Mise en stock : rangement en rack jusqu'à [hauteur] m »). Le moteur du site en est juge.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { avecSesMots, CATEGORIES } from "../moteur/bases.mjs";

const racine = new URL("../", import.meta.url), sources = new URL("donnees/bases/", racine), sortie = new URL("moteur/bases/", racine);
const METIERS = new Map(JSON.parse(readFileSync(new URL("donnees/rome-metiers.json", racine), "utf8")).metiers.map((m) => [m.code, m]));
const LANGUE = /^(anglais|espagnol|allemand|langue étrangère|autre langue)(?![a-zà-ü])/i;

/** Ligne de CV par défaut. Une alternative (« CAP ou bac pro ») devient un blanc : la personne garde la sienne. */
function ligneCv(lettre, texte) {
  const choix = /(^|\s)ou\s|,| selon /.test(texte.replace(/\([^)]*\)/g, "")), corps = choix ? `[${texte} : écrivez le vôtre]` : texte;
  switch (lettre) {
    case "D": return `${corps}, [établissement], [année]`;
    case "H": return `${corps}, [année]`;
    case "P": return corps;
    case "E": return "[année] – [année] : [poste], [employeur], [ville]";
    case "O": return `${texte} : [ce que vous en faites]`;
    case "Q": return texte;
    case "L": return `${texte.replace(/\s+(professionnel|courant|technique|juridique|de base).*$/, "").replace(/^(autre )?langue( étrangère)?$/i, "[Langue]")}, niveau [A2, B1, B2, C1]`;
    default: return `${texte} : [exemple, nombre ou fréquence]`;
  }
}

const bases = new Map(), erreurs = [];
for (const f of readdirSync(sources).filter((x) => x.endsWith(".txt") && x !== "LISEZ-MOI.txt").sort()) {
  let code = null;
  readFileSync(new URL(f, sources), "utf8").split("\n").forEach((brut, i) => {
    const l = brut.trim(), dire = (m) => erreurs.push(`${f}:${i + 1} : ${m}`);
    if (!l || l.startsWith("#")) return;
    if (/^[A-N]\d{4}$/.test(l)) {
      code = l;
      if (bases.has(code)) dire(`${code} écrit deux fois`);
      if (!METIERS.has(code)) dire(`${code} n'a pas de fiche`);
      bases.set(code, []); return;
    }
    const m = l.match(/^([123])([DHPEOQL]?) (.+?)(?: > (.+))?$/);
    if (!m || !code) return dire(`ligne illisible « ${l} »`);
    let [, niveau, lettre, texte, cv] = m;
    if (!lettre && LANGUE.test(texte)) lettre = "L";
    if (l.includes("—")) dire("tiret long");
    if (l.split("[").length !== l.split("]").length) dire("crochets");
    if (bases.get(code).some((x) => x[2] === texte)) dire(`« ${texte} » en double`);
    cv ||= ligneCv(lettre, texte);
    if (!lettre) cv = avecSesMots({ texte, categorie: CATEGORIES[""], niveau: "souhaitee" }, cv);
    bases.get(code).push([Number(niveau), lettre, texte, cv]);
  });
}
const rang = (x) => ("DHPE".includes(x[1] || "-") ? "DHPE".indexOf(x[1]) : 9);
for (const [c, ls] of bases) {
  if (ls.length < 5 || ls.length > 14 || ls.filter((x) => x[0] === 1).length < 2) erreurs.push(`${c} : ${ls.length} lignes`);
  ls.sort((a, b) => a[0] - b[0] || rang(a) - rang(b));
}
for (const [c, m] of METIERS) if (!bases.has(c)) erreurs.push(`${c} ${m.nom} : pas de base`);

if (erreurs.length) { console.error(erreurs.map((x) => "! " + x).join("\n")); process.exit(1); }
if (process.argv.includes("--verifier")) { console.log(`${bases.size} bases, rien à signaler`); process.exit(); }
mkdirSync(sortie, { recursive: true });
const familles = {};
for (const c of [...bases.keys()].sort()) (familles[METIERS.get(c).famille] ||= {})[c] = bases.get(c);
for (const [f, contenu] of Object.entries(familles)) writeFileSync(new URL(`${f}.json`, sortie), JSON.stringify(contenu) + "\n");
console.log(`${bases.size} bases, ${[...bases.values()].flat().length} lignes -> ${Object.keys(familles).sort().join(", ")}`);
