// Proximité rapide entre un CV et une offre, calculée sur l'appareil, sans IA ni quota.
// Sert à trier une liste d'offres ; le vrai score reste celui de l'analyse complète.
// Commun à l'extension et à l'appli mobile.

const STOP = new Set(("les des une un le la de du et en au aux pour par sur avec dans vous nous votre vos notre nos est sont ses son sa ce cette ces qui que quoi dont ou où plus moins tres très bien etre être avoir fait faire leur leurs ainsi afin chez entre sans sous tout tous toute toutes autre autres comme mais donc car pas ne se il elle ils elles on lui eux aussi selon vers depuis lors cas type temps jour jours mois ans annee année annees années heure heures "
  + "poste postes mission missions profil profils entreprise entreprises societe société equipe équipe equipes équipes candidat candidate candidats candidature recherche recherchons recrute recrutons rejoindre rejoignez offre offres emploi emplois travail travailler activite activité activites activités sein cadre niveau "
  + "experience expérience experiences expériences minimum souhaite souhaitée souhaitee souhaitees appreciee appréciée apprecie apprécié requis requise exige exigé contrat cdi cdd interim intérim salaire horaires horaire semaine poste lieu date debut début h/f f/h hf "
  + "assurer assurez participer participez etes êtes serez sera seront aurez avez etre devrez pouvez savoir capacite capacité qualite qualité qualites qualités bonne bonnes bon bons grande grand nouveau nouvelle nombreux principales principaux "
  + "utilisation the and for with you our "
  // Les mots qui disent le niveau d'une demande ne sont pas des compétences (« SQL indispensable » : c'est « SQL » qui compte).
  + "indispensable indispensables obligatoire obligatoires obligatoirement imperatif imperative imperatifs imperatives imperativement necessaire necessaires requises exigee exiges exigees exigence exigences demande demandee demandes demandees prerequis incontournable incontournables "
  + "souhaites souhaitable souhaitables apprecies appreciees appreciable facultatif facultative facultatifs facultatives optionnel optionnelle optionnels optionnelles ideal ideale idealement preference atout atouts avantage serait seraient constitue bienvenu bienvenue bienvenus bienvenues inutile besoin aucun aucune faut bonus pas "
  + "maitrise maitriser maitrisez connaissance connaissances connaitre connaissez competence competences langage langages logiciel logiciels").split(/\s+/));
