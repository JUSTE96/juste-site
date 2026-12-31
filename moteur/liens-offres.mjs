// Les offres des autres sites, par leur vrai lien. Ce module écrit des adresses et en lit ; il n'appelle aucun site.
//   lireLieu("Lyon (69)")          → où chercher, dans les mots de chaque site
//   recherches({ metier, lieu })   → un lien direct par site d'emploi, déjà rempli
//   lireLien("texte partagé…")     → l'adresse de l'annonce, nettoyée, et le site d'où elle vient

import { lireLieu, nomDepartement } from "./lieux.mjs";
export { lireLieu };

/* ---------- chercher ---------- */
export const CONTRATS = { cdi: "CDI", cdd: "CDD", interim: "Intérim", alternance: "Alternance", stage: "Stage", etudiant: "Job étudiant" };
const MOT = { interim: "intérim", alternance: "alternance", stage: "stage", etudiant: "étudiant" };
const adresse = (base, params) => { const u = new URL(base); for (const [k, v] of params) if (v) u.searchParams.set(k, v); return u.href.replace(/\+/g, "%20"); };
// Apec numérote les départements comme l'Insee ; seuls les numéros à deux chiffres, sans zéro devant, ont été vus dans ses adresses.
const depApec = (d) => (/^[1-9]\d$/.test(d) ? d : "");
/**
 * Pour l'alternance, le stage et le job étudiant, le site que l'État y consacre passe devant. Leurs adresses sont lues dans leur code public
 * (github.com/mission-apprentissage/labonnealternance et github.com/DNUM-SocialGouv/1j1s-front, décembre 2026).
 */
function sitesDeLEtat(q, l, c) {
  const zone = l.region ? l.texte : l.dep ? `${nomDepartement(l.dep)}${l.dep === "75" ? "" : ` (${l.dep})`}` : "", reste = l.texte && !zone ? ["le lieu"] : [];
  if (c === "alternance") return [{ nom: "La bonne alternance", officiel: true, dit: "Le service public de l'alternance : offres, et entreprises à contacter", zone, reste,
    url: adresse("https://labonnealternance.apprentissage.beta.gouv.fr/recherche", [["q", q], ["lieu_label", zone && (l.region ? l.texte : nomDepartement(l.dep))], ["admin_area", l.region ? `region:${l.region}` : l.dep && `departement:${l.dep}`]]) }];
  if (c === "stage") return [{ nom: "1jeune1solution", officiel: true, dit: "Les stages réunis par l'État", zone: "", reste: l.texte ? ["le lieu"] : [], url: adresse("https://www.1jeune1solution.gouv.fr/stages", [["motCle", q], ["page", "1"]]) }];
  if (c !== "etudiant") return [];
  const commune = l.insee && l.cp && l.dep !== "75", ou = commune ? [l.texte, l.insee, "COMMUNE"] : l.region ? [l.texte, l.region, "REGION"] : l.dep ? [nomDepartement(l.dep), l.dep, "DEPARTEMENT"] : [];
  return [{ nom: "1jeune1solution", officiel: true, dit: "Les jobs étudiants réunis par l'État, 16\u00a0heures par semaine au plus", zone: commune ? l.texte : zone, reste,
    url: adresse("https://www.1jeune1solution.gouv.fr/jobs-etudiants", [["motCle", q], ["nomLocalisation", ou[0]], ["codePostalLocalisation", commune && l.cp], ["codeLocalisation", ou[1]], ["typeLocalisation", ou[2]], ["page", "1"]]) }];
}
/**
 * Un lien direct par site, avec ce qui est déjà rempli. Rien n'est promis de plus : `reste` dit ce qu'il faut choisir sur place.
 * Un contrat que l'adresse ne règle pas : « alternance », « stage », « étudiant » et « intérim » sont écrits dans les annonces, ils deviennent un mot de la recherche ;
 * « CDI » et « CDD » en feraient perdre, ils restent à choisir sur place.
 */
