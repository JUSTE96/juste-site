// JusteCV : comparer plusieurs offres avec un seul CV. Tout est calculé et gardé dans cet onglet.
import { mesurerOffre, classer, coudeACoude, manquesCommuns, cleDe, VERDICTS, MAX_OFFRES, MAX_TEXTE } from "./moteur/comparer.mjs?v=3";
import { ajouterOffre, suivie, empreinte, lienSur, STATUTS } from "./moteur/suivi.mjs?v=4";
import { lireAdresse, lireLien, nomDuSite } from "./moteur/liens-offres.mjs";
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
// Les réponses de la personne aux critères exigés que son CV ne cite pas : « non » (clés), et les lignes écrites après un « oui ».
let non = [], dits = [], ouverte = null, brouillon = { texte: "", entreprise: "", lien: "" };
const mesures = new Map();   // texte de l'offre → mesure, pour le CV du moment
const garder = () => {
  if (exemple) return;
  // Rien d'écrit : rien à garder.
  try { if (cv.trim() || offres.length || Object.values(brouillon).some((x) => x.trim())) sessionStorage.setItem(CLE, JSON.stringify({ cv: cv.slice(0, 30000), offres, non, dits, brouillon })); else sessionStorage.removeItem(CLE); } catch {}
};
const direCv = (t, erreur = false) => { $("cv-aide").textContent = t; $("cv-aide").classList.toggle("alerte", erreur); if (erreur) $("cv").setAttribute("aria-invalid", "true"); else $("cv").removeAttribute("aria-invalid"); };
const direOffre = (t, erreur = false) => { $("o-aide").textContent = t; $("o-aide").classList.toggle("alerte", erreur); if (erreur) $("o-texte").setAttribute("aria-invalid", "true"); else $("o-texte").removeAttribute("aria-invalid"); };
const cvPret = () => nbMots(cv) >= 20;
const mesure = (o) => { let m = mesures.get(o.texte); if (!m) mesures.set(o.texte, m = mesurerOffre(o.texte, cv, exemple ? [] : non)); return m; };

