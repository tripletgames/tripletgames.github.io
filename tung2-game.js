import * as THREE from './lib/three.module.min.js';
const $ = id => document.getElementById(id);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const R = Math.random, rr = (a, b) => a + R() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

// ================= save =================
let SV = Object.assign({ coins: 0, best: 0, up: {}, own: { classic: 1 }, skin: 'classic' }, ls.get('tung2_save', {}));
const saveSV = () => ls.set('tung2_save', SV), lv = k => SV.up[k] || 0;
const SKINS = [
  { id: 'classic', n: 'Tung', d: 'The original log', c: 0 },
  { id: 'gold', n: 'Golden Tung', d: 'Shiny. +25% drums', c: 900 },
  { id: 'wizard', n: 'Wizard Tung', d: 'Pointy hat. Rage lasts longer', c: 1600 },
  { id: 'dj', n: 'DJ Tung', d: 'Headphones + glowing bat. Magnet lasts longer', c: 2600 },
  { id: 'shadow', n: 'Trust Him?', d: 'Spooky grey log. Starts with 1 armor', c: 4200 }];
const UPS = [
  { id: 'mag', n: 'Drum Magnet', ic: '🧲', d: l => 'Magnet lasts ' + (8 + l * 2) + 's', c: [150, 350, 700, 1200] },
  { id: 'rage', n: 'Sahur Rage', ic: '🔥', d: l => 'Rage lasts ' + (6 + l * 1.5) + 's', c: [200, 450, 900, 1500] },
  { id: 'x2', n: 'Double Drums', ic: '✖️', d: l => 'Double drums lasts ' + (10 + l * 3) + 's', c: [180, 400, 800] },
  { id: 'armor', n: 'Wood Armor', ic: '🛡️', d: l => 'Start with ' + l + ' armor', c: [400, 1100] },
  { id: 'start', n: 'Head Start', ic: '🚀', d: l => 'Start in rage for ' + [0, 3, 5][l] + 's', c: [350, 900] },
  { id: 'cash', n: 'Drum Bonus', ic: '🥁', d: l => '+' + l * 15 + '% drums', c: [250, 600, 1200] }];
let HQ = ls.get('tung2_hq', true);

// ================= sound =================
let AC = null, muted = ls.get('tung2_mute', false), music = ls.get('tung2_music', true), musicT = 0, beatI = 0;
function au() { if (muted) return null; if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, type, v, f2, delay) { const a = au(); if (!a) return; const t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + .02); }
function noise(d, v, fq, delay, type) { const a = au(); if (!a) return; const t0 = a.currentTime + (delay || 0), b = a.createBuffer(1, Math.max(1, a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (R() * 2 - 1) * (1 - i / ch.length); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = type || 'bandpass'; f.frequency.value = fq; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(t0); }
const knock = (d, p, v) => { tone(p || 190, .12, 'triangle', v || .35, (p || 190) * .55, d); noise(.05, (v || .35) * .7, 900, d); };
const drumHit = (v, d) => { tone(95, .35, 'sine', v || .4, 50, d); tone(180, .12, 'triangle', (v || .4) * .6, 90, d); noise(.12, (v || .4) * .6, 400, d, 'lowpass'); };
const SFX = { jump: () => tone(300, .16, 'sine', .14, 640), roll: () => noise(.25, .2, 500), lane: () => noise(.06, .08, 2500), swing: () => { noise(.13, .22, 2800); drumHit(.18, .05); }, tung: () => { knock(0, 200); knock(.13, 200); knock(.26, 245); }, drum: () => { tone(700 + R() * 40, .06, 'triangle', .08); tone(1050, .08, 'triangle', .06, null, .04); }, hit: () => { tone(150, .5, 'sawtooth', .22, 45); noise(.4, .35, 300); }, power: () => { tone(400, .1, 'square', .08, 800); tone(600, .15, 'square', .08, 1200, .08); }, armor: () => tone(520, .3, 'square', .1, 200), land: () => noise(.08, .12, 300), horn: () => { tone(220, .7, 'sawtooth', .07, 210); tone(277, .7, 'sawtooth', .05, 262); }, bump: () => { noise(.1, .25, 200); tone(120, .15, 'square', .08, 80); } };
function musicTick(dt) {
  if (!music || muted || state !== 'play' || !AC) return; musicT -= dt; if (musicT > 0) return;
  const bpm = 118 + Math.min(30, speed - 18), step = 60 / bpm / 2; musicT += step; const i = beatI++ % 16;
  if (i % 4 === 0) tone(110, .18, 'sine', .22, 45);
  if (i === 2 || i === 3 || i === 4 || i === 10 || i === 11 || i === 12) knock(0, i === 4 || i === 12 ? 240 : 200, .12);
  if (i % 4 === 2) noise(.04, .05, 7000, 0, 'highpass');
  if (i === 8) noise(.12, .12, 1800);
}
const setBtn = () => { $('snd').textContent = muted ? '🔇' : '🔊'; $('mus').style.opacity = music ? 1 : .4; $('gfx').textContent = HQ ? '⚙️ High' : '⚙️ Low'; };
$('snd').onclick = e => { muted = !muted; ls.set('tung2_mute', muted); setBtn(); e.target.blur(); };
$('mus').onclick = e => { music = !music; ls.set('tung2_music', music); setBtn(); e.target.blur(); };
$('gfx').onclick = e => { HQ = !HQ; ls.set('tung2_hq', HQ); location.reload(); };
setBtn();

// ================= renderer =================
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: HQ, powerPreference: 'high-performance' }); if (!renderer.getContext()) throw new Error('no gl'); }
catch (e) { $('err').classList.add('on'); $('menu').classList.remove('on'); throw e; }
renderer.setPixelRatio(HQ ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1) * .75);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
if (HQ) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0716); scene.fog = new THREE.Fog(0x1a0f14, 30, HQ ? 160 : 110);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 400);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
scene.add(new THREE.HemisphereLight(0x8a7aff, 0x3a2010, .95));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.5); sun.position.set(-5, 14, 6); scene.add(sun); scene.add(sun.target);
if (HQ) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 12; c.bottom = -14; c.near = 1; c.far = 40; sun.shadow.bias = -.0015; sun.shadow.normalBias = .02; }
const pLight = new THREE.PointLight(0xffb060, 18, 14, 1.6); scene.add(pLight);
const rageLight = new THREE.PointLight(0xff5010, 0, 10, 1.5); scene.add(rageLight);

