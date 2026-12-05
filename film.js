// Les cinq séquences du film : chargées seulement à l'approche, lues seulement à l'écran.
(() => {
  const videos = document.querySelectorAll(".film-case video");
  if (!videos.length) return;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calme || !("IntersectionObserver" in window)) {
    videos.forEach((v) => { v.src = v.dataset.src; v.preload = "none"; v.controls = true; });
    return;
  }
  const vu = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  }), { rootMargin: "200px 0px", threshold: 0.15 });
  videos.forEach((v) => vu.observe(v));
})();