/* ---------- le résultat ---------- */
// Espaces insécables du français : jamais un « : » ou un « % » seul en début de ligne.
const enTexte = (l) => l.map((x) => `« ${x} »`).join(l.length === 2 ? " et " : ", ");
const tenir = (t) => t.replace(/ (?=[:;?!»%])/g, "\u00a0").replace(/« /g, "«\u00a0");
const enListe = (l) => l.map((x) => `« ${esc(x)} »`).join(l.length === 2 ? " et " : ", ");
// Tant qu'une question est ouverte, un seul pourcentage serait une réponse à la place de la personne.
const taux = (m) => (m.score === null ? "" : m.potentiel !== m.score ? `${m.score} à ${m.potentiel} %` : `${m.score} %`);
const POURQUOI = {
  reponse: (v) => `Vous avez répondu non à ce critère exigé : « ${esc(v.texte)} ».`,
  nie: (v) => `Votre CV dit non sur ce critère exigé : « ${esc(v.texte)} ».`,
  encours: (v) => `Votre CV dit que ce critère exigé est en cours, pas encore obtenu : « ${esc(v.texte)} ».`,
  note: (v) => `${esc(v.note).replace(/\.$/, "")} (critère exigé : « ${esc(v.texte)} »).`,
};
function raison(m) {
  if (m.verdict === "illisible") return "L'annonce contient moins de trois demandes claires : le pourcentage ne serait pas fiable. Vérifiez que la rubrique « Profil » a été copiée.";
  const verrou = m.verrous.length ? `${m.verrous.map((v) => POURQUOI[v.pourquoi](v)).join(" ")} Demandez à l'employeur si c'est bloquant avant de préparer le dossier.${m.detail?.eliminatoires ? " La mesure est plafonnée à 49 %." : ""}` : "";
  if (m.verdict === "loin") return `${verrou || "Peu de demandes de l'annonce se lisent dans votre CV."} À garder si le poste vous tient à cœur : il faudra expliquer le lien dans la lettre.`;
  if (verrou) return verrou;
  const l = m.levier ? ` Le point qui compte le plus : « ${esc(m.levier.texte)} » (+${m.levier.gain} point${s(m.levier.gain)} si c'est vrai et écrit).` : "";
  if (m.questions.length) return `En attendant votre réponse, cette offre est classée après celles qui sont prêtes : ${m.potentiel} % si vous ${m.questions.length > 1 ? "avez tout" : "l'avez"}, ${m.score} % sinon.${l}`;
  if (m.presque.length) return `Un critère exigé ne se lit qu'en partie : ${enListe(m.presque)}. Précisez-le d'abord.${l}`;
  return `${m.manques.length ? "Aucun critère exigé ne manque." : "Toutes les demandes se lisent dans votre CV."}${l}`;
}
/** La question posée quand l'annonce exige un titre dont le CV ne parle pas. Le « oui » s'écrit dans le CV, avec les mots de la personne. */
function question(id, q, k) {
  const n = `${id}-${k}`, quoi = esc(q.texte);
  if (ouverte && ouverte.id === id && ouverte.cle === q.cle) return `<form class="question" data-cle="${esc(q.cle)}" aria-labelledby="q-${n}"><p id="q-${n}"><b>C'est noté pour « ${quoi} ».</b> Écrivez la ligne telle que vous voulez la lire dans votre CV, avec l'intitulé exact et l'année.</p>
      <label for="l-${n}">La ligne à ajouter</label><input id="l-${n}" name="ligne" maxlength="160" value="${esc(ouverte.texte)}" autocomplete="off"><div class="offre-actions"><button type="submit" class="btn btn-primary btn-sm" data-geste="ecrire">L'écrire dans mon CV</button><button type="button" class="lien-geste" data-geste="renoncer">Annuler</button></div></form>`;
  return `<div class="question" role="group" data-cle="${esc(q.cle)}" aria-labelledby="q-${n}"><p id="q-${n}"><b>L'annonce exige : « ${quoi} ». L'avez-vous ?</b> Votre CV n'en parle pas. Ce silence ne compte pas comme un non.</p>
      ${exemple ? "" : `<div class="offre-actions"><button type="button" class="btn btn-ghost btn-sm" data-geste="oui" aria-label="Oui, je l'ai : ${quoi}">Oui, je l'ai</button><button type="button" class="btn btn-ghost btn-sm" data-geste="non" aria-label="Non, pas aujourd'hui : ${quoi}">Non, pas aujourd'hui</button></div>`}</div>`;
}
/** Deux annonces au même titre et sans entreprise pour les distinguer : on rappelle leur ordre d'ajout. */
const repere = (o, m) => (!exemple && offres.some((x) => x !== o && mesure(x).intitule === m.intitule && x.entreprise === o.entreprise) ? `offre n° ${offres.indexOf(o) + 1}` : "");
const titreDe = ({ o, m }) => [m.intitule, o.entreprise || repere(o, m)].filter(Boolean).join(", ");
/** Ce que la personne a déjà répondu pour cette offre, avec de quoi revenir dessus. */
function reponses(m) {
  if (exemple) return "";
  const oui = m.correspondances.filter((c) => c.eliminatoire && c.statut !== "absente").map((c) => dits.find((d) => d.cle === cleDe(c.texte) && cv.split("\n").includes(d.ligne))).filter(Boolean);
  return oui.map((d) => `<p class="offre-reponse" data-cle="${esc(d.cle)}">Vous avez répondu oui : « ${esc(d.ligne)} » est écrit dans votre CV. <button type="button" class="lien-geste" data-geste="dedire" aria-label="Corriger ma réponse : ${esc(d.ligne)}">Corriger</button></p>`).join("")
    + m.verrous.map((v) => `<p class="offre-reponse" data-cle="${esc(v.cle)}">${v.pourquoi === "reponse" ? `<button type="button" class="lien-geste" data-geste="dedire" aria-label="Changer ma réponse : ${esc(v.texte)}">Changer ma réponse</button>` : `<button type="button" class="lien-geste" data-geste="corriger" aria-label="Corriger mon CV : ${esc(v.texte)}">Corriger mon CV</button>`}</p>`).join("");
}
function carte({ id, o, m }, i) {
  const d = m.detail, ou = [o.entreprise, m.contrat, repere(o, m)].filter(Boolean).map(esc).join(" · "), titre = esc(m.intitule);
  const restent = d ? d.absentes - m.questions.length : 0;
  const compte = d ? `Sur ${d.total} demandes : ${[`${d.presentes} présente${s(d.presentes)}`, d.partielles && `${d.partielles} en partie`, m.questions.length && `${m.questions.length} à confirmer`, restent && `${restent} que votre CV ne montre pas`].filter(Boolean).join(", ")}.${m.confirmer ? ` ${m.confirmer} condition${s(m.confirmer)} pratique${s(m.confirmer)} à vérifier avec l'employeur.` : ""}${m.fragile ? " Peu de demandes lues : chacune pèse lourd, comparez avec prudence." : ""}${m.classement > m.potentiel ? ` Ce qui est seulement apprécié ou souhaité ne fait pas reculer l'offre : pour l'ordre, elle compte comme ${m.classement} %.` : ""}` : "";
  const attend = new Set(m.questions.map((q) => q.cle)), dansSuivi = exemple ? null : suivie(localStorageSur(), sessionStorageSur(), o.texte, ligneSuivi(o, m));
  const ordre = ["presente", "partielle", "absente"], barre = d ? `<div class="offre-barre" aria-hidden="true">${m.correspondances.filter((c) => !c.horsScore).sort((a, b) => ordre.indexOf(a.statut) - ordre.indexOf(b.statut)).map((c) => `<i data-s="${c.statut === "absente" && c.eliminatoire && attend.has(cleDe(c.texte)) ? "question" : c.statut}" style="flex:${{ obligatoire: 3, souhaitee: 2, atout: 1 }[c.niveau] || 1}"></i>`).join("")}</div>` : "";
  return `<li id="o-${id}" data-id="${id}" tabindex="-1"><span class="rang" aria-hidden="true">${i + 1}</span><div><h3>${o.lien ? `<a href="${esc(o.lien)}" target="_blank" rel="noopener">${titre}</a>` : titre}</h3>${ou ? `<p class="offre-ou">${ou}</p>` : ""}</div><span class="offre-score"${m.potentiel !== m.score ? " data-plage" : ""}>${taux(m)}</span>
    <div class="offre-corps"><p><span class="verdict" data-v="${m.verdict}">${VERDICTS[m.verdict]}</span></p>${barre}${m.alertes.length ? `<p class="offre-alerte"><b>À vérifier avant tout :</b> ${m.alertes.map((a) => esc(a.toLowerCase())).join(", ")}. Ouvrez l'offre dans l'atelier pour le détail.</p>` : ""}${m.questions.map((q, k) => question(id, q, k)).join("")}<p>${raison(m)}</p>${reponses(m)}${compte ? `<p class="offre-compte">${compte}</p>` : ""}
    ${exemple ? "" : `<div class="offre-actions"><button type="button" class="btn btn-ghost btn-sm" data-geste="atelier">Ouvrir dans l'atelier</button><button type="button" class="lien-geste" data-geste="suivi" aria-label="Ajouter au suivi : ${titre}">Ajouter au suivi</button><button type="button" class="lien-geste" data-geste="retirer" aria-label="Retirer : ${titre}">Retirer</button><span class="small offre-dit" role="status">${dansSuivi ? `Déjà dans votre suivi (${STATUTS[dansSuivi.statut].toLowerCase()}). ${versLigne(dansSuivi.id)}` : ""}</span></div>`}</div></li>`;
}
const versLigne = (id) => `<a href="suivi.html#c-${esc(id)}">Voir la ligne</a>`;
// Un navigateur peut refuser l'accès au stockage : la page doit continuer.
const VIDE = { getItem: () => null, setItem() {} };
const localStorageSur = () => { try { return localStorage; } catch { return VIDE; } }, sessionStorageSur = () => { try { return sessionStorage; } catch { return VIDE; } };
function ligneSuivi(o, m) {
  const deja = new Set([...m.questions, ...m.verrous].map((x) => x.cle)), dire = (t, l) => (l.length ? `${t} : ${l.join(" ; ")}.` : "");
  const notes = [m.score === null ? "" : `Profil couvert à ${taux(m)}.`, dire("À confirmer", m.questions.map((q) => q.texte)), dire("Exigé, pas encore obtenu", m.verrous.map((v) => v.texte)), dire("À travailler", m.manques.filter((c) => !deja.has(cleDe(c.texte))).slice(0, 3).map((c) => c.texte.replace(/[\s.;]+$/, "")))];
  return { poste: m.intitule, entreprise: o.entreprise, lien: o.lien, notes: notes.filter(Boolean).join(" ") };
}
function phrase(ordre) {
  const [a] = ordre, n = ordre.length, attendent = ordre.slice(1).filter((x) => x.m.questions.length && x.m.verdict === "confirmer").length;
  const suite = attendent ? (attendent > 1 ? ` ${attendent} offres attendent votre réponse et peuvent remonter.` : " Une offre attend votre réponse et peut remonter.") : "";
  if (n === 1) return a.m.score === null ? "Ajoutez une autre offre pour les comparer." : `Première offre mesurée : ${taux(a.m)} du profil couvert. ${a.m.questions.length ? "Répondez à la question, ou ajoutez une autre offre." : "Ajoutez-en une autre pour les comparer."}`;
  if (a.m.verdict === "confirmer") return `Elle passe devant si vous avez ce qu'elle exige : ${enTexte(a.m.questions.map((q) => q.texte))}. Répondez ci-dessous, l'ordre suivra.`;
  if (coudeACoude(ordre)) return `Les deux premières sont au coude à coude${Math.abs(a.m.score - ordre[1].m.score) <= 5 ? ` : ${a.m.score} % et ${ordre[1].m.score} %` : ", une fois mis de côté ce qui est seulement apprécié"}. Commencez par celle qui vous plaît le plus.${suite}`;
  if (a.m.verdict === "bonne") return `${a.m.score} % du profil couvert, sans critère exigé manquant : c'est là que votre CV part avec le plus d'avance.${suite}`;
  if (a.m.verdict === "renforcer") return `Aucune n'est prête telle quelle. Celle-ci demande le moins de travail sur votre CV.${suite}`;
  if (a.m.verdict === "verrou") return "Aucune autre n'est mieux placée, mais il vous manque un critère exigé. Demandez d'abord à l'employeur s'il est bloquant.";
  return "Ces offres sont loin de ce que votre CV montre aujourd'hui. Essayez des annonces plus proches de votre parcours, ou complétez le CV.";
}
function rendre() {
  const pret = cvPret() && offres.length > 0;
  $("resultat").hidden = !pret; $("exemple").hidden = exemple || offres.length > 0 || !!cv.trim();
  $("fictif").hidden = $("fermer").hidden = !exemple; $("autre").hidden = $("effacer").hidden = exemple; $("saisie").hidden = exemple;
  if (!pret) return;
  const actif = document.activeElement?.closest?.("#liste") ? { li: document.activeElement.closest("li").id, geste: document.activeElement.dataset.geste, cle: document.activeElement.closest("[data-cle]")?.dataset.cle } : null;
  const ordre = classer(offres.map((o) => ({ id: o.id, o, m: mesure(o) })));
  $("t-resultat").textContent = ordre.length === 1 ? titreDe(ordre[0]) : tenir(`${{ confirmer: "À confirmer d'abord", verrou: "À vérifier d'abord" }[ordre[0].m.verdict] || "Commencez par"} : ${titreDe(ordre[0])}`);
  $("phrase").textContent = tenir(phrase(ordre));
  $("liste").innerHTML = tenir(ordre.map(carte).join(""));
  // La liste vient d'être réécrite : le curseur reste là où la personne l'avait mis.
  if (actif) { const li = $(actif.li), meme = li && [...li.querySelectorAll("[data-geste]")].find((b) => b.dataset.geste === actif.geste && b.closest("[data-cle]")?.dataset.cle === actif.cle); (meme || li)?.focus({ preventScroll: true }); }
  const communs = manquesCommuns(ordre);
  $("communs").hidden = !communs.length;
  $("communs-liste").innerHTML = communs.map((g) => `<li><span>${esc(g.texte)}${g.enPartie ? " (déjà en partie)" : ""}</span><b>${g.offres.length} offres sur ${ordre.length}${g.exige ? (g.exige === g.offres.length ? ", exigé partout" : `, exigé dans ${g.exige === 1 ? "une" : g.exige}`) : ""}</b></li>`).join("");
  $("autre").disabled = offres.length >= MAX_OFFRES;
}