// ---------- textures ----------
function canvasTex(w, h, draw, rep, linear) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (!linear) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = HQ ? 4 : 1; return t; }
const grain = (g, w, h, base, dark, n) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.strokeStyle = dark.replace('A', (.08 + R() * .18).toFixed(2)); g.lineWidth = 1 + R() * 3; g.beginPath(); const x = R() * w; g.moveTo(x, 0); g.bezierCurveTo(x + rr(-20, 20), h * .3, x + rr(-20, 20), h * .7, x + rr(-10, 10), h); g.stroke(); } };
const plankTex = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.save(); g.beginPath(); g.rect(0, i * 64, w, 64); g.clip(); grain(g, w, h, ['#6b4220', '#744826', '#5f3a1c', '#7a4c28'][i], 'rgba(30,12,2,A)', 40); g.restore(); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, i * 64, w, 3); } }, [1, 6]);
const woodTex = canvasTex(128, 128, (g, w, h) => grain(g, w, h, '#9a6430', 'rgba(60,25,5,A)', 30), [1, 1]);
const crateTex = canvasTex(128, 128, (g, w, h) => { grain(g, w, h, '#a86c34', 'rgba(60,25,5,A)', 25); g.strokeStyle = '#5a3412'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.moveTo(w - 10, 10); g.lineTo(10, h - 10); g.stroke(); });
const trainTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#7a2a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a1a10'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#e8c070'; g.fillRect(0, h - 32, w, 5); for (let i = 0; i < 4; i++) { g.fillStyle = '#ffd890'; g.fillRect(14 + i * 62, 20, 44, 36); g.fillStyle = 'rgba(80,40,10,.5)'; g.fillRect(14 + i * 62, 44, 44, 12); } g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 4, w, 4); });
const trainFrontTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#5a1a10'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a0a06'; g.fillRect(14, 14, w - 28, 44); g.fillStyle = 'rgba(255,220,150,.25)'; g.fillRect(18, 18, w - 36, 36); g.fillStyle = '#e8c070'; g.fillRect(0, 76, w, 6); g.fillStyle = '#ffeeb0'; g.beginPath(); g.arc(30, 100, 10, 0, 7); g.arc(98, 100, 10, 0, 7); g.fill(); });
const signTex = canvasTex(256, 64, (g, w, h) => { grain(g, w, h, '#8a5a2e', 'rgba(40,15,2,A)', 18); g.fillStyle = '#ffe6b0'; g.font = '900 38px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('ROLL ↓', w / 2, 46); });
const stationTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#2a1608'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0d890'; g.font = '900 64px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('TUNG STATION', w / 2, 88); });
const drumSkinTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#fff6e4'); gr.addColorStop(1, '#d8c4a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,80,40,.35)'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill(); });

// ---------- materials ----------
const std = o => new THREE.MeshStandardMaterial(o);
const M = {
  plank: std({ map: plankTex, roughness: .85 }), ballast: std({ color: 0x2a221e, roughness: 1 }), rail: std({ color: 0xb8b0a8, metalness: .8, roughness: .3 }), sleeper: std({ color: 0x3a2412, roughness: 1 }),
  wood: std({ map: woodTex, roughness: .8 }), dark: std({ color: 0x22140a, roughness: 1 }), roof: std({ color: 0x4a2a14, roughness: .9 }),
  lampOn: std({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 3 }), win: std({ color: 0xffc070, emissive: 0xff9a30, emissiveIntensity: 1.6 }), edge: std({ color: 0xe8c040, emissive: 0x302000 }),
  crate: std({ map: crateTex, roughness: .8 }), train: std({ map: trainTex, roughness: .6, metalness: .2 }), trainTop: std({ color: 0x4a1a12, roughness: .7 }), trainFront: std({ map: trainFrontTex, roughness: .6, emissive: 0x221008 }),
  ramp: std({ color: 0x8a6a40, roughness: .9, map: woodTex }), sign: std({ map: signTex, roughness: .8 }), station: std({ map: stationTex, emissive: 0x552a00, emissiveIntensity: .4 }),
  drumRed: std({ color: 0xc8322a, roughness: .5, emissive: 0x400000 }), drumTop: std({ color: 0xf3e2c7, roughness: .6, emissive: 0x302010 }), gold: std({ color: 0xffd23a, metalness: .7, roughness: .3, emissive: 0x553300 }),
  pillow: std({ color: 0xece4d4, roughness: .9 }), blob: std({ color: 0x8a64b0, roughness: .6 }), cap: std({ color: 0x3a6ad8, roughness: .7 }), white: std({ color: 0xffffff, roughness: .6 }),
  eye: new THREE.MeshBasicMaterial({ color: 0x2a1a3a }), fire: new THREE.MeshBasicMaterial({ color: 0xff7a1a }), fire2: new THREE.MeshBasicMaterial({ color: 0xffd23a }),
  magnet: std({ color: 0xe03030, roughness: .4, emissive: 0x500000 }), silver: std({ color: 0xdddddd, metalness: .8, roughness: .2 }), moon: new THREE.MeshBasicMaterial({ color: 0xfff3d0, fog: false }),
  bldg: std({ color: 0x1e120a, roughness: 1 }), shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35, depthWrite: false }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide }), wheel: std({ color: 0x1a1a1a, roughness: .5, metalness: .6 }),
  bigDrum: std({ color: 0xb8322a, roughness: .45, emissive: 0x200000 }), drumSkin: std({ map: drumSkinTex, roughness: .7 }), brass: std({ color: 0xd8a640, metalness: .8, roughness: .3 })
};
const LANE = 2.4, SEG = 30, NSEG = 7;

// ---------- merge helper (static scenery = few draw calls) ----------
function mergeGroup(group) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(); const buckets = new Map(), keep = [];
  group.traverse(o => { if (!o.isMesh || o === group) return; if (o.isInstancedMesh) { keep.push(o); return; } const m = o.material; if (!buckets.has(m)) buckets.set(m, []); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); buckets.get(m).push(g); });
  const out = new THREE.Group();
  for (const [m, gs] of buckets) { let n = 0; for (const g of gs) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of gs) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(bg, m); if (HQ && m !== M.glow && m !== M.win && m !== M.lampOn) { mesh.receiveShadow = true; } out.add(mesh); }
  for (const k of keep) { k.removeFromParent(); out.add(k); }
  out.position.copy(group.position); return out;
}

// ---------- sky ----------
const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), M.moon); moon.position.set(40, 55, -230); scene.add(moon);
{ const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 500; i++) { const a = R() * Math.PI - Math.PI, e = rr(.15, 1.2), r = 280; p.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, fog: false }))); }

// ---------- track segments ----------
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const at = (parent, mesh, x, y, z) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
const segs = [];
function makeSeg(i) {
  const s = new THREE.Group();
  at(s, box(LANE * 3 + 1.2, .3, SEG, M.ballast), 0, -.15, 0);
  for (let l = -1; l <= 1; l++) for (const sx of [-.55, .55]) at(s, box(.12, .14, SEG, M.rail), l * LANE + sx, .07, 0);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .1, .35), M.sleeper, 45); let k = 0; const mm = new THREE.Matrix4();
  for (let l = -1; l <= 1; l++) for (let z = 0; z < 15; z++) { mm.makeTranslation(l * LANE, .02, -SEG / 2 + z * 2 + 1); sl.setMatrixAt(k++, mm); } if (HQ) sl.receiveShadow = true; s.add(sl);
  for (const side of [-1, 1]) {
    const px = side * (LANE * 1.5 + .6 + 2.5);
    at(s, box(5, 1, SEG, M.plank), px, 0, 0);
    at(s, box(.25, .08, SEG, M.edge), side * (LANE * 1.5 + .75), .52, 0);
    for (const z of [-SEG / 2 + 3, 3]) {
      at(s, box(.3, 6, .3, M.wood), side * (LANE * 1.5 + 2.4), 3, z);
      at(s, box(.15, 4.6, .15, M.dark), side * (LANE * 1.5 + 1.2), 2.8, z + 7);
      at(s, box(1, .1, .1, M.dark), side * (LANE * 1.5 + .8), 5.05, z + 7);
      at(s, box(.4, .22, .3, M.lampOn), side * (LANE * 1.5 + .45), 4.9, z + 7);
      if (HQ) at(s, new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.4, 16, 1, true), M.glow), side * (LANE * 1.5 + .45), 2.7, z + 7);
    }
    const roof = at(s, box(5.6, .25, SEG, M.roof), side * (LANE * 1.5 + 3.2), 6.1, 0); roof.rotation.z = side * .12;
    const bx = side * (LANE * 1.5 + 3.6); at(s, box(.5, .1, 2.2, M.wood), bx, .95, -6); at(s, box(.1, .6, 2.2, M.wood), bx + side * .25, 1.3, -6); at(s, box(.4, .45, .1, M.dark), bx, .7, -6.9); at(s, box(.4, .45, .1, M.dark), bx, .7, -5.1);
    for (let b = 0; b < 2; b++) { const h = rr(5, 13), w = rr(5, 9), d = rr(8, 13), cx0 = side * (LANE * 1.5 + 9 + w / 2 + R() * 4), cz0 = -SEG / 4 + b * SEG / 2; at(s, box(w, h, d, M.bldg), cx0, h / 2, cz0);
      for (let wy = 1.5; wy < h - 1; wy += 2.4) if (R() < .6) at(s, box(.05, .9, 1.2, M.win), cx0 - side * (w / 2 + .03), wy, cz0 + rr(-3, 3)); }
  }
  if (i % 3 === 0) { at(s, box(6, 1.3, .2, M.station), 0, 7.2, 0); for (const sx of [-3.2, 3.2]) at(s, box(.12, 1.3, .12, M.dark), sx, 8.25, 0); }
  s.position.z = -i * SEG; const merged = mergeGroup(s); scene.add(merged); segs.push(merged);
}
for (let i = 0; i < NSEG; i++) makeSeg(i);