// Verbes trop génériques dans les compétences France Travail (« Gérer un stock » : c'est « stock » qui compte).
const VERBS = new Set("utiliser realiser effectuer appliquer mettre oeuvre assurer veiller respecter gerer preparer proceder identifier definir realisation utilisation application techniques technique regles regle".split(" "));
// Mots d'intitulé trop vagues pour être une compétence (« Employé de rayon » : c'est « rayon » qui compte).
const VAGUE_TITLE = new Set("employe employee agent agente equipier equipiere collaborateur collaboratrice personnel salarie salariee poste".split(" "));
const GENERIC_TITLE = /^(stage|stagiaire|alternance|alternant|apprenti(ssage)?|cdd|cdi|int[ée]rim|job|emploi|b[ée]n[ée]volat|mission)$/i;
const NOT_TOOLS = new Set(["CDI", "CDD", "SMIC", "RTT", "TTC", "HT", "SARL", "SAS", "SA", "HF", "FH", "EUR", "PME", "TPE", "ETI", "RH", "AND", "THE"]);
const HEADING = /^(exp[ée]riences?(\s+professionnelles?)?|parcours(\s+professionnel)?|emplois?|stages?|formations?|dipl[ôo]mes?|[ée]tudes|comp[ée]tences|savoir-faire|langues?|centres? d'int[ée]r[êe]t|loisirs|int[ée]r[êe]ts|informatique|outils|certifications?|qualit[ée]s|profil|pr[ée]cisions|projets?)\s*:?$/i;
const EXP = /^(exp[ée]riences?(\s+professionnelles?)?|parcours(\s+professionnel)?|emplois?|stages?)\s*:?$/i;
const DATE = /^(\(?\s*)?((janv|f[ée]vr|mars|avr|mai|juin|juil|ao[ûu]t|sept|oct|nov|d[ée]c)[a-zéû]*\.?\s*)?(19|20)\d{2}(\s*[-–—à/]\s*(((janv|f[ée]vr|mars|avr|mai|juin|juil|ao[ûu]t|sept|oct|nov|d[ée]c)[a-zéû]*\.?\s*)?(19|20)\d{2}|aujourd'hui|présent|present|en cours))?\s*\)?$/i;

const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ---------- outils : C# n'est pas C++, et « Power BI » est un seul outil ---------- */
const NOMS = ["Power BI", "Power Query", "Power Automate", "Power Apps", "Excel", "Word", "PowerPoint", "Outlook", "SharePoint", "Python", "Java", "JavaScript", "TypeScript", "Kotlin", "Angular", "Vue.js", "Node.js", "Symfony", "Laravel", "Django", "Docker", "Kubernetes", "Terraform", "Ansible", "Linux", "Git", "GitLab", "GitHub", "Jira", "Confluence",
  "MySQL", "PostgreSQL", "MongoDB", "BigQuery", "Snowflake", "Databricks", "Qlik", "Talend", "Matlab", "Photoshop", "Illustrator", "InDesign", "Figma", "Canva", "Premiere Pro", "After Effects", "AutoCAD", "SolidWorks", "Revit", "SketchUp", "Salesforce", "HubSpot", "Cegid", "Silae", "WordPress", "PrestaShop", "Shopify", "Magento", "Google Analytics", "Google Ads"];
// Aussi des mots courants (« sage-femme ») : la majuscule est exigée, et rien ne suit avec un trait d'union.
const AMBIGUS = /(?<![\p{L}\d.+#-])(?:Sage|React|Swift|Looker|Blender)(?![\p{L}\d+#-])/gu;
const BORD_G = "(?<![\\p{L}\\d.+#])", BORD_D = "(?![\\p{L}\\d+#])";
const NOMMES = new RegExp(`${BORD_G}(?:${NOMS.map((n) => n.replace(/[.+]/g, "\\$&").replace(/ /g, "[ \\u00a0-]?")).sort((a, b) => b.length - a.length).join("|")})${BORD_D}`, "giu");
const COURTS = new RegExp(`${BORD_G}(?:[CF]#|C\\+\\+|(?:ASP)?\\.NET|U[XI]|QA)${BORD_D}`, "gu"), DOTNET = /(?<![\p{L}\d])(?:ASP)?\.NET(?![\p{L}\d])/gu;
const LANGAGE_C = /(?<![\p{L}\d])[Ll]angages? C(?![\p{L}\d+#'’])|(?<![\p{L}\d+#'’.])C(?=\s*(?:\/|,|et|ou)\s*C(?:\+\+|#))|(?<=C(?:\+\+|#)\s*(?:\/|,|et|ou)\s*)C(?![\p{L}\d+#'’])/gu;
const PERMIS = /(?<![\p{L}])permis (?:de conduire )?([A-E][1E]{0,2})(?![\p{L}\d'’])/giu;
const SIGLE = new RegExp(`${BORD_G}[A-Z][A-Z0-9]{1,7}${BORD_D}`, "gu");
/** Les outils nommés dans un texte : [{ cle, label }]. La clé garde ce qui distingue (« c# », « c++ », « power bi »). */
function outilsDe(texte) {
  const t = String(texte || ""), l = [], pris = [];
  const prendre = (re, cle, label) => { for (const m of t.matchAll(re)) { const a = m.index, b = a + m[0].length; if (pris.some(([x, y]) => a < y && b > x)) continue; pris.push([a, b]); l.push({ cle: cle(m), label: label ? label(m) : m[0], sigle: re === SIGLE }); } };
  prendre(NOMMES, (m) => fold(m[0]).replace(/[^a-z0-9]/g, ""));
  prendre(AMBIGUS, (m) => fold(m[0]));
  prendre(LANGAGE_C, () => "langage c", () => "Langage C");
  prendre(COURTS, (m) => fold(m[0])); prendre(DOTNET, () => ".net");
  prendre(PERMIS, (m) => `permis ${fold(m[1])}`, (m) => `Permis ${m[1].toUpperCase()}`);
  prendre(SIGLE, (m) => fold(m[0]));
  return l;
}

/* ---------- niveau : ce que l'annonce exige, apprécie ou ne demande pas ---------- */
const NON = /\b(?:non|pas|ni|plus|jamais)\b(?: [\w+#]+){0,2}? (?:requise?s?|exigee?s?|obligatoires?|necessaires?|indispensables?|demandee?s?|imperati\w+|attendue?s?|prerequis)\b|\b(?:pas|aucun|sans) besoin d\w*\b|\binutiles?\b|\baucune? (?:[\w+#]+ ){0,7}(?:requise?|exigee?|demandee?|necessaire|attendue?)\b/;
const PLUS = /\b(?:souhaitee?s?|souhaitables?|apprecie(?:e|s|es)?|appreciables?|apprecierions|facultati\w+|optionnel\w*|idealement|l ideal|(?:de|par) preference|bienvenue?s?|bonus|atouts?|nice to have|(?:un|le|les|petite?|vrai|gros|reel) (?:plus|avantages?))\b/;
const EXIGE = /\b(?:requise?s?|exigee?s?|exigences?|obligatoire\w*|indispensables?|imperati\w+|(?:est|sont|etre) (?:absolument )?necessaires?|incontournables?|demandee?s?|prerequis|must have|il (?:vous |te )?faut)\b/;
const lireNiveau = (t) => { const f = fold(t).replace(/[^a-z0-9+#]+/g, " "); return NON.test(f) ? "non" : PLUS.test(f) ? "plus" : EXIGE.test(f) ? "exige" : null; };
const EN_TETE = /^[^\p{L}\d]*(?:exig|requis|obligatoire|indispensable|imp[ée]rati|pr[ée]requis|souhait|appr[ée]ci|id[ée]al|facultati|optionnel|atout|bonus|les plus|un plus|de pr[ée]f[ée]rence|il (?:vous |te )?faut)/iu;
const MARQUES = new RegExp("(?:" + [NON, PLUS, EXIGE].map((r) => r.source).join("|") + ")", "g");
/** Coupe l'annonce en bouts qui ont chacun un seul niveau : « VBA requis, SQL apprécié » en donne deux. */
function morceaux(texte) {
  const sortie = []; let titre = null;
  for (const ligne of String(texte || "").split(/\r?\n/)) {
    if (!ligne.trim()) { titre = null; continue; }
    const nue = ligne.replace(/^[\s•·▪*✅–—-]+/u, "").trim();
    // « Compétences appréciées : » donne son niveau aux lignes qui suivent.
    if (nue.length <= 60 && (/:$/.test(nue) || (nue.split(/\s+/).length <= 4 && !outilsDe(nue).length)) && !/[.;,]/.test(nue.slice(0, -1))) { titre = lireNiveau(nue); if (/:$/.test(nue) || titre) continue; }
    for (const phrase of nue.split(/[;•!?]|\.(?=\s|$)|\s[–—-]\s/)) {
      const bouts = [];
      for (const b of phrase.replace(/\(([^)]*)\)/g, ", $1,").split(/,|\bmais\b|\bpar contre\b/i)) {
        // Deux niveaux dans le même bout (« VBA requis et SQL apprécié ») : on coupe après le premier.
        const plat = fold(b).replace(/[^a-z0-9+#]/g, " "), marques = [...plat.matchAll(MARQUES)];
        if (plat.length === b.length && marques.length > 1 && !EN_TETE.test(b)) { let d = 0; for (const m of marques.slice(0, -1)) { const f = m.index + m[0].length; bouts.push(b.slice(d, f)); d = f; } bouts.push(b.slice(d)); } else if (b.trim()) bouts.push(b);
      }
      const l = bouts.map((t) => ({ t, n: lireNiveau(t), tete: EN_TETE.test(t), vide: !outilsDe(t).length && !words(t).length }));
      l.forEach((x, i) => {
        if (x.vide && x.n && i && !l[i - 1].n) l[i - 1].n = x.n;                         // « Permis B (non requis) »
        else if (x.vide && x.n === "plus" && i && l[i - 1].n === "non") l[i - 1].n = "plus"; // « pas obligatoire mais apprécié »
      });
      l.forEach((x, i) => {
        if (x.n) return;
        const apres = l.slice(i + 1).find((y) => y.n), avant = l.slice(0, i).reverse().find((y) => y.n);
        x.n = apres && !apres.tete && l.slice(i + 1, l.indexOf(apres)).every((y) => y.t.trim().split(/\s+/).length <= 5) && x.t.trim().split(/\s+/).length <= 5 ? apres.n : avant?.tete ? avant.n : titre;
      });
      for (const x of l) sortie.push({ texte: x.t, niveau: x.n });
    }
  }
  return sortie;
}

const words = (s) => fold(s).split(/[^a-z0-9+#]+/).filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
export const stem = (w) => { const v = w.replace(/(s|x)$/, ""); return v.length > 6 ? v.slice(0, 6) : v; };
const stems = (s) => new Set(words(s).map(stem));

/** Intitulés de poste tirés de la partie « Expériences » du CV (3 au plus), sinon ses compétences. */
export function cvSearchTerms(cvText, max = 3) {
  const lines = String(cvText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const titles = []; let inExp = false; let skills = [];
  for (const raw of lines) {
    const line = raw.replace(/^[#*\s]+|[*\s]+$/g, "");
    if (HEADING.test(line)) { inExp = EXP.test(line); if (/^comp[ée]tences|outils|informatique/i.test(line)) inExp = "skills"; continue; }
    if (inExp === "skills") { skills.push(...line.replace(/^[-•·*]\s*/, "").split(/[,;·•|]/).map((x) => x.trim()).filter((x) => x.length >= 2 && x.length <= 40)); continue; }
    if (!inExp || /^[-•·*]/.test(line)) continue;
    const parts = line.split(/\s+[—–-]\s+|\s*\|\s*|,\s+|\s+chez\s+|\s+@\s+|\s*:\s+/i).map((p) => p.replace(/\((?:[^)]*\d{4}[^)]*)\)/g, "").trim()).filter(Boolean);
    const title = parts.find((p) => !GENERIC_TITLE.test(p) && !DATE.test(p) && !/\d{4}/.test(p) && p.split(/\s+/).length <= 6 && p.length >= 3 && p.length <= 50);
    if (title && !titles.some((t) => fold(t) === fold(title))) titles.push(title.replace(/\s*\(.*$/, ""));
    if (titles.length >= max) break;
  }
  return (titles.length ? titles : skills).slice(0, max);
}

// Un niveau écrit l'emporte sur une simple mention ; « exigé » quelque part l'emporte sur le reste.
const FORCE = ["exige", "plus", "non", null];
/** Ce qu'on sait d'un mot ou d'un outil : son niveau, et s'il est aussi cité sans niveau (dans les missions, par exemple). */
function noter(carte, cle, niveau, label) {
  const x = carte.get(cle) || { niveau: null, cite: 0, label, n: 0 };
  if (FORCE.indexOf(niveau) < FORCE.indexOf(x.niveau)) x.niveau = niveau;
  if (niveau === null) x.cite++; if (niveau === null || niveau === "exige") x.n++;
  carte.set(cle, x); return x;
}
const facultatif = (x) => x.niveau === "plus" || x.niveau === "non";

// Compétences de la fiche France Travail : « Tenue de caisse (souhaité) », « VBA apprécié », ou { libelle, exigence: "S" }.
// Le niveau se lit comme dans le texte libre, puis se retire du nom : la puce dit « Tenue de caisse ».
const MOT_NIVEAU = "(?:exig|requi|obligatoire|indispensable|imp[ée]rati|n[ée]cessaire|souhait|appr[ée]ci|facultati|optionnel)\\p{L}*|(?:un |le )?(?:petit |vrai |gros )?(?:plus|atout|bonus)";
const NIVEAU_FIN = new RegExp(`[\\s,:;(–-]+(?:(?:serai(?:t|ent)|est|sont|non|pas|absolument|fortement|très)\\s+)*(?:${MOT_NIVEAU})\\s*\\)?[\\s.]*$`, "iu"), NIVEAU_DEBUT = new RegExp(`^\\s*(?:(?:${MOT_NIVEAU})\\s*:|id[ée]alement[\\s,:]|de pr[ée]f[ée]rence[\\s,:])\\s*`, "iu");
const texteDe = (c) => String((typeof c === "object" ? c?.libelle : c) ?? "").replace(/\s+/g, " ").trim();
function lireCompetence(c) {
  const t = texteDe(c), label = t.replace(NIVEAU_FIN, "").replace(NIVEAU_DEBUT, "").trim();
  // « SQL requis, VBA apprécié » dans un seul libellé : deux demandes, deux niveaux.
  const bouts = c?.exigence ? [] : morceaux(t).filter((x) => x.texte.trim());
  if (bouts.length > 1 && bouts.every((x) => x.niveau) && new Set(bouts.map((x) => x.niveau)).size > 1) return bouts.flatMap((x) => lireCompetence(x.texte));
  return { label: words(label).length || outilsDe(label).length ? label : t, niveau: { E: "exige", S: "plus" }[c?.exigence] || lireNiveau(t) };
}
/** Les compétences de la fiche en clair, niveau compris : une par ligne, l'analyse les lit alors une par une. */
export const libellesDe = (skills) => (skills || []).map((c) => { const t = texteDe(c), n = { E: "exigé", S: "souhaité" }[c?.exigence]; return t && n && !lireNiveau(t) ? `${t} (${n})` : t; }).filter(Boolean);

function offerTerms(offer) {
  const terms = [], vus = new Set(), titre = String(offer.title || ""), outils = new Map(), mots = new Map(), exiges = new Set();
  for (const o of outilsDe(titre)) if (!o.sigle || (!NOT_TOOLS.has(o.label) && words(o.label).length)) noter(outils, o.cle, null, o.label);
  for (const { texte, niveau } of morceaux(offer.text)) {
    for (const o of outilsDe(texte)) if (!o.sigle || (!NOT_TOOLS.has(o.label) && words(o.label).length)) noter(outils, o.cle, niveau, o.label);
    const court = niveau === "exige" && words(texte).length <= 4; // « Anglais exigé » : court, mais demandé
    for (const m of texte.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿ'’-]{4,}/g)) {
      const w = words(m[0])[0]; if (!w || /(ez|ons)$/.test(w)) continue; // « vous réalisez », « nous proposons » : des verbes, pas des compétences
      const st = stem(w); noter(mots, st, niveau, m[0].replace(/^[ld]['’]/i, "")); if (court) exiges.add(st);
    }
  }
  const add = (label, weight, kind, x) => {
    let st = [...stems(label)];
    const strong = st.filter((s) => !VERBS.has(s) && ![...VERBS].some((v) => stem(v) === s));
    if (strong.length) st = strong;
    const key = st.sort().join(" ");
    if (!key || vus.has(key)) return;
    if (kind !== "competence" && terms.some((t) => st.every((s) => t.stems.includes(s)))) return;
    vus.add(key); terms.push({ label: label.trim(), weight, kind, stems: st, niveau: x?.niveau || null, facultatif: !!x && facultatif(x) });
  };
  const outil = (cle, x, weight) => {
    if (vus.has("o " + cle)) return;
    vus.add("o " + cle); for (const s of stems(x.label)) vus.add(s);
    terms.push({ label: x.label, weight, kind: "outil", stems: [], cle, niveau: x.niveau, facultatif: facultatif(x) });
  };
  const fiche = (offer.skills || []).flatMap(lireCompetence).filter((c) => c.label && c.niveau !== "non");
  const deFiche = ({ label, niveau }) => {
    const os = outilsDe(label).filter((o) => !o.sigle || (!NOT_TOOLS.has(o.label) && words(o.label).length));
    if (os.length && words(label).length <= os.length + 1) for (const o of os) { const x = outils.get(o.cle) || { niveau: null, label: o.label, cite: 0 }; outil(o.cle, niveau ? { ...x, niveau: x.niveau === "exige" ? "exige" : niveau } : x, 3); }
    else add(label, 3, "competence", niveau ? { niveau } : null);
  };
  fiche.filter((c) => c.niveau !== "plus").forEach(deFiche);
  for (const [cle, x] of outils) if (!facultatif(x)) outil(cle, x, x.niveau === "exige" ? 3 : 2);
  for (const w of titre.replace(/\(.*?\)|\bH\s*\/\s*F\b|\bF\s*\/\s*H\b/gi, "").split(/[\s/,–—-]+/)) if (words(w).length && !VAGUE_TITLE.has(fold(w))) add(w, 2, "intitule", null);
  for (const st of exiges) add(mots.get(st).label, 2, "mot", mots.get(st));
  // Les mots cités sans niveau : les plus fréquents, puis les plus longs. Une mention facultative n'y prend pas de place.
  const order = [...mots].filter(([st, x]) => x.n && !exiges.has(st)).sort((a, b) => b[1].n - a[1].n);
  const frequent = order.filter(([, x]) => x.n >= 2).slice(0, 10);
  const rare = order.filter(([, x]) => x.n === 1 && x.label.length >= 8).slice(0, Math.max(0, 6 - frequent.length));
  for (const [, x] of [...frequent, ...rare]) add(x.label, 1, "mot", x);
  fiche.filter((c) => c.niveau === "plus").forEach(deFiche);
  // En dernier, ce qui est facultatif : un outil aussi cité dans les missions garde son poids s'il est dans le CV.
  for (const [cle, x] of outils) if (x.niveau === "plus" || (x.niveau === "non" && x.cite)) outil(cle, x, x.cite ? 2 : 1);
  for (const [, x] of mots) if (x.niveau === "plus" && !x.n && x.label.length >= 5) add(x.label, 1, "mot", x);
  return terms;
}

/**
 * Proximité 0–100, points communs et termes de l'offre absents du CV.
 * Ce que l'annonce dit facultatif compte s'il est dans le CV, et ne retire jamais rien s'il n'y est pas (`bonus`).
 * `score` vaut null quand l'annonce ne demande rien de lisible : ni 0 %, ni 100 %.
 */
export function jobFit(cvText, offer) {
  const cv = stems(cvText), outils = new Set(outilsDe(cvText).map((o) => o.cle)), mots = new Set(fold(cvText).split(/[^a-z0-9+#]+/));
  let got = 0, total = 0; const common = [], missing = [], bonus = [];
  for (const t of offerTerms(offer)) {
    const ok = t.cle ? outils.has(t.cle) || (/^[a-z0-9]{3,}$/.test(t.cle) && mots.has(t.cle)) : t.stems.filter((s) => cv.has(s)).length / t.stems.length >= 0.6;
    if (!ok && t.facultatif) { if (t.niveau === "plus") bonus.push(t); continue; }
    total += t.weight; if (ok) { got += t.weight; common.push(t); } else missing.push(t);
  }
  const score = total ? Math.round((100 * got) / total) : null;
  const rank = { competence: 0, outil: 1, intitule: 2, mot: 3 };
  const order = (a, b) => (b.niveau === "exige") - (a.niveau === "exige") || rank[a.kind] - rank[b.kind] || b.weight - a.weight;
  const noms = (l) => l.sort(order).slice(0, 8).map((t) => t.label);
  return {
    score,
    level: score === null ? "Peu d'indications" : score >= 50 ? "Très proche" : score >= 25 ? "Proche" : "À explorer",
    common: noms(common), missing: noms(missing), bonus: noms(bonus),
  };
}

// Une annonce sans demande lisible passe après celles qui ont un point commun, avant celles qui n'en ont aucun.
const rang = (o) => o.fit.score ?? 0.5;
/** Classe les offres de la plus proche à la moins proche du CV. */
export function rankOffers(cvText, offers) {
  return (offers || []).map((o) => ({ ...o, fit: jobFit(cvText, o) })).sort((a, b) => rang(b) - rang(a));
}
