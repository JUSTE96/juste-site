// JusteCV : suivi des candidatures. La liste est lue et écrite dans ce navigateur ; aucun message ne part tout seul.
import { STATUTS, CLE_NOM, SANS_NOM, MAX, lire, ecrire, ranger, lienSur, jour, attente, aRelancer, messages, aCompleter, courriel, rappel, rappelPropose, enCsv, lireCsv, fusionner } from "./moteur/suivi.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const form = $("form"), rows = $("rows"), annonce = $("annonce"), annonceListe = $("annonce-liste"), cartes = matchMedia("(max-width: 700px)");
const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let editing = null, tuilesAvant = null;
const load = () => { try { return lire(localStorage); } catch { return []; } };
function save(liste) { try { ecrire(localStorage, liste); return true; } catch { alert("Impossible d'enregistrer : le stockage du navigateur est bloqué ou plein."); return false; } }
const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");
const ligne = (id) => (id ? document.getElementById("c-" + id) : null);
const nomme = (c) => `${c.poste}, ${c.entreprise}`;
const ilYa = (n) => (n === 0 ? "aujourd'hui" : n === 1 ? "hier" : `il y a ${n}\u00a0j`);

// Sur téléphone, le tableau devient une liste de cartes : on le dit aussi aux lecteurs d'écran.
function roles() {
  const t = $("table"), on = cartes.matches;
  if (on) { t.setAttribute("role", "presentation"); t.tHead.setAttribute("aria-hidden", "true"); rows.setAttribute("role", "list"); }
  else { t.removeAttribute("role"); t.tHead.removeAttribute("aria-hidden"); rows.removeAttribute("role"); }
  for (const tr of rows.rows) { if (on) tr.setAttribute("role", "listitem"); else tr.removeAttribute("role"); }
}
const choix = (c, old) => `<select class="statut statut-${old ? "relance" : esc(c.statut)}" data-act="statut" aria-label="Statut de ${esc(c.poste)}">${Object.keys(STATUTS).map((k) => `<option value="${k}"${k === c.statut ? " selected" : ""}>${STATUTS[k]}</option>`).join("")}</select>`;
function depuis(c, old) {
  if (!c.date) return "";
  const n = attente(c);
  if (old) return `<span class="small ecoule relancer">sans réponse depuis ${n}\u00a0j</span>`;
  return `<span class="small muted ecoule">${c.relancee ? "relancée " : ""}${ilYa(n)}</span>`;
}
function render() {
  const list = load(), f = $("filtre").value, shown = f ? list.filter((c) => c.statut === f) : list;
  rows.innerHTML = shown.map((c) => {
    const old = c.statut === "envoyee" && aRelancer(c), poste = c.lien ? `<a href="${esc(c.lien)}" target="_blank" rel="noopener">${esc(c.poste)}</a>` : esc(c.poste);
    const geste = aRelancer(c) ? "Relancer" : "Message";
    return `<tr id="c-${esc(c.id)}" data-id="${esc(c.id)}" tabindex="-1"><td class="poste"><strong>${poste}</strong>${c.lieu ? `<span class="small muted lieu">${esc(c.lieu)}</span>` : ""}</td><td class="entreprise">${esc(c.entreprise)}</td><td class="quand">${c.date ? `<span class="date">${esc(fmtDate(c.date))}</span>` : ""}${depuis(c, old)}</td><td class="statut-cell">${choix(c, old)}</td><td class="small notes">${esc(c.notes)}</td><td class="row-actions actions-cell"><button type="button" data-act="message" aria-label="${geste} : ${esc(nomme(c))}">${geste}</button> <button type="button" data-act="edit" aria-label="Modifier ${esc(c.poste)}">Modifier</button> <button type="button" data-act="del" aria-label="Supprimer ${esc(c.poste)}">Supprimer</button></td></tr>`;
  }).join("");
  // Un filtre sans résultat n'est pas une liste vide : on ne dit pas « Aucune candidature pour l'instant ».
  $("empty").hidden = shown.length > 0 || (!!f && list.length > 0); $("table").hidden = shown.length === 0;
  $("vide-filtre").hidden = !(f && list.length > 0 && shown.length === 0);
  annonceListe.textContent = "";
  roles();
  const n = (s) => list.filter((c) => c.statut === s).length, relance = list.filter((c) => aRelancer(c)).length;
  const tile = (v, l, cls) => `<div class="stat${cls ? " " + cls : ""}"><strong>${v}</strong> <span>${l}</span></div>`;
  // #stats est une zone live : on ne la réécrit que si les chiffres changent (un changement de filtre ne la fait pas relire).
  const tuiles = tile(list.length, list.length > 1 ? "candidatures" : "candidature") + tile(n("entretien"), n("entretien") > 1 ? "entretiens" : "entretien", n("entretien") ? "is-good" : "") + tile(relance, "à relancer", relance ? "is-warn" : "") + tile(n("offre"), n("offre") > 1 ? "propositions" : "proposition", n("offre") ? "is-good" : "");
  if (tuiles !== tuilesAvant) { tuilesAvant = tuiles; $("stats").innerHTML = tuiles; }
}
// Annonce visible (sous le formulaire, ou en tête de liste), lue aussi par les lecteurs d'écran (role=status).
function annoncer(texte, id, zone = annonce) {
  const t = document.createElement("span"); t.textContent = texte; zone.replaceChildren(t); zone.classList.remove("perimee");
  if (id) { const a = document.createElement("a"); a.href = "#c-" + id; a.dataset.voir = id; a.textContent = "Voir dans la liste"; zone.append(" ", a); }
  zone.classList.remove("vient"); void zone.offsetWidth; zone.classList.add("vient");
}
// Amène une ligne au centre de l'écran et la surligne un instant.
let minuteur;
function montrer(id, cible) {
  const tr = ligne(id); if (!tr) return false;
  tr.scrollIntoView({ block: "center", behavior: calme() ? "auto" : "smooth" });
  tr.classList.remove("neuve"); void tr.offsetWidth; tr.classList.add("neuve");
  clearTimeout(minuteur); minuteur = setTimeout(() => ligne(id)?.classList.remove("neuve"), 1600);
  (cible ? tr.querySelector(cible) || tr : tr).focus({ preventScroll: true });
  return true;
}
function finEdition() { editing = null; form.reset(); form.elements.date.value = jour(); $("submit").textContent = "Ajouter la candidature"; $("cancel").hidden = true; }
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form), list = load(), c = Object.fromEntries(["poste", "entreprise", "lieu", "date", "statut", "lien", "notes"].map((k) => [k, (fd.get(k) || "").toString().trim()]));
  const avant = editing && list.find((x) => x.id === editing);
  if (c.lien && !lienSur(c.lien)) { annonce.textContent = ""; annoncer("Le lien doit commencer par https:// ou http://."); annonce.classList.add("perimee"); form.elements.lien.focus(); return; }
  // (une ligne supprimée pendant qu'on la modifiait : on ne perd pas la saisie, elle est ajoutée)
  const n = ranger({ ...c, id: avant?.id, relancee: avant?.relancee });
  if (avant) list[list.indexOf(avant)] = n;
  else if (list.length >= MAX) { annoncer(`La liste contient déjà ${MAX} candidatures. Exportez-la, puis supprimez les plus anciennes.`); annonce.classList.add("perimee"); return; }
  else list.unshift(n);
  if (!save(list)) return;
  finEdition(); render();
  if (avant) { annoncer(`Candidature modifiée : ${nomme(n)}.`); montrer(n.id, '[data-act="edit"]'); }
  else annoncer(`Candidature ajoutée : ${nomme(n)}.`, n.id);
});
annonce.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-voir]"); if (!a) return;
  e.preventDefault();
  const id = a.dataset.voir;
  if (!ligne(id) && $("filtre").value) { $("filtre").value = ""; render(); }
  if (montrer(id)) return;
  // La ligne n'existe plus (supprimée ailleurs, dans un autre onglet par exemple) : le lien ne promet plus rien.
  annoncer("Cette candidature n'est plus dans la liste."); annonce.classList.add("perimee");
  annonce.setAttribute("tabindex", "-1"); annonce.focus({ preventScroll: true });
});
// Une annonce qui montre une ligne disparue n'a plus lieu d'être.
const oublier = (id) => { if ([...annonce.querySelectorAll("a[data-voir]")].some((a) => !id || a.dataset.voir === id)) annonce.textContent = ""; };
$("cancel").addEventListener("click", () => { finEdition(); annonce.textContent = ""; $("submit").focus(); });
rows.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const tr = b.closest("tr"), id = tr.dataset.id, list = load(), c = list.find((x) => x.id === id);
  if (!c) return;
  if (b.dataset.act === "message") { ouvrirMessage(c); return; }
  if (b.dataset.act === "del") {
    if (confirm("Supprimer cette candidature ?")) {
      const sid = (tr.nextElementSibling || tr.previousElementSibling)?.dataset.id;
      save(list.filter((x) => x.id !== id)); render(); oublier(id);
      if (editing === id) finEdition();
      annoncer(`Candidature supprimée : ${nomme(c)}.`, null, annonceListe);
      const t = ligne(sid); (t ? t.querySelector('[data-act="edit"]') : $("filtre")).focus({ preventScroll: true });
    }
    return;
  }
  editing = id; Object.keys(c).forEach((k) => { if (form.elements[k]) form.elements[k].value = c[k]; });
  $("submit").textContent = "Enregistrer les modifications"; $("cancel").hidden = false; annonce.textContent = "";
  form.scrollIntoView({ behavior: calme() ? "auto" : "smooth", block: "start" }); form.elements.poste.focus({ preventScroll: true });
});
// Un changement de statut peut faire sortir la ligne du filtre : le message s'affiche alors en tête de liste, avec le focus.
function apresStatut(c, cible, dit = `Statut changé : ${STATUTS[c.statut]}.`) {
  const tr = ligne(c.id);
  if (tr) { tr.querySelector(cible).focus({ preventScroll: true }); return; }
  annonce.textContent = ""; annoncer(dit, null, annonceListe);
  $("filtre").focus({ preventScroll: true });
  const tete = document.querySelector(".suivi-liste .liste-head"), haut = tete.getBoundingClientRect().top, bas = annonceListe.getBoundingClientRect().bottom;
  if (haut < 80 || bas > innerHeight) tete.scrollIntoView({ block: "start", behavior: calme() ? "auto" : "smooth" });
}
// Le statut se change en un geste, directement dans la liste.
rows.addEventListener("change", (e) => {
  const s = e.target.closest('select[data-act="statut"]'); if (!s) return;
  const list = load(), c = list.find((x) => x.id === s.closest("tr").dataset.id);
  if (!c) return;
  c.statut = s.value; save(list); render(); apresStatut(c, 'select[data-act="statut"]');
});
$("filtre").addEventListener("change", render);
cartes.addEventListener("change", roles);

