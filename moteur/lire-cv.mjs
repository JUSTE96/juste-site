// Lecture d'un CV collé (Word, PDF, LinkedIn, texte libre) : rubriques, dates, expériences.
// Sert à l'éditeur (remplir la feuille) et à l'analyse (compter les années). Aucun appel réseau, rien n'est ajouté ni deviné :
// ce qui ne se range pas reste écrit tel quel.

const pli = (s) => String(s).normalize("NFC").split("").map((c) => c.normalize("NFD")[0]).join("").toLowerCase().replace(/[’'`´]/g, " ");   // même longueur que l'original : les dates se retirent au bon endroit
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const PUCE = /^[\s•·*▪●○◦‣⁃■□▸►➤➢✓✔✅☑→›»+\u2013\u2014-]+(?=\S)/u;

/* ---------- rubriques ---------- */
const RUBRIQUES = [
  ["experiences", /^(mes |mon |les |autres? |mes autres )?(experiences?|parcours?|xp|emplois?( occupes?)?|jobs?|petits boulots|projets? (et|&) stages?|stages? (et|&) projets?|depuis (le |mon )?(bac|diplome)|saisons|missions|stages?|alternances?|postes? occupes?|vie professionnelle|carriere|activites? professionnelles?|ce que j ai (deja )?fait|ou j ai travaille)( (pro|pros|professionnel(le)?s?|de travail|en entreprise|et (stages?|jobs|emplois|missions|petits boulots)|interim|en interim|etudiants?|d ete|cles?|significatives?|anterieures?))*$|^((work|professional|relevant) experiences?|work history|employment( history)?)$/],
  ["formation", /^(mes |ma |les )?(education|formations?|diplomes?|etudes|cursus|scolarite|parcours scolaire|certifications?|habilitations?|caces)(( et | & | \/ |\/|, )(diplomes?|formations?|concours|certifications?|habilitations?|permis|titres?|licences?|qualifications?))*( (scolaires?|academiques?|initiales?|continues?|professionnelles?|universitaires?))*$|^education( (and|&) training)?$/],
  ["competences", /^((key |technical |top |soft )?skills|languages and tools)$|^(mes |les |principales? |autres )*(competences?|savoir[- ]faire|outils|logiciels|informatique|stack( technique)?|specialites|savoirs|technologies|expertises?)( (cles?|techniques?|professionnelles?|informatiques?|metiers?|principales?|numeriques?|digitales?|organisationnelles?|transversales?))*( et outils)?$/],
  ["qualites", /^(mes |les )?(qualites|savoir[- ]etre|atouts|points forts|personnalite|soft skills|forces|aptitudes)( (personnelles|humaines|professionnel(le)?s))?$|^competences (humaines|sociales|relationnelles|comportementales|interpersonnelles)$/],
  ["langues", /^(mes )?langues?( (vivantes?|etrangeres?|parlees))?$|^languages?$|^competences? linguistiques?$/],
  ["profil", /^(summary|about( me)?|profile)$|^(mon )?(profil( professionnel)?|a propos( de moi)?|resume|qui suis[- ]je|objectifs?( professionnels?)?|accroche|presentation|en bref)$/],
  ["contact", /^(mes )?(contacts?|coordonnees|me contacter|me joindre)$/],
  ["divers", /^(divers|aussi|autres?|(autres )?informations?( complementaires?| utiles?| pratiques?)?|infos?( utiles| pratiques)?|centres? d interets?|loisirs?|interets?|hobbies|permis|mobilite|benevolat|vie associative|references?|interests)$/],
];
// « EXPÉRIENCES AUPRÈS D'ENFANTS », « STAGES EN LABO » : en capitales, c'est un titre ; en minuscules, ce peut être une phrase.
const CRIEE = /^(mes |les |autres? )?(experiences?|stages?|emplois?|jobs?)( professionnel(le)?s?)? (en|de|d|aupres|dans|avec) .{2,35}$|^(mes |les |autres? )?(experiences?|stages?|emplois?|jobs?)(?: [a-z]+){1,4}$/;
/** « FORMATION », « Langues : anglais » : { rub, reste }, ou null pour une ligne ordinaire. */
export function rubriqueCv(ligne) {
  const t = ligne.replace(PUCE, "").trim().replace(/^(?:[IVX]{1,4}|\d)\s?[.)]\s+/, "").replace(/\s*\([^)]*\)$/, ""), titre = (s) => pli(s).replace(/[\s:?!.]+$/, "").trim(), de = (s) => RUBRIQUES.find(([, re]) => re.test(titre(s)))?.[0] || (CRIEE.test(titre(s)) && s === s.toUpperCase() && !/\d/.test(s) ? "experiences" : undefined);
  if (t.length <= 60 && de(t)) return { rub: de(t), reste: "" };
  const m = /^([^:]{3,40}?)\s*:\s*(\S.*)$/.exec(t), r = m && de(m[1]);
  return r ? { rub: r, reste: /^permis$/.test(titre(m[1])) ? `Permis ${m[2]}` : m[2], enLigne: true } : null;
}