/* ---------- le CV ---------- */
function poserCv(t) {
  // Un autre nom en tête : c'est le CV de quelqu'un d'autre, les réponses ne le concernent pas.
  const nom = (x) => x.split("\n").map((l) => l.trim()).find(Boolean) || "";
  if (cv.trim() && t.trim() && nom(cv) !== nom(t)) { non = []; dits = []; ouverte = null; }
  cv = t; mesures.clear(); garder(); rendre();
}
/** Ce qui vient d'être tapé compte tout de suite : avant d'ajouter une offre, d'ouvrir l'atelier ou de quitter la page. */
function suivreCv() { clearTimeout(minuteur); if (exemple || $("cv").value === cv) return; $("cv-note").textContent = "Le même pour toutes les offres."; poserCv($("cv").value); etatCv(); }
function etatCv() {
  if (!cv.trim()) direCv("PDF, Word ou texte. Le fichier est lu sur votre appareil.");
  else if (!cvPret()) direCv("Il manque du texte : collez le CV entier.");
  else direCv(offres.length ? `CV lu (${nbMots(cv)} mots). L'ordre est à jour.` : `CV lu (${nbMots(cv)} mots). Ajoutez une première offre.`);
}
$("cv").addEventListener("input", () => { clearTimeout(minuteur); minuteur = setTimeout(suivreCv, 450); });
$("cv").addEventListener("change", suivreCv);
$("fichier").addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
  direCv("Lecture du fichier…");
  try { const t = await lireFichierCv(f); $("cv").value = t; $("cv-note").textContent = "Le même pour toutes les offres."; non = []; dits = []; ouverte = null; poserCv(t); etatCv(); }
  catch (err) { direCv(err.message, true); }
});

