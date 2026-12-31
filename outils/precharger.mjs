// Précharge les scripts d'une page : node outils/precharger.mjs [--verifier]
// Sans cela, le navigateur découvre les modules un étage après l'autre (la page, son script, puis ses modules, puis les leurs) : autant d'allers-retours sur un téléphone.
// Priorité basse : le texte, la feuille de style et les polices passent avant.
// La liste vient des « import » réels, avec leur numéro de version. À relancer quand un import ou une version change ; --verifier s'arrête avec le code 1 si une page n'est pas à jour.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path"; import { fileURLToPath } from "node:url";
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// L'atelier n'y est pas : mesuré, le préchargement n'y gagne rien et retarde ses polices de 200 ms.
const PAGES = ["modeles.html", "comparer.html", "offres.html", "suivi.html", "entretien.html", "groupes.html"];
const BLOC = /(?:<link rel="modulepreload"[^>]*>\n)+/;
/** Les modules chargés d'office par un script, dans l'ordre où ils se découvrent. Les import() à la demande n'en font pas partie. */
export function modulesDe(script) {
  const vus = new Set(), file = [script];
  while (file.length) {
    const u = file.shift(), code = readFileSync(path.join(SITE, u.split("?")[0]), "utf8");
    for (const [, , cible] of code.matchAll(/^(import|export)\s(?:[^;]*?\sfrom\s*)?["'](\.[^"']+)["']/gm)) { const v = path.posix.join(path.posix.dirname(u), cible); if (!vus.has(v)) { vus.add(v); file.push(v); } }
  }
  return [...vus];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const verifier = process.argv.includes("--verifier"); let ecarts = 0;
  for (const p of PAGES) {
    const f = path.join(SITE, p), avant = readFileSync(f, "utf8"), script = /<script type="module" src="([^"]+)"><\/script>/.exec(avant); if (!script) continue;
    const liens = [script[1], ...modulesDe(script[1])].map((m) => `<link rel="modulepreload" href="${m}" fetchpriority="low">\n`).join("");
    const apres = avant.replace(BLOC, "").replace("</head>", liens + "</head>"); if (apres === avant) continue;
    ecarts++; if (verifier) console.log("à refaire :", p); else writeFileSync(f, apres);
  }
  console.log(verifier ? `${ecarts} page à refaire.` : `${ecarts} pages mises à jour.`); if (verifier && ecarts) process.exit(1);
}
