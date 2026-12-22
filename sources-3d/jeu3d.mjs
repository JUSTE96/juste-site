// Scène d'accueil en vraie 3D (three.js). Les matières viennent de Blender : voir fabriquer.py, à côté.
// jeu.js garde toute la logique (score, fiche, clavier, boutons) ; ce module ne fait qu'afficher, et dit à jeu.js
// où chaque sphère se trouve à l'écran, pour que le bouton qui porte son texte reste exactement à côté d'elle.
//
// Ce que la scène raconte, dans les images du site (des lumières floues sur un fond de nuit) :
//   une sphère     une exigence de l'offre. Sa taille est son poids : la surface de son disque vaut 3 pour une
//                  exigence obligatoire, 2 pour une souhaitée, 1 pour un atout. Les plus lourdes sont aussi les plus proches.
//   la lumière     le CV. Avant qu'on le pose, une braise qui suit le regard ; ensuite elle éclaire ce qu'il prouve :
//                  sphère en pleine lumière = présent, à moitié éclairée = en partie, restée dans l'ombre = à combler.
//   le rayon       il part du CV quand il lit une exigence, et la sphère s'allume quand il l'atteint. Il reste tant que
//                  l'exigence est ouverte (plein si elle est prouvée, en pointillé si c'est en partie).
//                  Rien dans le CV : pas de rayon.
//   la profondeur  ce qu'on regarde vient devant et devient net ; le reste recule et s'adoucit.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Vector2, Vector3, Vector4, Mesh, PlaneGeometry, SphereGeometry, BufferGeometry, BufferAttribute,
  ShaderMaterial, TextureLoader, NoColorSpace, NoToneMapping, CustomBlending, AddEquation, OneFactor, OneMinusSrcColorFactor,
} from "three";

