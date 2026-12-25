// JusteCV : comparer plusieurs offres avec un seul CV. Tout est calculé et gardé dans cet onglet.
import { mesurerOffre, classer, coudeACoude, manquesCommuns, VERDICTS, MAX_OFFRES, MAX_TEXTE } from "./moteur/comparer.mjs";
import { ajouter, lienSur } from "./moteur/suivi.mjs";
import { lireFichierCv, nbMots } from "./moteur/lire-fichier.mjs";
import { DOMAINES } from "./moteur/exemples.mjs";
import { SITUATIONS } from "./moteur/situations.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, CLE = "juste.comparer", ATELIER = "juste.atelier";
const versLe = (el) => { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); };
const s = (n) => (n > 1 ? "s" : ""), EXEMPLES = [...DOMAINES, ...SITUATIONS], estExemple = (t, k) => EXEMPLES.some((d) => d[k].trim() === String(t || "").trim());
const lireOnglet = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch { return null; } };

let cv = "", offres = [], exemple = false, minuteur;
const mesures = new Map();   // texte de l'offre → mesure, pour le CV du moment
const garder = () => { if (!exemple) try { sessionStorage.setItem(CLE, JSON.stringify({ cv: cv.slice(0, 30000), offres })); } catch {} };
const direCv = (t, erreur = false) => { $("cv-aide").textContent = t; $("cv-aide").classList.toggle("alerte", erreur); if (erreur) $("cv").setAttribute("aria-invalid", "true"); else $("cv").removeAttribute("aria-invalid"); };
const direOffre = (t, erreur = false) => { $("o-aide").textContent = t; $("o-aide").classList.toggle("alerte", erreur); if (erreur) $("o-texte").setAttribute("aria-invalid", "true"); else $("o-texte").removeAttribute("aria-invalid"); };
const cvPret = () => nbMots(cv) >= 20;
const mesure = (o) => { let m = mesures.get(o.texte); if (!m) mesures.set(o.texte, m = mesurerOffre(o.texte, cv)); return m; };

