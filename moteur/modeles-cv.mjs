// Le catalogue des modèles de CV et le rendu d'une feuille.
// Un modèle ne contient que de la mise en page : où vont la photo, le contact et les rubriques, quelles polices, quelle couleur.
// Le texte reste dans le CV : on change de modèle sans rien perdre. L'allure de chaque modèle est dans modeles-cv.css.
// Tous les modèles et tous les motifs sont dessinés pour JusteCV.

export const SECTIONS = { profil: "Profil", experiences: "Expérience professionnelle", formation: "Formation", competences: "Compétences", qualites: "Qualités", langues: "Langues", divers: "Informations utiles" };
export const PUCES = new Set(["competences", "qualites", "langues"]);
export const POLICES = {
  lora: '"Lora", Georgia, serif', schibsted: '"Schibsted Grotesk", Arial, sans-serif', arial: "Arial, Helvetica, sans-serif", georgia: "Georgia, 'Times New Roman', serif",
  fraunces: '"Fraunces", Georgia, serif', playfair: '"Playfair Display", Georgia, serif', cormorant: '"Cormorant Garamond", Georgia, serif',
  oswald: '"Oswald", "Arial Narrow", sans-serif', outfit: '"Outfit", Arial, sans-serif', nunito: '"Nunito", Arial, sans-serif', mono: '"JetBrains Mono", Consolas, monospace',
};
/** Couleurs proposées : toutes lisibles en texte sur du blanc. */
export const COULEURS = [["#1c2040", "Encre"], ["#c63a18", "Corail"], ["#1f6b4f", "Sapin"], ["#2a4fb5", "Bleu"], ["#6b2f6b", "Prune"], ["#7a5a12", "Bronze"], ["#0f6b6b", "Canard"], ["#a3324f", "Framboise"], ["#8a4a2b", "Terre cuite"], ["#4a5568", "Ardoise"]];

