// Scène interactive de l'accueil : « Une offre, ce sont des exigences. Touchez-les. »
// Chaque exigence d'une offre d'exemple est une sphère : plus elle pèse, plus elle est grande et proche. Le CV est la lumière.
// On touche une exigence (clic, doigt ou clavier) : elle s'ouvre et dit d'où elle vient dans l'offre et ce qu'elle pèse.
// On pose le CV : sa lumière va vers chaque exigence, l'une après l'autre, et éclaire ce qu'il prouve (en entier, à moitié, ou pas du tout).
// « Et si c'était vrai et écrit ? » montre ce que gagnerait le score, avec la même règle que l'atelier
// (obligatoire ×3, souhaitée ×2, atout ×1 ; « en partie » compte pour moitié ; un critère éliminatoire absent plafonne à 49 %).
// Rien n'est envoyé : offres et CV d'exemple, tout reste dans la page.
//
// Ce fichier fait tout sauf le dessin en 3D : la règle, la fiche, le clavier, la place de chaque exigence. Une exigence est un vrai bouton :
// sa sphère (<i>) et son texte. jeu3d.min.mjs (matières faites dans Blender : sources-3d/) vient dessiner les sphères et la lumière quand le
// navigateur le permet ; sinon la feuille de style dessine les mêmes sphères, aux mêmes places, et la lumière se peint sur la toile 2D.
(() => {
  const scene = document.getElementById("jeu-scene"); if (!scene) return;
  const $ = (id) => document.getElementById(id);
  const cv = scene.querySelector("canvas"), g = cv.getContext("2d"), boite = $("jeu-exis"), fiche = $("jeu-fiche"), boiteScore = $("jeu-compte"), motCV = $("jeu-cv"), titre = scene.querySelector(".jeu-titre");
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
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  let W = 0, H = 0, etroit = false, items = [], ondes = [], pose = null, choisie = null, offre = 0, vu = false, t0 = 0, raf = 0;
  let vue = null;                                              // la vue 3D, quand elle est montée
  const lueur = { x: 0, y: 0, ok: false }, souris = { x: -999, y: -999, actif: false };

  /* ---------- la place de chaque exigence ---------- */
  // Avant le CV : autour du titre. Après : en couronne autour de lui, sur des lignes régulières. Sur tablette et téléphone : en liste
  // (à droite de la lumière sur tablette, dessous sur téléphone).
  // Toujours dans le même ordre : les plus lourdes d'abord (dans le sens des aiguilles d'une montre, ou de haut en bas).
  // Rien ne passe sous le titre, le score ou la barre du bas, et deux libellés ne se touchent jamais.
  let obstacles = [], basLibre = 0, hautListe = 150, aPlacer = true, enListe = false;
  const cadreDe = (el, m = 0) => { const s = scene.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x0: r.left - s.left - m, y0: r.top - s.top - m, x1: r.right - s.left + m, y1: r.bottom - s.top + m }; };
  function zones() {
    basLibre = cadreDe(scene.querySelector(".jeu-aide")).y0;
    const portee = document.createRange(); portee.selectNodeContents(titre); const t = cadreDe(portee);
    hautListe = t.y1 + (etroit ? 32 : 58);
    obstacles = [];
    if (!enListe) {
      if (pose) obstacles.push({ ...cadreDe(boiteScore, 12), y0: -999, x1: 9999 });
      else obstacles.push({ x0: t.x0 - 18, y0: t.y0 - 20, x1: t.x1 + 18, y1: t.y1 + 18 });
      obstacles.push({ ...cadreDe(scene.querySelector(".jeu-marque"), 12), x0: -999, y0: -999 });
    }
    aPlacer = true;
  }
  const DEPART = [[.56, .105], [.72, .185], [.585, .262], [.7, .7], [.55, .795], [.445, .74], [.33, .835], [.27, .66], [.3, .245], [.43, .135]];   // en parts de la scène
  function placer() {
    aPlacer = false;
    const l = [...items].sort((a, b) => a.rang - b.rang), bas = basLibre - 12;
    if (enListe) {
      const x = etroit ? 38 : W * .49, pas = (bas - 16 - hautListe) / (l.length - 1);
      l.forEach((it, r) => { cote(it, false); it.tx = x - it.ox; it.ty = hautListe + r * pas - it.oy; });
    } else if (!pose) {
      l.forEach((it, r) => { const [x, y] = DEPART[r % DEPART.length]; cote(it, x < .5); it.tx = x * W - it.ox; it.ty = y * H - it.oy; });
      detendre(l, bas);
    } else {
      // la couronne : la moitié des exigences de chaque côté, à hauteurs égales
      const long = Math.max(...l.map((it) => it.w - it.d / 2)), rx = borne(W / 2 - long - 24, 96, 250), ry = Math.min(H * .36, 260, pose.y - 50, bas - pose.y - 24), n = l.length, d = Math.ceil(n / 2);
      l.forEach((it, r) => {
        const droite = r < d, k = droite ? (r + .5) / d : (n - 1 - r + .5) / (n - d), y = -1 + 2 * k, x = Math.sqrt(1 - y * y) * (droite ? 1 : -1);
        cote(it, !droite); it.tx = pose.x + x * rx - it.ox; it.ty = pose.y + y * ry - it.oy;
      });
      detendre(l, bas);
    }
    voiler();
  }
  // La fiche s'ouvre du côté opposé à l'exigence touchée : on garde les deux sous les yeux. Celles qu'elle recouvre s'effacent, et reviennent quand on la ferme.
  function voiler() {
    const ouverte = !fiche.hidden && !!choisie, f = ouverte && cadreDe(fiche, 8), c = cadreDe(boiteScore);
    boiteScore.classList.toggle("reduit", ouverte && f.x1 > c.x0 && f.y0 < c.y0 + boiteScore.scrollHeight);
    items.forEach((it) => {
      it.voile = ouverte && (etroit || (it !== choisie && it.tx + it.w / 2 > f.x0 && it.tx - it.w / 2 < f.x1 && it.ty + it.h / 2 > f.y0 && it.ty - it.h / 2 < f.y1));
      it.el.classList.toggle("voilee", it.voile);
    });
  }
  // Les libellés n'ont pas tous la même longueur : ceux qui se gênent s'écartent, puis tout le monde rentre dans le cadre.
  function detendre(l, bas) {
    for (let n = 0; n < 140; n++) {
      let bouge = false;
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i], b = l[j], dx = b.tx - a.tx, dy = b.ty - a.ty, mx = (a.w + b.w) / 2 + 24 - Math.abs(dx), my = (a.h + b.h) / 2 + 12 - Math.abs(dy);
        if (mx <= 0 || my <= 0) continue;
        bouge = true;
        if (my <= mx) { const f = my / 2 * (dy < 0 ? -1 : 1); a.ty -= f; b.ty += f; } else { const f = mx / 2 * (dx < 0 ? -1 : 1); a.tx -= f; b.tx += f; }
      }
      l.forEach((it) => {
        const mw = it.w / 2, mh = it.h / 2;
        obstacles.forEach((o) => {
          const d = [it.tx + mw - o.x0, o.x1 - it.tx + mw, it.ty + mh - o.y0, o.y1 - it.ty + mh], m = Math.min(...d), k = d.indexOf(m);
          if (m <= .5) return;
          bouge = true; if (k === 0) it.tx -= m; else if (k === 1) it.tx += m; else if (k === 2) it.ty -= m; else it.ty += m;
        });
        it.tx = borne(it.tx, mw + 20, W - mw - 20); it.ty = borne(it.ty, mh + 18, bas - mh);
      });
      if (!bouge) break;
    }
  }
  // Le texte se lit du côté opposé au centre : à gauche de sa sphère dans la moitié gauche, à droite dans l'autre.
  function cote(it, gauche) {
    if (it.gauche === gauche) return;
    const premiere = it.gauche === undefined, avant = it.ox; it.gauche = gauche; it.el.classList.toggle("gauche", gauche); mesurer1(it);
    if (premiere) return;
    it.x += avant - it.ox;                                     // la sphère, elle, ne bouge pas
    if (!calme) it.el.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
  }
  // w, h : la taille du bouton · d : le diamètre de sa sphère · ox, oy : où elle se trouve par rapport au centre du bouton
  function mesurer1(it) {
    const el = it.el, i = el.firstElementChild; it.w = el.offsetWidth; it.h = el.offsetHeight;
    it.d = i.offsetWidth; it.ox = i.offsetLeft + i.offsetWidth / 2 - it.w / 2; it.oy = i.offsetTop + i.offsetHeight / 2 - it.h / 2;
  }
  const mesurer = () => items.forEach(mesurer1);
  const installer = () => { if (aPlacer) placer(); items.forEach((it) => { it.x = it.tx; it.y = it.ty; it.vx = it.vy = 0; }); };   // en place, d'un coup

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

  // Le score se lit avec sa légende : combien de sphères en pleine lumière, à moitié, dans l'ombre.
  function compte() {
    const lues = items.filter((i) => i.statut), fini = lues.length === items.length, n = (s) => lues.filter((i) => (i.si ? "present" : i.statut) === s).length;
    boiteScore.classList.toggle("vide", !pose); boiteScore.setAttribute("aria-busy", String(!!pose && !fini));      // une lecture à voix haute attend la fin
    $("jeu-suite").hidden = !(pose && fini);
    const r = calc((i) => !!i.statut), p = n("present");
    $("jeu-score").textContent = r.s + "\u00a0%";
    $("jl-present").textContent = `${p} présente${p > 1 ? "s" : ""}`; $("jl-partiel").textContent = `${n("partiel")} en partie`; $("jl-absent").textContent = `${n("absent")} à combler`;
    const simule = fini && items.some((i) => i.si), plafond = fini && !simule && r.plafond, d = $("jeu-detail");
    $("jeu-cap").textContent = simule ? "Score simulé" : plafond ? "Score plafonné" : "Score"; boiteScore.classList.toggle("dit", simule || plafond);
    d.textContent = simule ? "si c'était vrai et écrit" : plafond ? "dont 1 éliminatoire" : ""; d.hidden = !d.textContent;
    zones();
  }

  /* ---------- la fiche d'une exigence ---------- */
  function majFiche() {
    const it = choisie; items.forEach((i) => { i.el.classList.toggle("choisie", i === it); i.el.setAttribute("aria-expanded", String(i === it)); });
    if (!it) { fiche.hidden = true; scene.classList.remove("ouverte"); zones(); return; }
    fiche.hidden = false; scene.classList.add("ouverte"); fiche.classList.toggle("droite", !enListe && it.gauche);
    fiche.dataset.niveau = it.niveau; fiche.dataset.statut = it.si ? "present" : it.statut || "";
    $("jf-niveau").textContent = it.elim ? NIVEAU[it.niveau].replace("Obligatoire", "Éliminatoire") : NIVEAU[it.niveau];
    $("jf-titre").textContent = it.texte;
    $("jf-offre").textContent = `«\u00a0${it.o}\u00a0»`;
    const bloc = $("jf-cv-bloc"), verdict = $("jf-verdict"), regle = $("jf-regle"), si = $("jf-si"), gainEl = $("jf-gain"), poserB = $("jf-poser");
    bloc.hidden = !(it.statut && it.cv); if (it.cv) $("jf-cv").textContent = `«\u00a0${it.cv}\u00a0»`;
    poserB.hidden = !!pose;
    const manque = it.statut === "partiel" || it.statut === "absent";
    regle.hidden = si.hidden = gainEl.hidden = !manque;
    verdict.dataset.statut = it.statut || "";
    const dire = (t) => { verdict.textContent = espaces(t); };
    if (!it.statut) dire(pose ? "Le CV arrive : lecture en cours." : "Le CV n'est pas encore posé : on ne sait pas s'il le prouve.");
    else if (it.statut === "present") dire("Présent : compte en entier.");
    else if (it.statut === "partiel") dire("En partie : compte pour moitié. " + (it.m || ""));
    else dire(it.elim ? "Absent du CV, et éliminatoire : tant qu'il manque, le score reste plafonné à 49 %." : "Absent du CV : rien n'y correspond.");
    if (!manque) { zones(); return; }
    const gn = gain(it), apres = calc(tous, (i) => (i === it ? 1 : couv(i))).s;
    si.setAttribute("aria-pressed", String(!!it.si));
    si.textContent = it.si ? "Retirer la simulation" : espaces("Et si c'était vrai et écrit ?");
    gainEl.classList.toggle("nul", gn <= 0);
    gainEl.textContent = gn > 0 ? espaces(`+${gn} point${gn > 1 ? "s" : ""} : ${apres - gn} % → ${apres} %`)
      : calc(tous, (i) => (i === it ? 1 : couv(i))).plafond ? "Sans effet tant qu'un critère éliminatoire manque." : "Sans effet sur le score arrondi.";
    zones();
  }
  const espaces = (t) => t.replace(/ ([:;?!%»→])/g, "\u00a0$1").replace(/([«→]) /g, "$1\u00a0");          // les espaces qui ne doivent pas se couper en fin de ligne
  // Au clavier, on passe dans la fiche (Échap ou « Fermer » ramène à l'exigence) ; à la souris ou au doigt, on reste dans la scène.
  function ouvrir(it, clavier) { choisie = it; ondes.push({ x: it.x + it.ox, y: it.y + it.oy, r: it.d / 2, a: .5 }); majFiche(); compte(); redessiner(); if (clavier) fiche.focus({ preventScroll: true }); }
  function fermer() { if (!choisie) return; choisie = null; majFiche(); redessiner(); }
  function marquer(it) {
    if (it.statut) it.el.dataset.statut = it.statut; else delete it.el.dataset.statut;
    it.el.classList.toggle("si", !!it.si);
    it.tag.textContent = it.si ? "si c'était vrai" : it.statut ? ETAT[it.statut] : "";
    if (it.w) { const ox = it.ox, oy = it.oy; mesurer1(it); it.x += ox - it.ox; it.y += oy - it.oy; }          // le mot ajouté change la taille du bouton : la sphère ne doit pas bouger
    it.el.setAttribute("aria-label", `${it.texte}, ${NIVEAU[it.niveau].split(" · ")[0].toLowerCase()}${it.statut ? ", " + (it.si ? "simulé présent" : ETAT[it.statut]) : ""}`);
  }
  function lire(it) { it.statut = statutDe(it); marquer(it); compte(); if (choisie === it) majFiche(); }

  /* ---------- mise en place ---------- */
  function taille() {
    const r = scene.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    etroit = W < 700; enListe = W < 900; scene.classList.toggle("etroit", etroit); scene.classList.toggle("liste", enListe);
    if (!items.length) { charger(offre); return; }
    if (vue) vue.taille(W, H);
    if (pose) pose.x = W / 2, pose.y = centre();
    mesurer(); zones(); installer(); redessiner();
  }
  const centre = () => (22 + (basLibre || H - 80)) / 2;
  function charger(k) {
    offre = k; pose = null; choisie = null; ondes = []; scene.classList.remove("pose", "ouverte");
    boite.textContent = ""; $("jeu-nom").textContent = OFFRES[k].nom;
    items = OFFRES[k].exig.map((x, i) => {
      const el = document.createElement("button"), mot = document.createElement("span"), tag = document.createElement("small");
      el.type = "button"; el.className = "exi"; el.dataset.niveau = x.n; if (x.elim) el.dataset.elim = "";
      mot.append(x.t, tag); el.append(document.createElement("i"), mot); boite.append(el);
      const it = { texte: x.t, niveau: x.n, dans: x.d, elim: !!x.elim, o: x.o, cv: x.cv || "", m: x.m || "", el, tag, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, vague: 1, statut: null, seed: i * 1.7, w: 0, h: 0, e: 1 };
      brancher(it); marquer(it); return it;
    });
    [...items].sort((a, b) => POIDS[b.niveau] - POIDS[a.niveau]).forEach((it, r) => { it.rang = r; });
    mesurer();
    if (vue) { vue.taille(W, H); vue.charger(items); }
    document.querySelectorAll("#jeu-offres button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    $("jeu-poser").hidden = false; $("jeu-reset").hidden = true;
    majFiche(); compte(); installer(); redessiner();
  }
  function poser() {
    if (pose) return;
    scene.classList.add("pose"); $("jeu-poser").hidden = true; $("jeu-reset").hidden = false;
    pose = { x: W / 2, y: centre(), t: performance.now() };
    const [x, y] = foyer(); ondes.push({ x, y, r: 0, a: .7, fort: true });
    if (choisie) majFiche();
    compte(); redessiner();
  }

  /* ---------- toucher, attraper ---------- */
  const pos = (e, it) => { const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return vue ? vue.repos(x, y, items.indexOf(it)) : { x, y }; };
  function brancher(it) {
    const el = it.el; let depart = null;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") it.survol = true; });
    el.addEventListener("pointerleave", () => { it.survol = false; });
    el.addEventListener("pointerdown", (e) => { if (e.button) return; const p = pos(e, it); depart = { x: e.clientX, y: e.clientY, dx: it.x - p.x, dy: it.y - p.y }; it.glissee = false; try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener("pointermove", (e) => {
      if (!depart) return;
      if (!it.glissee && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > 7) { it.glissee = true; it.tenue = true; el.classList.add("tenue"); }
      if (!it.glissee) return;
      const p = pos(e, it), x = p.x + depart.dx, y = p.y + depart.dy; it.vx = borne((x - it.x) * .6, -18, 18); it.vy = borne((y - it.y) * .6, -18, 18); it.x = x; it.y = y;
      if (calme) redessiner();
    });
    const fin = () => { if (!depart) return; depart = null; if (it.tenue) { it.tenue = false; el.classList.remove("tenue"); redessiner(); } };      // lâchée, elle revient à sa place
    el.addEventListener("pointerup", fin); el.addEventListener("pointercancel", fin);
    el.setAttribute("aria-controls", "jeu-fiche");
    el.addEventListener("click", (e) => { if (it.glissee) { it.glissee = false; return; } if (choisie === it) fermer(); else ouvrir(it, e.detail === 0); });
  }

  /* ---------- le mouvement ---------- */
  // Où va la lumière du CV. Avant qu'on le pose, elle suit le regard (la souris) ; ensuite elle tient le centre.
  // En liste : au-dessus sur téléphone ; à gauche sur tablette, et elle monte quand la fiche s'ouvre dessous.
  function foyer() {
    if (etroit) return pose ? [W * .25, hautListe * .48] : [W / 2, hautListe * .4];
    if (enListe) return [W * .24, choisie ? hautListe * .5 : H * .46];
    return pose ? [pose.x, pose.y] : souris.actif ? [souris.x, souris.y] : [W / 2, H * .47];
  }
  function frame(t) {
    if (!vu) { raf = 0; return; }
    const dt = Math.min(64, t - (t0 || t)) / 16.7; t0 = t;
    dessiner(t, dt);
    raf = requestAnimationFrame(frame);
  }
  function dessiner(t, dt) {
    if (aPlacer) placer();
    const [cx, cy] = foyer();
    if (!lueur.ok || !dt) { lueur.x = cx; lueur.y = cy; lueur.ok = true; } else { const k = 1 - Math.pow(.94, dt); lueur.x += (cx - lueur.x) * k; lueur.y += (cy - lueur.y) * k; }
    ondes.forEach((o) => { o.r += (o.fort ? 6 : 2.2) * dt; o.a *= Math.pow(o.fort ? .97 : .94, dt); });
    ondes = ondes.filter((o) => o.a > .01);
    items.forEach((it) => {
      if (!it.tenue) {
        // chacune flotte à peine autour de sa place, et s'arrête dès qu'on la regarde
        it.vague += ((it.survol || it === choisie ? 0 : 1) - it.vague) * Math.min(1, .08 * dt);
        const amp = (enListe ? 0 : pose ? 1.8 : 4.5) * it.vague, dx = it.tx + Math.sin(t / 2600 + it.seed) * amp - it.x, dy = it.ty + Math.cos(t / 3100 + it.seed * 1.3) * amp - it.y, frein = Math.pow(.88, dt);
        it.vx = (it.vx + dx * .006 * dt) * frein; it.vy = (it.vy + dy * .006 * dt) * frein; it.x += it.vx * dt; it.y += it.vy * dt;
      }
      // le CV posé, sa lumière lit les exigences l'une après l'autre, les plus lourdes d'abord
      if (pose && !it.statut && (calme || t - pose.t > 700 + it.rang * 175)) lire(it);
    });
    if (vue) {
      // la vue affiche, et dit où chaque sphère se trouve à l'écran : le texte se pose à côté, à la même taille
      if (!vue.rendre({ t, items, pose, ondes, choisie, lueur, souris, enListe, fige: calme })) { demonter3d(); return; }
    } else { peindre(t); items.forEach((it) => { it.sx = it.x; it.sy = it.y; it.e = it.net = 1; }); lueur.sx = lueur.x; lueur.sy = lueur.y; }
    items.forEach((it) => {
      it.el.style.transform = `translate3d(${(it.sx - it.w / 2).toFixed(1)}px,${(it.sy - it.h / 2).toFixed(1)}px,0) scale(${(it.e || 1).toFixed(3)})`;
      it.el.style.opacity = (.8 + .2 * it.net).toFixed(2);       // ce qui est loin s'efface un peu, sans cesser d'être lisible
    });
    if (pose) motCV.style.transform = `translate3d(${lueur.sx.toFixed(1)}px,${lueur.sy.toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  // Sans 3D : la même lumière, peinte sur la toile, et le rayon vers l'exigence ouverte. (Les sphères sont dessinées par la feuille de style.)
  function peindre(t) {
    g.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * (pose ? .5 : .42) * (1 + Math.sin(t / 1300) * .03), a = pose ? 1 : .55, lg = g.createRadialGradient(lueur.x, lueur.y, 0, lueur.x, lueur.y, R);
    const c = pose ? ["255,228,184", "255,160,112", "226,92,168"] : ["255,138,104", "232,92,120", "170,80,170"];
    lg.addColorStop(0, `rgba(${c[0]},${.95 * a})`); lg.addColorStop(.22, `rgba(${c[1]},${.8 * a})`); lg.addColorStop(.48, `rgba(${c[2]},${.45 * a})`); lg.addColorStop(.74, `rgba(132,82,206,${.2 * a})`); lg.addColorStop(1, "rgba(132,82,206,0)");
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    ondes.forEach((o) => { g.strokeStyle = `rgba(255,246,236,${o.a * .6})`; g.lineWidth = 1.2; g.beginPath(); g.arc(o.x, o.y, o.r, 0, Math.PI * 2); g.stroke(); });
    items.forEach((it) => { const x = it.x + it.ox, y = it.y + it.oy; it.el.style.setProperty("--a", (Math.atan2(lueur.y - y, lueur.x - x) * 180 / Math.PI + 270).toFixed(0) + "deg"); });
    if (pose && !etroit && choisie && !choisie.voile && (choisie.si || choisie.statut && choisie.dans)) {
      g.save(); if (!choisie.si && choisie.dans < 1) g.setLineDash([6, 7]); g.lineWidth = 2; g.strokeStyle = "rgba(255,241,220,.75)"; g.beginPath(); g.moveTo(lueur.x, lueur.y); g.lineTo(choisie.x + choisie.ox, choisie.y + choisie.oy); g.stroke(); g.restore();
    }
  }
  const lancer = () => { if (!raf && vu && !calme) { t0 = 0; raf = requestAnimationFrame(frame); } };
  // Animations réduites : pas de mouvement, on dessine l'état (avant ou après le CV posé) d'un coup.
  function statique() {
    if (pose) items.forEach((it) => { if (!it.statut) lire(it); });
    if (aPlacer) placer();
    items.forEach((it) => { if (!it.tenue) { it.x = it.tx; it.y = it.ty; } });
    ondes = []; dessiner(0, 0);
  }
  function redessiner() { if (calme) statique(); else { if (!raf) dessiner(performance.now(), 0); lancer(); } }

  /* ---------- la scène ---------- */
  scene.addEventListener("pointermove", (e) => { const p = pos(e); Object.assign(souris, p, { actif: e.pointerType === "mouse" }); });
  scene.addEventListener("pointerleave", () => { souris.actif = false; });
  scene.addEventListener("click", (e) => {
    if (e.target.closest("button, a, .jeu-fiche, .jeu-compte, .jeu-aide")) return;
    if (choisie) fermer(); else poser();              // un clic à côté referme d'abord la fiche
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && choisie) { const el = choisie.el, dedans = scene.contains(document.activeElement) || document.activeElement === document.body; fermer(); if (dedans) el.focus({ preventScroll: true }); } });
  $("jf-fermer").addEventListener("click", () => { const el = choisie?.el; fermer(); el?.focus({ preventScroll: true }); });
  $("jf-poser").addEventListener("click", () => { poser(); fiche.focus({ preventScroll: true }); });
  $("jeu-poser").addEventListener("click", () => { poser(); $("jeu-reset").focus({ preventScroll: true }); });
  $("jf-si").addEventListener("click", () => { const it = choisie; if (!it) return; it.si = !it.si; marquer(it); compte(); majFiche(); redessiner(); });
  $("jeu-reset").addEventListener("click", () => { charger(offre); $("jeu-poser").focus({ preventScroll: true }); });
  const choix = $("jeu-offres");
  OFFRES.forEach((o, k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = o.nom; b.setAttribute("aria-pressed", String(k === 0)); b.addEventListener("click", () => charger(k)); choix.append(b); });

  /* ---------- la 3D ---------- */
  // Montée à l'approche de la scène, si le navigateur sait faire et si l'on ne demande pas à économiser les données.
  // Avec les animations réduites, elle dessine la même image, sans mouvement.
  let demandee = false;
  function monter3d() {
    if (demandee || navigator.connection?.saveData) return; demandee = true;
    // On vérifie que la carte graphique répond vraiment avant de télécharger la 3D : sinon on garde la version sans 3D, sans rien charger.
    try { const gl = window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"); if (!gl) return; gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { return; }
    import("./jeu3d.min.mjs?v=1").then((m) => m.creer({ version: "1" })).then((v) => {
      scene.prepend(v.toile); vue = v; v.taille(W, H); v.charger(items); scene.classList.add("tri"); redessiner();
    }).catch(() => {});                                       // pas de 3D possible : la version sans 3D reste en place
  }
  function demonter3d() { if (!vue) return; vue.detruire(); vue = null; scene.classList.remove("tri"); redessiner(); }
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); monter3d(); } }, { rootMargin: "700px" }).observe(scene);

  let vuW = 0, vuH = 0;
  new ResizeObserver(() => { const w = scene.clientWidth, h = scene.clientHeight; if (w === vuW && h === vuH) return; vuW = w; vuH = h; taille(); }).observe(scene);
  new IntersectionObserver((es) => { vu = es[0].isIntersecting; if (vu) redessiner(); }, { threshold: .05 }).observe(scene);
  document.fonts?.ready.then(() => { mesurer(); zones(); installer(); redessiner(); });                  // la bonne police arrivée, les largeurs changent
  taille();
})();
