// Lecture d'un CV collé (Word, PDF, LinkedIn, texte libre) : rubriques, dates, expériences.
// Sert à l'éditeur (remplir la feuille) et à l'analyse (compter les années). Aucun appel réseau, rien n'est ajouté ni deviné :
// ce qui ne se range pas reste écrit tel quel.

const pli = (s) => String(s).normalize("NFC").split("").map((c) => c.normalize("NFD")[0]).join("").toLowerCase().replace(/[’'`´]/g, " ");   // même longueur que l'original : les dates se retirent au bon endroit
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const PUCE = /^[\s•·*▪●○◦‣⁃■□▸►➤➢✓✔✅☑→›»+\u2013\u2014-]+(?=\S)/u;

/* ---------- rubriques ---------- */
const RUBRIQUES = [
  ["experiences", /^(mes |mon |les )?(experiences?|parcours?|xp|emplois?( occupes?)?|jobs?|petits boulots|saisons|missions|stages?|alternances?|postes? occupes?|vie professionnelle|carriere|activites? professionnelles?|ce que j ai fait|ou j ai travaille)( (pro|pros|professionnel(le)?s?|de travail|et (stages?|jobs|emplois|missions|petits boulots)|interim|en interim|etudiants?|d ete|cles?|significatives?|anterieures?))*$/],
  ["formation", /^(mes |ma |les )?(formations?|diplomes?|etudes|cursus|scolarite|parcours scolaire|certifications?|habilitations?|caces)(( et | & | \/ |\/|, )(diplomes?|formations?|concours|certifications?|habilitations?|permis|titres?))*( (scolaires?|academiques?|initiales?|continues?|professionnelles?|universitaires?))*$/],
  ["competences", /^(mes |les )?(competences?|savoir[- ]faire|outils|logiciels|informatique|stack( technique)?|specialites|savoirs|technologies|expertises?)( (cles?|techniques?|professionnelles?|informatiques?|metiers?|principales?))*( et outils)?$/],
  ["qualites", /^(mes |les )?(qualites|savoir[- ]etre|atouts|points forts|personnalite|soft skills|forces|aptitudes)( (personnelles|humaines|professionnelles))?$/],
  ["langues", /^(mes )?langues?( (vivantes?|etrangeres?|parlees))?$/],
  ["profil", /^(mon )?(profil( professionnel)?|a propos( de moi)?|resume|qui suis[- ]je|objectifs?( professionnels?)?|accroche|presentation|en bref)$/],
  ["contact", /^(mes )?(contacts?|coordonnees|me contacter|me joindre)$/],
  ["divers", /^(divers|aussi|autres?|(autres )?informations?( complementaires?| utiles?| pratiques?)?|infos?( utiles| pratiques)?|centres? d interets?|loisirs?|interets?|hobbies|permis|mobilite|benevolat|vie associative|references?)$/],
];
/** « FORMATION », « Langues : anglais » : { rub, reste }, ou null pour une ligne ordinaire. */
export function rubriqueCv(ligne) {
  const t = ligne.replace(PUCE, "").trim().replace(/^(?:[IVX]{1,4}|\d)\s?[.)]\s+/, "").replace(/\s*\([^)]*\)$/, ""), titre = (s) => pli(s).replace(/[\s:?!.]+$/, "").trim(), de = (s) => RUBRIQUES.find(([, re]) => re.test(titre(s)))?.[0];
  if (t.length <= 60 && de(t)) return { rub: de(t), reste: "" };
  const m = /^([^:]{3,40}?)\s*:\s*(\S.*)$/.exec(t), r = m && de(m[1]);
  return r ? { rub: r, reste: /^permis$/.test(titre(m[1])) ? `Permis ${m[2]}` : m[2], enLigne: true } : null;
}