// ================= TUNG: the model =================
const TUNG_IMG = new Image(); TUNG_IMG.src = 'tt/tung.png';
const BODY_H = 2.45;
// smooth carved-log profile (radius, height)
const profile = [[0, 0], [.47, 0], [.53, .05], [.56, .18], [.57, .5], [.555, 1.0], [.545, 1.5], [.55, 1.85], [.535, 2.08], [.49, 2.24], [.41, 2.35], [.28, 2.42], [.12, 2.45], [0, 2.455]].map(p => new THREE.Vector2(p[0], p[1]));
const bodyGeo = new THREE.LatheGeometry(profile, 48, Math.PI, Math.PI * 2);
{ const pos = bodyGeo.attributes.position, uv = bodyGeo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getY(i) / BODY_H); uv.needsUpdate = true; }
const bodyCanvas = document.createElement('canvas'); bodyCanvas.width = 1024; bodyCanvas.height = 1024;
const bumpCanvas = document.createElement('canvas'); bumpCanvas.width = 512; bumpCanvas.height = 512;
const bodyTex = new THREE.CanvasTexture(bodyCanvas); bodyTex.colorSpace = THREE.SRGBColorSpace; bodyTex.anisotropy = HQ ? 8 : 1;
const bumpTex = new THREE.CanvasTexture(bumpCanvas);
function paintBody() {
  const g = bodyCanvas.getContext('2d'), w = 1024, h = 1024;
  // warm carved wood with vertical grain
  const base = g.createLinearGradient(0, 0, w, 0); base.addColorStop(0, '#8a5a2c'); base.addColorStop(.5, '#c08850'); base.addColorStop(1, '#8a5a2c'); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) { g.strokeStyle = 'rgba(70,32,8,' + (.05 + R() * .16).toFixed(2) + ')'; g.lineWidth = .8 + R() * 2.5; g.beginPath(); const x = R() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 64) g.lineTo(x + Math.sin(y * .01 + i) * 6 + rr(-2, 2), y); g.stroke(); }
  for (let i = 0; i < 6; i++) { const kx = rr(80, 300) + (R() < .5 ? 0 : 600), ky = rr(100, 900); g.fillStyle = 'rgba(70,30,6,.35)'; g.beginPath(); g.ellipse(kx, ky, rr(8, 16), rr(14, 26), 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,30,6,.25)'; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, rr(20, 30), rr(30, 44), 0, 0, 7); g.stroke(); }
  // the face from your picture, feathered into the wood on the front
  if (TUNG_IMG.complete && TUNG_IMG.naturalWidth) {
    const sw = TUNG_IMG.naturalWidth, shh = TUNG_IMG.naturalHeight * .64, dw = 360, dh = dw * shh / sw, dx = w / 2 - dw / 2, dy = 40;
    const tmp = document.createElement('canvas'); tmp.width = dw; tmp.height = dh; const t = tmp.getContext('2d');
    t.drawImage(TUNG_IMG, 0, 0, sw, shh, 0, 0, dw, dh);
    t.globalCompositeOperation = 'destination-in'; const fg = t.createRadialGradient(dw / 2, dh * .48, Math.min(dw, dh) * .3, dw / 2, dh * .48, Math.max(dw, dh) * .56); fg.addColorStop(0, 'rgba(0,0,0,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = fg; t.fillRect(0, 0, dw, dh);
    g.drawImage(tmp, dx, dy);
  }
  // darker ring near the base and top shading
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(40,15,0,.25)'); v.addColorStop(.12, 'rgba(0,0,0,0)'); v.addColorStop(.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,10,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  bodyTex.needsUpdate = true;
  // bump map: grain only (not the face) for a carved feel
  const b = bumpCanvas.getContext('2d'); b.fillStyle = '#808080'; b.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { b.strokeStyle = R() < .5 ? 'rgba(40,40,40,.5)' : 'rgba(200,200,200,.4)'; b.lineWidth = .6 + R() * 1.6; b.beginPath(); const x = R() * 512; if (x > 170 && x < 342) continue; b.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) b.lineTo(x + Math.sin(y * .02 + i) * 3, y); b.stroke(); }
  bumpTex.needsUpdate = true;
}
TUNG_IMG.onload = paintBody; paintBody();
const endTex = canvasTex(128, 128, (g) => { g.fillStyle = '#c89458'; g.fillRect(0, 0, 128, 128); for (let r = 5; r < 64; r += 6) { g.strokeStyle = 'rgba(100,50,10,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(64 + rr(-1, 1), 64 + rr(-1, 1), r, 0, 7); g.stroke(); } });
const bodyMat = std({ map: bodyTex, bumpMap: bumpTex, bumpScale: 1.2, roughness: .72 });
const limbMat = std({ color: 0xa8743c, roughness: .75, map: woodTex });
const batTex = canvasTex(64, 256, (g, w, h) => { grain(g, w, h, '#c89050', 'rgba(90,45,10,A)', 18); g.fillStyle = '#2a1a10'; g.fillRect(0, h - 70, w, 70); for (let y = h - 70; y < h; y += 8) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y, w, 3); } });
const batMat = std({ map: batTex, roughness: .55 });
const player = new THREE.Group(); scene.add(player);
const rig = new THREE.Group(); player.add(rig);       // facing + rolls
const pose = new THREE.Group(); rig.add(pose);       // lean/bob
const body = new THREE.Mesh(bodyGeo, bodyMat); body.position.y = .78; pose.add(body);
// limbs: two-part arms and legs with joints
function limb(r1, l1, r2, l2, endGeo) {
  const upper = new THREE.Group(), um = new THREE.Mesh(new THREE.CapsuleGeometry(r1, l1, 4, 10), limbMat); um.position.y = -l1 / 2; upper.add(um);
  const joint = new THREE.Group(); joint.position.y = -l1 - r1 * .3; upper.add(joint);
  const lm = new THREE.Mesh(new THREE.CapsuleGeometry(r2, l2, 4, 10), limbMat); lm.position.y = -l2 / 2; joint.add(lm);
  const end = new THREE.Group(); end.position.y = -l2 - r2 * .4; joint.add(end); if (endGeo) end.add(endGeo);
  return { upper, joint, end };
}
const footGeo = () => { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .2, 4, 8), limbMat); f.rotation.x = Math.PI / 2; f.position.set(0, -.04, .09); f.scale.set(1.15, 1, .9); return f; };
const handGeo = () => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), limbMat); p.scale.set(1, 1.1, .85); g.add(p); const th = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .07, 3, 6), limbMat); th.position.set(.07, .02, .04); th.rotation.z = -.8; g.add(th); return g; };
const legL = limb(.085, .32, .075, .3, footGeo()), legR = limb(.085, .32, .075, .3, footGeo());
legL.upper.position.set(-.22, .84, 0); legR.upper.position.set(.22, .84, 0); pose.add(legL.upper, legR.upper);
const armL = limb(.065, .3, .058, .28, handGeo()), armR = limb(.065, .3, .058, .28, handGeo());
armL.upper.position.set(-.6, 2.15, 0); armR.upper.position.set(.6, 2.15, 0); pose.add(armL.upper, armR.upper);
// the bat: lathe-turned with a knob and grip
const batGeo = new THREE.LatheGeometry([[0, -.08], [.07, -.075], [.075, -.04], [.045, -.02], [.042, .3], [.05, .5], [.085, .8], [.12, 1.05], [.125, 1.2], [.1, 1.27], [0, 1.29]].map(p => new THREE.Vector2(p[0], p[1])), 20);
const bat = new THREE.Mesh(batGeo, batMat); bat.scale.setScalar(1.25); bat.position.set(0, -.02, .02); armR.end.add(bat);
const batGlow = new THREE.Mesh(new THREE.CylinderGeometry(.2, .1, 1.4, 12), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0, depthWrite: false })); batGlow.position.y = .75; bat.add(batGlow);
// accessories
const hat = new THREE.Group(); { const hm = std({ color: 0x3a3428, roughness: .9 }); const brim = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, .05, 28), hm); const cone = new THREE.Mesh(new THREE.ConeGeometry(.52, 1.4, 28), hm); cone.position.set(0, .7, -.05); cone.rotation.x = -.18; const band = new THREE.Mesh(new THREE.CylinderGeometry(.53, .53, .12, 28), std({ color: 0x8a6a2a })); band.position.y = .08; hat.add(brim, cone, band); hat.position.y = .78 + 2.35; pose.add(hat); }
const phones = new THREE.Group(); { const pm = std({ color: 0x222222, roughness: .4 }), cm = std({ color: 0x8a2be2, emissive: 0x4a10a0, emissiveIntensity: 1 }); const band = new THREE.Mesh(new THREE.TorusGeometry(.58, .055, 8, 28, Math.PI), pm); band.rotation.y = Math.PI / 2; band.position.y = .78 + 2.0; phones.add(band); for (const sx of [-.57, .57]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .16, 20), cm); cup.rotation.z = Math.PI / 2; cup.position.set(sx, .78 + 2.0, 0); phones.add(cup); } pose.add(phones); }
const shadowEyes = new THREE.Group(); { const em = new THREE.MeshBasicMaterial({ color: 0xff2020 }); for (const sx of [-.13, .13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), em); e.position.set(sx, .78 + 1.93, .55); shadowEyes.add(e); } pose.add(shadowEyes); }
player.traverse(o => { if (o.isMesh && HQ) o.castShadow = true; });
const blobShadow = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), M.shadow); blobShadow.rotation.x = -Math.PI / 2; blobShadow.position.y = .03; scene.add(blobShadow);
const armorBubble = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshBasicMaterial({ color: 0x7ad8ff, transparent: true, opacity: .12, depthWrite: false })); armorBubble.position.y = 1.6; armorBubble.scale.y = 1.3; player.add(armorBubble);
// the big drum Tung plays on the menu / game over
const bigDrum = new THREE.Group(); {
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .9, 32, 1, true), M.bigDrum); shell.material.side = THREE.DoubleSide; bigDrum.add(shell);
  for (const y of [-.45, .45]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(.76, .045, 8, 32), M.brass); rim.rotation.x = Math.PI / 2; rim.position.y = y; bigDrum.add(rim); }
  const skin = new THREE.Mesh(new THREE.CircleGeometry(.74, 32), M.drumSkin); skin.rotation.x = -Math.PI / 2; skin.position.y = .451; bigDrum.add(skin); bigDrum.userData.skin = skin;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rope = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .95, 4), M.white); rope.position.set(Math.cos(a) * .765, 0, Math.sin(a) * .765); rope.rotation.z = Math.cos(a) * .25; rope.rotation.x = -Math.sin(a) * .25; bigDrum.add(rope); }
  for (const a of [0, 2.1, 4.2]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .7, 6), M.brass); leg.position.set(Math.cos(a) * .55, -.75, Math.sin(a) * .55); leg.rotation.z = Math.cos(a) * .3; leg.rotation.x = -Math.sin(a) * .3; bigDrum.add(leg); }
  bigDrum.position.set(.25, 1.1, 1.25); bigDrum.rotation.x = -.15; if (HQ) bigDrum.traverse(o => { if (o.isMesh) o.castShadow = true; }); rig.add(bigDrum);
}
function applySkin(id) {
  const s = id || SV.skin; hat.visible = s === 'wizard'; phones.visible = s === 'dj'; shadowEyes.visible = s === 'shadow';
  bodyMat.color.set(s === 'gold' ? 0xffd870 : s === 'shadow' ? 0x7a7a7a : 0xffffff); bodyMat.metalness = s === 'gold' ? .55 : 0; bodyMat.roughness = s === 'gold' ? .35 : .72; bodyMat.emissive.set(s === 'gold' ? 0x2a1a00 : 0x000000);
  limbMat.color.set(s === 'shadow' ? 0x5a5a5a : s === 'gold' ? 0xe8b840 : 0xa8743c); limbMat.metalness = s === 'gold' ? .5 : 0;
  batMat.emissive.set(s === 'dj' ? 0x8a2be2 : 0x000000); batMat.emissiveIntensity = s === 'dj' ? 1.2 : 0;
}

