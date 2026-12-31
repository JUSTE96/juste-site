// JusteCV : trouver une offre. Des liens directs vers les sites d'emploi, remplis dans le navigateur ; aucune annonce n'est recopiée.
import { recherches, lireLien, lireAdresse, nomDuSite, CONTRATS } from "./moteur/liens-offres.mjs";
import { lireLieu } from "./moteur/lieux.mjs";
import { METIERS } from "./moteur/metiers.mjs";
import { chercherMetier, ficheMetier } from "./moteur/reperes.mjs";
import { nomMetier } from "./moteur/bases.mjs";
import { ajouter } from "./moteur/suivi.mjs?v=4";
import { adresseATransmettre } from "./moteur/partage.mjs";
import { favori } from "./moteur/favori.mjs";
import { recherche, garderRecherche, direLieu, champLieu, montrerOffres, esc } from "./offres.js?v=7";

const $ = (id) => document.getElementById(id);
$("c-metiers").innerHTML = METIERS.map((m) => `<option value="${esc(nomMetier(m))}"></option>`).join("");
$("c-contrat").insertAdjacentHTML("beforeend", Object.entries(CONTRATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(""));

/* ---------- 1. chercher ---------- */
let attente, vu = "";
function liens() {
  const metier = $("c-metier").value.trim(), lieu = $("c-lieu").value, contrat = $("c-contrat").value, l = lireLieu(lieu), sites = recherches({ metier, lieu, contrat });
  $("c-aide").textContent = metier ? direLieu(lieu) : "";
  $("sites").innerHTML = sites.map((s) => {
    const ou = s.reste.includes("le lieu") ? "" : s.zone || l.texte, quoi = [metier, ou, contrat && !s.reste.includes("le contrat") && CONTRATS[contrat], l.distance && !s.officiel && "Télétravail"].filter(Boolean).join(", ");
    return `<li${s.officiel ? ` class="officiel"` : ""}><a class="site" href="${esc(s.url)}" target="_blank" rel="noopener"><b>${esc(s.nom)}</b><span>${esc(quoi)}</span><small>${esc(s.dit)}.${s.reste.length ? ` Sur place, choisissez ${esc(s.reste.join(" et "))}.` : ""}</small></a></li>`;
  }).join("");
  $("sites-note").textContent = sites.length ? "Chaque lien s'ouvre dans un nouvel onglet. Vérifiez les filtres en arrivant. Copiez ensuite l'adresse de l'annonce choisie, et revenez à l'étape 2." : "Écrivez un métier pour remplir les liens.";
  garderRecherche({ metier, lieu, contrat });
  clearTimeout(attente); attente = setTimeout(metierReconnu, 300);
}
/** Le métier est au référentiel : sa fiche, et ses annonces du moment quand la collecte en publie. */
async function metierReconnu() {
  const m = $("c-metier").value.trim().length > 2 ? chercherMetier($("c-metier").value) : null, p = $("c-fiche");
  p.hidden = !m; if (m) p.innerHTML = `Avant de choisir : <a href="metiers/${esc(ficheMetier(m))}.html">ce que les recruteurs demandent pour « ${esc(nomMetier(m))} »</a>.`;
  const code = m?.rome || ""; if (code === vu) return; vu = code;
  const boite = $("direct"); boite.hidden = true; if (!code) return;
  const la = await montrerOffres(boite.querySelector(".offres-liste"), code, "atelier.html", $("c-lieu"));
  if (vu === code) boite.hidden = !la;
}
// Entrée, dans un formulaire sans bouton, ne ferait rien : elle mène au premier lien.
$("chercher").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); liens(); $("sites").querySelector("a")?.focus(); } });
$("chercher").addEventListener("input", liens);

/* ---------- 2. le lien d'une offre ---------- */
let lu = null, posteLu = "";
function lireSaisie() {
  const v = $("l-lien").value; lu = /\s/.test(v.trim()) ? lireLien(v) : lireAdresse(v);
  const a = $("l-ouvrir"), aide = $("l-aide"); a.hidden = !lu; if (lu) a.href = lu.url; else a.removeAttribute("href");
  $("l-etat").textContent = "";
  if (lu?.titre && (!$("l-poste").value || $("l-poste").value === posteLu)) $("l-poste").value = posteLu = lu.titre;
  aide.innerHTML = !v.trim() ? "" : !lu ? (v.trim().length > 2000 ? "Ce lien est trop long pour être gardé. Ouvrez l'annonce, puis copiez l'adresse affichée." : "Ce lien n'est pas complet : il commence par https://") : lu.site && !lu.annonce ? `<b>${esc(nomDuSite(lu))}</b>, page de recherche. Ouvrez l'annonce elle-même pour avoir son lien direct.` : `<b>${esc(nomDuSite(lu))}</b>${lu.annonce ? ", lien direct de l'annonce." : "."}`;
}
$("l-lien").addEventListener("input", lireSaisie);
$("l-lien").addEventListener("change", () => { if (lu) $("l-lien").value = lu.url; });
$("garder").addEventListener("submit", (e) => {
  e.preventDefault(); lireSaisie(); const dire = (t, erreur) => { $("l-etat").textContent = t; $("l-etat").classList.toggle("alerte", !!erreur); };
  if (!lu) { dire("Collez d'abord le lien de l'offre, qui commence par https://", true); $("l-lien").focus(); return; }
  const poste = $("l-poste").value.trim(), entreprise = $("l-entreprise").value.trim();
  if (e.submitter?.value === "garder") {
    if (!poste) { dire("Écrivez le poste : c'est lui qui nomme la ligne dans votre suivi.", true); $("l-poste").focus(); return; }
    let r = null; try { r = ajouter(localStorage, { poste, entreprise, lien: lu.url, lieu: "" }); } catch {}
    if (!r) { dire("Impossible d'enregistrer : le stockage du navigateur est bloqué ou plein.", true); return; }
    dire(r.deja ? "Déjà dans votre suivi." : "Gardée dans votre suivi, à envoyer.");
    const a = document.createElement("a"); a.href = `suivi.html#c-${r.id}`; a.textContent = "Voir la ligne"; $("l-etat").append(" ", a); return;
  }
  location.href = `atelier.html#lien=${encodeURIComponent([poste, lu.url].filter(Boolean).join("\n"))}`;
});

/* ---------- 3. le favori ---------- */
// Un site ne peut pas poser un favori lui-même : la personne le fait glisser. Ici, un clic n'a rien à lire : il explique.
$("favori").href = favori(adresseATransmettre("atelier.html"));
$("favori").addEventListener("click", (e) => { e.preventDefault(); $("favori-aide").textContent = "Ce bouton se fait glisser dans la barre de favoris, il ne se clique pas ici. Barre cachée ? Ctrl + Maj + B, ou Cmd + Maj + B sur Mac."; });

const q = new URLSearchParams(location.search), garde = recherche(), voulu = q.get("metier"), deFiche = voulu && METIERS.find((m) => ficheMetier(m) === voulu);
$("c-metier").value = deFiche ? nomMetier(deFiche) : voulu ? voulu.slice(0, 100) : garde.metier; $("c-lieu").value = (q.get("lieu") || garde.lieu).slice(0, 80); { const c = q.get("contrat") || (voulu ? "" : garde.contrat); $("c-contrat").value = CONTRATS[c] ? c : ""; }
champLieu($("c-lieu"), liens);
if ($("c-metier").value) liens();