/* ---------- dates ---------- */
const M = "janvier|janv|jan|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|sep|octobre|oct|novembre|nov|decembre|dec";
const NUM = { jan: 1, fev: 2, mar: 3, avr: 4, mai: 5, juin: 6, juil: 7, aou: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const ATOME = `(?:(?:\\d{1,2}[/.-])?(\\d{1,2})[/.]\\s?|(?:\\d{1,2} )?(${M})\\.?\\s+)?((?:19|20)\\d{2})(?!\\d)`;
const FIN = "aujourd hui|aujourdhui|auj\\b\\.?|ce jour|present\\b|en cours|maintenant|actuel\\w*|now\\b|today|en poste";
const SEP = "\\s*(?:\\s(?=(?:19|20)\\d{2}\\b)|-+>?|–|—|→|>|/|\\ba\\b|\\bau\\b|\\bjusqu (?:a|en|au)\\b|\\bet\\b)\\s*";
const PLAGE = new RegExp(`(?:\\b(?:de|du|depuis|entre)\\s+)?(?<![\\d/.])${ATOME}${SEP}(?:(?:a|en|au)\\s+)?(?:${ATOME}|(${FIN}))`, "g");
const DEPUIS = new RegExp(`\\bdepuis (?:le |la |debut |fin |mi[- ]?|l ete )?${ATOME}`, "g");
const COURTE = new RegExp(`(?<![\\d/.])(0?[1-9]|1[0-2])[/.](\\d{2})\\s*(?:-|–|—|\\ba\\b|\\bau\\b)\\s*(?:(0?[1-9]|1[0-2])[/.](\\d{2})(?!\\d)|(${FIN}))`, "g");
const ABREGEE = /(?<![\d/.])((?:19|20)\d{2})\s*[-–/]\s*(\d{2})(?![\d/.-])/g;
const moisDe = (n, nom) => { if (n) return Number(n) >= 1 && Number(n) <= 12 ? Number(n) : 0; return nom ? NUM[nom.slice(0, 4)] || NUM[nom.slice(0, 3)] || 0 : 0; };
const dire = (m, a) => (m ? `${String(m).padStart(2, "0")}/${a}` : String(a));

/**
 * Les périodes d'une ligne et le reste de la ligne, sans elles.
 * @returns {{spans: {debut, fin, de, a}[], seule: number|null, mois: number, reste: string}} de et a : années décimales
 */
export function datesDe(ligne) {
  const t = String(ligne).normalize("NFC"), f = pli(t), auj = new Date(), an = auj.getFullYear(), maint = an + auj.getMonth() / 12;
  const spans = [], trous = [], libre = (i, n) => !trous.some(([a, b]) => i < b && i + n > a);
  const poser = (m, m1, a1, m2, a2) => {   // a2 vide : en cours
    a1 = Number(a1); if (!libre(m.index, m[0].length) || a1 > an + 1) return;
    const de = a1 + (m1 ? (m1 - 1) / 12 : 0), fin = a2 ? Math.min(Number(a2) + (m2 || 0) / 12, m1 || m2 ? maint : an) : m1 ? maint : an;
    if ((a2 && Number(a2) < a1) || fin - de > 50) return;
    spans.push({ debut: dire(m1, a1), fin: a2 ? dire(m2, a2) : "", de, a: Math.max(fin, de) }); trous.push([m.index, m.index + m[0].length]);
  };
  for (const m of f.matchAll(PLAGE)) poser(m, moisDe(m[1], m[2]), m[3], moisDe(m[4], m[5]), m[7] ? "" : m[6]);
  for (const m of f.matchAll(DEPUIS)) poser(m, moisDe(m[1], m[2]), m[3], 0, "");
  const siecle = (x) => (Number(x) <= (an % 100) + 1 ? 2000 : 1900) + Number(x);
  for (const m of f.matchAll(COURTE)) poser(m, Number(m[1]), siecle(m[2]), Number(m[3] || 0), m[5] ? "" : siecle(m[4]));
  for (const m of f.matchAll(ABREGEE)) if (Number(m[2]) > 12 && Number(m[2]) > Number(m[1]) % 100 && Number(m[2]) <= (an % 100) + 1) poser(m, 0, m[1], 0, Number(m[1].slice(0, 2) + m[2]));
  const an1 = !spans.length && f.match(new RegExp(`(?<![\\d/.])${ATOME}`)), dur = f.match(/\b(\d{1,2})\s*mois\b/);
  if (an1 && !/\d/.test(f[an1.index + an1[0].length] || "")) trous.push([an1.index, an1.index + an1[0].length]);
  const reste = trous.sort((a, b) => b[0] - a[0]).reduce((s, [a, b]) => s.slice(0, a) + " " + s.slice(b), t);
  return { spans, seule: an1 ? Number(an1[3]) : null, date: an1 ? dire(moisDe(an1[1], an1[2]), an1[3]) : "", mois: dur ? Number(dur[1]) : 0, reste: rogner(reste) };
}
const rogner = (s) => s.replace(/\s*\.{4,}\s*/g, " | ").replace(/\s{3,}/g, " | ").replace(/^\s*(?:été|hiver|printemps|automne)?\s*\((?:de |mi-)?(?:janv|fév|mars|avr|mai|juin|juil|août|sept|oct|nov|déc)[^)]{0,30}\)\s*:?\s*/i, "").replace(/\(\s*[,;-]*\s*\)/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/^[\s,;:|/•·→>–—-]+|[\s,;:|/•·→>–—-]+$/g, "").replace(/^(avant|puis|ensuite|auparavant|actuellement|avant cela)\s*[:,]\s+/i, "").replace(/\s*[|–—-]\s*[|–—-]\s*/g, " – ").replace(/[ \t]+/g, " ").trim();

