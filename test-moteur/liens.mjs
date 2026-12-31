// Les liens vers les offres des autres sites : node test-moteur/liens.mjs
// Aucun site n'est appelé : on vérifie ce qui est écrit dans les adresses, et ce qui est refusé.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recherches, lireAdresse, lireLien, nomDuSite } from "../moteur/liens-offres.mjs";
import { lireLieu, dansLieu, apprendre, suggerer } from "../moteur/lieux.mjs";
import { annonce, lireAnnonce, adresseATransmettre } from "../moteur/partage.mjs";
import { envoyer, favori } from "../moteur/favori.mjs";

let n = 0; const vu = (nom, f) => { try { f(); n++; } catch (e) { console.error(`RATÉ  ${nom}\n      ${e.message.split("\n").slice(0, 6).join("\n      ")}`); process.exitCode = 1; } };
const lien = (nom, r) => recherches(r).find((s) => s.nom === nom), param = (s, k) => new URL(s.url).searchParams.get(k);

// ---------- le lieu ----------
for (const [saisie, dep, region] of [["Lyon", "69", ""], ["lyon", "69", ""], ["69", "69", ""], ["69003", "69", ""], ["59000 Lille", "59", ""], ["Lille (59)", "59", ""], ["Paris 15", "75", ""], ["Saint-Étienne", "42", ""], ["saint etienne", "42", ""],
  ["Rhône", "69", ""], ["Bretagne", "", "53"], ["Auvergne-Rhône-Alpes", "", "84"], ["2A", "2A", ""], ["20000", "2A", ""], ["97400", "974", ""], ["La Réunion", "974", ""]])
  vu(`lieu « ${saisie} »`, () => { const l = lireLieu(saisie); assert.equal(l.dep || "", dep); if (region) assert.equal(String(l.region), region); assert.equal(!!l.doute, false); });
vu("lieu inconnu : dit, jamais deviné", () => { const l = lireLieu("Trifouillis"); assert.equal(l.dep || "", ""); assert.equal(l.doute, true); assert.equal(param(lien("France Travail", { metier: "Cariste", lieu: "Trifouillis" }), "lieux"), null); });
vu("lieu vide : toute la France", () => { const l = lireLieu(""); assert.equal(!!l.doute, false); assert.equal(recherches({ metier: "Cariste" }).length, 6); });

