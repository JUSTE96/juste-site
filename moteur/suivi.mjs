// Suivi des candidatures : ce qui se calcule sans la page (rangement, messages prêts, rappel, import et export).
// La liste vit dans le navigateur, sous la clé CLE. Rien ne part tout seul : ni message, ni rappel.
import { de } from "./francais.mjs";

export const CLE = "juste.suivi.v1", CLE_NOM = "juste.suivi.nom", MAX = 1000;
export const STATUTS = { brouillon: "À envoyer", envoyee: "Envoyée", relance: "À relancer", entretien: "Entretien", offre: "Proposition", refus: "Refus" };
export const COLONNES = ["poste", "entreprise", "lieu", "date", "statut", "lien", "notes", "relancee"];
const LONGUEUR = { poste: 160, entreprise: 160, lieu: 120, notes: 2000, lien: 2000 };
export const SANS_NOM = "Entreprise à préciser";

const estDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
/** Seule une adresse web s'ouvre depuis la liste. */
export const lienSur = (l) => { try { const u = new URL(String(l || "").trim()); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; } };
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Une ligne propre, ou null si elle n'a ni poste ni entreprise. */
export function ranger(c) {
  if (!c || typeof c !== "object") return null;
  const t = (k) => String(c[k] ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, LONGUEUR[k] || 40);
  if (!t("poste") && !t("entreprise")) return null;
  const ref = String(c.ref ?? "").trim();
  return { poste: t("poste") || "Poste à préciser", entreprise: t("entreprise") || SANS_NOM, lieu: t("lieu"), date: estDate(t("date")) ? t("date") : "", statut: Object.hasOwn(STATUTS, t("statut")) ? t("statut") : "envoyee",
    lien: lienSur(t("lien")), notes: t("notes"), relancee: estDate(t("relancee")) ? t("relancee") : "", id: typeof c.id === "string" && /^[a-z0-9]{4,24}$/.test(c.id) ? c.id : nouvelId(),
    // L'identifiant de l'annonce chez France Travail, quand elle en vient : la ligne reste la sienne, même si une autre annonce porte le même titre.
    ...(/^[\w-]{1,40}$/.test(ref) ? { ref } : {}) };
}
export function lire(boite) { try { const l = JSON.parse(boite.getItem(CLE) || "[]"); return Array.isArray(l) ? l.map(ranger).filter(Boolean) : []; } catch { return []; } }
export const ecrire = (boite, liste) => boite.setItem(CLE, JSON.stringify(liste));

const pli = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** L'adresse d'une annonce, sans ce que les sites y ajoutent pour compter les visites. */
const adresse = (l) => { try { const u = new URL(l); for (const k of [...u.searchParams.keys()]) if (/^(utm_|mtm_|at_)|^(gclid|fbclid|msclkid|xtor)$/i.test(k)) u.searchParams.delete(k); return (u.host.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "") + u.search).toLowerCase(); } catch { return ""; } };
/** Deux annonces dont on sait qu'elles sont distinctes : deux identifiants, ou à défaut deux liens. Le titre ne suffit pas à les confondre. */
const distinctes = (a, b) => (a.ref && b.ref ? a.ref !== b.ref : !!a.lien && !!b.lien && adresse(a.lien) !== adresse(b.lien));
/** Même offre : même identifiant ou même lien ; sans eux, même poste dans la même entreprise nommée. */
export const pareille = (a, b) => !distinctes(a, b) && ((!!a.ref && a.ref === b.ref) || (!!a.lien && !!b.lien) || (pli(a.poste) === pli(b.poste) && pli(a.entreprise) === pli(b.entreprise) && a.entreprise !== SANS_NOM));
/** Ajout depuis l'atelier ou le comparateur : { id, deja }. Lève une erreur si le navigateur refuse d'écrire. */
export function ajouter(boite, c) {
  const l = lire(boite), n = ranger({ statut: "brouillon", ...c }); if (!n) return null;
  const vu = l.find((x) => pareille(x, n) || (n.entreprise === SANS_NOM && !n.lien && !n.ref && x.entreprise === SANS_NOM && pli(x.poste) === pli(n.poste) && x.notes === n.notes));
  if (vu) return { id: vu.id, deja: true };
  ecrire(boite, [n, ...l].slice(0, MAX)); return { id: n.id, deja: false };
}

