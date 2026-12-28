/* AliGorithm Office — scroll-driven 3D intro (Three.js) */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const intro = document.getElementById('intro');
const canvas = document.getElementById('introCanvas');
if (intro && canvas) start();

function start() {
  const isSmall = matchMedia('(max-width: 760px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (e) { intro.classList.add('no-webgl'); return; }
  /* Sharpness: draw at least 1080 px on the short side when the screen has them; step down only if the device can't keep up. */
  const maxTex = renderer.capabilities.getMaxAnisotropy();
  const shortSide = () => Math.min(canvas.clientWidth, canvas.clientHeight) || 1;
  const bestRatio = () => Math.min(devicePixelRatio || 1, Math.max(1, (isSmall ? 1080 : 1440) / shortSide()));
  let quality = 1;                                // 1 = full, lowered by the frame-time watcher below
  const ratio = () => Math.max(Math.min(devicePixelRatio || 1, isSmall ? 1.5 : 1), bestRatio() * quality);
  renderer.setPixelRatio(ratio());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0918);
  scene.fog = new THREE.FogExp2(0x0d0b22, 0.035);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(isSmall ? 62 : 48, 1, 0.1, 80);

  /* ---------- helpers ---------- */
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
  const glow = (color, intensity = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxTex; return t;
  };
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* ---------- textures ---------- */
  const marbleTex = canvasTex(1024, 1024, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#cfcbe6'); grd.addColorStop(1, '#a9a3cc');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(${40 + rand() * 30},${36 + rand() * 30},${80 + rand() * 40},${0.08 + rand() * 0.28})`;
      g.lineWidth = 0.6 + rand() * 3.2; g.beginPath();
      let x = rand() * w, y = rand() * h; g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { x += (rand() - 0.35) * 190; y += (rand() - 0.5) * 150; g.lineTo(x, y); }
      g.stroke();
    }
  });
  marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping;

  const cityTex = canvasTex(2048, 700, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0b0b2a'); sky.addColorStop(0.6, '#2a1f5c'); sky.addColorStop(1, '#4a3a8a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${rand() * 0.7})`; g.fillRect(rand() * w, rand() * h * 0.45, 1.5, 1.5); }
    for (let layer = 0; layer < 3; layer++) {
      let x = 0;
      while (x < w) {
        const bw = 40 + rand() * 110, bh = (0.18 + rand() * (0.38 + layer * 0.12)) * h;
        const shade = 18 + layer * 10;
        g.fillStyle = `rgb(${shade},${shade - 2},${shade + 28})`; g.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 10; wy < h - 6; wy += 13) for (let wx = x + 6; wx < x + bw - 6; wx += 11)
          if (rand() > 0.62) { g.fillStyle = rand() > 0.3 ? 'rgba(255,214,150,.85)' : 'rgba(140,180,255,.8)'; g.fillRect(wx, wy, 5, 6); }
        x += bw + rand() * 18;
      }
    }
  });

  const codeLines = [
    ['#c792ea', 'class '], ['#ffcb6b', 'AliGorithm'], ['#89ddff', ':'], null,
    ['#82aaff', '  def '], ['#f78c6c', 'build'], ['#89ddff', '(self, idea):'], null,
    ['#c3e88d', '    model = AI.train(idea)'], null,
    ['#c3e88d', '    app = Flutter.create(model)'], null,
    ['#89ddff', '    return '], ['#ffcb6b', 'app.ship()'], null, null,
    ['#676e95', '# VYRON · NaviX · Hydro AI · ZİRV'], null,
    ['#82aaff', 'for '], ['#eeffff', 'p '], ['#82aaff', 'in '], ['#eeffff', 'projects:'], null,
    ['#c3e88d', '    p.deploy(cloud="supabase")'], null,
    ['#c3e88d', '    print(f"🚀 {p.name}")'], null,
  ];
  const makeScreen = (variant) => canvasTex(1024, 640, (g, w, h) => {
    g.scale(2, 2); w /= 2; h /= 2;
    g.fillStyle = '#0d0b1f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#17142f'; g.fillRect(0, 0, w, 22);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(14 + i * 16, 11, 4.5, 0, 7); g.fill(); });
    if (variant === 1) { // dashboard
      g.fillStyle = '#ff9a3c'; g.font = 'bold 18px sans-serif'; g.fillText('aligorithm.py — analytics', 20, 50);
      for (let i = 0; i < 12; i++) { const bh = 30 + Math.sin(i * 0.9) * 20 + i * 6; g.fillStyle = i % 2 ? '#8b5cf6' : '#5b8cff'; g.fillRect(24 + i * 36, h - 40 - bh, 22, bh); }
      g.strokeStyle = '#7cf06a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(35 + i * 36, h - 150 - Math.sin(i * 0.7) * 30 - i * 4); g.stroke();
      return;
    }
    g.font = '15px monospace'; let x = 16, y = 46;
    for (const t of codeLines) { if (!t) { x = 16; y += 21; continue; } g.fillStyle = t[0]; g.fillText(t[1], x, y); x += g.measureText(t[1]).width; }
    g.fillStyle = '#7cf06a'; g.fillRect(x + 2, y - 13, 8, 16);
  });
  const screens = [makeScreen(0), makeScreen(1)];

  const signTex = canvasTex(2048, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.scale(2, 2); w /= 2; h /= 2;
    g.font = '800 130px "Plus Jakarta Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#9ab8ff'; g.shadowBlur = 28; g.fillStyle = '#eef2ff'; g.fillText('AliGorithm', w / 2, h / 2 + 6);
  });

  /* ---------- materials ---------- */
  const M = {
    floor: mat(0x15132c, { roughness: 0.42, metalness: 0.3 }),
    wall: mat(0x2a2650, { roughness: 0.8 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleTex, color: 0x8a85b0, roughness: 0.32, metalness: 0.05 }),
    marbleDark: new THREE.MeshStandardMaterial({ map: marbleTex, color: 0x2e2a4c, roughness: 0.25, metalness: 0.1 }),
    ceiling: mat(0x0d0c1d, { roughness: 1 }),
    dark: mat(0x16142a, { roughness: 0.35, metalness: 0.4 }),
    desk: mat(0xe9e6f5, { roughness: 0.35 }),
    wood: mat(0x3b2f4a, { roughness: 0.5 }),
    chair: mat(0x23203d, { roughness: 0.7 }),
    chrome: mat(0xb8b6d8, { roughness: 0.15, metalness: 1 }),
    fabric: mat(0x3a3566, { roughness: 0.95 }),
    rug: mat(0x241f45, { roughness: 1 }),
    leaf: mat(0x2e5a46, { roughness: 0.8 }),
    pot: mat(0xd9d6ea, { roughness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({ map: cityTex, emissive: 0xffffff, emissiveMap: cityTex, emissiveIntensity: 0.9, roughness: 0.1 }),
    ledBlue: glow(0x5b7cff, 4), ledWarm: glow(0xffd9b0, 3), ring: glow(0xe8e4ff, 2.6),
    sign: new THREE.MeshBasicMaterial({ map: signTex, transparent: true, color: 0xffffff }),
  };
  M.sign.color.multiplyScalar(1.6);

  /* ---------- room (x: -12..12, z: -14..10, y: 0..4.4) ---------- */
  const W = 24, D = 26, H = 4.4;
  add(new THREE.PlaneGeometry(W, D), M.floor, 0, 0, -2).rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(W, D), M.ceiling, 0, H, -2).rotation.x = Math.PI / 2;
  // ceiling light slots
  for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(0.08, 0.02, 18), M.ledWarm, i * 3, H - 0.01, -3);
  // left wall: marble with blue LED strip
  const lw = add(new THREE.PlaneGeometry(D, H), M.marble, -W / 2, H / 2, -2); lw.rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.05, 0.05, D), M.ledBlue, -W / 2 + 0.05, 0.9, -2);
  add(new THREE.BoxGeometry(0.05, 0.05, D), M.ledBlue, -W / 2 + 0.05, H - 0.15, -2);
  // right wall: city windows
  const rw = add(new THREE.PlaneGeometry(D, H), M.glass, W / 2, H / 2, -2); rw.rotation.y = -Math.PI / 2;
  for (let z = -15; z <= 11; z += 2.6) add(new THREE.BoxGeometry(0.12, H, 0.08), M.dark, W / 2 - 0.06, H / 2, z);
  // back wall (sign wall)
  add(new THREE.PlaneGeometry(W, H), M.wall, 0, H / 2, -15);
  add(new THREE.BoxGeometry(9, 2.6, 0.1), M.marbleDark, 0, 2.1, -14.94);
  const sign = add(new THREE.PlaneGeometry(6.4, 1.6), M.sign, 0, 2.2, -14.85);
  add(new THREE.BoxGeometry(9.2, 0.04, 0.04), M.ledBlue, 0, 0.78, -14.88);
  add(new THREE.BoxGeometry(9.2, 0.04, 0.04), M.ledBlue, 0, 3.42, -14.88);
  // front wall (behind start)
  const fw = add(new THREE.PlaneGeometry(W, H), M.wall, 0, H / 2, 11); fw.rotation.y = Math.PI;

  /* ---------- furniture builders ---------- */
  const chairAt = (x, z, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    add(new RoundedBoxGeometry(0.55, 0.1, 0.52, 3, 0.04), M.chair, 0, 0.48, 0, g);
    add(new RoundedBoxGeometry(0.55, 0.55, 0.08, 3, 0.04), M.chair, 0, 0.8, -0.24, g).rotation.x = -0.12;
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), M.chrome, 0, 0.24, 0, g);
    add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16), M.chrome, 0, 0.03, 0, g);
  };
  const plantAt = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    add(new THREE.CylinderGeometry(0.28, 0.22, 0.6, 18), M.pot, 0, 0.3, 0, g);
    for (let i = 0; i < 9; i++) {
      const l = add(new THREE.SphereGeometry(0.22, 8, 6), M.leaf, (rand() - 0.5) * 0.5, 0.8 + rand() * 0.9, (rand() - 0.5) * 0.5, g);
      l.scale.set(0.5, 1.6, 0.25); l.rotation.set(rand() - 0.5, rand() * 6, (rand() - 0.5) * 1.2);
    }
  };
  const screenM = screens.map(map => { const m = new THREE.MeshBasicMaterial({ map }); m.color.setScalar(1.25); return m; });
  const deskAt = (x, z, rot, screenIdx) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    add(new RoundedBoxGeometry(2.2, 0.06, 0.9, 2, 0.02), M.desk, 0, 0.75, 0, g);
    [-1.02, 1.02].forEach(lx => add(new THREE.BoxGeometry(0.05, 0.75, 0.8), M.dark, lx, 0.375, 0, g));
    // monitor
    add(new THREE.BoxGeometry(0.06, 0.32, 0.06), M.dark, 0, 0.94, -0.25, g);
    add(new RoundedBoxGeometry(1.15, 0.7, 0.05, 2, 0.02), M.dark, 0, 1.36, -0.28, g);
    add(new THREE.PlaneGeometry(1.08, 0.64), screenM[screenIdx], 0, 1.36, -0.25, g);
    add(new THREE.BoxGeometry(0.6, 0.02, 0.2), M.dark, 0, 0.79, 0.12, g);
    add(new THREE.BoxGeometry(0.1, 0.02, 0.14), M.dark, 0.48, 0.79, 0.12, g);
    add(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 12), M.pot, -0.8, 0.84, -0.1, g);
    chairAt(x + Math.sin(rot) * 0.75, z + Math.cos(rot) * 0.75, rot + Math.PI);
  };

  /* ---------- zones ---------- */
  // lounge (near start, left)
  add(new THREE.CylinderGeometry(2.4, 2.4, 0.015, 48), M.rug, -6, 0.008, 6);
  const sofa = new THREE.Group(); sofa.position.set(-8, 0, 6); sofa.rotation.y = Math.PI / 2; scene.add(sofa);
  add(new RoundedBoxGeometry(3.2, 0.42, 1.0, 4, 0.12), M.fabric, 0, 0.32, 0, sofa);
  add(new RoundedBoxGeometry(3.2, 0.7, 0.28, 4, 0.12), M.fabric, 0, 0.75, -0.4, sofa);
  [-1.5, 1.5].forEach(sx => add(new RoundedBoxGeometry(0.25, 0.6, 1.0, 4, 0.1), M.fabric, sx, 0.45, 0, sofa));
  add(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 32), M.marble, -5.8, 0.42, 6);
  add(new THREE.CylinderGeometry(0.08, 0.2, 0.4, 16), M.chrome, -5.8, 0.2, 6);
  chairAt(-4.4, 5.2, -2.3); chairAt(-4.4, 6.9, -0.9);
  plantAt(-10.8, 9.5, 1.3); plantAt(-10.8, 2.6, 1.1); plantAt(10.5, 9.3, 1.2);

  // meeting zone (center) with ring pendant
  add(new THREE.CylinderGeometry(1.5, 1.5, 0.07, 48), M.dark, 0, 0.76, -1);
  add(new THREE.CylinderGeometry(0.18, 0.5, 0.74, 24), M.dark, 0, 0.37, -1);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; chairAt(Math.sin(a) * 2.0, -1 + Math.cos(a) * 2.0, a + Math.PI); }
  const ring = add(new THREE.TorusGeometry(1.25, 0.035, 12, 96), M.ring, 0, 2.75, -1); ring.rotation.x = Math.PI / 2;
  const ring2 = add(new THREE.TorusGeometry(0.75, 0.025, 12, 72), M.ring, 0, 2.95, -1); ring2.rotation.x = Math.PI / 2;
  [[1.25, 0], [-1.25, 0], [0, 1.25], [0, -1.25]].forEach(([dx, dz]) => add(new THREE.CylinderGeometry(0.004, 0.004, 1.6, 4), M.chrome, dx, 3.6, -1 + dz));

  // workstations (right side rows)
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) deskAt(5 + c * 2.4, -3 - r * 3.4, 0, (r + c) % 2);
  // left desks facing wall
  for (let c = 0; c < 3; c++) deskAt(-9.6, -2 - c * 2.6, Math.PI / 2, c % 2);

  // shelf + books near sign wall
  const bookM = [0x8b5cf6, 0xff9a3c, 0xe8e4ff, 0x5b7cff, 0x2a2650].map(c => mat(c));
  const shelf = new THREE.Group(); shelf.position.set(-7.6, 0, -14.6); scene.add(shelf);
  for (let s = 0; s < 4; s++) add(new THREE.BoxGeometry(3, 0.05, 0.4), M.dark, 0, 0.4 + s * 0.75, 0, shelf);
  for (let s = 0; s < 4; s++) for (let b = 0; b < 12; b++) {
    if (rand() > 0.8) continue;
    const bh = 0.35 + rand() * 0.25;
    add(new THREE.BoxGeometry(0.08 + rand() * 0.06, bh, 0.28), bookM[(b + s) % 5], -1.35 + b * 0.23, 0.43 + s * 0.75 + bh / 2, 0, shelf);
  }
  plantAt(7.8, -13.8, 1.4); plantAt(4.5, -13.8, 1);
  // reception counter under sign
  add(new RoundedBoxGeometry(5, 1.05, 0.9, 4, 0.1), M.dark, 0, 0.53, -11.6);
  add(new THREE.BoxGeometry(5.02, 0.05, 0.92), M.marbleDark, 0, 1.06, -11.6);
  add(new THREE.BoxGeometry(5.02, 0.04, 0.04), M.ledBlue, 0, 0.05, -11.13);

  /* ---------- merge everything that never moves: hundreds of draws become a few ---------- */
  {
    const moving = new Set([ring, ring2, sign]), groups = new Map();
    scene.updateMatrixWorld(true);
    scene.traverse(o => { if (o.isMesh && !moving.has(o)) { const k = o.material; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
    const old = [];
    groups.forEach((list, m) => {
      const geo = mergeGeometries(list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); return g; }));
      if (!geo) return;
      const one = new THREE.Mesh(geo, m); one.matrixAutoUpdate = false; one.frustumCulled = false; scene.add(one); old.push(...list);
    });
    old.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
  }

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x8f86ff, 0x120e2a, 0.55));
  const key = new THREE.PointLight(0xe8e0ff, 15, 12, 1.7); key.position.set(0, 2.6, -1); scene.add(key);
  const blue = new THREE.PointLight(0x4f6bff, 22, 12, 1.7); blue.position.set(-10.6, 2.2, -3); scene.add(blue);
  const signL = new THREE.PointLight(0xb7c6ff, 9, 8, 1.8); signL.position.set(0, 2.6, -12.4); scene.add(signL);
  const warm = new THREE.PointLight(0xffc89a, 10, 10, 1.8); warm.position.set(-6, 3, 6); scene.add(warm);
  const city = new THREE.PointLight(0x8a6cff, 18, 14, 1.6); city.position.set(10, 2.2, -4); scene.add(city);

  /* ---------- post ---------- */
  // samples: real edge smoothing (the canvas' own antialias has no effect behind a composer)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.55, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- camera path ---------- */
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const posCurve = new THREE.CatmullRomCurve3([P(2, 1.7, 9.6), P(-1.5, 1.6, 6.5), P(-3.6, 1.4, 2.4), P(-2.6, 1.8, -4.2), P(1.6, 1.5, -6.8), P(0, 1.65, -8.2)], false, 'centripetal');
  const tgtCurve = new THREE.CatmullRomCurve3([P(-5, 1.0, 4), P(-5.5, 0.8, 5.5), P(0, 1.2, -1), P(6, 1.2, -4), P(1, 1.8, -12), P(0, 2.2, -15)], false, 'centripetal');

  /* ---------- scroll + UI ---------- */
  const ui = {
    title: intro.querySelector('.io-title'),
    ghost: intro.querySelector('.io-ghost'),
    tag: intro.querySelector('.io-tag'),
    end: intro.querySelector('.io-end'),
    hint: intro.querySelector('.io-hint'),
    bar: intro.querySelector('.io-bar i'),
  };
  let target = 0, prog = 0, mx = 0, my = 0, visible = true, t0 = performance.now();
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const readScroll = () => {
    const r = intro.getBoundingClientRect();
    target = clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } }, { passive: true });

  /* touch: drag sideways on the scene to look around (vertical swipe still scrolls the page) */
  let yaw = 0, yawTarget = 0, drag = null;
  const stage = intro.querySelector('.io-stage');
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') drag = { x: e.clientX, y0: yawTarget }; }, { passive: true });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerType === 'mouse') return;
    yawTarget = clamp(drag.y0 - (e.clientX - drag.x) / innerWidth * 2.2, -1, 1);
  }, { passive: true });
  const endDrag = () => { drag = null; };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(intro);

  let lastSize = '';
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, pr = ratio(), id = w + 'x' + h + '@' + pr;
    if (!w || !h || id === lastSize) return;      // phones fire resize while the address bar moves
    lastSize = id;
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    const b = Math.min(1, 1080 / (h * pr)); bloom.setSize(w * pr * b, h * pr * b); // the glow is blurry anyway
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize(); readScroll();

  let last = performance.now(), sx = 0, sy = 0;
  const tmp = new THREE.Vector3(), look = new THREE.Vector3();
  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000)); last = now;
    const ease = (k) => 1 - Math.pow(1 - k, dt * 60); // same feel at 60, 90 and 120 Hz
    prog += (target - prog) * (reduce ? 1 : ease(0.085));
    const p = prog;
    posCurve.getPointAt(p, tmp); tgtCurve.getPointAt(p, look);
    if (!drag) yawTarget *= 1 - ease(0.015);               // slowly return to the path's view after letting go
    yaw += (yawTarget - yaw) * ease(0.12);
    if (yaw) {                                    // turn the view around the camera (left/right)
      const dx = look.x - tmp.x, dz = look.z - tmp.z, a = yaw * 1.1, c = Math.cos(a), s = Math.sin(a);
      look.x = tmp.x + dx * c - dz * s; look.z = tmp.z + dx * s + dz * c;
    }
    sx += (mx - sx) * ease(0.08); sy += (my - sy) * ease(0.08);
    tmp.x += Math.sin(t * 0.35) * 0.08 + sx * 0.35; tmp.y += Math.sin(t * 0.5) * 0.04 - sy * 0.2;
    if (camera.aspect < 1) tmp.z += (1 - camera.aspect) * 4.5 * seg(p, 0.6, 1); // portrait: step back so the sign fits
    camera.position.copy(tmp); camera.lookAt(look);
    ring.rotation.z = t * 0.15; ring2.rotation.z = -t * 0.2;
    M.sign.opacity = 0.85 + Math.sin(t * 3.1) * 0.04 + (Math.sin(t * 17) > 0.985 ? -0.4 : 0);

    // overlay choreography (reference: big title → huge ghost word → tagline)
    const a = 1 - seg(p, 0.06, 0.2);
    ui.title.style.opacity = a;
    ui.title.style.transform = `translate(-50%,-50%) scale(${1 + p * 0.9})`;
    const g = seg(p, 0.18, 0.72);
    ui.ghost.style.opacity = Math.sin(g * Math.PI) * 0.9;
    ui.ghost.style.transform = `translate(${(0.35 - g * 0.8) * 100}vw,-50%)`;
    ui.tag.style.opacity = clamp(1 - Math.abs(p - 0.45) / 0.2);
    const e = seg(p, 0.8, 0.95);
    ui.end.style.opacity = e; ui.end.style.transform = `translate(-50%,${(1 - e) * 30}px)`;
    ui.end.style.pointerEvents = e > 0.5 ? 'auto' : 'none';
    ui.hint.style.opacity = 1 - seg(p, 0.02, 0.08);
    ui.bar.style.transform = `scaleX(${p})`;

    // fully transparent text still costs a big layer; take it off the screen
    for (const el of [ui.title, ui.ghost, ui.tag, ui.end]) { const v = el.style.opacity < 0.01 ? 'hidden' : ''; if (el.style.visibility !== v) el.style.visibility = v; }

    composer.render();
  }
  /* Watch the typical frame time. Lower the resolution only if the device is really slow and it really helps. */
  let raf = 0, prevTick = 0, skip = 60, before = 0, settled = false;
  const times = [];
  const watch = now => {
    const d = now - prevTick; prevTick = now;
    if (settled || d > 200) return;               // done, or the tab was in the background
    if (skip > 0) { skip--; return; }             // loading hiccups don't count
    times.push(d);
    if (times.length < 60) return;
    const mid = times.sort((a, b) => a - b)[30]; times.length = 0; skip = 20;
    if (before && mid > before * 0.88) { quality /= 0.78; settled = true; resize(); return; } // no gain: sharp again
    if (mid <= 30 || quality < 0.5) { settled = mid <= 30 && before > 0; before = 0; return; } // under ~33 fps only
    before = mid; quality *= 0.78; resize();
  };
  function loop() {
    cancelAnimationFrame(raf); prevTick = performance.now();
    const tick = now => { if (!visible) return; watch(now); frame(now); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  const begin = () => { intro.classList.add('ready'); loop(); };
  renderer.setRenderTarget(composer.renderTarget1); // shaders differ per target, so prepare the ones really used
  const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
  ready.then(begin, begin);                       // no stutter on the first scroll
  // expose for testing (render a given progress without waiting)
  window.__introInfo = () => { let m = 0; scene.traverse(o => { m += o.isMesh ? 1 : 0; }); return { meshes: m, w: canvas.width, h: canvas.height, quality }; };
  window.__introRender = p => { target = prog = p; frame(performance.now()); };
}