export function recherches({ metier, lieu = "", contrat = "" } = {}) {
  const q = String(metier || "").replace(/\s+/g, " ").trim().slice(0, 100); if (!q) return [];
  const l = lireLieu(lieu), c = CONTRATS[contrat] ? contrat : "", aEcrire = !!MOT[c], dit = aEcrire && q.toLowerCase().includes(MOT[c]), mots = (filtre) => [q, aEcrire && !filtre && !dit && MOT[c], l.distance && "télétravail"].filter(Boolean).join(" ");
  const ft = { cdi: "CDI", cdd: "CDD", interim: "MIS" }[c], hw = { cdi: "CDI", cdd: "CDD" }[c], li = { interim: "T", stage: "I" }[c];
  const ou = l.ville && l.dep && l.dep !== "75" ? `${l.texte} (${l.dep})` : l.texte, sans = (...r) => r.filter(Boolean), aRegler = !!c && !aEcrire && "le contrat";
  // France Travail prend une commune par son code Insee et cherche à 10 km autour ; sans ce code, tout le département. Paris est son propre département.
  const autour = l.insee && l.dep !== "75", entier = !autour && l.ville && l.dep && l.dep !== "75", dApec = depApec(l.dep);
  return [
    ...sitesDeLEtat(q, l, c),
    { nom: "France Travail", dit: "Toutes les offres publiques et celles de ses partenaires", url: adresse("https://candidat.francetravail.fr/offres/recherche", [["motsCles", mots(ft)], ["lieux", autour ? l.insee : l.region ? l.region + "R" : l.dep && l.dep + "D"], ["rayon", autour && "10"], ["typeContrat", ft], ["offresPartenaires", "true"], ["tri", "1"]]),
      zone: autour ? `${l.texte} et 10 km autour` : entier ? `${nomDepartement(l.dep)} (${l.dep})` : "", entier: !!entier, reste: sans(l.texte && !l.dep && !l.region && "le lieu") },
    { nom: "HelloWork", dit: "Tous métiers, toutes régions", url: adresse("https://www.hellowork.com/fr-fr/emploi/recherche.html", [["k", mots(hw)], ["l", l.texte], ["c", hw]]), reste: [] },
    { nom: "Indeed", dit: "Tous métiers, annonces de nombreux sites", url: adresse("https://fr.indeed.com/emplois", [["q", mots(false)], ["l", ou], ["sort", "date"]]), reste: sans(aRegler) },
    { nom: "LinkedIn", dit: "Entreprises et cabinets, compte parfois demandé", url: adresse("https://www.linkedin.com/jobs/search/", [["keywords", mots(li)], ["location", l.texte ? `${l.texte}, France` : "France"], ["f_JT", li]]), reste: sans(aRegler) },
    { nom: "Welcome to the Jungle", dit: "Start-up, PME et grandes entreprises", url: adresse("https://www.welcometothejungle.com/fr/jobs", [["query", mots(false)], ["aroundQuery", l.texte]]), reste: sans(aRegler) },
    { nom: "Apec", dit: "Cadres et jeunes diplômés", url: adresse("https://www.apec.fr/candidat/recherche-emploi.html/emploi", [["motsCles", mots(false)], ["lieux", dApec], ["typesContrat", c === "cdi" && "101888"]]), zone: dApec && dApec !== "75" ? `${nomDepartement(dApec)} (${dApec})` : "", reste: sans(l.texte && !dApec && "le lieu", c === "cdd" && aRegler) },
  ];
}