export const CLE_VUES = "juste.suivi.offres";
/** Deux copies de la même annonce, aux espaces et aux accents près. */
export const empreinte = (t) => { let h = 5381; const p = pli(t); for (let i = 0; i < p.length; i++) h = ((h * 33) ^ p.charCodeAt(i)) >>> 0; return p.length.toString(36) + "x" + h.toString(36); };
const vuesDans = (onglet) => { try { const v = JSON.parse(onglet.getItem(CLE_VUES) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
/** Deux annonces peuvent partager le même texte : la marque porte aussi l'identifiant ou le lien, s'il y en a un. */
const marque = (texte, n) => { const i = n?.ref || adresse(n?.lien); return empreinte(texte) + (i ? "-" + empreinte(i) : ""); };
/** La ligne du suivi déjà créée pour cette annonce, ou null. `onglet` : sessionStorage. */
export function suivie(boite, onglet, texte, c) {
  const l = lire(boite), vues = vuesDans(onglet), n = ranger(c), deja = (cle) => l.find((x) => vues[cle] && x.id === vues[cle]);
  const lue = deja(empreinte(texte));
  return deja(marque(texte, n)) || (lue && !(n && distinctes(lue, n)) && lue) || (n && l.find((x) => pareille(x, n))) || null;
}
/** Ajoute l'annonce une seule fois : la deuxième demande rend la même ligne, même si le pourcentage noté a changé. */
export function ajouterOffre(boite, onglet, texte, c) {
  const vu = suivie(boite, onglet, texte, c), n = ranger(c), r = vu ? { id: vu.id, deja: true } : ajouter(boite, c);
  // La ligne ne savait pas encore de quelle annonce elle parle : elle l'apprend, pour ne pas en absorber une autre plus tard.
  if (vu && n && ((n.ref && !vu.ref) || (n.lien && !vu.lien))) ecrire(boite, lire(boite).map((x) => (x.id === vu.id ? ranger({ ...x, ref: vu.ref || n.ref, lien: vu.lien || n.lien }) : x)));
  if (r) try { onglet.setItem(CLE_VUES, JSON.stringify({ ...vuesDans(onglet), [empreinte(texte)]: r.id, [marque(texte, n)]: r.id })); } catch {}
  return r;
}

/** Jours écoulés depuis le dernier geste : l'envoi, ou la relance si elle est plus récente. */
export const attente = (c, maintenant = new Date()) => { const d = [c.date, c.relancee].filter(Boolean).sort().pop(); return d ? Math.max(0, Math.round((Date.parse(jour(maintenant) + "T12:00:00Z") - Date.parse(d + "T12:00:00Z")) / 864e5)) : null; };
export const aRelancer = (c, maintenant) => c.statut === "relance" || (c.statut === "envoyee" && (attente(c, maintenant) ?? 0) > 10);

/* ---------- messages prêts : un par moment, avec les seuls faits de la ligne (l'entreprise les reçoit : pas besoin de la nommer) ---------- */
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const enLettres = (d) => { const [a, m, j] = d.split("-").map(Number); return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`; };
// « Préparateur de commandes » → « préparateur de commandes », mais « CDI », « RH » et « DevOps » gardent leur forme.
const bas = (p) => (/^\p{Lu}\p{Ll}+(?![\p{Lu}])/u.test(p) && !/^\p{Lu}\p{Ll}*\p{Lu}/u.test(p) ? p[0].toLowerCase() + p.slice(1) : p).replace(/\s*\(?\b[hf]\s*\/\s*[hf](\s*\/\s*x)?\b\)?/gi, "").trim();
const connue = (c) => c.entreprise && c.entreprise !== SANS_NOM;

/** Messages utiles au statut de la ligne : [{ id, nom, objet, corps, envoi }]. `envoi` : ce geste change la ligne (envoyée ou relancée). */
export function messages(c, { nom = "", contact = "" } = {}) {
  const poste = bas(c.poste), au = `au poste ${de(poste)}`, le = `le poste ${de(poste)}`;
  const sujet = `Candidature ${au}`, qui = nom.trim() || "[Votre nom]", bonjour = `Bonjour${contact.trim() ? ` ${contact.trim()}` : ""},`;
  const fin = `${qui}\n[Votre téléphone]`, lettre = (...p) => [bonjour, ...p, fin].join("\n\n");
  const quand = c.date ? ` le ${enLettres(c.date)}` : "";
  const M = {
    envoi: { nom: "Envoyer la candidature", envoi: true, objet: sujet, corps: lettre(
      `Je vous adresse ma candidature ${au}. Vous trouverez mon CV en pièce jointe.`,
      "[Une phrase : l'expérience de votre CV qui répond le mieux à l'offre.]",
      "Je suis disponible pour un échange, au téléphone ou sur place.", "Merci de votre lecture,") },
    relance: c.relancee
      ? { nom: "Relancer une dernière fois", envoi: true, objet: `Dernière relance : ${sujet[0].toLowerCase() + sujet.slice(1)}`, corps: lettre(
        `Je vous ai écrit${quand}, puis le ${enLettres(c.relancee)}, au sujet de ma candidature ${au}.`,
        "Si le poste est pourvu, dites-le-moi simplement : je ne vous écrirai plus à ce sujet. S'il est encore ouvert, je reste disponible pour un échange.",
        "Merci de votre réponse,") }
      : { nom: "Relancer", envoi: true, objet: `Relance : ${sujet[0].toLowerCase() + sujet.slice(1)}`, corps: lettre(
        `Je vous ai adressé ma candidature ${au}${quand}. Avez-vous pu la lire ?`,
        "Ce poste m'intéresse toujours. [Une phrase : un fait de votre CV qui répond à l'offre.]",
        "Je suis disponible pour un échange, au téléphone ou sur place.", "Merci de votre réponse,") },
    confirmer: { nom: "Confirmer le rendez-vous", objet: `Entretien pour ${le} : je confirme`, corps: lettre(
      `Je vous confirme ma présence à l'entretien du [date] à [heure], pour ${le}.`,
      "Pouvez-vous me préciser le lieu, la durée prévue et les personnes que je rencontrerai ?", "Merci et à bientôt,") },
    merci: { nom: "Remercier après l'entretien", objet: `Entretien pour ${le} : merci`, corps: lettre(
      `Merci pour notre échange du [date] au sujet du poste ${de(poste)}.`,
      "[Un point précis de la discussion, et ce que vous pouvez y apporter.]",
      "Ce poste m'intéresse toujours. À quelle date pensez-vous prendre votre décision ?", "Bien à vous,") },
    delai: { nom: "Demander un temps de réflexion", objet: `Votre proposition pour ${le}`, corps: lettre(
      `Merci pour votre proposition pour ${le}. Elle m'intéresse et je veux vous répondre sérieusement.`,
      "Puis-je vous donner ma réponse le [date] ?", "Merci de votre compréhension,") },
    questions: { nom: "Poser des questions avant de répondre", objet: `Votre proposition pour ${le} : quelques questions`, corps: lettre(
      `Merci pour votre proposition pour ${le}. Avant de vous répondre, j'aimerais avoir par écrit :`,
      "- le salaire brut et les primes éventuelles\n- les horaires et le lieu de travail\n- la date de début et la durée de la période d'essai", "Merci d'avance,") },
    retour: { nom: "Demander un retour", objet: `Ma candidature ${au} : un retour ?`, corps: lettre(
      `Merci de m'avoir répondu au sujet de ma candidature ${au}.`,
      "Pouvez-vous me dire, en une phrase, ce qui a manqué ? Cela m'aidera pour mes prochaines candidatures.",
      "Si un poste proche s'ouvre, votre message sera le bienvenu.", "Merci de votre temps,") },
  };
  const parStatut = { brouillon: ["envoi"], envoyee: ["relance"], relance: ["relance"], entretien: ["confirmer", "merci"], offre: ["delai", "questions"], refus: ["retour"] };
  return (parStatut[c.statut] || ["relance"]).map((id) => ({ id, envoi: false, ...M[id] }));
}
/** Passages encore à compléter dans un message. */
export const aCompleter = (t) => String(t || "").match(/\[[^\]\n]{3,}\]/g) || [];
// Un trou qui est toute une phrase peut s'enlever ; « le [date] » non, et un message se signe.
const PHRASE_A_TROU = /[ \t]?\[(?!Votre nom\])\p{Lu}[^\]\n]{2,}\]/gu;
export const enleve = (t) => String(t || "").match(PHRASE_A_TROU) || [];
/** Le même message sans ses phrases à trou ; ce qui est dans une phrase écrite reste à compléter. */
export const sansTrous = (t) => String(t || "").replace(PHRASE_A_TROU, "").split("\n").map((l) => l.replace(/[ \t]+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
export const courriel = (objet, corps) => `mailto:?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(String(corps).replace(/\r?\n/g, "\r\n"))}`;

/* ---------- rappel : un fichier .ics que l'agenda du téléphone ou de l'ordinateur sait ouvrir ---------- */
/** Le jour J + n, reporté au lundi s'il tombe un week-end. */
export function dansJours(depart, n) {
  const d = new Date(depart + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export const rappelPropose = (c, maintenant = new Date()) => { const auj = jour(maintenant), d = dansJours([c.date, c.relancee].filter(Boolean).sort().pop() || auj, 8); return d > auj ? d : dansJours(auj, 1); };
const ics = (s) => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
// Lignes de 75 octets au plus, comme le demande la norme ; la suite commence par une espace.
function plier(ligne) {
  const out = []; let cur = "", n = 0;
  for (const ch of ligne) { const o = new TextEncoder().encode(ch).length; if (n + o > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; } cur += ch; n += o; }
  return [...out, cur].join("\r\n ");
}
export function rappel(c, date, maintenant = new Date()) {
  if (!estDate(date)) return "";
  const fin = new Date(date + "T12:00:00Z"); fin.setUTCDate(fin.getUTCDate() + 1);
  const titre = c.statut === "brouillon" ? "Envoyer ma candidature" : c.statut === "entretien" ? "Préparer l'entretien" : c.statut === "offre" ? "Répondre à la proposition" : "Relancer";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JusteCV//Suivi//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${c.id}-${date}@justecv.fr`,
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]|\.\d{3}/g, "")}`, `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${fin.toISOString().slice(0, 10).replace(/-/g, "")}`,
    `SUMMARY:${ics(`${titre} : ${c.poste}${connue(c) ? `, ${c.entreprise}` : ""}`)}`, ...(c.lien ? [`DESCRIPTION:${ics(`Offre : ${c.lien}`)}`] : []), "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${ics(titre)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(plier).join("\r\n") + "\r\n";
}

/* ---------- tableur ---------- */
// Un tableur exécute ce qui commence par = + - @ : une apostrophe le garde en texte ; elle est retirée à l'import.
const FORMULE = /^[=+\-@\t]/;
export const enCsv = (liste) => "\ufeff" + [COLONNES.join(";"), ...liste.map((c) => COLONNES.map((k) => { const v = String(c[k] ?? ""); return `"${(FORMULE.test(v) ? "'" + v : v).replace(/"/g, '""')}"`; }).join(";"))].join("\n");
export function lignesCsv(texte) {
  const t = String(texte || "").replace(/^\ufeff/, "").replace(/\r\n?/g, "\n"), premiere = t.split("\n", 1)[0];
  const sep = [";", ",", "\t"].sort((a, b) => premiere.split(b).length - premiere.split(a).length)[0], out = []; let l = [], v = "", cite = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (cite) { if (ch === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else cite = false; } else v += ch; }
    else if (ch === '"' && !v) cite = true;
    else if (ch === sep) { l.push(v); v = ""; }
    else if (ch === "\n") { l.push(v); out.push(l); l = []; v = ""; }
    else v += ch;
  }
  if (v || l.length) { l.push(v); out.push(l); }
  return out.filter((x) => x.some((y) => y.trim()));
}
const STATUT_LU = new Map(Object.entries(STATUTS).flatMap(([k, n]) => [[k, k], [pli(n), k]]).concat([["proposition recue", "offre"], ["a envoyer", "brouillon"]]));
const TITRES = { poste: "poste", intitule: "poste", metier: "poste", entreprise: "entreprise", societe: "entreprise", employeur: "entreprise", lieu: "lieu", ville: "lieu", date: "date", "envoyee le": "date", statut: "statut", lien: "lien", url: "lien", notes: "notes", commentaire: "notes", relancee: "relancee", "relancee le": "relancee" };
/** Un fichier exporté d'ici, ou un tableau avec au moins les colonnes « poste » et « entreprise ». null si ce n'en est pas un. */
export function lireCsv(texte) {
  const l = lignesCsv(texte); if (l.length < 1) return null;
  const cols = l[0].map((x) => TITRES[pli(x)]); if (!cols.includes("poste") || !cols.includes("entreprise")) return null;
  return l.slice(1, MAX + 1).map((x) => {
    const c = {}; cols.forEach((k, i) => { if (k && c[k] === undefined) c[k] = String(x[i] ?? "").trim().replace(/^'(?=[=+\-@\t])/, ""); });
    for (const k of ["date", "relancee"]) { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(c[k] || ""); if (m) c[k] = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
    c.statut = STATUT_LU.get(pli(c.statut)) || (c.date ? "envoyee" : "brouillon");
    return (c.poste || c.entreprise) ? ranger(c) : null;
  }).filter(Boolean);
}
/** Ajoute les lignes nouvelles, sans toucher à celles déjà là. */
export function fusionner(liste, venues) {
  const out = [...liste]; let deja = 0;
  for (const c of venues) if (out.some((x) => pareille(x, c) && x.date === c.date)) deja++; else if (out.length < MAX) out.push(c);
  return { liste: out, ajoutees: out.length - liste.length, deja };
}