/* ---------- fichiers : export, import, rappel ---------- */
function telecharger(contenu, type, nom) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$("export").addEventListener("click", () => telecharger(enCsv(load()), "text/csv;charset=utf-8", "candidatures-juste.csv"));
$("importer").addEventListener("click", () => $("fichier-csv").click());
$("fichier-csv").addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
  const non = (t) => { annoncer(t, null, annonceListe); annonceListe.classList.add("perimee"); };
  if (f.size > 3e6) { non("Ce fichier est trop gros pour une liste de candidatures."); return; }
  let venues = null; try { venues = lireCsv(await f.text()); } catch {}
  if (!venues) { non("Ce fichier n'a pas été reconnu. Il faut un CSV avec au moins les colonnes « poste » et « entreprise »."); return; }
  const r = fusionner(load(), venues); if (r.ajoutees && !save(r.liste)) return;
  if ($("filtre").value) $("filtre").value = "";
  render();
  const s = (n) => (n > 1 ? "s" : ""), deja = r.deja ? ` ${r.deja} déjà dans la liste.` : "";
  annoncer(r.ajoutees ? `${r.ajoutees} candidature${s(r.ajoutees)} importée${s(r.ajoutees)}.${deja}` : `Rien de nouveau dans ce fichier.${deja}`, null, annonceListe);
});
$("wipe").addEventListener("click", () => {
  if (load().length && confirm("Effacer toutes les candidatures de ce navigateur ? Cette action est définitive.")) { save([]); try { localStorage.removeItem(CLE_NOM); } catch {} finEdition(); render(); oublier(); }
});