// ================= obstacles & pickups =================
const objs = [];
const geo = { crate: new THREE.BoxGeometry(1.6, 1.3, 1.6), drum: new THREE.CylinderGeometry(.33, .33, .42, 18), wheel: new THREE.CylinderGeometry(.32, .32, .2, 14), car: new THREE.BoxGeometry(2.1, 2.6, 8.6), roof: new THREE.BoxGeometry(2.2, .25, 8.7), front: new THREE.BoxGeometry(2.1, 2.6, .1), pillow: new THREE.SphereGeometry(.8, 16, 10), blob: new THREE.SphereGeometry(.6, 20, 14), cap: new THREE.ConeGeometry(.45, 1, 16), pom: new THREE.SphereGeometry(.12, 10, 8), eye: new THREE.BoxGeometry(.18, .04, .02), post: new THREE.BoxGeometry(.15, 2.2, .15), sign: new THREE.BoxGeometry(2.1, .55, .2), stripe: new THREE.BoxGeometry(2.1, .12, .22), step: new THREE.BoxGeometry(2.1, .06, .12) };
const drumMats = [M.drumRed, M.drumTop, M.drumTop];
function addObj(o) { o.mesh.position.set(o.lane * LANE, o.y || 0, o.z); if (HQ && o.type !== 'drum' && o.type !== 'power') o.mesh.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(o.mesh); objs.push(o); return o; }
function mkCrate(lane, z, stack) { const g = new THREE.Group(); const c = new THREE.Mesh(geo.crate, M.crate); c.position.y = .65; c.rotation.y = rr(-.08, .08); g.add(c); return addObj({ type: 'crate', lane, z, len: 1.6, h: 1.3, mesh: g }); }
function mkBarrier(lane, z) { const g = new THREE.Group(); for (const sx of [-.95, .95]) at(g, new THREE.Mesh(geo.post, M.dark), sx, 1.1, 0); at(g, new THREE.Mesh(geo.sign, M.sign), 0, 1.85, 0); at(g, new THREE.Mesh(geo.stripe, M.edge), 0, 1.52, 0); return addObj({ type: 'beam', lane, z, len: .5, mesh: g }); }
function mkTrain(lane, z, cars, ramp, moving) {
  const g = new THREE.Group(), L = cars * 9, H = 3;
  for (let c = 0; c < cars; c++) { const cz = -c * 9 - 4.5; at(g, new THREE.Mesh(geo.car, M.train), 0, H / 2 + .2, cz); at(g, new THREE.Mesh(geo.roof, M.trainTop), 0, H + .05, cz); for (const wz of [-3, 3]) for (const sx of [-.8, .8]) { const wh = at(g, new THREE.Mesh(geo.wheel, M.wheel), sx, .32, cz + wz); wh.rotation.z = Math.PI / 2; } }
  at(g, new THREE.Mesh(geo.front, M.trainFront), 0, H / 2 + .2, .02);
  if (moving) { const hl = new THREE.PointLight(0xfff0c0, 6, 12); hl.position.set(0, 1.4, 1); g.add(hl); }
  if (ramp) { const rg = new THREE.BufferGeometry(), w = 1.05, rl = 6; rg.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, rl, w, 0, rl, -w, H + .15, 0, w, H + .15, 0, -w, 0, 0, w, 0, 0], 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0], 2)); rg.setIndex([0, 1, 3, 0, 3, 2, 0, 2, 4, 1, 5, 3, 4, 2, 3, 4, 3, 5]); rg.computeVertexNormals(); g.add(new THREE.Mesh(rg, M.ramp)); for (let s = 1; s < 6; s++) at(g, new THREE.Mesh(geo.step, M.dark), 0, (1 - s / 6) * (H + .15) + .03, s); }
  return addObj({ type: 'train', lane, z, len: L, ramp: ramp ? 6 : 0, top: H + .15, mesh: g, moving: moving || 0, honked: false });
}
const zTex = canvasTex(64, 64, (c) => { c.fillStyle = '#d8d0ff'; c.font = '900 44px system-ui'; c.fillText('Z', 14, 48); });
function mkSleepy(lane, z) {
  const g = new THREE.Group(); const pil = at(g, new THREE.Mesh(geo.pillow, M.pillow), 0, .25, 0); pil.scale.set(1.2, .3, .8);
  const b = at(g, new THREE.Mesh(geo.blob, M.blob), 0, .85, 0); b.scale.y = .9;
  const cap = at(g, new THREE.Mesh(geo.cap, M.cap), .15, 1.55, 0); cap.rotation.z = -.8; at(g, new THREE.Mesh(geo.pom, M.white), .6, 1.75, 0);
  for (const sx of [-.22, .22]) at(g, new THREE.Mesh(geo.eye, M.eye), sx, .9, .58);
  const zz = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true })); zz.scale.set(.6, .6, .6); zz.position.set(.5, 2.2, 0); g.add(zz);
  return addObj({ type: 'sleepy', lane, z, len: 1.4, h: 1.3, mesh: g, zz, blob: b, ph: R() * 6 });
}
function mkDrum(lane, z, y) { const g = new THREE.Mesh(geo.drum, drumMats); g.rotation.x = Math.PI / 2; return addObj({ type: 'drum', lane, z, y: y + .9, mesh: g, base: y + .9 }); }
const x2Tex = canvasTex(64, 64, c => { c.fillStyle = '#ffd23a'; c.font = '900 40px system-ui'; c.textAlign = 'center'; c.fillText('x2', 32, 46); });
function mkPower(lane, z, y, kind) {
  const g = new THREE.Group();
  if (kind === 'rage') { at(g, new THREE.Mesh(new THREE.ConeGeometry(.45, 1, 12), M.fire), 0, .1, 0); at(g, new THREE.Mesh(new THREE.ConeGeometry(.25, .6, 12), M.fire2), 0, -.05, 0); }
  else if (kind === 'mag') { const t = new THREE.Mesh(new THREE.TorusGeometry(.38, .14, 10, 20, Math.PI), M.magnet); t.rotation.z = Math.PI; g.add(t); for (const sx of [-.38, .38]) at(g, box(.28, .2, .28, M.silver), sx, .02, 0); }
  else { g.add(new THREE.Mesh(new THREE.TorusGeometry(.4, .08, 8, 24), M.gold)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: x2Tex, transparent: true })); s.scale.set(.7, .7, .7); g.add(s); }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 10), new THREE.MeshBasicMaterial({ color: kind === 'rage' ? 0xff6a1a : kind === 'mag' ? 0xff4040 : 0xffd23a, transparent: true, opacity: .18, depthWrite: false })));
  return addObj({ type: 'power', kind, lane, z, y: y + 1.1, base: y + 1.1, mesh: g });
}
function removeObj(o) { scene.remove(o.mesh); o.dead = true; }

