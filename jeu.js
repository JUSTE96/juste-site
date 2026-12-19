// Scène interactive de l'accueil : les exigences d'une offre d'exemple flottent comme sur l'eau.
// Survoler les fait s'écarter ; cliquer (ou toucher) pose « votre CV » : les exigences proches viennent s'y lire.
// Rien n'est envoyé : tout se passe dans la page, avec un CV d'exemple.
(() => {
  const scene = document.getElementById("jeu-scene"); if (!scene) return;
  const cv = scene.querySelector("canvas"), g = cv.getContext("2d");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nuit = () => document.documentElement.hasAttribute("data-nuit");
  // Offre d'exemple (aide-soignant) et ce que le CV d'exemple contient.
  const EXIG = [
    ["Diplôme d'aide-soignant (DEAS)", "obligatoire", 1], ["Soins d'hygiène et de confort", "obligatoire", 1],
    ["Transmissions écrites et orales", "obligatoire", 1], ["Aide à la prise des repas", "obligatoire", 1],
    ["Expérience en EHPAD", "souhaitee", 1], ["Formation à l'humanitude", "souhaitee", 0],
    ["Travail en équipe", "souhaitee", .5], ["Accompagnement de fin de vie", "souhaitee", 0],
    ["Permis B", "atout", 1], ["Logiciel de soins", "atout", .5]
  ];
  const POIDS = { obligatoire: 3, souhaitee: 2, atout: 1 };
  const COUL = { obligatoire: "#c63a18", souhaitee: "#2a5bd7", atout: "#7a4fd6" };
  let fs = 14;
  let lueur = { x: 0, y: 0, ok: false };
  let W = 0, H = 0, dpr = 1, items = [], ondes = [], pose = null, souris = { x: -999, y: -999, actif: false }, vu = false, t0 = 0;
  const etat = { lues: 0 };
  function taille() {
    const r = scene.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    fs = W < 560 ? 12 : 14; g.font = `600 ${fs}px 'Schibsted Grotesk', sans-serif`;
    if (!items.length) init(); else items.forEach((it) => { it.x = Math.min(W - 20, it.x); it.y = Math.min(H - 20, it.y); });
  }
  function init() {
    items = EXIG.map(([texte, niveau, dans], i) => {
      const a = (i / EXIG.length) * Math.PI * 2, rx = W * .38, ry = H * .36;
      return { texte, niveau, dans, x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry, vx: 0, vy: 0, cap: a + Math.PI / 2,
        w: g.measureText(texte).width + (fs < 14 ? 32 : 38), statut: null, flip: 0, seed: i * 1.7 };
    });
    etat.lues = 0; compte();
  }
  function compte() {
    const lues = items.filter((i) => i.statut);
    const el = document.getElementById("jeu-score");
    if (!lues.length) { el.textContent = "–"; document.getElementById("jeu-detail").textContent = "Posez votre CV"; return; }
    let gagne = 0, possible = 0; items.forEach((i) => { possible += POIDS[i.niveau]; if (i.statut) gagne += POIDS[i.niveau] * i.dans; });
    el.textContent = Math.round(gagne / possible * 100) + " %";
    document.getElementById("jeu-detail").textContent = `${lues.length} / ${items.length} exigences lues`;
  }
  function poser(x, y) {
    pose = { x, y, t: performance.now() }; scene.classList.add("pose");
    ondes.push({ x, y, r: 0, a: .7, fort: true });
    items.forEach((it) => { it.attire = true; });
    const angle = (it) => (Math.atan2(it.y - y, it.x - x) + Math.PI * 2) % (Math.PI * 2);
    [...items].sort(W < 560 ? (a, b) => a.y - b.y : (a, b) => angle(a) - angle(b)).forEach((it, r) => { it.rang = r; });
  }
  // Où chaque exigence vient se ranger : en couronne autour du CV, en colonne sur téléphone.
  function cible(i, t) {
    if (W < 560) return [W / 2 + Math.sin(i * 1.3 + t / 2000) * 14, 96 + i * ((H - 216) / (items.length - 1))];
    const ang = (i / items.length) * Math.PI * 2 + t / 6000;
    return [pose.x + Math.cos(ang) * Math.min(W * .37, 420), pose.y + Math.sin(ang) * Math.min(H * .34, 230)];
  }
  function rect(x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  function dessinerPapier(x, y, t) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t / 900) * .05 - .04);
    g.shadowColor = "rgba(28,32,64,.25)"; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.fillStyle = "#fffdf9"; rect(-34, -44, 68, 88, 6); g.fill(); g.shadowColor = "transparent";
    g.fillStyle = "#1c2040"; g.fillRect(-22, -30, 30, 5); g.fillStyle = "#d9d4cc";
    for (let i = 0; i < 5; i++) g.fillRect(-22, -16 + i * 10, i % 2 ? 34 : 44, 3);
    g.fillStyle = "#ff6b4a"; g.font = "700 11px 'Schibsted Grotesk', sans-serif"; g.fillText("CV", -22, 34);
    g.restore();
  }
  function frame(t) {
    if (!vu) { raf = 0; return; }
    const dt = Math.min(64, t - (t0 || t)) / 16.7; t0 = t;
    dessiner(t, dt);
    raf = requestAnimationFrame(frame);
  }
  function dessiner(t, dt) {
    g.clearRect(0, 0, W, H);
    // la lueur floue suit la souris, puis se pose sur le CV
    const cx = pose ? pose.x : souris.actif ? souris.x : W / 2, cy = pose ? pose.y : souris.actif ? souris.y : H * .46;
    if (!lueur.ok || !dt) { lueur.x = cx; lueur.y = cy; lueur.ok = true; } else { lueur.x += (cx - lueur.x) * .06 * dt; lueur.y += (cy - lueur.y) * .06 * dt; }
    const R = Math.min(W, H) * (pose ? .5 : .42) * (1 + Math.sin(t / 1300) * .04), lg = g.createRadialGradient(lueur.x, lueur.y, 0, lueur.x, lueur.y, R);
    lg.addColorStop(0, "rgba(255,228,184,.95)"); lg.addColorStop(.22, "rgba(255,160,112,.8)"); lg.addColorStop(.48, "rgba(226,92,168,.45)");
    lg.addColorStop(.74, "rgba(132,82,206,.2)"); lg.addColorStop(1, "rgba(132,82,206,0)");
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    // ondes
    ondes = ondes.filter((o) => o.a > .01);
    ondes.forEach((o) => {
      o.r += (o.fort ? 5 : 2.2) * dt; o.a *= o.fort ? .975 : .94;
      g.strokeStyle = `rgba(255,246,236,${o.a * .7})`; g.lineWidth = o.fort ? 2 : 1.2;
      g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * .62, 0, 0, Math.PI * 2); g.stroke();
    });
    // les pastilles ne se chevauchent pas : elles se poussent doucement
    if (!(pose && W < 560)) for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j], dx = b.x - a.x, dy = b.y - a.y, mx = (a.w + b.w) / 2 + 10 - Math.abs(dx), my = (fs < 14 ? 36 : 46) - Math.abs(dy);
      if (mx > 0 && my > 0) { const f = Math.min(mx, my) * .5, sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
        if (my < mx) { a.y -= sy * f; b.y += sy * f; } else { a.x -= sx * f; b.x += sx * f; } }
    }
    items.forEach((it) => { const m = it.w / 2 + 6; it.x = Math.max(m, Math.min(W - m, it.x)); it.y = Math.max(30, Math.min(H - 70, it.y)); });
    if (pose && W >= 560) dessinerPapier(pose.x, pose.y, t);
    // exigences
    items.forEach((it, i) => {
      if (it.attire && pose) {
        const [tx, ty] = cible(it.rang, t);
        const k = W < 560 ? .006 : .0035; it.vx += (tx - it.x) * k * dt; it.vy += (ty - it.y) * k * dt;
        if (!it.statut && Math.hypot(tx - it.x, ty - it.y) < 40) { it.statut = it.dans === 1 ? "present" : it.dans ? "partiel" : "absent"; it.flip = 1; compte(); ondes.push({ x: it.x, y: it.y, r: 0, a: .5 }); }
      } else {
        it.cap += (Math.sin(t / 1400 + it.seed) * .012) * dt;
        it.vx += Math.cos(it.cap) * .028 * dt; it.vy += Math.sin(it.cap) * .028 * dt;
        // rester dans le cadre
        const m = 70; if (it.x < m) it.vx += .08 * dt; if (it.x > W - m) it.vx -= .08 * dt; if (it.y < m) it.vy += .08 * dt; if (it.y > H - m) it.vy -= .08 * dt;
      }
      // la souris les chasse
      if (souris.actif && !(pose && W < 560)) { const dx = it.x - souris.x, dy = it.y - souris.y, d = Math.hypot(dx, dy);
        if (d < 150 && d > 0) { const f = (150 - d) / 150 * .9 * dt; it.vx += dx / d * f; it.vy += dy / d * f; } }
      it.vx *= .94; it.vy *= .94; it.x += it.vx * dt; it.y += it.vy * dt;
      const sp = Math.hypot(it.vx, it.vy), rot = Math.max(-.18, Math.min(.18, it.vx * .03));
      if (sp > 1.4 && Math.random() < .05 * dt) ondes.push({ x: it.x, y: it.y + 14, r: 4, a: .35 });
      it.flip = Math.max(0, it.flip - .03 * dt);
      // pastille
      const w = it.w, h = fs < 14 ? 30 : 34, n = nuit();
      g.save(); g.translate(it.x, it.y); g.rotate(rot + Math.sin(t / 800 + it.seed) * .03); g.scale(1 + it.flip * .12, 1 + it.flip * .12);
      g.shadowColor = n ? "rgba(0,0,0,.45)" : "rgba(28,32,64,.16)"; g.shadowBlur = 14; g.shadowOffsetY = 6;
      const fond = it.statut === "present" ? (n ? "#1f5c42" : "#e3f3ea") : it.statut === "partiel" ? (n ? "#5c4a1a" : "#fff1d1") : it.statut === "absent" ? (n ? "#5c2418" : "#ffe3db") : (n ? "#232a5c" : "#ffffff");
      g.fillStyle = fond; rect(-w / 2, -h / 2, w, h, 17); g.fill(); g.shadowColor = "transparent";
      const point = it.statut === "present" ? "#18804d" : it.statut === "partiel" ? "#a8670a" : it.statut === "absent" ? "#c63a18" : COUL[it.niveau];
      g.fillStyle = point; g.beginPath(); g.arc(-w / 2 + 16, 0, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = n ? "#f7f1e8" : "#1c2040"; g.font = `600 ${fs}px 'Schibsted Grotesk', sans-serif`; g.textBaseline = "middle"; g.fillText(it.texte, -w / 2 + 28, 1);
      if (it.statut) { const lab = it.statut === "present" ? "présent" : it.statut === "partiel" ? "en partie" : "à combler";
        g.font = "700 10px 'Schibsted Grotesk', sans-serif"; const lw = g.measureText(lab).width + 14;
        g.fillStyle = point; rect(w / 2 - lw + 6, -h / 2 - 12, lw, 18, 9); g.fill(); g.fillStyle = "#fff"; g.fillText(lab, w / 2 - lw + 13, -h / 2 - 3); }
      g.restore();
    });
  }
  let raf = 0;
  const lancer = () => { if (!raf && vu && !calme) { t0 = 0; raf = requestAnimationFrame(frame); } };
  // Animations réduites : pas de mouvement, on dessine l'état (avant ou après le CV posé) d'un coup.
  function statique() {
    if (pose) items.forEach((it, i) => { [it.x, it.y] = cible(it.rang ?? i, 0); it.statut = it.dans === 1 ? "present" : it.dans ? "partiel" : "absent"; });
    ondes = []; compte(); dessiner(0, 0);
  }
  const pos = (e) => { const r = scene.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  scene.addEventListener("pointermove", (e) => { const p = pos(e); if (souris.actif && Math.hypot(p.x - souris.x, p.y - souris.y) > 26) ondes.push({ x: p.x, y: p.y, r: 2, a: .32 }); Object.assign(souris, p, { actif: e.pointerType === "mouse" }); });
  scene.addEventListener("pointerleave", () => { souris.actif = false; });
  scene.addEventListener("click", (e) => { if (e.target.closest("button")) return; const p = pos(e); poser(p.x, p.y); if (calme) statique(); });
  document.getElementById("jeu-reset").addEventListener("click", () => { pose = null; ondes = []; scene.classList.remove("pose"); items.forEach((it) => { it.attire = false; it.statut = null; }); compte(); if (calme) { items = []; taille(); statique(); } });
  new ResizeObserver(() => { taille(); if (calme) statique(); }).observe(scene);
  new IntersectionObserver((es) => { vu = es[0].isIntersecting; if (vu) { if (calme) statique(); else lancer(); } }, { threshold: .05 }).observe(scene);
  taille();
})();
