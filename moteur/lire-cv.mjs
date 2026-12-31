// Lecture d'un CV collé (Word, PDF, LinkedIn, texte libre) : rubriques, dates, expériences.
// Sert à l'éditeur (remplir la feuille) et à l'analyse (compter les années). Aucun appel réseau, rien n'est ajouté ni deviné :
// ce qui ne se range pas reste écrit tel quel.

const pli = (s) => String(s).normalize("NFC").split("").map((c) => c.normalize("NFD")[0]).join("").toLowerCase().replace(/[’'`´]/g, " ");   // même longueur que l'original : les dates se retirent au bon endroit
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const PUCE = /^[\s•·*▪●○◦‣⁃■□▸►➤➢✓✔✅☑→›»+\u2013\u2014-]+(?=\S)/u;

/* ---------- rubriques ---------- */
const RUBRIQUES = [
  ["experiences", /^(mes |mon |les |autres? |mes autres )?(experiences?|parcours?|xp|emplois?( occupes?)?|jobs?|petits boulots|projets? (et|&) stages?|stages? (et|&) projets?|depuis (le |mon )?(bac|diplome)|saisons|missions|stages?|alternances?|pro|postes? occupes?|vie professionnelle|carriere|ma vie d avant|chantiers|activites? professionnelles?|ce que j ai (deja )?fait|travail|ou j ai (travaille|exerce|bosse|pose mes [a-z]+)|experiences? aupres (?:de|des|du|d) [a-z ]{3,25})( (pro|pros|professionnel(le)?s?|de travail|en entreprise|et (stages?|jobs|emplois|missions|petits boulots)|interim|en interim|etudiants?|d ete|cles?|significatives?|anterieures?))*$|^((work|professional|relevant) experiences?|work history|employment( history)?)$/],
  ["formation", /^(mes |ma |les )?(education|formations?|diplomes?|etudes|cursus|scolarite|parcours scolaire|certifications?|habilitations?|caces)(( et | & | \/ |\/|, )(diplomes?|formations?|concours|certifications?|habilitations?|caces|permis|titres?|licences?|qualifications?|cartes?))*( (courtes?|complementaires?|scolaires?|academiques?|initiales?|continues?|professionnelles?|universitaires?))*$|^education( (and|&) training)?$|^(ce que|ou) j ai (appris|etudie)$|^(mon |l )?ecoles?$/],
  ["competences", /^((key |technical |top |soft )?skills|languages and tools)$|^(mes |ma |la |les |principales? |autres )*(competences?|savoir[- ]faire|outils|logiciels|informatique|stack( technique)?|specialites|savoirs|ce que je sais( bien)? faire|(trousse|boite) a outils|technologies|expertises?)( (cles?|techniques?|professionnelles?|informatiques?|metiers?|principales?|numeriques?|digitales?|organisationnelles?|transversales?))*( et outils)?$/],
  ["qualites", /^(mes |les )?(qualites|savoir[- ]etre|atouts|points forts|personnalite|soft skills|forces|aptitudes)( (personnelles|humaines|professionnel(le)?s))?$|^competences (humaines|sociales|relationnelles|comportementales|interpersonnelles)$|^(ce que je suis|ce qu on dit de moi|moi)$/],
  ["langues", /^(mes )?langues?( (vivantes?|etrangeres?|parlees))?$|^languages?$|^competences? linguistiques?$/],
  ["profil", /^(summary|about( me)?|profile)$|^(mon )?(profil( professionnel)?|a propos( de moi)?|resume|synthese|qui je suis|qui suis[- ]je|objectifs?( professionnels?)?|accroche|presentation|en (bref|quelques mots|deux mots))$/],
  ["contact", /^(mes )?(contacts?|coordonnees|me contacter|me joindre)$/],
  ["divers", /^(divers|aussi|autres?|(autres )?informations?( complementaires?| utiles?| pratiques?)?|infos?( utiles| pratiques)?|centres? d interets?|loisirs?|interets?|hobbies|permis|mobilite|benevolat|vie associative|references?|interests|en plus|et aussi|a cote|a savoir|(et )?sinon|(en )?dehors du travail|hors travail|(mes )?(creations?|realisations?|projets) personnel(le)?s?|passions?|mes passions|ce que j aime|projet|disponibilites?)$/],
];
// « EXPÉRIENCES AUPRÈS D'ENFANTS », « STAGES EN LABO » : en capitales, c'est un titre ; en minuscules, ce peut être une phrase.
const CRIEE = /^(mes |les |autres? )?(experiences?|stages?|emplois?|jobs?)( professionnel(le)?s?)? (en|de|d|aupres|dans|avec) .{2,35}$|^(mes |les |autres? )?(experiences?|stages?|emplois?|jobs?)(?: [a-z]+){1,4}$/;
/** « FORMATION », « Langues : anglais » : { rub, reste }, ou null pour une ligne ordinaire. */
export function rubriqueCv(ligne) {
  const entiere = ligne.replace(PUCE, "").trim().replace(/^(?:[IVX]{1,4}|\d)\s?[.)]\s+/, ""), t = entiere.replace(/\s*\([^)]*\)$/, ""), titre = (s) => pli(s).replace(/[\s:?!.]+$/, "").replace(/\s{2,}/g, " ").trim(), de = (s) => RUBRIQUES.find(([, re]) => re.test(titre(s)))?.[0] || (CRIEE.test(titre(s)) && s === s.toUpperCase() && !/\d/.test(s) ? "experiences" : undefined);
  if (t.length <= 60 && de(t)) return { rub: de(t), reste: "" };
  // « LANGUES    Français  Arabe » : le titre et sa ligne séparés par un blanc, sans deux-points.
  const m = /^([^:]{3,40}?)\s*:\s*(\S.*)$/.exec(t) || ((x) => x && !de(x[2]) && (x[1] === x[1].toUpperCase() || /^\p{Lu}/u.test(x[1]) && /\s{3}/.test(t.slice(x[1].length))) ? x : null)(/^([^:\d]{3,40}?)\s{2,}(\S.*)$/.exec(t)), r = m && de(m[1]); if (r) m[2] += entiere.slice(t.length);   // « Langues : anglais (B2) » garde son niveau
  return r ? { rub: r, reste: /^permis$/.test(titre(m[1])) ? `Permis ${m[2]}` : /^(?:mobilite|disponibilites?)$/.test(titre(m[1])) ? `${m[1].trim()} : ${m[2]}` : m[2], enLigne: true } : null;
}