/* ---------- le résultat ---------- */
// Espaces insécables du français : jamais un « : » ou un « % » seul en début de ligne.
const tenir = (t) => t.replace(/ (?=[:;?!»%])/g, "\u00a0").replace(/« /g, "«\u00a0");
const enListe = (l) => l.map((x) => `« ${esc(x)} »`).join(l.length === 2 ? " et " : ", ");
function raison(m) {
  if (m.verdict === "illisible") return "L'annonce contient moins de trois demandes claires : le pourcentage ne serait pas fiable. Vérifiez que la rubrique « Profil » a été copiée.";
  const verrou = m.verrous.length ? `L'annonce exige ${enListe(m.verrous)}, et votre CV ne le montre pas. Si vous l'avez, écrivez-le avec sa date ; sinon, appelez avant de préparer le dossier.${m.detail?.eliminatoires ? " Tant qu'il manque, la mesure est plafonnée à 49 %." : ""}` : "";
  if (m.verdict === "loin") return verrou || "Peu de demandes de l'annonce se lisent dans votre CV. À garder si le poste vous tient à cœur : il faudra expliquer le lien dans la lettre.";
  if (verrou) return verrou;
  const l = m.levier ? ` Le point qui compte le plus : « ${esc(m.levier.texte)} » (+${m.levier.gain} point${s(m.levier.gain)} si c'est vrai et écrit).` : "";
  if (m.presque.length) return `Un critère exigé ne se lit qu'en partie : ${enListe(m.presque)}. Précisez-le d'abord.${l}`;
  return `${m.manques.length ? "Aucun critère exigé ne manque." : "Toutes les demandes se lisent dans votre CV."}${l}`;
}
function carte({ id, o, m }, i) {
  const d = m.detail, ou = [o.entreprise, m.contrat].filter(Boolean).map(esc).join(" · "), titre = esc(m.intitule);
  const compte = d ? `${d.presentes} présente${s(d.presentes)}, ${d.partielles} en partie, ${d.absentes} absente${s(d.absentes)} sur ${d.total} demandes.${m.confirmer ? ` ${m.confirmer} condition${s(m.confirmer)} pratique${s(m.confirmer)} à confirmer.` : ""}${m.fragile ? " Peu de demandes lues : chacune pèse lourd, comparez avec prudence." : ""}` : "";
  const ordre = ["presente", "partielle", "absente"], barre = d ? `<div class="offre-barre" aria-hidden="true">${m.correspondances.filter((c) => !c.horsScore).sort((a, b) => ordre.indexOf(a.statut) - ordre.indexOf(b.statut)).map((c) => `<i data-s="${c.statut}" style="flex:${{ obligatoire: 3, souhaitee: 2, atout: 1 }[c.niveau] || 1}"></i>`).join("")}</div>` : "";
  return `<li id="o-${id}" data-id="${id}" tabindex="-1"><span class="rang" aria-hidden="true">${i + 1}</span><div><h3>${o.lien ? `<a href="${esc(o.lien)}" target="_blank" rel="noopener">${titre}</a>` : titre}</h3>${ou ? `<p class="offre-ou">${ou}</p>` : ""}</div><span class="offre-score">${m.score === null ? "" : `${m.score} %`}</span>
    <div class="offre-corps"><p><span class="verdict" data-v="${m.verdict}">${VERDICTS[m.verdict]}</span></p>${barre}${m.alertes.length ? `<p class="offre-alerte"><b>À vérifier avant tout :</b> ${m.alertes.map((a) => esc(a.toLowerCase())).join(", ")}. Ouvrez l'offre dans l'atelier pour le détail.</p>` : ""}<p>${raison(m)}</p>${compte ? `<p class="offre-compte">${compte}</p>` : ""}
    ${exemple ? "" : `<div class="offre-actions"><button type="button" class="btn btn-ghost btn-sm" data-geste="atelier">Ouvrir dans l'atelier</button><button type="button" class="lien-geste" data-geste="suivi" aria-label="Ajouter au suivi : ${titre}">Ajouter au suivi</button><button type="button" class="lien-geste" data-geste="retirer" aria-label="Retirer : ${titre}">Retirer</button><span class="small" role="status"></span></div>`}</div></li>`;
}
function phrase(ordre) {
  const [a] = ordre, n = ordre.length;
  if (n === 1) return a.m.score === null ? "Ajoutez une autre offre pour les comparer." : `Première offre mesurée : ${a.m.score} % du profil couvert. Ajoutez-en une autre pour les comparer.`;
  if (coudeACoude(ordre)) return `Les deux premières sont au coude à coude : ${a.m.score} % et ${ordre[1].m.score} %. Commencez par celle qui vous plaît le plus.`;
  if (a.m.verdict === "bonne") return `${a.m.score} % du profil couvert, sans critère exigé manquant : c'est là que votre CV part avec le plus d'avance.`;
  if (a.m.verdict === "renforcer") return "Aucune n'est prête telle quelle. Celle-ci demande le moins de travail sur votre CV.";
  if (a.m.verdict === "verrou") return "Toutes demandent un critère que votre CV ne montre pas. Vérifiez d'abord ce point.";
  return "Ces offres sont loin de ce que votre CV montre aujourd'hui. Essayez des annonces plus proches de votre parcours, ou complétez le CV.";
}
function rendre() {
  const pret = cvPret() && offres.length > 0;
  $("resultat").hidden = !pret; $("exemple").hidden = exemple || offres.length > 0 || !!cv.trim();
  $("fictif").hidden = $("fermer").hidden = !exemple; $("autre").hidden = $("effacer").hidden = exemple; $("saisie").hidden = exemple;
  if (!pret) return;
  const ordre = classer(offres.map((o) => ({ id: o.id, o, m: mesure(o) })));
  $("t-resultat").textContent = ordre.length === 1 ? ordre[0].m.intitule : tenir(`Commencez par : ${ordre[0].m.intitule}`);
  $("phrase").textContent = tenir(phrase(ordre));
  $("liste").innerHTML = tenir(ordre.map(carte).join(""));
  const communs = manquesCommuns(ordre);
  $("communs").hidden = !communs.length;
  $("communs-liste").innerHTML = communs.map((g) => `<li><span>${esc(g.texte)}${g.enPartie ? " (déjà en partie)" : ""}</span><b>${g.exige ? "exigé, " : ""}${g.offres.length} offres sur ${ordre.length}</b></li>`).join("");
  $("autre").disabled = offres.length >= MAX_OFFRES;
}

