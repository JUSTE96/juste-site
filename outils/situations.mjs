#!/usr/bin/env node
// Fabrique les pages « votre situation » : situations.html et situations/<fichier>.html.
//   node outils/situations.mjs             écrit les pages, puis passe typographie.py et securite.py
//   node outils/situations.mjs --verifier  recalcule les mesures et signale une page qui ne correspond plus
// L'en-tête et le pied viennent d'une fiche métier : relancer après tout changement de menu ou de version.
// Les pourcentages et les verdicts sont calculés ici par le moteur de l'atelier, sur les offres et CV fictifs.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { profilCible, ecart } from "../moteur/profil-cible.mjs";
import { SITUATIONS } from "../moteur/situations.mjs";
import { TEXTES, SOURCES } from "./situations-textes.mjs";

const R = fileURLToPath(new URL("../", import.meta.url));
const lire = (p) => readFileSync(R + p, "utf8");
const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ROME = JSON.parse(lire("donnees/rome-metiers.json")).metiers, BMO = JSON.parse(lire("outils/bmo-2026.json"));
const STATUT = { presente: "Présent", partielle: "En partie", absente: "Absent" }, NIVEAU = { obligatoire: "Obligatoire", souhaitee: "Souhaitée", atout: "Atout" };
const NOTE = { dit: ["Mieux dit", "present"], oubli: ["Vrai, mais oublié", "oubli"], absent: ["Toujours pas prouvé", "absent"] };
const V_STYLE = 2;

// ---------- les mesures ----------
const statut = (c) => (c.horsScore ? "À confirmer" : STATUT[c.statut]);
export function mesurer(s) {
  const t = TEXTES[s.id], p = profilCible(s.offre), a = ecart(p, s.cv), b = ecart(p, t.apres);
  const sans = t.sansLigne ? ecart(p, t.apres.replace(t.sansLigne, "")).score.score : null;
  return { avant: a.score.score, apres: b.score.score, sans, preuves: b.correspondances.filter((c) => c.statut !== "absente" && c.preuve).map((c) => c.preuve.replace(/…$/, "")),
    lignes: p.exigences.map((x) => ({ texte: x.texte, niveau: x.niveau, a: a.correspondances.find((c) => c.id === x.id), b: b.correspondances.find((c) => c.id === x.id) })) };
}