/* ---------- les réponses : écrites dans le CV, ou retenues comme un « non » ---------- */
const RUBRIQUE = "Permis, diplômes et certificats";
function ecrireLigne(t, ligne) {
  const l = t.replace(/\s+$/, "").split("\n"), i = l.indexOf(RUBRIQUE);
  if (i >= 0) l.splice(i + 1, 0, ligne); else l.push("", RUBRIQUE, ligne);
  return l.join("\n") + "\n";
}
function oterLigne(t, ligne) {
  const l = t.split("\n"), i = l.lastIndexOf(ligne); if (i >= 0) l.splice(i, 1);
  const k = l.indexOf(RUBRIQUE); if (k >= 0 && !l.slice(k + 1).some((x) => x.trim())) l.splice(l[k - 1] === "" ? k - 1 : k);
  return l.join("\n").replace(/\s+$/, "") + "\n";
}
/** Après une réponse, l'offre peut changer de place : on la suit, et on dit ce qui s'est passé. */
function revenirSur(id, texte) {
  const li = $("o-" + id); if (!li) return;
  li.querySelector(".offre-dit").textContent = texte; li.focus({ preventScroll: true }); li.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "nearest" });
}
const autresOffres = (cle, id) => offres.filter((x) => x.id !== id && mesure(x).correspondances.some((c) => c.eliminatoire && cleDe(c.texte) === cle)).length;
const aussi = (n) => (n ? ` La réponse vaut aussi pour ${n > 1 ? `${n} autres offres` : "une autre offre"}.` : "");
function repondre(geste, o, cle, li) {
  const q = mesure(o).questions.find((x) => x.cle === cle);
  if (geste === "oui") { ouverte = { id: o.id, cle, texte: q.ligne }; rendre(); const c = $("o-" + o.id).querySelector('[name="ligne"]'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); return; }
  if (geste === "renoncer") { ouverte = null; rendre(); [...$("o-" + o.id).querySelectorAll('[data-geste="oui"]')].find((b) => b.closest("[data-cle]").dataset.cle === cle)?.focus({ preventScroll: true }); return; }
  if (geste === "non") { non = [...new Set([...non, cle])]; mesures.clear(); garder(); rendre(); revenirSur(o.id, `Réponse notée. L'ordre est à jour.${aussi(autresOffres(cle, o.id))}`); return; }
  if (geste === "ecrire") {
    const champ = li.querySelector('[name="ligne"]'), ligne = champ.value.replace(/\s+/g, " ").trim(); if (!ligne) { li.querySelector(".offre-dit").textContent = "Écrivez d'abord la ligne à ajouter."; champ.focus(); return; }
    ouverte = null; non = non.filter((x) => x !== cle); dits = [...dits.filter((d) => d.cle !== cle), { cle, ligne }];
    const t = ecrireLigne(cv, ligne); $("cv").value = t; poserCv(t); direCv(`Ligne ajoutée à la fin de votre CV : « ${ligne} ».`);
    revenirSur(o.id, mesure(o).questions.some((x) => x.cle === cle) ? `« ${ligne} » est dans votre CV, mais l'outil n'y retrouve pas la demande. La question reste ouverte : reprenez l'intitulé exact de l'annonce.` : `Écrit dans votre CV. L'ordre est à jour.${aussi(autresOffres(cle, o.id))}`); return;
  }
  if (geste === "dedire") {
    const d = dits.find((x) => x.cle === cle); non = non.filter((x) => x !== cle); dits = dits.filter((x) => x.cle !== cle);
    if (d) { const t = oterLigne(cv, d.ligne); $("cv").value = t; poserCv(t); direCv(`Ligne retirée de votre CV : « ${d.ligne} ».`); } else { mesures.clear(); garder(); rendre(); }
    revenirSur(o.id, "Réponse effacée. La question est de nouveau ouverte."); return;
  }
  if (geste === "corriger") { $("cv").focus({ preventScroll: true }); $("t-cv").closest("section").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); }
}
$("liste").addEventListener("submit", (e) => { e.preventDefault(); const li = e.target.closest("li"), o = offres.find((x) => x.id === li.dataset.id); if (o) repondre("ecrire", o, e.target.dataset.cle, li); });
$("liste").addEventListener("input", (e) => { if (e.target.name === "ligne" && ouverte) ouverte.texte = e.target.value; });