// ---------- les recherches ----------
vu("sans métier, aucun lien", () => { assert.deepEqual(recherches({ metier: "  ", lieu: "Lyon" }), []); assert.deepEqual(recherches(), []); });
vu("tous en https, sur le bon domaine", () => { for (const s of recherches({ metier: "Aide-soignant & co", lieu: "Lyon", contrat: "cdd" })) assert.match(s.url, /^https:\/\/(candidat\.francetravail\.fr|www\.hellowork\.com|fr\.indeed\.com|www\.linkedin\.com|www\.welcometothejungle\.com|www\.apec\.fr)\//); });
vu("un métier hostile reste un mot de recherche", () => { for (const s of recherches({ metier: '"><script>&lieux=75D#x', lieu: "Lyon" })) { assert.doesNotMatch(s.url, /[<>"]/); assert.equal(new URL(s.url).hash, ""); } assert.equal(param(lien("France Travail", { metier: "a&lieux=75D", lieu: "Lyon" }), "lieux"), "69D"); });
vu("CDI et CDD : filtre, ou à choisir sur place, jamais un mot qui ferait perdre des offres", () => { const r = { metier: "Cariste", contrat: "cdi" }; assert.equal(param(lien("France Travail", r), "typeContrat"), "CDI"); assert.equal(param(lien("Indeed", r), "q"), "Cariste"); assert.deepEqual(lien("Indeed", r).reste, ["le contrat"]); });
vu("alternance et stage : un mot de la recherche", () => { for (const contrat of ["alternance", "stage"]) assert.equal(param(lien("France Travail", { metier: "Comptable", contrat }), "motsCles"), `Comptable ${contrat}`); });
vu("ce qui reste à choisir est dit", () => { const r = (lieu, contrat) => lien("Apec", { metier: "Comptable", lieu, contrat }).reste; assert.deepEqual(r("Lyon", "cdi"), []); assert.deepEqual(r("Bretagne", "cdd"), ["le lieu", "le contrat"]); assert.deepEqual(r("Ain", ""), ["le lieu"]); });

// ---------- les sites de l'État, selon le contrat ----------
vu("sans contrat particulier, les six sites", () => { for (const contrat of ["", "cdi", "cdd", "interim"]) assert.equal(recherches({ metier: "Vendeur", contrat }).length, 6); });
vu("alternance : La bonne alternance d'abord", () => { const r = (lieu) => recherches({ metier: "Boulanger", lieu, contrat: "alternance" }), s = r("Rhône")[0]; assert.equal(r("Rhône").length, 7); assert.equal(s.nom, "La bonne alternance"); assert.equal(param(s, "q"), "Boulanger"); assert.equal(param(s, "admin_area"), "departement:69"); assert.equal(param(s, "lieu_label"), "Rhône"); assert.equal(s.zone, "Rhône (69)");
  assert.equal(param(r("Bretagne")[0], "admin_area"), "region:53"); assert.equal(param(r("Corse-du-Sud")[0], "admin_area"), "departement:2A"); assert.equal(param(r("")[0], "admin_area"), null); assert.deepEqual(r("Trifouillis")[0].reste, ["le lieu"]); });
vu("La bonne alternance n'accepte que ses numéros", () => { const M = /^(?:(departement):(0[1-9]|1[0-9]|2[AB1-9]|[3-8][0-9]|9[0-5]|97[1-46])|(region):(0[1-6]|11|24|27|28|32|44|52|53|75|76|84|93|94))$/; for (const d of "1 2 9 19 2A 2B 21 38 59 69 75 95 971 972 973 974 976".split(" ").concat("Bretagne", "Corse", "Occitanie", "Île-de-France", "PACA", "Normandie")) assert.match(param(recherches({ metier: "x", lieu: d, contrat: "alternance" })[0], "admin_area") || "", M, d); });
vu("stage et job étudiant : 1jeune1solution", () => { const s = recherches({ metier: "Vendeur", contrat: "stage", lieu: "Rhône" })[0]; assert.match(s.url, /^https:\/\/www\.1jeune1solution\.gouv\.fr\/stages\?motCle=Vendeur&page=1$/); assert.deepEqual(s.reste, ["le lieu"]);
  const e = recherches({ metier: "Serveur", contrat: "etudiant", lieu: "Rhône" }); assert.equal(param(e[0], "codeLocalisation"), "69"); assert.equal(param(e[0], "typeLocalisation"), "DEPARTEMENT"); assert.equal(param(e[0], "nomLocalisation"), "Rhône"); assert.equal(param(e[0], "page"), "1"); assert.equal(param(e[1], "motsCles"), "Serveur étudiant"); });
vu("le contrat déjà dans le métier n'est pas répété", () => assert.equal(param(lien("Indeed", { metier: "Assistant en alternance", contrat: "alternance" }), "q"), "Assistant en alternance"));

// ---------- les communes, une fois chargées ----------
const ft = (lieu) => lien("France Travail", { metier: "Cariste", lieu });
vu("sans les listes, une ville garde son département", () => { assert.equal(param(ft("Lyon"), "lieux"), "69D"); assert.equal(param(ft("Lyon"), "rayon"), null); });
const liste = (nom) => readFileSync(new URL(`../moteur/communes/${nom}.txt`, import.meta.url), "utf8"), grandes = apprendre(liste("grandes")), toutes = apprendre(liste("petites"));
vu("toutes les communes sont lues, une seule fois", () => { assert.ok(grandes > 5000, String(grandes)); assert.ok(toutes > 34000, String(toutes)); assert.equal(apprendre(liste("grandes")), toutes); });
for (const [saisie, nom, insee] of [["Lyon", "Lyon", "69123"], ["venissieux", "Vénissieux", "69259"], ["69200", "Vénissieux", "69259"], ["69003", "Lyon", "69123"], ["Havre", "Le Havre", "76351"], ["Isle-Adam", "L'Isle-Adam", "95313"], ["St Denis 93", "Saint-Denis", "93066"], ["Saint-Denis 974", "Saint-Denis", "97411"], ["Bastia (2B)", "Bastia", "2B033"],
  ["Rocamadour", "Rocamadour", "46240"], ["Boulogne 62", "Boulogne-sur-Mer", "62160"], ["Aulnay", "Aulnay-sous-Bois", "93005"], ["Œuilly 51", "Œuilly", "51410"], ["69 - Lyon 03", "Lyon", "69123"], ["69 - VENISSIEUX", "Vénissieux", "69259"], ["2A - Ajaccio", "Ajaccio", "2A004"], ["13 - Marseille 8e Arrondissement", "Marseille", "13055"]])
  vu(`commune « ${saisie} »`, () => { const l = lireLieu(saisie); assert.equal(l.texte, nom); assert.equal(l.insee, insee); assert.equal(l.doute, false); assert.equal(param(ft(saisie), "lieux"), insee); assert.equal(param(ft(saisie), "rayon"), "10"); });
vu("job étudiant : la commune et son code postal, ou le département", () => { const e = (lieu) => { const s = recherches({ metier: "Serveur", contrat: "etudiant", lieu })[0]; return ["codeLocalisation", "codePostalLocalisation", "typeLocalisation"].map((k) => param(s, k)); }; assert.deepEqual(e("Lyon"), ["69123", "69001", "COMMUNE"]); assert.deepEqual(e("Rocamadour"), ["46", null, "DEPARTEMENT"]); assert.deepEqual(e("Paris"), ["75", null, "DEPARTEMENT"]); });
vu("Paris est son propre département", () => { for (const s of ["Paris", "Paris 15", "75011"]) assert.equal(param(ft(s), "lieux"), "75D"); });
vu("un nom porté ailleurs est dit", () => { assert.deepEqual(lireLieu("Saint-Denis").autres, ["974"]); assert.deepEqual(lireLieu("Vienne").autres, ["38"]); assert.equal(lireLieu("Aulnay").texte, "Aulnay-sous-Bois"); assert.equal(lireLieu("Villefranche").compris, "Villefranche"); const b = lireLieu("Le Blanc"); assert.equal(b.compris, "Le Blanc"); assert.deepEqual(b.autres, ["36"]); assert.equal(lireLieu("Le Blanc 36").insee, "36018"); });
vu("outre-mer sans numéro de département", () => { for (const [s, t] of [["Nouméa", "Nouméa"], ["98800", "Nouméa"], ["Saint-Martin (978)", "Saint-Martin"], ["988", "Nouvelle-Calédonie"]]) { const l = lireLieu(s); assert.equal(l.texte, t); assert.equal(l.dep, ""); assert.equal(l.doute, false); assert.deepEqual(ft(s).reste, ["le lieu"]); assert.equal(param(ft(s), "lieux"), null); assert.equal(param(lien("HelloWork", { metier: "x", lieu: s }), "l"), t); } });
vu("des villages du même nom : on ne choisit pas", () => { const l = lireLieu("Beaufort"); assert.equal(l.doute, true); assert.ok(l.autres.length > 2); assert.equal(param(ft("Beaufort"), "lieux"), null); });
vu("un nom inventé reste inconnu", () => assert.equal(lireLieu("Trifouillis").doute, true));
vu("une annonce est dans le lieu cherché, ou non", () => { const la = (saisie, lieu, dep, large) => dansLieu(lireLieu(saisie), lieu, dep, large);
  for (const [s, lieu, dep] of [["", "33 - Bordeaux", "33"], ["Lyon", "69 - Lyon 03", "69"], ["Vénissieux (69)", "69 - VENISSIEUX", "69"], ["69200", "69 - Vénissieux", "69"], ["Rhône", "69 - Bron", "69"], ["Bretagne", "35 - Rennes", "35"], ["Corse", "2A - Ajaccio", "2A"], ["Ain", "01 - Oyonnax", "1"]]) assert.equal(la(s, lieu, dep), true, s);
  for (const [s, lieu, dep] of [["Lyon", "69 - Bron", "69"], ["Bretagne", "44 - Nantes", "44"], ["Lens", "62 - Lensois", "62"], ["Saint-Denis 974", "93 - Saint-Denis", "93"]]) assert.equal(la(s, lieu, dep), false, s);
  assert.equal(la("Lyon", "69 - Bron", "69", true), true); });
vu("les propositions", () => { assert.equal(suggerer("véni")[0], "Vénissieux (69)"); assert.equal(suggerer("bret")[0], "Bretagne"); assert.deepEqual(suggerer("s"), []); assert.deepEqual(suggerer("69"), []); assert.ok(suggerer("saint").length <= 8); for (const s of suggerer("saint")) assert.ok(lireLieu(s).insee, s); });

// ---------- le lien d'une annonce ----------
for (const [avant, apres, site] of [
  ["https://www.hellowork.com/fr-fr/emplois/12345.html?utm_source=x&fbclid=y#z", "https://www.hellowork.com/fr-fr/emplois/12345.html", "HelloWork"],
  ["https://candidat.francetravail.fr/offres/recherche/detail/198XYZT", "https://candidat.francetravail.fr/offres/recherche/detail/198XYZT", "France Travail"],
  ["https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=x", "https://www.linkedin.com/jobs/view/4012345678/", "LinkedIn"],
  ["https://fr.indeed.com/emplois?q=x&vjk=abc123def4567890", "https://fr.indeed.com/viewjob?jk=abc123def4567890", "Indeed"],
  ["http://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/175000001W?page=2", "https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/175000001W", "Apec"],
]) vu(`lien direct ${site}`, () => { const l = lireAdresse(avant); assert.equal(l.url, apres); assert.equal(nomDuSite(l), site); assert.equal(l.annonce, true); });
vu("site inconnu : son domaine, et ses paramètres utiles gardés", () => { const l = lireAdresse("https://emploi.exemple.fr/offre?id=12&utm_medium=mail"); assert.equal(l.url, "https://emploi.exemple.fr/offre?id=12"); assert.equal(nomDuSite(l), "emploi.exemple.fr"); });
vu("les offres de l'État se reconnaissent", () => { const l = lireAdresse("https://www.1jeune1solution.gouv.fr/emplois/198ABCD?utm_source=x"); assert.equal(nomDuSite(l), "1jeune1solution"); assert.equal(l.annonce, true); assert.equal(lireAdresse("https://www.1jeune1solution.gouv.fr/emplois?motCle=x&page=1").annonce, false); assert.equal(lireAdresse("https://labonnealternance.apprentissage.beta.gouv.fr/emploi/offres_emploi_lba/6a30155208d7/chauffeur").annonce, true); });
vu("une adresse copiée sans son début", () => { assert.equal(lireAdresse("www.hellowork.com/fr-fr/emplois/12345.html").url, "https://www.hellowork.com/fr-fr/emplois/12345.html"); for (const u of ["bonjour/x", "javascript:alert(1)/x", "a:b@exemple.fr/x", "1.5/2"]) assert.equal(lireAdresse(u), null, u); });
vu("un domaine qui imite n'est pas reconnu", () => { for (const u of ["https://hellowork.com.exemple.fr/emplois/1.html", "https://faux-hellowork.com/emplois/1.html"]) assert.equal(lireAdresse(u).site, ""); });
vu("refusés", () => { for (const u of ["", "bonjour", "javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "ftp://exemple.fr/x", "https://a:b@exemple.fr/x", "https://localhost/x", "https://exemple.fr/" + "a".repeat(2100)]) assert.equal(lireAdresse(u), null, u); });
vu("page de recherche : dit que ce n'est pas l'annonce", () => assert.equal(lireAdresse("https://www.hellowork.com/fr-fr/emploi/recherche.html?k=cariste").annonce, false));
vu("un message de partage donne le lien et le titre", () => { const l = lireLien("Regardez cette offre : Cariste H/F chez Transports Exemple https://www.hellowork.com/fr-fr/emplois/12345.html"); assert.equal(l.seul, true); assert.equal(l.titre, "Cariste H/F chez Transports Exemple"); });
const TEXTE = "Cariste H/F\nVous chargez et déchargez les camions, vous rangez les palettes et vous préparez les commandes au scanner.\nProfil : CACES R489 catégorie 3, un an d'expérience. CDI à Vénissieux.\n";
vu("une annonce entière garde son texte", () => { assert.equal(lireLien(TEXTE + "https://www.hellowork.com/fr-fr/emplois/12345.html").seul, false); assert.equal(lireLien(TEXTE + "Notre site : https://www.exemple.fr"), null); assert.equal(lireLien(TEXTE), null); });

// ---------- l'offre dans un lien ----------
const o = { texte: TEXTE.trim(), lien: "https://www.hellowork.com/fr-fr/emplois/12345.html?utm_source=x", poste: "Cariste", entreprise: "Entrepôt Exemple", lieu: "Vénissieux" };
const recu = await lireAnnonce(await annonce(o)); vu("aller et retour", () => assert.deepEqual(recu, { ...o, lien: "https://www.hellowork.com/fr-fr/emplois/12345.html" }));
const piege = await lireAnnonce(await annonce({ ...o, lien: "javascript:alert(1)" })); vu("un lien dangereux n'arrive pas", () => assert.equal(piege.lien || "", ""));
const nu = "j" + Buffer.from(JSON.stringify({ v: 1, t: "o", l: "javascript:alert(1)", i: "x".repeat(5000), e: { a: 1 }, w: null, o: TEXTE })).toString("base64url");
const fait = await lireAnnonce(nu); vu("un code écrit à la main est tenu dans ses limites", () => { assert.equal(fait.lien || "", ""); assert.ok(fait.poste.length <= 160); assert.equal(typeof fait.entreprise, "string"); });
for (const code of ["", "j", "jpasbon", "z123", "j" + Buffer.from("{}").toString("base64url"), "j" + Buffer.from('{"v":1,"t":"s"}').toString("base64url")]) { let e = null; try { await lireAnnonce(code); } catch (x) { e = x; } vu(`code refusé « ${code.slice(0, 12)} »`, () => assert.ok(e)); }

vu("un lien parti de l'application mobile s'ouvre ailleurs", () => { const a = (href) => adresseATransmettre("atelier.html#annonce=x", new URL(href)); assert.equal(a("https://justecv.fr/metiers.html"), "https://justecv.fr/atelier.html#annonce=x"); for (const u of ["https://localhost/atelier.html", "capacitor://localhost/atelier.html"]) assert.equal(a(u), "https://justecv.fr/atelier.html#annonce=x"); });

// ---------- le favori ----------
vu("le favori se suffit à lui-même", () => { const f = favori("https://justecv.fr/atelier.html"); assert.match(f, /^javascript:/); assert.ok(f.length < 8000, String(f.length)); assert.doesNotThrow(() => new Function(decodeURIComponent(f.slice(11)))); assert.doesNotMatch(envoyer.toString(), /fetch|XMLHttpRequest|sendBeacon|cookie|localStorage/); });
console.log(`${n} contrôles bons${process.exitCode ? ", des ratés ci-dessus" : ""}`);
