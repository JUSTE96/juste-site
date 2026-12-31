// Copie le site dans mobile/www pour l'emballer dans l'appli. L'appli s'ouvre sur l'atelier.
// On copie tout le site, sauf ce qui sert à le fabriquer : une page ajoutée demain sera dans l'appli sans toucher à ce fichier.
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const ici = dirname(fileURLToPath(import.meta.url)), site = join(ici, ".."), www = join(ici, "www");
const LAISSER = new Set(["mobile", "outils", "test-moteur", "sources-css", "sources-3d", "pub", "donnees", "CNAME", "robots.txt", "sitemap.xml"]);
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
let n = 0;
for (const f of readdirSync(site)) { if (f.startsWith(".") || LAISSER.has(f)) continue; cpSync(join(site, f), join(www, f), { recursive: true }); n++; }
// L'appli démarre sur l'atelier.
cpSync(join(site, "index.html"), join(www, "accueil.html"));
writeFileSync(join(www, "index.html"), '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=atelier.html"><script>location.replace("atelier.html")</script>');
// Chaque page, feuille de style ou script appelé par une page doit être dans la copie : sinon l'appli s'ouvrirait sur un écran cassé.
const absents = new Set();
for (const de of ["", "metiers", "situations"]) for (const f of readdirSync(join(www, de)).filter((x) => x.endsWith(".html"))) for (const [, u] of readFileSync(join(www, de, f), "utf8").matchAll(/(?:href|src)="([^"#?:]+)(?:[?#][^":]*)?"/g)) { const c = normalize(join(u.startsWith("/") ? "" : de, u)); if (!existsSync(join(www, c))) absents.add(`${c} (appelé par ${join(de, f)})`); }
console.log(`${n} éléments copiés dans mobile/www, ${absents.size} fichier${absents.size > 1 ? "s" : ""} manquant${absents.size > 1 ? "s" : ""}`);
if (absents.size) { console.error([...absents].join("\n")); process.exitCode = 1; }