/* ---------- dates ---------- */
const M = "january|february|march|april|may|june|july|august|september|october|november|december|janvier|janv|jan|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|sep|octobre|oct|novembre|nov|decembre|dec";
const NUM = { jan: 1, fev: 2, feb: 2, mar: 3, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aou: 8, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const ATOME = `(?:(?:\\d{1,2}[/.-])?(\\d{1,2})[/.]\\s?|(?:\\d{1,2}(?:er)? )?(${M})\\.?\\s+)?((?:19|20)\\d{2})(?!\\d)`;
const FIN = "\\.{2,}|…|aujourd hui|aujourdhui|auj\\b\\.?|ajd\\b|ce jour|present\\b|en cours|maintenant|actuel\\w*|now\\b|today|en poste";
const SEP = "\\s*(?:\\s(?=(?:19|20)\\d{2}\\b)|-+>?|–|—|→|>+|»|/|\\||\\ba\\b|\\bau\\b|\\bjusqu (?:a|en|au)\\b|\\bet\\b)\\s*";
const PLAGE = new RegExp(`(?:\\b(?:de|d|du|depuis|entre)\\s+)?(?<![\\d/.])${ATOME}${SEP}(?:(?:a|en|au)\\s+)?(?:${ATOME}|(${FIN}))`, "g");
const DEPUIS = new RegExp(`\\bdepuis\\s+(?:le |la |debut |fin |mi[- ]?|l ete )?${ATOME}`, "g");
const COURTE = new RegExp(`(?<![\\d/.])(0?[1-9]|1[0-2])[/.](\\d{2})\\s*(?:-|–|—|\\ba\\b|\\bau\\b)\\s*(?:(0?[1-9]|1[0-2])[/.](\\d{2})(?!\\d)|(${FIN}))`, "g");
const ABREGEE = /(?<![\d/.])((?:19|20)\d{2})\s*[-–/]\s*(\d{2})(?![\d/.-])/g;
// « mars 21 - avril 25 » : le mois en lettres, l'année en deux chiffres.
const DEUX_CHIFFRES = new RegExp(`\\b(?:de )?(${M})\\b\\.? ['’]?(\\d{2})\\s*(?:[-–—/→]|\\ba\\b|\\bau\\b)\\s*(?:(${M})\\b\\.? ['’]?(\\d{2})(?!\\d| (?:19|20)\\d)|(${FIN}))`, "g");
// « 4 ans », « depuis plus de 4 ans », seul ou après l'intitulé : une durée sans date.
const EN_ANS = /(?:^\[?|[,|·•(–—:-]\s*|\s{2,}|(?=\b(?:depuis|pendant)\b))(?:(?:depuis|pendant|environ|plus de|pres de|presque|plus d) )*(?<!\d\s*[-–—]\s*)(\d{1,2}|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) ans?\b\s*(?:[)\]]|(?=[,|·•:–—-]\s|:|$))/, EN_LETTRES = { un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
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
const POSTE = /\b(militaire|artisane?|correspondante? (?:locale?|de presse|informatique)|idel\b|femme de chambre|valet de chambre|agente?|aide|alternan\w+|apprenti\w*|assistant\w*|auxiliaire|avocat\w*|barman|barmaid|barbier|benevole|boucher(?!ie)\w*|boulanger(?!ie)\w*|cariste|charge\w* (d|de|des|du|e commerce)\b|manutentionnaire|mecano|sage femme|sage-femme|\w+therapeute|\w{3,}(psycho|patho|gyneco|cardio|sophro|radio|podo|gastroentero|dermato|onco)logue|sophrologue|osteopathe|notaire|clerc|gendarme|policier\w*|pompier|veterinaire|architecte|(ui|ux|web|motion|product) ?designer|product owner|scrum master|analyste|bibliothecaire|libraire|maitre d hotel|maitre d'hotel|maitre nageu\w*|second de (cuisine|patisserie)|barista|pizzaiolo|sommelier\w*|bucheron\w*|geometre|maraicher\w*|cadre de sante|medecin|pharmacien\w*|kine|accompagnant\w*|garde d.enfants?|encadrant\w*|attache\w* (de|commercial|d)\b|declarant\w*|gouvernante?|concierge|photographe|telesecretaire|teleconseill\w*|telepros\w*|representante?|intervenante?|expert\w* (en|comptable|data)|delegue\w*|adjoint\w*|collaborat\w* (comptable|d|de)\b|couvreur|carreleur|frigoriste|esthetic\w*|preparat\w* (de|en)\b|cheff?e?|coach|commis|commercial\w*|compagnon|comptable|conseill\w*|consultant\w*|cuistot|data (analyst|scientist|engineer|manager)|cuisinier\w*|dev\b|educat\w*|electricien\w*|employee?s?\b|enseignant\w*|equipier\w*|extra|freelance|gerant\w*|gestionnaire|hote|hotesse|infirmier(?!ie)\w*|jardinier\w*|job|juriste|macon\w*|magasinier\w*|manager|man(oe|œ)uvre|mecanicien\w*|menuisier(?!ie)\w*|missions?|peintre|ouvri\w*|plombier\w*|portier|receptionniste|responsable|saisonnier\w*|secretaire|service civique|stage|stagiaire|surveillant\w*|technicien\w*|vigile|videur|atsem|aed|aesh|ash|els|ide|interimaire|homme toutes mains|faisant fonction)\b|\b(?!employeur|traiteur|secteur|moteur|interieur|exterieur|superieur|honneur|chaleur|vapeur|facteur\w)\w{3,}(eur|eure|euse|trice|iste)s?\b|\b(?!atelier|chantier|quartier|papier|courrier|dossier|clavier|premier|dernier|janvier|fevrier|foncier|financier|particulier|entier|mobilier|immobilier|metier|palier|escalier|entretien|quotidien|parisien|ancien|maintien|soutien|matiere|maniere|derniere|premiere|particuliere|riviere|hospitalier|calendrier|sentier|filiere)\w{3,}(ier|iere|ien|ienne)s?\b/;
export const estPoste = (s) => { const m = POSTE.exec(pli(s).replace(/centre commercial|galerie commerciale|zone commerciale|\b(?:beziers|poitiers|pamiers|louviers|coulommiers|moustiers|noirmoutier|montpellier)\b/g, (x) => " ".repeat(x.length))); return !!m && m.index < 28; };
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
  // La colonne de droite est finie, celle de gauche continue : la suite lui revient, jusqu'au titre suivant. Un titre seul en capitales en est un, connu ou non.
  while (b + 1 < lignes.length && !rubriqueCv(lignes[b + 1])) b++;
  const g = [], d = [];
  for (let k = a; k <= b; k++) { if (pres(coupe[k])) { g.push(coupe[k].g); d.push(coupe[k].d); } else if (droite(lignes[k])) d.push(lignes[k].trim()); else { g.push(lignes[k]); d.push(""); } }
  return [...lignes.slice(0, a), ...g, "", ...d, "", ...separerColonnes(lignes.slice(b + 1))];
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
const joindreDates = (t) => t.replace(DEUX_LIGNES, (tout, debut, fin, ouvert) => { if (ouvert) return `${debut} - ${ouvert.replace(/^(?:[àa][ \t]+|[-–][ \t]*)/i, "")}`; const a = Number(debut.slice(-4)), b = Number(fin.slice(-4)); return a <= b && b - a < 45 ? `${debut} - ${fin}` : tout; });
// « 09/2023 >  Technicienne », dans un CV qui écrit « 09/2021 > 08/2023 » ailleurs : la période court encore.
const ouvrirDates = (t) => (/\d{2}\/\d{4}\s*(?:>|→|->)\s*\d{2}\/\d{4}/.test(t) ? t.replace(/^([ \t]*\d{2}\/\d{4}[ \t]*(?:>|→|->))[ \t]+(?=\p{Lu})/gmu, "$1 aujourd'hui  ") : t);
export function rangerCv(texte) {
  texte = ouvrirDates(joindreDates(String(remettre(texte) || "")));
  const brutes = separerColonnes(String(texte || "").normalize("NFC").replace(/\t/g, "    ").replace(/\u00a0/g, " ").replace(/^#{1,4}\s+/gm, "").replace(/^[ \t]*[-–—=*_~]{2,}[ \t]*(\p{L}[^\n]{2,40}?)[ \t]*[-–—=*_~]{2,}[ \t]*$/gmu, "$1").replace(/^([ \t]*)\.[ \t]+(?=\S)/gm, "$1• ").replace(/^([ \t]*)[\uf000-\uf0ff][ \t]*(?=\S)/gm, "$1• ").replace(/\*\*/g, "").split(/\r?\n/));
  const L = [], annonce = brutes.some((b) => rubriqueCv(b)?.rub === "experiences" && !/^\W*(mes )?autres?\b/.test(pli(b))); let rub = null, implicite = false, doux = false, blanc = true, apresTitre = false, tete = 0, autre = false;   // doux : une rubrique d'une seule ligne ne retient pas les suivantes
  for (const [ligneNo, b] of brutes.entries()) {
    if (!b.trim()) { blanc = true; continue; }
    const pointe = /^\s*[-•*–]\s/.test(b), r0 = /^permis de conduire\W*$/.test(pli(b)) && /^\W*(permis|categorie|[a-e]\d?\b)/.test(pli(brutes.slice(ligneNo + 1).find((y) => y.trim()) || "")) ? { rub: "divers", reste: "" } : rubriqueCv(b);
    // « CHANTIERS », « MES MISSIONS CHEZ… » : un titre en capitales que la liste ne connaît pas, suivi d'une période, ouvre le parcours.
    if (!r0 && blanc && rub && rub !== "experiences" && /^[^\p{Ll}\d:,.]{4,40}$/u.test(b.trim())) { const [n1, n2] = brutes.slice(ligneNo + 1).filter((y) => y.trim()), x1 = n1 && datesDe(n1); if (x1?.spans.length && !DIPLOME.test(pli(x1.reste || n2 || "").trim()) && !TITRE.test(pli(x1.reste || n2 || "").trim())) { rub = "experiences"; implicite = autre = doux = false; blanc = apresTitre = true; continue; } }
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
    // Un CV sans titre « Expériences » : après les coordonnées, une période ouvre le parcours.
    if (rub === "contact" && blancAvant && d.spans.length && !/^nee? /.test(f)) rub = null;
    let ou = rub; const fr = pli(d.reste || t);
    if (/^(cv|curriculum vitae|europass|(mon )?dossier de candidature)$/.test(f)) continue;
    if (!rub && /^(autorise\w* a )?travailler en france pour tout employeur$/.test(f)) { L.push({ ...x, rub: "divers" }); continue; }
    if (!rub && ++tete <= 9 && CONTACT.test(t) && (!d.spans.length || /^nee? (le|en) /.test(f))) ou = L.length || !/^\p{L}/u.test(t) ? "contact" : "tete";
    else if (!rub || rub === "experiences") {
      if (/^permis\b(?! (de|d) )/.test(f)) ou = "divers";
      else if (!d.spans.length && /\bpromo(?:tion)? (?:19|20)\d\d\b/.test(f)) ou = "formation";
      else if (LANGUE.test(f) && t.length < 90) ou = "langues";
      else if ((!puce || ((blancAvant || (L[L.length - 1]?.puce && L[L.length - 1].rub === "formation")) && !annonce && (DIPLOME.test(fr) || /^dnb\b/.test(fr)))) && !x.retrait && (DIPLOME.test(fr) || TITRE.test(fr) || /^dnb\b/.test(fr)) && !(d.spans.length && estPoste(d.reste) && /altern|apprenti/.test(f))) ou = "formation";
      else if (!rub && (d.spans.length ? !(annonce && L.length < 5) && !souhait(f, d) : d.seule && !annonce && ((blancAvant && estPoste(d.reste) && !souhait(f, d)) || (d.mois && /^stages?\b/.test(pli(d.reste)) && !souhait(f, d)) || (!souhait(f, d) && !DIPLOME.test(fr) && (/^(?:ete|hiver|printemps|automne|saison) (?:19|20)\d\d ?: \S/.test(f) || (puce && /^\d\d\/\d{4}$/.test(d.date) && /, \p{Lu}/u.test(t) && estPoste(d.reste.split(",")[0]))))))) { rub = ou = "experiences"; implicite = true; }
      else if (implicite && !puce && !x.retrait && !d.spans.length && !(d.seule && RECIT.test(t)) && !(d.seule && (estPoste(d.reste) || (d.mois && !mots0(d.reste)) || /^\W*(?:(?:etes?|hiver|printemps|automne) )?(?:19|20)\d\d\s*:/.test(f)) && !souhait(f, d)) && (x.blanc || (L.length && L[L.length - 1].rub !== "experiences"))) ou = "suite";
    }
    if (ou === "experiences" && !implicite && d.ans && (!puce || /^(depuis |plus de )*\d+ ans\b/.test(f))) { x.d = { ...d, mois: d.ans * 12, date: d.ditAns, reste: d.sansAns }; x.duree = true; }
    L.push({ ...x, rub: ou || "tete" });
  }
  // « suite » : une ligne qui précède une période est son en-tête, sinon elle va dans les informations.
  for (let i = L.length - 1; i >= 0; i--) if (L[i].rub === "suite") L[i].rub = L[i + 1]?.rub === "experiences" && !L[i + 1].blanc ? "experiences" : "divers";
  // La ligne non datée qui touche la première période, quand le CV n'a pas de titres de rubriques, est l'intitulé du poste.
  const p = L.findIndex((l) => l.rub === "experiences"); let h = p; while (h > 1 && p - h < 2 && !L[h].blanc && L[h - 1].rub === "tete") h--;
  if (h < p && L[h].blanc && h > 0 && (estPoste(L[h].t) || (p - h === 2 && !mots0(L[p].d.reste) && estPoste(L[p - 1].t))) && !estPoste(L[p].d.reste) || h === p - 1 && h > 1 && L[h].blanc && nomPropre(L[h].t) && (estPoste(L[p].d.reste) || !mots0(L[p].d.reste) && L[p + 1] && estPoste(L[p + 1].t))) for (let k = h; k < p; k++) L[k].rub = "experiences";

  const E = L.filter((l) => l.rub === "experiences"), exps = [], mots = (s) => (s.match(/\p{L}{3,}/gu) || []).length;
  // « Étés 2024 et 2025 : vendeuse de glaces », « Juin 2026, 6 semaines : stage chez… » : la date ouvre la ligne, le reste raconte.
  const OUVRE = new RegExp(`^(?:etes?|hivers?|printemps|automne|saisons?(?: d \\w+)?|(?:${M})\\.?) (?:19|20)\\d\\d(?:[^a-z:]|\\b(?:et|a|semaines?|mois|jours?)\\b){0,40}:`);
  const enTeteDatee = (l) => (!annonce && !l.puce && l.d.seule && /^(?:ete|hiver|printemps|automne|saison) (?:19|20)\d\d ?: \S/.test(pli(l.t))) || (!l.puce && l.d.seule && OUVRE.test(pli(l.t))) || !l.puce && l.d.seule && /^(?:ete |hiver |printemps |automne |saison (?:d \w+ )?)?(?:19|20)\d\d\b[^a-z]{0,3}(?:\([^)]*\))?\s*:/.test(pli(l.t)) && estPoste(l.d.reste);
  // « Job d'été 2026, hotline d'un opérateur : 40 appels par jour… » : une phrase, mais qui commence par nommer l'emploi et sa date.
  const nommee = (l) => !l.puce && !l.retrait && l.d.seule && /^(jobs?|stages?|saison|emploi|service civique|alternance|apprentissage)\b.{0,55}(19|20)\d\d/.test(pli(l.t));
  const date = (l) => l.d.spans.length > 0 || (l.d.seule && RECIT.test(l.t)) || l.duree || enTeteDatee(l) || nommee(l) || (l.d.seule && !l.puce && !l.retrait && mots(l.d.reste) <= 14 && !/\.$/.test(l.t) && !/%|\bobjectifs?\b|\bmeilleur/i.test(l.t) && (!/\([^)]*\d{4}\)$/.test(l.t) || estPoste(l.t.replace(/\([^)]*\)$/, ""))));
  // « • Famille T., été 2026 », « • 3 semaines chez X (mars 2026) : … » : des expériences en puces, sauf sous un poste déjà daté.
  const enPuce = (l, i) => { if (!l.puce || !l.d.seule || !(l.d.mois || /^\W*(\(|\d{4}|ete|hiver|janv|fev|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)/.test(pli(l.t))) || /\bobjectifs?\b|%/.test(l.t)) return false; let k = i; while (k > 0 && E[k].puce && !(E[k].blanc && k < i && !E[k - 1].puce)) k--; return E[k].puce || !date(E[k]); };
  const reussite = (l, i) => i > 1 && !l.blanc && l.d.spans.length === 1 && !l.d.spans[0].fin && /\bdepuis (?:19|20)\d\d\W*$/.test(pli(l.t)) && mots(l.d.reste) > 2 && !estPoste(l.d.reste) && !nomPropre(l.d.reste) && !MAISON.test(l.d.reste) && !/,/.test(l.t) && !E[i - 1].d.spans.length && !E[i - 1].blanc && l.puce === E[i - 1].puce;
  const D = E.map((l, i) => (date(l) || enPuce(l, i)) && !reussite(l, i) && !/^(dont|y compris)\b/.test(pli(l.t))), seche = (i) => D[i] && !mots(E[i].d.reste.replace(/(?<!\p{L})(?:étés?|hiver|printemps|automne)(?!\p{L})/giu, "").replace(/\b\d{1,2}\s*(semaines?|mois|jours?)\b/i, "")), tetes = (l) => !l.puce && (!l.retrait || (l.t.length < 40 && estPoste(l.t) && !/,/.test(l.t))) && (l.t.length <= 90 || (l.t.length <= 140 && estPoste(l.t))) && !/[.;,]$/.test(l.t);
  const premiere = E.findIndex((_, i) => seche(i)), dateAvant = premiere >= 0 && (premiere === 0 || E[premiere].blanc);
  const pris = new Array(E.length).fill(null);   // en-tête posé sur une autre ligne que la date
  E.forEach((l, i) => {
    if (!D[i]) return;
    const avant = i > 0 && !l.blanc && !D[i - 1] && pris[i - 1] === null && tetes(E[i - 1]), apres = i + 1 < E.length && !E[i + 1].blanc && !D[i + 1] && !E[i + 1].puce && E[i + 1].t.length <= 90;
    // « Hôtesse d'accueil », puis « Clinique des Ormeaux, Nevers » sous une date seule : le métier et la maison.
    const chezQui = (k) => k < E.length && !E[k].puce && !E[k].blanc && !D[k] && pris[k] === null && E[k].t.length <= 70 && !/[.;:]$|\s:\s/.test(E[k].t) && (!estPoste(E[k].t) || MAISON.test(E[k].t) && !/,/.test(E[k].t) || /^\p{Lu}\p{L}+s (?:de |du |des |d['’])/u.test(E[k].t)) && (MAISON.test(E[k].t) || nomPropre(E[k].t.replace(/\s*\([^)]*\)$/, "")));
    if (seche(i)) {
      if (avant && !dateAvant) { pris[i - 1] = i; if (i > 1 && !E[i - 1].blanc && !D[i - 2] && pris[i - 2] === null && tetes(E[i - 2]) && (E[i - 2].blanc || (premiere === 2 && estPoste(E[i - 2].t) !== estPoste(E[i - 1].t)))) pris[i - 2] = i; }
      else if (apres) { pris[i + 1] = i; if (!estPoste(E[i + 1].t) && i + 2 < E.length && !D[i + 2] && !E[i + 2].blanc && tetes(E[i + 2]) && estPoste(E[i + 2].t) && !/^\p{L}{3,}(?:age|tion)s?\s/u.test(E[i + 2].t)) pris[i + 2] = i; else if (estPoste(E[i + 1].t) && !/,/.test(E[i + 1].t) && chezQui(i + 2)) pris[i + 2] = i; }
    } else if (avant && (E[i - 1].blanc || (!dateAvant && estPoste(E[i - 1].t) && mots(l.d.reste) <= 3)) && (estPoste(E[i - 1].t) || !estPoste(l.d.reste))) { pris[i - 1] = i; if (i > 1 && !E[i - 1].blanc && E[i - 2].blanc && !D[i - 2] && pris[i - 2] === null && tetes(E[i - 2]) && !estPoste(E[i - 2].t)) pris[i - 2] = i; }
    else if (!estPoste(l.d.reste) && apres && !/\s:\s/.test(l.d.reste) && estPoste(E[i + 1].t) && E[i + 1].t.length <= 70) pris[i + 1] = i;
    // « Ambulancier        Depuis 05/2021 », puis l'employeur seul sur sa ligne, puis les missions en puces.
    else if (estPoste(l.d.reste) && apres && !l.puce && !/[,|]|\s[–—-]\s|\bchez\b/.test(l.d.reste) && ((E[i + 2]?.puce && !E[i + 2].blanc) || nomPropre(E[i + 1].t)) && /^[\p{Lu}\d]/u.test(E[i + 1].t) && !/[.;:]$/.test(E[i + 1].t)) pris[i + 1] = i;
    // « ▪ Cabinet du Dr X, Bron », puis « Assistante dentaire, de janvier 2018 à septembre 2021 » sans puce.
    else if (estPoste(l.d.reste) && !l.puce && i > 0 && (E[i - 1].puce || (/^[\p{Lu}\d]/u.test(E[i - 1].t) && !/[.;:]$/.test(E[i - 1].t) && !estPoste(E[i - 1].t))) && E[i - 1].blanc && !l.blanc && !D[i - 1] && pris[i - 1] === null && E[i - 1].t.length <= 70) pris[i - 1] = i;
  });
  let cours = null, maison = "";
  // La largeur du bloc : une ligne qui va jusqu'au bord a été coupée par la mise en page, pas par la personne.
  const large = (i) => { let a = i, z = i; while (a > 0 && !E[a].blanc && !D[a - 1] && pris[a - 1] === null) a--; while (z + 1 < E.length && !E[z + 1].blanc && !D[z + 1] && pris[z + 1] === null) z++; return Math.max(...E.slice(a, z + 1).map((l) => l.t.length)); };
  E.forEach((l, i) => {
    // Un employeur, puis ses postes datés en puces : l'employeur vaut pour chacun.
    if (!D[i] && pris[i] === null && !l.puce && !(i && D[i - 1] && E[i - 1].puce && !l.blanc && (l.retrait || /^\p{Ll}/u.test(l.t))) && E[i + 1]?.puce && D[i + 1] && !E[i + 1].blanc) { maison = l.t; cours = null; return; }
    if (!l.puce) maison = "";
    const a = D[i] ? i : pris[i];
    if (a !== null && a !== undefined) {
      if (cours?.a !== a) exps.push(cours = { a, spans: E[a].d.spans, seule: E[a].d.seule, date: E[a].d.date, mois: E[a].d.mois, tetes: [], details: [], texte: maison, maison, pause: /^\W*(pause|interruption)\b|proche aidante?|aidante? familial|recherche d emploi|sans emploi|chomage|(mere|pere|parent) au foyer|conge (parental|maternite|sabbatique)|annee sabbatique|temps libre|auto-?formation/.test(pli(E[a].t)) });
      const t = D[i] ? l.d.reste : l.t;
      // « Laiterie du Bocage    Agent de maintenance », puis « 2018 -> 2021   Dépannage de conditionneuses » : la suite de la date est une tâche.
      if (D[i] && cours.tetes.length && estPoste(cours.tetes.join(" ")) && !estPoste(t) && mots(t) > 1 && TACHE.test(t)) { cours.details.push(t); cours.suite = cours.lignePuce = false; } else if (mots(t)) cours.tetes.push(t);
    } else if (cours) {
      const n = cours.details.length, suit = n && !l.puce && !l.blanc && cours.lignePuce && !/[.;:]$/.test(cours.details[n - 1]) && (E[i - 1].puce || cours.suite ? /^[\p{Ll}(]/u.test(l.t) || E[i - 1].t.length + 1 + l.t.split(/\s/)[0].length > large(i) - 2 && !/[!?]$/.test(E[i - 1].t) : /^[\p{Ll}(]/u.test(l.t) && cours.longue && !/^\p{Ll}/u.test(cours.details[0]) && !(TACHE.test(l.t) && !PENDANT.test(E[i - 1].t) && !/,$/.test(E[i - 1].t)) || E[i - 1].t.length > 9 && coupee(E[i - 1].t, l.t, large(i)));
      if (suit) cours.details[n - 1] += " " + l.t; else cours.details.push(l.t);
      cours.suite = l.puce || (suit && cours.suite); cours.lignePuce = true; cours.longue = l.t.length > 55;
    } else exps.push(cours = { a: i, spans: [], seule: null, date: "", mois: 0, tetes: [l.t], details: [], texte: "" });
    cours.texte += (cours.texte ? "\n" : "") + l.t;
  });
  return { lignes: L, exps };
}

/** « comptage des », puis « supports, cartons abimés » : la phrase n'est pas finie. Ou la ligne touche le bord et la suivante commence par « sur », « le », « qui ». */
const PENDANT = /(?:^|[\s'’(])(?:de|du|des|d['’]|l['’]|la|le|les|un|une|et|ou|à|au|aux|en|pour|avec|sans|sur|sous|dans|par|chez|entre|vers|selon|dont|qui|que|qu['’]|quand|si|jusqu['’]à|anti|non|très|plus|petite?s?|grande?s?|divers(?:es)?|différente?s?|nouveaux|nouvelles?|mes|ses|son|sa|leurs?|ce|cette|ces)$/iu;
const TACHE = /^(?:\p{L}{3,}(?:age|tion|ment)s?|retours?|pose|vente|accueil|conseils?|tri|mise|prise|remise|suivi|contrôle|conduite|livraisons?|saisie|tenue|relève|aide|port|départs?|préparations?)(?=\s|$)/iu;
const LIANT = /^(?:de|du|des|d['’]|le|la|les|l['’]|et|ou|à|au|aux|en|pour|avec|sans|sur|sous|dans|par|chez|entre|vers|selon|dont|qui|que|qu['’]|quand|si|jusqu['’]|puis)(?=[\s'’])|^(?:d|l|qu)['’]/u;
function coupee(a, b, large) {
  if ((a.match(/\(/g) || []).length > (a.match(/\)/g) || []).length && /^[\p{Ll}\d]/u.test(b) && b.includes(")")) return true;
  if (PENDANT.test(a)) return /^[\p{L}\d(]/u.test(b);
  return LIANT.test(b) && a.length + 1 + b.split(/\s/)[0].length > large - 2;
}

const RECIT = /^(?:[^.]{0,40},\s*)?[Jj]['’]ai (?:travaillé|été|fait (?:une? |deux |trois )?(?:saisons?|stages?|remplacements?|CDD|missions?))(?:\s[^.,(]*?)? (?:à|au|chez|pour|dans) ((?:la |le |l['’])?\p{Lu}[^.,(]{2,50}?)(?:,? à (\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)*))?,? (?:comme|en tant que?) (?:une? |d['’])?((?:(?! chez | pour )[^.,(:]){4,50}?)\s*(?=[.,(:]|$)/u;
// « Je suis chez Bâti Test, à Polignac. », « J'étais ouvrier maçon chez Test, à Guarda. »
const ETAIS = /^(?:(?:Avant(?: cela| ça)?|Auparavant|Puis|Ensuite)[\s,]+|,\s*)?(?:[Jj]e suis|[Jj]['’]étais|[Jj]['’]ai été|[Jj]e travaille|[Jj]['’]ai travaillé)(?: (?:comme|en tant que?))?(?: (?:une? |d['’])?((?!chez\b|au |à |pour |dans )(?:(?! chez | pour )[^.,(:]){4,50}?))?\s*(?<=\s)(?:chez|au|à|pour|dans|de(?= (?:la |l['’])?(?:société|jardinerie|boutique|pharmacie|clinique|boulangerie|mairie)\b)) ((?:la |le |l['’])?(?:(?:société|entreprise|association|supermarché|jardinerie|conserverie|boutique|magasin|clinique|pharmacie|boulangerie|mairie|commune|garage|restaurant|h[ôo]tel) (?:de |du |des )?)?\p{Lu}[^.,(]{2,50}?)(?:,? à (\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)*))?\s*(?=[.,(:]|$)/u;
const EMPLOYE = /^[Jj]e suis ((?:employée?|salariée?)) (?:par|de|chez) ([^.,(]{3,50}?(?: \([^)]*\))?)\s*(?=[.,]|$)/u;
/** Le poste, l'employeur et la ville d'une phrase ; les phrases qui suivent racontent le travail, mot pour mot. */
function raconter(e) {
  const t = e.tetes.join(" ").replace(/\(\s*\)/g, " ").replace(/\s+\|\s+(?=(?:chez|au|à|pour|dans|de|comme|en tant)(?!\p{L}))/gu, " "), b = ETAIS.exec(t), par = EMPLOYE.exec(t), m = RECIT.exec(t) || (b && [b[0], b[2], b[3], b[1] || ""]) || (par && [par[0], par[2], "", par[1]]); if (!m || (m[3] ? !par && !estPoste(m[3]) : !b)) return null;
  const suite = [t.slice(m[0].length).replace(/^\s*\(([^)]*)\)\s*[.,]?/, "$1. ").replace(/^[\s.,):]+/, ""), ...e.details].join(" ").split(/(?<=[^\s.]{2}[.!?])\s+(?=\p{Lu})/u).map((x) => x.trim()).filter((x) => /\p{L}/u.test(x));
  const quoi = /[Jj]['’]ai fait (une? (?:saison|stage|remplacement|CDD|mission) (?:de|d['’])\s?[^.,(]{3,25}?) (?:à|au|chez|pour|dans)\s/u.exec(m[0]); if (quoi) suite.unshift(maj(quoi[1]));   // « une saison de deux mois »
  return { poste: maj(m[3].trim()), lieu: maj([m[1].replace(/^(?:la |le |l['’])(?=\p{Ll})/u, ""), m[2]].filter(Boolean).join(", ")), details: suite, raconte: true };
}
/** En-tête d'une expérience : le poste, l'employeur, et ce qui suit « : » sur la même ligne. */
function enTete(tetes, maison) {
  let suite = [];
  const parts = tetes.flatMap((t) => {
    const [tete, ...det] = t.split(/\s:\s/); if (det.length) suite = det.join(" : ").split(/\s*[;,]\s+(?=[a-zàâéèêîôûç])/i);
    const barres = tete.split(/\s+\/(?:\s+|$)/); if (barres.length > 2 && estPoste(barres[0]) && !estPoste(barres[1])) return barres.flatMap((x) => { const m = /^(?:\|\s*)?\((.*)\)$/.exec(x.trim()); return m ? (suite.push(maj(m[1])), []) : [x.trim()]; }).filter(Boolean);
    return tete.replace(/^\s*\|\s+|\s+\|\s*$/g, "").split(/\s+[|–—@]\s+|\s+-\s+(?!(?:\p{Ll}|UI\b)[^,]*,)|\s{3,}|\s+chez\s+(?=\p{Lu}|(?:plusieurs|différents|divers|des|un|une|deux|trois|quatre)\s)/u).map((x) => x.trim()).filter(Boolean);
  });
  if (parts.length > 1 && estPoste(parts[0].split(",")[0]) && /^[^,(]{4,50}, \p{Lu}/u.test(parts[0])) parts.splice(0, 1, parts[0].slice(0, parts[0].indexOf(", ")), parts[0].slice(parts[0].indexOf(", ") + 2));
  if (parts.length === 1) { const i = parts[0].replace(/\([^)]*\)/g, (x) => "_".repeat(x.length)).indexOf(", "); if (i > 0) parts.splice(0, 1, parts[0].slice(0, i), parts[0].slice(i + 2)); }
  if (parts.length === 2 && !estPoste(parts[0])) { const k = parts[1].lastIndexOf(", "), fin = parts[1].slice(k + 2); if (k > 0 && intituleSeul(fin) && !estPoste(parts[1].slice(0, k))) parts.splice(1, 1, parts[1].slice(0, k), fin); }
  // L'employeur d'abord, le métier ensuite : on remet le métier devant. Ce qui est entre parenthèses décrit l'entreprise.
  // « Clinique vétérinaire des Trois Ponts, secrétaire d'accueil » : la clinique est l'employeur, même si « vétérinaire » est un métier.
  parts.forEach((x, i) => { parts[i] = x.replace(/^(?:[\s,;:.>›]|\[\s*\]|\(\s*\))+(?=\S)/, ""); });   // « [avril 2026 - juin 2026] Technicien » : les crochets vides partent avec les dates
  const metier = (x) => !/^(clinique|polyclinique|cabinet|garage|pharmacie|p[ée]pini[èe]res?|restaurant|h[ôo]tel|h[ôo]pital|[ée]cole|coll[èe]ge|lyc[ée]e|mairie|magasin|soci[ée]t[ée]|entreprise|centre|maison|r[ée]sidence|sarl|sas|eurl|ets|[ée]tablissements) /i.test(x) && estPoste(x.replace(/\([^)]*\)?/g, " "));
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
/** « Aide-soignante, 11 ans d'expérience », « Cariste magasinier - Lucé (28) » : le métier seul. */
const metierDuTitre = (t) => { const x = t.replace(/\s+[–|-]\s.*$/, "").replace(/,\s*(?:plus de )?\d+ ans\b.*$/i, ""); return /\p{Ll}/u.test(x) ? x : x.charAt(0) + x.slice(1).toLowerCase(); };
/** Le CV dans les champs de la feuille. */
const ECOLE = /^(lycee|universite|iut|ecole|cfa|greta|afpa|institut|campus|college|faculte|fac |maison familiale|mfr|centre de formation)\b/;
function regrouperFormation(lignes, l0) {
  if (lignes.length !== l0.length) return l0;
  const G = []; let g = null;
  for (const l of lignes) {
    const f = pli(l.t).replace(/^(?:19|20)\d\d(?: ?[-–] ?(?:19|20)\d\d)?\s+(?=[a-z])/, ""), seche = l.d.spans.length || l.d.seule ? !mots0(l.d.reste) : false, k = seche ? "date" : ECOLE.test(f) && !DIPLOME.test(f) ? "ecole" : DIPLOME.test(f) || TITRE.test(f) ? "diplome" : "";
    if (g && k && !l.puce && !l.blanc && !g[k] && !(k === "date" && g.datee)) g[k] = l.t; else G.push(g = k && !l.puce ? { [k]: l.t, l: l.t } : { l: l.t, diplome: l.t, ecole: l.t, date: l.t, seul: true });
    if (l.d.spans.length || l.d.seule) g.datee = true;
  }
  return G.map((x) => (x.seul ? x.l : [x.diplome, x.ecole, x.date].filter(Boolean).join(", ")));
}
const min = (x) => (/^\p{Lu}\p{Ll}/u.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
// Les étés suivants ne doivent pas se lire comme une période : leurs chiffres voyagent masqués, et reviennent à la fin.
const cacher = (t) => t.replace(/\d/g, (c) => String.fromCharCode(0xe000 + Number(c))), montrer = (t) => t.replace(/[\ue000-\ue009]/g, (c) => String(c.charCodeAt(0) - 0xe000));
const CONTRAT = "(?:CDI|CDD(?: saisonnier)?|CTT|int[ée]rim|stage|alternance|apprentissage|contrat [\\p{L} -]{3,30}?)";
/** Les formulaires, la page LinkedIn copiée telle quelle, les phrases d'accueil : remis sous la forme d'un CV avant la lecture. */
function preparer(t) {
  // « Date de début : 04/2022 », « Date de fin : en poste ».
  t = t.replace(/^[ \t]*date de d[ée]but[ \t]*:[ \t]*(.*\d{4})[ \t]*\n[ \t]*date de fin[ \t]*:[ \t]*(.+)$/gim, (_, a, b) => `${a} - ${/\d{4}/.test(b) ? b.trim() : "aujourd'hui"}`);
  if (/^[ \t]*(?:civilit[ée]|pr[ée]nom)[ \t]*:/im.test(t)) t = t.replace(/^[ \t]*(?:civilit[ée][ \t]*:.*|(?:mon )?dossier de candidature|exp[ée]rience n° ?\d+)[ \t]*$/gim, "").replace(/^[^:\n]+:[ \t]*(?:non renseign[ée]e?|n[ée]ant|aucune?)[ \t]*$/gim, "")
    .replace(/^[ \t]*niveau d['’][ée]tudes[ \t]*:.*\n(?=[ \t]*dipl[ôo]mes?[ \t]*:)/gim, "").replace(/^([ \t]*dipl[ôo]mes?[ \t]*:.*?)[ \t]*\n[ \t]*ann[ée]e d['’]obtention[ \t]*:[ \t]*(\d{4})/gim, "$1, $2")
    .replace(/^[ \t]*langue(?: \d)?[ \t]*:[ \t]*(\p{L}+)(?:[ \t]*[-–,][ \t]*niveau[ \t]*:[ \t]*(.+))?$/gimu, (_, l, n) => `Langues : ${l}${n ? ` (${n.trim()})` : ""}`);
  t = t.replace(/^[ \t]*permis de conduire[ \t]*:[ \t]*(?=[A-E]\b)/gim, "Permis ");
  if (/^[ \t]*\+?\d+ relations[ \t]*$/im.test(t)) t = t.replace(/^[ \t]*\+?\d+ relations[ \t]*\n?/gim, "").replace(/[ \t]*·[ \t]*coordonn[ée]es[ \t]*$/gim, "").replace(/[ \t]*(?:…|\.\.\.)[ \t]*voir plus[ \t]*$/gim, "").replace(/^[ \t]*infos[ \t]*$/im, "Profil")
    .replace(/^([^\n]{3,80})\n([^\n]*\d{4}[^\n]*·[^\n]*\b(?:ans?|mois)[ \t]*)\n([ \t]*\p{Lu}[^\n.;:]{2,50})(?=\n(?!\n)|\n\n|$)/gmu, (tout, maison, dates, lieu) => (/^[^,]{2,30}(?:, (?:sur site|hybride|[àa] distance|\p{Lu}[^,]{2,25}))*$/u.test(lieu.trim()) && !estPoste(lieu) ? `${maison}, ${lieu.trim()}\n${dates}` : tout))
    .replace(/^([ \t]*\p{Lu}\p{L}+)[ \t]*\n[ \t]*((?:comp[ée]tence professionnelle|capacit[ée] professionnelle|bilingue|notions|niveau)[^\n]*)$/gimu, (_, l, n) => `${l} (${n.trim().toLowerCase()})`);
  // « Emploi recherché : aide de cuisine » : le titre du CV.
  t = t.replace(/^[ \t]*(?:emploi|poste|m[ée]tier) (?:recherch|souhait|vis)[ée]e?[ \t]*:[ \t]*(\S.{3,70})$/gim, (_, x) => maj(x));
  // « Bonjour, », puis « Je m'appelle Lou Martin, j'ai 27 ans et j'habite à Roubaix. »
  t = t.replace(/^\s*(?:bonjour|bonsoir)[^\n]{0,12}\n+(?=[^\n]*\bje m['’]appelle (\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+){1,3}))/iu, (_, nom) => `${nom}\n`)
    .replace(/^([^\n]+)\nJe m['’]appelle [^,.\n]+,? (?:et )?(j['’]ai (\d\d ans)[^.\n]*?(?:j['’]habite (?:à |au |aux |en )?(\p{Lu}[^.,\n]{2,30}))?)\.[ \t]*/iu, (tout, nom, _, age, ville) => `${nom}\n${age}${ville ? `, ${ville}` : ""}\n`).replace(/^([^\n]+\n[^\n]+\n)(?:voici|voilà) mon parcours[ \t]*[.:]?[ \t]*$/im, "$1");
  t = t.replace(/^[ \t]*c[ôo]t[ée] langues[ \t]*[:,][ \t]*/gim, "Langues : ");
  // « ~ Ma vie d'avant ~ », « * Études * » : un titre décoré d'un seul signe de chaque côté.
  t = t.replace(/^[ \t]*([~*=★•])[ \t]+(\p{L}[^\n~*=★•]{2,40}?)[ \t]+\1[ \t]*$/gmu, "$2");
  const nom1 = /\S.{4,40}/.exec(t)?.[0].trim();
  t = t.replace(/^[ \t]*page \d+ ?(?:sur|\/) ?\d+[ \t]*(?:\n[ \t]*([^\n]{4,90}))?$/gim, (_, x) => (x && !(nom1 && x.startsWith(nom1)) ? x : ""));
  // Un PDF aux colonnes étroites : « professionnalisa-  tion ». Une seule coupure peut être un vrai trait d'union ; plusieurs, c'est la mise en page.
  if ((t.match(/\p{Ll}{2}-[ \t]*\n[ \t]*\p{Ll}{2}/gu) || []).length > 1) {
    t = t.replace(/(\p{Ll}{2})-[ \t]*\n[ \t]*(?=\p{Ll}{2})/gu, "$1"); const l = t.split("\n"), large = Math.max(...l.map((x) => (x.length < 75 ? x.length : 0)));
    for (let i = l.length - 3; i >= 0; i--) if (/, /.test(l[i]) && !/[.:;!?]$/.test(l[i]) && /^\p{Lu}[^.:;!?]*$/u.test(l[i + 1]) && (l[i].length + 1 + l[i + 1].split(/\s/)[0].length > large - 2 || /^\p{Lu}[^,]{1,25}, \p{Lu}/u.test(l[i + 1])) && datesDe(l[i + 2]).spans.length) l.splice(i, 2, `${l[i]} ${l[i + 1]}`);
    t = l.join("\n");
  }
  // « STATION TEST, Saran », puis, en retrait, « CDI depuis le 02/11/2022 : Caissière » : chaque contrat redit sa maison.
  return t.split(/(\n[ \t]*\n+)/).map((bloc) => {
    const l = bloc.split("\n"), tete = l[0].trim(), poste = new RegExp(`^[ \\t]+(?:(${CONTRAT})[ \\t]+)?((?:depuis|du|de|d['’])\\s?.*\\d{4}.*?)[ \\t]*:[ \\t]*(\\S.{2,60})$`, "iu"), m = l.map((x, i) => (i && poste.exec(x)) || null);
    if (!m.some((x) => x && estPoste(x[3])) || /^\s/.test(l[0]) || /\d{4}/.test(tete) || !tete) return bloc;
    return l.slice(1).map((x, i) => (m[i + 1] ? `${i ? "\n" : ""}${m[i + 1][3]}, ${tete}${m[i + 1][1] ? ` (${m[i + 1][1]})` : ""}\n${m[i + 1][2]}` : x.trim())).join("\n");
  }).join("");
}
/** Le texte tel qu'il sort d'un PDF ou d'un modèle : lignes coupées après « de », « à », lettres espacées, « 09/20 → ce jour », prénom et nom sur deux lignes. */
function appreter(texte) {
  const siecle = (a) => (Number(a) > (new Date().getFullYear() % 100) + 1 ? "19" : "20") + a;
  return preparer(String(texte || "").replace(/\r\n?/g, "\n").normalize("NFC"))
    .replace(/(^|[\s,(-])[ée]t[ée] ((?:19|20)\d\d) et (?:[ée]t[ée] )?((?:19|20)\d\d)(?!\d)/gim, (_, a, x, y) => `${a}étés ${x} et ${y}`)
    .replace(/,? ?\bsaisons ((?:19|20)\d\d), (?:(?:19|20)\d\d, )*(?:19|20)\d\d et ((?:19|20)\d\d)(?: \(([^)]*)\))?/gi, (_, a, b, quoi) => ` (saisons${quoi ? `, ${quoi}` : ""}) $1 - $2`.replace("$1", a).replace("$2", b))   // « saisons 2024, 2025 et 2026 (avril à octobre) »
    .replace(/(^|[\s,(])[ée]t[ée]s ((?:19|20)\d\d)((?:, (?:19|20)\d\d)*(?:,| et) (?:19|20)\d\d)(?!\d)/gim, (_, a, x, suite) => `${a}été ${x} (+${cacher(suite.replace(/^,? ?(?:et )?/, ""))})`)   // « étés 2019, 2020 et 2021 »
    .replace(/(\s(?:de|du|des|la|le|les|et|à|en|pour|avec|sur|aux?|\(?depuis)|[\s(][dl]['’])[ \t]*\n[ \t]*(?=[\p{L}\d])/gu, "$1 ")
    .replace(/((?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv\.|févr\.|avr\.|juil\.|sept\.|oct\.|nov\.|déc\.))[ \t]*\n[ \t]*(?=(?:19|20)\d\d\b)/gi, "$1 ")
    .replace(/(?<![\d/])(0[1-9]|1[0-2])\/(\d\d)[ \t]*(?:→|->|[–-]|à)[ \t]*(?:(0[1-9]|1[0-2])\/(\d\d)(?![\d/])|(ce jour|aujourd['’]hui|présent))/gi, (_, m, a, m2, a2, o) => `${m}/${siecle(a)} - ${o || `${m2}/${siecle(a2)}`}`)
    .replace(/^[ \t]*(?:(?:[\p{L}&/][ \t]+){4,}[\p{L}&/]|(?:\p{Lu}[ \t]+){2,}\p{Lu})[ \t]*$/gmu, (l) => l.trim().split(/\s{2,}/).map((m) => m.replace(/\s/g, "")).join(" "))
    .replace(/^[ \t]*[-*•▪‣>–][ \t]+(?=(?:0[1-9]|1[0-2])\/\d{4} - [^:\n]{4,12}[ \t]*:)/gm, "\n")   // « * 02/2020 - 08/2020 : Garage… » ouvre une expérience, ce n'est pas une puce
    // Le formulaire d'un site d'emploi : « Intitulé du poste : … », « Entreprise : … », « Lieu : … », puis les dates.
    .replace(/^[ \t]*(?:intitul[ée](?: du poste)?|poste(?: occup[ée])?|fonction|m[ée]tier)[ \t]*:[ \t]*(.+)\n[ \t]*(?:entreprise|employeur|soci[ée]t[ée])[ \t]*:[ \t]*(.+)\n(?:[ \t]*(?:lieu|ville)[ \t]*:[ \t]*(.+)\n)?[ \t]*(?:(?:dates?|p[ée]riode)[ \t]*:[ \t]*)?(.*\d{4}.*)$/gimu, (_, poste, maison, ville, dates) => `${poste.trim()} | ${maison.trim()}${ville ? `, ${ville.trim()}` : ""} | ${dates.trim()}`)
    .replace(/^[ \t]*description[ \t]*:[ \t]*(?=\S)/gimu, "")
    .replace(/^\s*(\p{Lu}[\p{Lu}'’-]{2,})[ \t]*\n[ \t]*(\p{Lu}[\p{Lu}'’-]{2,})[ \t]*(?=\n)/u, "$1 $2");
}
const MAISON = /^(?:(?:la |le |les |l['’])?(?:clinique|cabinet|garage|pharmacie|restaurant|h[ôo]tel|h[ôo]pital|[ée]cole|coll[èe]ge|lyc[ée]e|mairie|magasin|supermarch[ée]|soci[ée]t[ée]|entreprise|centre|maison|r[ée]sidence|librairie|association|boutique|boulangerie|brasserie|agence|cr[èe]che|spa|camping|bijouterie|parfumerie|cin[ée]ma|clos|domaine|ferme|auberge|cr[êe]perie|pizzeria|mus[ée]e|lunetterie|papeterie|imprimerie|menuiserie|cartonnerie|laiterie|ehpad|universit[ée]|laboratoire|institut|[ée]tude|foyer|salon|atelier|transports?|groupe|sarl|sas|eurl|ets)(?= ))/i;
/** « Supermarché Primavert, Angers » : un employeur et sa ville, seuls sur leur ligne. */
const estMaison = (d) => { const m = /^([^,.;:(]{3,60}) \(\p{Lu}[\p{L}'’ -]{2,30}\)$/u.exec(d || "") || /^([^,.;:]{3,60}), (?:Les? |La |L['’])?\p{Lu}[\p{L}'’ -]{1,30}(?: \([^)]{2,40}\))?$/u.exec(d || ""); return !!m && (MAISON.test(m[1]) || !estPoste(m[1]) && (m[1].match(/(?:^|[\s'’-])\p{Lu}\p{L}+/gu) || []).length > 1); };
/** « Conseillère de vente pour la boutique X », « Professeure au lycée Y » : le métier et la maison dans la même phrase. */
function separer(e) {
  const tout = [e.poste, e.lieu].filter(Boolean).join(", ");
  const je = /^(?:je travaille|j['’]ai travaillé|je suis|j['’]étais|j['’]ai été)(?: à \p{Lu}[\p{L}'’-]+)?(?:,? (?:comme|en tant que))? (?!à |au |aux |chez |en |dans |auprès )([^,.]{4,60}?) (?:chez|pour|au|à|dans)(?! (?:la |le |l['’])?(?:domicile|temps|mi-temps|personnes?|rayon|service|caisse|vente|comptoir|poste)\b)(?: (?:la |le |l['’]))? ?([^.,]{3,60})(?:[.,]\s*|$)/iu.exec(tout);
  if (je && estPoste(je[1])) { const suite = tout.slice(je[0].length).trim(); e.poste = maj(je[1].replace(/^(?:une?|la|le) /i, "")); e.lieu = maj(je[2].trim()); const v = /^(?:à|près de|dans l['’]) ?(\p{Lu}[\p{L}'’-]+)\s*(?:[.,]\s*|$)/u.exec(suite); if (v) e.lieu += `, ${v[1]}`; const fin = v ? suite.slice(v[0].length) : suite; if (fin) e.details.unshift(fin); return; }
  const ville = /^[àÀ] (?=\p{Lu})/u.test(e.lieu || "") ? e.lieu.slice(2) : ""; if (e.lieu && !ville) return;   // « Apprentie au Spa des Barthes, à Dax »
  const m = /^(.{4,60}?) (?:au|à la|à l['’]|aux|chez)\s?(.{3,60})$/u.exec(e.poste); if (m && estPoste(m[1]) && /\p{Lu}/u.test(m[2]) && !/^(mon|ma|mes|un|une|des) /i.test(m[2]) && (MAISON.test(m[2]) || / chez /.test(e.poste))) { e.poste = m[1]; e.lieu = [maj(m[2]), ville].filter(Boolean).join(", "); }
}
/** Des puces « > » : une ligne sans puce qui commence en minuscule finit la précédente. */
const recoller = (l) => { if (!l.some((d) => /^\s*[>›]/.test(d))) return l; const o = []; for (const d of l) { if (o.length && /^\s*\p{Ll}/u.test(d)) o[o.length - 1] += ` ${d.trim()}`; else o.push(d); } return o.map((d) => d.replace(/^\s*[>›]\s*/, "\u0001")); };
/** « transferts CHU. gardes de nuit, 4 par mois. relevage, brancard » : des tâches séparées par des points, sans majuscule. */
const parPoints = (d) => { const l = d.split(/(?<=[\p{L}\d)]{2})(?<!\b(?:env|ex|etc|cat|réf|tél|min|max|janv|févr|avr|juil|sept|oct|nov|déc|bd|av|st|ste|pers|ch|dr))\.\s+(?=\p{Ll}{3})/iu); return l.length > 2 ? l.map((x, i) => (i === l.length - 1 ? x.replace(/\.$/, "") : x)) : [d]; };
/** Une ligne qui est un intitulé de poste, et rien d'autre : « Préparateur de commandes », « Chargée d'accueil et de clientèle ». */
const intituleSeul = (d) => { if (!d || /^\u0001/.test(d) || d.length > 60 || /[.;:!]/.test(d) || /^aide (à|a|au|aux) (?!domicile|soignant)/i.test(d)) return false; const m = POSTE.exec(pli(d)); return !!m && m.index < 3; };
/** Un CV peut écrire le poste, l'employeur, la ville, puis les dates ; ou les dates, l'employeur, la ville, puis le poste. Chaque ligne retrouve sa place. */
function remettreEnTete(exps) {
  const l = [];
  for (const e of exps) {
    const avant = l[l.length - 1], ligne = (x) => [x.poste, x.lieu].filter(Boolean).join(", ");
    if (avant && / en$/.test(e.poste) && /^\d{4}$/.test(e.dates)) { avant.details.push(`${e.lieu ? `${e.lieu}, ${min(e.poste)}` : e.poste} ${e.dates}`, ...e.details); continue; }   // « première vendeuse de l'équipe en 2025 »
    if (/^(janv|f[ée]vr?|mars|avr|mai|juin|juill?|ao[ûu]t|sept|oct|nov|d[ée]c)\.?$/i.test(e.poste)) e.poste = "";   // le mois resté devant la date
    if (!/\p{L}{2,}/u.test(e.lieu || "")) e.lieu = "";
    // « SALON TEST », « Bordeaux », les dates, puis « Coiffeur mixte ».
    if (e.dates && e.lieu && e.lieu.length < 40 && !intituleSeul(e.lieu) && intituleSeul(e.details[0]) && !intituleSeul(e.poste) && (!estPoste(e.poste) || MAISON.test(e.poste) || /^[^\p{Ll}]{9,}$/u.test(e.poste))) { e.lieu = `${e.poste}, ${e.lieu}`; e.poste = e.details.shift(); }
    // « GARAGE DES DEUX RIVES (Strasbourg), mécanicien automobile » : le métier est au bout de la ligne.
    const bouts = [e.poste, e.lieu].filter(Boolean).join(", ").split(/,\s+(?![^(]*\))/), j = !intituleSeul(bouts[0]) && (!estPoste(bouts[0]) || MAISON.test(bouts[0]) || (/^[^\p{Ll}]{9,}(?:\(|$)/u.test(bouts[0]) && /\p{Ll}/u.test(bouts.slice(1).join("")))) ? bouts.findIndex((x, n) => n && intituleSeul(x)) : -1;
    if (j > 0) { e.poste = maj(bouts.splice(j, 1)[0]); e.lieu = bouts.join(", "); }
    if (e.dates && !e.lieu && !intituleSeul(e.poste) && (!estPoste(e.poste) || /^(la|le|les) \p{Lu}/iu.test(e.poste) && /\s\p{Lu}/u.test(e.poste))) {
      const k = e.details.slice(0, 2).findIndex(intituleSeul);
      if (k >= 0 && !e.details.slice(0, k).some((d) => /^\u0001/.test(d) || d.length > 40)) { e.lieu = [e.poste, ...e.details.slice(0, k)].filter(Boolean).join(", "); e.poste = e.details[k]; e.details = e.details.slice(k + 1); }
      else if (avant && !avant.dates && intituleSeul(avant.poste) && avant.details.length < 2) { e.lieu = [avant.lieu, ...avant.details, e.poste].filter(Boolean).join(", "); e.poste = avant.poste; l.pop(); }
      else if (avant && e.poste.length < 50) { const n = avant.details.length, i = [n - 2, n - 1].find((j) => j >= 0 && intituleSeul(avant.details[j]) && !avant.details.slice(j).some((d) => /^\u0001/.test(d) || d.length > 60)); if (i !== undefined) { const fin = avant.details.splice(i); e.lieu = [...fin.slice(1), e.poste].filter(Boolean).join(", "); e.poste = fin[0]; } }
    }
    l.push(e);
  }
  for (const [i, e] of l.entries()) {
    separer(e);
    // La maison en tête, le métier au début de la ligne d'en dessous : « Plagiste : installation des transats », « Aide-soignante de nuit, réponse aux sonnettes ».
    if (e.dates && e.details.length && (!estPoste(e.poste) || MAISON.test(e.poste)) && !(e.lieu && estPoste(e.lieu) && !MAISON.test(e.lieu))) {
      const d = e.details[0].replace(/^\u0001/, ""), m = /^([^:,.;(]{4,58}?)(\s\([^)]*\))?(?:\s*[:,.]\s+|$)/u.exec(d);
      if (m && intituleSeul(m[1])) { e.lieu = [e.poste, e.lieu].filter(Boolean).join(", "); e.poste = maj(m[1].trim()) + (m[2] || ""); e.details.shift(); const suite = d.slice(m[0].length).trim(); if (suite) e.details.unshift(suite); }
    }
    // Deux postes l'un sous l'autre, chez le même employeur : le second commence où le premier finit, sans une ligne entre eux.
    const avant = l[i - 1]; if (avant && !e.lieu && avant.lieu && !avant.details.length && estPoste(e.poste) && !/^(?:divers|différents?|plusieurs|missions?|contrats?|intérim|petits?|jobs?)(?!\p{L})/iu.test(e.poste) && estPoste(avant.poste) && /\d{4}/.exec(avant.dates)?.[0] === /\d{4}(?!.*\d{4})/.exec(e.dates)?.[0]) { e.lieu = avant.lieu; }
    // « Hôte de caisse », puis « Supermarché Primavert, Angers » en dessous.
    if (estPoste(e.poste) && (!e.lieu || /^\p{Ll}/u.test(e.lieu)) && estMaison(e.details[0])) { const d = e.details.shift(); e.lieu = e.lieu ? `${d}, ${e.lieu}` : d; }
    // « MUTUELLE EXEMPLE », puis « Rodez », chacun sur sa ligne.
    else if (estPoste(e.poste) && !e.lieu && /^[^\p{Ll}\d\u0001]{6,60}$/u.test(e.details[0] || "") && /^\p{Lu}[\p{Ll}'’-]+(?:[ -]\p{Lu}?[\p{Ll}'’-]+){0,3}$/u.test(e.details[1] || "") && e.details[1].length < 28) { const [m, v] = e.details.splice(0, 2); e.lieu = `${m}, ${v}`; }
  }
  // « NOVALTIS | Lyon | 2016 – aujourd'hui », puis ses postes datés en dessous : la maison va avec chacun.
  const an = (x) => (/aujourd/i.test(x) ? 9999 : Number(/\d{4}/.exec(x || "")?.[0])), bornes = (e) => e.dates.split(" – ").map(an);
  for (let i = 0; i < l.length - 1; i++) {
    const e = l[i]; if (e.details.length || (e.dates && !e.dates.includes(" – ")) || !e.poste || intituleSeul(e.poste)) continue;
    const [a, b] = e.dates ? bornes(e) : [0, 9999]; let k = i + 1, maison = [e.poste, e.lieu].filter(Boolean).join(", ");
    while (k < l.length && l[k].dates && !l[k].lieu && estPoste(l[k].poste) && bornes(l[k])[0] >= a && (bornes(l[k])[1] ?? bornes(l[k])[0]) <= b) {
      // La maison suivante est restée sous le poste d'avant. Au moindre doute, on ne prête pas un employeur : la case reste vide.
      const fin = k > i + 1 && l[k - 1].details.at(-1);
      if (fin && (estMaison(fin.replace(/\s*\([^)]*\)$/, "")) || /^[^\p{Ll}\u0001]{6,}(?:,|\(|$)/u.test(fin))) maison = l[k - 1].details.pop();
      else if (fin && !/[.;]$/.test(fin) && (fin.match(/\p{Lu}\p{L}+/gu) || []).length > 1) break;
      l[k].lieu = maison; k++;
    }
    if (k > i + 1) l.splice(i--, 1);
  }
  for (const e of l) e.details = e.details.map((d) => maj(d.replace(/^\u0001/, "")));
  return l;
}
/** « Brassac-les-Mines », « Saint-Nazaire (44) » : une ville seule sur sa ligne n'est pas un titre de CV. */
const TRAITS = "calme|patiente?|souriante?|ponctuel(?:le)?|serieu(?:x|se)|rigoureu(?:x|se)|organisee?|motivee?|dynamique|autonome|polie?|sporti(?:f|ve)|a l ecoute|discrete?|soigneu(?:x|se)|sociable|minutieu(?:x|se)|dou(?:x|ce)|observat(?:eur|rice)|courageu(?:x|se)|travailleu(?:r|se)|debrouillarde?|matinale?|bavarde?|curieu(?:x|se)|volontaire|polyvalente?|fiable|creati(?:f|ve)|attenti(?:f|ve)|positi(?:f|ve)|methodique|precise?|bienveillante?|disponible|aimable|enthousiaste|energique|appliquee?";
/** « Douce et ponctuelle. Je parle portugais. Permis B » : trois choses sur une ligne, chacune à sa place. */
const enPhrases = (l) => { if (!["formation", "qualites", "divers"].includes(l.rub)) return [l]; const u = /^([^.]{5,60})\.\s+(?=\p{Lu})/u.exec(l.t); if (u && NOM_LANGUE.test(pli(u[1]))) return [{ ...l, t: u[1] }, { ...l, t: l.t.slice(u[0].length) }]; const b = l.t.split(/(?<=[^\s.]{2}\.|\b(?:permis|et) [A-E]\d?\.)\s+(?=\p{Lu})/iu).filter(Boolean); if (b.length < 2 || !(l.rub === "qualites" || b.some((x) => /^permis\b/.test(pli(x))))) return [l];
  return b.map((t) => ({ ...l, t: t.replace(/\.$/, ""), rub: /^permis\b/.test(pli(t)) ? "divers" : TITRE.test(pli(t)) || DIPLOME.test(pli(t)) ? "formation" : l.rub })); };
/** « CACES R489 1A », puis « (valable jusqu'en 2029) » ; « Charges lourdes : », puis « habitué » : une seule ligne. */
const raccorder = (lignes) => { const o = [], bord = {}; for (const l of lignes) bord[l.rub] = Math.max(bord[l.rub] || 0, l.t.length);
  for (const l of lignes) { const a = o[o.length - 1]; if (a && a.rub === l.rub && ["qualites", "competences", "divers", "formation"].includes(l.rub) && !l.puce && !l.blanc && !/[.;!?]$/.test(a.t) && (/^\(/.test(l.t) || /\s?:$/.test(a.t) || (!l.d.spans.length && l.d.seule === null && /^\p{Ll}/u.test(l.t) && coupee(a.t, l.t, bord[l.rub])))) o[o.length - 1] = { ...a, t: `${a.t} ${l.t}` }; else o.push(l); }
  return o; };
/** « Calme, patient, observateur » : une ligne de qualités, sans titre au-dessus. */
const traits = (t) => { const l = pli(t).replace(/[.\s]+$/, "").split(/\s*[,;]\s*|\s+et\s+/), n = l.filter((x) => new RegExp(`^(?:tres )?(?:${TRAITS})\\b`).test(x)).length; return n > 0 && n * 2 >= l.length && t.length < 120; };
const PARLER = /^(?:je parle |parle |langues? parlees? ?: ?)/i, NOM_LANGUE = /^(?:(?:langue )?(?:anglais|espagnol|allemand|italien|portugais|arabe|chinois|mandarin|japonais|neerlandais|russe|polonais|roumain|turc|francais|kabyle|creole|vietnamien|ukrainien|occitan|breton|basque|catalan|corse|soninke|wolof|bambara|lingala|peul|berbere|tamazight|hebreu|hindi|tamoul|ourdou|persan|farsi|grec|bulgare|serbe|croate|hongrois|tcheque|albanais|armenien|comorien|malgache|alsacien)s?|lsf|langue des signes)\b/;
/** « Anglais courant, espagnol scolaire », « Je parle portugais et français. » : des langues, où que la ligne soit rangée. Rien de la ligne ne se perd. */
function ajouterLangues(cv, brute) {
  const deux = /^(je parle [^.]{4,60})\.\s+(\p{Lu}.+)$/iu.exec(brute); if (deux && ajouterLangues(cv, deux[1])) { for (const x of deux[2].split(/(?<=\p{L}{3}\.)\s+(?=\p{Lu})/u)) cv.divers.push(x); return true; }
  const t = brute.replace(PARLER, "").trim(); if (t.length > 110 || !NOM_LANGUE.test(pli(t)) || DIPLOME.test(pli(t))) return false;
  const l = /\s?:\s/.test(t) ? [t] : t.replace(/\.$/, "").split(/\s*[,;/](?![^(]*\))\s*|\s+et\s+(?![^(]*\))/).filter(Boolean), autres = l.filter((x) => !NOM_LANGUE.test(pli(x)));
  if (autres.length && autres.some((x) => !/^(lue?s?|parlee?s?|ecrite?s?|courant|notions|bilingue|niveau|scolaire|technique|[abc][12]\b|toeic|bulats|debutant|intermediaire|(?:19|20)\d\d$)/.test(pli(x)))) return l.length > autres.length && l.length < 5 && PARLER.test(brute) === false ? (cv.langues.push(...l.filter((x) => !autres.includes(x)).map(maj)), cv.divers.push(maj(autres.join(", "))), true) : false;
  if (autres.length) cv.langues.push(maj(t.replace(/\.$/, ""))); else cv.langues.push(...l.map(maj));
  return true;
}
const NOM_LANGUE_ICI = new RegExp(NOM_LANGUE.source.replace(/^\^/, "(?:^|[^a-z])"));
const LOISIR = /\b(?:rugby|foot(?:ball)?|basket|hand(?:ball)?|tennis|natation|course a pied|trail|randonnees?|petanque|peche|chasse|jardinage|potager|musculation|danse|musique|guitare|piano|cinema|lecture|voyages?|jeux video|echecs|tricot|couture|champignons)\b/;
const VILLE = /^(?:\p{Lu}[\p{L}'’]*-(?:sur|sous|les|lès|le|la|en|de|du|des|aux)-\p{L}[\p{L}'’-]*|(?:\p{Lu}[\p{L}'’]*-)?Sainte?-\p{L}[\p{L}'’-]+)(?:\s\(\d{2,3}\))?$/u;
export function lireCv(texte) {
  const cv = vide(), { lignes, exps } = rangerCv(appreter(texte));
  for (const { t: brute, rub, puce, blanc } of raccorder(lignes).flatMap(enPhrases).map((l) => (l.rub === "langues" && /^(?:je |j['’]|vous |mon |ma )/i.test(l.t) && !NOM_LANGUE_ICI.test(pli(l.t)) ? { ...l, rub: "divers" } : l))) {
    const t = rub === "experiences" ? brute : brute.replace(/^[>›]\s+/, "");
    if (!/[\p{L}\d]/u.test(t)) continue;   // un trait de séparation
    if (rub === "tete" || rub === "contact") {
      const civil = /^(nom|pr[ée]nom|nom et pr[ée]nom|domicile|adresse|t[ée]l[ée]?p?h?o?n?e?|courriel|adresse [ée]lectronique|e-?mail|mail|ville|situation)\s*:\s*(\S.*)$/iu.exec(t);
      if (civil) { const k = pli(civil[1]); if (k === "prenom") cv.nom = `${civil[2]} ${cv.nom}`.trim(); else if (k.startsWith("nom")) cv.nom = `${cv.nom} ${civil[2]}`.trim(); else cv.contact = cv.contact ? `${cv.contact} · ${civil[2]}` : civil[2]; continue; }
    }
    const pa = /^(permis [A-E]\d?(?:(?:,| et) [A-E]\d?)*)\s*[-–,/·]\s*(\d\d ans)$/i.exec(t); if (pa) { cv.divers.push(pa[1]); cv.contact = cv.contact ? `${cv.contact} · ${pa[2]}` : pa[2]; continue; }
    if (rub !== "competences" && rub !== "langues" && ajouterLangues(cv, t)) continue;
    // « Technicien helpdesk     lou@exemple.fr   permis B » : le titre, l'adresse et le permis sur une seule ligne.
    if (rub === "contact") { for (const x of t.split(/\s{3,}/)) { if (/^permis\b(?! (?:de|d) )/.test(pli(x))) cv.divers.push(x); else if (!cv.titre && t !== x && estPoste(x) && !CONTACT.test(x)) cv.titre = x; else cv.contact = cv.contact ? `${cv.contact} · ${x}` : x; } continue; }
    if (rub === "tete" && cv.nom && /^(?:code (?:de la route )?(?:obtenu|en cours)|conduite accompagnee|permis en cours)\b/.test(pli(t))) { cv.divers.push(maj(t)); continue; }
    if (rub === "tete" && cv.nom && !estPoste(t) && /^(?:titulaire (?:du |d['’]un )?)?permis\b/i.test(t)) { cv.divers.push(maj(t.replace(/^titulaire (?:du |d['’]un )?/i, ""))); continue; }
    if (rub === "tete" && cv.nom && /^l(?:a|es?) \p{L}[\p{L}'’-]+ \d{2}$/iu.test(t)) { cv.contact = cv.contact ? `${cv.contact} · ${t}` : t; continue; }
    if (rub === "tete" && cv.nom && !cv.titre && /^\d\d ans, /.test(t) && intituleSeul(t.slice(8))) { cv.titre = maj(t.slice(8)); cv.contact = cv.contact ? `${cv.contact} · ${t.slice(0, 6)}` : t.slice(0, 6); continue; }
    if (rub === "tete" && cv.nom && !estPoste(t) && (/^(?:mari[ée]e?|c[ée]libataire|pacs[ée]e?|divorc[ée]e?|veuf|veuve|\d+ enfants?|un enfant|deux enfants)(?!\p{L})/iu.test(t) || /^\d{1,4}(?:\s?(?:bis|ter))?,? (?:rue|avenue|av\.|venelle|ruelle|cours|place|square|chemin|all[ée]e|impasse|route|quai|boulevard|bd|passage|r[ée]sidence|hameau|lotissement|lieu-dit)\b/i.test(t) || /, (?:quartier|lotissement|r[ée]sidence|centre) /i.test(t) || /^\p{L}[\p{L}'’ -]{2,28} \(?\d{2}\)?$/u.test(t) && !/\b(?:niveau|bac|cat|classe)\b/i.test(t) || /^\p{Lu}[^,\d]{2,40}, [^,]{3,30}, France$/u.test(t))) { cv.contact = cv.contact ? `${cv.contact} · ${t}` : t; continue; }
    if (rub === "tete" && cv.nom && !cv.titre && !estPoste(t) && /^(?:je )?(?:re)?cherche\b/i.test(t)) { cv.profil = cv.profil ? `${cv.profil} ${t}` : t; continue; }
    if (rub === "tete") {
      const carte = !cv.nom && !puce && /^(\S.*?)\s{3,}((?:CACES|SSIAP|SST|HACCP|FIMO|Habilitations?)\b.*)$/u.exec(t); if (carte) { cv.nom = carte[1]; cv.divers.push(carte[2]); continue; }   // « BERRADA Yassine        CACES R489 1A - 3 (valable…) »
      if (!cv.nom && !puce) { const [nom, ...reste] = t.split(/\s+[|–—-]\s+|\s{3,}/), c = reste.filter((x) => CONTACT.test(x)), autre = reste.filter((x) => !CONTACT.test(x) && !(/^permis\b/.test(pli(x)) ? cv.divers.push(x) : !estPoste(x) && /^\d\d ans$|^(?:mari[ée]e?|c[ée]libataire|pacs[ée]e?)(?!\p{L})|^\d enfants?|^\p{Lu}[\p{Ll}'’]+(?:-[\p{L}'’]+)*$/u.test(x) ? c.push(x) : 0)); cv.nom = /^cv$/i.test(nom) && autre.length ? autre.shift() : nom; const m = /^(\p{Lu}[^,\d@]{3,40}),\s+([^@\d]{3,60})$/u.exec(nom); if (m && estPoste(m[2])) { cv.nom = m[1]; cv.titre = maj(m[2]); }   // « Lou Martin, pizzaiolo »
        const age = /^(\p{Lu}[^,\d@]{3,40}),\s+(\d\d ans)$/u.exec(nom); if (age) { cv.nom = age[1]; c.unshift(age[2]); }
        if (c.length) cv.contact = c.join(" · "); if (autre.length) cv.titre = autre.join(" – "); }
      else if (VILLE.test(t) || (cv.titre && !puce && !cv.profil && (!estPoste(t) || /iers$/.test(t)) && /^(?:(?:Le|La|Les) )?\p{Lu}\p{Ll}{2,}(?:-\p{Lu}\p{Ll}+)*$/u.test(t))) cv.contact = cv.contact ? `${cv.contact} · ${t}` : t;
      else if (!cv.titre && /(?:^|[\s,–-])\d\d ans(?=$|[\s,])(?! d)/.test(t) && t.length <= 90) {   // « 22 ans, Lille » : l'état civil ; « Plombier, 34 ans, permis B » : le métier, puis le reste
        const [tete, ...suite] = t.split(/,\s+/), metier = estPoste(tete) && !/\d/.test(tete); if (metier) cv.titre = tete; const reste = metier ? suite.join(", ") : t; cv.contact = cv.contact ? `${cv.contact} · ${reste}` : reste; }
      else if (!cv.titre && !estPoste(t) && /^\p{Lu}\p{Ll}[\p{L}'’-]*(?:[ -]\p{L}[\p{L}'’-]*){0,3}, \p{Lu}\p{Ll}[\p{L}'’-]+$/u.test(t)) cv.contact = cv.contact ? `${cv.contact} · ${t}` : t;   // « Aumont, Lozère »
      else if (!cv.titre && t.length <= 90 && !/[.!?]$/.test(t)) cv.titre = t;
      else if (!cv.profil && cv.titre && !estPoste(cv.titre) && /^\p{Lu}\p{Ll}+(?:[ -]\p{Lu}?\p{Ll}+){0,2}$/u.test(cv.titre) && estPoste(t) && t.length <= 70 && !/[.!?,]$/.test(t)) { cv.contact = cv.contact ? `${cv.titre} · ${cv.contact}` : cv.titre; cv.titre = t; }
      else cv.profil = cv.profil ? `${cv.profil} ${t}` : t;
      continue;
    }
    if (rub === "experiences") continue;
    if (rub === "profil") { cv.profil = cv.profil ? `${cv.profil} ${t}` : t; continue; }
    if (rub === "formation" && /^adresse\s?:/.test(pli(t))) continue;   // l'adresse de l'école, dans un CV Europass
    if (/^(savoir[- ]faire|savoirs?|savoir[- ]etre( professionnels)?)$/.test(pli(t))) continue;
    if (rub === "qualites" && /^(?:souhaits?|projets?|objectifs?|disponibilites?|mobilite)(?:\s*:|\s{2,})/.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())) { cv.divers.push(maj(t.toLowerCase() === t ? t : t.replace(/^(\p{Lu}+)\s*:?\s+/u, (_, x) => `${x.charAt(0)}${x.slice(1).toLowerCase()} : `))); continue; }
    // « Permis B         Échiré (79) », « 06 …, lou@exemple.fr, Vitry » à la fin : les coordonnées restent les coordonnées.
    if (rub === "divers" && /^permis\b/i.test(t) && /\s{3,}/.test(t)) { const [a, ...b] = t.split(/\s{3,}/); cv.divers.push(a); for (const x of b) if (/^\p{Lu}[\p{L}'’ -]+(?: \(\d{2,3}\))?$/u.test(x)) cv.contact = cv.contact ? `${cv.contact} · ${x}` : x; else cv.divers.push(x); continue; }
    if (rub === "divers" && !cv.contact && /@/.test(t) && t.length < 110 && !/\bjoindre\b/i.test(t)) { cv.contact = t; continue; }
    if (rub === "divers" && /^(?:\+33|0)[\d .]{8,16}(?: \([^)]*\))?$/.test(t) && !/\d{2}[ .-]?\d{2}[ .-]?\d{2}/.test(cv.contact)) { cv.contact = cv.contact ? `${cv.contact} · ${t}` : t; continue; }
    // « Vous pouvez me joindre au 06 … ou à lou@exemple.fr. J'ai le permis B. »
    const j = rub === "divers" && /^[^.]*\b(?:joindre|contacter|écrire|appeler)\b.*?@[\w-]+\.\w+\.?\s*/i.exec(t); if (j) { const c = [/(?:\+33|\b0)\s?\d(?:[ .-]?\d{2}){4}/.exec(j[0])?.[0], /[\w.+-]+@[\w.-]+\.\w+/.exec(j[0])?.[0]].filter((x) => x && !cv.contact.includes(x)); cv.contact = [cv.contact, ...c].filter(Boolean).join(" · "); const reste = t.slice(j[0].length); if (reste) cv.divers.push(reste); continue; }
    if (rub === "qualites" && /^(?:allergique|je (?:dois|vise|veux|cherche|souhaite))(?!\p{L})/iu.test(t)) { cv.divers.push(maj(t)); continue; }
    if ((rub === "qualites" || rub === "formation" && !/\d/.test(t) && !DIPLOME.test(pli(t)) && !TITRE.test(pli(t)) && /,/.test(t) && cv.formation.length) && LOISIR.test(pli(t)) && !traits(t)) { cv.divers.push(maj(t.replace(/\.$/, ""))); continue; }
    if (rub === "langues" && !NOM_LANGUE_ICI.test(pli(t)) && traits(t)) { cv.qualites.push(...t.replace(/[.\s]+$/, "").split(/\s*[,;]\s*|\s+et\s+(?=\p{L}+$)/u).map(maj)); continue; }
    if (rub === "langues" && !NOM_LANGUE_ICI.test(pli(t)) && !/\b[abc][12]\b|courant|notions|bilingue|langue|parle|lu\b|scolaire/.test(pli(t))) { cv.divers.push(maj(t)); continue; }
    if (rub === "qualites" || rub === "competences" || rub === "langues") { const tirets = rub === "competences" && (t.match(/\s-\s/g) || []).length > 2; for (const x of t.split(tirets ? /\s+-\s+/ : /\s*[,;·•|](?![^()]*\))\s*|\s{2,}(?=\p{L})/u).map((y) => maj(y.trim())).map((y) => (rub !== "competences" ? y.replace(/(?<=\p{L}{3}|\))\.$/u, "") : y)).filter(Boolean)) cv[rub === "qualites" && /^permis\b/i.test(x) ? "divers" : rub === "competences" && /^(?:bon(?:nes?)? (?:niveau|notions?) |niveau (?:scolaire |courant )?|notions |un peu |bases )(?:en |d['’]|de |du )/i.test(x) && NOM_LANGUE.test(pli(x.replace(/^.*?(?:en |d['’]|de |du )/i, ""))) ? "langues" : rub].push(x); continue; }
    if (["langues", "divers"].includes(rub) && !puce && traits(t) && !/:/.test(t)) { cv.qualites.push(...t.replace(/[.\s]+$/, "").split(/\s*[,;]\s*|\s+et\s+(?=\p{L}+$)/u).map(maj)); continue; }
    // Sous les diplômes, après un blanc : « Permis B », « Calme, patient, observateur », « Je me déplace à vélo » n'en sont pas.
    if (rub === "formation" && !puce && !DIPLOME.test(pli(t)) && !TITRE.test(pli(t)) && !ECOLE.test(pli(t))) {
      if (/^permis\b(?! (?:de|d) )/.test(pli(t))) { cv.divers.push(t); continue; }
      if (/^(?:je|j['’]ai (?!(?:mon|un|une|le|la|suivi|obtenu|passé|validé|fait)\b)|j['’]aime|mes|mon ancien\w*)\b/iu.test(t)) { cv.profil = cv.profil ? `${cv.profil} ${t}` : t; continue; }
      const bouts = t.replace(/[.\s]+$/, "").split(/\s*[,;]\s*/); if (blanc && cv.formation.length && bouts.length > 1 && !/\d/.test(t) && bouts.some((x) => traits(x) || /^bonne? (?:condition|entente|contact|humeur|presentation)/.test(pli(x)))) { for (const x of bouts) cv.qualites.push(maj(x)); continue; }
      if (traits(t) && cv.formation.length) { cv.qualites.push(...t.replace(/[.\s]+$/, "").split(/\s*[,;]\s*|\s+et\s+(?=\p{L}+$)/u).map(maj)); continue; }
    }
    const jai = /^j['’]ai (?:obtenu |eu |passé )?(?:un |une |mon |le |la )?(?=(\S.*))/iu.exec(t); if (jai && ["divers", "formation"].includes(rub) && !/\b(?:pas|jamais|arr[êe]t|abandon|sans)/i.test(t) && DIPLOME.test(pli(jai[1]))) { cv.formation.push(maj(jai[1].replace(/\.$/, ""))); continue; }
    if (rub === "formation" && /,/.test(t) && t.split(/,\s*/).every((x) => DIPLOME.test(pli(x)))) { cv.formation.push(...t.split(/,\s*/)); continue; }   // « CAP coiffure 2019, BP coiffure 2021 »
    cv[rub].push(t);
  }
  cv.formation = regrouperFormation(raccorder(lignes).filter((l) => l.rub === "formation" && cv.formation.includes(l.t)), cv.formation);
  cv.experiences = exps.map((e) => { const x = raconter(e); if (x) return { dates: periodeDite(e), ...x }; const h = enTete(e.tetes, e.maison); return { dates: periodeDite(e), poste: h.poste, lieu: h.lieu, details: recoller([...h.suite, ...e.details]).flatMap(parPoints).map((d) => maj(d.trim())).filter(Boolean) }; }).filter((e) => e.poste || e.details.length);
  // « Je suis maçon depuis 2009. J'ai appris avec mon oncle. », puis les emplois un par un : une présentation, pas un emploi de plus.
  const x0 = exps[0], je0 = x0 && exps.length > 1 && cv.experiences.length === exps.length && /^\s*(?:je suis (?:une? )?([^.,(:]{4,40}?)|je travaille (?:auprès|avec|dans|en)\b[^.,(:]{4,50}?) depuis\b/i.exec(x0.texte);
  if (je0 && (!je0[1] || estPoste(je0[1])) && cv.experiences[1].raconte) { cv.experiences.shift(); if (!cv.titre && je0[1]) cv.titre = maj(je0[1]); cv.profil = [cv.profil, x0.texte.replace(/\n/g, " ")].filter(Boolean).join(" "); }
  cv.experiences = cv.experiences.map(({ raconte, ...e }) => (raconte && !e.poste ? { ...e, poste: estPoste(cv.titre) ? metierDuTitre(cv.titre) : e.lieu, lieu: estPoste(cv.titre) ? e.lieu : "" } : e));
  cv.experiences = remettreEnTete(cv.experiences);
  // Un employeur sans intitulé, en tête du parcours : le poste est celui que la personne écrit en titre.
  const e0 = cv.experiences[0]; if (e0 && (!estPoste(e0.poste) || MAISON.test(e0.poste)) && estPoste(cv.titre) && (!e0.lieu || !estPoste(e0.lieu) && (MAISON.test(e0.poste) || nomPropre(e0.poste) || /^[^\p{Ll}]{5,}$/u.test(e0.poste)))) { e0.lieu = [e0.poste, e0.lieu].filter(Boolean).join(", "); e0.poste = metierDuTitre(cv.titre); }
  for (const e of cv.experiences) {
    const seul = /^\(([^()]{4,40})\)$/.exec(e.poste); if (seul) { e.poste = maj(seul[1]); if (/^(?:je |j['’])/i.test(e.lieu || "")) { e.details.unshift(e.lieu); e.lieu = ""; } }
    const m = /[\s,]*\(\+\s*([^)]*)\)/, an = /^(?:été )?(\d{4})$/i.exec(e.dates)?.[1], x = m.exec(`${e.poste}`) || m.exec(`${e.lieu}`) || m.exec(`${e.details[0] || ""}`) || (an && [...String(texte).matchAll(/(?:^|[\s,(])[ée]t[ée]s ((?:19|20)\d\d)(?:,| et) ?((?:(?:19|20)\d\d(?:, | et )?)+)(?!\d)/gim)].filter((y) => y[1] === an).map((y) => ["", y[2]])[0]); if (x && /^(?:été )?\d{4}$/i.test(e.dates)) { e.dates = `étés ${e.dates.replace(/\D/g, "")}${/,| et /.test(x[1]) ? ", " : " et "}${montrer(x[1])}`; e.poste = e.poste.replace(m, "").trim(); e.lieu = String(e.lieu || "").replace(m, "").trim(); e.details = e.details.map((d) => d.replace(m, "").trim()).filter(Boolean); }
    // « Clinique du Parc », puis « employeur : Hexa Test » : le salarié d'un prestataire.
    const k = e.details.findIndex((d) => /^employeur\s*:\s*\S/i.test(d)); if (k >= 0) { const nom = e.details.splice(k, 1)[0].replace(/^employeur\s*:\s*/i, ""); e.lieu = [nom, e.lieu].filter(Boolean).join(", "); }
  }
  if (!cv.nom) for (const k of ["formation", "competences", "langues", "divers"]) {
    const i = cv[k].findIndex((x) => /^\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?(?: \p{Lu}[\p{Lu}'’-]+){1,3}$/u.test(x)); if (i < 0) continue;
    cv.nom = cv[k].splice(i, 1)[0]; if (!cv.titre && cv[k][i] && !DIPLOME.test(pli(cv[k][i])) && cv[k][i].length <= 60) cv.titre = cv[k].splice(i, 1)[0]; break;
  }
  if (!cv.titre && cv.profil.length < 60 && estPoste(cv.profil) && !/[.!?]|^(?:devenir|trouver|obtenir|intégrer|évoluer|travailler|rejoindre|être|changer)\s/i.test(cv.profil)) { cv.titre = cv.profil; cv.profil = ""; }   // « Objectif : technicien support »
  cv.nom = cv.nom.replace(/^(?:m\.|mr|mme|mlle|monsieur|madame|mademoiselle)\s+(?=\p{L})/iu, "").replace(/^cv(?: de)?\s*[-–:]?\s+(?=\p{L})/iu, "").replace(/^[^\p{L}]+|[^\p{L}.)]+$/gu, "");   // « ★ Lou Martin ★ »
  const lieuSeul = cv.titre && !estPoste(cv.titre) && /^\p{Lu}\p{Ll}[\p{L}'’-]*(?: (?:centre|centre-ville|nord|sud|est|ouest))?$/u.test(cv.titre) && !cv.experiences.some((e) => pli(`${e.poste} ${e.details.join(" ")}`).includes(pli(cv.titre))) && cv.experiences.some((e) => estPoste(e.poste));
  if (lieuSeul) { cv.contact = cv.contact ? `${cv.titre} · ${cv.contact}` : cv.titre; cv.titre = ""; }
  const de0 = /^(\p{Lu}[^,;:.()\d]{3,40}?),? depuis (?:\p{L}+ )?(?:19|20)\d\d/u.exec(cv.profil); if (!cv.titre && de0 && intituleSeul(de0[1])) { cv.titre = de0[1]; const x = cv.experiences[0]; if (x && (!estPoste(x.poste) || MAISON.test(x.poste)) && (!x.lieu || !estPoste(x.lieu)) && nomPropre(x.poste) && /aujourd/i.test(x.dates)) { x.lieu = [x.poste, x.lieu].filter(Boolean).join(", "); x.poste = de0[1]; } }
  if (!cv.titre && cv.experiences[0]) { const x = cv.experiences[0].poste.replace(/\s\([^)]*\)$/, ""); cv.titre = MAISON.test(x) || /^ambulances /i.test(x) ? cv.formation.map((f) => f.replace(/\s*\(.*$/, "")).find((f) => f.length < 50 && intituleSeul(f) && !DIPLOME.test(pli(f))) || "" : x; }   // le titre vient du CV : le poste le plus récent
  cv.langues = cv.langues.map((x) => maj(x.replace(/^et (?=\p{L})/iu, ""))).filter((x, i, l) => !l.some((y, j) => j !== i && pli(y).startsWith(pli(x)) && (y.length > x.length || j < i)));   // « Français », déjà dit « Français, niveau B1 »
  const propre = (x) => montrer(x).replace(/\s+(?=,)/g, "").replace(/[ \t]{2,}/g, " ").trim();
  for (const k of ["titre", "profil"]) cv[k] = propre(cv[k]);
  for (const k of ["formation", "competences", "qualites", "langues", "divers"]) cv[k] = cv[k].map(propre).filter(Boolean);
  for (const e of cv.experiences) { e.poste = propre(e.poste); e.lieu = propre(e.lieu).replace(/[\s,]+\.$|(?<=\p{L}{4}|\))\.$/u, "").replace(/,\s*$/, ""); e.poste = e.poste.replace(/(?<=\p{L}{4})\.$/u, ""); e.details = e.details.map(propre).filter(Boolean); }
  return cv;
}