/* ---------- le message prêt ---------- */
const boite = $("message"), M = { id: null, liste: [], touche: false };
const laLigne = () => load().find((c) => c.id === M.id);
const leMessage = () => M.liste.find((m) => m.id === $("m-sorte").value) || M.liste[0];
function direManques() {
  const n = new Set(aCompleter($("m-objet").value + "\n" + $("m-corps").value)).size;
  $("m-manques").textContent = n ? `${n} passage${n > 1 ? "s" : ""} entre crochets à compléter avant d'envoyer.` : "Relisez une fois, puis envoyez.";
  $("m-manques").classList.toggle("reste", n > 0);
  $("m-courriel").href = courriel($("m-objet").value, $("m-corps").value);
}
function ecrireMessage() {
  const c = laLigne(); if (!c) return;
  M.liste = messages(c, { nom: $("m-nom").value, contact: $("m-contact").value }); const m = leMessage();
  $("m-objet").value = m.objet; $("m-corps").value = m.corps; M.touche = false; $("m-refaire").hidden = true;
  $("m-envoye").hidden = !m.envoi; direManques();
}
function ouvrirMessage(c) {
  M.id = c.id; M.liste = messages(c);
  $("m-titre").textContent = `${c.poste}${c.entreprise === SANS_NOM ? "" : `, ${c.entreprise}`}`;
  $("m-sorte").innerHTML = M.liste.map((m) => `<option value="${m.id}">${esc(m.nom)}</option>`).join(""); $("m-sorte-bloc").hidden = M.liste.length < 2; $("m-sorte-nom").hidden = M.liste.length > 1; $("m-sorte-nom").textContent = M.liste[0].nom;
  try { $("m-nom").value = localStorage.getItem(CLE_NOM) || ""; } catch {}
  $("m-contact").value = ""; $("m-aide").textContent = ""; $("m-date").min = jour(); $("m-date").value = rappelPropose(c); $("m-rappel-aide").textContent = "";
  ecrireMessage(); boite.showModal(); boite.scrollTop = 0; $("m-corps").scrollTop = 0; $("m-titre").focus({ preventScroll: true });
}
$("m-sorte").addEventListener("change", ecrireMessage);
// Un texte retouché à la main n'est jamais réécrit sans le demander.
for (const id of ["m-nom", "m-contact"]) $(id).addEventListener("input", () => {
  if (id === "m-nom") try { if ($("m-nom").value.trim()) localStorage.setItem(CLE_NOM, $("m-nom").value.trim().slice(0, 80)); else localStorage.removeItem(CLE_NOM); } catch {}
  if (M.touche) $("m-refaire").hidden = false; else ecrireMessage();
});
$("m-refaire").addEventListener("click", () => { ecrireMessage(); $("m-corps").focus(); });
for (const id of ["m-objet", "m-corps"]) $(id).addEventListener("input", () => { M.touche = true; direManques(); });
$("m-copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("m-corps").value); $("m-aide").textContent = "Message copié. L'objet se copie à part."; }
  catch { $("m-corps").select(); $("m-aide").textContent = "La copie n'a pas marché : le texte est sélectionné, copiez-le à la main."; }
});
$("m-courriel").addEventListener("click", () => { $("m-aide").textContent = "Si rien ne s'ouvre, votre appareil n'a pas de messagerie réglée : copiez le message."; });
$("m-envoye").addEventListener("click", () => {
  const list = load(), c = list.find((x) => x.id === M.id); if (!c) { boite.close(); return; }
  const premier = c.statut === "brouillon";
  if (premier || !c.date) c.date = jour(); else c.relancee = jour();
  c.statut = "envoyee"; if (!save(list)) return;
  render(); boite.close();
  const dit = premier ? `Candidature notée comme envoyée aujourd'hui : ${nomme(c)}.` : `Relance notée aujourd'hui : ${nomme(c)}.`;
  apresStatut(c, '[data-act="message"]', dit); if (ligne(c.id)) annoncer(dit, null, annonceListe);
});
$("m-rappel").addEventListener("click", () => {
  const c = laLigne(), d = $("m-date").value, t = c && d >= jour() ? rappel(c, d) : "";
  if (!t) { $("m-rappel-aide").textContent = "Choisissez une date à partir d'aujourd'hui."; $("m-date").focus(); return; }
  telecharger(t, "text/calendar;charset=utf-8", `rappel-${d}.ics`); $("m-rappel-aide").textContent = "Rappel téléchargé : ouvrez le fichier pour l'ajouter à votre agenda.";
});
$("m-fermer").addEventListener("click", () => boite.close());
boite.addEventListener("click", (e) => { if (e.target === boite && !M.touche) boite.close(); });
boite.addEventListener("close", () => { if (!boite.contains(document.activeElement) && document.activeElement !== document.body) return; ligne(M.id)?.querySelector('[data-act="message"]')?.focus({ preventScroll: true }); });
// La liste a changé dans un autre onglet : on la relit.
addEventListener("storage", (e) => { if (e.key === null || e.key.startsWith("juste.suivi")) render(); });

form.elements.date.value = jour();
render();
// Arrivée depuis l'atelier ou le comparateur : « suivi.html#c-… » montre la ligne ajoutée.
if (/^#c-[a-z0-9]+$/.test(location.hash)) { const id = location.hash.slice(3); history.replaceState(null, "", location.pathname); montrer(id); }
