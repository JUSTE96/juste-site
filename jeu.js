// Scène interactive de l'accueil : les exigences d'une offre d'exemple flottent comme sur l'eau.
// On les touche (clic, doigt ou clavier) : chacune s'ouvre et dit d'où elle vient dans l'offre et ce qu'elle pèse.
// On pose le CV : elles viennent s'y lire, et chacune dit alors ce que le CV en prouve.
// « Et si c'était vrai et écrit ? » montre ce que gagnerait le score, avec la même règle que l'atelier
// (obligatoire ×3, souhaitée ×2, atout ×1 ; « en partie » compte pour moitié ; un critère éliminatoire absent plafonne à 49 %).
// On peut aussi attraper une exigence et la lancer. Rien n'est envoyé : offres et CV d'exemple, tout reste dans la page.
// Quand le navigateur le permet, la scène s'affiche en vraie 3D (jeu3d.min.mjs, matières faites dans Blender : sources-3d/) :
// chaque exigence devient une sphère, d'autant plus grande qu'elle pèse, et le CV est la lumière qui éclaire ce qu'il prouve.
// Toute la logique reste ici, et chaque exigence reste un vrai bouton : son texte, à côté de sa sphère. Sinon, la version à plat suffit.
(() => {
  const scene = document.getElementById("jeu-scene"); if (!scene) return;
  const $ = (id) => document.getElementById(id);
  const cv = scene.querySelector("canvas"), g = cv.getContext("2d"), boite = $("jeu-exis"), fiche = $("jeu-fiche");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // t : l'exigence · n : son niveau · d : ce que le CV d'exemple en montre (1, 0.5 ou 0) · o : la phrase de l'offre
  // cv : la ligne du CV qui le prouve · m : ce qui manque quand c'est « en partie » · elim : critère éliminatoire
  const OFFRES = [
    { nom: "Aide-soignant", exig: [
      { t: "Diplôme d'aide-soignant (DEAS)", n: "obligatoire", d: 1, elim: true, o: "Diplôme d'État d'aide-soignant exigé.", cv: "Diplôme d'État d'aide-soignant, 2021" },
      { t: "Soins d'hygiène et de confort", n: "obligatoire", d: 1, o: "Vous assurez les soins d'hygiène et de confort des résidents.", cv: "Soins d'hygiène et de confort pour 24 résidents" },
      { t: "Transmissions écrites et orales", n: "obligatoire", d: 1, o: "Vous réalisez les transmissions écrites et orales à l'équipe.", cv: "Transmissions ciblées à chaque relève" },
      { t: "Aide à la prise des repas", n: "obligatoire", d: 1, o: "Vous aidez à la prise des repas et veillez à l'hydratation.", cv: "Aide aux repas, suivi de l'hydratation" },
      { t: "Expérience en EHPAD", n: "souhaitee", d: 1, o: "Une première expérience en EHPAD est souhaitée.", cv: "2021 à 2025 : aide-soignante en EHPAD (80 lits)" },
      { t: "Formation à l'humanitude", n: "souhaitee", d: 0, o: "La formation Humanitude serait appréciée." },
      { t: "Travail en équipe", n: "souhaitee", d: .5, o: "Vous travaillez en équipe pluridisciplinaire.", cv: "Travail en binôme avec l'infirmière", m: "Le CV parle d'un binôme, pas de l'équipe pluridisciplinaire." },
      { t: "Accompagnement de fin de vie", n: "souhaitee", d: 0, o: "Vous accompagnez les résidents en fin de vie et leurs proches." },
      { t: "Permis B", n: "atout", d: 1, o: "Permis B apprécié.", cv: "Permis B" },
      { t: "Logiciel de soins", n: "atout", d: .5, o: "La connaissance d'un logiciel de soins est un plus.", cv: "Saisie des soins sur tablette", m: "Le CV ne nomme pas le logiciel." },
    ] },
    { nom: "Développeur web", exig: [
      { t: "JavaScript et TypeScript", n: "obligatoire", d: 1, o: "Vous maîtrisez JavaScript et TypeScript.", cv: "Applications en TypeScript depuis 3 ans" },
      { t: "React", n: "obligatoire", d: 1, o: "Vous développez nos interfaces en React.", cv: "Refonte du tunnel de commande en React" },
      { t: "API REST", n: "obligatoire", d: .5, o: "Vous concevez et consommez des API REST.", cv: "Branchement du site sur l'API de paiement", m: "Le CV montre l'usage d'une API, pas sa conception." },
      { t: "Tests automatisés", n: "obligatoire", d: 0, o: "Vous écrivez des tests automatisés." },
      { t: "Git et revue de code", n: "souhaitee", d: 1, o: "Git et la revue de code font partie du quotidien.", cv: "Revues de code chaque semaine, Git" },
      { t: "Node.js", n: "souhaitee", d: .5, o: "Une pratique de Node.js est souhaitée.", cv: "Scripts Node pour l'intégration continue", m: "Des scripts, pas un service en production." },
      { t: "Méthode agile", n: "souhaitee", d: 1, o: "Vous travaillez en sprints de deux semaines.", cv: "Équipe Scrum de 6 personnes" },
      { t: "Accessibilité (RGAA)", n: "souhaitee", d: 0, o: "Une sensibilité à l'accessibilité (RGAA) est souhaitée." },
      { t: "Anglais technique", n: "atout", d: 1, o: "L'anglais technique est un plus.", cv: "Anglais : lecture de documentation, niveau B2" },
      { t: "Docker", n: "atout", d: 0, o: "Docker est un plus." },
    ] },
    { nom: "Cariste", exig: [
      { t: "CACES R489 catégorie 3", n: "obligatoire", d: 0, elim: true, o: "CACES R489 catégorie 3 exigé, en cours de validité." },
      { t: "Chargement des camions", n: "obligatoire", d: 1, o: "Vous chargez et déchargez les camions.", cv: "Chargement et déchargement de 15 camions par jour" },
      { t: "Préparation de commandes", n: "obligatoire", d: 1, o: "Vous préparez les commandes.", cv: "Préparation de commandes au scanner" },
      { t: "Règles de sécurité", n: "obligatoire", d: 1, o: "Vous respectez les règles de sécurité de l'entrepôt.", cv: "Port des protections, aucun accident en 3 ans" },
      { t: "Logiciel d'entrepôt", n: "souhaitee", d: .5, o: "La pratique d'un logiciel de gestion d'entrepôt est souhaitée.", cv: "Saisie des mouvements de stock", m: "Le CV ne nomme pas le logiciel." },
      { t: "Expérience en logistique", n: "souhaitee", d: 1, o: "Une expérience de 2 ans en logistique est souhaitée.", cv: "2022 à 2025 : préparateur de commandes en entrepôt" },
      { t: "Horaires en 2x8", n: "souhaitee", d: 1, o: "Poste en 2x8.", cv: "Trois ans en horaires 2x8" },
      { t: "CACES R489 catégorie 5", n: "atout", d: 0, o: "Le CACES catégorie 5 est un plus." },
      { t: "Inventaires", n: "atout", d: 1, o: "Vous participez aux inventaires.", cv: "Inventaires tournants chaque mois" },
      { t: "Permis B", n: "atout", d: 1, o: "Permis B apprécié.", cv: "Permis B" },
    ] },
  ];
  const POIDS = { obligatoire: 3, souhaitee: 2, atout: 1 };
  const NIVEAU = { obligatoire: "Obligatoire · compte triple", souhaitee: "Souhaitée · compte double", atout: "Atout · compte simple" };
  const ETAT = { present: "présent", partiel: "en partie", absent: "à combler" };
  const statutDe = (it) => (it.dans === 1 ? "present" : it.dans ? "partiel" : "absent");

  let W = 0, H = 0, dpr = 1, etroit = false, items = [], ondes = [], pose = null, choisie = null, offre = 0, vu = false, t0 = 0, raf = 0;
  const lueur = { x: 0, y: 0, ok: false }, souris = { x: -999, y: -999, actif: false };

  // Ce que le score, la fiche et la barre du bas occupent : les exigences s'en écartent pour rester visibles et touchables.
  let obstacles = [], basLibre = 0;
  let vue = null;                                              // la vue 3D, quand elle est montée
  // En 3D sur petit écran, pas de place pour flotter autour du titre : les exigences se rangent en liste, les plus lourdes en haut.
  const liste = () => !!vue && etroit; let hautListe = 150;
  const ranger = () => [...items].sort((a, b) => POIDS[b.niveau] - POIDS[a.niveau]).forEach((it, r) => { it.rang = r; });
  // En 3D, une exigence proche paraît plus grande qu'une lointaine : on compte avec sa taille à l'écran.
  const lw = (it) => it.w * (it.e || 1), lh = (it) => it.h * (it.e || 1);
  function zones() {
    const s = scene.getBoundingClientRect(), a = scene.querySelector(".jeu-aide").getBoundingClientRect(), c = scene.querySelector(".jeu-compte").getBoundingClientRect();
    basLibre = a.top - s.top - 8;
    obstacles = [{ x0: c.left - s.left - 12, y0: -999, x1: 9999, y1: c.bottom - s.top + 12 }];                     // le score, en haut à droite
    if (!fiche.hidden && !etroit) { const f = fiche.getBoundingClientRect(); obstacles.push({ x0: -999, y0: f.top - s.top - 14, x1: f.right - s.left + 14, y1: 9999 }); }   // la fiche, en bas à gauche
    // En 3D, le texte des exigences n'a pas de fond : tant que le titre est là, elles en font le tour au lieu de passer dessus.
    if (vue) { const z = document.createRange(); z.selectNodeContents(scene.querySelector(".jeu-titre")); const r = z.getBoundingClientRect();
      if (r.width && etroit) hautListe = r.bottom - s.top + 34;
      else if (r.width && !pose) obstacles.push({ x0: r.left - s.left - 16, y0: r.top - s.top - 4, x1: r.right - s.left + 16, y1: r.bottom - s.top + 10 }); }
    const mq = scene.querySelector(".jeu-marque"), m = mq && mq.getBoundingClientRect();
    if (m && m.width) obstacles.push({ x0: -999, y0: -999, x1: m.right - s.left + 10, y1: m.bottom - s.top + 8 });                                                          // la signature, en haut à gauche
    places = null;
  }
  // Une exigence qui recouvre un obstacle en sort par le côté le plus proche.
  function ecarter(it, o, pas) {
    const l = it.x - lw(it) / 2, r = it.x + lw(it) / 2, t = it.y - lh(it) / 2, b = it.y + lh(it) / 2;
    if (r <= o.x0 || l >= o.x1 || b <= o.y0 || t >= o.y1) return;
    const d = [r - o.x0, o.x1 - l, b - o.y0, o.y1 - t], k = d.indexOf(Math.min(...d)), m = Math.max(Math.min(d[k], 1.5), d[k] * pas);
    if (k === 0) { it.x -= m; it.vx = Math.min(it.vx, 0); } else if (k === 1) { it.x += m; it.vx = Math.max(it.vx, 0); }
    else if (k === 2) { it.y -= m; it.vy = Math.min(it.vy, 0); } else { it.y += m; it.vy = Math.max(it.vy, 0); }
  }
  // La place qu'une exigence vise ne tombe jamais sous le score ou la fiche : elle glisse au bord le plus proche.
  // (Sans cela l'exigence tire vers une place cachée, et sur un appareil lent elle finit en partie dessous.)
  function degager(it, x, y) {
    const mw = lw(it) / 2, mh = lh(it) / 2;
    obstacles.forEach((o) => {
      const d = [x + mw - o.x0, o.x1 - (x - mw), y + mh - o.y0, o.y1 - (y - mh)], m = Math.min(...d);
      if (m <= 0) return;
      const k = d.indexOf(m); if (k === 0) x -= m; else if (k === 1) x += m; else if (k === 2) y -= m; else y += m;
    });
    const bord = mw + (vue ? 26 : 6);                          // ni hors du cadre : sinon elle tire sans fin vers une place qu'elle ne peut pas atteindre
    return [Math.max(bord, Math.min(W - bord, x)), y];
  }

  /* ---------- le score, avec la règle de l'atelier ---------- */
  const couv = (it) => (it.si ? 1 : it.dans);
  function calc(lu, f = couv) {
    let gagne = 0, possible = 0, elim = false;
    for (const it of items) { possible += POIDS[it.niveau]; if (!lu(it)) continue; gagne += POIDS[it.niveau] * f(it); if (it.elim && f(it) === 0) elim = true; }
    const s = Math.round((gagne / possible) * 100);
    return { s: elim ? Math.min(s, 49) : s, plafond: elim };
  }
  const tous = () => true;
  // Ce que gagnerait le score si cette exigence seule devenait « présente ».
  const gain = (it) => calc(tous, (i) => (i === it ? 1 : couv(i))).s - calc(tous, (i) => (i === it ? it.dans : couv(i))).s;

  function compte() {
    const lues = items.filter((i) => i.statut), touchees = items.filter((i) => i.touchee).length, score = $("jeu-score"), detail = $("jeu-detail"), suite = $("jeu-suite");
    suite.hidden = !(pose && lues.length === items.length);
    if (!lues.length) {
      score.textContent = "–";
      detail.textContent = touchees ? `${touchees} / ${items.length} touchées · posez le CV` : "Posez le CV";
      zones(); return;
    }
    const r = calc((i) => !!i.statut);
    score.textContent = r.s + " %";
    if (lues.length < items.length) detail.textContent = `${lues.length} / ${items.length} exigences lues`;
    else if (items.some((i) => i.si)) detail.textContent = "Simulation : si c'était vrai et écrit";
    else if (r.plafond) detail.textContent = "Plafonné à 49 % : un critère éliminatoire manque";
    else { const n = (s) => items.filter((i) => i.statut === s).length; detail.textContent = `${n("present")} présentes, ${n("partiel")} en partie, ${n("absent")} à combler`; }
    zones();
  }

  /* ---------- la fiche d'une exigence ---------- */
  function majFiche() {
    const it = choisie; items.forEach((i) => { i.el.classList.toggle("choisie", i === it); i.el.setAttribute("aria-expanded", String(i === it)); });
    if (!it) { fiche.hidden = true; scene.classList.remove("ouverte"); zones(); return; }
    fiche.hidden = false; scene.classList.add("ouverte");
    fiche.dataset.niveau = it.niveau; fiche.dataset.statut = it.statut || "";
    $("jf-niveau").textContent = NIVEAU[it.niveau] + (it.elim ? " · éliminatoire" : "");
    $("jf-titre").textContent = it.texte;
    $("jf-offre").textContent = `« ${it.o} »`;
    const bloc = $("jf-cv-bloc"), verdict = $("jf-verdict"), regle = $("jf-regle"), si = $("jf-si"), gainEl = $("jf-gain"), poserB = $("jf-poser");
    bloc.hidden = !(it.statut && it.cv); if (it.cv) $("jf-cv").textContent = `« ${it.cv} »`;
    poserB.hidden = !!pose;
    const manque = it.statut === "partiel" || it.statut === "absent";
    regle.hidden = si.hidden = gainEl.hidden = !manque;
    if (!it.statut) verdict.textContent = pose ? "Le CV arrive : lecture en cours." : "Le CV n'est pas encore posé : on ne sait pas s'il le prouve.";
    else if (it.statut === "present") verdict.textContent = "Présent : compte en entier.";
    else if (it.statut === "partiel") verdict.textContent = "En partie : compte pour moitié. " + (it.m || "");
    else verdict.textContent = it.elim ? "Absent du CV, et éliminatoire : tant qu'il manque, le score reste plafonné à 49 %." : "Absent du CV : rien n'y correspond.";
    if (!manque) { zones(); return; }
    const gn = gain(it), apres = calc(tous, (i) => (i === it ? 1 : couv(i))).s;
    si.setAttribute("aria-pressed", String(!!it.si));
    si.textContent = it.si ? "Retirer la simulation" : "Et si c'était vrai et écrit ?";
    gainEl.classList.toggle("nul", gn <= 0);
    gainEl.textContent = gn > 0 ? `+${gn} point${gn > 1 ? "s" : ""} : ${apres - gn} % → ${apres} %`
      : calc(tous, (i) => (i === it ? 1 : couv(i))).plafond ? "Sans effet tant qu'un critère éliminatoire manque." : "Sans effet sur le score arrondi.";
    zones();
  }
  // Au clavier, on passe dans la fiche (Échap ou « Fermer » ramène à l'exigence) ; à la souris ou au doigt, on reste sur l'eau.
  function ouvrir(it, clavier) { choisie = it; it.touchee = true; it.el.classList.add("touchee"); ondes.push({ x: it.x, y: it.y, r: 6, a: .5 }); majFiche(); compte(); redessiner(); if (clavier) fiche.focus(); }
  function fermer() { if (!choisie) return; choisie = null; majFiche(); redessiner(); }
  function marquer(it) {
    it.el.dataset.statut = it.statut || ""; if (!it.statut) delete it.el.dataset.statut;
    it.el.classList.toggle("si", !!it.si);
    it.tag.textContent = it.si ? "si c'était vrai" : it.statut ? ETAT[it.statut] : "";
    if (vue && it.w) { const avant = it.ox; mesurer1(it); it.x += (avant - it.ox) * (it.e || 1); }   // le mot ajouté change la largeur : la sphère ne doit pas bouger
    it.el.setAttribute("aria-label", `${it.texte}, ${NIVEAU[it.niveau].split(" · ")[0].toLowerCase()}${it.statut ? ", " + (it.si ? "simulé présent" : ETAT[it.statut]) : ""}`);
  }
  function lire(it) { it.statut = statutDe(it); it.flip = 1; marquer(it); compte(); if (choisie === it) majFiche(); }

  /* ---------- mise en place ---------- */
  function taille() {
    const r = scene.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    etroit = W < 560; scene.classList.toggle("etroit", etroit);
    if (!items.length) charger(offre);
    else {
      const avant = cotes(); mesurer(); items.forEach((it) => { it.x = Math.min(W - 20, it.x); it.y = Math.min(H - 20, it.y); });
      if (vue) { vue.taille(W, H); if (cotes() !== avant) vue.charger(items); }
    }
    zones();
  }
  // w, h : la taille du bouton · d : le diamètre de sa pastille (sa sphère, en 3D) · ox, oy : où elle se trouve par rapport au centre du bouton
  const mesurer1 = (it) => { const el = it.el, i = el.firstElementChild; it.w = el.offsetWidth; it.h = el.offsetHeight;
    it.d = i.offsetWidth; it.ox = i.offsetLeft + i.offsetWidth / 2 - it.w / 2; it.oy = i.offsetTop + i.offsetHeight / 2 - it.h / 2; };
  const mesurer = () => items.forEach(mesurer1);
  const cotes = () => items.map((it) => it.w + "x" + it.h).join();
  function charger(k) {
    offre = k; pose = null; choisie = null; ondes = []; scene.classList.remove("pose");
    boite.textContent = "";
    items = OFFRES[k].exig.map((x, i) => {
      const el = document.createElement("button"), tag = document.createElement("small");
      el.type = "button"; el.className = "exi"; el.dataset.niveau = x.n; if (x.elim) el.dataset.elim = "";
      el.append(document.createElement("i"), document.createTextNode(x.t), tag); boite.append(el);
      const a = (i / OFFRES[k].exig.length) * Math.PI * 2;
      const it = { texte: x.t, niveau: x.n, dans: x.d, elim: !!x.elim, o: x.o, cv: x.cv || "", m: x.m || "", el, tag, x: W / 2 + Math.cos(a) * W * .38, y: H / 2 + Math.sin(a) * H * .36,
        vx: 0, vy: 0, cap: a + Math.PI / 2, statut: null, flip: 0, seed: i * 1.7, w: 0, h: 0 };
      brancher(it); marquer(it); return it;
    });
    mesurer();
    if (vue) { vue.taille(W, H); vue.charger(items); }
    ranger();
    document.querySelectorAll("#jeu-offres button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    $("jeu-poser").hidden = false; $("jeu-reset").hidden = true;
    majFiche(); compte(); redessiner();
  }
  function poser(x, y) {
    pose = { x, y, t: performance.now() }; scene.classList.add("pose");
    $("jeu-poser").hidden = true; $("jeu-reset").hidden = false;
    ondes.push({ x, y, r: 0, a: .7, fort: true });
    items.forEach((it) => { it.attire = true; });
    const angle = (it) => (Math.atan2(it.y - y, it.x - x) + Math.PI * 2) % (Math.PI * 2);
    if (vue) ranger(); else [...items].sort(etroit ? (a, b) => a.y - b.y : (a, b) => angle(a) - angle(b)).forEach((it, r) => { it.rang = r; });
    if (choisie) majFiche();
    zones(); redessiner();
  }
  // Où chaque exigence vient se ranger : en couronne autour du CV, en colonne sur téléphone.
  // En 3D, une fois le CV posé, chaque exigence a sa place autour de lui : les plus lourdes d'abord, dans le sens des aiguilles d'une montre,
  // sur la part de l'ovale que ni le score ni la fiche ne couvrent. Les places ne tournent pas : ce qu'on vise ne bouge plus sous le doigt.
  let places = null;
  function placer() {
    const rx = Math.min(W * .37, 420), ry = Math.min(H * .34, 230), mw = Math.max(...items.map(lw)) / 2 + 8, mh = 30, N = 360, libres = [];
    // Deux libellés côte à côte demandent plus de place que deux libellés l'un sous l'autre :
    // on compte la place en largeurs en haut et en bas de l'ovale, en hauteurs sur ses côtés.
    const LX = items.reduce((a, it) => a + lw(it), 0) / items.length + 16, LY = Math.max(...items.map(lh)) + 14;
    let cumul = 0, avant = null, kAvant = -1;
    for (let k = 0; k < N; k++) {
      const a = -Math.PI / 2 + (k / N) * Math.PI * 2, x = pose.x + Math.cos(a) * rx, y = pose.y + Math.sin(a) * ry;
      if (obstacles.some((o) => x + mw > o.x0 && x - mw < o.x1 && y + mh > o.y0 && y - mh < o.y1)) continue;
      // (par-dessus le score ou la fiche, deux voisines sont déjà séparées : ce saut ne compte que pour une place)
      if (avant) { const pas = Math.max(Math.abs(x - avant[0]) / LX, Math.abs(y - avant[1]) / LY); cumul += k - kAvant > 1 ? Math.min(pas, 1) : pas; }
      libres.push([x, y, cumul]); avant = [x, y]; kAvant = k;
    }
    places = libres.length >= items.length ? items.map((_, r) => { const c = ((r + .5) / items.length) * cumul, j = libres.findIndex((l) => l[2] >= c);
      return j < 0 ? libres[libres.length - 1] : j && c - libres[j - 1][2] < libres[j][2] - c ? libres[j - 1] : libres[j]; }) : [];   // la place libre la plus proche, d'un côté ou de l'autre d'un obstacle
  }
  function cible(it, t) {
    const i = it.rang;
    if (liste()) { const bas = (basLibre || H - 120) - 22; return [40 - it.ox * (it.e || 1), hautListe + i * ((bas - hautListe) / (items.length - 1))]; }
    if (etroit) { const haut = 128, bas = (basLibre || H - 120) - 22; return [W / 2 + Math.sin(i * 1.3 + t / 2000) * 14, haut + i * ((bas - haut) / (items.length - 1))]; }
    if (vue) { if (!places) placer(); if (places[i]) return places[i]; }
    const ang = (i / items.length) * Math.PI * 2 + (vue ? 0 : t / 6000);
    return [pose.x + Math.cos(ang) * Math.min(W * .37, 420), pose.y + Math.sin(ang) * Math.min(H * .34, 230)];
  }

  /* ---------- toucher, attraper, lancer ---------- */
  const pos = (e, it) => { const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return vue ? vue.repos(x, y, items.indexOf(it)) : { x, y }; };
  function brancher(it) {
    const el = it.el; let depart = null;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") it.survol = true; });
    el.addEventListener("pointerleave", () => { it.survol = false; });
    el.addEventListener("pointerdown", (e) => { if (e.button) return; depart = { x: e.clientX, y: e.clientY }; it.glissee = false; try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener("pointermove", (e) => {
      if (!depart) return;
      if (!it.glissee && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > 7) { it.glissee = true; it.tenue = true; el.classList.add("tenue"); }
      if (!it.glissee) return;
      const p = pos(e, it); it.vx = Math.max(-18, Math.min(18, (p.x - it.x) * .6)); it.vy = Math.max(-18, Math.min(18, (p.y - it.y) * .6)); it.x = p.x; it.y = p.y;
      if (calme) redessiner();
    });
    const fin = () => { if (!depart) return; depart = null; if (it.tenue) { it.tenue = false; el.classList.remove("tenue"); ondes.push({ x: it.x, y: it.y, r: 4, a: .45 }); } };
    el.addEventListener("pointerup", fin); el.addEventListener("pointercancel", fin);
    el.setAttribute("aria-controls", "jeu-fiche");
    el.addEventListener("click", (e) => { if (it.glissee) { it.glissee = false; return; } if (choisie === it) fermer(); else ouvrir(it, e.detail === 0); });
  }

  /* ---------- dessin ---------- */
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
    const tri = !!vue;                                       // en 3D, on ne peint rien ici : on calcule, la vue affiche
    if (!tri) g.clearRect(0, 0, W, H);
    // la lueur floue suit la souris, puis se pose sur le CV
    // (en 3D sur petit écran, les exigences se rangent en colonne : la lumière du CV se place au-dessus d'elles)
    const enListe = liste(), cx = enListe ? (pose ? W * .25 : W / 2) : pose ? pose.x : souris.actif ? souris.x : W / 2, cy = enListe ? hautListe - (pose ? 84 : 92) : pose ? pose.y : souris.actif ? souris.y : H * .46;
    if (!lueur.ok || !dt) { lueur.x = cx; lueur.y = cy; lueur.ok = true; } else { lueur.x += (cx - lueur.x) * .06 * dt; lueur.y += (cy - lueur.y) * .06 * dt; }
    if (!tri) {
      const R = Math.min(W, H) * (pose ? .5 : .42) * (1 + Math.sin(t / 1300) * .04), lg = g.createRadialGradient(lueur.x, lueur.y, 0, lueur.x, lueur.y, R);
      lg.addColorStop(0, "rgba(255,228,184,.95)"); lg.addColorStop(.22, "rgba(255,160,112,.8)"); lg.addColorStop(.48, "rgba(226,92,168,.45)");
      lg.addColorStop(.74, "rgba(132,82,206,.2)"); lg.addColorStop(1, "rgba(132,82,206,0)");
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
    }
    // ondes
    ondes = ondes.filter((o) => o.a > .01);
    ondes.forEach((o) => {
      o.r += (o.fort ? 5 : 2.2) * dt; o.a *= o.fort ? .975 : .94;
      if (tri) return;
      g.strokeStyle = `rgba(255,246,236,${o.a * .7})`; g.lineWidth = o.fort ? 2 : 1.2;
      g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * .62, 0, 0, Math.PI * 2); g.stroke();
    });
    // les pastilles ne se chevauchent pas : elles se poussent doucement
    if (!(pose && etroit) && !enListe) for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j], dx = b.x - a.x, dy = b.y - a.y, mx = (lw(a) + lw(b)) / 2 + 10 - Math.abs(dx), my = (lh(a) + lh(b)) / 2 + 12 - Math.abs(dy);
      if (mx > 0 && my > 0) { const f = Math.min(mx, my) * .5, sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, fa = a.tenue ? 0 : b.tenue ? 2 : 1, fb = b.tenue ? 0 : a.tenue ? 2 : 1;
        if (my < mx) { a.y -= sy * f * fa; b.y += sy * f * fb; } else { a.x -= sx * f * fa; b.x += sx * f * fb; } }
    }
    items.forEach((it) => {
      const m = lw(it) / 2 + (tri ? 26 : 6); it.x = Math.max(m, Math.min(W - m, it.x)); it.y = Math.max(30, Math.min((basLibre || H - 62) - lh(it) / 2, it.y));
      if (!it.tenue && !(pose && etroit) && !enListe) obstacles.forEach((o) => ecarter(it, o, calme ? 1 : .2));
    });
    // le fil entre l'exigence ouverte et le CV
    if (!tri && pose && !etroit && choisie && choisie.statut) {
      g.save(); g.setLineDash([3, 6]); g.lineWidth = 1.4; g.strokeStyle = "rgba(255,246,236,.75)"; g.beginPath(); g.moveTo(pose.x, pose.y); g.lineTo(choisie.x, choisie.y); g.stroke(); g.restore();
    }
    if (!tri && pose && !etroit) dessinerPapier(pose.x, pose.y, t);
    // exigences
    items.forEach((it) => {
      if (!it.tenue) {
        if (it.attire && pose) {
          const [tx, ty] = etroit || enListe ? cible(it, t) : degager(it, ...cible(it, t));
          // Une exigence pas encore lue ne s'arrête pas sous la souris : elle va jusqu'au CV (3 s au plus).
          if (!it.survol || !it.statut) { const k = etroit ? .006 : .0035; it.vx += (tx - it.x) * k * dt; it.vy += (ty - it.y) * k * dt; }
          // (en liste, elles sont déjà en place : la lumière les lit l'une après l'autre, de haut en bas)
          const lisible = enListe ? t - pose.t > 400 + it.rang * 230 : Math.hypot(tx - it.x, ty - it.y) < 40 || t - pose.t > 3000;
          if (!it.statut && (lisible || calme)) { lire(it); ondes.push({ x: it.x, y: it.y, r: 0, a: .5 }); }
        } else if (enListe) {
          const [tx, ty] = cible(it, t); it.vx += (tx - it.x) * .01 * dt; it.vy += (ty - it.y) * .01 * dt;
        } else if (!it.survol) {
          it.cap += (Math.sin(t / 1400 + it.seed) * .012) * dt;
          it.vx += Math.cos(it.cap) * .028 * dt; it.vy += Math.sin(it.cap) * .028 * dt;
          // rester dans le cadre
          const m = 70; if (it.x < m) it.vx += .08 * dt; if (it.x > W - m) it.vx -= .08 * dt; if (it.y < m) it.vy += .08 * dt; if (it.y > H - m) it.vy -= .08 * dt;
        }
        // la souris fait un peu de houle : l'exigence s'écarte à peine, et s'arrête dès qu'on la survole
        if (souris.actif && !it.survol && !(pose && etroit) && !enListe) { const dx = it.x - souris.x, dy = it.y - souris.y, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0) { const f = (120 - d) / 120 * .2 * dt; it.vx += dx / d * f; it.vy += dy / d * f; } }
        const frein = it.survol && !(it.attire && pose && !it.statut) ? .7 : .94; it.vx *= frein; it.vy *= frein; it.x += it.vx * dt; it.y += it.vy * dt;
        if (Math.hypot(it.vx, it.vy) > 1.4 && Math.random() < .05 * dt) ondes.push({ x: it.x, y: it.y + 14, r: 4, a: .35 });
      }
      it.flip = Math.max(0, it.flip - .03 * dt);
      if (tri) return;
      const rot = it.tenue ? 0 : Math.max(-.18, Math.min(.18, it.vx * .03)) + (dt ? Math.sin(t / 800 + it.seed) * .03 : 0), ech = 1 + it.flip * .12 + (it.tenue ? .06 : 0);
      it.el.style.transform = `translate3d(${(it.x - it.w / 2).toFixed(1)}px,${(it.y - it.h / 2).toFixed(1)}px,0) rotate(${rot.toFixed(3)}rad) scale(${ech.toFixed(3)})`;
    });
    if (!tri) return;
    // La vue affiche, et dit où chaque sphère se trouve à l'écran : le bouton (son texte) se pose à côté, à la même taille.
    if (!vue.rendre({ t, items, pose, ondes, choisie, lueur, souris, etroit, plat: enListe })) { demonter3d(); return; }
    items.forEach((it) => {
      it.el.style.transform = `translate3d(${(it.sx - it.w / 2).toFixed(1)}px,${(it.sy - it.h / 2).toFixed(1)}px,0) scale(${(it.e || 1).toFixed(3)})`;
      it.el.style.opacity = (.74 + .26 * it.net).toFixed(2);                       // ce qui est loin s'efface un peu, sans cesser d'être lisible
    });
    if (pose) motCV.style.transform = `translate3d(${lueur.sx.toFixed(1)}px,${lueur.sy.toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  const lancer = () => { if (!raf && vu && !calme) { t0 = 0; raf = requestAnimationFrame(frame); } };
  // Animations réduites : pas de mouvement, on dessine l'état (avant ou après le CV posé) d'un coup.
  function statique() {
    if (pose) items.forEach((it) => { if (!it.tenue) [it.x, it.y] = cible(it, 0); if (!it.statut) lire(it); });
    ondes = []; dessiner(0, 0);
  }
  function redessiner() { if (calme) statique(); else { if (!raf) dessiner(performance.now(), 0); lancer(); } }

  /* ---------- la scène ---------- */
  scene.addEventListener("pointermove", (e) => { const p = pos(e); if (souris.actif && Math.hypot(p.x - souris.x, p.y - souris.y) > 26) ondes.push({ x: p.x, y: p.y, r: 2, a: .32 }); Object.assign(souris, p, { actif: e.pointerType === "mouse" }); });
  scene.addEventListener("pointerleave", () => { souris.actif = false; });
  scene.addEventListener("click", (e) => {
    if (e.target.closest("button, a, .jeu-fiche, .jeu-compte, .jeu-aide")) return;
    if (choisie) { fermer(); return; }              // un clic à côté referme d'abord la fiche
    const p = pos(e); poser(p.x, p.y);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && choisie) { const el = choisie.el, dedans = scene.contains(document.activeElement) || document.activeElement === document.body; fermer(); if (dedans) el.focus(); } });
  $("jf-fermer").addEventListener("click", () => { const el = choisie?.el; fermer(); el?.focus(); });
  $("jf-poser").addEventListener("click", () => { poser(W / 2, etroit ? H / 2 : H * .46); fiche.focus(); });
  $("jeu-poser").addEventListener("click", () => { poser(W / 2, etroit ? H / 2 : H * .46); $("jeu-reset").focus(); });
  $("jf-si").addEventListener("click", () => { const it = choisie; if (!it) return; it.si = !it.si; it.flip = 1; marquer(it); compte(); majFiche(); redessiner(); });
  $("jeu-reset").addEventListener("click", () => { charger(offre); $("jeu-poser").focus(); });
  const choix = $("jeu-offres");
  OFFRES.forEach((o, k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = o.nom; b.setAttribute("aria-pressed", String(k === 0)); b.addEventListener("click", () => charger(k)); choix.append(b); });

  /* ---------- la 3D ---------- */
  // Montée à l'approche de la scène, si le navigateur sait faire et si l'on n'a demandé ni calme ni économie de données.
  const motCV = $("jeu-cv"); let demandee = false;
  function monter3d() {
    if (demandee || calme || navigator.connection?.saveData) return; demandee = true;
    // On vérifie que la carte graphique répond vraiment avant de télécharger la 3D : sinon on garde la version à plat, sans rien charger.
    try { const gl = window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"); if (!gl) return; gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { return; }
    import("./jeu3d.min.mjs?v=1").then((m) => m.creer({ version: "1" })).then((v) => {
      scene.prepend(v.toile); vue = v; scene.classList.add("tri");
      const pret = () => { mesurer(); v.taille(W, H); v.charger(items); zones(); if (liste()) { ranger(); items.forEach((it) => { [it.x, it.y] = cible(it, 0); it.vx = it.vy = 0; }); } };   // en 3D les boutons changent de forme : on remesure
      pret(); dessiner(performance.now(), 0); lancer();
      document.fonts?.ready.then(() => { if (vue === v) pret(); });
    }).catch(() => {});                                       // pas de 3D possible : la version à plat reste en place
  }
  function demonter3d() {
    if (!vue) return; vue.detruire(); vue = null; scene.classList.remove("tri");
    items.forEach((it) => { it.e = 1; it.el.style.opacity = ""; }); mesurer(); redessiner();
  }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); monter3d(); } }, { rootMargin: "700px" }).observe(scene);

  new ResizeObserver(() => { taille(); if (calme) statique(); }).observe(scene);
  new IntersectionObserver((es) => { vu = es[0].isIntersecting; if (vu) redessiner(); }, { threshold: .05 }).observe(scene);
  if (document.fonts?.ready) document.fonts.ready.then(() => { mesurer(); if (calme) statique(); });
  taille();
})();