/* ---------- dates ---------- */
const M = "january|february|march|april|may|june|july|august|september|october|november|december|janvier|janv|jan|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|sep|octobre|oct|novembre|nov|decembre|dec";
const NUM = { jan: 1, fev: 2, feb: 2, mar: 3, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aou: 8, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const ATOME = `(?:(?:\\d{1,2}[/.-])?(\\d{1,2})[/.]\\s?|(?:\\d{1,2}(?:er)? )?(${M})\\.?\\s+)?((?:19|20)\\d{2})(?!\\d)`;
const FIN = "\\.{2,}|…|aujourd hui|aujourdhui|auj\\b\\.?|ce jour|present\\b|en cours|maintenant|actuel\\w*|now\\b|today|en poste";
const SEP = "\\s*(?:\\s(?=(?:19|20)\\d{2}\\b)|-+>?|–|—|→|>+|»|/|\\||\\ba\\b|\\bau\\b|\\bjusqu (?:a|en|au)\\b|\\bet\\b)\\s*";
const PLAGE = new RegExp(`(?:\\b(?:de|du|depuis|entre)\\s+)?(?<![\\d/.])${ATOME}${SEP}(?:(?:a|en|au)\\s+)?(?:${ATOME}|(${FIN}))`, "g");
const DEPUIS = new RegExp(`\\bdepuis (?:le |la |debut |fin |mi[- ]?|l ete )?${ATOME}`, "g");
const COURTE = new RegExp(`(?<![\\d/.])(0?[1-9]|1[0-2])[/.](\\d{2})\\s*(?:-|–|—|\\ba\\b|\\bau\\b)\\s*(?:(0?[1-9]|1[0-2])[/.](\\d{2})(?!\\d)|(${FIN}))`, "g");
const ABREGEE = /(?<![\d/.])((?:19|20)\d{2})\s*[-–/]\s*(\d{2})(?![\d/.-])/g;
// « mars 21 - avril 25 » : le mois en lettres, l'année en deux chiffres.
const DEUX_CHIFFRES = new RegExp(`\\b(?:de )?(${M})\\b\\.? ['’]?(\\d{2})\\s*(?:[-–—/→]|\\ba\\b|\\bau\\b)\\s*(?:(${M})\\b\\.? ['’]?(\\d{2})(?!\\d| (?:19|20)\\d)|(${FIN}))`, "g");
// « 4 ans », « depuis plus de 4 ans », seul ou après l'intitulé : une durée sans date.
const EN_ANS = /(?:^\[?|[,|·•(–—:-]\s*|\s{2,}|(?=\b(?:depuis|pendant)\b))(?:(?:depuis|pendant|environ|plus de|pres de|presque|plus d) )*(\d{1,2}|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) ans?\b\s*(?:[)\]]|(?=[,|·•:–—-]\s|:|$))/, EN_LETTRES = { un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
// « avril à juin 2026 », « oct. - nov. 2026 », « juillet et août 2025 » : deux mois, une seule année.
const ENTRE_MOIS = new RegExp(`(?:\\b(?:de|d|du|en|entre) )?\\b(?:\\d{1,2}(?:er)? )?(${M})\\b\\.?(?:\\s*[-–—/]\\s*|\\s+(?:a|au|et|puis)\\s+)(?:\\d{1,2}(?:er)? )?(${M})\\b\\.?\\s+((?:19|20)\\d{2})(?!\\d)`, "g");
// « juillet 2025 et juillet 2026 » : deux fois un mois, pas un an.
const MEME_MOIS = new RegExp(`\\b(${M})\\b\\.? ((?:19|20)\\d{2}) et (${M})\\b\\.? ((?:19|20)\\d{2})(?!\\d)`, "g");
// « hiver 2024 - 2025 » dure un hiver ; « étés 2022 à 2024 », trois étés.
const SAISONS = /\b(hiver|(?:saisons? d )?(?:etes|hivers)|saisons? d (?:ete|hiver)) ((?:19|20)\d{2})\s*(?:[-–—/]|\ba\b|\bet\b)\s*((?:19|20)\d{2}|\d{2})(?!\d)/g, SAISON = /\b(ete|hiver|printemps|automne) ((?:19|20)\d{2})(?!\d)/;
const DUREE = /(?<!\b(?:bebes?|enfants?|fille|fils|garcon|nourrissons?)\b.{0,14})\b(\d{1,2})\s*(mois|semaines?|sem\b\.?)(?! (?:sur|par|en (?:entreprise|centre|cours)))/;
// « janvier 2022 - Present (5 ans) », « … · 1 an 4 mois » : la durée calculée par LinkedIn répète les dates.
const CALCULEE = /(?:^|(?<=\s)[(·•|–-]?\s*|[(·•|]\s*)(?:\d{1,2}\s*(?:ans?|years?|yrs?)(?:\s*(?:et\s+|and\s+)?\d{1,2}\s*(?:mois|months?|mos?))?|\d{1,2}\s*(?:mois|months?|mos?)|moins d['’]un an|less than a year)\s*\)?\s*$/i;
const moisDe = (n, nom) => { if (n) return Number(n) >= 1 && Number(n) <= 12 ? Number(n) : 0; return nom ? NUM[nom.slice(0, 4)] || NUM[nom.slice(0, 3)] || 0 : 0; };
const dire = (m, a) => (m ? `${String(m).padStart(2, "0")}/${a}` : String(a));

/**
 * Les périodes d'une ligne et le reste de la ligne, sans elles.
 * @returns {{spans: {debut, fin, de, a}[], seule: number|null, mois: number, reste: string}} de et a : années décimales
 */
export function datesDe(ligne) {
  // « 2021-03 - 2025-04 » : l'année d'abord, comme dans un tableur (même longueur une fois retourné).
  const t = String(ligne).normalize("NFC").replace(/(?<![\d/.-])((?:19|20)\d{2})-(0[1-9]|1[0-2])(?=\s*(?:[-–—→/]|à|au)\s*(?:(?:19|20)\d{2}-(?:0[1-9]|1[0-2])(?!\d)|auj|pr[ée]sent|en cours|ce jour|maintenant))|(?<=(?:19|20)\d{2}-\d{2}\s*(?:[-–—→/]|à|au)\s*)((?:19|20)\d{2})-(0[1-9]|1[0-2])(?!\d)/gi, (_, a, m, a2, m2) => `${m || m2}/${a || a2}`), f = pli(t), auj = new Date(), an = auj.getFullYear(), maint = an + auj.getMonth() / 12;
  const spans = [], trous = [], libre = (i, n) => !trous.some(([a, b]) => i < b && i + n > a);
  const poser = (m, m1, a1, m2, a2) => {   // a2 vide : en cours
    a1 = Number(a1); if (!libre(m.index, m[0].length) || a1 > an + 1) return;
    const de = a1 + (m1 ? (m1 - 1) / 12 : 0), fin = a2 ? Math.min(Number(a2) + (m2 || 0) / 12, m1 || m2 ? maint : an) : m1 ? maint : a1 < an ? a1 + Math.max(0.5, Math.round((maint - 0.5 - a1) * 2) / 2) : an + (maint - an) / 2;   // « 2025 - aujourd'hui », sans mois : comme si c'était mi-2025, sinon deux ans dès le 1er janvier 2027
    if ((a2 && Number(a2) < a1) || fin - de > 50) return;
    spans.push({ debut: dire(m1, a1), fin: a2 ? dire(m2, a2) : "", de, a: Math.max(fin, de) }); trous.push([m.index, m.index + m[0].length]);
  };
  let saison = null;
  for (const m of f.matchAll(SAISONS)) {
    const a1 = Number(m[2]), a2 = m[3].length === 4 ? Number(m[3]) : Number(m[2].slice(0, 2) + m[3]), froid = /hiver/.test(m[1]); if (a2 <= a1 || a2 - a1 > 30) continue;
    trous.push([m.index, m.index + m[0].length]); const ecrit = t.slice(m.index, m.index + m[0].length);
    if (m[1] === "hiver" && a2 === a1 + 1) spans.push({ debut: `hiver ${a1}`, fin: String(a2), de: a1 + 11 / 12, a: Math.max(a1 + 11 / 12, Math.min(a2 + 0.25, maint)) }); else saison = { an: a1, date: ecrit, mois: (a2 - a1 + 1) * (froid ? 3 : 2) };
  }
  for (const m of f.matchAll(MEME_MOIS)) if (moisDe(0, m[1]) === moisDe(0, m[3])) { trous.push([m.index, m.index + m[0].length]); saison = { an: Number(m[2]), date: t.slice(m.index, m.index + m[0].length), mois: 2 }; }
  for (const m of f.matchAll(PLAGE)) poser(m, moisDe(m[1], m[2]), m[3], moisDe(m[4], m[5]), m[7] ? "" : m[6]);
  for (const m of f.matchAll(DEPUIS)) poser(m, moisDe(m[1], m[2]), m[3], 0, "");
  const siecle = (x) => (Number(x) <= (an % 100) + 1 ? 2000 : 1900) + Number(x);
  for (const m of f.matchAll(COURTE)) poser(m, Number(m[1]), siecle(m[2]), Number(m[3] || 0), m[5] ? "" : siecle(m[4]));
  for (const m of f.matchAll(DEUX_CHIFFRES)) poser(m, moisDe(0, m[1]), siecle(m[2]), moisDe(0, m[3]), m[5] ? "" : siecle(m[4]));
  for (const m of f.matchAll(ABREGEE)) if (Number(m[2]) > 12 && Number(m[2]) > Number(m[1]) % 100 && Number(m[2]) <= (an % 100) + 1) poser(m, 0, m[1], 0, Number(m[1].slice(0, 2) + m[2]));
  for (const m of f.matchAll(ENTRE_MOIS)) { const a = moisDe(0, m[1]), b = moisDe(0, m[2]); poser(m, a, a > b ? Number(m[3]) - 1 : m[3], b, m[3]); }
  const ete = !spans.length && !saison && SAISON.exec(f); if (ete && libre(ete.index, ete[0].length)) { trous.push([ete.index, ete.index + ete[0].length]); saison = { an: Number(ete[2]), date: t.slice(ete.index, ete.index + ete[0].length), mois: Number(ete[2]) > an ? 0 : ete[1] === "ete" ? 2 : 3 }; }
  const an1 = !spans.length && !saison && f.match(new RegExp(`(?<![\\d/.])${ATOME}`)), dit = DUREE.exec(f), dur = dit && (dit[2] === "mois" ? Number(dit[1]) : Math.round(Number(dit[1]) / 0.435) / 10);
  const ans = !spans.length && !saison && !an1 && !/\b(enfants?|bebes?|filles?|fils|garcons?|nourrissons?|ages?|agee?s?)\b/.test(f) ? EN_ANS.exec(f) : null, nAns = ans ? EN_LETTRES[ans[1]] || Number(ans[1]) : 0;
  if (an1 && !/\d/.test(f[an1.index + an1[0].length] || "")) trous.push([an1.index, an1.index + an1[0].length]);
  const reste = trous.sort((a, b) => b[0] - a[0]).reduce((s, [a, b]) => s.slice(0, a) + " " + s.slice(b), t).replace(spans.length ? CALCULEE : /$^/, " ").replace(spans.length ? /\(\s*\d{1,2} ans?(?: et \d{1,2} mois)?\s*\)|\(\s*\d{1,2} mois\s*\)/i : /$^/, " ");
  return { spans, seule: saison ? saison.an : an1 ? Number(an1[3]) : null, date: saison ? saison.date : an1 ? dire(moisDe(an1[1], an1[2]), an1[3]) : "", mois: dur || saison?.mois || 0, reste: rogner(reste), ans: nAns <= 40 ? nAns : 0, sansAns: nAns ? rogner(t.slice(0, ans.index) + (ans.index ? " | " : "") + t.slice(ans.index + ans[0].length)) : "" , ditAns: nAns ? ans[0].replace(/^[\s,|·•(\[–—:-]+|[\s)\]]+$/g, "") : "" };
}
const rogner = (s) => s.replace(/\s*\.{4,}\s*/g, " | ").replace(/\s{3,}/g, " | ").replace(/^\s*(?:été|hiver|printemps|automne)?\s*\((?:de |mi-)?(?:janv|fév|mars|avr|mai|juin|juil|août|sept|oct|nov|déc)[^)]{0,30}\)\s*:?\s*/i, "").replace(/\(\s*[,;-]*\s*\)/g, " ").replace(/\s*,\s*\)/g, ")").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/^[\s,;:|/•·→>–—-]+|[\s,;:|/•·→>–—-]+$/g, "").replace(/^(avant|puis|ensuite|auparavant|actuellement|avant cela)\s*[:,]\s+/i, "").replace(/\s*[|–—-]\s*[|–—-]\s*/g, " – ").replace(/[ \t]+/g, " ").trim();

/* ---------- métier ou employeur ---------- */
const POSTE = /\b(militaire|idel\b|femme de chambre|valet de chambre|agente?|aide|alternan\w+|apprenti\w*|assistant\w*|auxiliaire|avocat\w*|barman|barmaid|barbier|benevole|boucher(?!ie)\w*|boulanger(?!ie)\w*|cariste|charge\w* (d|de|des|du|e commerce)\b|manutentionnaire|mecano|sage femme|sage-femme|\w+therapeute|\w{3,}(psycho|patho|gyneco|cardio|sophro|radio|podo|gastroentero|dermato|onco)logue|sophrologue|osteopathe|notaire|clerc|gendarme|policier\w*|pompier|veterinaire|architecte|(ui|ux|web|motion|product) ?designer|product owner|scrum master|analyste|bibliothecaire|libraire|maitre d hotel|maitre d'hotel|maitre nageu\w*|second de (cuisine|patisserie)|barista|pizzaiolo|sommelier\w*|bucheron\w*|geometre|maraicher\w*|cadre de sante|medecin|pharmacien\w*|kine|accompagnant\w*|garde d.enfants?|encadrant\w*|attache\w* (de|commercial|d)\b|declarant\w*|gouvernante?|concierge|photographe|telesecretaire|teleconseill\w*|telepros\w*|representante?|intervenante?|expert\w* (en|comptable|data)|delegue\w*|adjoint\w*|collaborat\w* (comptable|d|de)\b|couvreur|carreleur|frigoriste|esthetic\w*|preparat\w* (de|en)\b|cheff?e?|coach|commis|commercial\w*|compagnon|comptable|conseill\w*|consultant\w*|cuistot|data (analyst|scientist|engineer|manager)|cuisinier\w*|dev\b|educat\w*|electricien\w*|employee?s?\b|enseignant\w*|equipier\w*|extra|freelance|gerant\w*|gestionnaire|hote|hotesse|infirmier(?!ie)\w*|jardinier\w*|job|juriste|macon\w*|magasinier\w*|manager|man(oe|œ)uvre|mecanicien\w*|menuisier(?!ie)\w*|missions?|peintre|ouvri\w*|plombier\w*|portier|receptionniste|responsable|saisonnier\w*|secretaire|service civique|stage|stagiaire|surveillant\w*|technicien\w*|vigile|videur|atsem|aed|aesh|ash|els|ide|interimaire|homme toutes mains|faisant fonction)\b|\b(?!employeur|traiteur|secteur|moteur|interieur|exterieur|superieur|honneur|chaleur|vapeur|facteur\w)\w{3,}(eur|eure|euse|trice|iste)s?\b|\b(?!atelier|chantier|quartier|papier|courrier|dossier|clavier|premier|dernier|janvier|fevrier|foncier|financier|particulier|entier|mobilier|immobilier|metier|palier|escalier|entretien|quotidien|parisien|ancien|maintien|soutien|matiere|maniere|derniere|premiere|particuliere|riviere|hospitalier|calendrier|sentier|filiere)\w{3,}(ier|iere|ien|ienne)s?\b/;
export const estPoste = (s) => { const m = POSTE.exec(pli(s).replace(/centre commercial|galerie commerciale|zone commerciale/g, (x) => " ".repeat(x.length))); return !!m && m.index < 28; };
const DIPLOME = /^(obtention |titulaire )?(d[ue] |d |mon |un |une )?(cap\b|bep\b|bac\b|baccalaureat|bts\b|dut\b|but\b|deust\b|licence\b|master\b|mastere|bachelor|doctorat|titre (professionnel|pro|d)\b|diplome|brevet\b|mention complementaire|cqp\b|bp \w|bpjeps|de[aei]{1,3}s?\b(?= )|dees\b|deme\b|dcg\b|dscg\b|capa\b|crpe\b|vae\b|mooc\b|bootcamp|bpa\b|bepa\b|l[123] |m[12] |[12](re|ere|e|eme) annee )/;
const TITRE = /^(caces|sst\b|habilitations?\b|fimo|fco\b|afgsu|psc ?1|bafa\b|bafd\b|ssiap|haccp|carte (pro|professionnelle|de conducteur)|certifi\w+|attestation|laureate? d|pse ?[12]|b[012][rvsl]*\b|formation (haccp|sst|incendie|a la|aux|en|premiers)|aipr)\b/;
const LANGUE = /^(anglais|espagnol|allemand|italien|portugais|arabe|chinois|mandarin|japonais|neerlandais|russe|polonais|roumain|turc|francais|langue des signes|lsf|kabyle|creole|vietnamien|ukrainien)\b/;
const CONTACT = /@|(?:\+33|\b0)\s?\d(?:[ .-]?\d{2}){4}|\b\d{5}\b \p{Lu}|linkedin\.|github\.|^n[ée]e? (le|en) |^(date de naissance|nationalit[ée])\s?:|^\p{Lu}[\p{L}’' -]{1,30} \(\d{2,3}\)$|^\d{1,4}\s?(bis|ter)?,? (rue|avenue|av\.|boulevard|bd|place|chemin|allée|impasse|route|quai)\b/iu;

/* ---------- colonnes mêlées par le copier-coller d'un PDF ---------- */
/** « Hugo BERNARD      COMPÉTENCES » : quand la moitié droite porte un titre de rubrique, on lit la colonne de gauche puis celle de droite. */
function separerColonnes(lignes) {
  const coupe = lignes.map((l) => { const m = /^(.*?\S)\s{4,}(\S.*)$/.exec(l); return m ? { g: m[1], d: m[2], x: l.length - m[2].length } : null; });
  const i0 = coupe.findIndex((c) => c && !c.d.includes(":") && rubriqueCv(c.d)); if (i0 < 0) return lignes;
  const x = coupe[i0].x, pres = (c) => c && Math.abs(c.x - x) <= 3, droite = (l) => /^\s*/.exec(l)[0].length >= x - 3 && l.trim();
  let a = i0, b = i0; while (a > 0 && pres(coupe[a - 1])) a--;
  for (let k = i0 + 1; k < lignes.length; k++) { if (pres(coupe[k]) || droite(lignes[k])) b = k; else if (k - b > 3 || rubriqueCv(lignes[k])) break; }
  const g = [], d = [];
  for (let k = a; k <= b; k++) { if (pres(coupe[k])) { g.push(coupe[k].g); d.push(coupe[k].d); } else if (droite(lignes[k])) d.push(lignes[k].trim()); else { g.push(lignes[k]); d.push(""); } }
  return [...lignes.slice(0, a), ...g, "", ...d, "", ...lignes.slice(b + 1)];
}

/* ---------- découpage ---------- */
/** Le CV rangé : chaque ligne avec sa rubrique, et les expériences avec leurs dates, leur en-tête et leur texte. */
// « Jardinerie Gamm Vert, Couzeix » : que des majuscules hors petits mots, c'est un employeur et non une mission.
const nomPropre = (t) => { const m = String(t).match(/[\p{L}'’]{2,}/gu) || []; return m.length >= 2 && m.length <= 8 && m.every((x) => /^\p{Lu}/u.test(x) || /^(?:de|du|des|la|le|les|et|en|sur|sous|aux?|à|d['’]\p{Lu}.*|l['’]\p{Lu}.*)$/u.test(x)); };
const mots0 = (s) => (String(s || "").match(/\p{L}{3,}/gu) || []).length;
// « Stage recherché du 1er juillet au 31 décembre 2027 » : un projet, pas une expérience.
const souhait = (f, d) => /\b(recherche|cherche|souhaite|disponible|libre)e?s?\b/.test(f) && (/\b(je|j|un|une|recherche)\b/.test(f) || d.spans.some((s) => s.de > new Date().getFullYear() + new Date().getMonth() / 12));
/* ---------- profil LinkedIn enregistré en PDF ---------- */
// Coordonnées, compétences et langues d'abord, puis le nom, le titre, la ville ; ensuite « entreprise, poste, dates (durée), ville ».
const LI_MARGE = /^(coordonnees|contact|principales competences|top skills|languages?|langues|certifications?|honors-awards|distinctions?|publications|patents|brevets)$/, LI_CORPS = /^(resume|summary|experience|formation|education)$/;
const LI_NIVEAU = [[/native or bilingual/i, "bilingue ou langue maternelle"], [/full professional/i, "courant"], [/professional working/i, "niveau professionnel"], [/limited working/i, "niveau intermédiaire"], [/elementary/i, "notions"]];
const LI_DUREE = /^(?:(\d{1,2}) (?:ans?|years?|yrs?))?\s*(?:(\d{1,2}) (?:mois|months?|mos?))?$/, LI_DATE = /\((?:\d{1,2} (?:ans?|years?|yrs?)|\d{1,2} (?:mois|months?|mos?)|moins d['’]un an|less than a year)[^)]*\)\s*$/i;
const LI_LIEU = /^(?=.{3,70}$)(?!.*[.;:!?]$)(?:[\p{Lu}][\p{L}’' -]+(?:, [\p{Lu}][\p{L}’' -]+){1,3}|.+ et périphérie|(?:Région|Ville) de .+|France)$/u;
/** Un profil LinkedIn remis dans l'ordre d'un CV ; tout autre texte ressort inchangé. */
export function depuisLinkedin(texte) {
  const brut = String(texte || ""); if (!/\(LinkedIn\)|linkedin\.com\/in\//i.test(brut) && !/^(?:principales compétences|top skills)\s*$/im.test(brut)) return brut;
  const L = brut.normalize("NFC").replace(/\u00a0/g, " ").replace(/(linkedin\.com\/in\/\S*-)\r?\n(?=\S+ \(LinkedIn\))/i, "$1").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^page \d+ (?:of|sur|de) \d+$/i.test(l)), cle = (l) => pli(l).replace(/[\s:]+$/, "").trim();
  const corps = L.findIndex((l) => LI_CORPS.test(cle(l))), exp = L.findIndex((l) => cle(l) === "experience"), marge = L.findIndex((l) => LI_MARGE.test(cle(l)));
  if (exp < 0 || corps < 3 || marge < 0 || marge > 2 || !L.slice(exp).some((l) => LI_DATE.test(l))) return brut;
  // Le nom : la dernière ligne « Prénom Nom » au-dessus du titre et de la ville.
  const nom = (l) => /^[\p{Lu}][\p{L}’'-]+(?: (?:de|du|van|von|el|ben|le|la|[\p{Lu}][\p{L}’'.-]*)){1,4}$/u.test(l) && !LI_MARGE.test(cle(l)) && !estPoste(l);
  let n = corps - 1; if (LI_LIEU.test(L[n]) && !nom(L[n])) n--; let k = -1; for (let i = n; i >= Math.max(1, n - 5); i--) if (nom(L[i]) && !LI_LIEU.test(L[i])) { k = i; break; }
  if (k < 0) return brut;
  const blocs = {}; let b = "tete"; L.slice(0, k).forEach((l) => { if (LI_MARGE.test(cle(l))) b = cle(l); else (blocs[b] ||= []).push(l); });
  const pris = (...c) => c.flatMap((x) => blocs[x] || []), liste = (titre, l) => (l.length ? ["", titre, ...l] : []);
  // Les expériences : l'entreprise vaut pour tous ses postes, tant que la durée totale annoncée n'est pas atteinte.
  const fin = L.findIndex((l, i) => i > exp && /^(formation|education)$/.test(cle(l))), X = L.slice(exp + 1, fin < 0 ? undefined : fin), jobs = [], dates = X.map((l, i) => (i && LI_DATE.test(l) && datesDe(l).spans.length ? i : -1)).filter((i) => i > 0);
  let maison = "", total = 0, haut = 0, debut = 0;
  for (const [j, i] of dates.entries()) {
    const s = datesDe(X[i]).spans[0], m = total ? null : i > 2 && LI_DUREE.exec(pli(X[i - 2]).trim()), poste = X[i - 1]; let h = i - 1;
    if (total && (haut - s.de) * 12 > total + 2) total = 0;
    const m2 = !total && i > 2 ? LI_DUREE.exec(pli(X[i - 2]).trim()) : m;
    if (m2 && (m2[1] || m2[2])) { maison = X[i - 3]; total = Number(m2[1] || 0) * 12 + Number(m2[2] || 0); haut = s.a; h = i - 3; } else if (!total && i > 1) { maison = X[i - 2]; h = i - 2; }
    if (jobs.length) jobs[jobs.length - 1].details = X.slice(debut, h);
    debut = i + 1; const lieu = X[debut] && (LI_LIEU.test(X[debut]) || (X[debut].length < 30 && pli(L[corps - 1]).startsWith(pli(X[debut])))) && debut !== dates[j + 1] - 1 ? X[debut++] : "";
    jobs.push({ tete: [poste, maison, lieu.split(",")[0]].filter(Boolean).join(", "), date: X[i].replace(LI_DATE, "").trim(), details: X.slice(debut) });
  }
  const ville = LI_LIEU.test(L[corps - 1]) && corps - 1 > k ? L[corps - 1] : "";
  return [L[k], ...L.slice(k + 1, ville ? corps - 1 : corps), ...(ville ? ["Ville : " + ville.split(",")[0]] : []), ...pris("tete", "coordonnees", "contact").map((l) => l.replace(/\s*\((?:LinkedIn|Mobile|Home|Work|Domicile|Bureau)\)$/i, "")), ...(corps < exp ? ["", "Profil", ...L.slice(corps + 1, exp)] : []),
    "", "Expériences", ...jobs.flatMap((x) => [x.tete, x.date, ...x.details.reduce((l, d) => { const v = l[l.length - 1]; if (v && /^[\p{Ll}(]/u.test(d) && !/[.;:!?]$/.test(v)) l[l.length - 1] = v + " " + d; else l.push(/^[-•*]/.test(d) ? d : "- " + d); return l; }, []), ""]), ...(fin < 0 ? [] : ["Formation", ...L.slice(fin + 1).map((l) => l.replace(/\s*·\s*\(([^)]*)\)$/, ", $1"))]),
    ...liste("Certifications", pris("certifications", "certification")), ...liste("Compétences", pris("principales competences", "top skills")), ...liste("Langues", pris("languages", "language", "langues", "langue").map((l) => l.replace(/\s*\(([^)]*)\)$/, (t) => { const x = LI_NIVEAU.find(([re]) => re.test(t)); return x ? " : " + x[1] : t; })))].join("\n");
}
/* ---------- Europass ---------- */
const ES = (a, b, c, d, e) => `(écouter ${a}, lire ${b}, parler ${c === d ? c : c + "/" + d}, écrire ${e})`, NV = "([ABC][12])", grand = (s) => maj(s.trim().toLowerCase());
/** Un CV Europass : « Ville : … | Pays : … » rejoint l'employeur, la grille des langues tient sur une ligne. */
export function depuisEuropass(texte) {
  const t = String(texte || ""); if (!/europass|ville\s?: ?.{2,40}\| ?pays\s?:|langue\(s\) maternelle|compréhension orale|adresse électronique/i.test(t)) return t;
  return t.normalize("NFC").replace(/\r/g, "").replace(/^[ \t]*\[[ \t]*([^\]\n]*\d{4}[^\]\n]*)\][ \t]*$/gm, "$1")
    .replace(/^(.{2,90})\n(.{2,90})\n[ \t]*ville\s?: ?([^|\n]{2,40}?)\s*\| ?pays\s?:.*$/gim, "$1, $2, $3")
    .replace(/^[ \t]*langue\(s\) maternelles?(?:\(s\))?\s?: ?(.+)$/gim, (_, l) => l.split(/,| et /).map((x) => `${grand(x)} : langue maternelle`).join("\n")).replace(/^[ \t]*autre\(s\) langue\(s\)\s?:?[ \t]*\n/gim, "")
    .replace(/^[ \t]*(?:compréhension|expression|comprendre|parler|écrire|production|interaction|[ée]cout\w*|lire|orale|[ée]crite|prendre part[^\n]*|s'exprimer[^\n]*|\s)+\n/gim, (m) => (/\d/.test(m) ? m : ""))
    .replace(new RegExp(`^[ \\t]*(\\p{L}{4,20})[ \\t]*\\n[ \\t]*compréhension orale ${NV}\\s+(?:lecture|compréhension écrite) ${NV}\\s+(?:écriture|expression écrite) ${NV}\\s+production orale ${NV}\\s+interaction orale ${NV}.*$`, "gimu"), (_, l, a, b, e, c, d) => `${grand(l)} ${ES(a, b, c, d, e)}`)
    .replace(new RegExp(`^[ \\t]*(\\p{L}{4,20})[ \\t]+${NV}\\s+${NV}\\s+${NV}\\s+${NV}\\s+${NV}[ \\t]*$`, "gimu"), (_, l, a, b, c, d, e) => `${grand(l)} ${ES(a, b, c, d, e)}`)
    .replace(/^[ \t]*catégorie de permis de conduire\s?: ?/gim, "Permis ").replace(/^[ \t]*permis de conduire\s?: ?(?=[A-E])/gim, "Permis ");
}
/** Les exports de sites (LinkedIn, Europass) remis dans l'ordre d'un CV. */
export const remettre = (texte) => depuisEuropass(depuisLinkedin(texte));
// Le début et la fin écrits chacun sur leur ligne : « 2023 », puis « 2026 » ; « Sept. 2022 », puis « à ce jour ».
const DATE_SEULE = "[ \\t]*((?:(?:janv|févr?|fev|mars|avr|mai|juin|juil|juillet|août|aout|sept|oct|nov|déc|dec)[a-zéû]*\\.?[ \\t]+|\\d{1,2}[/.])?(?:19|20)\\d\\d)[ \\t]*", DEUX_LIGNES = new RegExp(`^${DATE_SEULE}\\r?\\n(?:${DATE_SEULE}|[ \\t]*((?:à|a|-|–)?[ \\t]*(?:ce jour|aujourd['’]hui|présent|actuel(?:lement)?|en cours))[ \\t]*)$`, "gim");
const joindreDates = (t) => t.replace(DEUX_LIGNES, (tout, debut, fin, ouvert) => { if (ouvert) return `${debut} - ${ouvert.replace(/^(à|a|-|–)[ \t]*/i, "")}`; const a = Number(debut.slice(-4)), b = Number(fin.slice(-4)); return a <= b && b - a < 45 ? `${debut} - ${fin}` : tout; });
export function rangerCv(texte) {
  texte = joindreDates(String(remettre(texte) || ""));
  const brutes = separerColonnes(String(texte || "").normalize("NFC").replace(/\t/g, "    ").replace(/\u00a0/g, " ").replace(/^#{1,4}\s+/gm, "").replace(/\*\*/g, "").split(/\r?\n/));
  const L = [], annonce = brutes.some((b) => rubriqueCv(b)?.rub === "experiences" && !/^\W*(mes )?autres?\b/.test(pli(b))); let rub = null, implicite = false, doux = false, blanc = true, apresTitre = false, tete = 0, autre = false;   // doux : une rubrique d'une seule ligne ne retient pas les suivantes
  for (const [ligneNo, b] of brutes.entries()) {
    if (!b.trim()) { blanc = true; continue; }
    const pointe = /^\s*[-•*–]\s/.test(b), r0 = /^permis de conduire\W*$/.test(pli(b)) && /^\W*(permis|categorie|[a-e]\d?\b)/.test(pli(brutes.slice(ligneNo + 1).find((y) => y.trim()) || "")) ? { rub: "divers", reste: "" } : rubriqueCv(b);
    // Une puce dans une rubrique, ou « Formation continue » au milieu d'une liste : une ligne, pas un titre.
    const r = r0 && !r0.reste && rub && (pointe || ((!blanc || apresTitre) && b !== b.toUpperCase() && !/:\s*$/.test(b) && (r0.rub === rub || /continue|initiale/i.test(b)))) ? null : r0;
    // « Outils : Excel, SAP » dans une expérience en est un détail, pas une rubrique.
    if (r && !(r.enLigne && rub === "experiences" && !blanc && !implicite && (r.rub === "competences" || r.rub === "qualites"))) {
      rub = r.rub; autre = r.rub === "divers" && /^(autres?|aussi)$/.test(pli(b).replace(/[\s:]+$/, "").trim()); implicite = false; doux = !!r.enLigne || r.rub === "profil"; blanc = apresTitre = true; if (!r.reste) continue;
      L.push({ t: r.reste, rub, puce: false, retrait: false, blanc: true, d: datesDe(r.reste) }); blanc = apresTitre = false; continue;
    }
    const puce = PUCE.test(b.trimStart()) && !/^\s*\+\s?33/.test(b), t = (/^\s*\+\s?33/.test(b) ? b.trim() : b.replace(PUCE, "")).replace(/^o\s+(?=\S)/, "").trim(); if (!t) continue;
    const f = pli(t), d = datesDe(t), blancAvant = blanc, x = { t, puce, retrait: /^\s{2,}/.test(b), blanc, d }; blanc = apresTitre = false;
    if (doux && rub !== "experiences" && d.spans.length && estPoste(d.reste) && !DIPLOME.test(pli(d.reste))) { rub = null; doux = false; }
    // « Permis : B », une ligne vide, puis « 2020 à aujourd'hui » : la rubrique d'une ligne est finie, le parcours commence.
    // « Objectif : … », puis « Comptable, Menuiserie Hardouin », puis « Depuis 2014 » : la ligne d'avant est l'intitulé.
    const seul = !mots0(d.reste), avant = L[L.length - 1]; if (doux && !["experiences", "formation"].includes(rub) && !blancAvant && seul && d.spans.length && avant?.blanc && avant.rub === rub && estPoste(avant.t) && !DIPLOME.test(pli(avant.t))) { avant.rub = "tete"; rub = null; doux = false; }
    if (doux && rub !== "experiences" && blancAvant && d.spans.length && !DIPLOME.test(pli(d.reste)) && !TITRE.test(pli(d.reste)) && !(!mots0(d.reste) && DIPLOME.test(pli((brutes.slice(ligneNo + 1).find((y) => y.trim()) || "").replace(PUCE, "").trim())))) { rub = null; doux = false; }
    // « AUTRE », puis « 2023-2025 Équipière dans une crêperie » : c'est un emploi.
    if (autre && rub === "divers" && d.spans.length && estPoste(d.reste) && !DIPLOME.test(pli(d.reste))) { rub = "experiences"; implicite = true; }
    if (rub === "formation" && d.spans.length && /^(alternance|apprentissage|stage)\b/.test(pli(d.reste))) { rub = "experiences"; implicite = true; }
    let ou = rub; const fr = pli(d.reste || t);
    if (/^(cv|curriculum vitae|europass)$/.test(f)) continue;
    if (!rub && /^(autorise\w* a )?travailler en france pour tout employeur$/.test(f)) { L.push({ ...x, rub: "divers" }); continue; }
    if (!rub && ++tete <= 9 && CONTACT.test(t) && !d.spans.length) ou = L.length || !/^\p{L}/u.test(t) ? "contact" : "tete";
    else if (!rub || rub === "experiences") {
      if (/^permis\b(?! (de|d) )/.test(f)) ou = "divers";
      else if (LANGUE.test(f) && t.length < 90) ou = "langues";
      else if (!puce && !x.retrait && (DIPLOME.test(fr) || TITRE.test(fr)) && !(d.spans.length && estPoste(d.reste) && /altern|apprenti/.test(f))) ou = "formation";
      else if (!rub && (d.spans.length ? !(annonce && L.length < 5) && !souhait(f, d) : d.seule && !annonce && ((blancAvant && estPoste(d.reste) && !souhait(f, d)) || (d.mois && /^stages?\b/.test(pli(d.reste)) && !souhait(f, d))))) { rub = ou = "experiences"; implicite = true; }
      else if (implicite && !puce && !x.retrait && !d.spans.length && !(d.seule && (estPoste(d.reste) || /^\W*(?:(?:etes?|hiver|printemps|automne) )?(?:19|20)\d\d\s*:/.test(f)) && !souhait(f, d)) && (x.blanc || (L.length && L[L.length - 1].rub !== "experiences"))) ou = "suite";
    }
    if (ou === "experiences" && !implicite && d.ans && (!puce || /^(depuis |plus de )*\d+ ans\b/.test(f))) { x.d = { ...d, mois: d.ans * 12, date: d.ditAns, reste: d.sansAns }; x.duree = true; }
    L.push({ ...x, rub: ou || "tete" });
  }
  // « suite » : une ligne qui précède une période est son en-tête, sinon elle va dans les informations.
  for (let i = L.length - 1; i >= 0; i--) if (L[i].rub === "suite") L[i].rub = L[i + 1]?.rub === "experiences" && !L[i + 1].blanc ? "experiences" : "divers";
  // La ligne non datée qui touche la première période, quand le CV n'a pas de titres de rubriques, est l'intitulé du poste.
  const p = L.findIndex((l) => l.rub === "experiences"); let h = p; while (h > 1 && p - h < 2 && !L[h].blanc && L[h - 1].rub === "tete") h--;
  if (h < p && L[h].blanc && h > 0 && (estPoste(L[h].t) || (p - h === 2 && !mots0(L[p].d.reste) && estPoste(L[p - 1].t))) && !estPoste(L[p].d.reste)) for (let k = h; k < p; k++) L[k].rub = "experiences";

  const E = L.filter((l) => l.rub === "experiences"), exps = [], mots = (s) => (s.match(/\p{L}{3,}/gu) || []).length;
  // « Étés 2024 et 2025 : vendeuse de glaces », « Juin 2026, 6 semaines : stage chez… » : la date ouvre la ligne, le reste raconte.
  const OUVRE = new RegExp(`^(?:etes?|hivers?|printemps|automne|saisons?(?: d \\w+)?|(?:${M})\\.?) (?:19|20)\\d\\d(?:[^a-z:]|\\b(?:et|a|semaines?|mois|jours?)\\b){0,40}:`);
  const enTeteDatee = (l) => (!l.puce && l.d.seule && OUVRE.test(pli(l.t))) || !l.puce && l.d.seule && /^(?:ete |hiver |printemps |automne |saison (?:d \w+ )?)?(?:19|20)\d\d\b[^a-z]{0,3}(?:\([^)]*\))?\s*:/.test(pli(l.t)) && estPoste(l.d.reste);
  // « Job d'été 2026, hotline d'un opérateur : 40 appels par jour… » : une phrase, mais qui commence par nommer l'emploi et sa date.
  const nommee = (l) => !l.puce && !l.retrait && l.d.seule && /^(jobs?|stages?|saison|emploi|service civique|alternance|apprentissage)\b.{0,55}(19|20)\d\d/.test(pli(l.t));
  const date = (l) => l.d.spans.length > 0 || l.duree || enTeteDatee(l) || nommee(l) || (l.d.seule && !l.puce && !l.retrait && mots(l.d.reste) <= 14 && !/\.$/.test(l.t) && !/%|\bobjectifs?\b|\bmeilleur/i.test(l.t) && (!/\([^)]*\d{4}\)$/.test(l.t) || estPoste(l.t.replace(/\([^)]*\)$/, ""))));
  // « • Famille T., été 2026 », « • 3 semaines chez X (mars 2026) : … » : des expériences en puces, sauf sous un poste déjà daté.
  const enPuce = (l, i) => { if (!l.puce || !l.d.seule || !(l.d.mois || /^\W*(\(|\d{4}|ete|hiver|janv|fev|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)/.test(pli(l.t))) || /\bobjectifs?\b|%/.test(l.t)) return false; let k = i; while (k > 0 && E[k].puce && !(E[k].blanc && k < i && !E[k - 1].puce)) k--; return E[k].puce || !date(E[k]); };
  const D = E.map((l, i) => (date(l) || enPuce(l, i)) && !/^(dont|y compris)\b/.test(pli(l.t))), seche = (i) => D[i] && !mots(E[i].d.reste.replace(/\b\d{1,2}\s*(semaines?|mois|jours?)\b/i, "")), tetes = (l) => !l.puce && !l.retrait && l.t.length <= 90 && !/[.;,]$/.test(l.t);
  const premiere = E.findIndex((_, i) => seche(i)), dateAvant = premiere >= 0 && (premiere === 0 || E[premiere].blanc);
  const pris = new Array(E.length).fill(null);   // en-tête posé sur une autre ligne que la date
  E.forEach((l, i) => {
    if (!D[i]) return;
    const avant = i > 0 && !l.blanc && !D[i - 1] && pris[i - 1] === null && tetes(E[i - 1]), apres = i + 1 < E.length && !E[i + 1].blanc && !D[i + 1] && !E[i + 1].puce && E[i + 1].t.length <= 90;
    if (seche(i)) {
      if (avant && !dateAvant) { pris[i - 1] = i; if (i > 1 && !E[i - 1].blanc && !D[i - 2] && pris[i - 2] === null && tetes(E[i - 2]) && (E[i - 2].blanc || (premiere === 2 && estPoste(E[i - 2].t) !== estPoste(E[i - 1].t)))) pris[i - 2] = i; }
      else if (apres) { pris[i + 1] = i; if (!estPoste(E[i + 1].t) && i + 2 < E.length && !D[i + 2] && !E[i + 2].blanc && tetes(E[i + 2]) && estPoste(E[i + 2].t)) pris[i + 2] = i; }
    } else if (avant && (E[i - 1].blanc || (!dateAvant && estPoste(E[i - 1].t) && mots(l.d.reste) <= 3)) && (estPoste(E[i - 1].t) || !estPoste(l.d.reste))) pris[i - 1] = i;
    else if (!estPoste(l.d.reste) && apres && !/\s:\s/.test(l.d.reste) && estPoste(E[i + 1].t) && E[i + 1].t.length <= 70) pris[i + 1] = i;
    // « Ambulancier        Depuis 05/2021 », puis l'employeur seul sur sa ligne, puis les missions en puces.
    else if (estPoste(l.d.reste) && apres && !l.puce && !/[,|]|\s[–—-]\s|\bchez\b/.test(l.d.reste) && ((E[i + 2]?.puce && !E[i + 2].blanc) || nomPropre(E[i + 1].t)) && /^[\p{Lu}\d]/u.test(E[i + 1].t) && !/[.;:]$/.test(E[i + 1].t)) pris[i + 1] = i;
    // « ▪ Cabinet du Dr X, Bron », puis « Assistante dentaire, de janvier 2018 à septembre 2021 » sans puce.
    else if (estPoste(l.d.reste) && !l.puce && i > 0 && (E[i - 1].puce || (nomPropre(E[i - 1].t) && !estPoste(E[i - 1].t))) && E[i - 1].blanc && !l.blanc && !D[i - 1] && pris[i - 1] === null && E[i - 1].t.length <= 70) pris[i - 1] = i;
  });
  let cours = null, maison = "";
  E.forEach((l, i) => {
    // Un employeur, puis ses postes datés en puces : l'employeur vaut pour chacun.
    if (!D[i] && pris[i] === null && !l.puce && E[i + 1]?.puce && D[i + 1] && !E[i + 1].blanc) { maison = l.t; cours = null; return; }
    if (!l.puce) maison = "";
    const a = D[i] ? i : pris[i];
    if (a !== null && a !== undefined) {
      if (cours?.a !== a) exps.push(cours = { a, spans: E[a].d.spans, seule: E[a].d.seule, date: E[a].d.date, mois: E[a].d.mois, tetes: [], details: [], texte: maison, maison, pause: /^\W*(pause|interruption)\b|proche aidante?|aidante? familial|recherche d emploi|sans emploi|chomage|(mere|pere|parent) au foyer|conge (parental|maternite|sabbatique)|annee sabbatique|temps libre|auto-?formation/.test(pli(E[a].t)) });
      const t = D[i] ? l.d.reste : l.t; if (mots(t)) cours.tetes.push(t);
    } else if (cours) {
      const n = cours.details.length, suit = n && !l.puce && !l.blanc && cours.lignePuce && /^[\p{Ll}(]/u.test(l.t) && !/[.;:]$/.test(cours.details[n - 1]) && cours.longue;
      if (suit) cours.details[n - 1] += " " + l.t; else cours.details.push(l.t);
      cours.lignePuce = true; cours.longue = l.t.length > 55;
    } else exps.push(cours = { a: i, spans: [], seule: null, date: "", mois: 0, tetes: [l.t], details: [], texte: "" });
    cours.texte += (cours.texte ? "\n" : "") + l.t;
  });
  return { lignes: L, exps };
}

/** En-tête d'une expérience : le poste, l'employeur, et ce qui suit « : » sur la même ligne. */
function enTete(tetes, maison) {
  let suite = [];
  const parts = tetes.flatMap((t) => {
    const [tete, ...det] = t.split(/\s:\s/); if (det.length) suite = det.join(" : ").split(/\s*[;,]\s+(?=[a-zàâéèêîôûç])/i);
    return tete.split(/\s+[|–—@]\s+|\s+-\s+(?!(?:\p{Ll}|UI\b)[^,]*,)|\s{3,}|\s+chez\s+(?=\p{Lu})/u).map((x) => x.trim()).filter(Boolean);
  });
  if (parts.length === 1) { const i = parts[0].indexOf(", "); if (i > 0) parts.splice(0, 1, parts[0].slice(0, i), parts[0].slice(i + 2)); }
  // L'employeur d'abord, le métier ensuite : on remet le métier devant. Ce qui est entre parenthèses décrit l'entreprise.
  const metier = (x) => estPoste(x.replace(/\([^)]*\)?/g, " "));
  if (parts.length && !metier(parts[0])) {
    const k = parts.findIndex(metier);
    if (k > 0) parts.unshift(...parts.splice(k, 1));
    else if (k < 0 && suite.length && estPoste(suite[0]) && suite[0].length < 60) parts.unshift(suite.shift());
  }
  if (maison) parts.push(maison);
  return { poste: maj(parts[0] || ""), lieu: parts.slice(1).join(", "), suite };
}
const periodeDite = (e) => (e.spans.length ? `${e.spans[0].debut} – ${e.spans[0].fin || "Aujourd'hui"}` : e.date || "");

export const vide = () => ({ nom: "", titre: "", contact: "", profil: "", experiences: [], formation: [], competences: [], qualites: [], langues: [], divers: [] });
/** Le CV dans les champs de la feuille. */
const ECOLE = /^(lycee|universite|iut|ecole|cfa|greta|afpa|institut|campus|college|faculte|fac |maison familiale|mfr|centre de formation)\b/;
function regrouperFormation(lignes, l0) {
  if (lignes.length !== l0.length) return l0;
  const G = []; let g = null;
  for (const l of lignes) {
    const f = pli(l.t), seche = l.d.spans.length || l.d.seule ? !mots0(l.d.reste) : false, k = seche ? "date" : ECOLE.test(f) && !DIPLOME.test(f) ? "ecole" : DIPLOME.test(f) || TITRE.test(f) ? "diplome" : "";
    if (g && k && !l.puce && !l.blanc && !g[k] && !(k === "date" && g.datee)) g[k] = l.t; else G.push(g = k && !l.puce ? { [k]: l.t, l: l.t } : { l: l.t, diplome: l.t, ecole: l.t, date: l.t, seul: true });
    if (l.d.spans.length || l.d.seule) g.datee = true;
  }
  return G.map((x) => (x.seul ? x.l : [x.diplome, x.ecole, x.date].filter(Boolean).join(", ")));
}
export function lireCv(texte) {
  const cv = vide(), { lignes, exps } = rangerCv(texte);
  for (const { t, rub, puce } of lignes) {
    if (rub === "tete" || rub === "contact") {
      const civil = /^(nom|pr[ée]nom|nom et pr[ée]nom|domicile|adresse|t[ée]l[ée]?p?h?o?n?e?|courriel|adresse [ée]lectronique|e-?mail|mail|ville|situation)\s*:\s*(\S.*)$/iu.exec(t);
      if (civil) { const k = pli(civil[1]); if (k === "prenom") cv.nom = `${civil[2]} ${cv.nom}`.trim(); else if (k.startsWith("nom")) cv.nom = `${cv.nom} ${civil[2]}`.trim(); else cv.contact = cv.contact ? `${cv.contact} · ${civil[2]}` : civil[2]; continue; }
    }
    if (rub === "contact") { cv.contact = cv.contact ? `${cv.contact} · ${t}` : t; continue; }
    if (rub === "tete") {
      if (!cv.nom && !puce) { const [nom, ...reste] = t.split(/\s+[|–—-]\s+|\s{3,}/), c = reste.filter((x) => CONTACT.test(x)), autre = reste.filter((x) => !CONTACT.test(x)); cv.nom = nom; if (c.length) cv.contact = c.join(" · "); if (autre.length) cv.titre = autre.join(" – "); }
      else if (!cv.titre && t.length <= 90 && !/[.!?]$/.test(t)) cv.titre = t;
      else cv.profil = cv.profil ? `${cv.profil} ${t}` : t;
      continue;
    }
    if (rub === "experiences") continue;
    if (rub === "profil") { cv.profil = cv.profil ? `${cv.profil} ${t}` : t; continue; }
    if (rub === "formation" && /^adresse\s?:/.test(pli(t))) continue;   // l'adresse de l'école, dans un CV Europass
    if (/^(savoir[- ]faire|savoirs?|savoir[- ]etre( professionnels)?)$/.test(pli(t))) continue;
    if (rub === "qualites" || rub === "competences" || rub === "langues") { cv[rub].push(...t.split(/\s*[,;·•|](?![^()]*\))\s*/).map((x) => maj(x.trim())).filter(Boolean)); continue; }
    if (rub === "formation" && /,/.test(t) && t.split(/,\s*/).every((x) => DIPLOME.test(pli(x)))) { cv.formation.push(...t.split(/,\s*/)); continue; }   // « CAP coiffure 2019, BP coiffure 2021 »
    cv[rub].push(t);
  }
  cv.formation = regrouperFormation(lignes.filter((l) => l.rub === "formation" && cv.formation.includes(l.t)), cv.formation);
  cv.experiences = exps.map((e) => { const h = enTete(e.tetes, e.maison); return { dates: periodeDite(e), poste: h.poste, lieu: h.lieu, details: [...h.suite, ...e.details].map((d) => maj(d.trim())).filter(Boolean) }; }).filter((e) => e.poste || e.details.length);
  // Un employeur sans intitulé, en tête du parcours : le poste est celui que la personne écrit en titre.
  const e0 = cv.experiences[0]; if (e0 && !estPoste(e0.poste) && !e0.lieu && estPoste(cv.titre)) { e0.lieu = e0.poste; e0.poste = cv.titre.replace(/\s+[–|-]\s.*$/, ""); }
  if (!cv.nom) for (const k of ["formation", "competences", "langues", "divers"]) {
    const i = cv[k].findIndex((x) => /^\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?(?: \p{Lu}[\p{Lu}'’-]+){1,3}$/u.test(x)); if (i < 0) continue;
    cv.nom = cv[k].splice(i, 1)[0]; if (!cv.titre && cv[k][i] && !DIPLOME.test(pli(cv[k][i])) && cv[k][i].length <= 60) cv.titre = cv[k].splice(i, 1)[0]; break;
  }
  if (!cv.titre && cv.experiences[0]) cv.titre = cv.experiences[0].poste;   // le titre vient du CV : le poste le plus récent
  return cv;
}