/* ---------- les offres ---------- */
const CHAMPS = { texte: "o-texte", entreprise: "o-entreprise", lien: "o-lien" };
/** L'offre commencée et pas encore ajoutée se garde aussi : on peut aller voir le suivi et revenir. */
function garderBrouillon() { if (exemple) return; for (const k in CHAMPS) brouillon[k] = $(CHAMPS[k]).value.slice(0, MAX_TEXTE); garder(); }
let attenteBrouillon; $("o-form").addEventListener("input", () => { clearTimeout(attenteBrouillon); attenteBrouillon = setTimeout(garderBrouillon, 400); });
addEventListener("pagehide", () => { suivreCv(); garderBrouillon(); });
$("o-texte").addEventListener("input", (e) => {
  if ($("o-texte").hasAttribute("aria-invalid")) direOffre("");
  if (/^insertFrom(Paste|Drop)/.test(e.inputType || "")) rangerLien();
});
/** Un lien collé avec l'annonce, ou à sa place, va dans son champ. Rend true s'il n'y avait que le lien. */
function rangerLien() {
  const l = lireLien($("o-texte").value); if (!l || (!l.seul && (!l.annonce || $("o-lien").value.trim()))) return false;
  $("o-lien").value = l.url; if (!l.seul) return false;
  $("o-texte").value = ""; direOffre(`Lien gardé (${nomDuSite(l)}). JusteCV ne peut pas lire la page d'un autre site : ouvrez l'offre, copiez son texte, puis collez-le ici.`); return true;
}
$("o-form").addEventListener("submit", (e) => {
  e.preventDefault(); suivreCv(); if (rangerLien()) { $("o-texte").focus(); return; }
  const texte = $("o-texte").value.trim().slice(0, MAX_TEXTE), lien = $("o-lien").value.trim();
  if (offres.length >= MAX_OFFRES) { direOffre(`Huit offres au plus. Retirez-en une pour en ajouter une autre.`, true); return; }
  if (texte.replace(/\s/g, "").length < 80) { direOffre(texte ? "Il manque du texte : collez l'annonce entière, rubrique « Profil » comprise." : "Collez d'abord le texte d'une offre.", true); $("o-texte").focus(); return; }
  if (offres.some((o) => empreinte(o.texte) === empreinte(texte))) { direOffre("Cette offre est déjà dans la comparaison.", true); $("o-texte").focus(); return; }
  if (lien && !lienSur(lien)) { direOffre("Le lien doit commencer par https:// ou http://."); $("o-lien").focus(); return; }
  const o = { id: Math.random().toString(36).slice(2, 10), texte, entreprise: $("o-entreprise").value.trim().slice(0, 120), lien: lireAdresse(lien)?.url || lienSur(lien) };
  offres.push(o); e.target.reset(); garderBrouillon(); rendre();
  if (!cvPret()) { direOffre(`Offre gardée (${offres.length} sur ${MAX_OFFRES}). Il manque votre CV pour les classer.`); $("cv").focus(); return; }
  const m = mesure(o); etatCv();
  direOffre(`Ajoutée : ${m.intitule}${m.score === null ? "" : `, ${taux(m)}`}. ${offres.length > 1 ? "Le classement est plus bas." : "Collez la suivante."}`);
  // Dès deux offres, le classement est ce que la personne attend ; avant, elle en a encore une à coller.
  if (offres.length > 1) versLe($("resultat")); else $("o-texte").focus();
});
$("autre").addEventListener("click", () => { $("o-texte").focus({ preventScroll: true }); $("o-form").closest("section").scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); });
$("effacer").addEventListener("click", () => {
  if (!confirm("Effacer le CV et les offres de cette page ?")) return;
  offres = []; non = []; dits = []; ouverte = null; brouillon = { texte: "", entreprise: "", lien: "" }; $("cv").value = ""; $("o-form").reset(); poserCv(""); try { sessionStorage.removeItem(CLE); } catch {}
  etatCv(); direOffre(""); $("cv").focus();
});
$("liste").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-geste]"); if (!b || b.type === "submit") return;
  const li = b.closest("li"), o = offres.find((x) => x.id === li.dataset.id); if (!o) return;
  const m = mesure(o), dit = li.querySelector(".offre-dit"), cle = b.closest("[data-cle]")?.dataset.cle;
  if (cle !== undefined) { repondre(b.dataset.geste, o, cle, li); return; }
  if (b.dataset.geste === "retirer") {
    const suivant = (li.nextElementSibling || li.previousElementSibling)?.dataset.id;
    offres = offres.filter((x) => x !== o); garder(); rendre(); direOffre(`Offre retirée : ${m.intitule}.`); etatCv();
    (suivant ? $("o-" + suivant) : $("o-texte")).focus({ preventScroll: !!suivant }); return;
  }
  if (b.dataset.geste === "suivi") {
    let r = null; try { r = ajouterOffre(localStorage, sessionStorageSur(), o.texte, ligneSuivi(o, m)); } catch {}
    dit.innerHTML = r ? `${r.deja ? "Déjà dans votre suivi." : "Ajoutée au suivi, à envoyer."} ${versLigne(r.id)}` : "Impossible d'enregistrer : le stockage du navigateur est bloqué ou plein.";
    return;
  }
  // L'atelier n'a qu'un brouillon : on ne remplace jamais un texte personnel sans le demander.
  const d = lireOnglet(ATELIER) || {}, autreOffre = d.offre?.trim() && !estExemple(d.offre, "offre") && !offres.some((x) => x.texte === d.offre.trim()), autreCv = d.cv?.trim() && !estExemple(d.cv, "cv") && d.cv.trim() !== cv.trim();
  if ((autreOffre || autreCv) && !confirm(`L'atelier contient déjà ${autreOffre && autreCv ? "une autre offre et un autre CV" : autreOffre ? "une autre offre" : "un autre CV"}. Remplacer par ceux d'ici ?`)) return;
  // On relit avant de partir : une écriture refusée ou ignorée laisserait un ancien CV dans l'atelier. Un emoji n'est jamais coupé en deux.
  const fin = cv.length > 30000 && /[\ud800-\udbff]/.test(cv[29999]) ? 29999 : 30000;
  const remis = JSON.stringify({ offre: o.texte, cv: cv.slice(0, fin), annonce: { cle: empreinte(o.texte), entreprise: o.entreprise, lien: o.lien } });
  try { sessionStorage.setItem(ATELIER, remis); } catch {}
  let la = null; try { la = sessionStorage.getItem(ATELIER); } catch {}
  if (la !== remis) { dit.textContent = "L'atelier n'est pas ouvert : ce navigateur a refusé de lui transmettre votre CV. Il est toujours ici. Réessayez, ou collez-le vous-même dans l'atelier."; return; }
  location.href = "atelier.html?suite=1";
});