// ---------- level generator (every row keeps a way through) ----------
let genZ = -60;
const solid = o => !o.dead && !o.bonked && (o.type === 'train' || o.type === 'crate' || o.type === 'beam' || o.type === 'sleepy');
function drumLine(lane, z, n, y) { for (let i = 0; i < n; i++) mkDrum(lane, z - i * 2.2, y || 0); }
function drumArc(lane, z) { for (let i = 0; i < 7; i++) mkDrum(lane, z - i * 1.8, Math.sin(i / 6 * Math.PI) * 2.6); }
const pickLane = () => Math.floor(R() * 3) - 1;
function generate() {
  const d = clamp(dist / 3000, 0, 1);
  while (genZ > -230) {
    const r = R(), z = genZ;
    if (r < .3) { // trains
      const lane = pickLane(), cars = 1 + Math.floor(R() * (2 + d * 2)), ramp = R() < .7, moving = !ramp && d > .3 && R() < .3 ? 8 + d * 8 : 0;
      const t = mkTrain(lane, z - (moving ? 40 : 0), cars, ramp, moving);
      if (ramp) drumLine(lane, z - 2, Math.min(12, cars * 4), t.top); else if (!moving && R() < .5) drumLine(lane === 0 ? (R() < .5 ? -1 : 1) : 0, z, 6);
      let len = cars * 9;
      if (R() < .3 + d * .3) { const l2 = [-1, 0, 1].filter(l => l !== lane)[Math.floor(R() * 2)], c2 = 1 + Math.floor(R() * cars); mkTrain(l2, z, c2, R() < .45); }
      genZ -= len + (moving ? 50 : 0) + rr(12, 20) - d * 4;
    } else if (r < .52) { // a row of small things, one lane always clear
      const open = pickLane(), kinds = ['crate', 'beam', 'sleepy', 'crate', 'sleepy'];
      for (let l = -1; l <= 1; l++) { if (l === open) { if (R() < .6) drumArc(l, z + 6); continue; } const k = kinds[Math.floor(R() * kinds.length)]; if (k === 'crate') mkCrate(l, z); else if (k === 'beam') mkBarrier(l, z); else mkSleepy(l, z); }
      genZ -= rr(18, 26) - d * 6;
    } else if (r < .68) { // sleepyhead line for combos
      const lane = pickLane(), n = 3 + Math.floor(d * 3); for (let i = 0; i < n; i++) mkSleepy(lane, z - i * 7); drumLine(lane === 0 ? 1 : 0, z, 8);
      genZ -= n * 7 + rr(12, 18);
    } else if (r < .84) { // slalom
      let prev = 0; for (let i = 0; i < 4; i++) { const l = [-1, 0, 1].filter(x => x !== prev)[Math.floor(R() * 2)]; prev = l; if (R() < .55) mkCrate(l, z - i * 10); else mkBarrier(l, z - i * 10); const free = [-1, 0, 1].filter(x => x !== l); mkDrum(free[Math.floor(R() * 2)], z - i * 10, 0); }
      genZ -= 44;
    } else { // breather
      const lane = pickLane(); drumLine(lane, z, 10);
      if (R() < .55) mkPower(pickLane(), z - 26, 0, ['rage', 'mag', 'x2'][Math.floor(R() * 3)]);
      genZ -= 30;
    }
  }
}

// ================= state =================
let state = 'menu', speed, dist, bonks, drumsGot, combo, comboT, lane, laneX, vy, py, ground, rolling, rollT, swingT, armor, hurtT, rageT, magT, x2T, deadT, shake = 0, T = 0, spinT = 0, scoreBonus = 0, why = '', overT = 0, goT = 0, stepT = 0, landSquash = 0;
function reset() {
  for (const o of objs) scene.remove(o.mesh); objs.length = 0; genZ = -50;
  speed = 18; dist = 0; bonks = 0; drumsGot = 0; combo = 0; comboT = 0; lane = 0; laneX = 0; vy = 0; py = 0; ground = 0; rolling = false; rollT = 0; swingT = 0; hurtT = 0; deadT = 0; spinT = 0; scoreBonus = 0; why = ''; landSquash = 0;
  armor = lv('armor') + (SV.skin === 'shadow' ? 1 : 0); rageT = [0, 3, 5][lv('start')]; magT = 0; x2T = 0; generate();
}
const rageDur = () => 6 + lv('rage') * 1.5 + (SV.skin === 'wizard' ? 2 : 0), magDur = () => 8 + lv('mag') * 2 + (SV.skin === 'dj' ? 3 : 0), x2Dur = () => 10 + lv('x2') * 3;

// ---------- train helpers (fixed ramp math) ----------
// a train body covers world z in [o.z - o.len, o.z]; its ramp covers [o.z, o.z + o.ramp]. The player is always at z = 0.
function surfaceAt(o) { if (o.dead || o.bonked || o.type !== 'train') return -1; const f = o.z; if (f - o.len - .25 <= 0 && f + .25 >= 0) return o.top; if (o.ramp && f < 0 && f > -o.ramp) return o.top * (1 + f / o.ramp); return -1; }
function groundAt(l, curY) { let g = 0; for (const o of objs) { if (o.lane !== l) continue; const s = surfaceAt(o); if (s < 0) continue; if (curY >= s - .6) g = Math.max(g, s); } return g; }
function laneBlocked(l) { for (const o of objs) { if (o.lane !== l || o.dead || o.bonked || o.type !== 'train') continue; const f = o.z; if (f - o.len - .6 < 0 && f + .6 > 0 && py < o.top - .5) return true; if (o.ramp && f < 0 && f > -o.ramp && py < o.top * (1 + f / o.ramp) - .9) return true; } return false; }

// ================= input =================
const keys = {};
function act(k) {
  if (state !== 'play') return;
  if (k === 'L' || k === 'R') { const nl = lane + (k === 'L' ? -1 : 1); if (nl < -1 || nl > 1) { shake = .12; SFX.bump(); return; } if (laneBlocked(nl)) { shake = .3; SFX.bump(); return; } lane = nl; SFX.lane(); }
  if (k === 'U' && py <= ground + .08) { vy = 13.5; rolling = false; rollT = 0; SFX.jump(); }
  if (k === 'D') { if (py > ground + .1) vy = -28; rolling = true; rollT = .7; SFX.roll(); }
  if (k === 'X' && swingT <= 0) { swingT = .3; SFX.swing(); }
}
function togglePause() { if (state === 'play') { state = 'pause'; $('pause').classList.add('on'); } else if (state === 'pause') { state = 'play'; $('pause').classList.remove('on'); last = performance.now(); } }
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (keys[e.code]) return; keys[e.code] = true;
  if ((e.code === 'Space' || e.code === 'Enter') && (state === 'menu' || (state === 'over' && overT > .8)) && !$('shop').classList.contains('on')) { start(); return; }
  const m = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D', KeyX: 'X', KeyJ: 'X', KeyK: 'X' }[e.code]; if (m) act(m);
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
});
addEventListener('keyup', e => { keys[e.code] = false; });
renderer.domElement.addEventListener('mousedown', e => { e.preventDefault(); act('X'); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });
$('pauseBtn').onclick = e => { e.target.blur(); togglePause(); }; $('resume').onclick = togglePause; $('quit').onclick = () => { $('pause').classList.remove('on'); state = 'play'; why = 'Quit the run'; die(true); };