/* ---------- le CV ---------- */
function poserCv(t) { cv = t; mesures.clear(); garder(); rendre(); }
function etatCv() {
  if (!cv.trim()) direCv("PDF, Word ou texte. Le fichier est lu sur votre appareil.");
  else if (!cvPret()) direCv("Il manque du texte : collez le CV entier.");
  else direCv(offres.length ? `CV lu (${nbMots(cv)} mots). L'ordre est à jour.` : `CV lu (${nbMots(cv)} mots). Ajoutez une première offre.`);
}
$("cv").addEventListener("input", () => { clearTimeout(minuteur); minuteur = setTimeout(() => { $("cv-note").textContent = "Le même pour toutes les offres."; poserCv($("cv").value); etatCv(); }, 450); });
$("fichier").addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
  direCv("Lecture du fichier…");
  try { const t = await lireFichierCv(f); $("cv").value = t; $("cv-note").textContent = "Le même pour toutes les offres."; poserCv(t); etatCv(); }
  catch (err) { direCv(err.message, true); }
});

/* ---------- les offres ---------- */
$("o-texte").addEventListener("input", () => { if ($("o-texte").hasAttribute("aria-invalid")) direOffre(""); });
$("o-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const texte = $("o-texte").value.trim().slice(0, MAX_TEXTE), lien = $("o-lien").value.trim();
  if (offres.length >= MAX_OFFRES) { direOffre(`Huit offres au plus. Retirez-en une pour en ajouter une autre.`, true); return; }
  if (texte.replace(/\s/g, "").length < 80) { direOffre(texte ? "Il manque du texte : collez l'annonce entière, rubrique « Profil » comprise." : "Collez d'abord le texte d'une offre.", true); $("o-texte").focus(); return; }
  if (offres.some((o) => o.texte === texte)) { direOffre("Cette offre est déjà dans la comparaison.", true); $("o-texte").focus(); return; }
  if (lien && !lienSur(lien)) { direOffre("Le lien doit commencer par https:// ou http://."); $("o-lien").focus(); return; }
  const o = { id: Math.random().toString(36).slice(2, 10), texte, entreprise: $("o-entreprise").value.trim().slice(0, 120), lien: lienSur(lien) };
  offres.push(o); e.target.reset(); garder(); rendre();
  if (!cvPret()) { direOffre(`Offre gardée (${offres.length} sur ${MAX_OFFRES}). Il manque votre CV pour les classer.`); $("cv").focus(); return; }
  const m = mesure(o); etatCv();
  direOffre(`Ajoutée : ${m.intitule}${m.score === null ? "" : `, ${m.score} %`}. ${offres.length > 1 ? "Le classement est plus bas." : "Collez la suivante."}`);
  // Dès deux offres, le classement est ce que la personne attend ; avant, elle en a encore une à coller.
  if (offres.length > 1) versLe($("resultat")); else $("o-texte").focus();
});
$("autre").addEventListener("click", () => { $("o-texte").focus({ preventScroll: true }); $("o-form").closest("section").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); });
$("effacer").addEventListener("click", () => {
  if (!confirm("Effacer le CV et les offres de cette page ?")) return;
  offres = []; $("cv").value = ""; $("o-form").reset(); poserCv(""); try { sessionStorage.removeItem(CLE); } catch {}
  etatCv(); direOffre(""); $("cv").focus();
});
$("liste").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-geste]"); if (!b) return;
  const li = b.closest("li"), o = offres.find((x) => x.id === li.dataset.id); if (!o) return;
  const m = mesure(o), dit = li.querySelector("[role=status]");
  if (b.dataset.geste === "retirer") {
    const suivant = (li.nextElementSibling || li.previousElementSibling)?.dataset.id;
    offres = offres.filter((x) => x !== o); garder(); rendre(); direOffre(`Offre retirée : ${m.intitule}.`); etatCv();
    (suivant ? $("o-" + suivant) : $("o-texte")).focus({ preventScroll: !!suivant }); return;
  }
  if (b.dataset.geste === "suivi") {
    let r = null; const aFaire = m.manques.slice(0, 3).map((c) => c.texte.replace(/[\s.;]+$/, "")).join(" ; ");
    try { r = ajouter(localStorage, { poste: m.intitule, entreprise: o.entreprise, lien: o.lien, notes: `${m.score === null ? "" : `Profil couvert à ${m.score} %. `}${aFaire ? `À travailler : ${aFaire}` : ""}`.trim() }); } catch {}
    dit.innerHTML = r ? `${r.deja ? "Déjà dans votre suivi." : "Ajoutée au suivi, à envoyer."} <a href="suivi.html#c-${esc(r.id)}">Voir la ligne</a>` : "Impossible d'enregistrer : le stockage du navigateur est bloqué ou plein.";
    return;
  }
  // L'atelier n'a qu'un brouillon : on ne remplace jamais un texte personnel sans le demander.
  const d = lireOnglet(ATELIER) || {}, autreOffre = d.offre?.trim() && !estExemple(d.offre, "offre") && !offres.some((x) => x.texte === d.offre.trim()), autreCv = d.cv?.trim() && !estExemple(d.cv, "cv") && d.cv.trim() !== cv.trim();
  if ((autreOffre || autreCv) && !confirm(`L'atelier contient déjà ${autreOffre && autreCv ? "une autre offre et un autre CV" : autreOffre ? "une autre offre" : "un autre CV"}. Remplacer par ceux d'ici ?`)) return;
  try { sessionStorage.setItem(ATELIER, JSON.stringify({ offre: o.texte, cv: cv.slice(0, 30000) })); } catch { dit.textContent = "Impossible d'ouvrir l'atelier : le stockage du navigateur est bloqué."; return; }
  location.href = "atelier.html?suite=1";
});

