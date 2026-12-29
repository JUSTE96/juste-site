// Le catalogue des modèles de CV et le rendu d'une feuille.
// Un modèle ne contient que de la mise en page : où vont la photo, le contact et les rubriques, quelles polices, quelle couleur.
// Le texte reste dans le CV : on change de modèle sans rien perdre. L'allure de chaque modèle est dans modeles-cv.css.
// Tous les modèles et tous les motifs sont dessinés pour JusteCV.

import { DECORS, svg, suite, hasard, feuille, etoileA, bouts } from "./decors-cv.mjs";
import { portrait } from "./portraits.mjs";

export const SECTIONS = { profil: "Profil", experiences: "Expérience professionnelle", formation: "Formation", competences: "Compétences", qualites: "Qualités", langues: "Langues", divers: "Informations utiles" };
export const PUCES = new Set(["competences", "qualites", "langues"]);
export const POLICES = {
  lora: '"Lora", Georgia, serif', schibsted: '"Schibsted Grotesk", Arial, sans-serif', arial: "Arial, Helvetica, sans-serif", georgia: "Georgia, 'Times New Roman', serif",
  fraunces: '"Fraunces", Georgia, serif', playfair: '"Playfair Display", Georgia, serif', cormorant: '"Cormorant Garamond", Georgia, serif',
  oswald: '"Oswald", "Arial Narrow", sans-serif', outfit: '"Outfit", Arial, sans-serif', nunito: '"Nunito", Arial, sans-serif', mono: '"JetBrains Mono", Consolas, monospace',
  montserrat: '"Montserrat", Arial, sans-serif', spartan: '"League Spartan", "Arial Narrow", sans-serif', caveat: '"Caveat", "Comic Sans MS", cursive', vibes: '"Great Vibes", "Brush Script MT", cursive', shrikhand: '"Shrikhand", Georgia, serif',
  bangers: '"Bangers", "Comic Sans MS", cursive', unbounded: '"Unbounded", "Arial Black", sans-serif', young: '"Young Serif", Georgia, serif',
};
/** Couleurs proposées : toutes lisibles en texte sur du blanc. */
export const COULEURS = [["#1c2040", "Encre"], ["#c63a18", "Corail"], ["#1f6b4f", "Sapin"], ["#2a4fb5", "Bleu"], ["#6b2f6b", "Prune"], ["#7a5a12", "Bronze"], ["#0f6b6b", "Canard"], ["#a3324f", "Framboise"], ["#8a4a2b", "Terre cuite"], ["#4a5568", "Ardoise"]];

const COTE = ["competences", "qualites", "langues", "divers"];
/* genre : sobre, couleur, creatif, metier. cote : rubriques de la petite colonne (aucune = une seule colonne). cases : des rubriques côte à côte en bas de page. contact, photo : où ils se placent.
   icones : un pictogramme devant les titres et le contact. niveaux : une barre sous chaque langue, tirée du niveau écrit (A1 à C2). duo : prénom et nom en deux graisses. sombre : page foncée.
   Chaque modèle a son CV d'exemple, du même identifiant, dans exemples-cv.mjs. */