// ================= effects =================
const parts = [], partGeo = new THREE.BoxGeometry(.14, .14, .14), partMats = {};
const pm = c => partMats[c] || (partMats[c] = new THREE.MeshBasicMaterial({ color: c }));
function burst(pos, colors, n, sp) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(partGeo, pm(colors[i % colors.length])); m.position.copy(pos); scene.add(m); parts.push({ m, v: new THREE.Vector3(rr(-1, 1), rr(.3, 1.4), rr(-1, 1)).multiplyScalar(sp), t: rr(.5, 1) }); } }
function dust() { if (!HQ) return; const m = new THREE.Mesh(partGeo, pm(0x6a5040)); m.position.set(laneX + rr(-.2, .2), py + .05, .3); m.scale.setScalar(rr(.6, 1.2)); scene.add(m); parts.push({ m, v: new THREE.Vector3(rr(-.6, .6), rr(.5, 1.5), rr(1, 3)), t: .35 }); }
function popText(worldPos, text, small) { const v = worldPos.clone().project(camera); if (v.z > 1) return; const el = document.createElement('div'); el.className = 'pop' + (small ? ' sm' : ''); el.textContent = text; el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 900); }
function updateParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.v.y -= 20 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 8; p.t -= dt; if (state === 'play') p.m.position.z += speed * dt; if (p.t <= 0) { scene.remove(p.m); parts.splice(i, 1); } } }

// ================= game logic =================
function bonk(o) {
  o.bonked = true; o.vel = new THREE.Vector3(rr(-4, 4), 12, -12); o.spin = rr(8, 14); bonks++; combo++; comboT = 2.5; spinT = .45;
  const pts = 25 * Math.min(combo, 8); scoreBonus += pts; SFX.tung(); shake = .35;
  const p = o.mesh.position.clone(); p.y += 1; burst(p, [0xffb347, 0xffffff, 0xa86a32, 0x8a64b0], 18, 7);
  popText(p.clone().add(new THREE.Vector3(0, 1.5, 0)), combo > 1 ? 'TUNG TUNG TUNG x' + Math.min(combo, 8) : 'TUNG TUNG TUNG!'); popText(p, '+' + pts, true);
}
const WHY = { train: 'Ran into a train 🚂', crate: 'Tripped on a crate 📦', beam: 'Forgot to roll under the sign 🪧', sleepy: 'Woke up a sleepyhead 😴', fall: 'Fell off' };
function hit(o) {
  if (rageT > 0) { if (o.type === 'train') { if (!o.rageHit) { o.rageHit = true; o.bonked = true; o.vel = new THREE.Vector3(rr(-6, 6), 10, -25); o.spin = 3; SFX.tung(); shake = .6; popText(player.position.clone().add(new THREE.Vector3(0, 3, 0)), 'TRAIN BONK!'); } return true; } if (!o.bonked) bonk(o); return true; }
  if (hurtT > 0) return true;
  if (armor > 0) { armor--; hurtT = 1.4; SFX.armor(); shake = .5; popText(player.position.clone().add(new THREE.Vector3(0, 3, 0)), '🛡️ ARMOR!', true); if (o.type !== 'train') { o.bonked = true; o.vel = new THREE.Vector3(rr(-3, 3), 8, -6); o.spin = 6; } else { const opts = [-1, 0, 1].filter(l => l !== lane && Math.abs(l - lane) === 1 && !laneBlocked(l)); if (opts.length) lane = opts[0]; else { vy = 16; } } return true; }
  why = WHY[o.type] || ''; die(); return true;
}
function die(quiet) { if (state !== 'play') return; state = 'dying'; deadT = 0; deathA = 0; for (const o of objs) if (!o.dead && o.type !== 'drum' && o.type !== 'power' && Math.abs(o.lane - lane) <= 1 && o.z > -16 && o.z - (o.len || 0) < 4) { if (!quiet) burst(new THREE.Vector3(o.lane * LANE, 1.5, Math.min(0, o.z)), [0x7a2a1c, 0xa86c34, 0xffffff], 6, 6); removeObj(o); } if (!quiet) { SFX.hit(); shake = .8; burst(player.position.clone().add(new THREE.Vector3(0, 1.5, 0)), [0xb07a42, 0xffffff, 0x8a5222], 24, 8); } vy = 6; }
function pickup(o) {
  removeObj(o);
  if (o.type === 'drum') { drumsGot += x2T > 0 ? 2 : 1; SFX.drum(); return; }
  SFX.power(); const p = player.position.clone().add(new THREE.Vector3(0, 3.2, 0));
  if (o.kind === 'rage') { rageT = rageDur(); popText(p, '🔥 SAHUR RAGE 🔥'); for (let i = 0; i < 5; i++) knock(i * .08, 180 + i * 30); }
  if (o.kind === 'mag') { magT = magDur(); popText(p, '🧲 MAGNET', true); }
  if (o.kind === 'x2') { x2T = x2Dur(); popText(p, '✖️2 DRUMS', true); }
}
function step(dt) {
  T += dt;
  if (state === 'dying') { deadT += dt; vy -= 30 * dt; py = Math.max(ground, py + vy * dt); pose.rotation.x = Math.max(-.45, pose.rotation.x - dt * 2); if (deadT > 1.5) gameOver(); updateParts(dt); return; }
  speed = Math.min(42, speed + dt * (speed < 30 ? .35 : .15)); const mv = speed * dt; dist += mv;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  rageT = Math.max(0, rageT - dt); magT = Math.max(0, magT - dt); x2T = Math.max(0, x2T - dt); hurtT = Math.max(0, hurtT - dt); swingT = Math.max(0, swingT - dt); spinT = Math.max(0, spinT - dt); landSquash = Math.max(0, landSquash - dt * 4);
  if (rollT > 0) { rollT -= dt; if (rollT <= 0) rolling = false; }
  for (const s of segs) { s.position.z += mv; if (s.position.z > SEG * 1.5) s.position.z -= SEG * NSEG; }
  for (const o of objs) { if (o.dead) continue; o.z += mv + (o.moving || 0) * dt; o.mesh.position.z = o.z; }
  genZ += mv; generate();
  laneX += (lane * LANE - laneX) * Math.min(1, dt * 14);
  // vertical: stand on ramps / train roofs
  const g0 = groundAt(lane, py), wasAir = py > ground + .05; ground = g0;
  vy -= (vy > 0 ? 34 : 46) * dt; py += vy * dt;
  if (py <= ground) { if (wasAir && vy < -6) { SFX.land(); landSquash = 1; dust(); dust(); } py = ground; vy = Math.max(0, vy); }
  if (py <= ground + .02) { stepT -= dt; if (stepT <= 0) { stepT = .16; if (R() < .5) dust(); } }
  const swinging = swingT > 0;
  for (const o of objs) {
    if (o.dead) continue;
    if (o.bonked) { o.vel.y -= 30 * dt; o.mesh.position.x += o.vel.x * dt; o.mesh.position.y += o.vel.y * dt; o.mesh.position.z += o.vel.z * dt; o.z = o.mesh.position.z; o.mesh.rotation.x += o.spin * dt; o.mesh.rotation.z += o.spin * .6 * dt; if (o.mesh.position.y < -12) removeObj(o); continue; }
    if (o.z - (o.len || 0) > 14) { removeObj(o); continue; }
    if (o.type === 'drum' || o.type === 'power') {
      o.mesh.rotation.y += dt * 3; o.mesh.position.y = o.base + Math.sin(T * 4 + o.z * .3) * .15;
      if (magT > 0 && o.type === 'drum' && o.z > -16 && o.z < 2) { o.mesh.position.x += (laneX - o.mesh.position.x) * Math.min(1, dt * 12); o.base += (py + 1.2 - o.base) * Math.min(1, dt * 12); if (Math.abs(o.mesh.position.x - laneX) < .9 && Math.abs(o.z) < 1.6) pickup(o); continue; }
      if (Math.abs(o.lane * LANE - laneX) < 1.1 && Math.abs(o.z) < .9 && Math.abs(o.base - (py + 1.2)) < 1.5) pickup(o);
      continue;
    }
    if (o.type === 'train' && o.moving && !o.honked && o.z > -60 && o.lane === lane) { o.honked = true; SFX.horn(); }
    if (o.type === 'sleepy') { const ph = (T * .8 + o.ph) % 1; o.zz.position.y = 2.2 + ph * .6; o.zz.material.opacity = 1 - ph; o.blob.scale.y = .9 + Math.sin(T * 2.5 + o.ph) * .04; }
    const sameLane = Math.abs(o.lane * LANE - laneX) < 1.25;
    if (!sameLane) continue;
    if (swinging && (o.type === 'sleepy' || o.type === 'crate') && o.z > -4.4 && o.z < 1 && Math.abs(o.mesh.position.y - py) < 1.6) { bonk(o); continue; }
    if (o.type === 'train') {
      const f = o.z, onBody = f - o.len - .2 < 0 && f + .2 > 0;
      if (onBody && py < o.top - .5) hit(o);
      continue;
    }
    const oy = o.mesh.position.y; if (Math.abs(o.z) > (o.len || 1) / 2 + (o.type === 'crate' ? .15 : .35)) continue;
    if (o.type === 'crate') { if (py < oy + o.h - .3) hit(o); }
    else if (o.type === 'beam') { if (!rolling || py > oy + .9) hit(o); }
    else if (o.type === 'sleepy') { if (vy < -2 && py > oy + .55) { bonk(o); vy = 11; } else if (py < oy + o.h - .2) hit(o); }
  }
  for (let i = objs.length - 1; i >= 0; i--) if (objs[i].dead) objs.splice(i, 1);
  updateParts(dt);
}
function update(dt) { const n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n); }

