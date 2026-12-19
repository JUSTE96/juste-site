// Accueil « simple » : en-tête qui se pose après l'image, menu sur téléphone, lueur qui suit doucement le pointeur, apparitions.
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
  // apparitions : tout ce qui est entré dans l'écran (ou a été dépassé) se montre
  let vus = [...document.querySelectorAll(".vient")], att = 0;
  const montrer = () => { att = 0; const bas = innerHeight * .92; vus = vus.filter((n) => n.getBoundingClientRect().top < bas ? (n.classList.add("vu"), false) : true); if (!vus.length) removeEventListener("scroll", demander); };
  const demander = () => { if (!att) att = requestAnimationFrame(montrer); };
  if (calme) vus.forEach((n) => n.classList.add("vu")); else { addEventListener("scroll", demander, { passive: true }); addEventListener("resize", demander); montrer(); }
})();