/* ---------- l'exemple : une personne et quatre offres fictives, jamais mêlées aux vraies ---------- */
const vrai = { cv: "", offres: [] };
$("exemple").addEventListener("click", () => {
  vrai.cv = cv; vrai.offres = offres; exemple = true; mesures.clear();
  cv = DOMAINES.find((d) => d.id === "administratif").cv;
  offres = ["vente", "reconversion", "banque", "administratif"].map((id) => ({ id: `ex-${id}`, texte: EXEMPLES.find((d) => d.id === id).offre, entreprise: "", lien: "" }));
  rendre(); versLe($("resultat"));
});
$("fermer").addEventListener("click", () => { exemple = false; cv = vrai.cv; offres = vrai.offres; mesures.clear(); rendre(); versLe($("t-cv").closest("section")); $("cv").focus({ preventScroll: true }); });

/* ---------- reprise : ce que l'onglet a gardé, ou le brouillon de l'atelier ---------- */
{
  const b = lireOnglet(CLE), a = lireOnglet(ATELIER);
  if (b && typeof b.cv === "string" && Array.isArray(b.offres)) {
    cv = b.cv; offres = b.offres.filter((o) => o && typeof o.texte === "string" && typeof o.id === "string" && /^[a-z0-9]{1,12}$/.test(o.id)).slice(0, MAX_OFFRES).map((o) => ({ id: o.id, texte: o.texte.slice(0, MAX_TEXTE), entreprise: String(o.entreprise || "").slice(0, 120), lien: lienSur(o.lien) }));
  }
  if (!cv.trim() && a?.cv?.trim() && !EXEMPLES.some((d) => a.cv.includes(d.cv.split("\n")[0]))) { cv = a.cv; $("cv-note").textContent = "Repris de l'atelier. Vous pouvez le changer ici."; }
  if (!offres.length && a?.offre?.trim() && !estExemple(a.offre, "offre") && nbMots(a.offre) >= 20) { $("o-texte").value = a.offre; direOffre("L'offre ouverte dans l'atelier est déjà collée : ajoutez-la, puis collez les suivantes."); }
  $("cv").value = cv; if (cv.trim()) etatCv(); rendre();
}
