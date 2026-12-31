// JusteCV : atelier collectif. Préparer une séance (lien et QR code), puis rassembler les bilans rendus.
// Tout est calculé dans ce navigateur : ni l'offre, ni les bilans ne sont envoyés.
import { profilCible, ecart } from "./moteur/profil-cible.mjs";
import { seance, offreCourte, codesBilan, bilan, lireBilan, rassembler, nomPropre, MAX_OFFRE, adresseATransmettre } from "./moteur/partage.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier } from "./moteur/reperes.mjs";
import { chargerBase, texteBase, nomMetier } from "./moteur/bases.mjs";
import { DOMAINES, domaine } from "./moteur/exemples.mjs";
import { SITUATIONS } from "./moteur/situations.mjs";
import { encode } from "./vendor/uqr.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NIVEAU = { obligatoire: "Obligatoire", souhaitee: "Souhaité", atout: "Atout" };
const STATUT = { presente: "Présent", partielle: "En partie", absente: "Absent", confirmer: "À confirmer" };
const n2 = (n, un, des) => `${n} ${n > 1 ? des : un}`;
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const versLe = (el) => { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); };
async function copier(texte, aide, dit) {
  try { await navigator.clipboard.writeText(texte); aide.textContent = dit; }
  catch { aide.textContent = "La copie n'a pas marché : sélectionnez le lien et copiez-le à la main."; }
}

/* ---------- préparer la séance ---------- */
const choix = (nom, l) => `<optgroup label="${nom}">${l.map((d) => `<option value="${d.id}">${esc(d.nom)} : ${esc(d.intitule)}</option>`).join("")}</optgroup>`;
$("s-exemple").insertAdjacentHTML("beforeend", choix("Par métier", DOMAINES) + choix("Par situation", SITUATIONS));
$("s-metiers").innerHTML = METIERS.map((m) => `<option value="${esc(nomMetier(m))}"></option>`).join("");
const dire = (texte, erreur = false) => { $("s-aide").textContent = texte; $("s-aide").classList.toggle("alerte", erreur); if (erreur) $("s-offre").setAttribute("aria-invalid", "true"); else $("s-offre").removeAttribute("aria-invalid"); };
$("s-exemple").addEventListener("change", (e) => { const d = [...DOMAINES, ...SITUATIONS].find((x) => x.id === e.target.value); if (!d) return; $("s-offre").value = d.offre; $("s-metier").value = ""; perimer(); dire("Offre d'exemple chargée. Vous pouvez la modifier."); });
$("s-metier").addEventListener("change", async () => {
  const m = chercherMetier($("s-metier").value); if (!m) { if ($("s-metier").value.trim()) dire("Aucun métier trouvé. Essayez un mot plus courant, ou collez une annonce.", true); return; }
  const b = await chargerBase(m); if (!b) { dire("La base de ce métier ne s'est pas chargée. Vérifiez votre connexion, ou collez une annonce.", true); return; }
  $("s-offre").value = texteBase(m, b); $("s-exemple").value = ""; perimer(); dire(`Attentes habituelles du métier « ${nomMetier(m)} ». Une vraie annonce reste préférable : le groupe y verra un cas réel.`);
});
let lien = "", nomSeance = "";
// Le lien affiché correspond toujours au texte du champ : dès qu'il change, l'ancien disparaît.
function perimer() { if (!$("s-resultat").hidden) { $("s-resultat").hidden = true; dire("L'offre a changé : préparez à nouveau la séance."); } }
["s-offre", "s-nom"].forEach((id) => $(id).addEventListener("input", () => { $("s-offre").removeAttribute("aria-invalid"); perimer(); }));

