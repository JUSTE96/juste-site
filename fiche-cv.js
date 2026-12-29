// Fiches métiers : trois CV et une lettre, déjà écrits pour le métier, dessinés quand on s'en approche.
// Ce sont les vraies feuilles de l'éditeur (modeles.html), avec le même exemple : cliquer ouvre la même, à remplir.
const section = document.getElementById("cv-lettre");

async function dessiner() {
  const lien = document.createElement("link"); lien.rel = "stylesheet"; lien.href = section.dataset.css;
  const style = new Promise((ok, non) => { lien.onload = ok; lien.onerror = non; }); document.head.append(lien);
  const [M, C, { chargerBase }, { EXEMPLES_CV }, { ecrireLettre }] = await Promise.all([import("./moteur/modeles-cv.mjs"), import("./moteur/cv-metier.mjs"), import("./moteur/bases.mjs"), import("./moteur/exemples-cv.mjs"), import("./moteur/lettre.mjs"), style]);
  const { rome, nom, famille } = section.dataset, metier = { rome, nom, famille }, base = await chargerBase(metier);
  if (!base?.length) return;
  for (const a of section.querySelectorAll(".cv-apercu")) {
    const m = M.modele(a.dataset.modele), lettre = a.dataset.doc === "lettre", ex = EXEMPLES_CV.find((x) => x.id === m.id), { cv } = C.cvDuMetier(metier, base, M.MODELES.indexOf(m));
    const etat = { cv, dessin: C.enTenue(ex?.dessin, famille), ordre: Object.keys(M.SECTIONS), caches: [] }, f = document.createElement("div"), vue = a.querySelector(".cm-vue");
    f.className = "feuille"; f.dataset.doc = lettre ? "lettre" : "cv"; f.dataset.photo = M.sortePhoto(etat); M.habiller(f, m);
    f.innerHTML = lettre ? M.rendreLettre(m, etat, ecrireLettre(cv, { remplie: true, famille }).lettre, false) : M.rendreFeuille(m, etat, false);
    vue.replaceChildren(f);
    // Les polices du modèle changent la hauteur du texte : on ajuste une fois, quand elles sont là ; la feuille se montre ensuite.
    Promise.all([m.titre, m.texte].flatMap((p) => [400, 700].map((g) => document.fonts.load(`${g} 12px ${M.POLICES[p].split(",")[0]}`)))).catch(() => {}).then(() => { M.ajusterPage(f); f.classList.add("prete"); });
    await new Promise((r) => setTimeout(r));   // un aperçu à la fois : la page répond pendant qu'ils se dessinent
  }
}

if (section) {
  const vues = section.querySelector(".cv-fiche-liste"), echelle = () => vues.style.setProperty("--kv", vues.querySelector(".cm-vue").clientWidth / 793.7);
  new ResizeObserver(echelle).observe(vues); echelle();
  const guetteur = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { guetteur.disconnect(); dessiner().then(() => section.classList.add("dessinee"), () => section.classList.add("sans-apercu")); } }, { rootMargin: "500px 0px" });
  guetteur.observe(vues);
}