// Toutes les couleurs sont écrites et calculées telles qu'elles s'affichent (comme en CSS) : la scène se fond dans la page.
const c3 = (h) => "vec3(" + [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(",") + ")";
const N_ONDES = 8, CHAMP = 30;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ECRAN = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, transparent: true, depthWrite: false, depthTest: false };
const DROIT = "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/* ---------- le fond : la nuit de l'accueil, son étoile floue, les ondes ---------- */
const FOND = {
  vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform vec2 uT; uniform vec4 uLum; uniform float uTemps; uniform vec4 uOndes[${N_ONDES}];
    varying vec2 vU;
    float grain(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 px = vec2(vU.x, 1.0 - vU.y) * uT; float v = px.y / uT.y;
      vec3 c = mix(${c3("#0d102e")}, ${c3("#161947")}, smoothstep(0.0, 0.38, v));
      c = mix(c, ${c3("#29276d")}, smoothstep(0.30, 0.72, v));
      c = mix(c, ${c3("#4d3f9e")}, smoothstep(0.64, 1.0, v));
      c = mix(c, ${c3("#8f7fd0")}, smoothstep(0.90, 1.06, v) * 0.55);
      // l'étoile floue : cœur clair, puis corail, rose, violet
      vec2 d = px - uLum.xy; float ang = atan(d.y, d.x);
      float r = length(d) / (uLum.z * (1.0 + 0.12 * cos(5.0 * ang + 1.5708 + uTemps * 0.04)));
      float plein = smoothstep(0.62, 1.0, uLum.w);          // 0 : la braise, avant le CV · 1 : sa pleine lumière
      vec3 l0 = mix(${c3("#ff8a68")}, ${c3("#ffe4b8")}, plein), l1 = mix(${c3("#ea5f78")}, ${c3("#ffa070")}, plein), l2 = mix(${c3("#b0509c")}, ${c3("#e25ca8")}, plein), l3 = ${c3("#8452ce")};
      vec3 lc = r < 0.22 ? mix(l0, l1, r / 0.22) : r < 0.48 ? mix(l1, l2, (r - 0.22) / 0.26) : mix(l2, l3, clamp((r - 0.48) / 0.26, 0.0, 1.0));
      float la = r < 0.22 ? mix(0.95, 0.8, r / 0.22) : r < 0.48 ? mix(0.8, 0.45, (r - 0.22) / 0.26) : r < 0.74 ? mix(0.45, 0.2, (r - 0.48) / 0.26) : mix(0.2, 0.0, clamp((r - 0.74) / 0.26, 0.0, 1.0));
      c = mix(c, lc, la * uLum.w);
      float trait = 0.0;
      for (int i = 0; i < ${N_ONDES}; i++) { vec4 o = uOndes[i]; float x = (length(px - o.xy) - o.z) / 1.5; trait += exp(-x * x) * o.w; }
      c += ${c3("#fff6ec")} * trait * 0.14;
      vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * 0.30;
      c += (grain(gl_FragCoord.xy) - 0.5) * 0.034;          // un grain de papier, le même que sur les images du site ; il évite aussi les paliers
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/* ---------- une sphère : dans l'ombre ou dans la lumière, selon d'où vient la lumière du CV ---------- */
const SPHERE = {
  vertexShader: "varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform sampler2D tOmbre, tLumiere; uniform vec3 uL; uniform float uFlou, uEclat, uA;
    varying vec3 vN;
    void main() {
      vec3 n = normalize(vN), ombre = texture2D(tOmbre, n.xy * 0.47 + 0.5).rgb;
      // la matière éclairée se lit selon l'angle de la lumière : claire face au CV, corail puis rose là où elle rase, et l'ombre derrière
      float c = dot(n, uL), s = sqrt(max(0.0, 1.0 - c * c));
      vec3 lum = texture2D(tLumiere, vec2(0.5) + 0.47 * s * vec2(0.7071, -0.7071)).rgb;
      float e = smoothstep(-0.04 - uFlou * 0.25, 0.17 + uFlou * 0.25, c);
      float reflet = pow(max(0.0, 2.0 * c * n.z - uL.z), 46.0) * e;
      vec3 col = mix(ombre, lum, e) + lum * e * uEclat * 0.30 + reflet * 0.30;
      float bord = smoothstep(0.0, 0.07 + uFlou * 0.6, n.z);                               // loin du regard, le contour s'adoucit
      gl_FragColor = vec4(col, bord * uA);
    }`,
};
const HALO = {
  vertexShader: DROIT,
  fragmentShader: /* glsl */ `
    uniform float uForce, uA; varying vec2 vU;
    void main() {
      float g = pow(max(0.0, 1.0 - length(vU - 0.5) * 2.0), 2.3);
      vec3 col = ${c3("#8a7bea")} * 0.30 * g * (1.0 - uForce) + mix(${c3("#ff7f63")}, ${c3("#ffdcb0")}, g) * 0.72 * g * uForce;
      gl_FragColor = vec4(col * uA, 1.0);
    }`,
};
const RAYON = {
  vertexShader: DROIT,
  fragmentShader: /* glsl */ `
    uniform float uA, uLong, uTirets, uTete; varying vec2 vU;
    void main() {
      float t = (vU.y - 0.5) * 2.0, a = exp(-t * t * 9.0) * smoothstep(0.05, 0.3, vU.x) * mix(1.0, 0.5, vU.x) * smoothstep(1.0, 0.94, vU.x) * smoothstep(uTete, uTete - 0.10, vU.x);
      float p = fract(vU.x * uLong / 13.0); a *= mix(1.0, smoothstep(0.0, 0.08, p) * (1.0 - smoothstep(0.5, 0.58, p)), uTirets);
      gl_FragColor = vec4(${c3("#fff1dc")} * a * uA * 0.8, 1.0);
    }`,
};

export async function creer({ base = "assets/3d/", version = "1" } = {}) {
  const toile = document.createElement("canvas");
  toile.className = "jeu-3d"; toile.setAttribute("aria-hidden", "true");
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: false, powerPreference: "high-performance" });
  rendu.toneMapping = NoToneMapping;
  let perdu = false;
  toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); perdu = true; });

  // les deux états de la sphère, rendus dans Blender
  const image = (nom) => new TextureLoader().loadAsync(base + nom + ".webp?v=" + version).then((t) => { t.colorSpace = NoColorSpace; return t; });
  let tOmbre, tLumiere;
  try { [tOmbre, tLumiere] = await Promise.all([image("perle-ombre"), image("perle-lumiere")]); } catch (e) { rendu.dispose(); throw e; }

  const monde = new Scene(), cam = new PerspectiveCamera(CHAMP, 1, 1, 100);
  const fond = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ ...FOND, depthTest: false, depthWrite: false,
    uniforms: { uT: { value: new Vector2(1, 1) }, uLum: { value: new Vector4(0, 0, 100, 0) }, uTemps: { value: 0 }, uOndes: { value: Array.from({ length: N_ONDES }, () => new Vector4()) } } }));
  fond.frustumCulled = false; fond.renderOrder = -10; monde.add(fond);
  const UF = fond.material.uniforms;
  const boule = new SphereGeometry(1, 56, 36), carre = new PlaneGeometry(1, 1);
  // un rayon : un ruban tendu, à chaque image, entre la lumière et une exigence
  const uvRayon = new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), 2);
  function rayonner() {
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(12), 3)); g.setAttribute("uv", uvRayon); g.setIndex([0, 2, 1, 1, 2, 3]);
    const r = new Mesh(g, new ShaderMaterial({ ...RAYON, ...ECRAN, uniforms: { uA: { value: 0 }, uLong: { value: 1 }, uTirets: { value: 0 }, uTete: { value: 1.1 } } }));
    r.frustumCulled = false; r.renderOrder = 1; r.visible = false; return r;
  }

  let W = 1, H = 1, D = 1000, lunes = [], tPrec = 0, lacet = 0, tangage = 0, force = 0;
  const v = new Vector3();
  function viser() { cam.position.set(D * Math.sin(lacet), D * Math.sin(tangage), D * Math.cos(lacet) * Math.cos(tangage)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); }
  function taille(w, h) {
    W = Math.max(1, w); H = Math.max(1, h);
    D = H / 2 / Math.tan((CHAMP * Math.PI) / 360);           // à cette distance, une unité du monde vaut un pixel de la page
    cam.aspect = W / H; cam.near = D * 0.3; cam.far = D * 3; cam.updateProjectionMatrix(); viser();
    rendu.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rendu.setSize(W, H, false);
    UF.uT.value.set(W, H);
  }
  function vider() { for (const g of lunes) { monde.remove(g.sphere, g.halo, g.rayon); g.sphere.material.dispose(); g.halo.material.dispose(); g.rayon.material.dispose(); g.rayon.geometry.dispose(); } lunes = []; }
  function charger(items) {
    vider();
    lunes = items.map((it, i) => {
      const sphere = new Mesh(boule, new ShaderMaterial({ ...SPHERE, transparent: true, depthWrite: false,
        uniforms: { tOmbre: { value: tOmbre }, tLumiere: { value: tLumiere }, uL: { value: new Vector3(0, 0, 1) }, uFlou: { value: 0 }, uEclat: { value: 0 }, uA: { value: 1 } } }));
      const halo = new Mesh(carre, new ShaderMaterial({ ...HALO, ...ECRAN, uniforms: { uForce: { value: 0 }, uA: { value: 1 } } }));
      const rayon = rayonner(); sphere.renderOrder = 3; halo.renderOrder = 2; monde.add(halo, sphere, rayon);
      const z0 = { obligatoire: 70, souhaitee: -20, atout: -110 }[it.niveau] + ((i % 3) - 1) * 16, lue = !!it.statut;   // les plus lourdes devant
      return { sphere, halo, rayon, z0, z: z0, phase: lue ? cibleLue(it) : 0.04, lue, si: !!it.si, eclat: 0, tir: 9, a: 0, x: 0, y: 0 };
    });
  }
  const cibleLue = (it) => (it.si || it.dans === 1 ? 1 : it.dans ? 0.5 : 0.04), VOYAGE = 0.34;      // VOYAGE : le temps que met le rayon, en secondes
  // l'angle de la lumière : 1 = presque de face (il reste un croissant d'ombre, qui donne le volume), 0,5 = de côté, 0 = derrière
  const angleLumiere = (p) => (p > 0.5 ? 1.5 + (0.62 - 1.5) * (p - 0.5) * 2 : 2.86 + (1.5 - 2.86) * p * 2);

  function rendre(etat) {
    if (perdu) return false;
    // fige : animations réduites, on dessine l'état final d'un coup
    const { t, items, pose, ondes, choisie, lueur, souris, enListe, fige } = etat, pas = Math.min(0.064, tPrec ? Math.max(0, t - tPrec) / 1000 : 0.016); tPrec = t;
    const vers = (k) => (fige ? 1 : 1 - Math.exp(-pas * k));
    // la vue tourne à peine avec le pointeur : assez pour sentir la profondeur
    const suivi = souris && souris.actif && !fige, cl = suivi ? (souris.x / W - 0.5) * -0.1 : Math.sin(t / 5200) * 0.016, ct = suivi ? (souris.y / H - 0.5) * 0.07 : Math.cos(t / 6100) * 0.01;
    lacet += (cl - lacet) * vers(3); tangage += (ct - tangage) * vers(3); viser();
    const ecran = (X, Y, Z) => { v.set(X, Y, Z).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };

    force += ((pose ? 1 : 0.62) - force) * vers(1.8);
    const R = Math.min(W, H) * (pose ? 0.5 : 0.42) * (1 + Math.sin(t / 1300) * 0.03);
    [lueur.sx, lueur.sy] = ecran(lueur.x - W / 2, H / 2 - lueur.y, 0);
    UF.uLum.value.set(lueur.sx, lueur.sy, R, force); UF.uTemps.value = t / 1000;
    const fortes = [...ondes].sort((a, b) => b.a - a.a);
    UF.uOndes.value.forEach((u, i) => { const o = fortes[i]; if (o) u.set(o.x, o.y, o.r, o.a * (o.fort ? 1 : 0.7)); else u.w = 0; });

    items.forEach((it, i) => {
      const g = lunes[i]; if (!g) return;
      // ce qu'on regarde vient devant ; une fois le CV posé, tout se rapproche du même plan. En liste, tout est à plat : les sphères s'alignent.
      const zc = it.tenue ? 150 : enListe ? 0 : choisie === it ? 130 : it.survol ? 90 : g.z0 * (pose ? 0.5 : 1);
      g.z += (zc - g.z) * vers(5); g.a += ((it.voile ? 0 : 1) - g.a) * vers(it.voile ? 9 : 5);         // recouverte par la fiche : elle s'efface
      const e = D / (D - g.z), px = it.x + it.ox * e, py = it.y + it.oy * e;
      g.x = (px - W / 2) / e; g.y = (H / 2 - py) / e;
      // d'où vient la lumière, et combien la sphère en reçoit
      const dx = lueur.x - px, dy = lueur.y - py, dist = Math.hypot(dx, dy) || 1, lue = !!it.statut, prouve = it.si || it.dans > 0;
      if (lue !== g.lue || (lue && !!it.si !== g.si)) { g.tir = lue && prouve ? 0 : 9; g.eclat = 0; g.touche = false; }      // le rayon part
      g.lue = lue; g.si = !!it.si; g.tir = fige ? 9 : g.tir + pas;
      const arrive = g.tir >= VOYAGE; if (lue && prouve && arrive && !g.touche) { g.touche = true; g.eclat = fige || g.tir > 2 ? 0 : 1; }
      g.eclat *= Math.exp(-pas * 2.2);
      const cible = lue ? (arrive || !prouve ? cibleLue(it) : g.phase) : 0.04 + 0.2 * (1 - lisse(R * 0.3, R * 1.3, dist)) * force;
      g.phase += (cible - g.phase) * vers(lue ? 4.2 : 5);
      const th = angleLumiere(g.phase), flou = borne((30 - g.z) / 250, 0, 1) * (enListe ? 0 : 0.8), u = g.sphere.material.uniforms, rayonS = (it.d / 2) * (1 + g.eclat * 0.07);
      u.uL.value.set((Math.sin(th) * dx) / dist, (-Math.sin(th) * dy) / dist, Math.cos(th)); u.uFlou.value = flou; u.uEclat.value = g.eclat; u.uA.value = g.a;
      g.sphere.position.set(g.x, g.y, g.z); g.sphere.scale.setScalar(rayonS); g.sphere.visible = g.halo.visible = g.a > 0.01;
      const lit = lisse(0.05, 1, g.phase), penche = (1 - Math.abs(2 * g.phase - 1)) * it.d * 0.16;      // le halo penche du côté éclairé
      g.halo.position.set(g.x + (dx / dist) * penche, g.y - (dy / dist) * penche, g.z - 1); g.halo.scale.setScalar(it.d * (3.1 + flou * 0.8 + g.eclat * 0.9));
      g.halo.material.uniforms.uForce.value = lit; g.halo.material.uniforms.uA.value = (0.7 + lit * 0.2 + g.eclat * 0.35) * g.a;
      // le rayon : du CV à la sphère. Il voyage, touche, puis s'efface ; ouvert, il reste.
      const ur = g.rayon.material.uniforms, tete = lue && prouve ? Math.min(1.1, (g.tir / VOYAGE) * 1.1) : 0, garde = pose && lue && prouve && choisie === it ? 1 : 0;
      const but = Math.max(garde, lue && prouve && g.tir < VOYAGE + 0.12 ? (enListe ? 0.55 : 0.85) : 0) * g.a;
      ur.uA.value += (but - ur.uA.value) * vers(but > ur.uA.value ? 16 : 3.2); ur.uTete.value = fige ? 1.1 : tete; g.rayon.visible = ur.uA.value > 0.01;
      if (g.rayon.visible) {
        const ax = lueur.x - W / 2, ay = H / 2 - lueur.y, l = Math.hypot(g.x - ax, g.y - ay) || 1, ep = enListe ? 4 : 6, nx = (-(g.y - ay) / l) * ep, ny = ((g.x - ax) / l) * ep, p = g.rayon.geometry.attributes.position;
        p.setXYZ(0, ax - nx, ay - ny, 0); p.setXYZ(1, ax + nx, ay + ny, 0); p.setXYZ(2, g.x - nx, g.y - ny, g.z); p.setXYZ(3, g.x + nx, g.y + ny, g.z); p.needsUpdate = true;
        ur.uLong.value = l; ur.uTirets.value = it.si || it.dans === 1 ? 0 : 1;
      }
      // où le bouton doit se poser, et à quelle taille
      const [sx, sy] = ecran(g.x, g.y, g.z);
      it.sx = sx - it.ox * e; it.sy = sy - it.oy * e; it.e = e; it.net = 1 - flou;
    });
    rendu.render(monde, cam);
    return true;
  }

  // Un point de l'écran tel qu'on le voit -> le même point là où jeu.js calcule (à la profondeur de l'exigence qu'on tient).
  function repos(x, y, i) {
    const g = lunes[i], z = g ? g.z : 0, e = D / (D - z);
    v.set((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(cam);
    const o = cam.position, k = (z - o.z) / (v.z - o.z);
    return { x: W / 2 + (o.x + (v.x - o.x) * k) * e, y: H / 2 - (o.y + (v.y - o.y) * k) * e };
  }
  function detruire() { vider(); toile.remove(); boule.dispose(); carre.dispose(); fond.geometry.dispose(); fond.material.dispose(); tOmbre.dispose(); tLumiere.dispose(); rendu.dispose(); }
  return { toile, taille, charger, rendre, repos, detruire };
}