// ---------- les morceaux ----------
const RUBRIQUES = /^(Expériences?|Formation|Compétences|Loisirs|Centres d'intérêt|Qualités|Langues|Logiciels|Projets|Divers|Information)$/;
function feuille(cv, titre, score, preuves) {
  let rubrique = false;
  const lignes = cv.split("\n").map((l, i) => {
    if (i === 0) return `<p class="nom">${e(l)}</p>`;
    if (RUBRIQUES.test(l)) { rubrique = true; return `<p class="rub">${e(l)}</p>`; }
    const preuve = preuves?.some((p) => l.includes(p));
    return `<p${preuve ? ' class="prouve"' : !rubrique ? ' class="tete"' : ""}>${e(l)}</p>`;
  });
  return `<figure class="feuille-cv${preuves ? " apres" : ""}"><figcaption><span>${titre}</span><b>${score} %</b></figcaption><div class="papier">${lignes.join("")}</div></figure>`;
}
const pct = ([min, max], n) => { const a = Math.round(min / n * 100), b = Math.round(max / n * 100); return a === b ? `${a} %` : `${a} à ${b} %`; };
const nb = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u202f");
function metiers(t) {
  const L = t.metiers.map((slug) => {
    const m = ROME.find((x) => x.slug === slug); if (!m || !existsSync(`${R}metiers/${slug}.html`)) throw new Error(`fiche absente : ${slug}`);
    const f = t.bmo && BMO.familles[BMO.metiers[m.code]];
    if (t.bmo && !f) throw new Error(`pas de chiffres BMO : ${slug}`);
    return { slug, nom: m.nom, f, part: f && t.bmo !== "projets" ? (f[t.bmo][0] + f[t.bmo][1]) / f.projets : f?.projets };
  });
  if (t.bmo) L.sort((a, b) => b.part - a.part);
  const dit = (f) => t.bmo === "difficiles" ? `${pct(f.difficiles, f.projets)} des ${nb(f.projets)} embauches prévues sont jugées difficiles`
    : t.bmo === "saisonniers" ? `${pct(f.saisonniers, f.projets)} des ${nb(f.projets)} embauches prévues sont saisonnières` : `${nb(f.projets)} embauches prévues en 2026`;
  const li = L.map(({ slug, nom, f }) => `<li><a href="../metiers/${slug}.html">${e(nom)}</a>${f ? `<span>${dit(f)}</span><small>Famille : ${e(f.nom)}</small>` : ""}</li>`).join("");
  return `<ul class="metiers-situation${t.bmo ? " chiffres" : ""}">${li}</ul>` + (t.bmo ? `\n      <p class="src">Source : <a href="https://statistiques.francetravail.org/bmo" target="_blank" rel="noopener">enquête Besoins en main-d'œuvre 2026</a> (France Travail, Licence Ouverte). Ce sont des intentions déclarées par les employeurs pour toute une famille de métiers, pas des annonces ouvertes.${t.bmo === "projets" ? " Accès sans diplôme : fiches ROME 4.0." : ""}</p>` : "");
}
const source = (cles) => `<p class="src">Sources : ${cles.map((k) => { const [nom, url, date] = SOURCES[k]; return `<a href="${url}" target="_blank" rel="noopener">${e(nom)}</a> (${e(date)})`; }).join(", ")}. Lues le 1er janvier 2027. Les règles changent : vérifiez avant de signer.</p>`;
const regles = (t) => {
  return `<ul class="plain regles">${t.regles.map(([x]) => `<li>${e(x)}</li>`).join("")}</ul>
        ${source([...new Set(t.regles.map((r) => r[1]))])}`;
};

// La paie minimale : un tableau par contrat, une ligne par tranche d'âge. Chaque case : [montant, part du Smic].
const paie = (p) => !p ? "" : `
  <section class="bloc-situation" id="paie"><h2>${e(p.titre)}</h2>
    <p class="chapeau">${e(p.chapeau)}</p>
    <div class="paies">${p.tableaux.map((t) => `
      <div class="table-defile" role="region" aria-label="${e(t.legende)}" tabindex="0"><table class="mesure paie"><caption>${e(t.legende)}</caption><thead><tr>${t.tetes.map((x) => `<th scope="col">${e(x)}</th>`).join("")}</tr></thead><tbody>${t.lignes.map(([age, ...c]) => `<tr><th scope="row">${e(age)}</th>${c.map(([m, part]) => `<td>${e(m)}<small>${e(part)}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}
    </div>
    <ul class="conseils notes-paie">${p.notes.map((x) => `<li>${e(x)}</li>`).join("")}</ul>
    ${source(p.sources)}
  </section>
`;

// ---------- l'en-tête et le pied, repris d'une fiche métier ----------
const modele = lire("metiers/secretaire-medical.html").replace(/\u00a0/g, " ").replace(/\n<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
function habiller({ titre, desc, adresse, ld, corps, racine }) {
  const deb = modele.indexOf('<main id="contenu">'), fin = modele.indexOf('<footer class="pied-site">');
  let tete = modele.slice(0, deb).replace(/<script type="application\/ld\+json">.*?<\/script>\n/gs, ""), pied = modele.slice(fin);
  const mettre = (re, v) => { if (!re.test(tete)) throw new Error(`en-tête : ${re}`); tete = tete.replace(re, (_, a, b = "") => a + v + b); };
  mettre(/(<title>)[^<]*(<\/title>)/, e(titre) + " – JusteCV"); mettre(/(<meta name="description" content=")[^"]*(")/, e(desc));
  mettre(/(<meta property="og:title" content=")[^"]*(")/, e(titre) + " – JusteCV"); mettre(/(<meta property="og:description" content=")[^"]*(")/, e(desc));
  mettre(/(<link rel="canonical" href=")[^"]*(")/, adresse); mettre(/(<meta property="og:url" content=")[^"]*(")/, adresse);
  mettre(/()(<link rel="stylesheet" href="\.\.\/nuit\.css)/, `<script type="application/ld+json">${JSON.stringify(ld).replace(/<\//g, "<\\/")}</script>\n<link rel="stylesheet" href="../situations.css?v=${V_STYLE}">\n`);
  tete = tete.replaceAll(' aria-current="page"', "");
  pied = pied.replace(/<div class="wrap"><p class="src">[\s\S]*?<\/p><\/div><\/footer>/, `<div class="wrap"><p class="src">Les personnes, les entreprises et les offres de ces exemples sont inventées. Les pourcentages sont calculés par l'outil du site : ils mesurent ce que le CV prouve face à l'offre, pas vos chances d'être recruté.</p></div></footer>`)
    .replace(/<script type="module"[^>]*><\/script>\n/g, "");
  let s = tete + corps.trim() + "\n" + pied;
  if (racine) s = s.replaceAll('href="../"', 'href="./"').replaceAll('href="../#', 'href="./#').replaceAll('="../', '="').replaceAll('<a href="situations.html">', '<a href="situations.html" aria-current="page">');
  return s;
}
const fil = (...l) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: l.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
const SITE = "https://justecv.fr/";

function page(s) {
  const t = TEXTES[s.id], m = mesurer(s), adresse = `${SITE}situations/${t.fichier}.html`;
  const cas = (c) => `<td class="st ${c.horsScore ? "confirmer" : c.statut}"><span>${statut(c)}</span></td>`;
  const corps = `
<main id="contenu"><div class="wrap">
  <nav class="crumbs" aria-label="Fil d'Ariane"><a href="../">Accueil</a> › <a href="../situations.html">Par situation</a> › <span>${e(s.nom)}</span></nav>
  <p class="eyebrow">Votre situation</p>
  <h1>${e(t.h1[0])} <span class="hl">${e(t.h1[1])}</span>.</h1>
  <p class="lede">${e(t.lede)}</p>
  <p class="fiche-actions"><a class="btn btn-primary" href="../atelier.html">Mesurer mon CV</a><a class="btn btn-ghost" href="../modeles.html?metier=${t.modele}">Partir d'un modèle rempli</a></p>
  <p class="saut small"><a href="#exemple">L'exemple</a><a href="#ordre">L'ordre des rubriques</a><a href="#eviter">À laisser de côté</a><a href="#regles">La règle</a>${t.paie ? `<a href="#paie">La paie</a>` : ""}<a href="#metiers">Les métiers</a></p>

  <section class="bloc-situation" id="cherche"><h2>Ce que le recruteur cherche</h2>
    <ol class="cherche">${t.cherche.map((x) => `<li>${e(x)}</li>`).join("")}</ol>
  </section>

  <section class="bloc-situation" id="exemple"><h2>Le même parcours, écrit deux fois</h2>
    <p class="chapeau">L'offre : ${e(s.intitule)}, ${e(s.ligne.replace(" · ", ", "))}. Personne, offre et CV inventés pour l'exemple. Le CV est mesuré deux fois par l'outil du site, avec la même offre.</p>
    <div class="feuilles">
      ${feuille(s.cv, "Le CV de départ", m.avant)}
      ${feuille(t.apres, "Le CV réécrit", m.apres, m.preuves)}
    </div>
    <p class="small muted legende"><i aria-hidden="true"></i>Trait vert : la ligne que l'outil retient comme preuve.</p>
    <ul class="bilan-situation">${t.notes.map(([k, x]) => `<li class="${NOTE[k][1]}"><strong>${NOTE[k][0]}</strong><p>${e(x)}</p></li>`).join("")}</ul>
    <div class="table-defile" role="region" aria-label="Demandes de l'offre, avant et après" tabindex="0"><table class="mesure"><caption>Demande par demande</caption><thead><tr><th scope="col">Ce que l'offre demande</th><th scope="col">Avant</th><th scope="col">Après</th></tr></thead><tbody>${m.lignes.map((l) => `<tr><th scope="row">${e(l.texte)}<small>${NIVEAU[l.niveau] || ""}</small></th>${cas(l.a)}${cas(l.b)}</tr>`).join("")}</tbody></table></div>
    ${m.sans === null ? "" : `<p class="small sans-ligne">${m.sans === m.apres ? `Sans la ligne RQTH, la mesure est la même : ${m.sans} %. L'écrire ou non ne dépend que de vous.` : `Sans la ligne RQTH, la mesure est de ${m.sans} %.`}</p>\n    `}<p class="fiche-actions"><a class="btn btn-ghost" href="../atelier.html?exemple=${s.id}">Ouvrir cet exemple dans l'atelier</a></p>
  </section>

  <div class="layout">
    <div class="main">
      <section class="card" id="ordre"><h2>Dans quel ordre l'écrire</h2><ol class="conseils">${t.ordre.map(([a, b]) => `<li><strong>${e(a)} :</strong> ${e(b)}</li>`).join("")}</ol></section>
      <section class="card" id="eviter"><h2>Ce qu'il vaut mieux laisser de côté</h2><ul class="conseils">${t.eviter.map((x) => `<li>${e(x)}</li>`).join("")}</ul></section>
      <section class="card" id="questions"><h2>Questions fréquentes</h2>${t.faq.map(([q, r]) => `<details><summary>${e(q)}</summary><p>${e(r)}</p></details>`).join("")}</section>
    </div>
    <aside class="side" aria-labelledby="regles">
      <section class="card"><h2 id="regles">Ce que dit la règle</h2>
        ${regles(t)}
      </section>
    </aside>
  </div>
${paie(t.paie)}
  <section class="bloc-situation" id="metiers"><h2>${e(t.metiersTitre)}</h2>
      ${metiers(t)}
      <p class="small"><a href="../metiers.html">Voir les ${ROME.length} métiers</a></p>
  </section>

  <div class="cta">
    <h2>À vous, avec une vraie offre.</h2>
    <p class="muted">Collez l'annonce et votre CV : vous voyez ce qui est prouvé, ce qui est à moitié dit et ce qui manque. Le calcul se fait dans votre navigateur, sans compte. Rien n'est ajouté à votre place.</p>
    <div class="chips"><a class="btn btn-primary" href="../atelier.html">Mesurer mon CV</a> <a class="btn btn-ghost" href="../entretien.html">M'entraîner à l'entretien</a> <a class="btn btn-ghost" href="../offres.html${{ alternance: "?contrat=alternance", stage: "?contrat=stage", "job-etudiant": "?contrat=etudiant" }[s.id] || ""}">${{ alternance: "Chercher une alternance", stage: "Chercher un stage", "job-etudiant": "Chercher un job étudiant" }[s.id] || "Trouver une offre"}</a></div>
  </div>

  <nav class="autres-situations" aria-label="Autres situations"><h2>Une autre situation</h2><p>${SITUATIONS.filter((x) => x !== s).map((x) => `<a href="${TEXTES[x.id].fichier}.html">${e(x.nom)}</a>`).join("")}</p></nav>
</div></main>`;
  return { nom: `situations/${t.fichier}.html`, html: habiller({ titre: t.titre, desc: t.desc, adresse, corps, ld: fil(["Accueil", SITE], ["Par situation", SITE + "situations.html"], [s.nom, adresse]) }), m };
}

function accueil(pages) {
  const corps = `
<main id="contenu"><div class="wrap">
  <p class="eyebrow">Par situation</p>
  <h1>Le CV qui va avec <span class="hl">votre situation</span>.</h1>
  <p class="lede">Neuf situations où les conseils habituels ne suffisent pas. Pour chacune : un même parcours écrit deux fois, mesuré avec la même offre, et la règle officielle quand il y en a une.</p>
  <ul class="cartes-situation">${SITUATIONS.map((s, i) => { const t = TEXTES[s.id], m = pages[i].m; return `<li><a href="../situations/${t.fichier}.html"><strong>${e(s.nom)}</strong><span class="r">${e(t.resume)}</span><span class="m"><span>L'exemple passe de</span> <b>${m.avant} %</b> <span>à</span> <b class="b">${m.apres} %</b></span></a></li>`; }).join("")}</ul>
  <p class="src">Les pourcentages comparent un CV inventé à une offre inventée, avant et après réécriture. Aucun fait n'est ajouté à la personne : ce qu'elle n'a pas reste absent. Ce n'est pas une promesse d'embauche.</p>

  <div class="cta">
    <h2>Votre cas en combine plusieurs ?</h2>
    <p class="muted">Partez de l'offre. L'outil compare chaque demande à votre CV, quelle que soit votre situation, dans votre navigateur et sans compte.</p>
    <div class="chips"><a class="btn btn-primary" href="../atelier.html">Mesurer mon CV</a> <a class="btn btn-ghost" href="../guides.html">Lire les guides</a></div>
  </div>
</div></main>`;
  return { nom: "situations.html", html: habiller({ titre: "CV selon votre situation : neuf exemples avant et après", desc: "Sans expérience, alternance, stage, reconversion, pause, après 50 ans, job étudiant, diplôme étranger, RQTH : un exemple de CV réécrit et mesuré pour chacun, avec les règles officielles.", adresse: SITE + "situations.html", corps, racine: true, ld: fil(["Accueil", SITE], ["Par situation", SITE + "situations.html"]) }) };
}

function sitemap(noms) {
  let s = lire("sitemap.xml").replace(/<url><loc>https:\/\/justecv\.fr\/situations[^<]*<\/loc><\/url>\n/g, "");
  const ajout = noms.map((n) => `<url><loc>${SITE}${n}</loc></url>\n`).join("");
  const i = s.search(/<url><loc>https:\/\/justecv\.fr\/metiers\//); if (i < 0) throw new Error("sitemap");
  writeFileSync(R + "sitemap.xml", s.slice(0, i) + ajout + s.slice(i));
}

const P = SITUATIONS.map(page), I = accueil(P);
for (const [i, s] of SITUATIONS.entries()) console.log(`${s.id.padEnd(17)} ${String(P[i].m.avant).padStart(3)} % → ${P[i].m.apres} %`);
if (process.argv.includes("--verifier")) {
  const plat = (h) => h.replace(/\u00a0/g, " ").replace(/\n<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
  const ko = [I, ...P].filter((p) => !existsSync(R + p.nom) || plat(lire(p.nom)) !== plat(p.html)).map((p) => p.nom);
  console.log(ko.length ? `À refaire : ${ko.join(", ")}` : `${P.length + 1} pages à jour.`); process.exit(ko.length ? 1 : 0);
}
mkdirSync(R + "situations", { recursive: true });
for (const p of [I, ...P]) writeFileSync(R + p.nom, p.html);
sitemap([I, ...P].map((p) => p.nom));
for (const f of ["typographie.py", "securite.py"]) execFileSync("python3", [R + "outils/" + f], { stdio: "inherit" });