/* ---------- le lien d'une annonce ---------- */
// [site, domaine, adresse d'une seule annonce, réécriture d'une page de liste où l'annonce est ouverte à droite]
const SITES = [
  ["France Travail", "francetravail.fr", /\/offres\/recherche\/detail\/\w+/],
  ["HelloWork", "hellowork.com", /\/emplois?\/\d+/],
  ["Indeed", "indeed.com", /\/viewjob\b/, (u) => { const k = u.searchParams.get("vjk") || u.searchParams.get("jk"); return k && /^\w{6,40}$/.test(k) ? `${u.origin}/viewjob?jk=${k}` : ""; }],
  ["LinkedIn", "linkedin.com", /\/jobs\/view\//, (u) => { const k = u.searchParams.get("currentJobId") || /\/jobs\/view\/(?:[^/]*-)?(\d{6,})/.exec(u.pathname)?.[1]; return k && /^\d{6,}$/.test(k) ? `https://www.linkedin.com/jobs/view/${k}/` : ""; }],
  ["Welcome to the Jungle", "welcometothejungle.com", /\/companies\/[^/]+\/jobs\/[^/]+/],
  ["Apec", "apec.fr", /\/detail-offre\/\w+/],
  ["Choisir le service public", "choisirleservicepublic.gouv.fr", /\/offre-emploi\/[^/]+/],
  ["La bonne alternance", "labonnealternance.apprentissage.beta.gouv.fr", /\/emploi\//],
  ["1jeune1solution", "1jeune1solution.gouv.fr", /\/(?:emplois|jobs-etudiants|jobs-ete|stages|apprentissage)\/(?!deposer-offre|entreprise)[^/]+/],
  ["Meteojob", "meteojob.com", /\/(?:candidat\/offres|jobs?)\//], ["Jobteaser", "jobteaser.com", /\/job-offers\/|\/jobad\//], ["Cadremploi", "cadremploi.fr", /\/detail_offre|\/emploi\/detail/],
  ["Monster", "monster.fr", /\/offre|\/job-openings\//], ["Leboncoin", "leboncoin.fr", /\/(?:ad\/)?offres_d_emploi\/\d+/], ["L'Étudiant", "letudiant.fr", /\/offre/],
];
const COMPTEURS = /^(utm_|mtm_|at_|pk_|trk|_hs)|^(gclid|fbclid|msclkid|xtor|refId|trackingId|eBP|position|pageNum|origin|originalSubdomain|from|tk|advn|adid|campaignid|sponsored|idsource|sessionid)$/i;
/** Une adresse d'annonce propre, ou null. Seul https passe : ce lien sera ouvert d'un clic, parfois par quelqu'un d'autre. */
export function lireAdresse(adresseBrute) {
  const brute = String(adresseBrute || "").trim();
  // « www.hellowork.com/fr-fr/emplois/1.html » : certaines applications copient l'adresse sans son début.
  let u; try { u = new URL(/^(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S/i.test(brute) ? "https://" + brute : brute); } catch { return null; }
  if (u.protocol === "http:") u.protocol = "https:";
  if (u.protocol !== "https:" || !u.hostname.includes(".") || u.username || u.password || u.href.length > 2000) return null;
  const h = u.hostname.toLowerCase(), s = SITES.find(([, d]) => h === d || h.endsWith("." + d));
  const refaite = s?.[3]?.(u); if (refaite) return { url: refaite, site: s[0], hote: new URL(refaite).hostname.replace(/^www\./, ""), annonce: true };
  for (const k of [...u.searchParams.keys()]) if (COMPTEURS.test(k)) u.searchParams.delete(k);
  const annonce = !!s && s[2].test(u.pathname); if (annonce) { u.search = s[0] === "Indeed" ? u.search : ""; u.hash = ""; }
  return { url: u.href, site: s?.[0] || "", hote: h.replace(/^www\./, ""), annonce };
}
const ADRESSE = /https?:\/\/[^\s<>"'«»]+/gi;
/**
 * L'adresse cachée dans un collage. `seul` : il n'y a presque rien d'autre (un lien, ou le message d'une application), donc pas le texte de l'annonce.
 * Dans une annonce entière, seul le lien d'une annonce reconnue compte : les autres sont ceux de l'entreprise.
 */
export function lireLien(texte) {
  const t = String(texte || ""), liens = [...t.slice(0, 40000).matchAll(ADRESSE)].map((m) => lireAdresse(m[0].replace(/[).,;:!?\]]+$/, ""))).filter(Boolean);
  const reste = t.replace(ADRESSE, " ").replace(/\s+/g, " ").trim(), seul = reste.length < 110;
  const lien = liens.find((l) => l.annonce) || (seul ? liens[0] : null); if (!lien) return null;
  return { ...lien, seul, titre: seul ? titrePartage(reste) : "" };
}
/** « Regardez cette offre : Cariste H/F chez Transports Exemple » → « Cariste H/F chez Transports Exemple ». */
const titrePartage = (t) => t.replace(/^(?:.{0,60}?(?:offre|annonce|poste|job|emploi)[^:]{0,40}:\s*)/i, "").replace(/[\s:·|,;–-]+$/, "").trim().slice(0, 140);
/** Comment nommer le lien à l'écran : le site reconnu, sinon son domaine, jamais un nom écrit par quelqu'un d'autre. */
export const nomDuSite = (l) => (l ? l.site || l.hote : "");