/* ---------- métier ou employeur ---------- */
const POSTE = /\b(militaire|idel\b|femme de chambre|valet de chambre|agente?|aide|alternan\w+|apprenti\w*|assistant\w*|auxiliaire|avocat\w*|barman|barmaid|barbier|benevole|boucher(?!ie)\w*|boulanger(?!ie)\w*|cariste|charge\w* (d|de|des|du|e commerce)\b|manutentionnaire|mecano|sage femme|sage-femme|\w+therapeute|\w{3,}(psycho|patho|gyneco|cardio|sophro|radio|podo|gastroentero|dermato|onco)logue|sophrologue|osteopathe|notaire|clerc|gendarme|policier\w*|pompier|veterinaire|architecte|(ui|ux|web|motion|product) ?designer|product owner|scrum master|analyste|bibliothecaire|libraire|maitre d hotel|maitre d'hotel|maitre nageu\w*|second de (cuisine|patisserie)|barista|pizzaiolo|sommelier\w*|bucheron\w*|geometre|maraicher\w*|cadre de sante|medecin|pharmacien\w*|kine|accompagnant\w*|garde d.enfants?|encadrant\w*|attache\w* (de|commercial|d)\b|declarant\w*|gouvernante?|concierge|photographe|telesecretaire|teleconseill\w*|telepros\w*|representante?|intervenante?|expert\w* (en|comptable|data)|delegue\w*|adjoint\w*|collaborat\w* (comptable|d|de)\b|couvreur|carreleur|frigoriste|esthetic\w*|preparat\w* (de|en)\b|cheff?e?|coach|commis|commercial\w*|compagnon|comptable|conseill\w*|consultant\w*|cuistot|data (analyst|scientist|engineer|manager)|cuisinier\w*|dev\b|educat\w*|electricien\w*|employee?s?\b|enseignant\w*|equipier\w*|extra|freelance|gerant\w*|gestionnaire|hote|hotesse|infirmier(?!ie)\w*|jardinier\w*|job|juriste|macon\w*|magasinier\w*|manager|man(oe|œ)uvre|mecanicien\w*|menuisier(?!ie)\w*|missions?|peintre|ouvri\w*|plombier\w*|portier|receptionniste|responsable|saisonnier\w*|secretaire|service civique|stage|stagiaire|surveillant\w*|technicien\w*|vigile|videur|atsem|aed|aesh|ash|els|ide|interimaire|homme toutes mains|faisant fonction)\b|\b(?!employeur|traiteur|secteur|moteur|interieur|exterieur|superieur|honneur|chaleur|vapeur|facteur\w)\w{3,}(eur|eure|euse|trice|iste)s?\b|\b(?!atelier|chantier|quartier|papier|courrier|dossier|clavier|premier|dernier|janvier|fevrier|foncier|financier|particulier|entier|mobilier|immobilier|metier|palier|escalier|entretien|quotidien|parisien|ancien|maintien|soutien|matiere|maniere|derniere|premiere|particuliere|riviere|hospitalier|calendrier|sentier|filiere)\w{3,}(ier|iere|ien|ienne)s?\b/;
export const estPoste = (s) => { const m = POSTE.exec(pli(s).replace(/centre commercial|galerie commerciale|zone commerciale/g, (x) => " ".repeat(x.length))); return !!m && m.index < 28; };
const DIPLOME = /^(obtention |titulaire )?(d[ue] |d |mon |un |une )?(cap\b|bep\b|bac\b|baccalaureat|bts\b|dut\b|but\b|deust\b|licence\b|master\b|mastere|bachelor|doctorat|titre (professionnel|pro|d)\b|diplome|brevet\b|mention complementaire|cqp\b|bp \w|bpjeps|de[aei]{1,3}s?\b(?= )|dees\b|deme\b|dcg\b|dscg\b|capa\b|crpe\b|vae\b|mooc\b|bootcamp|bpa\b|bepa\b|l[123] |m[12] |[12](re|ere|e|eme) annee )/;
const TITRE = /^(caces|sst\b|habilitations?\b|fimo|fco\b|afgsu|psc ?1|bafa\b|bafd\b|ssiap|haccp|carte (pro|professionnelle|de conducteur)|certifi\w+|attestation|laureate? d|pse ?[12]|b[012][rvsl]*\b|formation (haccp|sst|incendie|a la|aux|en|premiers)|aipr)\b/;
const LANGUE = /^(anglais|espagnol|allemand|italien|portugais|arabe|chinois|mandarin|japonais|neerlandais|russe|polonais|roumain|turc|francais|langue des signes|lsf|kabyle|creole|vietnamien|ukrainien)\b/;
const CONTACT = /@|(?:\+33|\b0)\s?\d(?:[ .-]?\d{2}){4}|\b\d{5}\b \p{Lu}|linkedin\.|github\.|^n[ée]e? (le|en) |^\d{1,4}\s?(bis|ter)?,? (rue|avenue|av\.|boulevard|bd|place|chemin|allée|impasse|route|quai)\b/iu;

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
export function rangerCv(texte) {
  const brutes = separerColonnes(String(texte || "").normalize("NFC").replace(/\t/g, "    ").replace(/\u00a0/g, " ").replace(/^#{1,4}\s+/gm, "").replace(/\*\*/g, "").split(/\r?\n/));
  const L = [], annonce = brutes.some((b) => rubriqueCv(b)?.rub === "experiences"); let rub = null, implicite = false, doux = false, blanc = true, apresTitre = false, tete = 0;   // doux : une rubrique d'une seule ligne ne retient pas les suivantes
  for (const b of brutes) {
    if (!b.trim()) { blanc = true; continue; }
    const pointe = /^\s*[-•*–]\s/.test(b), r0 = rubriqueCv(b);
    // Une puce dans une rubrique, ou « Formation continue » au milieu d'une liste : une ligne, pas un titre.
    const r = r0 && !r0.reste && rub && (pointe || ((!blanc || apresTitre) && b !== b.toUpperCase() && !/:\s*$/.test(b) && (r0.rub === rub || /continue|initiale/i.test(b)))) ? null : r0;
    // « Outils : Excel, SAP » dans une expérience en est un détail, pas une rubrique.
    if (r && !(r.enLigne && rub === "experiences" && !blanc && !implicite && (r.rub === "competences" || r.rub === "qualites"))) {
      rub = r.rub; implicite = false; doux = !!r.enLigne || r.rub === "profil"; blanc = apresTitre = true; if (!r.reste) continue;
      L.push({ t: r.reste, rub, puce: false, retrait: false, blanc: true, d: datesDe(r.reste) }); blanc = apresTitre = false; continue;
    }
    const puce = PUCE.test(b.trimStart()) && !/^\s*\+\s?33/.test(b), t = b.replace(PUCE, "").replace(/^o\s+(?=\S)/, "").trim(); if (!t) continue;
    const f = pli(t), d = datesDe(t), blancAvant = blanc, x = { t, puce, retrait: /^\s{2,}/.test(b), blanc, d }; blanc = apresTitre = false;
    if (doux && rub !== "experiences" && d.spans.length && estPoste(d.reste) && !DIPLOME.test(pli(d.reste))) { rub = null; doux = false; }
    if (rub === "formation" && d.spans.length && /^(alternance|apprentissage|stage)\b/.test(pli(d.reste))) { rub = "experiences"; implicite = true; }
    let ou = rub; const fr = pli(d.reste || t);
    if (/^(cv|curriculum vitae)$/.test(f)) continue;
    if (!rub && ++tete <= 9 && CONTACT.test(t) && !d.spans.length) ou = L.length || !/^\p{L}/u.test(t) ? "contact" : "tete";
    else if (!rub || rub === "experiences") {
      if (/^permis\b(?! (de|d) )/.test(f)) ou = "divers";
      else if (LANGUE.test(f) && t.length < 90) ou = "langues";
      else if (!puce && !x.retrait && (DIPLOME.test(fr) || TITRE.test(fr)) && !(d.spans.length && estPoste(d.reste) && /altern|apprenti/.test(f))) ou = "formation";
      else if (!rub && (d.spans.length ? !(annonce && L.length < 5) : d.seule && blancAvant && !annonce && estPoste(d.reste))) { rub = ou = "experiences"; implicite = true; }
      else if (implicite && !puce && !x.retrait && !d.spans.length && (x.blanc || (L.length && L[L.length - 1].rub !== "experiences"))) ou = "suite";
    }
    L.push({ ...x, rub: ou || "tete" });
  }
  // « suite » : une ligne qui précède une période est son en-tête, sinon elle va dans les informations.
  for (let i = L.length - 1; i >= 0; i--) if (L[i].rub === "suite") L[i].rub = L[i + 1]?.rub === "experiences" && !L[i + 1].blanc ? "experiences" : "divers";
  // La ligne non datée qui touche la première période, quand le CV n'a pas de titres de rubriques, est l'intitulé du poste.
  const p = L.findIndex((l) => l.rub === "experiences"); let h = p; while (h > 1 && p - h < 2 && !L[h].blanc && L[h - 1].rub === "tete") h--;
  if (h < p && L[h].blanc && h > 0 && (estPoste(L[h].t) || (p - h === 2 && !mots0(L[p].d.reste) && estPoste(L[p - 1].t))) && !estPoste(L[p].d.reste)) for (let k = h; k < p; k++) L[k].rub = "experiences";

  const E = L.filter((l) => l.rub === "experiences"), exps = [], mots = (s) => (s.match(/\p{L}{3,}/gu) || []).length;
  const enTeteDatee = (l) => !l.puce && l.d.seule && /^(?:ete |hiver |printemps |automne |saison (?:d \w+ )?)?(?:19|20)\d\d\b[^a-z]{0,3}(?:\([^)]*\))?\s*:/.test(pli(l.t)) && estPoste(l.d.reste);
  const date = (l) => l.d.spans.length > 0 || enTeteDatee(l) || (l.d.seule && !l.puce && !l.retrait && mots(l.d.reste) <= 14 && !/\.$/.test(l.t) && !/%|\bobjectifs?\b|\bmeilleur/i.test(l.t) && (!/\([^)]*\d{4}\)$/.test(l.t) || estPoste(l.t.replace(/\([^)]*\)$/, ""))));
  const D = E.map((l) => date(l) && !/^(dont|y compris)\b/.test(pli(l.t))), seche = (i) => D[i] && !mots(E[i].d.reste), tetes = (l) => !l.puce && !l.retrait && l.t.length <= 90 && !/[.;,]$/.test(l.t);
  const premiere = E.findIndex((_, i) => seche(i)), dateAvant = premiere >= 0 && (premiere === 0 || E[premiere].blanc);
  const pris = new Array(E.length).fill(null);   // en-tête posé sur une autre ligne que la date
  E.forEach((l, i) => {
    if (!D[i]) return;
    const avant = i > 0 && !l.blanc && !D[i - 1] && pris[i - 1] === null && tetes(E[i - 1]), apres = i + 1 < E.length && !E[i + 1].blanc && !D[i + 1] && !E[i + 1].puce && E[i + 1].t.length <= 90;
    if (seche(i)) {
      if (avant && !dateAvant) { pris[i - 1] = i; if (i > 1 && !E[i - 1].blanc && !D[i - 2] && pris[i - 2] === null && tetes(E[i - 2]) && E[i - 2].blanc) pris[i - 2] = i; }
      else if (apres) { pris[i + 1] = i; if (!estPoste(E[i + 1].t) && i + 2 < E.length && !D[i + 2] && !E[i + 2].blanc && tetes(E[i + 2]) && estPoste(E[i + 2].t)) pris[i + 2] = i; }
    } else if (avant && E[i - 1].blanc && (estPoste(E[i - 1].t) || !estPoste(l.d.reste))) pris[i - 1] = i;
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
      if (cours?.a !== a) exps.push(cours = { a, spans: E[a].d.spans, seule: E[a].d.seule, date: E[a].d.date, mois: E[a].d.mois, tetes: [], details: [], texte: maison, maison, pause: /recherche d emploi|sans emploi|chomage|(mere|pere|parent) au foyer|conge (parental|maternite|sabbatique)|annee sabbatique|temps libre|auto-?formation/.test(pli(E[a].t)) });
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
export function lireCv(texte) {
  const cv = vide(), { lignes, exps } = rangerCv(texte);
  for (const { t, rub, puce } of lignes) {
    if (rub === "tete" || rub === "contact") {
      const civil = /^(nom|pr[ée]nom|nom et pr[ée]nom|domicile|adresse|t[ée]l[ée]?p?h?o?n?e?|courriel|e-?mail|mail|ville|situation)\s*:\s*(\S.*)$/iu.exec(t);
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
    if (rub === "qualites" || rub === "competences" || rub === "langues") { cv[rub].push(...t.split(/\s*[,;·•|](?![^()]*\))\s*/).map((x) => maj(x.trim())).filter(Boolean)); continue; }
    if (rub === "formation" && /,/.test(t) && t.split(/,\s*/).every((x) => DIPLOME.test(pli(x)))) { cv.formation.push(...t.split(/,\s*/)); continue; }   // « CAP coiffure 2019, BP coiffure 2021 »
    cv[rub].push(t);
  }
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