/* ---------- l'exemple : une personne et quatre offres fictives, jamais mêlées aux vraies ---------- */
const vrai = { cv: "", offres: [] };
$("exemple").addEventListener("click", () => {
  suivreCv(); garderBrouillon(); vrai.cv = cv; vrai.offres = offres; exemple = true; mesures.clear();
  cv = DOMAINES.find((d) => d.id === "administratif").cv;
  offres = ["vente", "reconversion", "banque", "administratif"].map((id) => ({ id: `ex-${id}`, texte: EXEMPLES.find((d) => d.id === id).offre, entreprise: "", lien: "" }));
  rendre(); versLe($("resultat"));
});
$("fermer").addEventListener("click", () => { exemple = false; cv = vrai.cv; offres = vrai.offres; mesures.clear(); rendre(); versLe($("t-cv").closest("section")); $("cv").focus({ preventScroll: true }); });

/* ---------- reprise : ce que l'onglet a gardé, ou le brouillon de l'atelier ---------- */
{
  const b = lireOnglet(CLE), a = lireOnglet(ATELIER);
  if (b && typeof b.cv === "string" && Array.isArray(b.offres)) {
    cv = b.cv; const cle = (x) => typeof x === "string" && x.length < 300; non = Array.isArray(b.non) ? b.non.filter(cle).slice(0, 60) : [];
    dits = Array.isArray(b.dits) ? b.dits.filter((d) => d && cle(d.cle) && cle(d.ligne)).slice(0, 60).map(({ cle, ligne }) => ({ cle, ligne })) : [];
    if (b.brouillon && typeof b.brouillon === "object") for (const k in CHAMPS) brouillon[k] = typeof b.brouillon[k] === "string" ? b.brouillon[k].slice(0, MAX_TEXTE) : "";
    offres = b.offres.filter((o) => o && typeof o.texte === "string" && typeof o.id === "string" && /^[a-z0-9]{1,12}$/.test(o.id)).slice(0, MAX_OFFRES).map((o) => ({ id: o.id, texte: o.texte.slice(0, MAX_TEXTE), entreprise: String(o.entreprise || "").slice(0, 120), lien: lienSur(o.lien) }));
  }
  if (!cv.trim() && a?.cv?.trim() && !EXEMPLES.some((d) => a.cv.includes(d.cv.split("\n")[0]))) { cv = a.cv; $("cv-note").textContent = "Repris de l'atelier. Vous pouvez le changer ici."; }
  for (const k in CHAMPS) $(CHAMPS[k]).value = brouillon[k];
  if (brouillon.texte.trim()) direOffre("Offre commencée, pas encore ajoutée.");
  if (!offres.length && !brouillon.texte.trim() && a?.offre?.trim() && !estExemple(a.offre, "offre") && nbMots(a.offre) >= 20) { $("o-texte").value = a.offre; direOffre("L'offre ouverte dans l'atelier est déjà collée : ajoutez-la, puis collez les suivantes."); }
  $("cv").value = cv; if (cv.trim()) etatCv(); rendre();
  // Retour depuis le suivi : on arrive sur le classement, pas sur les champs.
  if (location.hash === "#resultat" && !$("resultat").hidden) versLe($("resultat"));
}