const COTE = ["competences", "qualites", "langues", "divers"];
/* genre : sobre, couleur, creatif, metier. cote : rubriques de la petite colonne (aucune = une seule colonne). cases : des rubriques côte à côte en bas de page. contact, photo : où ils se placent. */
export const MODELES = [
  { id: "nocturne", nom: "Nocturne", note: "Colonne sombre, photo ronde", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#1f2b4d", cote: COTE, contact: "cote", photo: "cote", ex: "commerce" },
  { id: "botanique", nom: "Botanique", note: "Rameaux dessinés à la main", genre: "creatif", titre: "cormorant", texte: "lora", accent: "#4f6b4a", decor: "rameaux", ex: "soin" },
  { id: "grand-format", nom: "Grand format", note: "Le nom en très grand", genre: "sobre", titre: "oswald", texte: "schibsted", accent: "#c63a18", ex: "chantier" },
  { id: "vitrine", nom: "Vitrine", note: "Le store d'une boutique", genre: "metier", pour: "Commerce, vente", titre: "fraunces", texte: "outfit", accent: "#b3263f", decor: "store", ex: "vente" },
  { id: "arche", nom: "Arche", note: "Portrait sous une arche", genre: "couleur", titre: "cormorant", texte: "lora", accent: "#a0522d", cote: COTE, contact: "cote", photo: "cote", ex: "bureau" },
  { id: "journal", cases: true, nom: "Journal", note: "La une d'un quotidien", genre: "creatif", titre: "playfair", texte: "lora", accent: "#15172b", ex: "creation" },
  { id: "etoile", nom: "Étoile", note: "Le ciel de JusteCV", genre: "creatif", titre: "lora", texte: "schibsted", accent: "#3b2a86", ex: "creation" },
  { id: "bordereau", cases: true, nom: "Bordereau", note: "L'étiquette d'un colis", genre: "metier", pour: "Logistique, transport", titre: "oswald", texte: "schibsted", accent: "#15172b", second: "#f26b1d", decor: "barres", ex: "logistique" },
  { id: "portrait", nom: "Portrait", note: "Grande photo, grand nom", genre: "couleur", titre: "fraunces", texte: "schibsted", accent: "#2f4b3f", cote: COTE, contact: "cote", photo: "tete", ex: "cuisine" },
  { id: "geometrie", nom: "Géométrie", note: "Formes simples, couleurs franches", genre: "creatif", titre: "outfit", texte: "outfit", accent: "#1d4ed8", second: "#f2b705", tiers: "#e5482d", decor: "tuiles", ex: "creation" },
  { id: "classique", nom: "Classique", note: "Nom en serif, filets fins", genre: "sobre", titre: "lora", texte: "lora", accent: "#1c2040", ex: "bureau" },
  { id: "carte-visite", nom: "Carte de visite", note: "Une carte posée sur la couleur", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#0f6b6b", photo: "tete", ex: "commerce" },
  { id: "plan", nom: "Plan", note: "Le cartouche d'un dessin technique", genre: "metier", pour: "Bâtiment, industrie", titre: "mono", texte: "schibsted", accent: "#1f4e8c", ex: "chantier" },
  { id: "surligneur", nom: "Surligneur", note: "Un coup de feutre sous les titres", genre: "creatif", titre: "schibsted", texte: "schibsted", accent: "#ffd23f", ex: "vente" },
  { id: "bulles", nom: "Bulles", note: "Rond et doux", genre: "creatif", titre: "nunito", texte: "nunito", accent: "#a3324f", second: "#f6c453", tiers: "#7cc4c0", cote: COTE, contact: "cote", photo: "cote", decor: "bulles", ex: "ecole" },
  { id: "a-la-carte", nom: "À la carte", note: "Le menu d'un restaurant", genre: "metier", pour: "Cuisine, restauration", titre: "playfair", texte: "lora", accent: "#7a1f2b", decor: "fleuron", ex: "cuisine" },
  { id: "diagonale", nom: "Diagonale", note: "En-tête coupé en biais", genre: "couleur", titre: "oswald", texte: "schibsted", accent: "#c63a18", cote: COTE, photo: "tete", ex: "conduite" },
  { id: "suisse", nom: "Suisse", note: "Les dates en marge", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#d02018", ex: "creation" },
  { id: "soin", nom: "Soin", note: "Clair, rond, une croix discrète", genre: "metier", pour: "Santé, aide à la personne", titre: "nunito", texte: "nunito", accent: "#0f6b6b", cote: COTE, contact: "cote", photo: "tete", decor: "croix", ex: "soin" },
  { id: "signature", nom: "Signature", note: "Un nom en italique", genre: "sobre", titre: "cormorant", texte: "lora", accent: "#6b2f6b", ex: "bureau" },
  { id: "marge-claire", nom: "Marge claire", note: "Colonne pâle à droite", genre: "couleur", titre: "playfair", texte: "schibsted", accent: "#8a4a2b", cote: COTE, contact: "cote", photo: "cote", ex: "bureau" },
  { id: "terminal", nom: "Terminal", note: "Une fenêtre de code", genre: "metier", pour: "Informatique", titre: "mono", texte: "mono", accent: "#0b7a5e", ex: "web", taille: .92 },
  { id: "frise", nom: "Frise", note: "Le parcours sur une ligne", genre: "sobre", titre: "outfit", texte: "outfit", accent: "#2a4fb5", ex: "web" },
  { id: "affiche", nom: "Affiche", note: "Page teintée, nom géant", genre: "creatif", titre: "fraunces", texte: "schibsted", accent: "#a63a1e", cote: COTE, ex: "creation" },
  { id: "elegant", nom: "Élégant", note: "Nom centré, titres espacés", genre: "sobre", titre: "lora", texte: "lora", accent: "#1c2040", ex: "bureau" },
  { id: "cartes", nom: "Cartes", note: "Chaque rubrique sur sa fiche", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#4338a8", cote: COTE, photo: "tete", ex: "web" },
  { id: "ligne", nom: "Ligne", note: "Un plan de métro", genre: "metier", pour: "Transport, conduite", titre: "schibsted", texte: "schibsted", accent: "#0b7a4b", ex: "conduite" },
  { id: "soleil", nom: "Soleil", note: "Un lever de soleil", genre: "creatif", titre: "fraunces", texte: "outfit", accent: "#b4472a", second: "#f5b04c", decor: "soleil", ex: "soin" },
  { id: "moderne", nom: "Moderne", note: "Filet de couleur à gauche", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#c63a18", ex: "commerce" },
  { id: "duo", nom: "Duo", note: "Deux moitiés, une photo au milieu", genre: "couleur", titre: "playfair", texte: "outfit", accent: "#2b3a67", cote: COTE, photo: "tete", ex: "commerce" },
  { id: "cahier", nom: "Cahier", note: "Petits carreaux et marge rouge", genre: "metier", pour: "Enseignement, enfance", titre: "nunito", texte: "nunito", accent: "#2a4fb5", second: "#e5484d", ex: "ecole" },
  { id: "encadre", nom: "Encadré", note: "Double filet autour de la page", genre: "sobre", titre: "cormorant", texte: "lora", accent: "#7a5a12", ex: "compta" },
  { id: "bandeau", nom: "Bandeau", note: "En-tête de couleur pleine", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#6b2f6b", ex: "ecole" },
  { id: "registre", nom: "Registre", note: "Les lignes d'un livre de comptes", genre: "metier", pour: "Comptabilité, administration", titre: "schibsted", texte: "schibsted", accent: "#1f6b4f", ex: "compta" },
  { id: "demi-teinte", nom: "Demi-teinte", note: "Une trame d'imprimeur", genre: "creatif", titre: "outfit", texte: "schibsted", accent: "#c4265e", decor: "trame", ex: "vente" },
  { id: "numeros", nom: "Numéros", note: "Rubriques numérotées", genre: "sobre", titre: "fraunces", texte: "schibsted", accent: "#8a4a2b", ex: "cuisine" },
  { id: "vague", nom: "Vague", note: "En-tête ondulé", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#0f5e8c", decor: "vague", ex: "conduite" },
  { id: "etiquettes", nom: "Étiquettes", note: "Des titres sur fond plein", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#1f6b4f", ex: "logistique" },
  { id: "marge", nom: "Titres en marge", note: "Les rubriques à gauche", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#1c2040", ex: "compta" },
  { id: "compact", nom: "Compact", note: "Beaucoup de texte sur une page", genre: "sobre", titre: "arial", texte: "arial", accent: "#1c2040", ex: "compta" },
];
export const modele = (id) => MODELES.find((m) => m.id === id) || MODELES[0];
export const GENRES = [["tous", "Tous"], ["sobre", "Sobres"], ["couleur", "Colorés"], ["creatif", "Créatifs"], ["metier", "Par métier"], ["photo", "Avec photo"], ["colonne", "Une colonne"]];
export const estDuGenre = (m, g) => g === "tous" || (g === "photo" ? !!m.photo : g === "colonne" ? !m.cote && !m.cases : m.genre === g);

/* ---------- couleurs ---------- */
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => rvb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const assombrir = (h, k) => "#" + rvb(h).map((v) => Math.round(v * (1 - k)).toString(16).padStart(2, "0")).join("");
/** Texte posé sur la couleur, et version de la couleur assez foncée pour écrire sur du papier, même teinté. */
export function teintes(accent) {
  let texte = accent; for (let i = 0; i < 24 && contraste(texte, "#e9e9ee") < 4.6; i++) texte = assombrir(texte, .07);
  return { accent, texte, sur: contraste(accent, "#ffffff") >= 4.5 ? "#ffffff" : "#15172b" };
}

/* ---------- motifs ---------- */
const svg = (vb, dedans, extra = "") => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" focusable="false" ${extra}>${dedans}</svg>`;
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
// Un rameau : une tige courbe, des feuilles de plus en plus petites de part et d'autre.
const rameau = () => {
  const pt = (t) => { const u = 1 - t, X = [6, 40, 70, 150], Y = [196, 130, 60, 10], b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((k) => (k ? Y : X).reduce((s, v, i) => s + v * b[i], 0)); };
  const feuilles = suite(9, (i) => {
    const t = .1 + i * .1, [x, y] = pt(t), [x2, y2] = pt(t + .02), a = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI, l = 38 - i * 2.4, e = l * .27;
    return [-52, 48].map((d, j) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a + d).toFixed(1)})"><path d="M0 0C${(l * .3).toFixed(1)} ${(-e).toFixed(1)} ${(l * .75).toFixed(1)} ${(-e * .9).toFixed(1)} ${l.toFixed(1)} 0C${(l * .75).toFixed(1)} ${(e * .8).toFixed(1)} ${(l * .3).toFixed(1)} ${(e * .7).toFixed(1)} 0 0Z" class="${(i + j) % 3 === 0 ? "f1" : (i + j) % 3 === 1 ? "f2" : "f3"}"/><path d="M0 0L${(l * .82).toFixed(1)} 0" class="nervure"/></g>`).join("");
  });
  return svg("0 0 170 200", `<path d="M6 196C40 130 70 60 150 10" class="tige"/>${feuilles}`);
};
const TUILES = [["a", 0], ["r", 1], ["t", 2], ["q", 3], ["d", 1], ["a", 2], ["q", 0], ["r", 3], ["t", 1], ["a", 3], ["d", 2], ["q", 1], ["t", 0], ["r", 2]];
const MOTIFS = {
  store: () => svg("0 0 210 24", suite(14, (i) => `<path d="M${i * 15} 0h15v15.5a7.5 7.5 0 0 1-15 0z" class="${i % 2 ? "s2" : "s1"}"/>`) + `<path d="M0 0h210v2.4H0z" class="s3"/>`, 'preserveAspectRatio="none"'),
  rameaux: () => `<span class="r1">${rameau()}</span><span class="r2">${rameau()}</span>`,
  tuiles: () => svg("0 0 30 420", TUILES.map(([f, c], i) => `<g transform="translate(0 ${i * 30})"><rect width="30" height="30" class="c${(c + 2) % 4}"/>${{ a: `<path d="M0 30A30 30 0 0 1 30 0V30Z"`, q: `<path d="M0 0H30A30 30 0 0 1 0 30Z"`, r: `<circle cx="15" cy="15" r="11"`, t: `<path d="M0 30L30 0V30Z"`, d: `<path d="M0 0H15A15 15 0 0 1 15 30H0Z"` }[f]} class="c${c}"/></g>`).join(""), 'preserveAspectRatio="xMidYMin slice"'),
  bulles: () => '<i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i>',
  barres: () => svg("0 0 96 40", [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1].reduce(([s, x], l, i) => [s + `<rect x="${x}" width="${l}" height="40"/>`, x + l + (i % 3 === 1 ? 3 : 1.6)], ["", 0])[0], 'preserveAspectRatio="none"'),
  fleuron: () => svg("0 0 120 16", '<path d="M0 8H44M76 8H120" class="trait"/><path d="M60 1C64 5 68 6 74 8C68 10 64 11 60 15C56 11 52 10 46 8C52 6 56 5 60 1Z"/><circle cx="41" cy="8" r="1.6"/><circle cx="79" cy="8" r="1.6"/>'),
  vague: () => svg("0 0 210 80", '<path d="M0 0H210V60C176 83 140 77 104 67C66 57 32 58 0 74Z" class="v2"/><path d="M0 0H210V49C172 74 138 67 102 58C64 49 30 50 0 64Z" class="v1"/>', 'preserveAspectRatio="none"'),
  croix: () => svg("0 0 60 60", '<path d="M22 0h16a4 4 0 0 1 4 4v14h14a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H42v14a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V42H4a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4h14V4a4 4 0 0 1 4-4z"/>'),
  soleil: () => svg("0 0 200 100", suite(13, (i) => { const a = Math.PI * (i / 12), c = Math.cos(a), s = Math.sin(a); return `<path d="M${(100 - 62 * c).toFixed(1)} ${(100 - 62 * s).toFixed(1)}L${(100 - 92 * c).toFixed(1)} ${(100 - 92 * s).toFixed(1)}" class="rayon"/>`; }) + '<path d="M48 100A52 52 0 0 1 152 100Z" class="disque"/>'),
  trame: () => svg("0 0 210 62", suite(9, (l) => suite(36, (c) => { const r = 3.15 * (1 - (l + .4) / 9.4) * (.55 + .45 * (c / 35)); return `<circle cx="${(c * 6 + (l % 2 ? 3 : 0)).toFixed(0)}" cy="${(l * 6.2 + 2.5).toFixed(1)}" r="${Math.max(.25, r).toFixed(2)}"/>`; })), 'preserveAspectRatio="xMidYMin slice"'),
};

/* ---------- portraits dessinés des personnages d'exemple ---------- */
const COUPES = {
  court: '<path d="M37 56C33 26 48 14 62 14C79 14 90 28 84 56C83 46 80 40 76 36C64 40 50 38 44 34C40 40 38 46 37 56Z"/>',
  chignon: '<circle cx="61" cy="11" r="10"/><path d="M36 60C32 28 46 16 61 16C77 16 90 28 85 60C84 46 78 36 61 32C46 36 38 46 36 60Z"/>',
  carre: '<path d="M33 82C27 34 40 14 61 14C82 14 95 34 88 82C82 84 78 82 77 78C82 58 80 42 70 34C58 42 46 42 42 44C40 54 41 68 44 78C42 82 38 84 33 82Z"/>',
  long: '<path d="M31 104C22 40 38 13 61 13C84 13 100 40 90 104C82 108 76 104 76 98C84 66 82 44 66 32C54 42 44 46 41 50C39 64 42 84 45 98C44 105 37 108 31 104Z"/>',
  boucle: '<path d="M37 54C28 50 30 36 38 34C36 22 48 14 56 18C62 10 76 12 79 22C90 22 94 36 87 42C90 48 88 53 84 56C83 46 79 42 74 38C64 42 50 41 45 37C41 41 38 47 37 54Z"/>',
};
export const portrait = (d) => svg("-10 -12 142 162", `<rect x="-10" y="-12" width="142" height="162" class="fond"/>
  ${/long|carre/.test(d.coupe) ? `<path d="M34 50H88V88H34Z" fill="${d.cheveux}"/>` : ""}
  <path d="M8 150C10 118 32 108 50 104H72C90 108 112 118 114 150Z" fill="${d.haut}"/>
  <path d="M50 78H72V106C68 114 54 114 50 106Z" fill="${d.peau}"/><path d="M50 88C56 95 66 95 72 88V94C66 101 56 101 50 94Z" fill="#000" opacity=".13"/>
  <path d="M38 52C38 32 48 26 61 26C74 26 84 32 84 52C84 74 74 88 61 88C48 88 38 74 38 52Z" fill="${d.peau}"/>
  ${d.barbe ? `<path d="M38 56C40 82 50 91 61 91C72 91 82 82 84 56C80 66 74 69 61 69C48 69 42 66 38 56Z" fill="${d.cheveux}"/>` : ""}
  <g fill="${d.cheveux}">${COUPES[d.coupe]}</g>`, 'preserveAspectRatio="xMidYMin slice"');
export const initiales = (nom) => String(nom || "").trim().split(/[\s-]+/).filter(Boolean).map((m) => m[0]).filter((_, i, t) => i === 0 || i === t.length - 1).join("").toUpperCase();

/* ---------- rendu ---------- */
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Un [blanc] est surligné ; la ligne (ou l'élément d'une liste) qui en contient ne s'imprime pas tant qu'il n'est pas rempli.
export const BLANC = /\[[^\]\n]*\]/;
const surligner = (t) => esc(t).replace(/\[[^\]\n]*\]/g, (b) => `<mark class="blanc">${b}</mark>`);
export const enListe = (t) => (t ? t.split(" · ").map((x) => `<span class="${BLANC.test(x) ? "a-completer" : "pret"}">${surligner(x)}</span>`).join('<span class="sep"> · </span>') : "");
export const bouton = (act, libelle, texte, extra = "") => `<button type="button" class="ecran outil" data-act="${act}" ${extra} aria-label="${esc(libelle)}" title="${esc(libelle)}">${texte}</button>`;

/** Rubriques de chaque colonne, dans l'ordre choisi. La personne peut en changer une de colonne. */
export const estACote = (m, etat, id) => !!m.cote && id !== "experiences" && (etat.places?.[id] ?? (m.cote.includes(id) ? "cote" : "main")) === "cote";
export function colonnes(m, etat) {
  const visibles = etat.ordre.filter((id) => !etat.caches.includes(id)), aCote = (id) => estACote(m, etat, id);
  return { main: visibles.filter((id) => !aCote(id)), cote: visibles.filter(aCote) };
}

/**
 * La feuille en HTML. edition : chaque texte devient modifiable, avec ses boutons ; sinon c'est un aperçu, sans les champs vides.
 * etat : { cv, ordre, caches, titres, places, photo, dessin }
 */
export function rendreFeuille(m, etat, edition = true) {
  const { cv, titres = {} } = etat;
  const champ = (k, valeur, ph, balise = "span", cls = "") => {
    const liste = cls === "cv-puces" || cls === "cv-contact", trou = BLANC.test(valeur || "");
    if (!edition) return valeur ? `<${balise} class="${cls}">${liste ? enListe(valeur) : esc(valeur)}</${balise}>` : "";
    return `<${balise} class="${cls}${trou && !liste ? " a-completer" : ""}" data-k="${k}" data-ph="${esc(ph)}" contenteditable="true" spellcheck="true">${liste ? enListe(valeur) : trou ? surligner(valeur) : esc(valeur)}</${balise}>`;
  };
  const outil = (...a) => (edition ? bouton(...a) : "");
  const liste = (cle, items, ph) => {
    const lis = (items.length ? items : [""]).map((x, j) => champ(`${cle}.${j}`, x, ph, "li")).join("");
    return `${lis ? `<ul>${lis}</ul>` : ""}${outil("ligne", "Ajouter une ligne", "+ ligne", `data-cle="${cle}"`)}`;
  };
  const section = (id, titre, corps, rempli) => (edition || rempli ? `<section class="cv-rub${rempli ? "" : " cv-vide"}" data-rub="${id}"><h2>${champ(`titres.${id}`, titres[id] ?? titre, titre, "span")}</h2>${corps}</section>` : "");
  const rubrique = (id) => {
    if (id === "profil") return section(id, SECTIONS[id], champ("profil", cv.profil, "Deux lignes : votre métier, vos années d'expérience, ce que vous savez faire.", "p"), !!cv.profil);
    if (id === "experiences") return section(id, SECTIONS[id], cv.experiences.map((e, i) => `<article class="cv-exp" data-i="${i}">
      ${edition ? `<div class="cv-exp-outils ecran">${bouton("monter", "Monter cette expérience", "↑", `data-i="${i}"`)}${bouton("descendre", "Descendre cette expérience", "↓", `data-i="${i}"`)}${bouton("retirer", "Supprimer cette expérience", "×", `data-i="${i}"`)}</div>` : ""}
      <p class="cv-exp-tete">${champ(`experiences.${i}.poste`, e.poste, "Poste", "strong")}${champ(`experiences.${i}.lieu`, e.lieu, "Employeur, ville", "span", "cv-lieu")}${champ(`experiences.${i}.dates`, e.dates, "Dates", "time")}</p>
      ${liste(`experiences.${i}.details`, e.details, "Ce que vous y faisiez, avec les mots de l'offre quand ils sont vrais.")}
    </article>`).join("") + outil("experience", "Ajouter une expérience", "+ Ajouter une expérience"), cv.experiences.length > 0);
    if (PUCES.has(id)) return section(id, SECTIONS[id], champ(id, cv[id].join(" · "), id === "langues" ? "Anglais (B1) · Espagnol (A2)" : "Séparez par des points ou des virgules", "p", "cv-puces"), cv[id].length > 0);
    return section(id, SECTIONS[id], liste(id, cv[id], id === "formation" ? "Diplôme, établissement, année" : "Permis B, disponibilité…"), cv[id].some(Boolean));
  };
  const contact = champ("contact", cv.contact, "Ville · téléphone · e-mail", "p", "cv-contact"), { main, cote } = colonnes(m, etat), photo = m.photo ? zonePhoto(etat, edition) : "";
  return `${m.decor ? `<div class="cv-decor" aria-hidden="true">${MOTIFS[m.decor]()}</div>` : ""}<header class="cv-tete">
      ${m.photo === "tete" ? photo : ""}${champ("nom", cv.nom, "Prénom Nom", "p", "cv-nom")}
      ${champ("titre", cv.titre, "Le métier visé, écrit comme dans l'offre", "p", "cv-titre")}
      ${m.contact === "cote" ? "" : contact}
    </header><div class="cv-main">${main.map(rubrique).join("")}</div>${m.cote ? `<div class="cv-cote">${m.photo === "cote" ? photo : ""}${m.contact === "cote" ? section("contact", "Contact", contact, !!cv.contact) : ""}${cote.map(rubrique).join("")}</div>` : ""}`;
}
/** Photo, portrait dessiné (exemples), initiales, ou rien. */
export const sortePhoto = (etat) => (etat.photo?.src ? "photo" : etat.dessin ? "dessin" : etat.photo?.sans === "rien" ? "rien" : initiales(etat.cv.nom) ? "initiales" : "attente");
function zonePhoto(etat, edition) {
  const sorte = sortePhoto(etat), p = etat.photo || {};
  if (sorte === "rien") return "";
  const dedans = { photo: () => `<img src="${esc(p.src)}" alt="" style="object-position:50% ${Number(p.y ?? 30)}%;transform:scale(${Number(p.z ?? 1)});transform-origin:50% ${Number(p.y ?? 30)}%">`, dessin: () => portrait(etat.dessin), initiales: () => `<span class="cv-initiales">${esc(initiales(etat.cv.nom))}</span>`, attente: () => '<span class="cv-initiales ecran">+</span>' }[sorte]();
  return edition ? `<button type="button" class="cv-photo${sorte === "attente" ? " cv-vide" : ""}" data-sorte="${sorte}" data-act="photo" aria-label="${sorte === "photo" ? "Changer la photo" : "Ajouter une photo"}">${dedans}</button>` : `<div class="cv-photo" data-sorte="${sorte}">${dedans}</div>`;
}
/** Pose sur l'élément le modèle et ses variables : couleurs et polices du modèle, sauf si la personne a choisi les siennes. */
export function habiller(el, m, r = {}) {
  const t = teintes(r.accent || m.accent), st = el.style;
  el.dataset.modele = m.id; el.dataset.cols = m.cote ? "2" : "1";
  for (const [k, v] of Object.entries({ "--accent": t.accent, "--accent-t": t.texte, "--sur": t.sur, "--second": m.second && !r.accent ? m.second : "color-mix(in srgb, var(--accent) 45%, #fff)", "--tiers": m.tiers && !r.accent ? m.tiers : "color-mix(in srgb, var(--accent) 72%, #15172b)",
    "--ft": POLICES[r.police] || POLICES[m.titre], "--fonte": POLICES[r.police] || POLICES[m.texte], "--ech": m.taille || 1 })) st.setProperty(k, v);
}

/* ---------- remplir la page ---------- */
export const A4 = 297 * 96 / 25.4;   // hauteur d'une page A4 en pixels CSS
const SERRE = { marge: 11, lh: 1.24, gap: .7, gapExp: .4, taille: 8.75 }, NORMAL = { marge: 17, lh: 1.45, gap: 1.25, gapExp: .8, taille: 10 }, AERE = { marge: 19, lh: 1.6, gap: 2.1, gapExp: 1.35, taille: 11 };
const PAS = { marge: 1, lh: .01, gap: .05, gapExp: .05, taille: .25 };
export const espacer = (el, r) => { for (const [k, v] of Object.entries({ "--taille": r.taille + "pt", "--marge": r.marge + "mm", "--lh": r.lh, "--gap": r.gap + "em", "--gap-exp": r.gapExp + "em" })) el.style.setProperty(k, v); };
/** Hauteur comptée sur le papier : sans les champs vides ni les outils, qui ne s'impriment pas. */
/** Une adresse longue rétrécit un peu dans une colonne étroite, au lieu d'être coupée. */
function tenirContact(el) {
  const c = el.querySelector(":scope > .cv-cote .cv-contact") || (el.dataset.modele === "duo" && el.querySelector(".cv-contact")); if (!c) return;
  c.style.removeProperty("font-size"); c.classList.add("large");
  const place = c.clientWidth - (parseFloat(getComputedStyle(c).paddingLeft) || 0) - (parseFloat(getComputedStyle(c).paddingRight) || 0), long = Math.max(1, ...[...c.children].map((x) => x.offsetWidth)); c.classList.remove("large");
  if (long > place) c.style.fontSize = Math.floor(parseFloat(getComputedStyle(c).fontSize) * Math.max(.74, (place - 1) / long) * 100) / 100 + "px";
}
/** Hauteur du papier : sans les outils ni ce qui reste à compléter. */
export const hauteurPapier = (el) => { tenirContact(el); el.classList.add("mesure"); const h = el.offsetHeight; el.classList.remove("mesure"); return h; };
/** Où l'imprimeur coupera : le premier élément de chaque page suivante, dans la colonne la plus longue. Une expérience ne se coupe pas, un titre reste avec sa suite. */
export function coupures(el, marge) {
  el.classList.add("mesure");
  const k = el.getBoundingClientRect().height / el.offsetHeight || 1, haut = el.getBoundingClientRect().top; let pire = [];
  for (const col of el.querySelectorAll(":scope > .cv-main, :scope > .cv-cote")) {
    const blocs = []; let titre = null;
    for (const x of col.querySelectorAll("h2, .cv-exp, li, p, .cv-puces, .cv-contact")) {
      if (x.matches("li, p") && x.closest(".cv-exp") || !x.offsetHeight) continue;
      const r = x.getBoundingClientRect(), t = (r.top - haut) / k, b = (r.bottom - haut) / k;
      if (x.matches("h2")) { titre = { x, t }; continue; }
      blocs.push({ x: titre?.x || x, t: titre ? Math.min(titre.t, t) : t, b }); titre = null;
    }
    const coupe = []; let fin = A4 - marge, saut = 0;
    for (const { x, t, b } of blocs.sort((p, q) => p.t - q.t)) if (b + saut > fin + 1) { const debut = fin + 2 * marge; fin += A4; saut = debut - t; coupe.push(x); }
    if (coupe.length > pire.length) pire = coupe;
  }
  el.classList.remove("mesure"); return pire;
}
/** L'espacement le plus à l'aise qui tient sur une page, entre serré (t = -1) et aéré (t = 1). Un CV trop long garde l'espacement normal, sauf si on force. */
export function ajusterPage(el, forcer = false) {
  const max = 1;
  const pour = (t) => Object.fromEntries(Object.entries(NORMAL).map(([k, n]) => { const v = t < 0 ? n + (n - SERRE[k]) * t : n + (AERE[k] - n) * t; return [k, Math.round(Math.floor(v / PAS[k] + 1e-6) * PAS[k] * 100) / 100]; }));
  const tient = (t) => { espacer(el, pour(t)); return hauteurPapier(el) <= A4 - 1; };
  if (tient(max)) return { reglages: pour(max), tient: true };
  let bas = -1, haut = max; const ok = tient(-1);
  if (ok) for (let i = 0; i < 6; i++) { const m = (bas + haut) / 2; if (tient(m)) bas = m; else haut = m; }
  if (!ok && !forcer) bas = 0;
  espacer(el, pour(bas)); return { reglages: pour(bas), tient: ok };
}
