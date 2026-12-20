// Scène d'accueil en vraie 3D (three.js). Les matières viennent de Blender : voir fabriquer.py, à côté.
// jeu.js garde toute la logique (score, fiche, clavier, boutons) ; ce module ne fait qu'afficher, et dit à jeu.js
// où chaque sphère se trouve à l'écran, pour que le bouton qui porte son texte reste exactement à côté d'elle.
//
// Ce que la scène raconte, dans les images du site (des lumières floues sur un fond de nuit) :
//   une sphère     une exigence de l'offre. Sa taille est son poids : la surface de son disque vaut 3 pour une
//                  exigence obligatoire, 2 pour une souhaitée, 1 pour un atout.
//   la lumière     le CV. Elle suit d'abord le regard, faible ; quand le CV est posé, elle éclaire ce qu'il prouve :
//                  sphère en pleine lumière = présent, à moitié éclairée = en partie, restée dans l'ombre = à combler.
//                  La part de surface éclairée, c'est le score.
//   le rayon       de la lumière jusqu'à l'exigence ouverte : ce que le CV en dit (plein, en pointillé si c'est partiel).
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
    void main() {
      vec2 px = vec2(vU.x, 1.0 - vU.y) * uT; float v = px.y / uT.y;
      vec3 c = mix(${c3("#0d102e")}, ${c3("#161947")}, smoothstep(0.0, 0.38, v));
      c = mix(c, ${c3("#29276d")}, smoothstep(0.30, 0.72, v));
      c = mix(c, ${c3("#4d3f9e")}, smoothstep(0.64, 1.0, v));
      c = mix(c, ${c3("#8f7fd0")}, smoothstep(0.90, 1.06, v) * 0.55);
      // l'étoile floue : cœur clair, puis corail, rose, violet
      vec2 d = px - uLum.xy; float ang = atan(d.y, d.x);
      float r = length(d) / (uLum.z * (1.0 + 0.12 * cos(5.0 * ang + 1.5708 + uTemps * 0.04)));
      vec3 l0 = ${c3("#ffe4b8")}, l1 = ${c3("#ffa070")}, l2 = ${c3("#e25ca8")}, l3 = ${c3("#8452ce")};
      vec3 lc = r < 0.22 ? mix(l0, l1, r / 0.22) : r < 0.48 ? mix(l1, l2, (r - 0.22) / 0.26) : mix(l2, l3, clamp((r - 0.48) / 0.26, 0.0, 1.0));
      float la = r < 0.22 ? mix(0.95, 0.8, r / 0.22) : r < 0.48 ? mix(0.8, 0.45, (r - 0.22) / 0.26) : r < 0.74 ? mix(0.45, 0.2, (r - 0.48) / 0.26) : mix(0.2, 0.0, clamp((r - 0.74) / 0.26, 0.0, 1.0));
      c = mix(c, lc, la * uLum.w);
      float trait = 0.0;
      for (int i = 0; i < ${N_ONDES}; i++) { vec4 o = uOndes[i]; float x = (length(px - o.xy) - o.z) / 1.5; trait += exp(-x * x) * o.w; }
      c += ${c3("#fff6ec")} * trait * 0.14;
      vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * 0.30;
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
      vec3 n = normalize(vN); vec2 uv = n.xy * 0.47 + 0.5;
      vec3 ombre = texture2D(tOmbre, uv).rgb, lum = texture2D(tLumiere, uv).rgb;
      float e = smoothstep(-0.10 - uFlou * 0.25, 0.20 + uFlou * 0.25, dot(n, uL));     // la limite entre ombre et lumière, douce
      vec3 col = mix(ombre, lum, e) + lum * e * uEclat * 0.35;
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
    uniform float uA, uLong, uTirets; varying vec2 vU;
    void main() {
      float t = (vU.y - 0.5) * 2.0, a = exp(-t * t * 9.0) * smoothstep(0.05, 0.3, vU.x) * mix(1.0, 0.5, vU.x) * smoothstep(1.0, 0.94, vU.x);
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
  // le rayon : un ruban tendu, à chaque image, entre la lumière et l'exigence ouverte
  const gRayon = new BufferGeometry();
  gRayon.setAttribute("position", new BufferAttribute(new Float32Array(12), 3)); gRayon.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), 2)); gRayon.setIndex([0, 2, 1, 1, 2, 3]);
  const rayon = new Mesh(gRayon, new ShaderMaterial({ ...RAYON, ...ECRAN, uniforms: { uA: { value: 0 }, uLong: { value: 1 }, uTirets: { value: 0 } } }));
  rayon.frustumCulled = false; rayon.renderOrder = 1; monde.add(rayon);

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
  function vider() { for (const g of lunes) { monde.remove(g.sphere, g.halo); g.sphere.material.dispose(); g.halo.material.dispose(); } lunes = []; }
  function charger(items) {
    vider();
    lunes = items.map((it, i) => {
      const sphere = new Mesh(boule, new ShaderMaterial({ ...SPHERE, transparent: true, depthWrite: false,
        uniforms: { tOmbre: { value: tOmbre }, tLumiere: { value: tLumiere }, uL: { value: new Vector3(0, 0, 1) }, uFlou: { value: 0 }, uEclat: { value: 0 }, uA: { value: 1 } } }));
      const halo = new Mesh(carre, new ShaderMaterial({ ...HALO, ...ECRAN, uniforms: { uForce: { value: 0 }, uA: { value: 1 } } }));
      sphere.renderOrder = 3; halo.renderOrder = 2; monde.add(halo, sphere);
      const z0 = (((i * 0.618 + 0.27) % 1) - 0.6) * 290, lue = !!it.statut;   // chacune à sa profondeur
      return { sphere, halo, z0, z: z0, phase: lue ? cibleLue(it) : 0.04, lue, si: !!it.si, eclat: 0, x: 0, y: 0 };
    });
  }
  const cibleLue = (it) => (it.si || it.dans === 1 ? 1 : it.dans ? 0.5 : 0.04);

  function rendre(etat) {
    if (perdu) return false;
    const { t, items, pose, ondes, choisie, lueur, souris, etroit, plat } = etat, pas = Math.min(0.064, tPrec ? (t - tPrec) / 1000 : 0.016); tPrec = t;
    const vers = (k) => 1 - Math.exp(-pas * k);
    // la vue tourne à peine avec le pointeur : assez pour sentir la profondeur
    const cl = souris && souris.actif ? (souris.x / W - 0.5) * -0.07 : Math.sin(t / 5200) * 0.014, ct = souris && souris.actif ? (souris.y / H - 0.5) * 0.05 : Math.cos(t / 6100) * 0.008;
    lacet += (cl - lacet) * vers(3); tangage += (ct - tangage) * vers(3); viser();
    const ecran = (X, Y, Z) => { v.set(X, Y, Z).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };

    force += ((pose ? 1 : 0.5) - force) * vers(1.8);
    const R = Math.min(W, H) * (pose ? (etroit ? 0.62 : 0.5) : 0.42) * (1 + Math.sin(t / 1300) * 0.04);
    [lueur.sx, lueur.sy] = ecran(lueur.x - W / 2, H / 2 - lueur.y, 0);
    UF.uLum.value.set(lueur.sx, lueur.sy, R, force); UF.uTemps.value = t / 1000;
    const fortes = [...ondes].sort((a, b) => b.a - a.a);
    UF.uOndes.value.forEach((u, i) => { const o = fortes[i]; if (o) u.set(o.x, o.y, o.r, o.a * (o.fort ? 1 : 0.7)); else u.w = 0; });

    items.forEach((it, i) => {
      const g = lunes[i]; if (!g) return;
      // ce qu'on regarde vient devant ; une fois le CV posé, tout se rapproche du même plan
      // (en liste, sur petit écran, tout reste presque à plat : les sphères doivent s'aligner)
      const zc = it.tenue ? 150 : choisie === it ? (plat ? 60 : 120) : it.survol ? 70 : plat ? g.z0 * 0.08 : pose ? g.z0 * 0.25 : g.z0;
      g.z += (zc - g.z) * vers(5);
      const e = D / (D - g.z), px = it.x + it.ox * e, py = it.y + it.oy * e + Math.sin(t / 1000 + i * 1.7) * (plat ? 1 : 2.5);
      g.x = (px - W / 2) / e; g.y = (H / 2 - py) / e;
      // d'où vient la lumière, et combien la sphère en reçoit
      const dx = lueur.x - px, dy = lueur.y - py, dist = Math.hypot(dx, dy) || 1, lue = !!it.statut;
      if ((lue && !g.lue) || !!it.si !== g.si) g.eclat = 1;
      g.lue = lue; g.si = !!it.si; g.eclat *= Math.exp(-pas * 2.4);
      const cible = lue ? cibleLue(it) : 0.04 + 0.3 * (1 - lisse(R * 0.3, R * 1.15, dist)) * force;
      g.phase += (cible - g.phase) * vers(lue ? 3.4 : 5);
      const th = (1 - g.phase) * Math.PI * 0.93, flou = borne((30 - g.z) / 250, 0, 1) * 0.9, u = g.sphere.material.uniforms, rayonS = (it.d / 2) * (1 + g.eclat * 0.08);
      u.uL.value.set((Math.sin(th) * dx) / dist, (-Math.sin(th) * dy) / dist, Math.cos(th)); u.uFlou.value = flou; u.uEclat.value = g.eclat;
      g.sphere.position.set(g.x, g.y, g.z); g.sphere.scale.setScalar(rayonS);
      const lit = lisse(0.05, 1, g.phase), cote = (1 - Math.abs(2 * g.phase - 1)) * it.d * 0.16;      // le halo penche du côté éclairé
      g.halo.position.set(g.x + (dx / dist) * cote, g.y - (dy / dist) * cote, g.z - 1); g.halo.scale.setScalar(it.d * (3.3 + flou * 0.8 + g.eclat * 0.8));
      g.halo.material.uniforms.uForce.value = lit; g.halo.material.uniforms.uA.value = 0.75 + lit * 0.25 + g.eclat * 0.3;
      // où le bouton doit se poser, et à quelle taille
      const [sx, sy] = ecran(g.x, g.y, g.z);
      it.sx = sx - it.ox * e; it.sy = sy - it.oy * e; it.e = e; it.net = 1 - flou;
    });

    // le rayon : du CV à l'exigence ouverte, s'il y a quelque chose à en dire
    const lie = pose && !etroit && choisie && choisie.statut && (choisie.si || choisie.dans > 0) ? lunes[items.indexOf(choisie)] : null, ur = rayon.material.uniforms;
    ur.uA.value += ((lie ? 1 : 0) - ur.uA.value) * vers(7); rayon.visible = ur.uA.value > 0.01;
    if (lie) {
      const ax = lueur.x - W / 2, ay = H / 2 - lueur.y, bx = lie.x, by = lie.y, l = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / l) * 6, ny = ((bx - ax) / l) * 6, p = gRayon.attributes.position;
      p.setXYZ(0, ax - nx, ay - ny, 0); p.setXYZ(1, ax + nx, ay + ny, 0); p.setXYZ(2, bx - nx, by - ny, lie.z); p.setXYZ(3, bx + nx, by + ny, lie.z); p.needsUpdate = true;
      ur.uLong.value = l; ur.uTirets.value = choisie.si || choisie.dans === 1 ? 0 : 1;
    }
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
  function detruire() { vider(); toile.remove(); boule.dispose(); carre.dispose(); gRayon.dispose(); rayon.material.dispose(); fond.geometry.dispose(); fond.material.dispose(); tOmbre.dispose(); tLumiere.dispose(); rendu.dispose(); }
  return { toile, taille, charger, rendre, repos, detruire };
}
