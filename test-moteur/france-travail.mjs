// La page d'une offre France Travail, copiée telle quelle, pour les 427 métiers : node test-moteur/france-travail.mjs [--detail]
// Les mentions « Cet élément est obligatoire » donnent un niveau à la ligne d'avant : elles ne sont jamais une attente de plus.
import { readFileSync, readdirSync } from "node:fs";
const M = process.env.MOTEUR || new URL("../moteur/", import.meta.url).href, { profilCible } = await import(M + "profil-cible.mjs"), { METIERS } = await import("../moteur/metiers.mjs"), { deplier } = await import("../moteur/bases.mjs");
const dossier = new URL("../moteur/bases/", import.meta.url), bases = {}; for (const f of readdirSync(dossier)) Object.assign(bases, JSON.parse(readFileSync(new URL(f, dossier), "utf8")));
const COLLE = { dessous: (t, m) => `${t}\n${m}`, acote: (t, m) => `${t} ${m}`, colle: (t, m) => `${t}${m}` }, mal = []; let n = 0;
const non = (quoi) => mal.push(quoi);
METIERS.forEach((m, i) => {
  const b = deplier(bases[m.rome] || []), gestes = b.filter((x) => !x.lettre).map((x) => x.texte.replace(/[.;,]$/, "")).filter((t) => t.length > 8 && t.length < 80 && !/exig|obligatoire|indispensable|souhait|appréci|serait|plus$|atout|idéal/i.test(t)).slice(0, 5);
  if (!gestes.length) return;
  for (const [forme, joindre] of Object.entries(COLLE)) {
    n++; const nom = m.nom[0].toUpperCase() + m.nom.slice(1), dure = i % gestes.length, ou = `${m.nom}, ${forme}`;
    const offre = `${nom} (H/F)\n37 - TOURS\nActualisé le 12 décembre 2026 - offre n° 184KXYZ\nVous rejoignez une équipe de 6 personnes.\nType de contrat\nContrat à durée indéterminée\nDurée du travail\n35H/semaine\nTravail en journée\nSalaire\nSalaire brut : Mensuel de 1950.0 Euros à 2100.0 Euros sur 12.0 mois\nDéplacements\nDéplacements : Jamais\nProfil souhaité\nExpérience\n${joindre("2 An(s)", "Cette expérience est indispensable")}\nSavoirs et savoir-faire\n${gestes.map((g, k) => (k === dure ? joindre(g, "Cet élément est obligatoire") : g)).join("\n")}\nSavoir-être professionnels\nFaire preuve d'autonomie\nLangue\n${joindre("Anglais : Bon", "Cette langue est indispensable")}\nPermis\n${joindre("B - Véhicule léger", "Cet élément est souhaité")}\nInformations complémentaires\nQualification : Employé qualifié\nSecteur d'activité : Autres services\nEntreprise\nSARL VIDAL\n6 à 9 salariés`;
    const e = profilCible(offre).exigences, plat = (t) => t.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim(), trouve = (t) => e.find((x) => plat(x.texte).includes(plat(t)));
    const mention = e.find((x) => /ce(t|tte) \p{L}+ est (obligatoire|indispensable|souhait)/iu.test(x.texte)); if (mention) non(`${ou} : la mention est lue comme une attente (« ${mention.texte} », ${mention.niveau})`);
    if (trouve(gestes[dure]) && trouve(gestes[dure]).niveau !== "obligatoire") non(`${ou} : « ${gestes[dure]} » lu ${trouve(gestes[dure]).niveau}`);
    for (const g of gestes) if (!trouve(g)) non(`${ou} : « ${g} » n'est pas relevé`);
    const x = e.find((y) => y.categorie === "experience"), l = trouve("Anglais"), p = e.find((y) => y.categorie === "permis"); if (x?.niveau !== "obligatoire") non(`${ou} : expérience ${x?.niveau || "absente"}`); if (l?.niveau !== "obligatoire") non(`${ou} : langue ${l?.niveau || "absente"}`); if (p?.niveau !== "souhaitee") non(`${ou} : permis ${p?.niveau || "absent"}`);
    for (const y of e) if (/salari|euros|qualifi|secteur d activ|semaine|contrat|offre n/.test(plat(y.texte)) && !gestes.some((g) => plat(y.texte).includes(plat(g)))) non(`${ou} : « ${y.texte} » n'est pas une attente`);
  }
});
if (mal.length) console.log(mal.slice(0, process.argv.includes("--detail") ? 400 : 25).join("\n")); console.log(`${n} pages lues, ${mal.length} écarts`); process.exitCode = mal.length ? 1 : 0;
