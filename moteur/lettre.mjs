// La lettre de motivation assortie au CV. Aucun appel à l'IA : elle reprend ce qui est écrit dans le CV, et rien d'autre.
// Avec une annonce, elle répond aux exigences que le CV prouve ; les autres sont rendues à part, pour être montrées à la personne sans être écrites.
// Ce que le CV ne peut pas savoir (l'entreprise, la raison de postuler là) reste un [blanc] à remplir.
import { profilCible, ecart, missionsVues } from "./profil-cible.mjs";
import { sansFormule } from "./bases.mjs";
import { SECTIONS, BLANC } from "./modeles-cv.mjs";
import { de } from "./francais.mjs";
import { estPoste } from "./lire-cv.mjs";
import { repereMetier } from "./reperes.mjs";
import { METIERS } from "./metiers.mjs";
import { fold, racinesDe } from "./mots.mjs";
import { gestesDe, seSuffit, estVide } from "./gestes.mjs";
export { de };   // une page gardée en mémoire par le navigateur peut encore le demander ici

const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Minuscule au premier mot, sauf un sigle ou un nom propre d'une seule lettre (« SAP », « CAP »). */
const min = (s) => (/^([A-ZÀ-Ü][a-zà-ü'’-]|[ÀÉ] )/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const pli = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const net = (s) => String(s || "").replace(/\s+/g, " ").trim().replace(/\s*[.;,:]+$/, "");
const bon = (s) => !!s && !!String(s).trim() && !BLANC.test(s);
/** « a, b et c », ou « a ; b ; c » quand un élément contient déjà une virgule ou un « et ». */
const enumerer = (l) => (l.length < 2 ? l.join("") : l.some((x) => x.includes(",")) ? l.join(" ; ") : l.slice(0, -1).some((x) => / et /.test(x)) || / et /.test(l[l.length - 1]) ? l.join(", ") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`);

/* ---------- le CV en texte simple : pour l'atelier, et pour chercher les preuves ---------- */
export function texteDuCv(cv, caches = []) {
  const l = [cv.nom, cv.titre, cv.contact, cv.profil].filter(bon);
  const rub = (id, lignes) => { if (lignes.length && !caches.includes(id)) l.push("", { experiences: "Expériences", divers: "Informations utiles" }[id] || SECTIONS[id], ...lignes); };
  rub("experiences", cv.experiences.filter((x) => x.poste || x.details.some(bon)).flatMap((x) => [`${x.dates ? x.dates.replace(/Aujourd/, "aujourd") + " : " : ""}${[x.poste, x.lieu].filter(bon).join(", ")}`, ...x.details.filter(bon).map((d) => `- ${d}`)]));
  for (const id of ["formation", "competences", "qualites", "langues", "divers"]) rub(id, cv[id].filter(bon));
  return l.join("\n").trim();
}

/* ---------- dates ---------- */
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const quand = (d) => { const m = /^(\d{1,2})\/(\d{4})$/.exec(d); return m && MOIS[m[1] - 1] ? `${MOIS[m[1] - 1]} ${m[2]}` : d; };
/** « 2022 – Aujourd'hui » : { debut, fin, encours }. Rien si les dates ne se lisent pas. */
export function periode(dates) {
  const m = /((?:\d{1,2}\/)?(?:19|20)\d{2})\s*(?:[-–—]|à|:)\s*((?:\d{1,2}\/)?(?:19|20)\d{2}|aujourd|auj|pr[ée]sent|en cours|maintenant)?/i.exec(dates || "");
  const seul = !m && /((?:\d{1,2}\/)?(?:19|20)\d{2})/.exec(dates || "");
  if (seul) return { debut: quand(seul[1]), fin: /depuis/i.test(dates) ? "" : quand(seul[1]), encours: /depuis/i.test(dates) };
  if (!m) return null;
  const encours = !!m[2] && !/\d/.test(m[2]);
  return { debut: quand(m[1]), fin: encours || !m[2] ? "" : quand(m[2]), encours };
}
const duree = (p) => (!p ? "" : p.encours ? `depuis ${p.debut}` : !p.fin || p.fin === p.debut ? `en ${p.debut}` : `${de(p.debut)} à ${p.fin}`);

/* ---------- phrases ---------- */
// Un stage, une alternance : on les a faits. Tout autre intitulé est un métier qu'on exerce.
const FAITS = [[/^stage\b/i, "un"], [/^alternance\b/i, "une"], [/^apprentissage\b/i, "un"], [/^missions? d/i, "une"], [/^(service civique|job|contrat|bénévolat|remplacement)\b/i, "un"], [/^intérim\b/i, "de l'"]];
const role = (poste, encours) => { const p = min(net(poste)), f = FAITS.find(([re]) => re.test(p)); return f ? `${encours ? "je fais" : "j'ai fait"} ${f[1]}${f[1].endsWith("'") ? "" : " "}${p}` : encours ? `je travaille comme ${p}` : `j'étais ${p}`; };
/** « OUVRIER PAYSAGISTE » se lit « ouvrier paysagiste » dans une phrase ; « SSIAP », « BTP », « CACES » restent en capitales. */
const calme = (s) => (/\p{Ll}/u.test(s) || s.length < 8 ? s : s.split(" ").map((w, i) => (/^(SSIAP|CACES|HACCP|AFGSU|CNAPS|PHP|\p{Lu}{1,3}\d*|\p{Lu}*\d\S*)$/u.test(w) && !/^(DE|DU|DES|LA|LE|LES|ET|EN|A|À|AU|AUX|SUR|UN|UNE|OU|BUS|CAR|BAR|SPA|VIN|VIE|PUB)$/.test(w) ? w : i && w === "DE" && i === s.split(" ").length - 1 ? w : i ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase())).join(" "));
/* Le métier et l'employeur ne sont pas toujours écrits dans le même ordre : « SARL Martin, Lille », puis « Ouvrier plaquiste » en dessous.
   La lettre dit « j'étais ouvrier plaquiste (SARL Martin, Lille) », jamais « j'étais SARL Martin ». Quand le métier n'est pas écrit, elle dit seulement où. */
const A_LA = /^(clinique|mairie|commune|communaut[ée]|brasserie|pizzeria|pharmacie|boulangerie|p[âa]tisserie|r[ée]sidence|laiterie|verrerie|menuiserie|cr[èe]che|ferme|soci[ée]t[ée]|filature|fromagerie|maison|librairie|coop[ée]rative|sucrerie|fonderie|imprimerie|jardinerie|blanchisserie|polyclinique|scierie)\b/i;
const AU = /^(restaurant|magasin|supermarch[ée]|cabinet|garage|coll[èe]ge|lyc[ée]e|centre|groupe|salon|camping|domaine|caf[ée]|bar|cin[ée]ma|mus[ée]e|ch[âa]teau|foyer|bureau|laboratoire|minist[èe]re|d[ée]p[ôo]t|studio)\b/i;
const A_L = /^(h[ôo]pital|h[ôo]tel|[ée]cole|ehpad|auto[- ][ée]cole|association|agence|entreprise|auberge|usine|atelier|universit[ée]|office)\b/i, AUX = /^(transports|p[ée]pini[èe]res|paysages|[ée]tablissements|ateliers|jardins|menuiseries|carrelages|cars|galeries|fromageries|laiteries)\b/i;
const CHEZ = /^(sarl|sas|sasu|eurl|earl|gaec|scea|scop|ets|sa)\b/i, employeur = (t) => [A_LA, AU, A_L, AUX, CHEZ].some((re) => re.test(t)) || /^(?:la |le |les |l['’]|au |aux |chez )\p{Lu}/iu.test(t) && /\s\p{Lu}|['’]\p{Lu}/u.test(t) || (t.match(/(?:^|[\s'’-])\p{Lu}[\p{L}]{2,}/gu) || []).length > 1;
const ou = (t) => (A_LA.test(t) ? `à la ${t}` : AU.test(t) ? `au ${t}` : A_L.test(t) ? `à l'${t}` : AUX.test(t) ? `aux ${t}` : `chez ${t}`);
const sansPuce = (d) => String(d).replace(/^[\s>\-–•*·→.,;:]+(?=\S)/, ""), INTERTITRE = /^[^\p{Ll}\d]{4,40}$/u;
let NOMS; const nomDeMetier = (p) => (NOMS ||= new Set(METIERS.flatMap((m) => [m.nom, ...m.alias]).map(pli))).has(pli(p));   // « Office manager » est un métier, « Office de tourisme » un employeur
function situation(e) {
  const p = calme(net(e.poste).replace(/^[\s.,;:–-]+/, "").replace(/ (?=[.,])/g, "").replace(/\s*·\s*$/, "").replace(/^(?:avant|auparavant|ensuite|puis|d['’]abord),?\s+(?=j['’]|je )/i, "")), l = net(net(e.lieu).replace(/(^|,)\s*·\s*/g, "$1 ")), coupe = e.details.findIndex((d) => INTERTITRE.test(String(d).trim())), details = (coupe > 0 ? e.details.slice(0, coupe) : e.details.filter((_, i) => i !== coupe)).map(sansPuce).filter((d) => !/^employeur\b/i.test(d)), t = (x) => ({ poste: "", lieu: "", details, sur: true, ...x });   // sous un intertitre (« SPORTS »), ce n'est plus le poste
  if (/^(je |j['’])/i.test(p)) return t({ dit: min(p), sur: p.split(" ").length > 3 });
  // « à Bron, comme éducatrice de jeunes enfants », « Valmeyran, barbier » : la ville d'abord, le métier ensuite.
  const v = /^(?:à )?(\p{Lu}[\p{L}'’-]+), (?:comme )?([^.]+)/u.exec(p); if (v && estPoste(v[2]) && !estPoste(v[1]) && !nomDeMetier(v[1])) return t({ poste: v[2], lieu: [l, v[1]].filter((x) => bon(x) && !/^(je |j['’])/i.test(x)).join(", ") });
  if (nomDeMetier(p)) return t({ poste: p, lieu: l });
  if (/^(plusieurs|divers|différent)/i.test(p)) return t({ chez: `pour ${min(p)}`, lieu: l });
  if (/^(tondeuse|débroussailleuse|perceuse|visseuse|ponceuse|meuleuse|nacelle|chariot|logiciels?|outils?|machines?)\b/i.test(p)) return t({ poste: p, lieu: l, sur: false });
  // Le métier est au début de la première ligne : « Pizzaiolo. Four à bois… », sous « La Tavola, Montpellier ».
  const m = /^([^.,;:(]{4,60})(?:[.,;:]\s+|$)/.exec(details[0] || ""), dedans = m && bon(l) && estPoste(m[1]) && !/^(je |j['’]|aide (à|a|au|aux)\b|accompagn|\p{L}+(age|tion|ment)\b)/iu.test(m[1]);
  const maison = [A_LA, AU, A_L, AUX, CHEZ].some((re) => re.test(p)), tache = /^(?!motion\b)\p{L}+(age|tion|ment)\b/iu.test(p) && !FAITS.some(([re]) => re.test(p));
  if (bon(l) && /^(?:\p{Lu}\p{Ll}*iers|Montpellier)$/u.test(p) && !dedans) return t({ chez: ou(l), lieu: p });   // Béziers, Poitiers : une ville, pas un métier au pluriel
  // « Livreur installateur », puis « Sud Confort Services, Marignane » en dessous : la première ligne dit où.
  if (!bon(l) && estPoste(p) && !maison && !tache && details[0]?.length < 60 && !/ (et|pour|avec|sur|dans) /.test(details[0]) && (/^(?:\p{Lu}[\p{L}'’-]*\s?){2,}, \p{Lu}/u.test(details[0]) || ([A_LA, AU, A_L, AUX, CHEZ].some((re) => re.test(details[0])) && /\s\p{Lu}/u.test(details[0])))) return t({ poste: p, lieu: net(details[0]), details: details.slice(1) });
  if ((estPoste(p) && !maison && !tache && !(dedans && /^\p{Lu}\p{Ll}+$/u.test(p) && !repereMetier(p))) || FAITS.some(([re]) => re.test(p)) || !bon(p)) return t({ poste: p, lieu: l });
  if (/^(en|chez|au|aux|à) /i.test(p)) return t({ dit: null, chez: min(p), lieu: l });
  if (bon(l) && l.length < 50 && estPoste(l)) return t({ poste: l, lieu: p });
  if (dedans) return t({ poste: m[1], lieu: [l, p].filter(bon).sort((a, b) => employeur(b) - employeur(a)).join(", "), details: [details[0].slice(m[0].length), ...details.slice(1)].filter((x) => x.trim()) });
  if (tache && bon(l)) { const [ici, ...suite] = l.split(", "); return t({ chez: ou(ici), lieu: suite.join(", "), details: [p, ...details] }); }
  if (tache) return t({ fait: min(p), lieu: "" });
  if (employeur(p)) return t({ chez: ou(p), lieu: l });
  if (bon(l) && employeur(l) && /^\p{Lu}\p{Ll}+$/u.test(p)) return t({ chez: ou(l), lieu: p });
  return t({ poste: p, lieu: l, sur: !!repereMetier(p) });
}
/* Un CV écrit en paragraphes : on n'en recopie pas la page, on garde les phrases qui parlent de l'offre, mot pour mot. */
const PHRASE = /(?<=[^\s.]{2}[.!?])(?<!\b(?:M|Mme|Mlle|Dr|Me|St|Ste|env|ex|etc|cat|réf|tél|janv|févr|avr|juil|sept|oct|nov|déc)\.)\s+(?=[\p{Lu}«\d])/u, enPhrases = (d) => String(d).split(PHRASE).map((x) => x.trim()).filter(Boolean);
const JE = /^(?:je\s|j['’])|[\s,;:](?:je\s|j['’])/i;
// Une phrase qui renvoie à celle d'avant (« Avec un script, je les guidais ») ne se cite pas seule ; la fin d'un contrat ne se raconte pas ici.
const SEULE = (x) => !/^(?:comme|permis|et|mais|puis|ensuite|enfin|il|elle|ils|elles|cela|ça|ce|cette|ces|c['’]|celui|celle|ceux|celles|aussi|pareil|là|le tout|parfois|sinon)(?=[\s'’,])/i.test(x) && !/^[\s,]?(?:je\s|j['’])(?:(?:vais|peux|dois|pouvais|devais|allais|viens|venais)\s)?(?:l['’]|(?:les|le|la|lui|leur|en)\s)/i.test(x.slice(Math.max(0, x.search(/(?:^|[\s,])(?:je\s|j['’])/i)))) && !/\b(?:cess[ée]|licenci|liquidation|démission|fermeture d(?:e l['’]entreprise|u site)|rachat|a fermé|contrat (?:arrêté|rompu|non renouvelé|interrompu)|m['’]occuper de m(?:a|on|es) (?:mère|père|parents?|enfants?|fils|fille|famille|conjointe?|mari|femme)|au départ du|noté sur|mon contrat)/i.test(x);
/** Ce qu'une ligne du CV a de commun avec l'offre : une mission qu'elle montre, puis les mêmes gestes, puis les mêmes mots. */
function jugeDe(offre, vues) {
  const serre = (t) => fold(t).replace(/[^a-z0-9]+/g, " ").trim(), cites = vues.filter((m) => m.preuve).map((m) => [serre(m.preuve.replace(/…$/, "")), m.statut === "presente" ? 2 : 1]);
  const f = fold(offre), g = gestesDe(f), m = new Set(racinesDe(offre).filter((w) => !estVide(w)));
  return (t) => { const k = [...gestesDe(fold(t))].filter((x) => g.has(x)), n = racinesDe(t).filter((w) => m.has(w) && w.length > 3).length; const s = serre(t); return cites.reduce((a, [p, v]) => a + (s.includes(p) || p.includes(s) ? v : 0), 0) + k.reduce((a, x) => a + (seSuffit([x]) ? 1 : 0.5), 0) + Math.min(n, 4) * 0.4; };
}
/** L'employeur entre parenthèses, sauf s'il y en a déjà : jamais l'une dans l'autre. */
const lieuDit = (x) => (!bon(x.lieu) ? "" : /[()]/.test(x.poste || x.chez || "") || /[()]/.test(x.lieu) ? `, ${x.lieu}` : /^En intérim\b/.test(x.lieu) ? ` ${min(x.lieu)}` : ` (${/^(?:Une?|Deux|Trois|Quatre|Cinq|Des|Plusieurs|Particuliers?|Familles?)\s/.test(x.lieu) ? min(x.lieu) : x.lieu})`);
/** « je travaille comme caissier (Marché Test, Lille) », « j'ai travaillé à la Clinique Test (Lille) ». */
const occupation = (x, encours) => { const l = lieuDit(x); return x.dit ? x.dit : x.chez ? `${encours ? "je travaille" : "j'ai travaillé"} ${x.chez}${l}` : x.fait ? `${encours ? "je fais ce travail" : "j'ai fait ce travail"} : ${x.fait}` : `${role(x.poste, encours)}${l}`; };
/** Une ligne de CV dans une phrase : « Encaissement : 120 clients par jour » devient « encaissement (120 clients par jour) ». */
const dansPhrase = (d) => min(net(d).replace(/^([^:()]+)\s:\s([^():]+)$/, "$1 ($2)").split(/(?<!\([^)]*)\s:\s/)[0]);
/** Les lignes à citer : celles qui répondent le mieux à l'offre, dans l'ordre du CV. Sans offre, les premières. */
function choisir(details, max, place, juge) {
  const u = details.filter(bon).flatMap((d) => { const p = enPhrases(d); return p.length > 1 ? p.map((t) => ({ t, prose: true })) : [{ t: d, prose: JE.test(d) }]; }).map((x, i) => ({ ...x, i, n: juge === RIEN ? 0 : juge(x.t) + (x.prose ? 0 : [1, 0.5][i] || 0) - x.t.length / 400 }));
  const prose = u.filter((x) => x.prose).length * 2 > u.length, bons = u.filter((x) => x.prose === prose && (!prose || SEULE(x.t))), liste = bons.length ? bons : u.filter((x) => x.prose === prose);
  const tri = [...liste].sort((a, b) => (Math.max(b.n, 0.4) - Math.max(a.n, 0.4)) || a.i - b.i), l = []; let n = 0;
  for (const x of tri) { if (prose && l.length > 1 && juge !== RIEN && x.n < 0.3) break; const t = prose ? net(x.t) : dansPhrase(x.t); if (l.length >= max || (l.length && n + t.length > place)) { if (juge === RIEN) break; continue; } l.push({ ...x, t }); n += t.length; }
  return { prose, l: l.sort((a, b) => a.i - b.i).map((x) => x.t) };
}
const RIEN = () => 0;
function parExperience(e, rang, avant, juge = RIEN) {
  const p = periode(e.dates), s = situation(e), { prose, l: d } = s.fait || s.dit ? { l: [] } : choisir(s.details, rang ? 2 : 3, juge === RIEN ? (rang ? 150 : 230) : rang ? 170 : 260, juge), t = duree(p);
  // Écrit à la première personne dans le CV : les phrases restent des phrases.
  const recit = prose && (d.length > 1 || d.some((x) => /\s:\s|;/.test(x))) ? ` ${d.map((x) => `${maj(x)}.`).join(" ")}` : "";
  if (p?.encours) return `${maj(t)}, ${occupation(s, true)}.${recit || (d.length ? prose ? ` ${maj(d[0])}.` : ` Mon quotidien : ${enumerer(d)}.` : "")}`;
  const an = (x) => Number(/\d{4}/.exec(x?.dates)?.[0]), plusTot = rang && !(an(e) > an(avant));   // un CV n'est pas toujours rangé du plus récent au plus ancien
  const debut = plusTot && t ? `Avant cela, ${t}, ` : plusTot ? "Avant cela, " : t ? `${maj(t)}, ` : "";
  return maj(`${debut}${occupation(s, false).replace(/^j'étais/, avant && s.poste && pli(situation(avant).poste) === pli(s.poste) ? "j'étais déjà" : "j'étais")}${recit ? `.${recit}` : `${d.length ? ` : ${prose ? min(d[0]) : enumerer(d)}` : ""}.`}`);
}

/* ---------- les exigences de l'annonce, face au CV ---------- */
const POIDS = { obligatoire: 0, souhaitee: 1, atout: 2 };
/** Le texte d'une exigence, sans « exigé », « est souhaitée », « serait un plus ». */
export const court = (t) => maj(net(sansFormule(net(t)).replace(/^vous (?:êtes|avez|savez|maîtrisez|disposez d['’e]|justifiez d['’e]|possédez)\s*/i, "")));
const CLAIR = /^(?!vous|nous|être|avoir|idéalement|si\b|une?\b|le\b|la\b|les\b|des\b|du\b|l['’]|titulaire|de\b|d['’]|à\b)/i;   // commence comme une ligne de CV : se glisse dans une phrase

// Ce qu'on peut citer dans une lettre : un savoir-faire, dit en peu de mots. Ni « tu encaisses », ni « vous apprenez vite », ni un horaire.
const CITABLE = (t) => t.length < 110 && t.split("(").length === t.split(")").length && !/^(connaissances?|ma[îi]trise|notions|capacit[ée]|sens|go[ûu]t|aisance|à l['’]aise|parfaitement|des bases|moyen de transport|permis)(?=[^\p{L}]|$)|indispensable|obligatoire|exigée?s?\b|gros plus|=|au quotidien/iu.test(t) && !/(^|[^\p{L}])(tu|t['’]|te|ton|ta|tes|toi|vous|votre|vos|on|nous|notre|nos|je|j['’]|me|ma|faut|il|elle|ça|c['’]est|sinon|si|peine|serait|est|sont|mini|exp)(?=[^\p{L}]|$)/iu.test(t) && !/\p{L}{3,}ez\b/u.test(t) && !/^(dont|à défaut|avec|et|ou|mais|pour|en|selon|sans|même|vacations?|horaires?|poste|port de)\b/i.test(t) && !/planning|négociable|horaires|week-?end|\d ?h\b/i.test(t);
const enTexte = (y) => [[y.dates.replace(/Aujourd/, "aujourd"), [y.poste, y.lieu].filter(bon).join(", ")].filter(bon).join(" : "), ...y.details.filter(bon)].join("\n");
/** Une qualité, et rien d'autre : ni « Permis B », ni « 180 colis à l'heure », ni « J'aime les projets montés à plusieurs ». */
const trait = (x) => x.length < 50 && !/allergi|handicap|rqth|maladi|santé|enceinte|\d|\s?:|^(?:(?:je|mon|ma|mes|on)\s|[jc]['’])|\b(?:permis|véhicul|voiture|scooter|vélo|caces|diplôm|disponible|mobil|loisirs|club|sport(?!i)|football?|rugby|moto|lecture|musique|cuisine|voyages?|word|excel|anglais|espagnol)/i.test(x);
/** Où le CV prouve une exigence : { type, ligne, exp }, ou rien. */
function preuveDans(cv, x) {
  const e = { ...x, eliminatoire: false }, dit = (t) => !!t && ecart({ exigences: [e] }, t).correspondances[0].statut === "presente";
  // Dans un paragraphe, la phrase qui le prouve suffit.
  const phrase = (d) => { const p = enPhrases(d); return p.length > 1 ? p.find(dit) || (d.length > 220 ? "" : d) : d; };
  const ligne = (type, rub) => { const l = cv[rub].filter(bon).find(dit), t = l && (phrase(l) || l); return t && { type: /^permis\b/i.test(t) ? "permis" : type, ligne: net(t) }; };
  switch (x.categorie) {
    case "diplome": case "habilitation": return ligne(x.categorie, "formation") || ligne(x.categorie, "divers") || ligne(x.categorie, "competences");
    case "permis": return ligne("permis", "divers") || ligne("permis", "formation");
    case "langue": { const p = ligne("langue", "langues") || ligne("langue", "divers"); return p && /langue|lsf|bilingue|anglais|espagnol|allemand|italien|portugais|arabe|français|turc|russe|chinois|polonais|roumain|néerlandais|ukrainien|japonais|\b[abc][12]\b/i.test(p.ligne) ? p : null; }
    case "savoir-etre": { const l = cv.qualites.filter(bon).map(net).filter(trait), q = l.join(", "), seules = l.filter(dit); return seules.length ? { type: "qualite", ligne: maj(seules.map(min).join(", ")) } : dit(q) ? { type: "qualite", ligne: maj(l.map(min).join(", ")) } : null; }
    case "experience": { const l = cv.experiences.filter((y) => bon(y.poste)), exp = l.find((y) => dit(enTexte(y))) || l[0]; return exp ? { type: "annees", exp, ligne: "" } : null; }
  }
  // Une mission : la ligne exacte d'abord, sinon l'expérience entière, sinon une compétence.
  for (const exp of cv.experiences) { const d = exp.details.filter(bon).find(dit); if (d) return { type: "experience", exp, ligne: net(phrase(d)) }; }
  const exp = cv.experiences.find((y) => dit(enTexte(y))); if (exp) return { type: "experience", exp, ligne: "" };
  const mots = new Set(pli(x.texte).split(/[^a-z0-9+#]+/)), cites = cv.competences.filter((t) => bon(t) && pli(t).split(/[^a-z0-9+#]+/).some((w) => w.length > 1 && mots.has(w))).map(net);   // « Word, Excel » ensemble, pas le premier seul
  return dit(cites.join(", ")) ? { type: "competence", ligne: cites.join(", ") } : ligne("competence", "competences") || ligne("competence", "formation");
}
/** Les exigences prouvées avec leur preuve, celles que le CV ne dit qu'à moitié, celles qu'il ne dit pas. */
export function preuves(cv, offre) {
  const profil = profilCible(offre), prouvees = [], floues = [], absentes = [];
  for (const x of ecart(profil, texteDuCv(cv)).correspondances.sort((a, b) => POIDS[a.niveau] - POIDS[b.niveau])) {
    const p = x.statut === "presente" && preuveDans(cv, x), y = { exigence: court(x.texte).replace(/[\s:–-]+$/, ""), niveau: x.niveau };
    const nom = /^\p{Lu}[\p{L}\d.+#-]{3,}$/u.exec(demande(y.exigence)); if (p && nom && !pli(texteDuCv(cv)).includes(pli(nom[0]))) { floues.push(y); continue; }
    if (p) prouvees.push({ ...y, ...p }); else (x.statut === "absente" ? absentes : floues).push(y);
  }
  return { profil, intitule: profil.intitule, prouvees, floues, absentes };
}
const situer = (y, dates = true) => [y.poste, y.lieu, dates ? String(y.dates || "").replace(/Aujourd/, "aujourd") : ""].filter(bon).map(net).join(", ");
/** Ce que la ligne du CV dit de plus que l'exigence ; rien si ce sont les mêmes mots. */
const enPlus = (ligne, exigence) => { const m = (t) => pli(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5)), deja = new Set(m(exigence)); return m(ligne).some((w) => !deja.has(w)); };
/** « 2020 Brevet professionnel… » : l'année passe à la fin. */
const anneeFin = (x) => x.replace(/^((?:19|20)\d\d(?:\s?[-–à]\s?(?:19|20)\d\d)?)\s*[:–-]?\s+(\p{L}.+)$/u, (_, a, t) => `${t}, ${a.replace(/\s?[–à]\s?/, " - ")}`);
/** Colonne de droite du face-à-face : ce qui, dans le CV, montre l'exigence. */
const enFace = (p, i, l) => { if (!p.exp) return anneeFin(p.ligne); const ou = situer(p.exp, !l.slice(0, i).some((q) => q.exp === p.exp)); const l0 = sansPuce(p.ligne); return l0 && enPlus(l0, p.exigence) ? /\(/.test(ou) || /[.!?] /.test(l0) ? `${l0}. ${maj(ou)}` : `${l0} (${ou})` : ou; };   // les dates d'un poste, une seule fois

/** Les demandes courtes et nettes d'abord ; celles qui parlent encore à la personne (« tu », « vous ») ferment la marche. */
const enOrdre = (l) => { const x = l.map((p) => ({ ...p, dite: demande(p.exigence) })), vaine = (p) => /^vous n['’]|\brecherch(?:e|ons|ent)\b|\brecrut(?:e|ons|ent)\b|^(?:à défaut|le petit plus|un petit plus|les plus)$/i.test(p.exigence), directe = (p) => /(?:^|[\s'’])(?:tu|te|ton|ta|tes|vous|votre|vos|nous|je|on|moi|m['’]appeler)(?=[\s'’]|$)/i.test(p.dite), nettes = x.filter((p) => !directe(p) && !vaine(p)); return nettes.length > 1 ? nettes : [...nettes, ...x.filter((p) => directe(p) && !vaine(p))]; };
/** Les phrases qui répondent à l'annonce, groupées par expérience, puis les titres demandés. */
function repondre(prouvees) {
  const phrases = [], titres = [], groupes = new Map();
  for (const p of prouvees) if (p.type === "experience" && !/^\p{Lu}[\p{L}\d.+#-]*(?: \p{Lu}[\p{L}\d.+#-]*)?$/u.test(p.exigence.trim()) && CLAIR.test(p.exigence) && CITABLE(p.exigence)) groupes.set(p.exp, [...(groupes.get(p.exp) || []), min(calme(p.exigence))]);
  for (const [exp, l] of [...groupes].slice(0, 2)) {
    const p = periode(exp.dates), x = situation(exp), poste = min(x.poste), fait = FAITS.find(([re]) => re.test(poste)), t = duree(p), lieu = lieuDit(x);
    const verbe = p?.encours ? "ce que vous demandez, je le fais" : phrases.length ? "je l'ai aussi fait" : "ce que vous demandez, je l'ai déjà fait";
    phrases.push(`${maj(enumerer(l.slice(0, 3)))} : ${verbe}${t ? " " + t : ""}${x.chez ? ` ${x.chez}` : !bon(poste) ? "" : fait ? `, pendant ${fait[1]}${fait[1].endsWith("'") ? "" : " "}${poste}` : ` comme ${poste}`}${lieu}.`);
  }
  const voulu = (type, e) => `${prouvees.some((x) => x.type === type && x.niveau === "obligatoire") ? "demandé" : "souhaité"}${e}`, un = (type) => [...new Set(prouvees.filter((x) => x.type === type && !(/envisag|prévue?s?(?!\p{L})|en projet|à venir|à passer/iu.test(x.ligne) && !/renouvel|recycl|obtenu|valable/i.test(x.ligne))).map((x) => anneeFin(sansPuce(x.ligne))))], tousDip = un("diplome"), court = tousDip.filter((t) => /^(?:formation|stage|module|mooc|cours|initiation)(?!\p{L})/iu.test(t)), dip = tousDip.filter((t) => !court.includes(t)), hab = un("habilitation").filter((t) => !dip.includes(t)), permis = un("permis"), langues = un("langue");
  if (dip.length) titres.push(`${dip.length > 1 ? `Les diplômes ${voulu("diplome", "s")}, je les ai` : `Le diplôme ${voulu("diplome", "")}, je l'ai`} : ${dip.join(" ; ")}.`);
  if (court.length) titres.push(`Côté formation : ${court.map(min).join(" ; ")}.`);
  if (hab.length) titres.push(`${hab.length > 1 ? `Les habilitations ${voulu("habilitation", "es")} aussi` : `L'habilitation ${voulu("habilitation", "e")} aussi`} : ${hab.join(" ; ")}.`.replace(/^(.*?) aussi/, dip.length ? "$1 aussi" : `$1, je ${hab.length > 1 ? "les ai" : "l'ai"}`));
  if (permis.length) titres.push(`Pour les déplacements : ${min(permis[0])}.`);
  if (langues.length) titres.push(`Pour les langues : ${langues.map(min).join(", ")}.`);
  return { phrases, titres, exps: [...groupes.keys()], formation: [...dip, ...court, ...hab] };
}

/* ---------- l'accord : la lettre suit le CV, jamais le prénom ---------- */
const FEM = /^(?:\p{L}+-)?(?:\p{L}{3,}(?:ienne|euse|trice|ière|chère|gère|llère)|assistante|consultante|gérante|surveillante|étudiante|aide-soignante|soignante|agente|adjointe|chargée|employée|attachée|déléguée|diplômée|apprentie|hôtesse|cheffe|maçonne|commerciale)$/iu;
const MASC = /^(?:\p{L}+-)?(?:(?!ingénieur|professeur|docteur)\p{L}{3,}eur|\p{L}{3,}(?:ier|ien)|boucher|boulanger|conseiller|assistant|consultant|gérant|surveillant|étudiant|aide-soignant|soignant|adjoint|chargé|employé|attaché|délégué|diplômé|apprenti|hôte|maçon|commercial)$/iu;
const FEM_ADJ = /^(?:très )?(?:souriante|patiente|ponctuelle|organisée|motivée|sérieuse|rigoureuse|soigneuse|autonome et organisée|minutieuse|discrète|douce|polie|travailleuse|courageuse|sportive|attentive|créative|curieuse|dynamique et souriante)\b/i, MASC_ADJ = /^(?:très )?(?:souriant|patient|ponctuel|organisé|motivé|sérieux|rigoureux|soigneux|minutieux|discret|doux|poli|travailleur|courageux|sportif|attentif|créatif|curieux)(?!\p{L})/iu;
/** « f » ou « m » quand le CV l'écrit partout de la même façon (« Vendeuse », « Souriante »), sinon rien. */
function accordDuCv(cv) {
  const noms = [cv.titre, ...cv.experiences.map((e) => e.poste)].filter(bon).flatMap((x) => x.split(/\s+|,|\//).slice(0, 2)), q = cv.qualites.filter(bon);
  const f = noms.filter((x) => FEM.test(x)).length + q.filter((x) => FEM_ADJ.test(x)).length + /(^|\s)née (?:le|en)\s/i.test(cv.contact), m = noms.filter((x) => MASC.test(x)).length + q.filter((x) => MASC_ADJ.test(x)).length + /(^|\s)né (?:le|en)\s/i.test(cv.contact);
  return f && !m ? "f" : m && !f ? "m" : "";
}
const ADJ = { polyvalent: "polyvalente", commercial: "commerciale", administratif: "administrative", qualifié: "qualifiée", confirmé: "confirmée", spécialisé: "spécialisée", diplômé: "diplômée", expérimenté: "expérimentée", débutant: "débutante", adjoint: "adjointe", médical: "médicale", social: "sociale", général: "générale", indépendant: "indépendante", sportif: "sportive", éducatif: "éducative", principal: "principale" };
const NOMS_F = { hôte: "hôtesse", chargé: "chargée", employé: "employée", attaché: "attachée", délégué: "déléguée", apprenti: "apprentie", agent: "agente", commercial: "commerciale", assistant: "assistante", consultant: "consultante", gérant: "gérante", surveillant: "surveillante", "aide-soignant": "aide-soignante", soignant: "soignante", adjoint: "adjointe", acheteur: "acheteuse", monteur: "monteuse", recruteur: "recruteuse", visiteur: "visiteuse", porteur: "porteuse", boucher: "bouchère", boulanger: "boulangère", conseiller: "conseillère", recouvreur: "recouvreuse", couvreur: "couvreuse", ingénieur: "ingénieure", professeur: "professeure" }, NOMS_M = Object.fromEntries(Object.entries(NOMS_F).map(([a, b]) => [b, a])), ADJ_M = Object.fromEntries(Object.entries(ADJ).map(([a, b]) => [b, a]));
const nomF = (w) => NOMS_F[w] || (/^chauffeur/.test(w) ? w : /(?:at|ct|it|ut)eur$/.test(w) ? w.replace(/eur$/, "rice") : /\p{L}{3}eur$/u.test(w) ? w.replace(/r$/, "se") : /\p{L}{3}ien$/u.test(w) ? `${w}ne` : /\p{L}{3}ier$/u.test(w) ? w.replace(/er$/, "ère") : w);
const nomM = (w) => NOMS_M[w] || (/trice$/.test(w) ? w.replace(/rice$/, "eur") : /\p{L}{3}euse$/u.test(w) ? w.replace(/se$/, "r") : /\p{L}{3}ienne$/u.test(w) ? w.slice(0, -2) : /\p{L}{3}ière$/u.test(w) ? w.replace(/ère$/, "er") : w);
/** « Esthéticien » pour qui écrit « Praticienne » dans son CV. Au moindre doute sur un adjectif plus loin, l'intitulé de l'annonce reste tel quel. */
function accorder(titre, g) {
  if (!g || !titre) return titre;
  const deux = titre.split(/\s+(?:\/|ou)\s+/); if (deux.length === 2 && /^femme de chambre$/i.test(deux[0]) && /^valet de chambre$/i.test(deux[1])) return deux[g === "f" ? 0 : 1].toLowerCase();
  const [nom, ...suite] = titre.split(" "), bas = nom.toLowerCase(), neuf = (g === "f" ? nomF : nomM)(bas), A = g === "f" ? ADJ : ADJ_M; if (neuf === bas || nom === nom.toUpperCase()) return titre;
  let colle = true; const o = []; for (const w of suite) { if (A[w]) { if (!colle) return titre; o.push(A[w]); } else { if (w !== "et") colle = false; o.push(w); } }
  return [nom.charAt(0) === bas.charAt(0) ? neuf : neuf.charAt(0).toUpperCase() + neuf.slice(1), ...o].join(" ");
}
/** Une demande de l'annonce, raccourcie pour tenir dans une case : ses mots, sans le commentaire qui suit ni le « vous ». */
export function demande(t) {
  const x0 = net(t), nu = (x) => net(sansFormule(x)); let x = x0.replace(/^\d{1,2}\s?[).]\s*/, "").replace(/^.*\s:\svous devez (?:avoir |être |savoir )?(?=\S.{5,})/i, "").replace(/^(?:idéalement,? )?vous avez déjà /i, "avoir déjà ");
  x = x.replace(/^(?:nous apprécions(?: aussi)? |idéalement,? (?:vous (?:êtes|avez) (?:déjà )?)?|le candidat ou la candidate est |une personne |il faut (?:aussi )?(?:être |savoir )?|faut (?:aussi )?(?:être |savoir )?|vous parlez |vous (?:vous )?débrouillez (?:très )?(?:bien )?(?:sur |en |avec )|tu te débrouilles (?:bien )?(?:sur |en |avec )|avez |vous acceptez |votre |vos |si tu sais |nous travaillons sous )/i, "").replace(/ et votre /g, " et ").replace(/ ou vous avez (?:suivi )?/g, " ou ")
    .replace(/\s(?:ce serait|c['’]est)\s(?:mieux|bien|top|un |idéal|parfait|du bonus).*$/i, "").replace(/^(.{8,}?),\s+(?=[^,]*(?:^|[\s'’])(?:nous|notre|nos|vous|votre|vos|tu|te|ton|ta|on|je)(?=[\s'’]|$)).*$/iu, "$1");
  x = x.replace(/^(.{6,}?)(?:\s:\s|,\s+(?:là[ -]dessus|sinon|mais|car|et pas|on|tu|vous|nous|je|c['’ ]?est|la loi|y['’ ]|une partie|la zone|sa validité|pas de|gros plus|repos|ce|du genre)(?=[\s'’]|$)).*$/iu, "$1").replace(/^(.{4,}?)\s(?:n['’](?:a|ont) (?:pas de|aucun) secrets?|ne (?:te|vous) (?:fait|font) pas peur|(?:tu|vous) les? conna).*$/iu, "$1");
  x = nu(x).replace(/^((?:l[ea]s? |l['’]|une? |au moins |pas |\p{Lu}).{4,}?)\s(?:est|sont|serait|seraient|sera|constitue(?:rait)?|fera|feront|aide)(?:\s(?!un\b.*\bde\b).*)?$/iu, "$1");
  if (x.split("(").length > x.split(")").length) x = x.replace(/\s*\([^)]*$/, "");
  x = x.replace(/\saussi$/i, ""); if (x.length > 90) x = x.replace(/\s*\([^)]*\)/g, ""); x = maj(nu(x));
  return x.replace(/[^\p{L}]/gu, "").length > 2 && !/^(?:(?:le |la |les |un |une )?(?:poste|travail|mission|contrat|petit plus|plus|profil|candidat|minimum)|à défaut|idéalement)$/i.test(x) && x.split("(").length === x.split(")").length ? x : x0;
}

/* ---------- la lettre ---------- */
const PAUSE = /^(?:je me suis arrêtée?|j['’]ai (?:arrêté|cessé)|pause\b|interruption|congé (?:parental|maternité|sabbatique)|proche aidante?|sans emploi|recherche d['’]emploi)/i;
const RAISONS = { sante: "une équipe, un service, un projet qui vous parle", batiment: "ses chantiers, son savoir-faire, sa réputation", restauration: "sa carte, son équipe, son quartier", logistique: "son activité, ses horaires, son implantation", numerique: "un produit, un projet, une façon de travailler",
  administratif: "son activité, sa taille, une mission de l'annonce", banque: "sa clientèle, ses valeurs, une mission de l'annonce", commerce: "ses produits, sa clientèle, un magasin que vous connaissez", industrie: "ce qu'elle fabrique, ses machines, ses équipes", agriculture: "ses cultures, ses animaux, sa façon de travailler", services: "ses clients, ses équipes, un lieu que vous connaissez" };
const PAS_VILLE = /@|\d|\w\.\w{2,}|linkedin|permis|\[|(?:^|\s)(?:ans|n[ée]e?|mari[ée]e?|pacs[ée]e?|c[ée]libataire|enfants?|petits-enfants|v[ée]hicul\w*|voiture|v[ée]lo|m[ée]tro|mobile|mobilit[ée]|portable|t[ée]l\w*|mail|nationalit[ée]|fran[çc]aise?|france|rue|avenue|boulevard|venelle|all[ée]e|impasse|chemin|route|quai|place|square|quartier|r[ée]sidence|lotissement|apr[èe]s|dispo\w*)(?=\s|$)/i;
const ville = (contact) => {
  const x = String(contact || ""), cp = /\b\d{5}\s+(\p{Lu}[\p{L}'’-]+(?:[ -](?!permis|tél|né)[\p{L}'’-]+){0,4})/iu.exec(x); if (cp) return net(cp[1].replace(/\s+-.*$/, ""));
  for (const bloc of x.split(/ · |\s+[-–|/]\s+|\s{2,}|\s*,\s*/)) { const t = net(bloc.replace(/\s*\(.*\)/, "").replace(/ \d{2,3}$/, "").replace(/^à (?=\p{Lu})/u, "").replace(/ (?:centre(?:-ville)?|et alentours|et environs)$/i, "")); if ((!estPoste(t) || /\(\d{2,3}\)/.test(bloc) || /^\p{Lu}\p{Ll}+(?:iers|ières)$/u.test(t)) && t.length > 1 && t.length < 46 && /^\p{Lu}/u.test(t) && !PAS_VILLE.test(t)) return t; }
  return "";
};
/** Une ligne ne commence jamais par « : » ou « ; », et un nombre ne se coupe pas. */
const insecable = (x) => (typeof x === "string" ? x.replace(/ (?=[:;!?»€%])/g, "\u00a0").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/« /g, "«\u00a0") : Array.isArray(x) ? x.map(insecable) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, insecable(v)])));
const jour = (d) => `${d.getDate() === 1 ? "1er" : d.getDate()}\u00a0${MOIS[d.getMonth()]}\u00a0${d.getFullYear()}`;

/**
 * @param {object} cv       le CV rangé par rubrique (celui de la feuille)
 * @param {object} options  offre : texte de l'annonce ; famille : domaine du métier, pour l'exemple de raison ; remplie : aperçu sans blanc, pour la galerie
 * @returns {{ lettre: object, bilan: object|null }} lettre : a, date, objet, salut, debut, preuves, pairs, suite, fin
 */
export function ecrireLettre(cv, { offre = "", famille = "", remplie = false, date = new Date() } = {}) {
  const b = offre && offre.trim().split(/\s+/).length > 12 ? preuves(cv, offre) : null, connues = cv.experiences.filter((x) => bon(x.poste) && situation(x).sur && !PAUSE.test(x.poste)), exps = (connues.length ? [...connues] : cv.experiences.filter((x) => bon(x.poste))).sort((x, y) => !periode(x.dates) - !periode(y.dates));   // une ligne sans dates ne passe pas devant
  // Le poste, écrit comme dans l'annonce ; l'accord de la personne passe devant quand c'est le même métier.
  // Un titre d'annonce qui n'est pas un métier (« Boutique de fleurs ») ne se reprend pas : la lettre répond à l'annonce, sans nommer le poste.
  if (b) { b.intitule = calme(String(b.intitule || "").replace(/^(?:offre|annonce|r[ée]f(?:[ée]rence)?)\.?\s*(?:n[°o]|num[ée]ro)?\s*[\w\/-]*\d[\w\/-]*\s*[:–-]\s*/i, "").replace(/^(?:d['’]une?|une?|le|la) /i, "")); if (/^poste sans intitul/i.test(b.intitule) || (!estPoste(b.intitule) && !repereMetier(b.intitule))) b.sansPoste = true; }
  // « Conducteur de bus » et « conductrice de bus » : le même métier, mot à mot. « Conductrice receveuse » en est un autre.
  const mots = (x) => pli(x).split(/[^a-z0-9]+/).filter((w) => w.length > 2), aa = mots(cv.titre), bb = mots(b?.intitule || ""), pareils = (x, y) => { const k = Math.max(4, Math.min(x.length, y.length) - 3); return x.slice(0, k) === y.slice(0, k); };
  const meme = b?.intitule && aa.length === bb.length && aa.every((w, i) => pareils(w, bb[i]));
  // « Étudiante, recherche d'alternance » dit une situation, pas un poste.
  const brut = calme(net(meme ? cv.titre : accorder(b?.intitule, accordDuCv(cv)) || cv.titre.replace(/,\s*(?:plus de )?\d+ ans\b.*$/i, ""))).replace(/^\p{Lu}{5,}(?=\s|$)/u, (w) => (/^(SSIAP|CACES)$/.test(w) ? w : min(w.charAt(0) + w.slice(1).toLowerCase())))
    .replace(/^(\p{L}+(?:eur|euse|ier|ière|icien|icienne|iste|ant|ent|ante|ente))s(?=\s|$)/u, "$1"), sansPoste = b?.sansPoste || !b?.intitule && /étudiant|recherche|alternan|reconversion/i.test(brut), poste = bon(brut) ? min(brut) : "[métier visé]", auPoste = sansPoste ? "" : ` au poste ${bon(brut) ? de(poste) : "de " + poste}`;
  const rep = b ? repondre(b.prouvees) : { phrases: [], titres: [], exps: [], formation: [] };
  const juge = b ? jugeDe(offre, missionsVues(b.profil, texteDuCv(cv))) : RIEN, corps = rep.phrases.length ? rep.phrases : exps.slice(0, 2).map((x, i, l) => parExperience(x, i, l[i - 1], juge));
  const avant = rep.exps.length === 1 && exps.find((x) => x !== rep.exps[0]); if (avant && exps.indexOf(avant) > exps.indexOf(rep.exps[0])) corps.push(parExperience(avant, 1, rep.exps[0], juge));
  if (rep.titres.length) corps.push(rep.titres.join(" "));
  const formation = cv.formation.filter(bon).map((x) => anneeFin(net(x))).filter((x) => !/\b(?:plus valable|périmée?s?|expirée?s?|envisagée?s?|prévue?s?|(?:pas|sans) (?:de |le )?diplôme|appris sur le tas|autodidacte)(?!\p{L})/iu.test(x)).filter((x) => !rep.formation.includes(x) && !/^(?:je\s|j['’]|permis\b(?! d['’]| de (?!conduire))|langues?\b|loisirs|qualités)/i.test(x)).slice(0, 2), qualites = cv.qualites.filter(bon).map((x) => min(net(x))).filter(trait).slice(0, 4), moi = [];
  if (formation.length && !rep.formation.length) moi.push(`Ma formation : ${formation.join(" ; ")}.`);
  if (qualites.length) moi.push(`Côté caractère : ${enumerer(qualites)}.`);
  const v = ville(cv.contact), prenons = b ? `Je réponds à votre annonce${auPoste.replace(" au ", " pour le ")}.` : `Je vous propose ma candidature${auPoste}.`;
  return {
    lettre: insecable({
      a: remplie ? ["Entreprise Exemple", "Service recrutement", "69000 Lyon"] : ["[Nom de l'entreprise]", "[Personne ou service]", "[Adresse, ville]"],
      date: `${v ? `${v}, le` : "Le"}\u00a0${jour(date)}`,
      objet: `Candidature${auPoste}`,
      salut: "Madame, Monsieur,",
      debut: [prenons, remplie ? "J'aime la façon de travailler de votre équipe : c'est là que j'ai envie d'exercer mon métier." : `[Pourquoi cette entreprise, en une phrase : ${RAISONS[famille] || "son activité, un lieu, une mission de l'annonce"}]`],
      preuves: corps,
      pairs: enOrdre(b?.prouvees || []).slice(0, 5).map((p, i, l) => [p.dite, enFace(p, i, l)]),
      suite: [...(moi.length ? [moi.join(" ")] : []), "Je suis disponible pour un entretien, sur place ou par téléphone, et je peux revenir avec vous sur chacun de ces points."],
      fin: "Je vous prie d'agréer, Madame, Monsieur, mes salutations distinguées.",
    }),
    bilan: b,
  };
}