// ================= animation =================
const camPos = new THREE.Vector3(0, 5, 9), camLook = new THREE.Vector3(); let deathA = 0, drumBeat = 0, drumHitAt = 0;
function setLimb(L, a1, a2, side1, side2) { L.upper.rotation.x = a1; L.joint.rotation.x = a2; L.upper.rotation.z = side1 || 0; L.joint.rotation.z = side2 || 0; }
function animatePlayer(dt) {
  player.position.set(laneX, py, 0);
  const showDrum = state === 'menu' || state === 'over'; bigDrum.visible = showDrum;
  if (showDrum) {
    // Tung plays the big drum: TUNG TUNG TUNG (rest) ...
    rig.rotation.set(0, 0, 0); rig.scale.set(1, 1, 1); pose.rotation.set(.08, 0, 0); pose.position.y = 0;
    drumBeat += dt * 2.2; const ph = drumBeat % 4, beat = Math.floor(ph), frac = ph - beat, hitting = beat < 3;
    const lift = hitting ? (frac < .55 ? frac / .55 : 1 - (frac - .55) / .45) : .2; // raise then smash
    setLimb(armR, -1.0 - lift * 1.6, -.9 + lift * .3, -.25); bat.rotation.set(Math.PI / 2 + .25 - lift * .4, 0, 0); setLimb(armL, -.9 - (hitting ? (1 - lift) * .3 : 0), -1.1, .2);
    setLimb(legL, 0, 0); setLimb(legR, 0, 0); pose.position.y = hitting ? Math.abs(Math.sin(frac * Math.PI)) * .03 : Math.sin(T * 3) * .02;
    if (hitting && frac > .97 && drumHitAt !== Math.floor(drumBeat)) { drumHitAt = Math.floor(drumBeat); bigDrum.userData.skin.scale.setScalar(.92); if (AC && !muted && state === 'menu') knock(0, beat === 2 ? 245 : 200, .16); }
    bigDrum.userData.skin.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 10);
    if (state === 'over') rig.rotation.y = Math.PI;
    return finishAnim();
  }
  if (state === 'dying') return finishAnim();
  const run = T * speed * .5, air = py > ground + .08;
  pose.rotation.set(.1 + (air ? -.05 : 0), 0, 0);
  if (air) { const up = vy > 0; setLimb(legL, up ? -1.1 : -.6, up ? 1.4 : .5); setLimb(legR, up ? .3 : .2, up ? .9 : .3); setLimb(armL, -2.2, -.6, .3); }
  else { const s = Math.sin(run), c = Math.cos(run); setLimb(legL, s * .95, Math.max(0, -c) * 1.3 + .1); setLimb(legR, -s * .95, Math.max(0, c) * 1.3 + .1); setLimb(armL, -s * .8, -.7, .12); }
  if (swingT > 0) { const k = 1 - swingT / .3, e = k < .25 ? k / .25 : 1; setLimb(armR, lerp(-2.6, -1.3, e), -.25, lerp(.9, -1.1, e)); bat.rotation.set(lerp(.3, 1.6, e), 0, lerp(-1.2, .2, e)); }
  else { const s = air ? 0 : Math.sin(run) * .12; setLimb(armR, -.35 + s, -1.55, .3); bat.rotation.set(1.25, 0, -.55); }
  pose.position.y = air ? 0 : Math.abs(Math.sin(run)) * .1 - landSquash * .12; pose.scale.set(1 + landSquash * .08, 1 - landSquash * .1, 1 + landSquash * .08);
  if (rolling) { const k = 1 - rollT / .7; rig.rotation.x = -k * Math.PI * 2; rig.scale.set(1, .6, 1); rig.position.y = .1; setLimb(legL, -1.6, 2); setLimb(legR, -1.6, 2); setLimb(armL, -2, -1.2); }
  else { rig.rotation.x = 0; rig.scale.set(1, 1, 1); rig.position.y = 0; }
  rig.rotation.y = Math.PI + (spinT > 0 ? (1 - spinT / .45) * Math.PI * 2 : 0); rig.rotation.z = (lane * LANE - laneX) * -.1;
  finishAnim();
}
function finishAnim() {
  rig.visible = !(hurtT > 0 && state === 'play' && Math.floor(T * 16) % 2);
  armorBubble.visible = armor > 0 && state === 'play'; armorBubble.material.opacity = .1 + Math.sin(T * 5) * .04;
  batGlow.material.opacity = rageT > 0 && state === 'play' ? .5 + Math.sin(T * 20) * .2 : 0; rageLight.intensity = rageT > 0 && state === 'play' ? 25 : 0; rageLight.position.set(laneX, py + 2, 0);
  blobShadow.visible = !HQ; blobShadow.position.set(laneX, ground + .03, 0); blobShadow.scale.setScalar(clamp(1 - (py - ground) * .15, .4, 1));
  pLight.position.set(laneX + (state === 'play' ? 1.5 : 1.5), py + (state === 'play' ? 5 : 3.5), state === 'play' ? -2 : (state === 'menu' ? 3.5 : -3.5)); pLight.intensity = state === 'play' ? 10 : 18;
  sun.position.set(laneX - 5, 14, 6); sun.target.position.set(laneX, 0, -4);
}
function updateCamera(dt) {
  let tp, tl;
  if (state === 'menu') { const a = Math.sin(T * .2) * .5; tp = new THREE.Vector3(Math.sin(a) * 5 + 1, 2.6, 7 + Math.cos(a) * .5); tl = new THREE.Vector3(.2, 1.8, 0); }
  else if (state === 'over' || state === 'dying') { deathA = Math.min(Math.PI * .88, deathA + dt * 2.6); tp = new THREE.Vector3(laneX + Math.sin(deathA) * 6.5, py + 3 - deathA * .3, Math.cos(deathA) * 6.5); tl = new THREE.Vector3(laneX, py + 1.5, 0); }
  else { tp = new THREE.Vector3(laneX * .75, 4.6 + py * .8, 8.2); tl = new THREE.Vector3(laneX * .85, 1.6 + py * .7, -8); }
  const k = Math.min(1, dt * (state === 'play' ? 7 : 3)); if (state === 'dying' || state === 'over') camPos.copy(tp); else camPos.lerp(tp, k); camLook.lerp(tl, k);
  camera.position.copy(camPos); if (shake > 0) { camera.position.x += rr(-1, 1) * shake * .5; camera.position.y += rr(-1, 1) * shake * .5; shake = Math.max(0, shake - dt * 2); }
  camera.lookAt(camLook); const fov = 62 + (state === 'play' ? (speed - 18) * .35 : 0); if (Math.abs(camera.fov - fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ================= HUD + flow =================
const score = () => Math.floor(dist) + scoreBonus;
function hud() {
  $('hScore').textContent = score().toLocaleString(); $('hDrums').textContent = '🥁 ' + drumsGot; $('hBonk').textContent = '💥 ' + bonks; $('hArmor').textContent = '🛡️'.repeat(armor); $('hMult').textContent = combo > 1 ? 'COMBO x' + Math.min(combo, 8) : '';
  const pw = []; if (rageT > 0) pw.push(['🔥 Rage', rageT / rageDur()]); if (magT > 0) pw.push(['🧲 Magnet', magT / magDur()]); if (x2T > 0) pw.push(['✖️2 Drums', x2T / x2Dur()]);
  const html = pw.map(p => '<div>' + p[0] + '<i style="width:' + (p[1] * 100).toFixed(0) + '%"></i></div>').join(''); if ($('pw').innerHTML !== html) $('pw').innerHTML = html;
}
let skinI = Math.max(0, SKINS.findIndex(s => s.id === SV.skin));
function coinsUI() { ['mCoins', 'sCoins'].forEach(i => $(i).textContent = '🥁 ' + Math.floor(SV.coins).toLocaleString()); }
function skinUI() {
  const s = SKINS[skinI], own = SV.own[s.id]; $('skName').innerHTML = s.n + '<small>' + s.d + (own ? '' : ' · 🔒') + '</small>';
  if (own) { SV.skin = s.id; saveSV(); $('skBuy').style.display = 'none'; $('play').style.display = ''; } else { $('skBuy').style.display = ''; $('skBuy').textContent = 'Unlock 🥁 ' + s.c.toLocaleString(); $('skBuy').disabled = SV.coins < s.c; $('skBuy').style.opacity = SV.coins < s.c ? .5 : 1; $('play').style.display = 'none'; }
  applySkin(s.id); coinsUI();
}
$('skL').onclick = e => { e.target.blur(); skinI = (skinI + SKINS.length - 1) % SKINS.length; skinUI(); }; $('skR').onclick = e => { e.target.blur(); skinI = (skinI + 1) % SKINS.length; skinUI(); };
$('skBuy').onclick = () => { const s = SKINS[skinI]; if (SV.coins < s.c) return; SV.coins -= s.c; SV.own[s.id] = 1; saveSV(); SFX.tung(); skinUI(); };
function start() {
  if ($('shop').classList.contains('on')) return;
  if (!SV.own[SKINS[skinI].id]) { skinI = Math.max(0, SKINS.findIndex(s => s.id === SV.skin && SV.own[s.id])); skinUI(); }
  au(); reset(); state = 'play'; applySkin(); ['menu', 'over', 'pause'].forEach(i => $(i).classList.remove('on')); $('hud').style.display = 'block'; $('pauseBtn').style.display = '';
  rig.rotation.set(0, Math.PI, 0); rig.scale.set(1, 1, 1); pose.rotation.set(0, 0, 0); musicT = 0; beatI = 0; camPos.set(0, 4.6, 8.2);
  goT = 1.1; $('go').textContent = 'GO!'; $('go').style.display = 'block';
}
function gameOver() {
  state = 'over'; overT = 0; $('hud').style.display = 'none'; $('pw').innerHTML = ''; $('pauseBtn').style.display = 'none';
  const s = score(), earn = Math.round((drumsGot + bonks * 2) * (1 + lv('cash') * .15) * (SV.skin === 'gold' ? 1.25 : 1));
  SV = Object.assign(SV, ls.get('tung2_save', {})); SV.coins += earn; const nb = s > SV.best; if (nb) SV.best = s; saveSV(); coinsUI();
  $('oTitle').textContent = nb ? 'New best!' : ['Bonked!', 'Timber!', 'Splinters!', 'Ouch!'][Math.floor(R() * 4)]; $('oWhy').textContent = why;
  $('oScore').textContent = s.toLocaleString() + ' points · ' + Math.floor(dist) + 'm · ' + bonks + ' bonks · best ' + SV.best.toLocaleString();
  $('oCoins').textContent = '+' + earn + ' 🥁 (' + Math.floor(SV.coins).toLocaleString() + ' total)';
  $('over').classList.add('on'); leaderboard($('lb2'), s);
}
let shopFrom = 'menu';
function openShop(from) { shopFrom = from; $(from).classList.remove('on'); $('shop').classList.add('on'); renderShop(); }
function renderShop() { coinsUI(); $('ups').innerHTML = UPS.map(u => { const l = lv(u.id), max = l >= u.c.length, cost = u.c[l]; return '<div class="up"><div class="ic">' + u.ic + '</div><div class="tx"><b>' + u.n + '</b> <span class="pips">' + '●'.repeat(l) + '○'.repeat(u.c.length - l) + '</span><br>' + u.d(max ? l : l + 1) + '</div><button data-u="' + u.id + '"' + (max || SV.coins < cost ? ' disabled' : '') + '>' + (max ? 'MAX' : '🥁 ' + cost) + '</button></div>'; }).join('');
  $('ups').querySelectorAll('button').forEach(b => b.onclick = () => { const u = UPS.find(x => x.id === b.dataset.u), l = lv(u.id), c = u.c[l]; if (c == null || SV.coins < c) return; SV.coins -= c; SV.up[u.id] = l + 1; saveSV(); SFX.tung(); renderShop(); }); }
$('play').onclick = start; $('again').onclick = start;
$('toMenu').onclick = () => { $('over').classList.remove('on'); $('menu').classList.add('on'); state = 'menu'; reset(); skinUI(); };
$('shop1').onclick = () => openShop('menu'); $('shop2').onclick = () => openShop('over');
$('back').onclick = () => { $('shop').classList.remove('on'); $(shopFrom).classList.add('on'); coinsUI(); skinUI(); };

function leaderboard(boxEl, s) {
  const FB = window.GR && window.GR.FB; if (!FB) { boxEl.innerHTML = '<div class="hd">Leaderboard needs the online database</div>'; return; }
  const me = window.GR.id, nm = window.GR.name(), url = FB + '/lb/tung2';
  boxEl.innerHTML = '<div class="hd">Loading top runners…</div>';
  const post = s > 0 ? fetch(url + '/' + me + '.json').then(r => r.json()).then(cur => { if (!cur || s > cur.s) return fetch(url + '/' + me + '.json', { method: 'PUT', body: JSON.stringify({ n: String(nm).slice(0, 20), s }) }); }).catch(() => {}) : Promise.resolve();
  post.then(() => fetch(url + '.json')).then(r => r.json()).then(d => {
    const rows = Object.entries(d || {}).map(([k, v]) => ({ k, n: v && v.n, s: v && +v.s || 0 })).filter(r => r.n).sort((a, b) => b.s - a.s).slice(0, 8);
    boxEl.innerHTML = '<div class="hd">🌍 Top runners</div>' + (rows.length ? rows.map((r, i) => '<div class="' + (r.k === me ? 'me' : '') + '"><span>' + (i + 1) + '. ' + String(r.n).replace(/[<>&"]/g, '') + '</span><span>' + r.s.toLocaleString() + '</span></div>').join('') : '<div class="hd">No runs yet. Be the first!</div>');
  }).catch(() => { boxEl.innerHTML = '<div class="hd">Leaderboard unavailable right now</div>'; });
}
setTimeout(() => leaderboard($('lb1'), 0), 900);

// ================= loop =================
reset(); skinUI();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state === 'play' || state === 'dying') { update(dt); musicTick(dt); hud(); if (state === 'over') {} }
  else { T += dt; if (state === 'over') overT += dt; if (state === 'menu') for (const s of segs) { s.position.z += dt * 2; if (s.position.z > SEG * 1.5) s.position.z -= SEG * NSEG; } }
  if (goT > 0) { goT -= dt; const g = $('go'); g.style.opacity = Math.min(1, goT * 2); g.style.transform = 'translate(-50%,-50%) scale(' + (1 + (1.1 - goT) * .4) + ')'; if (goT <= 0) g.style.display = 'none'; }
  animatePlayer(dt); updateCamera(dt); renderer.render(scene, camera); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__t2 = { get state() { return state; }, get objs() { return objs; }, get lane() { return lane; }, get py() { return py; }, get ground() { return ground; }, get rolling() { return rolling; }, get dist() { return dist; }, get bonks() { return bonks; }, get why() { return why; }, get info() { return renderer.info.render; }, act, start, die, mk: { mkTrain, mkCrate, mkBarrier, mkSleepy }, clear() { for (const o of objs) scene.remove(o.mesh); objs.length = 0; genZ = -9999; } };
