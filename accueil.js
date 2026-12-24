// Accueil « simple » : menu sur téléphone, lueur et images qui suivent doucement le pointeur, images qui s'éveillent, apparitions.
(() => {
  const html = document.documentElement, tete = document.getElementById("entete"), heros = document.getElementById("affiche");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // l'en-tête devient opaque quand l'image est passée
  const poser = () => tete.classList.toggle("pose", scrollY > heros.offsetHeight - 72);
  addEventListener("scroll", poser, { passive: true }); addEventListener("resize", poser); poser();
  // menu
  const btn = document.getElementById("volet-btn"), menu = document.getElementById("volet");
  const ouvrir = (v) => { menu.hidden = !v; btn.setAttribute("aria-expanded", String(v)); btn.textContent = v ? "Fermer" : "Menu"; html.classList.toggle("volet-ouvert", v); };
  btn.addEventListener("click", () => ouvrir(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) ouvrir(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { ouvrir(false); btn.focus(); } });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) ouvrir(false); });
  // la lueur glisse de quelques pixels vers le pointeur
  const lueur = document.getElementById("lueur");
  if (!calme && matchMedia("(pointer: fine)").matches) {
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const pas = () => { x += (cx - x) * .06; y += (cy - y) * .06; lueur.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; raf = Math.abs(cx - x) + Math.abs(cy - y) > .2 ? requestAnimationFrame(pas) : 0; };
    heros.addEventListener("pointermove", (e) => { cx = (e.clientX / innerWidth - .5) * 60; cy = (e.clientY / innerHeight - .5) * 40; if (!raf) raf = requestAnimationFrame(pas); });
  }
  // images vivantes : les formes suivent le pointeur ; sans survol (téléphone), l'image qui passe au milieu de l'écran s'éveille
  const images = [...document.querySelectorAll(".piece-image")];
  if (!calme && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    images.forEach((im) => {
      const zone = im.closest(".piece") || im;
      zone.addEventListener("pointermove", (e) => { const r = im.getBoundingClientRect(); im.style.setProperty("--px", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2)); im.style.setProperty("--py", Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)).toFixed(2)); });
      zone.addEventListener("pointerleave", () => { im.style.removeProperty("--px"); im.style.removeProperty("--py"); });
    });
  } else if (!calme && "IntersectionObserver" in window) {
    const oeil = new IntersectionObserver((es) => es.forEach((e) => (e.target.closest(".piece") || e.target).classList.toggle("eveil", e.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" });
    images.forEach((im) => oeil.observe(im));
  }
  // le nom des 427 métiers n'est chargé que si l'on s'apprête à écrire le sien
  const champ = document.getElementById("presentoir-metier");
  champ?.addEventListener("focus", () => import("./moteur/metiers.mjs").then(({ METIERS }) => {
    document.getElementById("presentoir-metiers").append(...METIERS.map((m) => { const o = document.createElement("option"); o.value = m.nom[0].toUpperCase() + m.nom.slice(1); return o; }));
  }).catch(() => {}), { once: true });
  // apparitions : tout ce qui est entré dans l'écran (ou a été dépassé) se montre
  let vus = [...document.querySelectorAll(".vient")], att = 0;
  const montrer = () => { att = 0; const bas = innerHeight * .92; vus = vus.filter((n) => n.getBoundingClientRect().top < bas ? (n.classList.add("vu"), false) : true); if (!vus.length) removeEventListener("scroll", demander); };
  const demander = () => { if (!att) att = requestAnimationFrame(montrer); };
  if (calme) vus.forEach((n) => n.classList.add("vu")); else { addEventListener("scroll", demander, { passive: true }); addEventListener("resize", demander); montrer(); }
})();