export const MODELES = [
  { id: "atlas", nom: "Atlas", note: "Colonne marine, photo ronde, pictogrammes", genre: "couleur", titre: "montserrat", texte: "montserrat", accent: "#16325c", second: "#ff8a5c", cote: COTE, contact: "cote", photo: "cote", icones: true, niveaux: true, duo: true, taille: .93 },
  { id: "rosee", nom: "Rosée", note: "Nom à la plume, formes poudrées", genre: "couleur", titre: "vibes", texte: "montserrat", accent: "#b25d6a", second: "#f6dcd8", tiers: "#e9b7a4", cote: COTE, contact: "cote", photo: "tete", decor: "petales", icones: true, taille: .92 },
  { id: "retro", nom: "Rétro", note: "Les arcs des années 70", genre: "creatif", titre: "shrikhand", texte: "outfit", accent: "#a8401c", second: "#e9a23b", tiers: "#1f6b6b", photo: "tete", decor: "arcs" },
  { id: "aurore", nom: "Aurore", note: "Un dégradé de fin de journée", genre: "couleur", titre: "montserrat", texte: "montserrat", accent: "#8a2f7a", second: "#ff9d6c", tiers: "#7f7bff", photo: "tete", decor: "voile", icones: true, taille: .93 },
  { id: "citron", nom: "Citron", note: "Jaune, noir, coupé en biais", genre: "couleur", titre: "spartan", texte: "outfit", accent: "#ffce1f", cote: COTE, contact: "cote", photo: "tete", decor: "biais", icones: true, niveaux: true },
  { id: "collage", nom: "Collage", note: "Papiers déchirés, bandes collées", genre: "creatif", titre: "spartan", texte: "outfit", accent: "#27489b", second: "#ffc845", tiers: "#f08a7b", cote: COTE, photo: "tete", decor: "dechires" },
  { id: "tropical", nom: "Tropical", note: "Palmes et soleil couchant", genre: "metier", pour: "Bar, tourisme, animation", titre: "young", texte: "outfit", accent: "#0f5a4a", second: "#ff8a66", tiers: "#f6c65b", photo: "tete", decor: "palmes" },
  { id: "vinyle", nom: "Vinyle", note: "Un disque sort de sa pochette", genre: "metier", pour: "Musique, son, spectacle", titre: "unbounded", texte: "outfit", accent: "#ee7044", second: "#ffd9a0", photo: "tete", decor: "disque" },
  { id: "terracotta", nom: "Terracotta", note: "Arches et arcs couleur terre", genre: "couleur", titre: "young", texte: "outfit", accent: "#b3512e", second: "#ebc09a", tiers: "#7f8b5b", cote: COTE, contact: "cote", photo: "cote", decor: "arches" },
  { id: "planche", nom: "Planche", note: "Les cases d'une bande dessinée", genre: "creatif", titre: "bangers", texte: "nunito", accent: "#ffd21f", second: "#e8402f", tiers: "#39a3dc", cote: COTE, photo: "tete", decor: "rayons" },
  { id: "halo", nom: "Halo", note: "Des couleurs qui se fondent", genre: "couleur", titre: "fraunces", texte: "outfit", accent: "#7447a8", second: "#ffbf9d", tiers: "#b4d3ff", cote: COTE, photo: "tete", icones: true, niveaux: true },
  { id: "bauhaus", nom: "Bauhaus", note: "Cercles, carrés, trois couleurs", genre: "creatif", titre: "outfit", texte: "outfit", accent: "#d5392b", second: "#f2b61c", tiers: "#20509e", cote: COTE, contact: "cote", decor: "bauhaus" },
  { id: "aquarelle", nom: "Aquarelle", note: "Des taches d'eau et de couleur", genre: "couleur", titre: "cormorant", texte: "lora", accent: "#3f7f98", second: "#e79a94", tiers: "#efc878", decor: "lavis" },
  { id: "pop", nom: "Pop", note: "Bulles brillantes, années 2000", genre: "creatif", titre: "unbounded", texte: "nunito", accent: "#5b52ee", second: "#ff8fd2", tiers: "#8be4ff", cote: COTE, photo: "tete", decor: "bulles2000", niveaux: true },
  { id: "fluo", nom: "Fluo", note: "Noir, blanc et un jaune vif", genre: "creatif", titre: "spartan", texte: "schibsted", accent: "#d6ff3f", cote: COTE, contact: "cote", decor: "asterisque" },
  { id: "passeport", nom: "Passeport", note: "La page d'identité et ses tampons", genre: "metier", pour: "Langues, voyage, relations", titre: "montserrat", texte: "schibsted", accent: "#7d2433", second: "#2d6a8f", tiers: "#3f7d5a", photo: "tete", decor: "tampons" },
  { id: "terrain", nom: "Terrain", note: "Les lignes d'un stade", genre: "metier", pour: "Sport, animation sportive", titre: "oswald", texte: "schibsted", accent: "#1c7a44", second: "#ffd23f", photo: "tete", decor: "pelouse" },
  { id: "fenetre", nom: "Fenêtre", note: "Un site ouvert dans le navigateur", genre: "metier", pour: "Web, design, produit", titre: "outfit", texte: "outfit", accent: "#4b3fe4", second: "#ffb765", tiers: "#aeeccd", cote: COTE, photo: "tete", decor: "navigateur", icones: true },
  { id: "couture", nom: "Couture", note: "Surpiqûres, boutons, fil et aiguille", genre: "metier", pour: "Mode, couture, artisanat", titre: "fraunces", texte: "nunito", accent: "#a8385a", second: "#2f6d7a", tiers: "#e2ad48", decor: "aiguille" },
  { id: "clap", nom: "Clap", note: "Un clap et sa pellicule", genre: "metier", pour: "Vidéo, cinéma, photo", titre: "oswald", texte: "schibsted", accent: "#17181f", second: "#e63f4c", cote: COTE, contact: "cote", photo: "cote", decor: "clap" },
  { id: "quartier", nom: "Quartier", note: "Un plan de ville et ses repères", genre: "metier", pour: "Ville, immobilier, tournées", titre: "outfit", texte: "outfit", accent: "#2b7a5a", second: "#ef5f3a", tiers: "#9ed2ea", decor: "plan" },
  { id: "memphis", nom: "Memphis", note: "Zigzags, damiers et pastilles", genre: "creatif", titre: "spartan", texte: "outfit", accent: "#3b45c4", second: "#ff86ad", tiers: "#ffd650", cote: COTE, contact: "cote", photo: "tete", decor: "memphis" },
  { id: "ticket", nom: "Ticket", note: "Un ticket de caisse", genre: "metier", pour: "Commerce, caisse, vente", titre: "mono", texte: "mono", accent: "#c9402f", second: "#ffd45e", decor: "ticket", taille: .9 },
  { id: "paquet", nom: "Paquet", note: "La boîte et son tableau nutritionnel", genre: "metier", pour: "Agroalimentaire, qualité", titre: "spartan", texte: "outfit", accent: "#c63322", second: "#ffe39a", tiers: "#2c6e49", cote: COTE, decor: "epi" },
  { id: "treillis", nom: "Treillis", note: "Une charpente métallique dans la marge", genre: "metier", pour: "Ingénierie, construction", titre: "oswald", texte: "schibsted", accent: "#1d3a4f", second: "#e2a03f", cote: COTE, decor: "treillis" },
  { id: "jardin", nom: "Jardin", note: "Un bouquet dans les angles", genre: "metier", pour: "Fleurs, nature, bien-être", titre: "cormorant", texte: "lora", accent: "#a3485f", second: "#f2b8a2", tiers: "#6f8f63", decor: "fleurs" },
  { id: "magazine", nom: "Magazine", note: "Une couverture, votre nom en une", genre: "creatif", titre: "spartan", texte: "outfit", accent: "#d3303b", cote: COTE, photo: "tete" },
  { id: "brut", nom: "Brut", note: "Cadres épais, couleurs vives", genre: "creatif", titre: "spartan", texte: "outfit", accent: "#ffd23f", second: "#ff8fb1", tiers: "#7fdcb8", cote: COTE, photo: "tete", icones: true, taille: 1.05 },
  { id: "polaroid", nom: "Polaroïd", note: "Photo scotchée, titres à la main", genre: "creatif", titre: "caveat", texte: "nunito", accent: "#2f6b6b", cote: COTE, contact: "cote", photo: "cote", decor: "scotch" },
  { id: "campus", nom: "Campus", note: "Autocollants et petits points", genre: "metier", pour: "Étudiants, premier emploi", titre: "nunito", texte: "nunito", accent: "#5b3fd1", second: "#ffcf3f", tiers: "#ff7a8a", photo: "tete", decor: "autocollants" },
  { id: "bento", nom: "Bento", note: "Une grille de tuiles colorées", genre: "creatif", titre: "outfit", texte: "outfit", accent: "#1f3d36", second: "#d8f26e", tiers: "#cfe3ff", cote: COTE, photo: "tete", icones: true, niveaux: true, taille: 1.05 },
  { id: "lagune", nom: "Lagune", note: "Formes d'eau, photo galet", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#0f7173", second: "#ffb38a", tiers: "#a9dcd6", cote: COTE, contact: "cote", photo: "cote", decor: "galets", icones: true, niveaux: true },
  { id: "damier", nom: "Damier", note: "Le carrelage d'un café", genre: "metier", pour: "Café, pâtisserie, restauration", titre: "playfair", texte: "outfit", accent: "#1f5f4a", second: "#f3c9c9", photo: "tete", decor: "carreaux" },
  { id: "cretes", nom: "Crêtes", note: "Des montagnes en papier découpé", genre: "metier", pour: "Montagne, tourisme, sport", titre: "montserrat", texte: "outfit", accent: "#1f4a63", second: "#ff9a62", decor: "cretes", duo: true },
  { id: "badge", nom: "Badge", note: "Votre badge autour du cou", genre: "metier", pour: "Sécurité, accueil", titre: "montserrat", texte: "outfit", accent: "#1d3f8f", second: "#ffb400", cote: COTE, contact: "cote", photo: "cote", decor: "cordon", icones: true, duo: true },
  { id: "ruban", nom: "Ruban", note: "Des titres en ruban plié", genre: "couleur", titre: "montserrat", texte: "outfit", accent: "#7a3f8c", second: "#f4b860", cote: COTE, contact: "cote", photo: "cote", icones: true, niveaux: true, duo: true },
  { id: "billet", nom: "Billet", note: "Une carte d'embarquement", genre: "metier", pour: "Voyage, transport, tourisme", titre: "montserrat", texte: "outfit", accent: "#12406b", second: "#ff6f59", decor: "avion" },
  { id: "confettis", nom: "Confettis", note: "Une pluie de formes gaies", genre: "metier", pour: "Enfance, animation", titre: "nunito", texte: "nunito", accent: "#1f6fb2", second: "#ff7d66", tiers: "#ffc53d", photo: "tete", decor: "confettis" },
  { id: "pinceau", nom: "Pinceau", note: "Le nom sur un coup de brosse", genre: "metier", pour: "Artisanat, bâtiment, arts", titre: "spartan", texte: "outfit", accent: "#1b6e8c", second: "#f4a259", decor: "brosse" },
  { id: "minuit", nom: "Minuit", note: "Page sombre, à envoyer plutôt qu'à imprimer", genre: "creatif", titre: "spartan", texte: "outfit", accent: "#c8f560", second: "#7d8bff", cote: COTE, photo: "tete", icones: true, niveaux: true, sombre: true },
  { id: "nocturne", nom: "Nocturne", note: "Colonne sombre, photo ronde", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#1f2b4d", cote: COTE, contact: "cote", photo: "cote" },
  { id: "botanique", nom: "Botanique", note: "Rameaux dessinés à la main", genre: "creatif", titre: "cormorant", texte: "lora", accent: "#4f6b4a", decor: "rameaux" },
  { id: "grand-format", nom: "Grand format", note: "Le nom en très grand", genre: "sobre", titre: "oswald", texte: "schibsted", accent: "#c63a18" },
  { id: "vitrine", nom: "Vitrine", note: "Le store d'une boutique", genre: "metier", pour: "Commerce, vente", titre: "fraunces", texte: "outfit", accent: "#b3263f", decor: "store" },
  { id: "arche", nom: "Arche", note: "Portrait sous une arche", genre: "couleur", titre: "cormorant", texte: "lora", accent: "#a0522d", cote: COTE, contact: "cote", photo: "cote" },
  { id: "journal", cases: true, nom: "Journal", note: "La une d'un quotidien", genre: "creatif", titre: "playfair", texte: "lora", accent: "#15172b" },
  { id: "etoile", nom: "Étoile", note: "Le ciel de JusteCV", genre: "creatif", titre: "lora", texte: "schibsted", accent: "#3b2a86" },
  { id: "bordereau", cases: true, nom: "Bordereau", note: "L'étiquette d'un colis", genre: "metier", pour: "Logistique, transport", titre: "oswald", texte: "schibsted", accent: "#15172b", second: "#f26b1d", decor: "barres" },
  { id: "portrait", nom: "Portrait", note: "Grande photo, grand nom", genre: "couleur", titre: "fraunces", texte: "schibsted", accent: "#2f4b3f", cote: COTE, contact: "cote", photo: "tete" },
  { id: "geometrie", nom: "Géométrie", note: "Formes simples, couleurs franches", genre: "creatif", titre: "outfit", texte: "outfit", accent: "#1d4ed8", second: "#f2b705", tiers: "#e5482d", decor: "tuiles" },
  { id: "classique", nom: "Classique", note: "Nom en serif, filets fins", genre: "sobre", titre: "lora", texte: "lora", accent: "#1c2040" },
  { id: "carte-visite", nom: "Carte de visite", note: "Une carte posée sur la couleur", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#0f6b6b", photo: "tete" },
  { id: "plan", nom: "Plan", note: "Le cartouche d'un dessin technique", genre: "metier", pour: "Bâtiment, industrie", titre: "mono", texte: "schibsted", accent: "#1f4e8c" },
  { id: "surligneur", nom: "Surligneur", note: "Un coup de feutre sous les titres", genre: "creatif", titre: "schibsted", texte: "schibsted", accent: "#ffd23f" },
  { id: "bulles", nom: "Bulles", note: "Rond et doux", genre: "creatif", titre: "nunito", texte: "nunito", accent: "#a3324f", second: "#f6c453", tiers: "#7cc4c0", cote: COTE, contact: "cote", photo: "cote", decor: "bulles" },
  { id: "a-la-carte", nom: "À la carte", note: "Le menu d'un restaurant", genre: "metier", pour: "Cuisine, restauration", titre: "playfair", texte: "lora", accent: "#7a1f2b", decor: "fleuron" },
  { id: "diagonale", nom: "Diagonale", note: "En-tête coupé en biais", genre: "couleur", titre: "oswald", texte: "schibsted", accent: "#c63a18", cote: COTE, photo: "tete" },
  { id: "suisse", nom: "Suisse", note: "Les dates en marge", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#d02018" },
  { id: "soin", nom: "Soin", note: "Clair, rond, une croix discrète", genre: "metier", pour: "Santé, aide à la personne", titre: "nunito", texte: "nunito", accent: "#0f6b6b", cote: COTE, contact: "cote", photo: "tete", decor: "croix" },
  { id: "signature", nom: "Signature", note: "Un nom en italique", genre: "sobre", titre: "cormorant", texte: "lora", accent: "#6b2f6b" },
  { id: "marge-claire", nom: "Marge claire", note: "Colonne pâle à droite", genre: "couleur", titre: "playfair", texte: "schibsted", accent: "#8a4a2b", cote: COTE, contact: "cote", photo: "cote" },
  { id: "terminal", nom: "Terminal", note: "Une fenêtre de code", genre: "metier", pour: "Informatique", titre: "mono", texte: "mono", accent: "#0b7a5e", taille: .92 },
  { id: "frise", nom: "Frise", note: "Le parcours sur une ligne", genre: "sobre", titre: "outfit", texte: "outfit", accent: "#2a4fb5" },
  { id: "affiche", nom: "Affiche", note: "Page teintée, nom géant", genre: "creatif", titre: "fraunces", texte: "schibsted", accent: "#a63a1e", cote: COTE },
  { id: "elegant", nom: "Élégant", note: "Nom centré, titres espacés", genre: "sobre", titre: "lora", texte: "lora", accent: "#1c2040" },
  { id: "cartes", nom: "Cartes", note: "Chaque rubrique sur sa fiche", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#4338a8", cote: COTE, photo: "tete" },
  { id: "ligne", nom: "Ligne", note: "Un plan de métro", genre: "metier", pour: "Transport, conduite", titre: "schibsted", texte: "schibsted", accent: "#0b7a4b" },
  { id: "soleil", nom: "Soleil", note: "Un lever de soleil", genre: "creatif", titre: "fraunces", texte: "outfit", accent: "#b4472a", second: "#f5b04c", decor: "soleil" },
  { id: "moderne", nom: "Moderne", note: "Filet de couleur à gauche", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#c63a18" },
  { id: "duo", nom: "Duo", note: "Deux moitiés, une photo au milieu", genre: "couleur", titre: "playfair", texte: "outfit", accent: "#2b3a67", cote: COTE, photo: "tete" },
  { id: "cahier", nom: "Cahier", note: "Petits carreaux et marge rouge", genre: "metier", pour: "Enseignement, enfance", titre: "nunito", texte: "nunito", accent: "#2a4fb5", second: "#e5484d" },
  { id: "encadre", nom: "Encadré", note: "Double filet autour de la page", genre: "sobre", titre: "cormorant", texte: "lora", accent: "#7a5a12" },
  { id: "bandeau", nom: "Bandeau", note: "En-tête de couleur pleine", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#6b2f6b" },
  { id: "registre", nom: "Registre", note: "Les lignes d'un livre de comptes", genre: "metier", pour: "Comptabilité, administration", titre: "schibsted", texte: "schibsted", accent: "#1f6b4f" },
  { id: "demi-teinte", nom: "Demi-teinte", note: "Une trame d'imprimeur", genre: "creatif", titre: "outfit", texte: "schibsted", accent: "#c4265e", decor: "trame" },
  { id: "numeros", nom: "Numéros", note: "Rubriques numérotées", genre: "sobre", titre: "fraunces", texte: "schibsted", accent: "#8a4a2b" },
  { id: "vague", nom: "Vague", note: "En-tête ondulé", genre: "couleur", titre: "outfit", texte: "outfit", accent: "#0f5e8c", decor: "vague" },
  { id: "etiquettes", nom: "Étiquettes", note: "Des titres sur fond plein", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#1f6b4f" },
  { id: "marge", nom: "Titres en marge", note: "Les rubriques à gauche", genre: "sobre", titre: "schibsted", texte: "schibsted", accent: "#1c2040" },
  { id: "compact", nom: "Compact", note: "Beaucoup de texte sur une page", genre: "sobre", titre: "arial", texte: "arial", accent: "#1c2040" },
];
export const modele = (id) => MODELES.find((m) => m.id === id) || MODELES[0];
const ILLUSTRES = new Set(["atlas", "rosee", "retro", "aurore", "citron", "jardin", "magazine", "brut", "polaroid", "campus", "bento", "lagune", "damier", "cretes", "badge", "ruban", "billet", "confettis", "pinceau", "minuit",
  "collage", "tropical", "vinyle", "terracotta", "planche", "halo", "bauhaus", "aquarelle", "pop", "fluo", "passeport", "terrain", "fenetre", "couture", "clap", "quartier", "memphis", "ticket", "paquet", "treillis"]);
export const GENRES = [["tous", "Tous"], ["illustre", "Illustrés"], ["sobre", "Sobres"], ["couleur", "Colorés"], ["creatif", "Créatifs"], ["metier", "Par métier"], ["photo", "Avec photo"], ["colonne", "Une colonne"]];
export const estDuGenre = (m, g) => g === "tous" || (g === "illustre" ? ILLUSTRES.has(m.id) : g === "photo" ? !!m.photo : g === "colonne" ? !m.cote && !m.cases : m.genre === g);

/* ---------- couleurs ---------- */
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => rvb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const assombrir = (h, k) => "#" + rvb(h).map((v) => Math.round(v * (1 - k)).toString(16).padStart(2, "0")).join("");
/** Texte posé sur la couleur, et version de la couleur assez foncée pour écrire sur du papier, même teinté. */
export function teintes(accent, sombre = false) {
  if (sombre) { let c = accent; for (let i = 0; i < 24 && contraste(c, "#1b2031") < 4.8; i++) c = "#" + rvb(c).map((v) => Math.round(v + (255 - v) * .1).toString(16).padStart(2, "0")).join(""); return { accent: c, texte: c, sur: contraste(c, "#ffffff") >= 4.5 ? "#ffffff" : "#15172b" }; }
  let texte = accent; for (let i = 0; i < 24 && contraste(texte, "#e9e9ee") < 4.6; i++) texte = assombrir(texte, .07);
  return { accent, texte, sur: contraste(accent, "#ffffff") >= 4.5 ? "#ffffff" : "#15172b" };
}

/* ---------- motifs ---------- */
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
// Une fleur à cinq pétales arrondis ; une feuille ; un bouton.
const fleur = (x, y, r, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r / 20})">${suite(5, (i) => `<path d="M0 0C-9 -6 -10 -19 0 -21C10 -19 9 -6 0 0Z" transform="rotate(${i * 72})" class="${c}"/><path d="M0 -3V-13" transform="rotate(${i * 72})" class="veine"/>`)}<circle r="4.2" class="coeur"/></g>`;
const bouquet = () => svg("0 0 210 150", `<path d="M6 6C50 30 96 26 140 8M10 14C22 50 20 84 8 118" class="tige"/>`
  + [[118, 14, 26, -20], [96, 22, 24, 38], [132, 8, 22, 24], [74, 27, 26, -28], [150, 6, 16, 6], [18, 78, 26, 112], [14, 96, 22, 60], [10, 114, 20, 100], [20, 60, 24, 30], [60, 24, 22, 62]].map(([x, y, l, a], i) => feuille(x, y, l, a, i % 3 === 1 ? "v2" : "v1")).join("")
  + fleur(26, 26, 27, "p1", 10) + fleur(62, 12, 18, "p2", 40) + fleur(12, 58, 17, "p2", 0) + fleur(92, 10, 11, "p3", 20) + fleur(18, 88, 10, "p3", 50) + '<circle cx="110" cy="17" r="3" class="p1"/><circle cx="142" cy="9" r="2.4" class="p2"/><circle cx="11" cy="106" r="2.6" class="p1"/>');
let numero = 0;   // un dégradé par dessin : à l'impression, la galerie est cachée et son dégradé avec elle
const MOTIFS = {
  ...DECORS,
  petales: () => bouts(104, '<path d="M0 0H128C150 18 138 46 108 54C84 60 76 78 50 80C28 82 12 73 0 77Z" class="m1"/><path d="M134 -4C166 20 162 64 126 74C98 81 78 84 53 84C31 84 15 77 -4 82" class="fil"/>', 200, '<path d="M210 206C186 206 178 226 184 246C190 266 168 278 172 297H210Z" class="m1"/><path d="M210 236C196 240 196 258 200 270C203 280 194 288 196 297H210Z" class="m2"/>'),
  arcs: () => bouts(92, [[58, "a1"], [51, "a2"], [44, "a3"], [37, "a4"], [30, "a5"]].map(([r, c]) => `<circle cx="174" cy="30" r="${r}" class="${c}"/>`).join(""), 260, [[34, "a1"], [27, "a2"], [20, "a3"], [13, "a4"], [6, "a5"]].map(([r, c]) => `<circle cx="210" cy="297" r="${r}" class="${c}"/>`).join("")),
  voile: (id = "vo" + ++numero) => svg("0 0 210 74", '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" class="s1"/><stop offset=".52" class="s2"/><stop offset="1" class="s3"/></linearGradient></defs><path d="M0 0H210V52C170 78 124 48 80 63C48 74 20 73 0 66Z" fill="url(#' + id + ')"/><path d="M0 40C30 58 60 44 92 36C136 24 176 50 210 30V44C172 66 134 34 90 48C56 60 26 66 0 54Z" fill="#fff" opacity=".22"/><circle cx="26" cy="16" r="26" fill="#fff" opacity=".1"/><circle cx="186" cy="8" r="34" fill="#fff" opacity=".12"/>', 'preserveAspectRatio="none"'),
  biais: () => bouts(80, '<path d="M0 0H210V58L0 78Z" class="c1"/><path d="M132 0H210V58L112 67.3Z" class="c2"/><path d="M124 0H129L109 67.6L104 68.1Z" class="c2"/>', 260, '<path d="M210 262V297H150Z" class="c1"/><path d="M210 280V297H181Z" class="c2"/>'),
  fleurs: () => `<span class="b1">${bouquet()}</span><span class="b2">${bouquet()}</span>`,
  scotch: () => '<i class="t1"></i><i class="t2"></i>',
  autocollants: () => bouts(80, etoileA(188, 22, 13, "x2", 5, .5) + '<g transform="translate(160 14) rotate(-12)"><circle r="9" class="x3"/><circle cx="-3" cy="-2" r="1.2" class="n"/><circle cx="3" cy="-2" r="1.2" class="n"/><path d="M-4 2.5Q0 6.5 4 2.5" class="tr"/></g><path d="M196 52L187 66H193L189 78L202 62H195.5Z" class="x1"/>', 245, '<g transform="translate(190 262) rotate(10)"><path d="M0 8C-12 0 -9 -9 -3 -8C-1 -8 0 -6 0 -5C0 -6 1 -8 3 -8C9 -9 12 0 0 8Z" class="x3"/></g>' + etoileA(172, 278, 8, "x2", 4) + '<path d="M150 284Q154 278 158 284T166 284" class="on"/>'),
  galets: () => bouts(128, '<path d="M0 0H92C108 22 96 50 100 74C104 100 76 116 46 110C24 106 14 124 0 126Z" class="g1"/><path d="M0 0H60C74 14 66 34 70 52C74 74 52 84 30 80C16 78 8 88 0 90Z" class="g2"/>', 230, '<path d="M210 232C188 230 176 246 180 264C183 280 170 286 166 297H210Z" class="g3"/><path d="M210 258C198 258 192 268 194 278C196 287 190 291 188 297H210Z" class="g2"/><path d="M0 297V262C12 258 24 266 24 280C24 288 30 292 32 297Z" class="g1"/>'),
  carreaux: () => { const bande = (y, n) => suite(n, (l) => suite(28, (c) => ((l + c) % 2 ? "" : `<rect x="${c * 7.5}" y="${y + l * 7.5}" width="7.55" height="7.55"/>`))); return `<span class="haut">${svg("0 0 210 30", bande(0, 4))}</span><span class="bas">${svg("0 0 210 15", bande(0, 2))}</span>`; },
  cretes: () => svg("0 0 210 108", '<path d="M0 0H210V108H0Z" class="ciel"/><ellipse cx="166" cy="32" rx="15" ry="18" class="astre"/><ellipse cx="166" cy="32" rx="22" ry="26.4" class="astre" opacity=".25"/><g transform="translate(0 12)"><path d="M0 72L22 65L38 70L64 61L84 67L104 54L128 62L152 40L176 60L210 42V96H0Z" class="k1"/><path d="M104 54L112 58.2L106 57.6L100 60L96.5 59.5Z M152 40L163 49L154 48L147 53L141.3 49.5Z" class="neige"/><path d="M0 80L26 71L48 78L78 68L108 78L134 65L160 78L186 62L210 74V96H0Z" class="k2"/><path d="M0 84C24 74 40 84 62 80C90 74 110 88 140 82C168 76 188 86 210 80V96H0Z" class="k3"/>' + suite(11, (i) => { const x = [6, 14, 20, 88, 95, 101, 168, 175, 183, 190, 198][i], h = [9, 12, 8, 8, 11, 7, 9, 12, 8, 11, 7][i], y = [82, 81, 82, 82, 83, 84, 82, 82, 83, 83, 82][i]; return `<path d="M${x} ${y - h}L${x + h * .3} ${y}H${x - h * .3}Z" class="k4"/>`; }) + "</g>", 'preserveAspectRatio="none"'),
  cordon: () => svg("0 0 74 60", '<path d="M8 -2L31 40L36 37L16 -2Z" class="l1"/><path d="M66 -2L43 40L38 37L58 -2Z" class="l2"/><path d="M31 37H43V44H31Z" class="l3"/><path d="M34 43H40V52H34Z" class="l3"/>', 'preserveAspectRatio="xMidYMin slice"'),
  avion: () => svg("0 0 60 24", '<path d="M2 19C16 6 34 4 46 9" class="route"/><circle cx="2.5" cy="19" r="1.8" class="pt"/><path d="M58 12.5C58 11 55 10.3 52.5 10.5L46 11L38 3H35.5L39.5 11.5L33.5 12L31 9.5H29.5L30.5 13L29.5 16.5H31L33.5 14L39.5 14L35.5 22H38L46 14.5L52.5 14.5C55 14.6 58 14 58 12.5Z" class="av"/>'),
  confettis: () => { const h = hasard(77), bandes = ["", "", ""]; for (let i = 0; i < 58; i++) {
    const bord = i % 3, x = bord === 0 ? h() * 210 : bord === 1 ? 194 + h() * 15 : h() * 210, y = bord === 0 ? 2 + h() * h() * 46 : bord === 1 ? h() * 292 : 279 + h() * 16, c = "k" + (1 + (i % 4)), r = 1.6 + h() * 2.2, a = Math.round(h() * 360); if (bord === 0 && x < 128 && y > 17) continue;
    bandes[bord === 1 && y > 56 && y < 262 ? 1 : y > 200 ? 2 : 0] += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})">${[`<circle r="${r.toFixed(1)}" class="${c}"/>`, `<path d="M0 ${(-r * 1.300).toFixed(1)}L${(r * 1.200).toFixed(1)} ${r.toFixed(1)}H${(-r * 1.200).toFixed(1)}Z" class="${c}"/>`, `<rect x="${-r}" y="-.7" width="${(r * 2).toFixed(1)}" height="1.4" rx=".7" class="${c}"/>`, `<path d="M-5 0Q-3.3 -3 -1.7 0T1.7 0T5 0" class="l ${c}"/>`, `<circle r="${(r * .8).toFixed(1)}" class="l ${c}"/>`][i % 5]}</g>`; } return bouts(62, bandes[0], 258, bandes[2]) + `<span class="d-cote">${svg("190 50 20 212", bandes[1])}</span>`; },
  brosse: () => { const h = hasard(41), poils = (x, y, l, H, n, c) => suite(n, (i) => { const yy = y + (H / n) * i, d = h() * l * .07, f = l - h() * l * .13; return `<path d="M${(x + d).toFixed(1)} ${(yy + 1).toFixed(1)}C${(x + l * .3).toFixed(1)} ${(yy - 1.4 + h()).toFixed(1)} ${(x + l * .7).toFixed(1)} ${(yy + 1.6 * h()).toFixed(1)} ${(x + f).toFixed(1)} ${(yy + h() * 1.500).toFixed(1)}" stroke-width="${(H / n * (1.25 + h() * .8)).toFixed(2)}" class="${c}"/>`; });
    return svg("0 0 210 70", `<g transform="rotate(-1.5 80 30)">${poils(4, 12, 150, 31, 15, "z1")}</g><g transform="rotate(-1 80 50)">${poils(12, 48, 84, 9, 6, "z2")}</g>` + [[164, 14, 1.800], [170, 22, 1], [161, 36, 1.300], [174, 31, .7], [104, 53, 1.100], [112, 57, .7], [167, 8, .8]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" class="${i > 3 && i < 6 ? "y2" : "y1"}"/>`).join("")); },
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

export const initiales = (nom) => String(nom || "").trim().split(/[\s-]+/).filter(Boolean).map((m) => m[0]).filter((_, i, t) => i === 0 || i === t.length - 1).join("").toUpperCase();

/* ---------- rendu ---------- */
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Un [blanc] est surligné ; la ligne (ou l'élément d'une liste) qui en contient ne s'imprime pas tant qu'il n'est pas rempli.
export const BLANC = /\[[^\]\n]*\]/;
const surligner = (t) => esc(t).replace(/\[[^\]\n]*\]/g, (b) => `<mark class="blanc">${b}</mark>`);
/** Ce que le texte dit de lui-même : une adresse, un téléphone, une ville ; un niveau de langue de A1 (1) à C2 (6). Les modèles à pictogrammes s'en servent, le texte ne change pas. */
const sorteContact = (x) => (/@/.test(x) ? "mail" : /^[+(]?\d[\d\s().-]{7,}/.test(x) ? "tel" : /\w\.\w{2,}|linkedin|github/i.test(x) ? "web" : "lieu");
const NIVEAU = [[/\bA1\b/i, 1], [/\bA2\b|notions|scolaire/i, 2], [/\bB1\b/i, 3], [/\bB2\b/i, 4], [/\bC1\b|courant|bilingue/i, 5], [/\bC2\b|maternelle/i, 6]];
const indice = (x, cle) => { if (cle === "contact") return ` data-i="${sorteContact(x)}"`; const n = cle === "langues" && NIVEAU.find(([re]) => re.test(x)); return n ? ` data-n style="--n:${n[1]}"` : ""; };
export const enListe = (t, cle) => (t ? t.split(" · ").map((x) => `<span class="${BLANC.test(x) ? "a-completer" : "pret"}"${indice(x, cle)}>${surligner(x)}</span>`).join('<span class="sep"> · </span>') : "");
export const bouton = (act, libelle, texte, extra = "") => `<button type="button" class="ecran outil" data-act="${act}" ${extra} aria-label="${esc(libelle)}" title="${esc(libelle)}">${texte}</button>`;

/* Pictogrammes des titres, au trait. */
const TRAITS = {
  profil: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5C5.5 15.8 8.3 14.2 12 14.200S18.5 15.8 19.5 20.5"/>', experiences: '<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M8.5 7.5V5.500A1.5 1.5 0 0 1 10 4H14A1.5 1.5 0 0 1 15.5 5.5V7.5M3 12.8H21M12 11.8V14.2"/>',
  formation: '<path d="M2 9.5L12 5L22 9.5L12 14Z"/><path d="M6.5 11.8V16.5C8.5 19 15.5 19 17.5 16.5V11.8M22 9.5V15"/>', competences: '<path d="M4 6H11M17 6H20M4 12H6M12 12H20M4 18H13M19 18H20"/><circle cx="14" cy="6" r="2.5"/><circle cx="9" cy="12" r="2.5"/><circle cx="16" cy="18" r="2.5"/>',
  qualites: '<path d="M12 20C2.5 14 3 6 7.8 5.2C10 4.9 11.4 6.2 12 7.5C12.6 6.2 14 4.9 16.2 5.2C21 6 21.5 14 12 20Z"/>', langues: '<path d="M4 5H16A1.5 1.5 0 0 1 17.5 6.5V13A1.5 1.5 0 0 1 16 14.5H9.5L5.5 18V14.5H4A1.5 1.5 0 0 1 2.5 13V6.500A1.5 1.5 0 0 1 4 5Z"/><path d="M17.5 9.5H20A1.5 1.5 0 0 1 21.5 11V17A1.5 1.5 0 0 1 20 18.5H19V21L16 18.5H12"/>',
  lettre: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.8 7L12 13.200L20.2 7"/>', a: '<rect x="4.5" y="4" width="10" height="16.5" rx="1"/><path d="M14.5 10H19.500V20.500H3M7.500 8H11.5M7.500 11.5H11.500M7.500 15H11.500"/>',
  divers: '<circle cx="12" cy="12" r="9"/><path d="M12 11V16.5M12 7.5V7.6"/>', contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16C6 14 7 13.5 8.5 13.500S11 14 11.5 16M14.5 10H18M14.5 14H18"/>',
};
const picto = (id) => `<span class="ico" aria-hidden="true">${svg("0 0 24 24", TRAITS[id] || TRAITS.divers)}</span>`;

/** Rubriques de chaque colonne, dans l'ordre choisi. La personne peut en changer une de colonne. */
export const estACote = (m, etat, id) => !!m.cote && id !== "experiences" && (etat.places?.[id] ?? (m.cote.includes(id) ? "cote" : "main")) === "cote";
export function colonnes(m, etat) {
  const visibles = etat.ordre.filter((id) => !etat.caches.includes(id)), aCote = (id) => estACote(m, etat, id);
  return { main: visibles.filter((id) => !aCote(id)), cote: visibles.filter(aCote) };
}

/** Prénom léger, nom fort : seulement l'apparence, le texte reste d'un bloc. */
export const enDuo = (nom) => { const [, p, n] = /^(\S+)(?:\s+(.+))?$/.exec(String(nom || "").trim()) || []; return n ? `<span class="cv-prenom">${esc(p)}</span> <b>${esc(n)}</b>` : esc(nom); };

/** De quoi écrire une feuille, CV ou lettre : ses champs modifiables, ses rubriques, son en-tête et son décor. */
function outillage(m, etat, edition) {
  const { cv, titres = {} } = etat;
  const champ = (k, valeur, ph, balise = "span", cls = "") => {
    const liste = cls === "cv-puces" || cls === "cv-contact", trou = BLANC.test(valeur || "");
    const dedans = liste ? enListe(valeur, k) : trou ? surligner(valeur) : k === "nom" && m.duo ? enDuo(valeur) : esc(valeur);
    if (!edition) return valeur ? `<${balise} class="${cls}">${dedans}</${balise}>` : "";
    return `<${balise} class="${cls}${trou && !liste ? " a-completer" : ""}" data-k="${k}" data-ph="${esc(ph)}" contenteditable="true" spellcheck="true">${dedans}</${balise}>`;
  };
  const section = (id, titre, corps, rempli) => (edition || rempli ? `<section class="cv-rub${rempli ? "" : " cv-vide"}" data-rub="${id}"><h2>${m.icones ? picto(id) : ""}${titre.startsWith("<") ? titre : champ(`titres.${id}`, titres[id] ?? titre, titre, "span")}</h2>${corps}</section>` : "");
  const contact = champ("contact", cv.contact, "Ville · téléphone · e-mail", "p", "cv-contact"), photo = m.photo ? zonePhoto(etat, edition) : "";
  const monter = (main, cote) => `${m.decor ? `<div class="cv-decor" aria-hidden="true">${MOTIFS[m.decor]()}</div>` : ""}<header class="cv-tete">
      ${m.photo === "tete" ? photo : ""}${champ("nom", cv.nom, "Prénom Nom", "p", "cv-nom")}
      ${champ("titre", cv.titre, "Le métier visé, écrit comme dans l'offre", "p", "cv-titre")}
      ${m.contact === "cote" ? "" : contact}
    </header><div class="cv-main">${main}</div>${m.cote ? `<div class="cv-cote">${m.photo === "cote" ? photo : ""}${m.contact === "cote" ? section("contact", "Contact", contact, !!cv.contact) : ""}${cote}</div>` : ""}`;
  return { champ, section, monter };
}

/**
 * La feuille en HTML. edition : chaque texte devient modifiable, avec ses boutons ; sinon c'est un aperçu, sans les champs vides.
 * etat : { cv, ordre, caches, titres, places, photo, dessin }
 */
export function rendreFeuille(m, etat, edition = true) {
  const { cv } = etat, { champ, section, monter } = outillage(m, etat, edition);
  const outil = (...a) => (edition ? bouton(...a) : "");
  const liste = (cle, items, ph) => {
    const lis = (items.length ? items : [""]).map((x, j) => champ(`${cle}.${j}`, x, ph, "li")).join("");
    return `${lis ? `<ul>${lis}</ul>` : ""}${outil("ligne", "Ajouter une ligne", "+ ligne", `data-cle="${cle}"`)}`;
  };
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
  const { main, cote } = colonnes(m, etat);
  return monter(main.map(rubrique).join(""), cote.map(rubrique).join(""));
}

/**
 * La lettre assortie : même en-tête, même décor. Sur un modèle à deux colonnes, le destinataire et la date vont dans la petite.
 * l : { a, date, objet, salut, debut, preuves, pairs, suite, fin } (moteur/lettre.mjs) ; face : les exigences en face des preuves
 */
export function rendreLettre(m, etat, l, edition = true, face = false) {
  const { champ, section, monter } = outillage(m, etat, edition), p = (cle, ph) => l[cle].map((x, i) => champ(`lettre.${cle}.${i}`, x, ph, "p", "lettre-p")).join("");
  const a = `<ul class="lettre-a">${l.a.map((x, i) => champ(`lettre.a.${i}`, x, "Entreprise, service, adresse", "li")).join("")}</ul>`, date = champ("lettre.date", l.date, "Ville, date", "p", "lettre-date");
  const tableau = face && l.pairs.length ? `<table class="lettre-face"><thead><tr><th scope="col">Vous demandez</th><th scope="col">Dans mon parcours</th></tr></thead><tbody>${l.pairs.map(([x, y], i) => `<tr>${champ(`lettre.pairs.${i}.0`, x, "Exigence", "td")}${champ(`lettre.pairs.${i}.1`, y, "Ce qui la prouve", "td")}</tr>`).join("")}</tbody></table>` : p("preuves", "Ce que vous avez fait, et où.");
  const corps = `${champ("lettre.salut", l.salut, "Madame, Monsieur,", "p", "lettre-salut")}${p("debut", "Pourquoi cette entreprise ?")}${tableau}${p("suite", "Un dernier point.")}${champ("lettre.fin", l.fin, "Formule de politesse", "p", "lettre-fin")}<p class="lettre-signe">${esc(etat.cv.nom)}</p>`;
  return monter(`${m.cote ? "" : `<div class="lettre-tete">${a}${date}</div>`}${section("lettre", champ("lettre.objet", l.objet, "Objet de la lettre", "span"), `<div class="lettre-corps">${corps}</div>`, true)}`, m.cote ? section("a", "Destinataire", a + date, true) : "");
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
  const t = teintes(r.accent || m.accent, m.sombre), st = el.style;
  el.dataset.modele = m.id; el.dataset.cols = m.cote ? "2" : "1"; el.toggleAttribute("data-ico", !!m.icones); el.toggleAttribute("data-niv", !!m.niveaux);
  for (const [k, v] of Object.entries({ "--accent": t.accent, "--accent-t": t.texte, "--sur": t.sur, "--second": m.second && !r.accent ? m.second : "color-mix(in srgb, var(--accent) 45%, #fff)", "--tiers": m.tiers && !r.accent ? m.tiers : "color-mix(in srgb, var(--accent) 72%, #15172b)",
    "--ft": POLICES[r.police] || POLICES[m.titre], "--fonte": POLICES[r.police] || POLICES[m.texte], "--ech": m.taille || 1 })) st.setProperty(k, v);
}

/* ---------- remplir la page ---------- */
export const A4 = 297 * 96 / 25.4;   // hauteur d'une page A4 en pixels CSS
const SERRE = { marge: 11, lh: 1.24, gap: .7, gapExp: .4, taille: 8.75 }, NORMAL = { marge: 17, lh: 1.42, gap: 1.25, gapExp: .8, taille: 10 }, AERE = { marge: 19, lh: 1.42, gap: 2.4, gapExp: 1.7, taille: 11 };
const PAS = { marge: 1, lh: .01, gap: .05, gapExp: .05, taille: .25 };
export const espacer = (el, r) => { for (const [k, v] of Object.entries({ "--taille": r.taille + "pt", "--marge": r.marge + "mm", "--lh": r.lh, "--gap": r.gap + "em", "--gap-exp": r.gapExp + "em" })) el.style.setProperty(k, v); };
/** Hauteur comptée sur le papier : sans les champs vides ni les outils, qui ne s'impriment pas. */
/** Une adresse longue rétrécit un peu dans une colonne étroite, au lieu d'être coupée. */
function tenirContact(el) {
  const c = el.querySelector(":scope > .cv-cote .cv-contact") || (["duo", "billet"].includes(el.dataset.modele) && el.querySelector(".cv-contact")); if (!c) return;
  c.style.removeProperty("font-size"); c.classList.add("large");
  const place = c.clientWidth - (parseFloat(getComputedStyle(c).paddingLeft) || 0) - (parseFloat(getComputedStyle(c).paddingRight) || 0), long = Math.max(1, ...[...c.children].map((x) => x.offsetWidth)); c.classList.remove("large");
  if (long > place) c.style.fontSize = Math.floor(parseFloat(getComputedStyle(c).fontSize) * Math.max(.74, (place - 1) / long) * 100) / 100 + "px";
}
/** Un nom long rétrécit jusqu'à tenir dans sa place : deux lignes au plus, une seule quand le modèle le demande (--lignes). */
function tenirNom(el) {
  const n = el.querySelector(":scope > .cv-tete .cv-nom"); if (!n) return;
  n.style.removeProperty("font-size"); if (!n.textContent.trim()) return;
  const base = parseFloat(getComputedStyle(n).fontSize), max = Number(getComputedStyle(el).getPropertyValue("--lignes")) || 2;
  const deborde = () => { const c = getComputedStyle(n); return n.scrollWidth > n.clientWidth + 1 || (n.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight) > max + .35; };
  for (let k = .95; k >= .5 && deborde(); k -= .05) n.style.fontSize = Math.round(base * k * 10) / 10 + "px";
}
/** Hauteur du papier : sans les outils ni ce qui reste à compléter. */
export const hauteurPapier = (el) => { tenirNom(el); tenirContact(el); el.classList.add("mesure"); const h = el.offsetHeight; el.classList.remove("mesure"); return h; };
/** Où l'imprimeur coupera : le premier élément de chaque page suivante, dans la colonne la plus longue. Une expérience ne se coupe pas, un titre reste avec sa suite. */
export function coupures(el) {
  el.classList.add("mesure");
  const k = el.getBoundingClientRect().height / el.offsetHeight || 1, haut = el.getBoundingClientRect().top; let pire = [];
  for (const col of el.querySelectorAll(":scope > .cv-main, :scope > .cv-cote")) {
    // Les marges reprises sur chaque page : celles de la feuille et celles de la colonne.
    const [f, c] = [el, col].map((x) => getComputedStyle(x)), somme = (...n) => n.reduce((t, x) => t + (parseFloat(x) || 0), 0);
    const mHaut = somme(f.paddingTop, c.paddingTop, c.borderTopWidth), mBas = somme(f.paddingBottom, c.paddingBottom, c.borderBottomWidth);
    const blocs = []; let titre = null; const cadre = (x) => { const r = getComputedStyle(x.closest(".cv-rub") || x); return [somme(r.paddingTop, r.borderTopWidth), somme(r.paddingBottom, r.borderBottomWidth)]; };
    for (const x of col.querySelectorAll("h2, .cv-exp, li, p, tr, .cv-puces, .cv-contact")) {
      if (x.matches("li, p") && x.closest(".cv-exp") || !x.offsetHeight) continue;
      const r = x.getBoundingClientRect(), t = (r.top - haut) / k, b = (r.bottom - haut) / k;
      if (x.matches("h2")) { titre = { x, t }; continue; }
      blocs.push({ x: titre?.x || x, t: titre ? Math.min(titre.t, t) : t, b }); titre = null;
    }
    const coupe = []; let fin = A4 - mBas, saut = 0;
    for (const { x, t, b } of blocs.sort((p, q) => p.t - q.t)) if (b + saut + cadre(x)[1] > fin + 1) { const debut = fin + mBas + mHaut + cadre(x)[0]; fin += A4; saut = debut - t; coupe.push(x); }
    if (coupe.length > pire.length) pire = coupe;
  }
  el.classList.remove("mesure"); return pire;
}
/** L'espacement le plus à l'aise qui tient sur une page, entre serré (t = -1) et aéré (t = 1). Un CV trop long garde l'espacement normal, sauf si on force. */
export function ajusterPage(el, forcer = false) {
  const max = el.dataset.doc === "lettre" ? .5 : 1;   // une lettre courte garde du blanc en bas de page, elle ne grossit pas pour le remplir
  const pour = (t) => Object.fromEntries(Object.entries(NORMAL).map(([k, n]) => { const v = t < 0 ? n + (n - SERRE[k]) * t : n + (AERE[k] - n) * t; return [k, Math.round(Math.floor(v / PAS[k] + 1e-6) * PAS[k] * 100) / 100]; }));
  const tient = (t) => { espacer(el, pour(t)); return hauteurPapier(el) <= A4 - 1; };
  if (tient(max)) return { reglages: pour(max), tient: true };
  // Les réglages avancent par crans : deux essais au même cran donnent la même page, on ne la mesure qu'une fois.
  const cle = (t) => Object.values(pour(t)).join();
  let bas = -1, haut = max; const ok = tient(-1);
  if (ok) for (let i = 0; i < 6; i++) { const m = (bas + haut) / 2, r = cle(m); if (r === cle(bas)) bas = m; else if (r === cle(haut)) haut = m; else if (tient(m)) bas = m; else haut = m; }
  if (!ok && !forcer) bas = 0;
  espacer(el, pour(bas)); return { reglages: pour(bas), tient: ok };
}
