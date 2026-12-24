/* ============================================================================
   world.js — the 3D course behind the page (three.js, no build step).

   Seven floating islands, one per section. Scrolling moves a point along the
   course; the runner chases it on their own two feet, jumping the gaps between
   islands. The day passes as you go: morning at the start, night at the end.

   Everything still is packed into a handful of instanced meshes with an ink
   outline, so the whole course costs about twenty draw calls.
   ========================================================================= */

import * as THREE from "three";

const canvas = document.getElementById("world");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const high = /[?&]quality=high/.test(location.search);        // skip the automatic quality drop
const phone = matchMedia("(max-width: 760px)").matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch (_) { canvas.remove(); }
if (renderer) run();

function run() {

  /* ---- Setup ------------------------------------------------------------- */

  const INK = 0x1b1236;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (k) => k * k * (3 - 2 * k);
  const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
  let seed = 16;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xa9e2ff, 34, 120);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.castShadow = !phone;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -12, near: 1, far: 70 });
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8f7fd0, 1.7);
  scene.add(sun, sun.target, hemi);

  /* ---- Toon material and ink outline -------------------------------------- */

  const ramp = new THREE.DataTexture(new Uint8Array([110, 110, 200, 255]), 4, 1, THREE.RedFormat);
  ramp.needsUpdate = true;
  const toon = (color = 0xffffff) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });

  /* The outline is the same shape again, inside out, pushed out by an even
     distance whatever the part's scale. */
  const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  ink.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 push;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed += push * 0.055 / vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #else
          transformed += push * 0.036;
        #endif`);
  };

  /* Every corner gets the sum of the faces that meet there, so boxes keep
     sharp, closed outlines. */
  function withPush(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, at = new Map();
    const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    for (let i = 0; i < p.count; i++) {
      const k = key(i), v = [n.getX(i), n.getY(i), n.getZ(i)];
      const list = at.get(k) || at.set(k, []).get(k);
      if (!list.some((o) => o[0] * v[0] + o[1] * v[1] + o[2] * v[2] > 0.6)) list.push(v);
    }
    const out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) at.get(key(i)).forEach((v) => v.forEach((c, j) => (out[i * 3 + j] += c)));
    geo.setAttribute("push", new THREE.BufferAttribute(out, 3));
    return geo;
  }

  const shapes = {
    box:  withPush(new THREE.BoxGeometry(1, 1, 1)),
    cyl:  withPush(new THREE.CylinderGeometry(0.5, 0.5, 1, 14)),
    cone: withPush(new THREE.ConeGeometry(0.5, 1, 8)),
    ball: withPush(new THREE.IcosahedronGeometry(0.5, 2)),
  };

  /* ---- Still parts: collected first, then built as instances --------------- */

  const parts = { box: [], cyl: [], cone: [], ball: [] };
  const plain = { cyl: [], ball: [], box: [] };                      // no outline: studs, clouds, grass
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3();
  function put(kind, color, x, y, z, w, h, d, rot = [0, 0, 0], list = parts) {
    list[kind].push([new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(...rot)), Z.set(w, h, d)), color]);
  }
  const box = (c, x, y, z, w, h, d, r) => put("box", c, x, y, z, w, h, d, r);

  function build(list, outlined, cast) {
    Object.entries(list).forEach(([kind, items]) => {
      if (!items.length) return;
      const mesh = new THREE.InstancedMesh(shapes[kind], toon(), items.length);
      const c = new THREE.Color();
      items.forEach(([m, color], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(color)); });
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.frustumCulled = false;
      scene.add(mesh);
      if (!outlined) return;
      const line = new THREE.InstancedMesh(shapes[kind], ink, items.length);
      items.forEach(([m], i) => line.setMatrixAt(i, m));
      line.frustumCulled = false;
      scene.add(line);
    });
  }

  /* A single moving part: a toon mesh with its own outline. */
  function part(kind, color, w, h, d, parent, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    const geo = shapes[kind].clone(); geo.scale(w, h, d);
    const m = new THREE.Mesh(geo, toon(color)); m.castShadow = true;
    g.add(m, new THREE.Mesh(geo, ink));
    g.position.set(x, y, z); g.mesh = m;
    (parent || scene).add(g);
    return g;
  }

  /* ---- The course ---------------------------------------------------------- */

  const GRASS = 0x5fd35f, GRASS2 = 0x49bd55, DIRT = 0xb87a4b, DIRT2 = 0x96603d, WOOD = 0xc98a52, WOOD2 = 0xa86d3d;
  const YELLOW = 0xffc72e, RED = 0xff4f55, BLUE = 0x2e9bff, PURPLE = 0x8a5cff, ORANGE = 0xff8a3c, WHITE = 0xfffaf0, STONE = 0xb9b6d3, DARK = 0x37305a;

  const GAP = 46, HALF = 9, N = 7;
  const tops = [0, 1.2, 0.2, 1.6, 0.4, 1.4, 2.2];
  const ground = [];                                                  // { a, b, y } stretches you can stand on
  const updates = [];                                                 // per-frame animation, with the x it lives at
  const every = (x, fn) => updates.push({ x, fn });

  const studs = (color, x0, x1, z0, z1, y) => {
    for (let x = x0 + 0.55; x < x1 - 0.3; x += 1.1) for (let z = z0 + 0.55; z < z1 - 0.3; z += 1.1)
      put("cyl", color, x, y + 0.05, z, 0.56, 0.14, 0.56, [0, 0, 0], plain);
  };

  function island(i) {
    const cx = i * GAP, y = tops[i], late = i > 4;
    const g = late ? 0x4fb87a : GRASS, g2 = late ? 0x3fa06b : GRASS2;
    box(g, cx, y - 0.45, -2.6, HALF * 2, 0.9, 11);
    studs(g2, cx - HALF, cx + HALF, -8.1, 2.9, y);
    box(DIRT, cx + 0.3, y - 1.7, -2.8, HALF * 1.72, 1.6, 9.2);
    box(DIRT2, cx - 0.4, y - 3.2, -3, HALF * 1.2, 1.6, 7);
    box(DIRT, cx + 0.6, y - 4.8, -3, HALF * 0.66, 1.8, 4.6);
    box(DIRT2, cx + 0.2, y - 6.3, -3, HALF * 0.3, 1.5, 2.6);
    box(STONE, cx - 5.6, y - 1.5, 1.9, 1.3, 0.9, 0.7); box(STONE, cx + 4.8, y - 2, 1.7, 1, 0.7, 0.9);
    ground.push({ a: cx - HALF, b: cx + HALF, y });
  }

  const hopColors = [RED, BLUE, YELLOW, PURPLE, ORANGE, GRASS];
  const coinSpots = [];
  function hops(i) {
    let x = i * GAP + HALF; const end = (i + 1) * GAP - HALF, widths = [4.6, 4.2, 4.8, 4.4];
    const gap = (end - x - widths.reduce((a, b) => a + b)) / 5;
    widths.forEach((w, k) => {
      const from = x; x += gap;
      const y = lerp(tops[i], tops[i + 1], (k + 1) / 5) + [0.7, -0.4, 0.9, -0.2][k], c = hopColors[(i + k) % 6];
      box(c, x + w / 2, y - 0.35, 0, w, 0.7, 3.4);
      studs(new THREE.Color(c).multiplyScalar(0.86).getHex(), x, x + w, -1.7, 1.7, y);
      box(DARK, x + w / 2, y - 1, 0, w * 0.45, 0.7, 1.6);
      const prev = ground[ground.length - 1].y;
      coinSpots.push([(from + x) / 2, (prev + y) / 2 + 2.9]);
      ground.push({ a: x, b: x + w, y });
      x += w;
    });
    coinSpots.push([x + gap / 2, lerp(ground[ground.length - 1].y, tops[i + 1], 0.5) + 2.9]);
  }
  for (let i = 0; i < N; i++) { island(i); if (i < N - 1) hops(i); }

  /* ---- Scenery ------------------------------------------------------------- */

  function tree(x, y, z, s = 1, leaf = 0x3fae5a) {
    box(WOOD2, x, y + 0.9 * s, z, 0.5 * s, 1.8 * s, 0.5 * s);
    box(leaf, x, y + 2.5 * s, z, 2.3 * s, 1.5 * s, 2.3 * s, [0, 0.2, 0]);
    box(new THREE.Color(leaf).offsetHSL(0.01, 0, 0.07).getHex(), x + 0.1 * s, y + 3.7 * s, z, 1.5 * s, 1.1 * s, 1.5 * s, [0, 0.5, 0]);
  }
  const bush = (x, y, z, s = 1, c = 0x45b85c) => { box(c, x, y + 0.4 * s, z, 1.2 * s, 0.8 * s, 0.9 * s, [0, 0.3, 0]); box(c, x + 0.6 * s, y + 0.28 * s, z + 0.3 * s, 0.7 * s, 0.56 * s, 0.7 * s); };
  const flower = (x, y, z, c) => { box(0x2f9a4b, x, y + 0.2, z, 0.13, 0.4, 0.13); box(c, x, y + 0.48, z, 0.34, 0.24, 0.34, [0, 0.6, 0]); };

  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  function lamp(x, y, z, h = 2.4) {
    box(DARK, x, y + h / 2, z, 0.18, h, 0.18); box(DARK, x, y + h + 0.62, z, 0.7, 0.16, 0.7);
    const m = new THREE.Mesh(shapes.box, glow(0xffdf8a)); m.scale.set(0.48, 0.5, 0.48); m.position.set(x, y + h + 0.3, z); scene.add(m);
  }

  /* Checkpoint flags: grey until the runner passes, then they flip to yellow. */
  const flags = [];
  for (let i = 1; i < N; i++) {
    const x = i * GAP - 7.2, y = tops[i], z = -1.7;
    box(STONE, x, y + 0.12, z, 1, 0.24, 1); put("cyl", WHITE, x, y + 1.9, z, 0.16, 3.6, 0.16);
    const cloth = part("box", 0x9a93bd, 1.5, 0.95, 0.1, null, x + 0.85, y + 3.15, z);
    const f = { x: x - 0.4, cloth, on: false, k: 0 }; flags.push(f);
    every(x, (t, dt) => {
      f.k = lerp(f.k, f.on ? 1 : 0, damp(7, dt));
      cloth.rotation.y = Math.sin(t * 3 + i) * 0.14 + (1 - f.k) * f.k * 9;
      cloth.scale.y = 1 + (1 - f.k) * f.k * 1.2;
    });
  }

  /* Pictures from the page itself, loaded when the camera gets near. */
  const loader = new THREE.TextureLoader();
  const pictures = [];
  function picture(src, x, y, z, w, h, ry = 0, rx = 0) {
    if (!src) return null;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x2a2347, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, "YXZ"); scene.add(m);
    pictures.push({ m, src, x, ratio: w / h });
    return m;
  }
  function loadPictures(x) {
    pictures.forEach((p) => {
      if (p.asked || Math.abs(p.x - x) > 44) return;
      p.asked = true;
      loader.load(p.src, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        const r = tex.image.width / tex.image.height;                 // crop like object-fit: cover
        if (r > p.ratio) { tex.repeat.x = p.ratio / r; tex.offset.x = (1 - tex.repeat.x) / 2; }
        else { tex.repeat.y = r / p.ratio; tex.offset.y = (1 - tex.repeat.y) / 2; }
        p.m.material.map = tex; p.m.material.color.set(0xffffff); p.m.material.needsUpdate = true;
      });
    });
  }

  // 0. The start: trees, a windmill, flowers
  { const x = 0, y = tops[0];
    tree(x - 7.2, y, -6.6, 0.62); tree(x + 7, y, -5.2, 1.15); tree(x + 8, y, -7.4, 0.8, 0x57c25a);
    bush(x - 4, y, -5.4, 0.9); bush(x - 5, y, 1.7, 0.7); bush(x + 6.8, y, 1.6, 0.8);
    [[-1.5, 1.8, RED], [0.8, 2.2, YELLOW], [4.6, 1.9, WHITE], [-3.2, 2.2, YELLOW], [3.3, -3, RED], [7.6, -2.4, YELLOW]].forEach(([a, b, c]) => flower(x + a, y, b, c));
    box(WHITE, x + 2.9, y + 1.6, -6.2, 2.1, 3.2, 2.1); box(WHITE, x + 2.9, y + 3.9, -6.2, 1.6, 1.5, 1.6); box(RED, x + 2.9, y + 4.9, -6.2, 2.1, 0.7, 2.1); box(WOOD2, x + 2.9, y + 0.8, -5.1, 0.8, 1.6, 0.1);
    const hub = new THREE.Group(); hub.position.set(x + 2.9, y + 4.1, -5.15); scene.add(hub);
    part("box", DARK, 0.4, 0.4, 0.4, hub);
    for (let k = 0; k < 4; k++) { const a = new THREE.Group(); a.rotation.z = k * Math.PI / 2; hub.add(a); part("box", WHITE, 0.62, 2, 0.09, a, 0, 1.25, 0.05); }
    every(x, (t) => { hub.rotation.z = -t * 0.7; });
  }

  // 1. Services: a screen that types code, and a UI window that fills in
  { const x = GAP, y = tops[1];
    const sx = x - 1.6, ux = x + 5.4;
    box(DARK, sx, y + 3, -5.6, 6.4, 4.3, 0.5); box(0x241c44, sx, y + 3, -5.33, 5.8, 3.7, 0.1); box(STONE, sx, y + 0.45, -5.6, 1.4, 0.9, 0.5); box(STONE, sx, y + 0.12, -5.4, 3, 0.24, 1.6);
    const rows = [[0, 1.5, PURPLE], [0.5, 2.7, 0x7be0ff], [0.5, 2, YELLOW], [1, 2.5, 0x7bf29a], [1, 1.5, ORANGE], [0.5, 0.9, PURPLE], [0, 0.9, PURPLE]];
    const lines = rows.map(([pad, w, c], k) => {
      const m = new THREE.Mesh(shapes.box, glow(c)); m.position.set(sx - 2.5 + pad, y + 4.45 - k * 0.48, -5.24); m.scale.set(0.01, 0.22, 0.05); scene.add(m);
      return { m, pad, w };
    });
    every(x, (t) => lines.forEach(({ m, pad, w }, k) => {
      const c = reduce ? 1 : clamp((t % 9) * 1.6 - k * 0.75, 0.002, 1), len = w * (t % 9 > 8.6 && !reduce ? 0.002 : c);
      m.scale.x = len; m.position.x = sx - 2.5 + pad + len / 2;
    }));
    box(WHITE, ux, y + 2.8, -4.9, 4.4, 4.2, 0.3); box(BLUE, ux, y + 4.45, -4.72, 4.4, 0.9, 0.2); box(RED, ux + 1.7, y + 4.45, -4.56, 0.6, 0.56, 0.12);
    [-1.25, 0, 1.25].forEach((o, k) => box([0xffe08a, 0xbdf0c3, 0xc9b8ff][k], ux + o, y + 3.1, -4.7, 1.05, 1.05, 0.12)); box(STONE, ux - 1.3, y + 0.35, -4.9, 0.4, 0.7, 0.4); box(STONE, ux + 1.3, y + 0.35, -4.9, 0.4, 0.7, 0.4);
    box(DARK, ux, y + 1.45, -4.7, 3.6, 0.62, 0.1);
    const bar = new THREE.Mesh(shapes.box, glow(0x46c95a)); scene.add(bar);
    every(x, (t) => { const k = reduce ? 0.8 : smooth(clamp((t % 5) / 2.6, 0, 1)); bar.scale.set(3.4 * k + 0.01, 0.42, 0.12); bar.position.set(ux - 1.7 + 1.7 * k, y + 1.45, -4.62); });
    tree(x - 7.4, y, -6.6, 1); bush(x + 1.9, y, 1.9, 0.7); flower(x - 3, y, 2, RED); flower(x + 4.4, y, 2.1, YELLOW);
  }

  // 2. Games: billboards with the real thumbnails
  { const x = GAP * 2, y = tops[2];
    const src = [...document.querySelectorAll("#games-featured img")].map((i) => i.getAttribute("src"));
    [[-5.4, 3.1, -6.2, 0.2, RED], [0.1, 3.9, -7.2, 0, YELLOW], [5.6, 3.1, -6.2, -0.2, BLUE]].forEach(([dx, h, z, ry, c], k) => {
      [-1.6, 1.6].forEach((o) => box(DARK, x + dx + o * Math.cos(ry), y + h / 2 - 0.4, z - 0.1 - o * Math.sin(ry), 0.26, h, 0.26));
      box(c, x + dx, y + h, z, 5.1, 3.05, 0.4, [0, ry, 0]);
      picture(src[k], x + dx + Math.sin(ry) * 0.23, y + h, z + Math.cos(ry) * 0.23, 4.7, 2.65, ry);
    });
    [[-2.8, 1.8], [2.6, 2.1], [7.6, 1.7]].forEach(([a, b], k) => { box([PURPLE, ORANGE, RED][k], x + a, y + 0.35, b, 0.7, 0.7, 0.7, [0, 0.4, 0]); });
    bush(x + 8, y, -3.4, 0.9);
  }

  // 3. UI: his own screens, standing up like a gallery
  { const x = GAP * 3, y = tops[3];
    const src = ((window.CONFIG.ui || {}).shots || []).map((s) => s.src);
    [[-5.7, 2.6, -5, 0.35, 4.6], [0.2, 2.9, -7, 0, 5.4], [6.1, 2.6, -5, -0.35, 4.6]].forEach(([dx, h, z, ry, w], k) => {
      const hh = w * 0.5625;
      box(WHITE, x + dx, y + h, z, w + 0.4, hh + 0.4, 0.3, [0, ry, 0]); box(DARK, x + dx, y + (h - hh / 2) / 2, z - 0.1, 0.8, h - hh / 2, 0.5, [0, ry, 0]);
      picture(src[[1, 0, 2][k]], x + dx + Math.sin(ry) * 0.18, y + h, z + Math.cos(ry) * 0.18, w, hh, ry);
    });
    const cur = new THREE.Group(); scene.add(cur);                    // a cursor that presses things
    const tip = part("cone", WHITE, 0.62, 0.9, 0.3, cur, 0, 0, 0); tip.rotation.z = 0.5; const tail = part("box", WHITE, 0.2, 0.5, 0.2, cur, 0.26, -0.5, 0); tail.rotation.z = 0.5;
    every(x, (t) => { const k = t * 0.55; cur.position.set(x + 0.4 + Math.sin(k) * 2.2, y + 3.4 + Math.cos(k * 1.4) * 1.1, -5.6 + Math.abs(Math.sin(k * 2)) * 0.5); });
    bush(x - 7.6, y, 1.6, 0.8); bush(x + 3.4, y, 2, 0.7, 0x57c25a); flower(x - 2, y, 2.1, WHITE);
  }

  // 4. Systems: a dock with a crane, a boat and a conveyor
  { const x = GAP * 4, y = tops[4];
    for (let k = 0; k < 8; k++) box(k % 2 ? WOOD : WOOD2, x - 7.9 + k * 2.25, y + 0.09, -3.6, 2.2, 0.18, 4);
    [[-6.4, 0.75, 1.4], [-4.9, 0.7, 1.2], [-5.7, 2, 1.2], [6.9, 0.7, 1.3], [7.4, 2, 1.1]].forEach(([a, h, s]) => { box(WOOD, x + a, y + h + 0.1, -5.6, s, s, s); box(WOOD2, x + a, y + h + 0.1, -5.6, s + 0.06, s * 0.22, s + 0.06); });
    box(YELLOW, x + 1.2, y + 2.6, -7, 0.8, 5.2, 0.8); box(DARK, x + 1.2, y + 0.4, -7, 2, 0.8, 1.8); box(RED, x + 1.2, y + 5.4, -7, 1.3, 0.8, 1.2);
    const arm = new THREE.Group(); arm.position.set(x + 1.2, y + 5.1, -7); scene.add(arm);
    part("box", YELLOW, 6.6, 0.42, 0.42, arm, 2.6, 0, 0); const rope = part("box", DARK, 0.08, 1, 0.08, arm, 5.2, -0.5, 0), load = part("box", WOOD, 1.4, 1.4, 1.4, arm, 5.2, -2, 0);
    every(x, (t) => { const L = 1.6 + Math.sin(t * 0.8) * 0.9; arm.rotation.y = -0.5 + Math.sin(t * 0.42) * 0.75; rope.scale.y = L; rope.position.y = -L / 2; load.position.y = -L - 0.6; load.rotation.y = t * 0.3; });
    box(DARK, x - 2.6, y + 0.45, -5.4, 4.2, 0.7, 1.5);
    const goods = [0, 1, 2].map((k) => part("box", [BLUE, RED, GRASS][k], 0.75, 0.75, 0.75)); every(x, (t) => goods.forEach((g, k) => { const u = ((t * 0.28 + k / 3) % 1); g.position.set(x - 4.5 + u * 3.9, y + 1.2, -5.4); g.scale.setScalar(Math.min(1, u * 9, (1 - u) * 9) || 0.001); }));
    lamp(x - 8, y, 1.6); lamp(x + 8, y, 1.6);
  }

  // 5. About: a camp at sunset
  { const x = GAP * 5, y = tops[5];
    [-1, 1].forEach((s) => box(ORANGE, x - 4.6 + s * 0.92, y + 1.25, -5.4, 0.16, 3.2, 3.4, [0, 0, s * 0.66])); box(0x6b3b2a, x - 4.6, y + 0.8, -6.8, 1.7, 1.6, 0.2);
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; box(STONE, x + 0.4 + Math.cos(a) * 0.95, y + 0.16, -4.2 + Math.sin(a) * 0.95, 0.42, 0.34, 0.42, [0, a, 0]); }
    box(WOOD2, x + 0.4, y + 0.25, -4.2, 1.4, 0.24, 0.24, [0, 0.5, 0]); box(WOOD2, x + 0.4, y + 0.3, -4.2, 1.4, 0.24, 0.24, [0, -0.7, 0]); box(WOOD, x + 3.2, y + 0.35, -4.6, 0.7, 0.7, 2.2, [0, 0.4, 0]);
    const fire = [[0.8, ORANGE], [0.52, YELLOW], [0.28, 0xfff3c0]].map(([s, c], k) => { const m = new THREE.Mesh(shapes.box, glow(c)); m.position.set(x + 0.4, y + 0.6, -4.2 + k * 0.36); m.s = s; scene.add(m); return m; });
    const heat = new THREE.PointLight(0xff9a3c, 0, 13, 1.4); heat.position.set(x + 0.4, y + 1.8, -3.2); scene.add(heat);
    every(x, (t) => { fire.forEach((m, k) => { const f = 1 + Math.sin(t * 9 + k * 2) * 0.13; m.scale.set(m.s * (2 - f), m.s * 1.5 * f, m.s); m.position.y = y + 0.3 + m.s * 0.75 * f; m.rotation.y = 0.7 + Math.sin(t * 3 + k) * 0.2; }); heat.intensity = 15 + Math.sin(t * 11) * 4; });
    tree(x + 7, y, -6.2, 1.35, 0x2f8f66); tree(x + 4.6, y, -7.2, 1, 0x37a06f); tree(x - 7.8, y, -6.8, 1.1, 0x2f8f66); lamp(x + 6.6, y, 1.7); bush(x - 6, y, 1.7, 0.8, 0x37a06f);
  }

  // 6. The finish: an arch, a podium and a trophy
  { const x = GAP * 6, y = tops[6];
    [-3.6, 3.6].forEach((o) => { box(WHITE, x + 1 + o, y + 2.35, -3.4, 0.7, 4.7, 0.7); box(RED, x + 1 + o, y + 0.3, -3.4, 1.2, 0.6, 1.2); });
    for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) box((r + k) % 2 ? INK : WHITE, x + 1 - 3.6 + k * 0.8, y + 4.1 + r * 0.7, -3.4, 0.8, 0.7, 0.5);
    box(YELLOW, x + 1, y + 0.9, -5.8, 2, 1.8, 1.8); box(STONE, x - 1, y + 0.6, -5.8, 2, 1.2, 1.8); box(ORANGE, x + 3, y + 0.4, -5.8, 2, 0.8, 1.8);
    const cup = new THREE.Group(); cup.position.set(x + 1, y + 1.8, -5.8); scene.add(cup);
    part("box", DARK, 0.9, 0.25, 0.9, cup, 0, 0.13, 0); part("cyl", YELLOW, 0.24, 0.5, 0.24, cup, 0, 0.45, 0); part("cyl", YELLOW, 1.05, 0.95, 1.05, cup, 0, 1.1, 0); [-1, 1].forEach((s) => part("box", YELLOW, 0.3, 0.5, 0.16, cup, s * 0.66, 1.15, 0));
    every(x, (t) => { cup.rotation.y = t * 0.9; });
    lamp(x - 6, y, -3.4); lamp(x + 7.4, y, -3.4); lamp(x - 4, y, 1.8); lamp(x + 6, y, 1.8);
  }

  /* Far islands and clouds, for depth. */
  for (let k = 0; k < 26; k++) {
    const x = rnd(-30, GAP * 6 + 40), z = rnd(-62, -26), y = rnd(-9, 6), w = rnd(4, 10);
    box(rnd() > 0.4 ? GRASS : GRASS2, x, y, z, w, 0.8, w * 0.7); box(DIRT, x, y - 1.2, z, w * 0.8, 1.6, w * 0.5); box(DIRT2, x, y - 2.8, z, w * 0.45, 1.8, w * 0.3);
    if (rnd() > 0.3) tree(x + rnd(-1, 1), y + 0.4, z, rnd(0.8, 1.5)); if (rnd() > 0.7) box(hopColors[k % 6], x + w * 0.3, y + 1.3, z, 1.3, 2, 1.3);
  }
  const cloud = (x, y, z, s) => { for (let k = 0; k < 5; k++) put("ball", 0xffffff, x + (k - 2) * s * 0.75, y + rnd(-0.2, 0.25) * s, z + rnd(-0.4, 0.4) * s, s * rnd(1, 1.6), s * rnd(0.8, 1.15), s * rnd(0.9, 1.3), [0, 0, 0], plain); };
  for (let k = 0; k < 46; k++) cloud(rnd(-34, GAP * 6 + 40), rnd(-13, -9.5), rnd(-46, 6), rnd(2.2, 4.6));
  for (let k = 0; k < 16; k++) cloud(rnd(-34, GAP * 6 + 40), rnd(9, 17), rnd(-60, -36), rnd(1.6, 3));

  build(parts, true, true);
  build(plain, false, false);

  /* ---- Coins --------------------------------------------------------------- */

  const coins = coinSpots.map(([x, y], i) => {
    const g = part("cyl", YELLOW, 0.72, 0.15, 0.72, null, x, y, 0); g.rotation.x = Math.PI / 2;
    const spin = new THREE.Group(); spin.position.copy(g.position); scene.add(spin); g.position.set(0, 0, 0); spin.add(g);
    every(x, (t, dt) => {
      const c = coins[i];
      spin.rotation.y = t * 2.6 + i;
      if (c.got) { c.k = Math.min(1, c.k + dt * 2.8); spin.position.y = y + c.k * 1.6; spin.rotation.y += c.k * 14; spin.scale.setScalar(Math.max(0.001, 1 - c.k * c.k)); }
      else spin.position.y = y + Math.sin(t * 2.2 + i) * 0.12;
    });
    return { x, got: false, k: 0 };
  });

  /* ---- Sky: the day passes along the course -------------------------------- */

  const DAY = [
    // at    top       horizon   sunlight  strength  shade     ambient
    [0,    0x2f8df5, 0xb9ebff, 0xfff4dc, 2.7, 0x9a8ae0, 1.75],
    [0.34, 0x1f7bf0, 0xa8e4ff, 0xffffff, 2.9, 0x9a8ae0, 1.75],
    [0.56, 0x3f8fe6, 0xffe6ae, 0xffe9b8, 2.8, 0x9a80d0, 1.6],
    [0.72, 0x7a5fd0, 0xffb079, 0xffb877, 2.5, 0x7a62c0, 1.4],
    [0.86, 0x4a2f96, 0xff8f8a, 0xff9e8a, 1.9, 0x5a48a8, 1.25],
    [1,    0x17104a, 0x5b3fa6, 0xb9b4ff, 1.35, 0x4a3f98, 1.15],
  ].map((r) => r.map((v, i) => ([1, 2, 3, 5].includes(i) ? new THREE.Color(v) : v)));
  const skyMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, view: { value: new THREE.Vector2(1, 1) }, sun: { value: new THREE.Vector2(0.8, 0.8) }, t: { value: 0 }, x: { value: 0 } },
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `varying vec2 v; uniform vec3 top, low; uniform float night, t, x; uniform vec2 view, sun;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = mix(low, top, smoothstep(.1, .95, v.y));
        vec2 p = (v - sun) * vec2(view.x / view.y, 1.);
        float d = length(p);
        vec3 disc = mix(vec3(1., .93, .6), vec3(.95, .93, 1.), night);
        c = mix(c, mix(c, disc, .4), smoothstep(.115, .112, d));
        c = mix(c, disc, smoothstep(.082, .079, d));
        vec2 g = (v + vec2(x * .0016, 0.)) * vec2(view.x / view.y, 1.) * 24.; vec2 id = floor(g); float r = h(id);
        float star = smoothstep(.09, .02, length(fract(g) - .2 - .6 * vec2(h(id + 3.), h(id + 7.)))) * step(.72, r) * (.55 + .45 * sin(t * 2. + r * 60.));
        c += star * night * smoothstep(.3, .65, v.y);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  function setDay(k) {
    let i = 0; while (i < DAY.length - 2 && k > DAY[i + 1][0]) i++;
    const a = DAY[i], b = DAY[i + 1], u = clamp((k - a[0]) / (b[0] - a[0]), 0, 1), S = skyMat.uniforms;
    S.top.value.lerpColors(a[1], b[1], u); S.low.value.lerpColors(a[2], b[2], u);
    S.night.value = smooth(clamp((k - 0.84) / 0.14, 0, 1));
    S.sun.value.set(lerp(0.86, 0.72, k), k < 0.85 ? lerp(0.8, 0.36, smooth(clamp((k - 0.2) / 0.62, 0, 1))) : lerp(0.2, 0.8, smooth(clamp((k - 0.87) / 0.11, 0, 1))));
    scene.fog.color.copy(S.low.value).lerp(S.top.value, 0.12);
    sun.color.lerpColors(a[3], b[3], u); sun.intensity = lerp(a[4], b[4], u);
    hemi.groundColor.lerpColors(a[5], b[5], u); hemi.color.copy(sun.color).lerp(new THREE.Color(0xffffff), 0.5); hemi.intensity = lerp(a[6], b[6], u);
  }

  /* ---- The runner ----------------------------------------------------------- */

  const HOOD = 0x584c98, HOOD2 = 0x41377a, SKIN = 0xffd0a3, SHOE = 0xffffff;
  const LEG = 0.5, HIP = 1.09, ANKLE = 0.15;
  const me = new THREE.Group(); scene.add(me);
  const body = new THREE.Group(); me.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const pelvis = joint(body, 0, HIP, 0);
  part("box", HOOD2, 0.56, 0.22, 0.36, pelvis, 0, 0.02, 0);
  const legs = [-1, 1].map((s) => {
    const hip = joint(pelvis, s * 0.155, 0, 0); part("box", HOOD2, 0.25, LEG, 0.28, hip, 0, -LEG / 2, 0);
    const knee = joint(hip, 0, -LEG, 0); part("box", HOOD2, 0.22, LEG - 0.04, 0.25, knee, 0, -LEG / 2, 0);
    const ankle = joint(knee, 0, -LEG, 0); part("box", SHOE, 0.27, 0.15, 0.48, ankle, 0, -0.07, 0.09); part("box", YELLOW, 0.275, 0.06, 0.485, ankle, 0, -0.12, 0.09);
    return { hip, knee, ankle, s };
  });
  const chest = joint(pelvis, 0, 0.1, 0);
  part("box", HOOD, 0.68, 0.72, 0.42, chest, 0, 0.38, 0); part("box", HOOD2, 0.42, 0.22, 0.05, chest, 0, 0.2, 0.22);
  [-0.09, 0.09].forEach((x) => part("box", WHITE, 0.035, 0.22, 0.03, chest, x, 0.55, 0.23));
  const neck = joint(chest, 0, 0.74, 0); part("box", SKIN, 0.24, 0.16, 0.24, neck, 0, 0.05, 0);
  const head = joint(neck, 0, 0.1, 0);
  part("box", HOOD, 0.84, 0.8, 0.64, head, 0, 0.4, -0.1); part("box", SKIN, 0.62, 0.56, 0.3, head, 0, 0.36, 0.17); part("box", HOOD2, 0.64, 0.16, 0.16, head, 0, 0.66, 0.25);
  const eyes = [-0.14, 0.14].map((x) => { const m = new THREE.Mesh(shapes.box, new THREE.MeshBasicMaterial({ color: INK })); m.scale.set(0.085, 0.15, 0.04); m.position.set(x, 0.4, 0.325); head.add(m); return m; });
  { const m = new THREE.Mesh(shapes.box, new THREE.MeshBasicMaterial({ color: INK })); m.scale.set(0.16, 0.04, 0.04); m.position.set(0.02, 0.21, 0.325); head.add(m); }
  part("box", YELLOW, 0.94, 0.1, 0.18, head, 0, 0.84, -0.08); [-1, 1].forEach((s) => { part("box", YELLOW, 0.1, 0.5, 0.16, head, s * 0.46, 0.62, -0.08); part("box", YELLOW, 0.16, 0.36, 0.36, head, s * 0.49, 0.36, -0.06); });
  const arms = [-1, 1].map((s) => {
    const sh = joint(chest, s * 0.44, 0.64, 0); part("box", HOOD, 0.21, 0.4, 0.24, sh, 0, -0.17, 0);
    const el = joint(sh, 0, -0.36, 0); part("box", HOOD, 0.2, 0.32, 0.22, el, 0, -0.15, 0); part("box", SKIN, 0.18, 0.18, 0.2, el, 0, -0.39, 0);
    return { sh, el, s };
  });
  me.traverse((o) => { if (o.isMesh) o.castShadow = o.material !== ink; });

  /* Two-bone leg: put the ankle at (forward f, height h above the ground). */
  function plant(leg, f, h, hipY, toe) {
    const dy = h - hipY, d = clamp(Math.hypot(f, dy), 0.3, LEG * 2 - 0.004);
    const reach = Math.atan2(f, -dy), bend = Math.acos(clamp(d / (2 * LEG), -1, 1));
    const thigh = reach + bend, knee = 2 * bend;
    leg.hip.rotation.x = -thigh; leg.knee.rotation.x = knee; leg.ankle.rotation.x = thigh - knee + toe;
  }

  const runner = { s: -2, v: 0, dir: 1, face: 1, phase: 0, speed: 0, air: 0, land: 0, idle: 0 };

  function footing(s) {
    for (let i = 0; i < ground.length; i++) {
      const g = ground[i];
      if (s <= g.b) {
        if (s >= g.a || i === 0) return { y: g.y, gap: null };
        const p = ground[i - 1], u = (s - p.b) / (g.a - p.b);
        return { y: lerp(p.y, g.y, u) + 4 * (1.15 + Math.abs(g.y - p.y) * 0.3) * u * (1 - u), gap: u };
      }
    }
    return { y: ground[ground.length - 1].y, gap: null };
  }
  /* Nobody stops in mid-air: a target over a gap moves to the nearer edge. */
  function settle(s) {
    for (let i = 1; i < ground.length; i++) {
      const a = ground[i - 1].b - 0.5, b = ground[i].a + 0.5;
      if (s > a && s < b) return s - a < b - s ? a : b;
    }
    return s;
  }

  function moveRunner(target, dt, t) {
    const goal = settle(target);
    if (Math.abs(goal - runner.s) > 30) runner.s = settle(goal - Math.sign(goal - runner.s) * 20);   // a menu jump: run in from just off screen
    const dist = goal - runner.s;
    const was = footing(runner.s);
    let v = Math.sign(dist) * Math.min(Math.max(Math.abs(dist) * 2.6, was.gap === null ? 2.4 : 7.5), 60);
    if (was.gap !== null) v = Math.sign(dist || runner.dir) * Math.max(Math.abs(v), 7.5);
    let step = v * dt;
    if (Math.abs(step) >= Math.abs(dist)) step = dist;
    const from = runner.s;
    runner.s += step;
    const speed = Math.abs(step) / Math.max(dt, 0.001);
    runner.speed = lerp(runner.speed, speed, damp(10, dt));
    if (Math.abs(step) > 0.0005) { runner.dir = Math.sign(step); runner.idle = 0; } else runner.idle += dt;

    coins.forEach((c) => { if (!c.got && ((from <= c.x && runner.s >= c.x) || (from >= c.x && runner.s <= c.x))) { c.got = true; window.dispatchEvent(new Event("coin")); } });
    flags.forEach((f) => { const on = runner.s >= f.x; if (on !== f.on) { f.on = on; f.cloth.mesh.material.color.set(on ? YELLOW : 0x9a93bd); } });

    const foot = footing(runner.s), u = foot.gap;
    if (u === null && runner.air > 0.5) runner.land = 1;
    runner.air = lerp(runner.air, u === null ? 0 : 1, damp(u === null ? 22 : 16, dt));
    runner.land = Math.max(0, runner.land - dt * 4.5);
    runner.face = lerp(runner.face, runner.dir, damp(12, dt));
    const calm = smooth(clamp(runner.idle * 1.6 - 0.2, 0, 1));                   // turn to the camera when standing
    me.position.set(runner.s, foot.y, 0);
    body.rotation.y = runner.face * (Math.PI / 2) * (1 - calm * 0.62);

    const go = clamp(runner.speed / 1.6, 0, 1), fast = smooth(clamp((runner.speed - 2.4) / 3.4, 0, 1));
    const stride = lerp(1.5, 2.7, fast) * Math.max(1, runner.speed / 12), hold = lerp(0.6, 0.36, fast), half = Math.min(stride, 2.7) * hold / 2;
    runner.phase = (runner.phase + Math.abs(step) / stride) % 1;

    const bob = Math.cos(runner.phase * Math.PI * 4) * lerp(0.025, 0.06, fast) * go * (1 - runner.air);
    const breathe = Math.sin(t * 2.2) * 0.012 * (1 - go);
    const squash = Math.sin(runner.land * Math.PI) * 0.2;
    const hipY = HIP - go * lerp(0.05, 0.13, fast) + bob + breathe - squash - 0.02 - runner.air * 0.02;
    pelvis.position.y = hipY;

    legs.forEach((leg, i) => {
      const ph = (runner.phase + i * 0.5) % 1;
      let f, h, toe;
      if (ph < hold) { const k = ph / hold; f = lerp(half, -half, k); h = 0; toe = k > 0.72 ? (k - 0.72) * 1.6 : -(1 - Math.min(1, k * 5)) * 0.28; h = Math.max(0, k - 0.72) * 0.2; }
      else { const k = (ph - hold) / (1 - hold); f = lerp(-half, half, smooth(k)); h = Math.sin(k * Math.PI) * lerp(0.17, 0.46, fast) + (1 - k) * 0.05; toe = lerp(0.45, -0.28, k); }
      const stand = i ? 0.07 : -0.07;
      f = lerp(stand, f, go); h *= go; toe *= go;
      const lead = i === 0, uu = u === null ? (runner.air > 0.4 ? 1 : 0) : u;    // one knee up, one leg trailing
      const jf = lead ? lerp(0.34, 0.42, uu) : lerp(-0.5, 0.06, uu), jh = lead ? lerp(0.5, 0.12, uu) : lerp(0.28, 0.1, uu);
      plant(leg, lerp(f, jf, runner.air), ANKLE + lerp(h, jh, runner.air), hipY, lerp(toe, lead ? 0.15 : 0.6, runner.air));
    });

    const wave = runner.s < 5 && runner.idle > 0.6 ? smooth(clamp(Math.sin(t * 0.9) * 3, 0, 1)) : 0;   // hello, at the start
    arms.forEach((arm, i) => {
      const sw = Math.cos((runner.phase + (i ? 0 : 0.5)) * Math.PI * 2 - 0.5);
      let up = sw * lerp(0.42, 0.95, fast) * go, out = 0.07 + breathe * 2, el = lerp(0.14, lerp(0.35, 1.5, fast), go);
      up = lerp(up, i ? 2.5 : 1.7, runner.air); el = lerp(el, 0.35, runner.air); out = lerp(out, 0.45, runner.air);
      if (i === 0) { out = lerp(out, 2.55 + Math.sin(t * 9) * 0.22, wave); up = lerp(up, 0.12, wave); el = lerp(el, 0.3, wave); }
      arm.sh.rotation.set(-up, 0, arm.s * out); arm.el.rotation.x = -el;
    });
    chest.rotation.set(go * lerp(0.05, 0.2, fast) - runner.air * 0.08 + squash * 0.7, Math.sin(runner.phase * Math.PI * 2) * 0.13 * go, 0);
    head.rotation.set(-chest.rotation.x * 0.8 + Math.sin(t * 1.1) * 0.02, -chest.rotation.y + calm * 0.26 * Math.sin(t * 0.5), wave * 0.1);
    const blink = t % 3.7 < 0.12 ? 0.02 : 0.15; eyes.forEach((e) => { e.scale.y = blink; });
  }

  /* ---- Confetti ------------------------------------------------------------- */

  const BITS = 150;
  const confetti = new THREE.InstancedMesh(shapes.box, new THREE.MeshBasicMaterial({ toneMapped: false }), BITS);
  confetti.frustumCulled = false; confetti.visible = false; scene.add(confetti);
  const bits = Array.from({ length: BITS }, (_, i) => { confetti.setColorAt(i, new THREE.Color(hopColors[i % 6])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: rnd(0, 6), w: rnd(3, 9) }; });
  let party = 99;
  function burst() {
    if (reduce) return;
    party = 0; confetti.visible = true;
    bits.forEach((b, i) => { const s = i % 2 ? 1 : -1; b.p.set(GAP * 6 + 1 + s * 5, tops[6] + 0.6, 0.5); b.v.set(-s * rnd(0.5, 6), rnd(9, 17), rnd(-3, 3)); });
  }
  window.addEventListener("stage", (e) => { if (e.detail === "contact") setTimeout(burst, 500); });
  function moveConfetti(dt) {
    party += dt;
    if (party > 6) { if (confetti.visible && runner.s > GAP * 6 - 8) burst(); else confetti.visible = false; return; }
    bits.forEach((b, i) => {
      b.v.y -= 13 * dt; b.v.multiplyScalar(1 - 0.9 * dt); if (b.v.y < -3) b.v.y = -3;
      b.p.addScaledVector(b.v, dt); b.r += b.w * dt;
      confetti.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(E.set(b.r, b.r * 0.7, 0)), Z.set(0.24, 0.15, 0.03)));
    });
    confetti.instanceMatrix.needsUpdate = true;
  }

  /* ---- Scroll → course ------------------------------------------------------ */

  const stops = [...document.querySelectorAll("[data-stop]")];
  let knots = [], vh = 1;
  function measure() {
    vh = window.innerHeight;
    knots = [];
    stops.forEach((el, i) => {
      const x = i * GAP, top = el.offsetTop, open = el.querySelector(".stage__sky"), end = top + el.offsetHeight;
      const arrive = open ? top + open.offsetHeight - vh * 1.02 : 0;
      const leave = Math.max(arrive + 1, i === stops.length - 1 ? document.documentElement.scrollHeight - vh : end - vh * (i ? 0.62 : 0.86));
      knots.push([arrive, x + (i ? -4.6 : -1.6), 0], [leave, x + (i ? 5 : 1.6), 1]);
    });
  }
  /* Where the course point is, and how much of the screen the panels cover. */
  function locate(y) {
    let i = 0; while (i < knots.length - 2 && y > knots[i + 1][0]) i++;
    const a = knots[i], b = knots[i + 1], u = clamp((y - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
    const onPanels = i % 2 === 0 && i > 0 ? smooth(clamp(Math.min(y - a[0], (b[0] - y) * 1.5) / (vh * 0.6), 0, 1)) : 0;
    return { s: lerp(a[1], b[1], u), cover: onPanels, hero: clamp(1 - y / (vh * 0.8), 0, 1) };
  }

  /* ---- Camera and frame ------------------------------------------------------ */

  let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2);
  function resize() {
    W = window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    skyMat.uniforms.view.value.set(W, H);
    measure();
    if (reduce) frame(performance.now());
  }

  const cam = { s: -1.6, y: 0, cover: 0, hero: 1, mx: 0, my: 0 };
  const mouse = { x: 0, y: 0 };
  if (!reduce && matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", (e) => { mouse.x = e.clientX / W - 0.5; mouse.y = e.clientY / H - 0.5; }, { passive: true });

  function aim(dt) {
    const at = locate(window.scrollY), k = reduce ? 1 : damp(7, dt), tall = clamp((1.25 - W / H) / 0.75, 0, 1);
    cam.s = lerp(cam.s, at.s, k); cam.cover = lerp(cam.cover, at.cover, k); cam.hero = lerp(cam.hero, at.hero, k);
    cam.y = lerp(cam.y, lerp(footing(settle(cam.s)).y, footing(cam.s).y, 0.3), reduce ? 1 : damp(3.2, dt));
    cam.mx = lerp(cam.mx, mouse.x, damp(3, dt)); cam.my = lerp(cam.my, mouse.y, damp(3, dt));
    const far = lerp(21.5, 28, tall) + cam.cover * 7, side = -5.6 * cam.hero * (1 - tall);
    const up = lerp(3.9, 4.6, tall) - cam.hero * lerp(1.2, 0.2, tall) + cam.cover * 0.6;
    camera.position.set(cam.s + side + cam.mx * 1.6 - 1.2 * (1 - cam.hero), cam.y + 5.4 + cam.cover * 1.5 - cam.my, far);
    camera.lookAt(cam.s + side + 0.3, cam.y + up, -1);
    sun.position.set(cam.s - 9, cam.y + 20, 15); sun.target.position.set(cam.s, cam.y, -3);
    return at;
  }

  let last = 0, clock = 0, slow = 0, frames = 0;
  function frame(now) {
    const raw = now - last; last = now;
    const dt = clamp(raw / 1000, 0.001, 0.05); clock += dt;
    const at = aim(dt);
    if (reduce) { runner.s = settle(at.s); runner.idle = 9; moveRunner(runner.s, dt, 1); } else moveRunner(at.s, dt, clock);
    setDay(clamp(cam.s / (GAP * 6), 0, 1));
    skyMat.uniforms.t.value = clock; skyMat.uniforms.x.value = cam.s;
    updates.forEach((u) => { if (Math.abs(u.x - cam.s) < 30) u.fn(clock, dt); });
    moveConfetti(dt);
    loadPictures(cam.s);
    renderer.render(scene, camera);

    /* If a device can't keep up, draw fewer pixels before anything stutters. */
    if (!high && ++frames > 40 && raw < 200) {
      slow = lerp(slow, raw, 0.06);
      if (slow > 23 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.78); if (ratio < 1) renderer.shadowMap.enabled = sun.castShadow = false; frames = 0; slow = 0; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
    }
  }

  resize();
  { const at = locate(window.scrollY); cam.s = at.s; runner.s = settle(at.s); cam.hero = at.hero; cam.cover = at.cover; cam.y = footing(runner.s).y; }
  window.addEventListener("resize", resize);
  new ResizeObserver(measure).observe(document.getElementById("main"));

  updates.forEach((u) => u.fn(0, 0.016));                           // put every moving part in its place
  frame(performance.now());
  canvas.classList.add("is-ready");
  if (reduce) {
    let queued = false;
    window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame((n) => { queued = false; frame(n); }); } }, { passive: true });
    setInterval(() => { if (!document.hidden) frame(performance.now()); }, 1500);     // picks up pictures as they load
  } else renderer.setAnimationLoop((n) => { if (!document.hidden) frame(n); });

  if (high) window.__world = { runner, cam, renderer, frame };
}