const adresse = (code) => adresseATransmettre(`atelier.html#seance=${code}`);
function dessinerQr(boite, texte) {
  const q = encode(texte, { ecc: "L", border: 4 }); let d = "";
  q.data.forEach((ligne, y) => { for (let x = 0; x < ligne.length; x++) if (ligne[x]) { let w = 1; while (ligne[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } });
  boite.innerHTML = `<svg viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges" role="img" aria-label="QR code de la séance"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${d}"/></svg>`;
  return q.version;
}
$("s-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const offre = $("s-offre").value.trim();
  if (offre.replace(/\s/g, "").length < 80) { dire(offre ? "Il manque du texte : collez l'annonce entière, rubrique « Profil » comprise." : "Collez une annonce, ou choisissez un métier ou un exemple.", true); $("s-offre").focus(); return; }
  if (offre.length > MAX_OFFRE) { dire(`L'annonce est trop longue pour tenir dans un lien (${MAX_OFFRE.toLocaleString("fr-FR")} caractères au plus). Gardez les missions et le profil.`, true); $("s-offre").focus(); return; }
  const p = profilCible(offre);
  if (p.exigences.length < 3) { dire("L'outil a trouvé moins de trois demandes claires dans ce texte : le pourcentage ne serait pas fiable. Choisissez une annonce plus précise.", true); $("s-offre").focus(); return; }
  dire(""); nomSeance = nomPropre($("s-nom").value);
  // Le lien porte l'offre entière ; le QR code, seulement ses demandes quand l'outil y relit exactement la même chose.
  lien = adresse(await seance(nomSeance, offre));
  const court = offreCourte(offre), qr = court ? adresse(await seance(nomSeance, court)) : lien;
  let version = 99; try { version = dessinerQr($("s-qr"), qr); dessinerQr($("g-qr"), qr); } catch {}
  $("s-qr-bloc").hidden = version > 26;
  $("s-dense").hidden = version <= 20;
  $("s-titre").textContent = p.intitule; $("s-compte").textContent = `${n2(p.exigences.length, "demande lue", "demandes lues")} dans l'offre`;
  $("s-demandes").innerHTML = p.exigences.map((x) => `<li><span>${esc(x.texte)}</span><b data-niveau="${x.niveau}">${NIVEAU[x.niveau]}</b></li>`).join("");
  $("s-lien").value = lien; $("s-ouvrir").href = lien; $("s-lien-aide").textContent = "Collez-le dans la messagerie du groupe, l'espace de cours ou un courriel.";
  $("g-nom").textContent = nomSeance || "Atelier CV"; $("g-poste").textContent = p.intitule;
  $("s-resultat").hidden = false; versLe($("s-resultat"));
});
$("s-copier").addEventListener("click", () => copier(lien, $("s-lien-aide"), "Lien copié. Collez-le dans la messagerie du groupe."));
$("s-lien").addEventListener("focus", (e) => e.target.select());
$("s-projeter").addEventListener("click", () => { $("grand").showModal(); });
$("g-fermer").addEventListener("click", () => $("grand").close());

/* ---------- rassembler les bilans ---------- */
const CLE = "juste.groupe.v1";
const charger = () => { try { const l = JSON.parse(localStorage.getItem(CLE) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x === "string").slice(0, 300) : []; } catch { return []; } };
const garder = (l) => { try { localStorage.setItem(CLE, JSON.stringify(l)); return true; } catch { return false; } };
let codes = charger();
async function lireTous(l) { return (await Promise.all(l.map((c) => lireBilan(c).then((b) => ({ ...b, code: c }), () => null)))).filter(Boolean); }
async function ajouter(texte) {
  const lus = await lireTous(codesBilan(texte)), nouveaux = lus.filter((b) => !codes.includes(b.code)), illisibles = codesBilan(texte).length - lus.length;
  codes = [...codes, ...nouveaux.map((b) => b.code)].slice(0, 300); const ecrit = garder(codes);
  await afficher();
  return { lus: lus.length, nouveaux: nouveaux.length, illisibles, ecrit };
}
let groupe = null;
/** @param exemple bilans fictifs à montrer ; sans eux, les bilans reçus. */
async function afficher(exemple = null) {
  const tous = exemple || await lireTous(codes); $("rassembler").classList.toggle("en-exemple", !!exemple); $("r-fictif").hidden = $("r-fermer").hidden = !exemple; $("r-exemple").hidden = !!exemple || !!codes.length;
  $("r-vide").hidden = !!tous.length; $("r-resultat").hidden = !tous.length; if (!tous.length) { groupe = null; return; }
  const g = groupe = rassembler(tous), n = g.groupe.length;
  $("r-poste").textContent = g.intitule || "Offre de la séance";
  $("r-compte").innerHTML = `<div class="stat"><strong>${n}</strong>${n > 1 ? "bilans reçus" : "bilan reçu"}</div>` + (g.mediane === null ? "" : `<div class="stat"><strong>${g.mediane} %</strong>${n > 1 ? "du profil couvert, en valeur médiane" : "du profil couvert"}</div>`);
  $("r-autres").hidden = !g.autres; $("r-autres").textContent = g.autres ? `${n2(g.autres, "bilan porte", "bilans portent")} sur une autre offre : ${g.autres > 1 ? "ils ne sont pas comptés" : "il n'est pas compté"} ici.` : "";
  const manques = g.lignes.filter((l) => l.absente + l.partielle > 0).length;
  $("r-phrase").textContent = !manques ? "Tout est visible dans les CV rendus." : n < 2 ? "Les points à reprendre avec cette personne, du plus urgent au moins urgent." : "Les points à reprendre avec le groupe, du plus urgent au moins urgent. Commencez par les deux ou trois premiers.";
  const part = (l, k) => (l[k] ? `<i data-s="${k}" style="flex:${l[k]}"></i>` : "");
  $("r-lignes").innerHTML = g.lignes.map((l) => `<li><div class="releve-tete"><span>${esc(l.texte)}</span><b data-niveau="${l.niveau}">${NIVEAU[l.niveau]}</b></div><div class="releve-barre" aria-hidden="true">${["absente", "partielle", "presente", "confirmer"].map((k) => part(l, k)).join("")}</div><p>${["absente", "partielle", "presente", "confirmer"].filter((k) => l[k]).map((k) => `<span data-s="${k}">${STATUT[k]} : ${l[k]}</span>`).join("")}</p></li>`).join("");
  $("r-legende-confirmer").hidden = !g.lignes.some((l) => l.confirmer);
  $("r-personnes").innerHTML = g.groupe.map((b, i) => `<li><span>${esc(b.nom || `Participant ${i + 1}`)}</span><b>${b.score === null ? "sans pourcentage" : `${b.score} %`}</b><button type="button" data-retirer="${esc(b.code)}" aria-label="Retirer le bilan de ${esc(b.nom || `participant ${i + 1}`)}">Retirer</button></li>`).join("");
  $("r-personnes-titre").textContent = `Voir ${n > 1 ? `les ${n} bilans` : "le bilan"} un par un`;
}
const bilanDit = (r) => !r.lus && !r.illisibles ? "Aucun bilan dans ce texte. Un bilan est un lien qui contient « #bilan= » : demandez au participant de le recopier en entier."
  : [r.nouveaux ? `${n2(r.nouveaux, "bilan ajouté", "bilans ajoutés")}.` : "Déjà dans la liste.", r.illisibles ? `${n2(r.illisibles, "lien est coupé", "liens sont coupés")} : demandez-le à nouveau.` : "", r.ecrit ? "" : "Ce navigateur refuse l'enregistrement : gardez cette page ouverte."].filter(Boolean).join(" ");
$("r-form").addEventListener("submit", async (e) => {
  e.preventDefault(); const r = await ajouter($("r-texte").value); $("r-aide").textContent = bilanDit(r); if (r.nouveaux) $("r-texte").value = "";
});
$("r-personnes").addEventListener("click", async (e) => { const b = e.target.closest("[data-retirer]"); if (!b) return; codes = codes.filter((c) => c !== b.dataset.retirer); garder(codes); await afficher(); $("r-aide").textContent = "Bilan retiré."; ($("r-personnes").querySelector("button") || $("r-texte")).focus({ preventScroll: true }); });
let sur = 0;
$("r-effacer").addEventListener("click", async (e) => {
  // Deux clics : effacer un groupe entier ne se rattrape pas.
  if (!sur) { e.target.textContent = "Confirmer l'effacement"; sur = setTimeout(() => { sur = 0; $("r-effacer").textContent = "Tout effacer"; }, 4000); return; }
  clearTimeout(sur); sur = 0; e.target.textContent = "Tout effacer"; codes = []; try { localStorage.removeItem(CLE); } catch {} await afficher(); $("r-aide").textContent = "Tous les bilans sont effacés de ce navigateur."; $("r-texte").focus({ preventScroll: true });
});
$("r-imprimer").addEventListener("click", () => window.print());
$("r-csv").addEventListener("click", () => {
  if (!groupe) return;
  // Un prénom ou une demande qui commence par = + - @ serait lu comme une formule par un tableur : on l'en empêche.
  const c = (v) => { const t = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(t) ? "'" : "") + t.replace(/"/g, '""')}"`; };
  const lignes = [["Demande", "Niveau", "Absent", "En partie", "Présent", "À confirmer"], ...groupe.lignes.map((l) => [l.texte, NIVEAU[l.niveau], l.absente, l.partielle, l.presente, l.confirmer])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lignes.map((l) => l.map(c).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = "bilan-du-groupe.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
// Une autre fenêtre du même navigateur a reçu un bilan : cette liste suit.
addEventListener("storage", (e) => { if (e.key === CLE) { codes = charger(); afficher(); } });

/* ---------- un relevé d'exemple : douze personnes fictives, mesurées par le même moteur ---------- */
// Le CV d'exemple « vente », auquel il manque chaque fois d'autres lignes. Rien n'est enregistré.
async function montrerExemple() {
  const d = domaine("vente"), p = profilCible(d.offre), lignes = d.cv.split("\n"), tous = [];
  for (let k = 0; k < 12; k++) {
    const cv = lignes.filter((l, i) => i < 2 || !l.trim() || (i * 7 + k * 5) % 12 >= (k % 5) + 3).join("\n");
    tous.push({ ...await lireBilan(await bilan("", p.intitule, ecart(p, cv))), code: "" });
  }
  await afficher(tous);
}
$("r-exemple").addEventListener("click", async () => { await montrerExemple(); $("r-aide").textContent = ""; versLe($("r-resultat")); });
$("r-fermer").addEventListener("click", async () => { await afficher(); $("r-texte").focus({ preventScroll: true }); $("rassembler").scrollIntoView({ block: "start" }); });

/* ---------- arrivée par un lien de bilan ---------- */
async function arrivee() {
  const recu = location.hash.startsWith("#bilan=") ? location.hash : "";
  if (location.hash === "#exemple") { await montrerExemple(); $("rassembler").scrollIntoView({ block: "start" }); return; }
  if (!recu) { await afficher(); return; }
  history.replaceState(null, "", location.pathname + location.search);
  const r = await ajouter(recu); $("r-aide").textContent = codesBilan(recu).length ? bilanDit(r) : "Ce lien de bilan est coupé : demandez-le à nouveau.";
  $("rassembler").scrollIntoView({ block: "start" });
}
addEventListener("hashchange", () => { if (location.hash.startsWith("#bilan=")) arrivee(); });
arrivee();
