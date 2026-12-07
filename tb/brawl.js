/* Tung Brawl v2 — engine (built from tbsrc parts) */
(function () {
'use strict';
var W = 640, H = 360;
var cv = document.getElementById('c'), scx = cv.getContext('2d');
var low = document.createElement('canvas'); low.width = W / 2; low.height = H / 2;
var cx = low.getContext('2d'); cx.imageSmoothingEnabled = false;
function blit() { scx.imageSmoothingEnabled = false; scx.drawImage(low, 0, 0, W, H); }
function fit() { var s = Math.max(1, Math.min(innerWidth / W, innerHeight / H)); s = s >= 2 ? Math.floor(s) : s; cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();
function $(id) { return document.getElementById(id); }
var PF = '"Press Start 2P", monospace';
var FB = (window.GR && GR.FB) || 'https://game-site-2a81e-default-rtdb.firebaseio.com';
var SAVE = (function () { try { return JSON.parse(localStorage.getItem('tb_save')) || {}; } catch (e) { return {}; } })();
SAVE.w = SAVE.w || {}; SAVE.own = SAVE.own || {}; SAVE.cos = SAVE.cos || {};
if (typeof SAVE.coins !== 'number' || !isFinite(SAVE.coins)) SAVE.coins = 0;
SAVE.ow = SAVE.ow || 0;
function save() { try { localStorage.setItem('tb_save', JSON.stringify(SAVE)); } catch (e) {} coinsUI(); }
function coinsUI() { var el = $('coins'); if (el) el.textContent = '🪙 ' + Math.floor(SAVE.coins); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function myName() { try { return (window.GR && GR.name()) || 'player'; } catch (e) { return 'player'; } }

// ---------------- fighters ----------------
var FR = ['idle0','idle1','walk0','walk1','walk2','walk3','run0','run1','run2','run3','jump','fall',
          'jab0','jab1','heavy0','heavy1','heavy2','up','air','spec0','spec1','upb','hurt','win'];
var FI = {}; FR.forEach(function (f, i) { FI[f] = i; });
var FW = 48, FH = 40, AX = 48, AY = 76;   // sheet frames are 48x40, drawn 2x in world units
// move data: s startup, a active, e endlag, hb [x fwd, y up(-), w, h], d dmg, bkb base kb, kbg kb growth, an angle (deg, neg = meteor)
var CH = {
  tt: { name: 'Triple T', file: 'tt', desc: 'all-rounder. the bat bonks HARD', spd: 2.5, air: 2.2, jump: 7.4, grav: .36, fall: 5.6, wt: 98, hw: 22, hh: 60, head: [17, 2, 15, 15],
    sp: 'Tung Bonk', ub: 'Drum Rocket', ds: 'Tung Slam',
    mv: {
      jab:   { s: 3, a: 3, e: 8, hb: [16, -40, 30, 22], d: 4, bkb: 22, kbg: 40, an: 40 },
      down:  { s: 5, a: 4, e: 12, hb: [20, -10, 40, 16], d: 6, bkb: 35, kbg: 50, an: 22 },
      heavy: { s: 14, a: 5, e: 22, hb: [26, -44, 48, 36], d: 15, bkb: 32, kbg: 100, an: 40 },
      up:    { s: 5, a: 6, e: 12, hb: [2, -74, 40, 34], d: 8, bkb: 32, kbg: 95, an: 88 },
      air:   { s: 4, a: 8, e: 12, hb: [8, -40, 50, 38], d: 8, bkb: 22, kbg: 90, an: 45 },
      dair:  { s: 8, a: 6, e: 14, hb: [0, -6, 32, 24], d: 10, bkb: 22, kbg: 80, an: -75 },
      spec:  { s: 12, a: 7, e: 18, hb: [26, -40, 44, 32], d: 12, bkb: 40, kbg: 85, an: 30, lunge: 5 },
      upb:   { s: 3, a: 18, e: 14, hb: [0, -40, 40, 50], d: 6, bkb: 45, kbg: 60, an: 80, rise: 9.4 },
      dspec: { s: 8, a: 5, e: 18, hb: [0, -14, 100, 26], d: 9, bkb: 50, kbg: 70, an: 60, both: 1, slam: { hb: [0, -8, 34, 26], d: 11, bkb: 25, kbg: 70, an: -70 } }
    } },
  pork: { name: 'John Pork', file: 'pork', desc: 'heavy & slow. calls stun. counters', spd: 2.0, air: 1.8, jump: 6.8, grav: .38, fall: 6.0, wt: 120, hw: 28, hh: 64, head: [15, 1, 18, 16],
    sp: 'Incoming Call', ub: 'Belly Bounce', ds: 'On Hold (counter)',
    mv: {
      jab:   { s: 5, a: 4, e: 10, hb: [16, -34, 30, 28], d: 5, bkb: 26, kbg: 45, an: 35 },
      down:  { s: 6, a: 5, e: 14, hb: [20, -10, 44, 18], d: 8, bkb: 40, kbg: 55, an: 25 },
      heavy: { s: 18, a: 6, e: 24, hb: [24, -46, 46, 34], d: 18, bkb: 36, kbg: 100, an: 38 },
      up:    { s: 7, a: 6, e: 14, hb: [0, -78, 44, 34], d: 10, bkb: 36, kbg: 92, an: 88 },
      air:   { s: 6, a: 8, e: 14, hb: [0, -30, 54, 42], d: 11, bkb: 26, kbg: 90, an: 50 },
      dair:  { s: 10, a: 8, e: 16, hb: [0, -4, 36, 26], d: 13, bkb: 26, kbg: 85, an: -80 },
      spec:  { s: 14, a: 2, e: 20, proj: { k: 'phone', vx: 4.2, vy: 0, g: 0, life: 80, d: 6, bkb: 20, kbg: 20, an: 20, stun: 45, w: 16, h: 16 } },
      upb:   { s: 4, a: 16, e: 16, hb: [0, -36, 46, 50], d: 8, bkb: 42, kbg: 60, an: 75, rise: 8.6 },
      dspec: { s: 3, a: 28, e: 18, counter: 1 }
    } },
  mo: { name: 'Mohammed', file: 'mo', desc: 'fast & light. ratios from range', spd: 2.9, air: 2.5, jump: 7.6, grav: .34, fall: 5.4, wt: 82, hw: 22, hh: 64, head: [15, 0, 17, 17],
    sp: 'Ratio', ub: 'Wifi Jump', ds: 'Airplane Mode',
    mv: {
      jab:   { s: 2, a: 3, e: 6, hb: [16, -42, 30, 20], d: 3, bkb: 20, kbg: 35, an: 35 },
      down:  { s: 4, a: 3, e: 9, hb: [18, -10, 38, 16], d: 5, bkb: 30, kbg: 45, an: 15 },
      heavy: { s: 11, a: 4, e: 18, hb: [26, -44, 44, 28], d: 13, bkb: 30, kbg: 98, an: 38 },
      up:    { s: 4, a: 5, e: 10, hb: [0, -76, 38, 30], d: 6, bkb: 28, kbg: 90, an: 88 },
      air:   { s: 3, a: 7, e: 10, hb: [18, -42, 42, 30], d: 7, bkb: 20, kbg: 88, an: 40 },
      dair:  { s: 6, a: 5, e: 12, hb: [0, -6, 28, 22], d: 8, bkb: 20, kbg: 75, an: -70 },
      spec:  { s: 8, a: 2, e: 12, proj: { k: 'ratio', vx: 6.5, vy: 0, g: 0, life: 55, d: 5, bkb: 25, kbg: 35, an: 25, w: 24, h: 18 } },
      upb:   { s: 3, a: 18, e: 12, hb: [0, -40, 36, 46], d: 5, bkb: 36, kbg: 55, an: 80, rise: 9.8 },
      dspec: { s: 2, a: 24, e: 14, ha: 5, hb: [0, -34, 74, 54], d: 3, bkb: 48, kbg: 30, an: 45, both: 1, intang: 1 }
    } }
};
var ORDER = ['tt', 'pork', 'mo'];
CH.tt.dsk = 'slam'; CH.pork.dsk = 'counter'; CH.mo.dsk = 'intang';
(function () {
  function cl(o) { return JSON.parse(JSON.stringify(o)); }
  var TPL = { light: CH.mo.mv, mid: CH.tt.mv, heavy: CH.pork.mv };
  var DS = { slam: CH.tt.mv.dspec, counter: CH.pork.mv.dspec, intang: CH.mo.mv.dspec };
  var HEADS = {"tral": [13, 0, 18, 18], "bomb": [8, 1, 18, 18], "bale": [16, 0, 18, 18], "capa": [14, 0, 18, 18], "brr": [12, 0, 18, 18], "chimp": [11, 2, 18, 18], "lir": [11, 0, 18, 18], "goose": [15, 0, 18, 18], "bonec": [14, 0, 18, 18], "trip": [15, 0, 17, 17], "frigo": [14, 0, 18, 18], "vaca": [12, 1, 18, 18], "glorbo": [15, 0, 18, 18], "burb": [14, 0, 18, 18], "spij": [16, 0, 18, 18], "orang": [14, 0, 18, 18]};
  var LIST = [
    ['tral', 'Tralalero', 'speedy shark in sneakers', 'mid', [2.8, 2.4, 7.6, .35, 5.6, 92, 22, 58], 'Shark Wave', { k: 'wave', vx: 5, life: 60, d: 6, bkb: 25, kbg: 40, an: 30, w: 22, h: 14 }, 'Fin Spin', 9.4, 'slam', 'Belly Flop'],
    ['bomb', 'Bombardiro', 'bomber croc. drops bombs', 'heavy', [2.0, 2.0, 6.8, .36, 5.8, 118, 28, 60], 'Air Raid', { k: 'tbomb', vx: 2.2, vy: -3, g: .3, life: 70, d: 16, bkb: 50, kbg: 85, an: 70, w: 14, h: 16, cool: 60 }, 'Takeoff', 10, 'slam', 'Dive Bomb'],
    ['bale', 'Ballerina', 'graceful & fast. spins', 'light', [3.1, 2.6, 7.9, .33, 5.2, 78, 18, 60], 'Pirouette', { s: 6, a: 12, e: 12, hb: [0, -36, 52, 40], d: 9, bkb: 35, kbg: 70, an: 55, lunge: 4, both: 1 }, 'Grand Jete', 10, 'intang', 'Twirl'],
    ['capa', 'Cappuccino Assassino', 'ninja. dashes right thru u', 'light', [3.0, 2.5, 7.6, .35, 5.6, 84, 22, 60], 'Espresso Dash', { s: 8, a: 8, e: 16, hb: [20, -40, 46, 26], d: 11, bkb: 35, kbg: 80, an: 25, lunge: 8 }, 'Steam Jump', 9.6, 'counter', 'Shadow Step'],
    ['brr', 'Brr Brr Patapim', 'huge tree. huge feet. huge hits', 'heavy', [1.8, 1.7, 6.6, .39, 6.2, 128, 28, 64], 'Root Smash', { s: 18, a: 6, e: 22, hb: [24, -24, 50, 40], d: 17, bkb: 45, kbg: 95, an: 45, lunge: 2 }, 'Branch Up', 8.4, 'slam', 'Stomp'],
    ['chimp', 'Chimpanzini', 'tricky. banana peels trip u', 'light', [2.9, 2.5, 7.8, .34, 5.4, 80, 22, 60], 'Peel', { k: 'peel', vx: 3, vy: -1, g: .3, life: 150, d: 3, bkb: 10, kbg: 10, an: 80, stun: 60, w: 16, h: 8, cool: 50 }, 'Monkey Flip', 9.8, 'intang', 'Peel Out'],
    ['lir', 'Lirili Larila', 'cactus elephant. spiky', 'mid', [2.2, 2.0, 7.0, .37, 5.8, 108, 24, 62], 'Needle Shot', { k: 'spike', vx: 6, life: 50, d: 6, bkb: 22, kbg: 40, an: 20, w: 16, h: 8 }, 'Trunk Spring', 9, 'counter', 'Cactus Hug'],
    ['goose', 'Bombombini Gusini', 'pilot goose. floaty. HONK', 'mid', [2.6, 2.6, 7.2, .28, 4.6, 88, 22, 62], 'HONK', { k: 'honk', vx: 2.5, life: 20, d: 8, bkb: 40, kbg: 55, an: 40, w: 36, h: 36 }, 'Takeoff', 9, 'slam', 'Goose Dive'],
    ['bonec', 'Boneca Ambalabu', 'frog on a tire. rolls over u', 'mid', [2.5, 2.1, 7.2, .36, 5.6, 102, 24, 60], 'Tire Roll', { s: 6, a: 14, e: 14, hb: [12, -20, 34, 30], d: 10, bkb: 35, kbg: 70, an: 35, lunge: 7 }, 'Frog Hop', 10, 'slam', 'Belly Bounce'],
    ['trip', 'Trippi Troppi', 'shrimp cat. bubbles trap u', 'light', [2.8, 2.6, 7.6, .33, 5.2, 76, 22, 58], 'Bubble', { k: 'bubble', vx: 2.6, vy: -.3, life: 100, d: 4, bkb: 15, kbg: 15, an: 60, stun: 40, w: 18, h: 18 }, 'Tail Flick', 9.6, 'intang', 'Shell Shock'],
    ['frigo', 'Frigo Camelo', 'fridge camel. freezes u', 'heavy', [1.9, 1.8, 6.6, .38, 6.0, 124, 28, 62], 'Ice Cube', { k: 'ice', vx: 4.5, life: 70, d: 6, bkb: 15, kbg: 20, an: 20, stun: 55, w: 14, h: 14 }, 'Hump Jump', 8.6, 'counter', 'Cold Storage'],
    ['vaca', 'La Vaca Saturno', 'space cow. floaty but heavy', 'heavy', [2.0, 2.2, 7.0, .30, 4.8, 116, 26, 60], 'Ring Toss', { k: 'ring', vx: 5, life: 70, d: 9, bkb: 30, kbg: 60, an: 40, w: 26, h: 10 }, 'Orbit', 9, 'slam', 'Meteor Moo'],
    ['glorbo', 'Glorbo Fruttodrillo', 'watermelon croc. seed spam', 'mid', [2.4, 2.1, 7.1, .36, 5.6, 104, 24, 60], 'Seed Spit', { k: 'seed', vx: 7.5, life: 40, d: 3, bkb: 20, kbg: 25, an: 15, w: 8, h: 8, cool: 14 }, 'Melon Pop', 9, 'counter', 'Rind Guard'],
    ['burb', 'Burbaloni', 'capybara in a coconut. chill', 'mid', [2.2, 2.1, 7.0, .36, 5.6, 100, 24, 60], 'Coconut Lob', { k: 'coco', vx: 3.6, vy: -4, g: .25, life: 90, d: 10, bkb: 35, kbg: 60, an: 45, w: 14, h: 14 }, 'Chill Jump', 9, 'intang', 'Shell Up'],
    ['spij', 'Spijuniro', 'spy pigeon. fast & sneaky', 'light', [3.0, 2.7, 7.8, .33, 5.2, 80, 22, 60], 'Feather Dart', { k: 'feather', vx: 7.5, life: 48, d: 5, bkb: 22, kbg: 35, an: 25, w: 18, h: 8 }, 'Coo Flight', 10.2, 'intang', 'Disguise'],
    ['orang', 'Orangutini', 'pineapple ape. long arms', 'heavy', [2.2, 2.0, 7.0, .37, 5.8, 114, 26, 62], 'Pineapple Slam', { s: 14, a: 6, e: 20, hb: [28, -36, 50, 40], d: 15, bkb: 40, kbg: 90, an: 40, lunge: 3 }, 'Vine Swing', 9.2, 'slam', 'Ape Drop']
  ];
  LIST.forEach(function (r) {
    var st = r[4], mv = cl(TPL[r[3]]);
    mv.spec = r[6].k ? { s: 10, a: 2, e: 14, proj: r[6] } : r[6];
    mv.upb = cl(TPL[r[3]].upb); mv.upb.rise = r[8];
    mv.dspec = cl(DS[r[9]]);
    if (r[0] === 'orang') ['jab', 'heavy', 'air'].forEach(function (k) { mv[k].hb[0] += 5; });
    CH[r[0]] = { name: r[1], file: r[0], desc: r[2], spd: st[0], air: st[1], jump: st[2], grav: st[3], fall: st[4], wt: st[5], hw: st[6], hh: st[7], head: HEADS[r[0]],
      sp: r[5], ub: r[7], ds: r[10], dsk: r[9], mv: mv };
    ORDER.push(r[0]);
  });
})();
// item-held moves
var IMV = {
  i_drum:  { s: 6, a: 5, e: 14, hb: [28, -40, 54, 40], d: 14, bkb: 40, kbg: 90, an: 45 },
  i_bat:   { s: 16, a: 5, e: 26, hb: [30, -42, 56, 40], d: 24, bkb: 70, kbg: 106, an: 40 },
  i_throw: { s: 4, a: 1, e: 10 },
  cnt:     { s: 1, a: 1, e: 20 }
};
var BOOM = { d: 16, bkb: 50, kbg: 85, an: 70, both: 1 };
var THROWN = { d: 8, bkb: 30, kbg: 50, an: 35 };
function getMove(p, k) { return IMV[k] || p.c.mv[k]; }

// ---------------- costumes ----------------
var COS = [
  { n: 'classic' },
  { n: 'golden', price: 150 },
  { n: 'ocean', f: 'hue-rotate(165deg)', price: 40 },
  { n: 'toxic', f: 'hue-rotate(75deg) saturate(1.4)', price: 40 },
  { n: 'grape', f: 'hue-rotate(255deg)', price: 40 },
  { n: 'shadow', f: 'grayscale(1) brightness(.72) contrast(1.6)', price: 80 }
];
var IMG = {};
ORDER.forEach(function (k) { ['', '_gold'].forEach(function (s) { var i = new Image(); i.src = 'tb/' + CH[k].file + s + '_s.png'; IMG[k + s] = i; }); });
function goldOK(k) { return (SAVE.w[k] || 0) >= 3 || !!SAVE.allGold; }
function owns(ch, i) { if (!i) return true; if (i === 1 && goldOK(ch)) return true; return !!SAVE.own[ch + ':' + i]; }
var SHEETS = {};
function sheet(ch, cos) {
  cos = cos || 0;
  var base = IMG[ch + (cos === 1 ? '_gold' : '')];
  if (!COS[cos] || !COS[cos].f) return base;
  var key = ch + ':' + cos;
  if (SHEETS[key]) return SHEETS[key];
  if (!base.complete || !base.naturalWidth) return base;
  var c = document.createElement('canvas'); c.width = base.naturalWidth; c.height = base.naturalHeight;
  var g = c.getContext('2d'); g.filter = COS[cos].f; g.drawImage(base, 0, 0);
  if (g.filter === 'none' || g.filter === '') return base;
  SHEETS[key] = c; return c;
}
var PCOL = ['#ff5a3c', '#3ca0ff', '#ffd34a', '#4cd964'];

// ---------------- stages ----------------
var STAGES = [
  { id: 'city', name: 'Night City', main: { x1: 130, x2: 510, y: 262 }, plats: [{ x1: 178, x2: 278, y: 198 }, { x1: 362, x2: 462, y: 198 }, { x1: 270, x2: 370, y: 138 }],
    th: { top: '#8a5a2e', face: '#6b4220', stripe: '#ffd34a', under: '#4a2c14', beam: '#2a180b', pt: '#c8894a', pf: '#9a6430', pb: '#5a3412' } },
  { id: 'train', name: 'Train Roof', main: { x1: 86, x2: 554, y: 250 }, plats: [],
    th: { top: '#9aa0ae', face: '#6a7080', stripe: '#c8ccd6', under: '#3a3e4a', beam: '#22252e', pt: '#c8ccd6', pf: '#8a90a0', pb: '#4a4e5a' } },
  { id: 'sky', name: 'Sky Drums', main: { x1: 205, x2: 435, y: 250 }, plats: [{ x1: 112, x2: 182, y: 232 }, { x1: 458, x2: 528, y: 232 }, { x1: 160, x2: 250, y: 176 }, { x1: 390, x2: 480, y: 176 }, { x1: 280, x2: 360, y: 124 }],
    th: { top: '#f4f0e6', face: '#d8342c', stripe: '#ffd34a', under: '#a8221c', beam: '#ffd34a', pt: '#ffe0b0', pf: '#d8903a', pb: '#7a4a1a' } },
  { id: 'lava', name: 'Volcano', main: { x1: 150, x2: 490, y: 268 }, plats: [{ x1: 98, x2: 188, y: 210 }, { x1: 452, x2: 542, y: 210 }, { x1: 276, x2: 364, y: 172 }],
    th: { top: '#5a5058', face: '#3a3238', stripe: '#ff7a1c', under: '#2a2228', beam: '#1a1418', pt: '#7a7078', pf: '#4a4248', pb: '#2a2228' } },
  { id: 'subway', name: 'Tung Station', main: { x1: 116, x2: 524, y: 264 }, plats: [{ x1: 150, x2: 300, y: 192 }, { x1: 340, x2: 490, y: 192 }],
    th: { top: '#b8b4aa', face: '#8a867c', stripe: '#ffd34a', under: '#4a4840', beam: '#2a2824', pt: '#d8d4ca', pf: '#a8a49a', pb: '#5a584e' } }
];
var STAGE = STAGES[0], MAIN, PLATS, SPAWN;
var bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H;
function setStage(id) {
  STAGE = STAGES.filter(function (s) { return s.id === id; })[0] || STAGES[0];
  MAIN = STAGE.main; PLATS = STAGE.plats;
  var mid = (MAIN.x1 + MAIN.x2) / 2; SPAWN = [[mid - 90, MAIN.y], [mid + 90, MAIN.y]];
  drawBG();
}
function drawBG() {
  var g = bgC.getContext('2d'), id = STAGE.id, th = STAGE.th;
  var r = 1234; function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
  function sky(a, b, c) { var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(.6, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function stars(n, maxY) { for (var i = 0; i < n; i++) { g.fillStyle = 'rgba(255,255,255,' + (.3 + rnd() * .6) + ')'; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * maxY), 1 + (rnd() < .1), 1); } }
  function disc(cx0, cy0, rr, col, col2) { for (var my = -rr; my <= rr; my++) for (var mx = -rr; mx <= rr; mx++) { var dd = mx * mx + my * my; if (dd <= rr * rr) { g.fillStyle = dd > rr * rr * .78 ? col2 : col; g.fillRect(cx0 + mx, cy0 + my, 1, 1); } } }
  function city(base, col, wcol, hmin, hmax, step) {
    for (var x = -10; x < W; x += step + Math.floor(rnd() * 14)) {
      var h = hmin + Math.floor(rnd() * (hmax - hmin)), w = step + Math.floor(rnd() * 12);
      g.fillStyle = col; g.fillRect(x, base - h, w, h + 200);
      for (var wy = base - h + 5; wy < base - 6; wy += 7) for (var wx = x + 3; wx < x + w - 3; wx += 6) if (rnd() < .35) { g.fillStyle = wcol; g.fillRect(wx, wy, 2, 3); }
    }
  }
  function cloud(x, y, s, col) { g.fillStyle = col; g.fillRect(x, y, 40 * s, 8 * s); g.fillRect(x + 6 * s, y - 6 * s, 18 * s, 8 * s); g.fillRect(x + 18 * s, y - 10 * s, 14 * s, 8 * s); }
  if (id === 'city') {
    sky('#0a0b1e', '#1d1838', '#3a1e22'); stars(90, 170);
    disc(534, 54, 14, '#fff3d0', '#e8d8a8'); g.fillStyle = 'rgba(255,243,208,.07)'; g.beginPath(); g.arc(534, 54, 26, 0, 6.28); g.fill();
    city(250, '#15132a', 'rgba(255,200,110,.5)', 50, 130, 26); city(290, '#0e0c1c', 'rgba(255,190,90,.8)', 30, 90, 30);
    g.fillStyle = '#08070f'; g.fillRect(0, 300, W, 60);
    g.fillStyle = '#2a2230'; g.fillRect(0, 318, W, 4); g.fillRect(0, 334, W, 4);
    for (var t = 0; t < W; t += 16) { g.fillStyle = '#1a141c'; g.fillRect(t, 322, 8, 12); }
  } else if (id === 'train') {
    sky('#2a1a4a', '#d8604a', '#ffb066');
    disc(470, 214, 34, '#ffd890', '#ffc070');
    for (var hl = 0; hl < 3; hl++) { g.fillStyle = ['#7a3a5a', '#5a2a4a', '#3a1a34'][hl]; for (var hx = 0; hx < W; hx += 2) { var hy = 230 + hl * 22 - Math.round(Math.sin(hx * .012 + hl * 2) * 18 + Math.sin(hx * .031 + hl) * 8); g.fillRect(hx, hy, 2, H); } }
    for (var pole = 20; pole < W; pole += 110) { g.fillStyle = '#1a1020'; g.fillRect(pole, 150, 3, 200); g.fillRect(pole - 10, 154, 24, 2); }
    g.fillStyle = '#1a1020'; g.fillRect(0, 160, W, 1);
    g.fillStyle = '#120a16'; g.fillRect(0, 316, W, 44);
    // train body below the roof
    g.fillStyle = '#4a5060'; g.fillRect(MAIN.x1, MAIN.y + 14, MAIN.x2 - MAIN.x1, 50);
    for (var wx2 = MAIN.x1 + 16; wx2 < MAIN.x2 - 30; wx2 += 44) { g.fillStyle = '#ffd890'; g.fillRect(wx2, MAIN.y + 22, 28, 16); g.fillStyle = '#c89a50'; g.fillRect(wx2, MAIN.y + 34, 28, 4); }
    g.fillStyle = '#d8342c'; g.fillRect(MAIN.x1, MAIN.y + 44, MAIN.x2 - MAIN.x1, 4);
    for (var wh = MAIN.x1 + 30; wh < MAIN.x2; wh += 90) { g.fillStyle = '#111'; g.fillRect(wh, MAIN.y + 62, 18, 10); g.fillRect(wh + 26, MAIN.y + 62, 18, 10); }
  } else if (id === 'sky') {
    sky('#3a8ae8', '#8ac8ff', '#d8f0ff');
    disc(90, 60, 18, '#fff6c0', '#ffe890');
    [[30, 120, 2, 'rgba(255,255,255,.9)'], [380, 70, 1.5, 'rgba(255,255,255,.8)'], [500, 140, 2.4, 'rgba(255,255,255,.9)'], [200, 40, 1, 'rgba(255,255,255,.7)'], [-10, 300, 3, '#fff'], [300, 320, 3.4, '#fff'], [520, 310, 3, '#fff']].forEach(function (c) { cloud(c[0], c[1], c[2], c[3]); });
    for (var bd = 0; bd < 5; bd++) { var bx2 = 260 + bd * 60 + Math.floor(rnd() * 30), by2 = 40 + Math.floor(rnd() * 60); g.fillStyle = '#2a3a5a'; g.fillRect(bx2, by2, 3, 1); g.fillRect(bx2 + 4, by2, 3, 1); g.fillRect(bx2 + 3, by2 + 1, 1, 1); }
  } else if (id === 'lava') {
    sky('#1a0608', '#5a1410', '#c83a10');
    stars(30, 90);
    g.fillStyle = '#2a0c0c'; for (var vx = 0; vx < W; vx += 2) { var vh = 140 + Math.abs(vx - 320) * .55; if (Math.abs(vx - 320) < 40) vh = 140 + 22; g.fillRect(vx, vh, 2, H); }
    g.fillStyle = '#ff7a1c'; g.fillRect(286, 158, 68, 4); g.fillStyle = '#ffd040'; g.fillRect(300, 158, 40, 2);
    for (var sm = 0; sm < 7; sm++) { var sx = 314 + Math.round(Math.sin(sm * 1.3) * 10) - sm * 6, sy = 140 - sm * 17, sr = 7 + sm * 2; g.fillStyle = 'rgba(60,30,30,' + (.55 - sm * .06) + ')'; g.beginPath(); g.arc(sx, sy, sr, 0, 6.28); g.fill(); }
    var lg = g.createLinearGradient(0, 310, 0, H); lg.addColorStop(0, '#ffb020'); lg.addColorStop(1, '#c82a08'); g.fillStyle = lg; g.fillRect(0, 312, W, 48);
    for (var lb = 0; lb < W; lb += 12) { g.fillStyle = '#ffe070'; g.fillRect(lb + Math.floor(rnd() * 6), 312 + Math.floor(rnd() * 3), 4, 2); }
    g.fillStyle = 'rgba(255,140,40,.15)'; g.fillRect(0, 280, W, 32);
  } else if (id === 'subway') {
    g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, W, H);
    for (var ty = 0; ty < 250; ty += 10) for (var tx = (ty / 10 % 2) * 10; tx < W; tx += 20) { g.fillStyle = '#e8e2d4'; g.fillRect(tx, ty, 19, 9); }
    g.fillStyle = '#2a6a3a'; g.fillRect(0, 70, W, 26); g.fillStyle = '#1a4a2a'; g.fillRect(0, 96, W, 3);
    g.fillStyle = '#111'; g.fillRect(250, 20, 140, 36); g.fillStyle = '#fff'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('TUNG ST', 320, 45);
    g.fillStyle = '#ffd34a'; g.fillRect(52, 24, 26, 26); g.fillStyle = '#111'; g.font = 'bold 18px monospace'; g.fillText('T', 65, 44);
    g.fillStyle = '#ffd34a'; g.fillRect(562, 24, 26, 26); g.fillStyle = '#111'; g.fillText('3', 575, 44);
    for (var lt = 40; lt < W; lt += 120) { g.fillStyle = '#fffbe0'; g.fillRect(lt, 4, 60, 4); g.fillStyle = 'rgba(255,250,220,.15)'; g.fillRect(lt - 10, 8, 80, 30); }
    for (var pl = 20; pl < W; pl += 200) { g.fillStyle = '#3a6ad8'; g.fillRect(pl, 120, 50, 70); g.fillStyle = '#fff'; g.fillRect(pl + 4, 124, 42, 30); g.fillStyle = '#d8342c'; g.fillRect(pl + 8, 130, 34, 8); g.fillStyle = '#ffd34a'; g.fillRect(pl + 8, 142, 20, 6); }
    g.fillStyle = '#5a564c'; g.fillRect(0, 250, W, 110);
    g.fillStyle = '#2a2824'; g.fillRect(0, 300, W, 60);
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 330, W, 3); g.fillRect(0, 346, W, 3);
    for (var sl = 0; sl < W; sl += 14) { g.fillStyle = '#3a3026'; g.fillRect(sl, 333, 8, 13); }
  }
  // main platform
  var x1 = MAIN.x1, x2 = MAIN.x2, y = MAIN.y;
  if (id === 'sky') {
    g.fillStyle = th.face; g.fillRect(x1, y + 4, x2 - x1, 30);
    for (var zz = x1; zz < x2; zz += 16) { g.fillStyle = th.beam; g.fillRect(zz, y + 8, 2, 22); g.fillRect(zz + 2, y + 18, 6, 2); }
    g.fillStyle = th.under; g.fillRect(x1, y + 30, x2 - x1, 4);
    g.fillStyle = th.top; g.fillRect(x1 - 2, y, x2 - x1 + 4, 6); g.fillStyle = '#c8c0b0'; g.fillRect(x1 - 2, y + 5, x2 - x1 + 4, 1);
    g.fillStyle = '#000'; g.fillRect(x1 - 2, y + 34, x2 - x1 + 4, 1);
  } else {
    g.fillStyle = th.face; g.fillRect(x1, y, x2 - x1, 14);
    g.fillStyle = th.top; g.fillRect(x1, y, x2 - x1, 4);
    g.fillStyle = th.stripe; for (var k = x1; k < x2; k += 20) g.fillRect(k, y + 4, id === 'train' ? 2 : 10, 2);
    if (id !== 'train') {
      g.fillStyle = th.under; g.fillRect(x1 + 10, y + 14, x2 - x1 - 20, 12); g.fillRect(x1 + 40, y + 26, x2 - x1 - 80, 10);
      g.fillStyle = th.beam; for (var k2 = x1 + 14; k2 < x2 - 14; k2 += 24) g.fillRect(k2, y + 14, 3, 22);
    }
    g.fillStyle = '#000'; g.fillRect(x1, y + 13, x2 - x1, 1);
  }
  PLATS.forEach(function (p) {
    g.fillStyle = th.pf; g.fillRect(p.x1, p.y, p.x2 - p.x1, 6);
    g.fillStyle = th.pt; g.fillRect(p.x1, p.y, p.x2 - p.x1, 2);
    g.fillStyle = th.pb; g.fillRect(p.x1, p.y + 6, p.x2 - p.x1, 2);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(p.x1 + 8, p.y + 8, 2, 8); g.fillRect(p.x2 - 10, p.y + 8, 2, 8);
  });
}
setStage('city');

function ledges() { return [{ x: MAIN.x1, y: MAIN.y, side: -1 }, { x: MAIN.x2, y: MAIN.y, side: 1 }]; }

// ---------------- input ----------------
var keys = {}, pressed = {};
var mode = null;   // null | 'local' | 'online'
addEventListener('keydown', function (e) {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true;
  if (mode && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Escape' && mode) togglePause();
});
addEventListener('keyup', function (e) { keys[e.code] = false; });
addEventListener('blur', function () { keys = {}; });
var KMAP = {
  k1: { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], j: ['KeyW', 'Space'], a: ['KeyF'], h: ['KeyG'], s: ['KeyH'], sh: ['ShiftLeft', 'KeyE'], t: ['KeyT'] },
  k2: { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], j: ['ArrowUp'], a: ['Comma', 'Numpad1'], h: ['Period', 'Numpad2'], s: ['Slash', 'Numpad3'], sh: ['ShiftRight', 'Numpad0'], t: ['Quote', 'Numpad5'] },
  solo: { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], j: ['KeyW', 'ArrowUp', 'Space'], a: ['KeyJ', 'KeyF'], h: ['KeyK', 'KeyG'], s: ['KeyL', 'KeyH'], sh: ['ShiftLeft', 'ShiftRight', 'KeyU', 'KeyE'], t: ['KeyT'] }
};
function anyK(a, set) { for (var i = 0; i < a.length; i++) if (set[a[i]]) return true; return false; }
function readKeys(m) {
  return { l: anyK(m.l, keys), r: anyK(m.r, keys), u: anyK(m.u, keys), d: anyK(m.d, keys), dp: anyK(m.d, pressed), j: anyK(m.j, pressed),
    a: anyK(m.a, pressed), h: anyK(m.h, pressed), hh: anyK(m.h, keys), s: anyK(m.s, pressed), sh: anyK(m.sh, keys), t: anyK(m.t, pressed) };
}
var padPrev = {};
function readPad(idx) {
  var out = { l: false, r: false, u: false, d: false, dp: false, j: false, a: false, h: false, hh: false, s: false, sh: false, t: false, pause: false };
  var gps = navigator.getGamepads ? navigator.getGamepads() : [], gp = gps && gps[idx];
  if (!gp) return out;
  var B = function (i) { var b = gp.buttons[i]; return !!(b && (b.pressed || b.value > .5)); };
  var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  var cur = { l: ax < -.4 || B(14), r: ax > .4 || B(15), u: ay < -.5 || B(12), d: ay > .5 || B(13), tap: ay < -.7, a: B(0), s: B(1), j: B(2) || B(3), h: B(5), sh: B(4) || B(6) || B(7), t: B(8), p: B(9) };
  var pv = padPrev[idx] || {};
  out.l = cur.l; out.r = cur.r; out.u = cur.u; out.d = cur.d; out.dp = cur.d && !pv.d;
  out.j = (cur.j && !pv.j) || (cur.tap && !pv.tap); out.a = cur.a && !pv.a; out.s = cur.s && !pv.s; out.h = cur.h && !pv.h; out.hh = cur.h;
  out.sh = cur.sh; out.t = cur.t && !pv.t; out.pause = cur.p && !pv.p;
  padPrev[idx] = cur;
  return out;
}
function padCount() { var n = 0, g = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < (g ? g.length : 0); i++) if (g[i]) n++; return n; }
var EMPTY = { l: false, r: false, u: false, d: false, dp: false, j: false, a: false, h: false, hh: false, s: false, sh: false, t: false };

// ---------------- audio ----------------
var AC = null;
function snd(f, d, type, vol, slide) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
var MUS = { on: !SAVE.mute, timer: null, step: 0, next: 0 };
var SONGS = {
  city: { bpm: 128, c: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]] },
  train: { bpm: 148, c: [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]] },
  sky: { bpm: 138, c: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]] },
  lava: { bpm: 158, c: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [48, 52, 55]] },
  subway: { bpm: 120, c: [[55, 58, 62], [51, 55, 58], [53, 57, 60], [50, 54, 57]] }
};
function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function note(f, t, d, type, vol, slide) {
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function musSched() {
  var song = SONGS[STAGE.id] || SONGS.city, sp = 60 / song.bpm / 4;
  while (MUS.next < AC.currentTime + .25) {
    var st = MUS.step, i = st % 16, ch = song.c[Math.floor(st / 16) % 4], t = MUS.next;
    if (i % 2 === 0) note(mtof(ch[0] - 24 + (i === 6 || i === 14 ? 12 : 0)), t, sp * 1.7, 'triangle', .09);
    if (i % 4 === 0) note(150, t, .1, 'sine', .12, 40);
    if (i % 8 === 4) note(1800 + Math.random() * 400, t, .04, 'square', .012);
    var sec = Math.floor(st / 64) % 2;
    var pat = sec ? [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0] : [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];
    if (pat[i]) { var arp = [0, 1, 2, 1, 2, 0, 1, 2], n = ch[arp[(st * 3 + (st >> 4)) % 8]] + (sec ? 12 : 0); note(mtof(n), t, sp * 1.4, 'square', .022); }
    MUS.step++; MUS.next += sp;
  }
}
function musStart() {
  musStop(); if (!MUS.on) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
  MUS.step = 0; MUS.next = AC.currentTime + .15; MUS.timer = setInterval(musSched, 60); musSched();
}
function musStop() { clearInterval(MUS.timer); MUS.timer = null; }
addEventListener('keydown', function (e) {
  if (e.code !== 'KeyM' || (document.activeElement && document.activeElement.tagName === 'INPUT')) return;
  MUS.on = !MUS.on; SAVE.mute = !MUS.on; save(); if (MUS.on && mode) musStart(); else musStop();
});



// ---------------- game state ----------------
var P = [], projs = [], items = [], fx = [], pops = [];
var shake = 0, frame = 0, state = 'menu', cd = 0, overT = 0, hitstop = 0, slow = 0, flash = 0, paused = false;
var cam = { x: W / 2, y: H / 2, z: 1 };
var opts = { stocks: 3, items: 2, map: 'random' };
var SLOT_TYPES = ['k1', 'k2', 'pad0', 'pad1', 'pad2', 'pad3', 'bot1', 'bot2', 'bot3', 'off'];
var slots = [{ type: 'k1', ch: 'tt', cos: 0 }, { type: 'bot2', ch: 'pork', cos: 0 }, { type: 'off', ch: 'mo', cos: 0 }, { type: 'off', ch: 'tt', cos: 2 }];
var projSeq = 1, itemSeq = 1, itemT = 300, matchStart = 0, banner = null;
var DECAY = 0.088, LSPD = 0.06;

function isBot(t) { return /^bot/.test(t); }
function mkF(i, sl, n, r) {
  var c = CH[sl.ch];
  var sp = spawnPoint(r, n);
  return { i: i, sl: sl, ch: sl.ch, c: c, cos: sl.cos || 0, name: sl.name || (isBot(sl.type) ? 'CPU' : c.name), bot: isBot(sl.type) ? +sl.type.slice(3) - 1 : -1,
    x: sp[0], y: sp[1], vx: 0, vy: 0, lvx: 0, lvy: 0, f: sp[0] < (MAIN.x1 + MAIN.x2) / 2 ? 1 : -1, gnd: true, jumps: 1,
    pct: 0, st: opts.stocks, mv: null, mt: 0, ms: 0, hs: 0, inv: 0, ub: false, helpless: false, drop: 0, walkT: 0, dead: 0, hitBy: {}, cool: 0,
    remote: !!sl.remote, sh: false, shp: 60, ss: 0, chg: 0, cm: 1, tn: 0, tq: 0, lg: -1, lgAt: 0, lgT: 0, lgInv: true, lcd: 0, climb: 0, climbL: null, climbK: '',
    roll: 0, rollDir: 0, prevRd: 0, ff: false, item: null, iuse: 0, star: 0, sc: 1, fxS: {}, combo: 0, lastHit: -1, lastHitT: -9999, rp: 0, slam: false,
    outAt: 0, gone: false, an: 'idle0', lastInp: EMPTY,
    stt: { taken: [0, 0, 0, 0], kos: [0, 0, 0, 0], sd: 0, falls: 0, combo: [0, 0, 0, 0] }, ai: { t: 0, inp: {}, sh: 0, lt: 0 } };
}
function spawnPoint(r, n) {
  var w = MAIN.x2 - MAIN.x1, k = n <= 2 ? [0.28, 0.72][r] : 0.14 + 0.72 * r / (n - 1);
  return [MAIN.x1 + w * k, MAIN.y];
}

function startMatch(list, cfg) {
  // list: array of slot configs (only active ones, index = fighter id)
  projs = []; items = []; fx = []; pops = []; frame = 0; hitstop = 0; slow = 0; flash = 0; paused = false; banner = null;
  setStage(cfg.map);
  opts.stocks = cfg.stocks; opts.items = cfg.items;
  var act = []; list.forEach(function (sl, i) { if (sl) act.push(i); });
  P = act.map(function (i, r) { return mkF(i, list[i], act.length, r); });
  itemT = 360 + Math.floor(Math.random() * 240);
  state = 'count'; cd = 180; cam = { x: W / 2, y: H / 2, z: 1 };
  matchStart = performance.now();
  showOv(null); musStart();
}

// ---------------- geometry ----------------
function scl(p) { return p.sc || 1; }
function hurtRect(p) { var s = scl(p), w = p.c.hw * s, h = p.c.hh * s; return [p.x - w / 2, p.y - h, w, h]; }
function hitRect(p, hb) { var s = scl(p); return [p.x + hb[0] * s * p.f - hb[2] * s / 2, p.y + hb[1] * s - hb[3] * s / 2, hb[2] * s, hb[3] * s]; }
function ov(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; }
function activeHB(p) {
  if (!p.mv || p.dead) return null;
  var m = getMove(p, p.mv); if (!m) return null;
  if (p.slam && p.mv === 'dspec' && m.slam) return m.slam;
  if (!m.hb) return null;
  if (p.mt >= m.s && p.mt < m.s + (m.ha || m.a)) return m;
  return null;
}
function countering(p) { if (p.mv !== 'dspec' || p.c.dsk !== 'counter') return false; var m = p.c.mv.dspec; return p.mt >= m.s && p.mt < m.s + m.a; }
function intang(p) {
  if (p.inv > 0 || p.star > 0 || p.dead > 0 || p.climb > 0) return true;
  if (p.mv === 'dspec' && p.c.dsk === 'intang') { var m = p.c.mv.dspec; return p.mt >= m.s && p.mt < m.s + m.a; }
  return false;
}

// ---------------- fighter step ----------------
function startMove(p, k) {
  var m = getMove(p, k); if (!m) return;
  if (k === 'upb') { if (p.ub) return; p.ub = true; }
  if (k === 'spec' && m.proj && p.cool > 0) return;
  p.mv = k; p.mt = 0; p.ms = (p.ms + 1) % 100000; p.chg = 0; p.cm = 1; p.slam = false;
  if (k === 'dspec' && p.c.dsk === 'slam' && !p.gnd) { p.slam = true; p.vy = 2; }
  if (k === 'dspec' && p.c.dsk === 'counter') { p.vx *= .3; if (!p.gnd) p.vy = Math.min(p.vy, 1); }
  if (k === 'dspec' && p.c.dsk === 'intang') { snd(1400, .15, 'triangle', .05, 600); if (!p.gnd) p.vy = Math.min(p.vy, -1.5); }
  if (k === 'heavy' || k === 'i_bat') snd(140, .12, 'sawtooth', .05);
}

function trollTick(p) {
  var e = p.fxS, any = false;
  for (var k in e) { if (e[k] > 0) { e[k]--; any = true; } }
  p.sc = e.giant > 0 ? 1.6 : (e.tiny > 0 ? 0.55 : 1);
  return any;
}

function stepFighter(p, inp) {
  var c = p.c, g = c.grav * (p.fxS.lowgrav > 0 ? 0.45 : 1);
  if (p.fxS.reverse > 0) { var t = inp.l; inp = Object.assign({}, inp, { l: inp.r, r: t }); }
  p.lastInp = inp;
  if (p.dead > 0) { p.dead--; if (p.dead === 0) respawn(p); return; }
  if (p.inv > 0) p.inv--; if (p.star > 0) p.star--; if (p.cool > 0) p.cool--; if (p.drop > 0) p.drop--; if (p.lcd > 0) p.lcd--;
  trollTick(p);
  p.sh = false; if (p.shp < 60) p.shp = Math.min(60, p.shp + .12);
  if (p.rp > 0) { // respawn platform
    p.rp--; p.vx = p.vy = p.lvx = p.lvy = 0; p.gnd = false;
    var moved = inp.l || inp.r || inp.j || inp.d || inp.a || inp.h || inp.s;
    if (moved || p.rp === 0) { p.rp = 0; p.inv = Math.max(p.inv, 90); if (!inp.j) return; }
    else return;
  }
  if (p.lg >= 0) { ledgeStep(p, inp); return; }
  if (p.climb > 0) { climbStep(p); return; }
  var px = p.x, py = p.y, spdm = p.fxS.hyper > 0 ? 1.5 : 1, fric = p.fxS.slip > 0 ? .97 : .7;
  var dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (p.hs > 0) {
    p.hs--;
    p.vy += g * .9; if (p.vy > c.fall) p.vy = c.fall;
    p.vx *= .9; p.vx += dir * .06;
    if (p.hs === 0) p.combo = 0;
  } else if (p.mv) {
    moveStep(p, inp, g, dir);
  } else if (p.roll > 0) {
    p.roll--; p.vx = p.rollDir * 2.9; if (p.roll === 0) p.vx = 0; p.vy += g;
  } else if (p.ss > 0) {
    p.ss--; p.sh = true; p.vx *= .85; p.vy += g;
  } else if (p.tn > 0) {
    p.tn--; p.vx *= .7; p.vy += g;
  } else if (p.gnd && inp.sh && !inp.j) {
    if (dir && dir !== p.prevRd) { p.roll = 22; p.rollDir = dir; p.inv = Math.max(p.inv, 16); p.f = -dir; snd(300, .08, 'triangle', .04); }
    else { p.sh = true; p.vx *= .6; p.shp -= .32; if (p.shp <= 0) shieldBreak(p); }
    p.vy += g;
  } else if (p.helpless) {
    if (dir) { p.vx += dir * (Math.abs(p.lvx) > 1 ? .04 : .15); p.vx = clamp(p.vx, -c.air * .7, c.air * .7); } else p.vx *= .98;
    p.vy += g;
  } else {
    if (p.gnd) {
      if (dir) { p.f = dir; p.walkT++; var tgt = dir * c.spd * spdm * (p.walkT < 10 ? .6 : 1); p.vx += (tgt - p.vx) * (p.fxS.slip > 0 ? .06 : .35); }
      else { p.walkT = 0; p.vx *= fric; }
    } else {
      var launched = Math.abs(p.lvx) + Math.abs(p.lvy) > 1;
      if (dir) { p.vx += dir * (launched ? .05 : .3); p.vx = clamp(p.vx, -c.air * spdm, c.air * spdm); } else p.vx *= .96;
      if (inp.dp && p.vy > -1) p.ff = true;
    }
    if (inp.t && p.gnd) { p.tn = 80; p.tq = Math.floor(Math.random() * 2); snd(600, .1, 'triangle', .05, 900); }
    else if (inp.j) {
      if (p.gnd) { p.vy = -c.jump; p.gnd = false; snd(420, .08, 'square', .04, 640); dust(p.x, p.y); }
      else if (p.jumps > 0) { p.jumps--; p.vy = -c.jump * .92; p.ff = false; snd(520, .08, 'square', .04, 760); dust(p.x, p.y); }
    }
    if (inp.dp && p.gnd && onPlat(p)) { p.drop = 12; p.gnd = false; p.y += 2; }
    if (inp.s) { if (dir) p.f = dir; startMove(p, inp.u ? 'upb' : (inp.d ? 'dspec' : 'spec')); }
    else if (inp.h) { if (p.item) startMove(p, 'i_throw'); else startMove(p, p.gnd ? (inp.u ? 'up' : 'heavy') : (inp.d ? 'dair' : 'air')); }
    else if (inp.a) {
      if (p.item === 'drum') startMove(p, 'i_drum');
      else if (p.item === 'bat') startMove(p, 'i_bat');
      else if (p.item === 'bomb') startMove(p, 'i_throw');
      else if (!(p.gnd && tryPickup(p))) startMove(p, inp.u ? 'up' : (p.gnd ? (inp.d ? 'down' : 'jab') : (inp.d ? 'dair' : 'air')));
    }
    p.vy += g;
  }
  p.prevRd = inp.sh ? dir : 0;
  var cap = p.ff && p.hs <= 0 ? c.fall * 1.5 : c.fall;
  if (p.vy > cap) p.vy = p.ff ? cap : Math.min(p.vy, cap);
  if (p.ff && p.vy < cap && p.vy > 0 && p.hs <= 0) p.vy = cap;
  // integrate (own velocity + decaying launch velocity)
  p.x += p.vx + p.lvx; p.y += p.vy + p.lvy;
  var lm = Math.sqrt(p.lvx * p.lvx + p.lvy * p.lvy);
  if (lm > 0) { var nm = Math.max(0, lm - DECAY); p.lvx *= nm / lm; p.lvy *= nm / lm; }
  collide(p, px, py);
  if (!p.gnd) tryLedge(p);
  if (p.x < -120 || p.x > W + 120 || p.y > H + 120 || p.y < -170) ko(p);
}

function moveStep(p, inp, g, dir) {
  var k = p.mv, m = getMove(p, k), c = p.c;
  p.mt++;
  if (k === 'heavy' && p.mt === m.s - 1 && inp.hh && p.chg < 60) { p.chg++; p.mt--; p.cm = 1 + p.chg / 60 * .4; if (p.chg % 12 === 0) snd(200 + p.chg * 6, .05, 'square', .03); }
  if (k === 'upb' && p.mt === m.s) { p.vy = -m.rise; p.gnd = false; p.lvx = p.lvy = 0; snd(300, .2, 'square', .05, 900); }
  if (k === 'spec' && m.lunge && p.mt === m.s) p.vx = m.lunge * p.f;
  if (m.proj && p.mt === m.s) spawnProj(p, m.proj);
  if (k === 'i_throw' && p.mt === m.s) throwItem(p);
  if (p.slam) {
    p.vy = 8.5; p.vx *= .9; if (p.mt > m.s) p.mt = m.s;
    if (p.mt > 60 * 3) p.slam = false;
  }
  if (p.gnd) p.vx *= .8;
  else { p.vx += dir * (Math.abs(p.lvx) > 1 ? .04 : .2); p.vx = clamp(p.vx, -c.air, c.air); }
  if (!(k === 'upb' && p.mt <= m.s + m.a) && !p.slam) p.vy += g * (k === 'dspec' && p.c.dsk === 'counter' && !p.gnd ? .3 : 1);
  if (p.mt >= m.s + m.a + m.e) {
    p.mv = null;
    if (k === 'upb' && !p.gnd) p.helpless = true;
    if ((k === 'i_drum' || k === 'i_bat') && p.item) { p.iuse--; if (p.iuse <= 0) { p.item = null; poof(p.x + p.f * 20, p.y - 40); } }
  }
}

function collide(p, px, py) {
  var c = p.c, was = p.gnd; p.gnd = false;
  var vy = p.vy + p.lvy;
  if (vy >= 0) {
    if (py <= MAIN.y && p.y >= MAIN.y && p.x > MAIN.x1 - 6 && p.x < MAIN.x2 + 6) land(p, MAIN.y);
    else if (p.drop <= 0) {
      for (var i = 0; i < PLATS.length; i++) { var q = PLATS[i]; if (py <= q.y && p.y >= q.y && p.x > q.x1 - 4 && p.x < q.x2 + 4) { land(p, q.y); break; } }
    }
  }
  var hh = c.hh * scl(p);
  if (p.y > MAIN.y + 1 && p.y - hh < MAIN.y + 36 && p.x > MAIN.x1 - 6 && p.x < MAIN.x2 + 6) {
    if (py > MAIN.y + 1) {
      if (px <= MAIN.x1) { p.x = MAIN.x1 - 7; p.vx = Math.min(0, p.vx); p.lvx = Math.min(0, p.lvx); }
      else if (px >= MAIN.x2) { p.x = MAIN.x2 + 7; p.vx = Math.max(0, p.vx); p.lvx = Math.max(0, p.lvx); }
      else if (vy < 0) { p.y = MAIN.y + 36 + hh; p.vy = 0; p.lvy = Math.abs(p.lvy) * .3; }
    }
  }
}
function onPlat(p) { for (var i = 0; i < PLATS.length; i++) if (Math.abs(p.y - PLATS[i].y) < 1 && p.x > PLATS[i].x1 - 4 && p.x < PLATS[i].x2 + 4) return true; return false; }
function land(p, y) {
  if (p.hs > 0 && p.lvy > 2.2) { p.lvy = -p.lvy * .55; p.y = y; spark(p.x, y - 4, 2); return; }
  p.y = y; p.vy = 0; p.lvy = 0; p.gnd = true; p.jumps = 1; p.ub = false; p.helpless = false; p.ff = false; p.lgInv = true;
  if (p.mv === 'air' || p.mv === 'dair' || p.mv === 'upb') p.mv = null;
  if (p.mv === 'dspec' && p.slam) { p.slam = false; p.mt = p.c.mv.dspec.s; p.ms = (p.ms + 1) % 100000; shake = Math.max(shake, 6); dust(p.x - 14, y); dust(p.x + 14, y); snd(90, .2, 'square', .08, 40); }
}

// ---------------- ledges ----------------
function tryLedge(p) {
  if (p.hs > 0 || p.lcd > 0 || p.lg >= 0 || p.dead || (p.mv && p.mv !== 'upb') || p.lastInp.d) return;
  var L = ledges(), c = p.c;
  for (var i = 0; i < 2; i++) {
    var l = L[i], dx = (p.x - l.x) * l.side;
    if (dx > -8 && dx < 28 && p.y > l.y + 12 && p.y < l.y + c.hh * scl(p) + 26 && (p.vy + p.lvy >= -1.5 || p.mv === 'upb')) {
      grabLedge(p, i); return;
    }
  }
}
function grabLedge(p, i) {
  var l = ledges()[i];
  P.forEach(function (q) { if (q !== p && q.lg === i && !q.remote) popLedge(q); });
  p.lg = i; p.lgAt = Date.now() + Math.random(); p.lgT = 0; p.mv = null; p.helpless = false; p.ff = false; p.slam = false;
  p.x = l.x + l.side * (p.c.hw * scl(p) / 2 + 1); p.y = l.y + p.c.hh * scl(p) * .8;
  p.vx = p.vy = p.lvx = p.lvy = 0; p.f = -l.side; p.jumps = 1; p.ub = false; p.gnd = false;
  if (p.lgInv) { p.inv = Math.max(p.inv, 40); p.lgInv = false; }
  snd(700, .05, 'square', .04);
}
function popLedge(p) { var l = ledges()[p.lg]; p.lg = -1; p.vx = l.side * 1.6; p.vy = -3; p.lcd = 50; }
function ledgeStep(p, inp) {
  var l = ledges()[p.lg];
  p.lgT++; p.vx = p.vy = p.lvx = p.lvy = 0; p.gnd = false;
  for (var j = 0; j < P.length; j++) { var q = P[j]; if (q !== p && q.lg === p.lg && q.lgAt > p.lgAt) { popLedge(p); return; } }
  if (p.lgT < 10) return;
  var toward = l.side < 0 ? inp.r : inp.l, away = l.side < 0 ? inp.l : inp.r;
  if (inp.j) { p.lg = -1; p.vy = -p.c.jump * 1.1; p.inv = Math.max(p.inv, 8); p.lcd = 20; snd(420, .08, 'square', .04, 640); }
  else if (inp.u || toward) climbStart(p, 'climb');
  else if (inp.a || inp.h) climbStart(p, 'attack');
  else if (inp.sh) climbStart(p, 'roll');
  else if (inp.d || away || p.lgT > 330) { p.lg = -1; p.vy = 1; p.lcd = 45; }
}
function climbStart(p, k) { p.climbL = ledges()[p.lg]; p.lg = -1; p.climb = 16; p.climbK = k; p.inv = Math.max(p.inv, 20); }
function climbStep(p) {
  var l = p.climbL, tx = l.x - l.side * 14;
  p.climb--; p.x += (tx - p.x) / (p.climb + 1); p.y += (l.y - p.y) / (p.climb + 1); p.vx = p.vy = 0;
  if (p.climb === 0) {
    p.x = tx; p.y = l.y; p.gnd = true; p.f = -l.side;
    if (p.climbK === 'attack') startMove(p, 'down');
    else if (p.climbK === 'roll') { p.roll = 22; p.rollDir = -l.side; p.inv = Math.max(p.inv, 18); }
  }
}

// ---------------- KO / respawn ----------------
function respawn(p) {
  p.x = (MAIN.x1 + MAIN.x2) / 2 + (p.i % 2 ? 30 : -30); p.y = 96; p.vx = p.vy = p.lvx = p.lvy = 0; p.pct = 0; p.inv = 0; p.mv = null; p.hs = 0;
  p.jumps = 1; p.ub = false; p.gnd = false; p.helpless = false; p.rp = 200; p.lg = -1; p.item = null; p.star = 0; p.lgInv = true;
}
function ko(p) {
  if (p.dead > 0 || p.remote) return;
  boom(p.x, p.y, PCOL[p.i]);
  p.stt.falls++;
  if (p.lastHit >= 0 && p.lastHit !== p.i && frame - p.lastHitT < 480) p.stt.kos[p.lastHit]++; else p.stt.sd++;
  p.st--; p.item = null; p.lg = -1; p.mv = null; p.hs = 0;
  if (p.st <= 0) { p.st = 0; p.outAt = frame; p.dead = 1e9; } else p.dead = 70;
  p.x = -999; p.y = -999; p.vx = p.vy = p.lvx = p.lvy = 0;
  snd(90, .5, 'sawtooth', .1, 40); shake = 18; flash = 8; if (mode !== 'online') slow = Math.max(slow, 30);
}

// ---------------- hits ----------------
function shieldBreak(p) {
  p.sh = false; p.shp = 30; p.ss = 0; p.hs = 160; p.vy = -6; p.vx = 0; p.gnd = false; p.y -= 1;
  spark(p.x, p.y - 40, 14); snd(1200, .5, 'square', .08, 200); shake = 10; popup(p, 'BREAK!', '#ff5a3c');
}
function applyHit(def, atk, m, dirX, mult) {
  if (def.dead > 0) return false;
  mult = mult || 1;
  var dmg = m.d * mult;
  if (def.sh) {
    def.shp -= dmg * 1.5; def.ss = Math.floor(6 + dmg * .6); def.vx = dirX * (1 + dmg * .12); def.hs = 0;
    hitstop = 3;
    for (var i = 0; i < 6; i++) fx.push({ x: def.x - dirX * 10, y: def.y - 34 + rnd(-10, 10), vx: -dirX * Math.random() * 2, vy: rnd(-1, 1), l: 12, c: '#7fc8ff', s: 2 });
    snd(900, .06, 'square', .05, 500);
    if (def.shp <= 0) shieldBreak(def);
    return true;
  }
  var wasStun = def.hs > 0;
  def.pct = Math.min(999, def.pct + dmg);
  var p = def.pct, w = def.c.wt * (def.fxS.giant > 0 ? 1.5 : def.fxS.tiny > 0 ? .6 : 1);
  var kb = ((((p / 10 + p * dmg / 20) * 200 / (w + 100) * 1.4) + 18) * (m.kbg / 100)) + m.bkb;
  var a = m.an * Math.PI / 180, lx = Math.cos(a) * dirX, ly = -Math.sin(a);
  if (def.gnd && ly > 0) ly = -ly * .7;          // meteor on grounded target pops them up
  // directional influence: up to 18 degrees toward held direction
  var I = def.lastInp || EMPTY, ix = (I.r ? 1 : 0) - (I.l ? 1 : 0), iy = (I.d ? 1 : 0) - (I.u ? 1 : 0);
  if ((ix || iy) && kb > 40 && !m.stun) {
    var il = Math.sqrt(ix * ix + iy * iy), perp = (lx * iy - ly * ix) / il, th = perp * 18 * Math.PI / 180;
    var nx = lx * Math.cos(th) - ly * Math.sin(th), ny = lx * Math.sin(th) + ly * Math.cos(th); lx = nx; ly = ny;
  }
  var v = kb * LSPD;
  if (m.stun) { v = Math.min(v, 2.5); def.hs = m.stun; } else def.hs = Math.min(140, Math.floor(kb * .4));
  def.lvx = lx * v; def.lvy = ly * v; def.vx = 0; def.vy = 0;
  if (ly < 0 || kb > 30) { def.gnd = false; def.y -= 1; }
  def.mv = null; def.slam = false; def.ub = false; def.helpless = false; def.tn = 0; def.lg = -1; def.climb = 0; def.lgInv = true; def.ff = false; def.roll = 0; def.rp = 0;
  def.f = -dirX;
  def.stt.taken[atk] += dmg; def.lastHit = atk; def.lastHitT = frame;
  def.combo = wasStun ? def.combo + 1 : 1;
  if (def.combo > def.stt.combo[atk]) def.stt.combo[atk] = def.combo;
  if (def.combo >= 2) popup(def, def.combo + ' HIT', '#ffd34a');
  hitstop = Math.min(14, Math.floor((dmg * .65 + 6) * .6));
  shake = Math.max(shake, Math.min(16, dmg * .7));
  spark(def.x, def.y - def.c.hh * .55, dmg);
  snd(dmg > 11 ? 110 : 220, .12, 'square', .1, 60);
  if (kb > 170) { slow = Math.max(slow, 24); flash = 6; snd(70, .4, 'sawtooth', .08, 40); }
  return true;
}
function resolveHit(def, at, m, mult, dirX) {
  if (intang(def)) return;
  if (countering(def)) { counterHit(def, at, m, mult); return; }
  applyHit(def, at.i, m, dirX, mult);
}
function counterHit(def, at, m, mult) {
  var dmg = Math.max(8, m.d * (mult || 1) * 1.3), dirX = Math.sign(at.x - def.x) || def.f;
  def.mv = 'cnt'; def.mt = 0; def.f = dirX; def.inv = Math.max(def.inv, 12);
  popup(def, 'ON HOLD!', '#7fe0ff'); flash = 5; hitstop = 10; snd(1600, .25, 'square', .08, 300);
  var cm = { d: dmg, bkb: 55, kbg: 80, an: 40 };
  if (!at.remote) applyHit(at, def.i, cm, dirX, 1);
  else NET.dh.push([at.i, ++NET.dhSeq, dmg, 55, 80, 40, dirX, def.i]);
}
function combat() {
  for (var a = 0; a < P.length; a++) {
    var at = P[a], m = activeHB(at); if (!m) continue;
    var key = at.i + ':' + at.ms, hr = hitRect(at, m.hb);
    for (var d = 0; d < P.length; d++) {
      var df = P[d];
      if (df === at || df.remote || df.dead || df.hitBy[key]) continue;
      if (!ov(hr, hurtRect(df))) continue;
      df.hitBy[key] = 1;
      var dirX = m.both ? (Math.sign(df.x - at.x) || at.f) : at.f;
      resolveHit(df, at, m, at.mv === 'heavy' ? at.cm : 1, dirX);
    }
  }
  // projectiles: each client resolves hits on its own fighters
  for (var i = projs.length - 1; i >= 0; i--) {
    var q = projs[i]; if (q.vis) continue;
    var r = [q.x - q.w / 2, q.y - q.h / 2, q.w, q.h];
    for (var j = 0; j < P.length; j++) {
      var tg = P[j];
      if (tg.remote || tg.dead || (tg.i === q.o && q.k !== 'boom')) continue;
      if (tg.hitBy['p' + q.id] || !ov(r, hurtRect(tg))) continue;
      if (intang(tg)) { if (tg.c.dsk === 'intang' && tg.mv === 'dspec' && q.k !== 'boom') { tg.hitBy['p' + q.id] = 1; killProj(q, i, true); popup(tg, 'BLOCKED', '#7fe0ff'); break; } continue; }
      tg.hitBy['p' + q.id] = 1;
      var dirX = q.k === 'boom' ? (Math.sign(tg.x - q.x) || 1) : (q.vx > 0 ? 1 : q.vx < 0 ? -1 : (Math.sign(tg.x - q.x) || 1));
      var owner = q.o, of = byId(owner);
      if (q.k === 'tbomb') { if (countering(tg)) { counterHit(tg, of || tg, BOOM, 1); } else applyHit(tg, owner, BOOM, dirX, 1); boomVis(q.x, q.y); killProj(q, i, false); break; }
      if (countering(tg) && of) { counterHit(tg, of, q.m, 1); }
      else applyHit(tg, owner, q.m, dirX, 1);
      if (q.k !== 'boom') { killProj(q, i, false); break; }
    }
  }
}
function killProj(q, i, blocked) {
  if (q.remote) { NET.gh.push(q.id); NET.gh = NET.gh.slice(-16); NET.hidden[q.id] = 1; projs.splice(i, 1); }
  else projs.splice(i, 1);
}

// ---------------- projectiles ----------------
function spawnProj(p, pr) {
  var id = p.i * 1e6 + (projSeq++ % 1e6);
  projs.push({ id: id, o: p.i, k: pr.k, x: p.x + p.f * 22, y: p.y - 38 * scl(p), vx: pr.vx * p.f, vy: pr.vy || 0, g: pr.g || 0, life: pr.life, m: pr.k === 'tbomb' ? BOOM : pr, w: pr.w, h: pr.h });
  p.cool = pr.cool || 40; snd(pr.k === 'phone' ? 660 : 880, .1, 'square', .05);
}
function stepProjs() {
  for (var i = projs.length - 1; i >= 0; i--) {
    var q = projs[i];
    if (q.remote) continue;
    q.life--;
    if (q.k === 'boom') { q.w += 6; q.h += 6; if (q.life <= 0) projs.splice(i, 1); continue; }
    q.vy += q.g; q.x += q.vx; q.y += q.vy;
    if (q.k === 'phone') q.y += Math.sin(q.life * .3) * .6;
    if (q.g) {
      var sy = surfaceBelow(q.x, q.y - q.vy, q.y);
      if (sy != null) {
        q.y = sy - q.h / 2;
        if (q.k === 'tbomb' || q.k === 'peel') { q.vx *= .6; q.vy = -Math.abs(q.vy) * .3; if (Math.abs(q.vy) < .6) { q.vy = 0; q.g = 0; } }
        else { poof(q.x, q.y); projs.splice(i, 1); continue; }
      }
    }
    if (q.life <= 0) {
      if (q.k === 'tbomb') { spawnBoom(q.o, q.x, q.y); }
      projs.splice(i, 1); continue;
    }
    if (q.x < -60 || q.x > W + 60 || q.y > H + 60) projs.splice(i, 1);
  }
}
function surfaceBelow(x, y0, y1) {
  if (y0 <= MAIN.y && y1 >= MAIN.y && x > MAIN.x1 && x < MAIN.x2) return MAIN.y;
  for (var i = 0; i < PLATS.length; i++) { var q = PLATS[i]; if (y0 <= q.y && y1 >= q.y && x > q.x1 && x < q.x2) return q.y; }
  return null;
}
function spawnBoom(o, x, y) {
  projs.push({ id: o * 1e6 + (projSeq++ % 1e6), o: o, k: 'boom', x: x, y: y - 10, vx: 0, vy: 0, g: 0, life: 10, m: BOOM, w: 40, h: 40 });
  boomVis(x, y);
}
function boomVis(x, y) {
  for (var i = 0; i < 26; i++) { var a = Math.random() * 6.28, s = rnd(1, 5); fx.push({ x: x, y: y - 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 24, c: ['#fff', '#ffd34a', '#ff5a3c', '#555'][i % 4], s: 4 }); }
  fx.push({ ring: 1, x: x, y: y - 10, r: 6, l: 20 }); shake = Math.max(shake, 12); snd(60, .5, 'sawtooth', .12, 30);
}

// ---------------- items ----------------
var ITYPES = { drum: { w: 18, h: 18, uses: 8 }, bat: { w: 24, h: 10, uses: 1 }, bomb: { w: 14, h: 16 }, food: { w: 16, h: 14 }, pods: { w: 14, h: 12 } };
var ITEM_BAG = ['drum', 'drum', 'bat', 'bomb', 'bomb', 'food', 'food', 'pods'];
function itemAuthority() { return mode !== 'online' || NET.host; }
function spawnItems() {
  if (!opts.items || !itemAuthority() || state !== 'play') return;
  if (--itemT > 0) return;
  itemT = [0, 900, 540, 300][opts.items] + Math.floor(Math.random() * [0, 600, 360, 200][opts.items]);
  if (items.length >= 3) return;
  var surf = [MAIN].concat(PLATS), s = surf[Math.floor(Math.random() * surf.length)];
  var t = ITEM_BAG[Math.floor(Math.random() * ITEM_BAG.length)];
  items.push({ id: (NET.slot >= 0 ? NET.slot : 0) * 1e5 + (itemSeq++), t: t, x: rnd(s.x1 + 16, s.x2 - 16), y: -10, vy: 0, life: 1100, gnd: false });
  snd(1000, .12, 'triangle', .04, 1500);
}
function stepItems() {
  if (!itemAuthority()) return;
  for (var i = items.length - 1; i >= 0; i--) {
    var it = items[i];
    if (!it.gnd) {
      var y0 = it.y; it.vy = Math.min(5, it.vy + .25); it.y += it.vy;
      var sy = surfaceBelow(it.x, y0, it.y); if (sy != null) { it.y = sy; it.vy = 0; it.gnd = true; poof(it.x, it.y - 4); }
      if (it.y > H + 40) { items.splice(i, 1); continue; }
    }
    if (--it.life <= 0) { items.splice(i, 1); }
  }
}
function itemNear(p, it) { return Math.abs(it.x - p.x) < 26 && Math.abs(it.y - p.y) < 22; }
function tryPickup(p) {
  if (p.item) return false;
  for (var i = 0; i < items.length; i++) {
    var it = items[i]; if (it.t === 'food' || it.t === 'pods') continue;
    if (itemNear(p, it)) { p.item = it.t; p.iuse = ITYPES[it.t].uses || 1; claim(it); p.mv = null; snd(800, .06, 'square', .05, 1200); return true; }
  }
  return false;
}
function autoPickups(p) {
  if (p.dead || p.remote) return;
  for (var i = items.length - 1; i >= 0; i--) {
    var it = items[i]; if (it.t !== 'food' && it.t !== 'pods') continue;
    if (!itemNear(p, it)) continue;
    if (it.t === 'food') { p.pct = Math.max(0, p.pct - 25); popup(p, '-25%', '#4cd964'); for (var k = 0; k < 10; k++) fx.push({ x: p.x + rnd(-10, 10), y: p.y - rnd(10, 50), vx: 0, vy: -1, l: 26, c: '#4cd964', s: 3 }); snd(880, .2, 'triangle', .06, 1320); }
    else { p.star = 420; popup(p, 'AIRPODS!', '#fff'); snd(1200, .3, 'triangle', .06, 2400); }
    claim(it);
  }
}
function claim(it) {
  var idx = items.indexOf(it); if (idx >= 0) items.splice(idx, 1);
  if (mode === 'online' && !NET.host) { NET.claimed[it.id] = 1; NET.ic.push(it.id); NET.ic = NET.ic.slice(-8); }
}
function throwItem(p) {
  var t = p.item; if (!t) return; p.item = null;
  var id = p.i * 1e6 + (projSeq++ % 1e6);
  if (t === 'bomb') projs.push({ id: id, o: p.i, k: 'tbomb', x: p.x + p.f * 18, y: p.y - 40 * scl(p), vx: 6.5 * p.f, vy: -2.4, g: .3, life: 200, m: BOOM, w: 14, h: 16 });
  else projs.push({ id: id, o: p.i, k: 'titem', it: t, x: p.x + p.f * 18, y: p.y - 40 * scl(p), vx: 7.5 * p.f, vy: -1.6, g: .25, life: 90, m: THROWN, w: 18, h: 16 });
  snd(500, .08, 'square', .05, 300);
}

// ---------------- effects ----------------
function spark(x, y, d) { for (var i = 0; i < 8 + d; i++) { var a = Math.random() * 6.28, s = 1 + Math.random() * (2 + d * .2); fx.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 16 + Math.random() * 10, c: Math.random() < .5 ? '#fff' : '#ffd34a', s: 2 }); } }
function dust(x, y) { for (var i = 0; i < 5; i++) fx.push({ x: x + rnd(-7, 7), y: y - 2, vx: rnd(-.75, .75), vy: -Math.random() * .8, l: 14, c: '#ccc', s: 2 }); }
function poof(x, y) { for (var i = 0; i < 8; i++) { var a = Math.random() * 6.28; fx.push({ x: x, y: y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, l: 18, c: '#ddd', s: 3 }); } }
function boom(x, y, col) {
  x = clamp(x, 10, W - 10); y = clamp(y, 10, H - 10);
  for (var i = 0; i < 40; i++) { var a = Math.random() * 6.28, s = 2 + Math.random() * 6; fx.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 30 + Math.random() * 20, c: ['#fff', '#ffd34a', col || '#ff5a3c'][i % 3], s: 3 }); }
  fx.push({ ring: 1, x: x, y: y, r: 4, l: 24 });
}
function popup(p, t, col) { pops.push({ x: p.x, y: p.y - p.c.hh * scl(p) - 20, t: t, c: col, l: 50 }); }

// ---------------- bot ----------------
function botInput(p) {
  var ai = p.ai, inp = Object.assign({}, EMPTY), lvl = p.bot, react = [22, 12, 5][lvl];
  var mid = (MAIN.x1 + MAIN.x2) / 2;
  // pick nearest living target
  var t = null, best = 1e9;
  P.forEach(function (q) { if (q === p || q.dead || q.st <= 0) return; var d = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (d < best) { best = d; t = q; } });
  if (p.lg >= 0) { ai.lt++; if (ai.lt > [40, 20, 12][lvl] + Math.random() * 30) { ai.lt = 0; var r = Math.random(); if (r < .4) inp.u = true; else if (r < .7) inp.j = true; else if (r < .85) inp.sh = true; else inp.a = true; } return inp; }
  ai.lt = 0;
  if (p.rp > 0) { if (Math.random() < .02) inp.d = true; return inp; }
  var offL = p.x < MAIN.x1 + 2, offR = p.x > MAIN.x2 - 2, below = p.y > MAIN.y + 4;
  if ((offL || offR || below) && !p.gnd) {
    if (p.x < mid) inp.r = true; else inp.l = true;
    if (p.hs > 0) return inp;
    if (p.vy > 0.5 && p.jumps > 0 && p.y > MAIN.y - 50) inp.j = true;
    else if (p.jumps === 0 && !p.ub && p.vy > 0 && p.y > MAIN.y - 20) { inp.s = true; inp.u = true; }
    return inp;
  }
  if (!t) { if (Math.abs(p.x - mid) > 30) { if (p.x < mid) inp.r = true; else inp.l = true; } else if (Math.random() < .02) inp.t = true; return inp; }
  var threat = (t.mv && Math.abs(t.x - p.x) < 70 && Math.abs(t.y - p.y) < 50) || projs.some(function (q) { return q.o !== p.i && Math.abs(q.x - p.x) < 60 && Math.abs(q.y - (p.y - 30)) < 40; });
  if (threat && p.gnd && (ai.sh > 0 || Math.random() < [.03, .12, .25][lvl])) {
    if (p.c.dsk === 'counter' && lvl > 0 && Math.random() < .3 && !ai.sh) { inp.s = true; inp.d = true; return inp; }
    if (p.c.dsk === 'intang' && lvl > 0 && Math.random() < .3 && !ai.sh) { inp.s = true; inp.d = true; return inp; }
    ai.sh = ai.sh > 0 ? ai.sh - 1 : 14; inp.sh = true; return inp;
  }
  ai.sh = 0;
  ai.t--;
  if (ai.t > 0) { var k = ai.inp; return Object.assign({}, EMPTY, { l: k.l, r: k.r, u: k.u, hh: k.h && lvl > 0 }); }
  ai.t = react + Math.floor(Math.random() * react);
  // go grab an item if one is close and no one is in our face
  if (!p.item && items.length && best > 70) {
    var it = items.filter(function (i) { return i.gnd; }).sort(function (a, b) { return Math.abs(a.x - p.x) - Math.abs(b.x - p.x); })[0];
    if (it && Math.abs(it.x - p.x) < 180) {
      if (Math.abs(it.x - p.x) > 14) { if (it.x > p.x) inp.r = true; else inp.l = true; }
      else if (Math.abs(it.y - p.y) < 20) inp.a = true;
      else if (it.y < p.y - 20) inp.j = true;
      ai.inp = inp; return inp;
    }
  }
  var dx = t.x - p.x, dy = t.y - p.y, adx = Math.abs(dx);
  var tgtX = clamp(t.x, MAIN.x1 + 20, MAIN.x2 - 20);
  if (adx > 34) { if (tgtX > p.x) inp.r = true; else inp.l = true; }
  if (dy < -40 && Math.random() < .5) inp.j = true;
  if (dy > 30 && onPlat(p) && Math.random() < .5) inp.dp = true;
  var range = adx < (p.item ? 60 : 46) && Math.abs(dy) < 50;
  var aggro = [.35, .6, .85][lvl];
  if (range && Math.random() < aggro) {
    p.f = dx > 0 ? 1 : -1;
    var r = Math.random();
    if (p.item) { if (p.item === 'bomb') inp.a = true; else inp.a = true; }
    else if (dy < -30) { inp.a = true; inp.u = true; }
    else if (!p.gnd) { if (dy > 20) { inp.a = true; inp.d = true; } else inp.a = true; }
    else if (t.pct > 80 && r < .45) inp.h = true;
    else if (r < .55) inp.a = true;
    else if (r < .68) { inp.a = true; inp.d = true; }
    else if (r < .82) inp.h = true;
    else if (p.c.dsk === 'slam' && r < .9) { inp.s = true; inp.d = true; }
    else inp.s = true;
  } else if (!range && p.item === 'bomb' && adx < 200 && Math.abs(dy) < 40) { p.f = dx > 0 ? 1 : -1; inp.a = true; }
  else if (!range && p.c.mv.spec.proj && adx > 90 && Math.abs(dy) < 30 && Math.random() < .25 * (lvl + 1)) { p.f = dx > 0 ? 1 : -1; inp.s = true; }
  else if (p.c.dsk === 'slam' && !p.gnd && adx < 30 && dy > 40 && Math.random() < .3) { inp.s = true; inp.d = true; }
  else if (Math.random() < .04 * (lvl + 1)) inp.j = true;
  ai.inp = inp;
  return inp;
}

// ---------------- input routing ----------------
function inputFor(p) {
  var t = p.sl.type;
  if (state !== 'play') return EMPTY;
  if (isBot(t)) return botInput(p);
  if (t === 'k1' || t === 'k2' || t === 'you') {
    var keyboards = P.filter(function (q) { return !q.remote && (q.sl.type === 'k1' || q.sl.type === 'k2' || q.sl.type === 'you'); }).length;
    var pad = t === 'you' ? readPad(0) : null;
    var k = readKeys(keyboards > 1 ? KMAP[t] : KMAP.solo);
    if (pad) for (var key in k) k[key] = k[key] || pad[key];
    return k;
  }
  if (/^pad/.test(t)) { var pi = readPad(+t.slice(3)); if (pi.pause) togglePause(); return pi; }
  return EMPTY;
}

// ---------------- render ----------------
function animFor(p) {
  if (p.climb > 0) return 'jump';
  if (p.lg >= 0) return 'upb';
  if (p.hs > 0) return 'hurt';
  if (p.tn > 0) return 'win';
  if (p.roll > 0) return 'run' + (Math.floor(frame / 4) % 4);
  if (p.mv) {
    var m = getMove(p, p.mv), t = p.mt;
    switch (p.mv) {
      case 'jab': return t < m.s ? 'jab0' : 'jab1';
      case 'down': return 'jab1';
      case 'heavy': case 'i_drum': case 'i_bat': return t < m.s ? 'heavy0' : (t < m.s + m.a ? 'heavy1' : 'heavy2');
      case 'spec': return t < m.s ? 'spec0' : 'spec1';
      case 'dspec': return p.c.dsk === 'counter' ? 'spec0' : (p.c.dsk === 'intang' ? 'spec1' : (p.slam ? 'air' : 'heavy1'));
      case 'i_throw': return t < m.s ? 'jab0' : 'jab1';
      case 'cnt': return 'heavy1';
      case 'dair': return 'air';
      default: return p.mv;
    }
  }
  if (!p.gnd) return p.vy < 0 ? 'jump' : 'fall';
  if (p.sh) return 'idle0';
  if (Math.abs(p.vx) > .4) { if (p.walkT < 12) return 'walk' + (Math.floor(frame / 7) % 4); return 'run' + (Math.floor(frame / 5) % 4); }
  return Math.floor(frame / 30) % 2 ? 'idle1' : 'idle0';
}
function drawItemSprite(t, x, y, f) {
  cx.save(); cx.translate(Math.round(x), Math.round(y)); if (f < 0) cx.scale(-1, 1);
  var R = function (c, a, b, w, h) { cx.fillStyle = c; cx.fillRect(a, b, w, h); };
  if (t === 'drum') { R('#000', -10, -18, 20, 18); R('#d8342c', -9, -15, 18, 14); R('#f4f0e6', -9, -17, 18, 3); R('#ffd34a', -9, -10, 18, 2); R('#a8221c', -9, -4, 18, 2); }
  else if (t === 'bat') { R('#000', -13, -7, 26, 6); R('#ffd34a', -12, -6, 24, 4); R('#fff3a0', -6, -6, 10, 1); R('#a07a10', -12, -6, 6, 4); }
  else if (t === 'bomb') { R('#000', -7, -17, 14, 17); R('#2a2a33', -6, -16, 12, 15); R(frame % 20 < 10 ? '#ff3030' : '#801010', -4, -14, 8, 8); R('#ffd34a', -1, -20, 2, 4); }
  else if (t === 'food') { R('#000', -9, -14, 18, 14); R('#d89a3a', -8, -13, 16, 4); R('#4cd964', -8, -9, 16, 2); R('#8a3a1a', -8, -7, 16, 3); R('#d89a3a', -8, -4, 16, 3); }
  else if (t === 'pods') { R('#000', -7, -12, 14, 12); R('#fff', -6, -11, 12, 10); R('#ccc', -6, -6, 12, 1); if (frame % 16 < 8) R('#fff', 8, -16, 2, 2); }
  cx.restore();
}
function drawF(p, an) {
  if (p.dead > 0 || p.gone) return;
  var img = sheet(p.ch, p.cos), fi = FI[an] || 0, s = scl(p);
  var dx = Math.round(p.x), dy = Math.round(p.y);
  if (p.hs > 0 && hitstop > 0) dx += (frame % 2 ? 2 : -2);
  if (p.rp > 0) { cx.fillStyle = '#000'; cx.fillRect(dx - 26, dy, 52, 8); cx.fillStyle = PCOL[p.i]; cx.fillRect(dx - 24, dy + 2, 48, 4); }
  if ((p.inv > 0 || p.rp > 0) && Math.floor(frame / 4) % 2) cx.globalAlpha = .55;
  cx.save(); cx.translate(dx, dy); if (p.f < 0) cx.scale(-1, 1); if (s !== 1) cx.scale(s, s);
  var filt = [];
  if (p.mv === 'heavy' && p.chg > 0 && p.mt < p.c.mv.heavy.s && Math.floor(frame / 3) % 2) filt.push('brightness(1.9)');
  if (p.star > 0) filt.push('hue-rotate(' + (frame * 12 % 360) + 'deg) saturate(2)');
  if (p.helpless) filt.push('brightness(.6)');
  if (countering(p)) filt.push('brightness(1.4) saturate(.4)');
  cx.filter = filt.length ? filt.join(' ') : 'none';
  cx.imageSmoothingEnabled = false;
  if (img && (img.width || img.naturalWidth)) cx.drawImage(img, fi * FW, 0, FW, FH, -AX, -AY, FW * 2, FH * 2);
  cx.filter = 'none';
  if (p.item) {
    var swing = (p.mv === 'i_drum' || p.mv === 'i_bat') && p.mt >= getMove(p, p.mv).s;
    cx.save(); cx.translate(swing ? 30 : 14, swing ? -34 : -30); if (swing) cx.rotate(.4); drawItemSprite(p.item, 0, 0, 1); cx.restore();
  }
  cx.restore(); cx.globalAlpha = 1;
  if (p.sh) {
    var rr = (10 + 22 * Math.max(0, p.shp) / 60) * s, lowS = p.shp < 20;
    cx.fillStyle = lowS ? 'rgba(255,90,60,.35)' : PCOL[p.i] + '55';
    cx.strokeStyle = lowS ? '#ff5a3c' : '#fff'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(dx, dy - p.c.hh * s * .5, rr, 0, 6.28); cx.fill(); cx.stroke();
  }
  var col = PCOL[p.i], ty = dy - p.c.hh * s - 16;
  cx.fillStyle = col; cx.fillRect(dx - 4, ty, 8, 2); cx.fillRect(dx - 2, ty + 2, 4, 2); cx.fillRect(dx - 1, ty + 4, 2, 2);
}
var PV = { wave: ['#3c8cf0', '#bfe4ff', 'b'], peel: ['#f0d43c', '#8a6a10', 'p'], spike: ['#50a246', '#ffffff', 'd'], honk: ['#ffffff', '#ffd34a', 'r'], bubble: ['#9fe0ff', '#ffffff', 'c'],
  ice: ['#c8f6ff', '#5ab8e8', 's'], ring: ['#dcb46e', '#8a6a30', 'e'], seed: ['#222222', '#666666', 's'], coco: ['#6e4628', '#f0ecdc', 'c'], feather: ['#e6e6f0', '#8a8aa0', 'd'] };
function drawProj(q) {
  var pv = PV[q.k];
  if (pv) {
    var w = q.w, h = q.h, X = Math.round(q.x), Y = Math.round(q.y), f = q.vx >= 0 ? 1 : -1;
    cx.fillStyle = '#000';
    if (pv[2] === 'r') { var rr = (20 - (q.life || 0)) * 1.6 + 6; cx.strokeStyle = '#000'; cx.lineWidth = 6; cx.beginPath(); cx.arc(X, Y, rr, -1, 1); cx.stroke(); cx.strokeStyle = pv[0]; cx.lineWidth = 3; cx.stroke(); cx.font = '16px ' + PF; cx.textAlign = 'center'; cx.fillStyle = pv[1]; cx.fillText('HONK', X + f * 6, Y - rr - 4); return; }
    if (pv[2] === 'c') { cx.beginPath(); cx.arc(X, Y, w / 2 + 2, 0, 6.28); cx.fill(); cx.fillStyle = pv[0]; cx.beginPath(); cx.arc(X, Y, w / 2, 0, 6.28); cx.fill(); cx.fillStyle = pv[1]; cx.fillRect(X - w / 4 - 2, Y - h / 4 - 2, 4, 4); return; }
    if (pv[2] === 'e') { cx.save(); cx.translate(X, Y); cx.scale(1, h / w); cx.lineWidth = 6; cx.strokeStyle = '#000'; cx.beginPath(); cx.arc(0, 0, w / 2, 0, 6.28); cx.stroke(); cx.lineWidth = 3; cx.strokeStyle = pv[0]; cx.stroke(); cx.restore(); return; }
    cx.fillRect(X - w / 2 - 2, Y - h / 2 - 2, w + 4, h + 4); cx.fillStyle = pv[0]; cx.fillRect(X - w / 2, Y - h / 2, w, h); cx.fillStyle = pv[1];
    if (pv[2] === 'd') cx.fillRect(f > 0 ? X + w / 2 - 4 : X - w / 2, Y - 2, 4, 4);
    else if (pv[2] === 'b') { cx.fillRect(X - w / 2 + 2, Y - h / 2, w - 4, 4); cx.fillRect(f > 0 ? X + w / 2 - 6 : X - w / 2 + 2, Y - h / 2 - 4, 4, 4); }
    else if (pv[2] === 'p') { cx.fillRect(X - w / 2, Y + h / 2 - 2, 4, 2); cx.fillRect(X + w / 2 - 4, Y + h / 2 - 2, 4, 2); }
    else cx.fillRect(X - w / 2 + 2, Y - h / 2 + 2, Math.max(2, w / 3), Math.max(2, h / 3));
    return;
  }
  if (q.k === 'boom') { var r = q.w / 2; cx.fillStyle = 'rgba(255,200,60,' + (q.life / 12) + ')'; cx.beginPath(); cx.arc(q.x, q.y, r, 0, 6.28); cx.fill(); return; }
  if (q.k === 'tbomb') { drawItemSprite('bomb', q.x, q.y + 8, 1); return; }
  if (q.k === 'titem') { cx.save(); cx.translate(q.x, q.y + 6); cx.rotate(frame * .4); drawItemSprite(q.it || 'drum', 0, 6, 1); cx.restore(); return; }
  cx.save(); cx.translate(Math.round(q.x), Math.round(q.y));
  if (q.k === 'phone') {
    cx.rotate(Math.floor(frame / 3) * Math.PI / 4);
    cx.fillStyle = '#000'; cx.fillRect(-6, -9, 12, 18); cx.fillStyle = '#2a2a33'; cx.fillRect(-5, -8, 10, 16);
    cx.fillStyle = '#7fe0ff'; cx.fillRect(-4, -6, 8, 10); cx.fillStyle = '#4cd964'; cx.fillRect(-2, -1, 4, 3);
  } else {
    var f = q.vx > 0 ? 1 : -1;
    cx.fillStyle = '#000'; cx.fillRect(-14, -12, 28, 22);
    cx.fillStyle = '#2a8cff'; cx.fillRect(-12, -10, 24, 18); cx.fillStyle = '#000'; cx.fillRect(f > 0 ? -14 : 10, 10, 4, 4); cx.fillStyle = '#2a8cff'; cx.fillRect(f > 0 ? -12 : 8, 8, 4, 2);
    cx.fillStyle = '#fff'; cx.fillRect(-6, -6, 4, 12); cx.fillRect(-6, 2, 12, 4); cx.fillRect(8, -6, 2, 2);
  }
  cx.restore();
}
var TAUNT = { tt: ['tung tung tung!', 'sahur time'], pork: ['pick up!', 'john pork calling'], mo: ['ratio + L', 'ur mid fr'], tral: ['tralalero tralala', 'nice shoes huh'], bomb: ['bombardiro!', 'incoming'], bale: ['cappuccina~', 'twirl twirl'],
  capa: ['too slow', 'espresso yourself'], brr: ['brr brr', 'patapim!'], chimp: ['bananini!', 'slip up lol'], lir: ['lirili larila', 'prickly huh'], goose: ['HONK', 'HONK HONK'], bonec: ['ambalabu', 'ribbit'],
  trip: ['troppi trippi', 'mrrp'], frigo: ['stay frosty', 'camelo!'], vaca: ['moo from space', 'saturnita'], glorbo: ['glorbo!', 'seeds go brr'], burb: ['im so chill', 'luliloli'], spij: ['coo coo', 'u saw nothing'], orang: ['ananasini', 'ook ook'] };
function screenText(t, x, y, col, size, align) {
  cx.font = (size || 16) + 'px ' + PF; cx.textAlign = align || 'center';
  cx.fillStyle = '#000'; cx.fillText(t, x + 2, y + 2); cx.fillStyle = col || '#fff'; cx.fillText(t, x, y);
}
function overlays(v) {
  P.forEach(function (p) {
    if (p.dead > 0 || p.gone) return;
    var s = scl(p);
    if (p.tn > 0) {
      var line = TAUNT[p.ch][p.tq || 0], hx = Math.round((p.x - v.x) * v.z / 2) * 2, hy = Math.round((p.y - p.c.hh * s - v.y) * v.z / 2) * 2 - 44;
      cx.font = '16px ' + PF; var tw = Math.ceil(cx.measureText(line).width / 2) * 2 + 16, tx = clamp(hx - tw / 2, 4, W - tw - 4);
      cx.fillStyle = '#000'; cx.fillRect(tx - 4, hy - 4, tw + 8, 32); cx.fillStyle = '#fff'; cx.fillRect(tx, hy, tw, 24); cx.fillRect(hx - 4, hy + 24, 8, 4); cx.fillStyle = '#000'; cx.fillRect(hx - 4, hy + 28, 8, 4);
      cx.fillStyle = '#000'; cx.textAlign = 'left'; cx.fillText(line, tx + 8, hy + 20);
    }
    var sx = (p.x - v.x) * v.z, sy = (p.y - p.c.hh * s * .5 - v.y) * v.z;
    if (sx > -6 && sx < W + 6 && sy > -6 && sy < H + 6) return;
    var bx = clamp(sx, 18, W - 18), by = clamp(sy, 18, H - 18);
    cx.fillStyle = PCOL[p.i]; cx.fillRect(bx - 14, by - 14, 28, 28); cx.fillStyle = '#000'; cx.fillRect(bx - 12, by - 12, 24, 24);
    drawHead(p.ch, p.cos, bx - 12, by - 12, 24);
  });
  pops.forEach(function (o) { var sx = (o.x - v.x) * v.z, sy = (o.y - v.y) * v.z - (50 - o.l) * .6; cx.globalAlpha = Math.min(1, o.l / 15); screenText(o.t, sx, sy, o.c, 16); cx.globalAlpha = 1; });
}
function camera() {
  var xs = [], ys = [];
  P.forEach(function (p) { if (p.dead > 0 || p.gone) return; xs.push(clamp(p.x, -30, W + 30)); ys.push(clamp(p.y - 30, -20, H + 20)); });
  var tz = 1, tx = W / 2, ty = H / 2;
  if (xs.length && (state === 'play' || state === 'count')) {
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    tx = (x0 + x1) / 2; ty = (y0 + y1) / 2 - 10;
    tz = clamp(Math.min(W / (x1 - x0 + 240), H / (y1 - y0 + 190)), 1, 1.45);
  }
  cam.z += (tz - cam.z) * .05; cam.x += (tx - cam.x) * .08; cam.y += (ty - cam.y) * .08;
  var vw = W / cam.z, vh = H / cam.z;
  return { x: clamp(cam.x - vw / 2, 0, W - vw), y: clamp(cam.y - vh / 2, 0, H - vh), z: cam.z };
}
function drawHead(ch, cos, x, y, s) {
  var img = sheet(ch, cos), h = CH[ch].head;
  if (img && (img.width || img.naturalWidth)) { cx.imageSmoothingEnabled = false; cx.drawImage(img, h[0], h[1], h[2], h[3], x, y, s, s); }
}
function drawHUD() {
  var n = P.length, bw = n > 2 ? 144 : 176, gap = n > 2 ? 10 : 24, tot = n * bw + (n - 1) * gap, x0 = Math.round((W - tot) / 2);
  for (var i = 0; i < n; i++) {
    var p = P[i], bx = x0 + i * (bw + gap), by = 292, col = PCOL[p.i];
    cx.globalAlpha = p.st <= 0 ? .45 : 1;
    cx.fillStyle = '#000'; cx.fillRect(bx - 4, by - 4, bw + 8, 68);
    cx.fillStyle = '#16182a'; cx.fillRect(bx, by, bw, 60);
    cx.fillStyle = col; cx.fillRect(bx, by, bw, 4); cx.fillRect(bx, by, 4, 60);
    cx.fillStyle = '#000'; cx.fillRect(bx + 8, by + 8, 32, 32);
    drawHead(p.ch, p.cos, bx + 8, by + 8, 32);
    var pc = Math.floor(p.pct), t = Math.min(1, pc / 150), jit = p.hs > 0 && hitstop > 0 ? (frame % 2 ? 2 : -2) : 0;
    var pcol = 'rgb(255,' + Math.floor(255 - 200 * t) + ',' + Math.floor(255 - 230 * t) + ')';
    if (p.st <= 0) screenText('OUT', bx + bw - 6, by + 38, '#888', 24, 'right');
    else screenText(pc + '%', bx + bw - 6 + jit, by + 38, pcol, n > 2 ? 24 : 32, 'right');
    cx.font = '16px ' + PF; cx.fillStyle = '#ddd'; cx.textAlign = 'left';
    cx.fillText(String(p.name).slice(0, n > 2 ? 8 : 10), bx + 8, by + 56);
    for (var s = 0; s < Math.min(p.st, 6); s++) drawHead(p.ch, p.cos, bx + 4 + s * 18, by - 22, 16);
    if (p.item) drawItemSprite(p.item, bx + bw - 14, by - 4, 1);
    cx.globalAlpha = 1;
  }
}
function render() {
  if (state === 'results') { renderResults(); return; }
  var v = camera();
  cx.setTransform(.5, 0, 0, .5, 0, 0);
  cx.save();
  if (shake > 0) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  cx.scale(v.z, v.z); cx.translate(-v.x, -v.y);
  cx.imageSmoothingEnabled = true; cx.drawImage(bgC, 0, 0); cx.imageSmoothingEnabled = false;
  // ledge marks
  items.forEach(function (it) { if (it.life < 180 && Math.floor(frame / 6) % 2) return; drawItemSprite(it.t, it.x, it.y, 1); });
  for (var i = 0; i < projs.length; i++) drawProj(projs[i]);
  for (var k = 0; k < P.length; k++) drawF(P[k], P[k].remote ? (P[k].an || 'idle0') : animFor(P[k]));
  for (var j = 0; j < fx.length; j++) {
    var e = fx[j];
    if (e.ring) { cx.strokeStyle = 'rgba(255,255,255,' + e.l / 24 + ')'; cx.lineWidth = 3; cx.beginPath(); cx.arc(e.x, e.y, e.r, 0, 6.28); cx.stroke(); }
    else if (e.smoke) { cx.fillStyle = e.c; var sz = e.s * (1 + (26 - e.l) / 10); cx.globalAlpha = e.l / 26; cx.fillRect(Math.round(e.x - sz / 2), Math.round(e.y - sz / 2), sz, sz); cx.globalAlpha = 1; }
    else { cx.fillStyle = e.c; cx.fillRect(Math.round(e.x), Math.round(e.y), e.s, e.s); }
  }
  cx.restore();
  overlays(v);
  if (flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + flash / 12 + ')'; cx.fillRect(0, 0, W, H); flash--; }
  drawHUD();
  if (MUS.on === false && mode) { cx.fillStyle = 'rgba(255,255,255,.5)'; cx.font = '16px ' + PF; cx.textAlign = 'right'; cx.fillText('music off (M)', W - 10, 24); }
  if (banner && banner.l > 0) { screenText(banner.t, W / 2, 60, banner.c || '#ffd34a', 16); banner.l--; }
  if (state === 'count') { var nn = Math.ceil(cd / 60); big(nn > 0 ? String(nn) : 'GO!', '#fff'); }
  else if (state === 'play' && frame < 40) big('GO!', '#ffd34a');
  else if (state === 'over') big('GAME!', '#ffd34a');
  if (paused && mode === 'local') big('PAUSED', '#fff');
  if (mode === 'online' && state === 'play' && NET.lagMsg) screenText('waiting for players...', W / 2, 28, '#ff5a3c', 16);
  blit();
}
function big(t, col) { cx.font = '64px ' + PF; cx.textAlign = 'center'; cx.fillStyle = '#000'; cx.fillText(t, W / 2 + 8, 158); cx.fillStyle = col; cx.fillText(t, W / 2, 150); }

// ---------------- results ----------------
var RES = null;
function buildResults(winner) {
  var n = P.length, rows = P.map(function (p) {
    var dealt = 0, kos = 0, combo = 0;
    P.forEach(function (q) { if (q === p) return; dealt += q.stt.taken[p.i] || 0; kos += q.stt.kos[p.i] || 0; combo = Math.max(combo, q.stt.combo[p.i] || 0); });
    return { p: p, dealt: Math.round(dealt), kos: kos, falls: p.stt.falls, sd: p.stt.sd, combo: combo, out: p.st > 0 ? 1e12 : (p.outAt || 0) };
  });
  rows.sort(function (a, b) { return b.out - a.out || b.kos - a.kos; });
  return { winner: winner, rows: rows, t: 0, coins: 0, note: '' };
}
function renderResults() {
  RES.t++;
  cx.setTransform(.5, 0, 0, .5, 0, 0);
  cx.imageSmoothingEnabled = true; cx.drawImage(bgC, 0, 0); cx.imageSmoothingEnabled = false;
  cx.fillStyle = 'rgba(0,0,0,.72)'; cx.fillRect(0, 0, W, H);
  var w = RES.winner;
  if (w) {
    var col = PCOL[w.i];
    cx.fillStyle = col; cx.fillRect(0, 22, W, 4); cx.fillRect(0, 70, W, 4);
    screenText((w.name || w.c.name).toUpperCase() + ' WINS!', W / 2, 58, col, 32);
    var img = sheet(w.ch, w.cos), bob = Math.round(Math.sin(RES.t / 10) * 2) * 2;
    cx.save(); cx.translate(120, 250 + bob); cx.scale(2, 2);
    if (img && (img.width || img.naturalWidth)) cx.drawImage(img, FI.win * FW, 0, FW, FH, -AX, -AY, FW * 2, FH * 2);
    cx.restore();
    if (RES.t % 6 === 0) fx.push({ x: rnd(40, 200), y: 80, vx: rnd(-.5, .5), vy: rnd(.5, 1.5), l: 90, c: ['#ffd34a', '#fff', col][RES.t % 3], s: 4 });
  } else screenText('NO CONTEST', W / 2, 58, '#fff', 32);
  fx.forEach(function (e) { e.x += e.vx; e.y += e.vy; e.l--; cx.fillStyle = e.c; cx.fillRect(Math.round(e.x), Math.round(e.y), e.s, e.s); });
  fx = fx.filter(function (e) { return e.l > 0; });
  var tx = 196, ty = 104, CO = [0, 186, 232, 300, 380];
  cx.font = '16px ' + PF; cx.textAlign = 'left'; cx.fillStyle = '#888';
  ['', 'KO', 'FALL', 'DMG', 'CMB'].forEach(function (h, k) { cx.fillText(h, tx + CO[k], ty); });
  RES.rows.forEach(function (r, k) {
    var y = ty + 24 + k * 40, p = r.p;
    cx.fillStyle = k === 0 ? 'rgba(255,211,74,.15)' : 'rgba(255,255,255,.05)'; cx.fillRect(tx - 8, y - 4, 440, 36);
    cx.fillStyle = PCOL[p.i]; cx.fillRect(tx - 8, y - 4, 4, 36);
    screenText(['1ST', '2ND', '3RD', '4TH'][k], tx, y + 20, k === 0 ? '#ffd34a' : '#aaa', 16, 'left');
    drawHead(p.ch, p.cos, tx + 54, y, 28);
    cx.font = '16px ' + PF; cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.fillText(String(p.name).slice(0, 5), tx + 88, y + 20);
    cx.fillText(String(r.kos), tx + CO[1], y + 20); cx.fillText(String(r.falls), tx + CO[2], y + 20); cx.fillText(Math.min(999, r.dealt) + '%', tx + CO[3], y + 20); cx.fillText(String(r.combo), tx + CO[4], y + 20);
  });
  if (RES.coins) screenText('+' + RES.coins + ' coins', W - 20, 290, '#ffd34a', 16, 'right');
  if (RES.note) screenText(RES.note, W / 2, 284, '#ffd34a', 16);
  blit();
}

// ---------------- on-screen controls ----------------
var CTL = {
  solo: 'move <b>A D</b> · jump <b>W</b>/<b>SPACE</b> · drop <b>S</b> · attack <b>J</b> · heavy <b>K</b> · special <b>L</b> · shield <b>SHIFT</b> · taunt <b>T</b>',
  k1: 'move <b>A D</b> · jump <b>W</b> · drop <b>S</b> · attack <b>F</b> · heavy <b>G</b> · special <b>H</b> · shield <b>E</b> · taunt <b>T</b>',
  k2: 'move <b>LEFT RIGHT</b> · jump <b>UP</b> · drop <b>DOWN</b> · attack <b>,</b> · heavy <b>.</b> · special <b>/</b> · shield <b>RSHIFT</b> · taunt <b>\'</b>',
  pad: 'move <b>STICK</b> · jump <b>X</b>/<b>Y</b> · attack <b>A</b> · heavy <b>RB</b> · special <b>B</b> · shield <b>LB</b> · pause <b>START</b>'
};
var ctlKey = '';
function ctlUI() {
  var el = $('ctl'), on = !!mode && (state === 'play' || state === 'count' || state === 'over') && !SAVE.ctlOff && !paused;
  var me2 = P.filter(function (p) { return !p.remote && p.bot < 0; });
  var kb = me2.filter(function (p) { return /^k|you/.test(p.sl.type); }).length;
  var key = on + ':' + me2.map(function (p) { return p.i + p.sl.type; }).join(',') + ':' + kb;
  if (key === ctlKey) return; ctlKey = key;
  el.style.display = on && me2.length ? 'flex' : 'none';
  el.innerHTML = me2.map(function (p) {
    var t = p.sl.type, txt = /^pad/.test(t) ? CTL.pad : (kb > 1 ? CTL[t] || CTL.solo : CTL.solo);
    return '<div><b style="color:' + PCOL[p.i] + '">' + (me2.length > 1 ? 'P' + (p.i + 1) + ' ' : '') + '</b>' + txt + ' <span>· C hide</span></div>';
  }).join('');
}
addEventListener('keydown', function (e) { if (e.code === 'KeyC' && mode && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { SAVE.ctlOff = !SAVE.ctlOff; save(); ctlKey = ''; ctlUI(); } });

// ---------------- main loop ----------------
var acc = 0, last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60) { acc -= 1000 / 60; tick(); }
  if (mode) render();
  ctlUI();
}
function tick() {
  if (!mode) return;
  if (mode === 'online') netTick();
  if (state === 'results') return;
  if (paused && mode === 'local') { pressed = {}; P.forEach(function (p) { if (/^pad/.test(p.sl.type)) { var pi = readPad(+p.sl.type.slice(3)); if (pi.pause) togglePause(); } }); return; }
  if (state === 'count') { cd--; if (cd <= 0) { state = 'play'; frame = 0; snd(880, .3, 'square', .08); } else if (cd % 60 === 0) snd(440, .15, 'square', .06); pressed = {}; return; }
  if (hitstop > 0) { hitstop--; pressed = {}; stepFx(); return; }
  if (slow > 0) { slow--; if (slow % 2 && mode !== 'online') { stepFx(); return; } }
  if (state === 'play' || state === 'over') {
    frame++;
    var inps = P.map(function (p) { return p.remote ? null : inputFor(p); });
    for (var k = 0; k < P.length; k++) if (!P[k].remote) stepFighter(P[k], inps[k]);
    if (mode === 'online') remoteStep();
    spawnItems(); stepItems();
    P.forEach(autoPickups);
    stepProjs();
    P.forEach(function (p) { if (p.hs > 0 && !p.dead && ((p.vx + p.lvx) * (p.vx + p.lvx) + (p.vy + p.lvy) * (p.vy + p.lvy)) > 25 && frame % 2 === 0) fx.push({ x: p.x + rnd(-3, 3), y: p.y - p.c.hh * .5, vx: 0, vy: -.2, l: 26, c: 'rgba(230,230,230,.75)', s: 5, smoke: 1 }); });
    if (state === 'play') { combat(); checkOver(); }
    else if (--overT <= 0) finish();
  }
  pressed = {};
  stepFx();
}
function stepFx() {
  if (shake > 0) shake *= .85; if (shake < .5) shake = 0;
  for (var j = fx.length - 1; j >= 0; j--) { var e = fx[j]; e.l--; if (e.ring) e.r += 7; else { e.x += e.vx; e.y += e.vy; if (!e.smoke) e.vy += .1; } if (e.l <= 0) fx.splice(j, 1); }
  for (var i = pops.length - 1; i >= 0; i--) if (--pops[i].l <= 0) pops.splice(i, 1);
}
function checkOver() {
  var alive = P.filter(function (p) { return p.st > 0 && !p.gone; });
  if (alive.length <= 1) { state = 'over'; overT = 120; slow = 50; snd(660, .6, 'square', .08, 220); winnerF = alive[0] || null; }
}
var winnerF = null;
function finish() {
  state = 'results'; fx = []; RES = buildResults(winnerF);
  // coins & unlocks for local humans
  var coins = 0, note = '';
  var me = P.filter(function (p) { return !p.remote && p.bot < 0; });
  if (mode === 'online') {
    var mine = P[NET.myF];
    if (mine) {
      var kosOn = RES.rows.filter(function (r) { return r.p === mine; })[0].kos;
      coins = 3 + kosOn * 3 + (winnerF === mine ? 25 : 0);
      if (winnerF === mine) { SAVE.ow++; postWin(); note = addWin(mine.ch); }
    }
  } else if (me.length) {
    var botsDiff = Math.max.apply(0, P.map(function (p) { return p.bot; }));
    me.forEach(function (p) {
      var r = RES.rows.filter(function (x) { return x.p === p; })[0];
      if (winnerF === p) { coins += me.length > 1 ? 3 : [5, 10, 20][Math.max(0, botsDiff)] || 5; note = addWin(p.ch) || note; }
      if (botsDiff >= 0) coins += r.kos;
    });
  }
  SAVE.coins += coins; save();
  RES.coins = coins; RES.note = note;
  showOv('mOver');
  $('again').textContent = mode === 'online' ? (NET.host ? 'rematch' : 'ready') : 'rematch';
  $('overNote').textContent = '';
}
function addWin(ch) {
  var before = goldOK(ch);
  SAVE.w[ch] = (SAVE.w[ch] || 0) + 1; save();
  if (!before && goldOK(ch)) return 'GOLDEN ' + CH[ch].name.toUpperCase() + ' UNLOCKED!';
  if (!goldOK(ch)) return (3 - SAVE.w[ch]) + ' more win' + (3 - SAVE.w[ch] === 1 ? '' : 's') + ' for golden ' + CH[ch].name;
  return '';
}
function togglePause() {
  if (state === 'results' || !mode) return;
  if (mode === 'local') { paused = !paused; showOv(paused ? 'mPause' : null); if (paused) musStop(); else musStart(); }
  else { var on = !$('mPause').classList.contains('on'); showOv(on ? 'mPause' : null); }
}

// ---------------- menus ----------------
var OVS = ['mMenu', 'mPick', 'mOnline', 'mOver', 'mPause', 'mHelp', 'mBoard'];
function showOv(id) {
  OVS.forEach(function (k) { $(k).classList.toggle('on', k === id); });
  var inMatch = !!mode && (state === 'play' || state === 'count' || state === 'over') && !id;
  $('back').style.display = inMatch || id === 'mOver' || id === 'mPause' ? 'none' : '';
  $('coins').style.display = id && id !== 'mPause' ? 'block' : 'none';
  coinsUI();
}
var pickMode = 'local', focusSlot = 0;
var me = { type: 'you', ch: SAVE.lastCh && CH[SAVE.lastCh] ? SAVE.lastCh : 'tt', cos: 0 };
me.cos = owns(me.ch, SAVE.cos[me.ch] || 0) ? (SAVE.cos[me.ch] || 0) : 0;
var TYPE_LABEL = { k1: 'KEYS 1 (WASD)', k2: 'KEYS 2 (ARROWS)', pad0: 'CONTROLLER 1', pad1: 'CONTROLLER 2', pad2: 'CONTROLLER 3', pad3: 'CONTROLLER 4', bot1: 'CPU EASY', bot2: 'CPU NORMAL', bot3: 'CPU HARD', off: 'OFF', you: 'YOU' };

function openPick(m) {
  pickMode = m;
  $('pickTitle').textContent = m === 'shop' ? 'skins shop' : (m === 'local' ? 'pick ur fighters' : 'pick ur fighter');
  $('pickGo').textContent = m === 'shop' ? 'DONE' : (m === 'local' ? 'FIGHT' : 'NEXT');
  buildPick(); showOv('mPick');
}
function slotList() { return pickMode === 'local' ? slots : [me]; }
function buildPick() {
  var box = $('slots'); box.innerHTML = '';
  slotList().forEach(function (sl, idx) {
    var d = document.createElement('div'), off = sl.type === 'off';
    d.className = 'slot' + (off ? ' off' : '');
    var cosOk = owns(sl.ch, sl.cos), cs = COS[sl.cos], price = sl.cos === 1 ? cs.price : cs.price;
    var head = pickMode === 'local' ? 'P' + (idx + 1) : 'YOU';
    d.innerHTML = '<div class="hd" style="background:' + PCOL[idx] + '">' + head + '</div>' +
      (pickMode === 'local' ? '<button class="b2 ty">' + TYPE_LABEL[sl.type] + '</button>' : '') +
      '<canvas width="48" height="40"></canvas>' +
      '<div class="nm"><button class="ar" data-a="ch-">◀</button><span>' + CH[sl.ch].name + '</span><button class="ar" data-a="ch+">▶</button></div>' +
      '<div class="cs"><button class="ar" data-a="cs-">◀</button><span>' + (cosOk ? '' : '🔒 ') + cs.n + '</span><button class="ar" data-a="cs+">▶</button></div>' +
      (!cosOk ? '<button class="buy">' + (sl.cos === 1 ? 'buy ' + price + ' (or 3 wins)' : 'buy ' + price + ' coins') + '</button>' : '') +
      '<div class="info">' + CH[sl.ch].desc + '<br>' + CH[sl.ch].sp + ' · ' + CH[sl.ch].ds + '</div>';
    var g = d.querySelector('canvas').getContext('2d'); g.imageSmoothingEnabled = false;
    var img = sheet(sl.ch, sl.cos);
    if (img && (img.width || img.naturalWidth)) { if (!cosOk) g.globalAlpha = .45; g.drawImage(img, 0, 0, FW, FH, 0, 0, FW, FH); }
    d.querySelectorAll('.ar').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a');
        if (a === 'ch+' || a === 'ch-') { var i = ORDER.indexOf(sl.ch); sl.ch = ORDER[(i + (a === 'ch+' ? 1 : ORDER.length - 1)) % ORDER.length]; sl.cos = owns(sl.ch, SAVE.cos[sl.ch] || 0) ? (SAVE.cos[sl.ch] || 0) : 0; }
        else { sl.cos = (sl.cos + (a === 'cs+' ? 1 : COS.length - 1)) % COS.length; }
        if (owns(sl.ch, sl.cos) && sl.type !== 'off' && !isBot(sl.type)) { SAVE.cos[sl.ch] = sl.cos; }
        if (sl === me) SAVE.lastCh = me.ch;
        save(); buildPick(); snd(600, .04, 'square', .03);
      };
    });
    var ty = d.querySelector('.ty');
    if (ty) ty.onclick = function () { sl.type = SLOT_TYPES[(SLOT_TYPES.indexOf(sl.type) + 1) % SLOT_TYPES.length]; buildPick(); };
    var buy = d.querySelector('.buy');
    if (buy) buy.onclick = function () {
      var pr = COS[sl.cos].price;
      if (SAVE.coins < pr) { buy.textContent = 'need ' + (pr - Math.floor(SAVE.coins)) + ' more'; snd(150, .15, 'square', .05); return; }
      SAVE.coins -= pr; SAVE.own[sl.ch + ':' + sl.cos] = 1; SAVE.cos[sl.ch] = sl.cos; save(); snd(1200, .2, 'triangle', .06, 1800); buildPick();
    };
    d.onclick = function (ev) { if (ev.target.tagName !== 'BUTTON') { focusSlot = idx; buildPick(); } };
    if (idx === focusSlot && slotList().length > 1) d.style.boxShadow = '0 0 0 4px ' + PCOL[idx];
    box.appendChild(d);
  });
  var ro = $('roster'); ro.innerHTML = '';
  ORDER.forEach(function (k) {
    var c = document.createElement('canvas'); c.width = 18; c.height = 18; c.title = CH[k].name;
    var gg = c.getContext('2d'); gg.imageSmoothingEnabled = false; var im = sheet(k, 0), h = CH[k].head;
    if (im && (im.width || im.naturalWidth)) gg.drawImage(im, h[0], h[1], h[2], h[3], 0, 0, 18, 18);
    var tg = slotList()[Math.min(focusSlot, slotList().length - 1)]; if (tg && tg.ch === k) c.className = 'on';
    c.onclick = function () { var s2 = slotList()[Math.min(focusSlot, slotList().length - 1)]; s2.ch = k; s2.cos = owns(k, SAVE.cos[k] || 0) ? (SAVE.cos[k] || 0) : 0; if (s2 === me) SAVE.lastCh = k; save(); buildPick(); snd(600, .04, 'square', .03); };
    ro.appendChild(c);
  });
  var showSet = pickMode === 'local' || pickMode === 'online' || (pickMode === 'relobby' && NET.host);
  ['rowMap', 'rowStock', 'rowItems'].forEach(function (r) { $(r).style.display = showSet ? '' : 'none'; });
  if (showSet) {
    setRow('rowMap', 'map', [{ v: 'random', t: 'random' }].concat(STAGES.map(function (s) { return { v: s.id, t: s.name }; })), opts.map, function (v) { opts.map = v; });
    setRow('rowStock', 'stocks', [1, 2, 3, 4, 5].map(function (n) { return { v: n, t: String(n) }; }), opts.stocks, function (v) { opts.stocks = v; });
    setRow('rowItems', 'items', [{ v: 0, t: 'off' }, { v: 1, t: 'few' }, { v: 2, t: 'normal' }, { v: 3, t: 'lots' }], opts.items, function (v) { opts.items = v; });
  }
  var hint = '';
  if (pickMode === 'local') {
    var act = slots.filter(function (s) { return s.type !== 'off'; }).length;
    hint = act < 2 ? 'turn on at least 2 slots (click the slot type)' : (padCount() ? padCount() + ' controller(s) connected' : 'controllers work too, plug one in and press a button');
    $('pickGo').disabled = act < 2;
  } else { $('pickGo').disabled = false; hint = pickMode === 'online' ? 'the room maker picks map, stocks & items' : (pickMode === 'shop' ? 'earn coins by winning. classic + golden can also be unlocked with 3 wins' : ''); }
  $('pickHint').textContent = hint;
}
function setRow(id, label, list, cur, set) {
  var r = $(id); r.innerHTML = '<span class="lbl">' + label + '</span>';
  list.forEach(function (o) { var b = document.createElement('button'); b.className = 'b2' + (o.v === cur ? ' on' : ''); b.textContent = o.t; b.onclick = function () { set(o.v); buildPick(); }; r.appendChild(b); });
}
function resolveMap() { return opts.map === 'random' ? STAGES[Math.floor(Math.random() * STAGES.length)].id : opts.map; }
var lastLocal = null;
$('pickGo').onclick = function () {
  if (pickMode === 'shop') { showOv('mMenu'); return; }
  if (pickMode === 'local') {
    var list = [];
    slots.forEach(function (s, i) {
      if (s.type === 'off') return;
      var cos = owns(s.ch, s.cos) ? s.cos : 0;
      list.push({ type: s.type, ch: s.ch, cos: cos, name: (isBot(s.type) ? 'CPU' : 'P') + (i + 1) });
    });
    if (list.length < 2) return;
    lastLocal = list; mode = 'local';
    startMatch(list, { map: resolveMap(), stocks: opts.stocks, items: opts.items });
    return;
  }
  if (!owns(me.ch, me.cos)) me.cos = 0;
  if (pickMode === 'relobby') { relobby(); return; }
  if (pickMode === 'online') { showOv('mOnline'); onlineView('start'); netMsg(''); }
  else if (pickMode === 'quick') { showOv('mOnline'); onlineView('start'); quickMatch(); }
};
$('pickBack').onclick = function () { showOv('mMenu'); };
$('goBattle').onclick = function () { openPick('local'); };
$('goOnline').onclick = function () { openPick('online'); };
$('goQuick').onclick = function () { openPick('quick'); };
$('goShop').onclick = function () { openPick('shop'); };
$('goHelp').onclick = function () { showOv('mHelp'); };
$('helpBack').onclick = function () { showOv('mMenu'); };
$('goBoard').onclick = function () { showOv('mBoard'); loadBoard(); };
$('boardBack').onclick = function () { showOv('mMenu'); };
$('again').onclick = function () {
  if (mode === 'local' && lastLocal) { startMatch(lastLocal, { map: resolveMap(), stocks: opts.stocks, items: opts.items }); return; }
  if (mode === 'online') onlineRematch();
};
$('reselect').onclick = function () {
  if (mode === 'online') { openPick('online'); pickMode = 'relobby'; $('pickGo').textContent = 'BACK TO LOBBY'; buildPick(); return; }
  mode = null; state = 'menu'; musStop(); openPick('local');
};
$('toMenu').onclick = function () { quitToMenu(); };
$('resume').onclick = function () { togglePause(); };
$('quit').onclick = function () { quitToMenu(); };
function quitToMenu() { musStop(); if (mode === 'online') leaveOnline(); mode = null; state = 'menu'; P = []; paused = false; showOv('mMenu'); drawIdle(); }
function drawIdle() {
  setStage('city');
  cx.setTransform(.5, 0, 0, .5, 0, 0); cx.imageSmoothingEnabled = true; cx.drawImage(bgC, 0, 0); cx.imageSmoothingEnabled = false;
  ORDER.slice(0, 3).forEach(function (k, i) { var img = IMG[k]; if (img.complete && img.naturalWidth) cx.drawImage(img, 0, 0, FW, FH, 220 + i * 100 - AX, MAIN.y - AY, FW * 2, FH * 2); });
  blit();
}
ORDER.forEach(function (k) { IMG[k].addEventListener('load', function () { if (!mode) drawIdle(); if ($('mPick').classList.contains('on')) buildPick(); }); });

// how to play
(function () {
  var k = function (s) { return '<kbd>' + s + '</kbd>'; };
  var h = '<div><h3>keyboard (solo / online)</h3>' + k('A') + k('D') + ' move · ' + k('W') + '/' + k('SPACE') + ' jump (x2)<br>' + k('S') + ' drop thru platform / fast fall<br>' +
    k('J') + ' attack · ' + k('K') + ' heavy (hold to charge)<br>' + k('L') + ' special · ' + k('SHIFT') + '/' + k('U') + ' shield (+ direction = roll)<br>' + k('T') + ' taunt · ' + k('ESC') + ' pause · ' + k('M') + ' music' +
    '<h3>2 keyboards</h3>P1 ' + k('WASD') + ' ' + k('F G H') + ' attack/heavy/special ' + k('E') + ' shield ' + k('T') + ' taunt<br>P2 ' + k('ARROWS') + ' ' + k(', . /') + ' ' + k('RSHIFT') + ' shield ' + k("'") + ' taunt' +
    '<h3>controller</h3>' + k('A') + ' attack · ' + k('B') + ' special · ' + k('X') + '/' + k('Y') + ' jump · ' + k('RB') + ' heavy<br>' + k('LB') + '/' + k('LT') + '/' + k('RT') + ' shield · ' + k('START') + ' pause · stick up = jump</div>' +
    '<div><h3>moves</h3>attack / up+attack / down+attack on the ground<br>in the air: attack, down+attack = spike<br>special / up+special (recovery) / down+special' +
    '<h3>ledges</h3>fall near the edge to grab it. from the ledge: up = climb, jump, attack, shield = roll, down = let go. first grab each trip is invincible.' +
    '<h3>items</h3>attack to pick up. drum = 8 big swings. golden bat = one HUGE swing. phone bomb = throw it. food heals 25%. airpods = invincible. heavy throws any item.';
  ORDER.forEach(function (c) { var C = CH[c]; h += '<h3>' + C.name + '</h3>' + C.desc + '<br>special: ' + C.sp + ' · up: ' + C.ub + ' · down: ' + C.ds; });
  $('helpBody').innerHTML = h + '</div>';
})();

// leaderboard
function loadBoard() {
  $('boardList').textContent = 'loading...';
  fetch(FB + '/lb/brawl.json').then(function (r) { return r.json(); }).then(function (d) {
    var arr = []; for (var k in (d || {})) if (d[k] && typeof d[k].s === 'number') arr.push({ k: k, n: String(d[k].n || 'player'), s: d[k].s });
    arr.sort(function (a, b) { return b.s - a.s; });
    var myId = window.GR && GR.id;
    $('boardList').innerHTML = arr.length ? arr.slice(0, 10).map(function (e, i) { var esc = e.n.replace(/[<>&"]/g, ''); return '<div' + (e.k === myId ? ' style="color:#7fe0ff"' : '') + '><span>' + (i + 1) + '. ' + esc + '</span><span>' + e.s + '</span></div>'; }).join('') : 'no online wins yet. be the first!';
  }).catch(function () { $('boardList').textContent = "couldn't load"; });
}
function postWin() {
  var id = window.GR && GR.id; if (!id) return;
  fetch(FB + '/lb/brawl/' + id + '.json', { method: 'PUT', body: JSON.stringify({ n: myName().slice(0, 20), s: SAVE.ow }) }).catch(function () {});
}

// admin trolls (sent from the admin panel through presence.js)
var TROLL_TXT = { giant: 'GIANT MODE', tiny: 'TINY MODE', lowgrav: 'MOON GRAVITY', hyper: 'HYPER SPEED', slip: 'ICE FLOOR', reverse: 'CONTROLS REVERSED', nuke: '+150% DAMAGE LOL' };
addEventListener('gr-brawl', function (e) {
  var d = e.detail || {}, fxn = String(d.fx || ''), dur = clamp(+d.dur || 15, 3, 120);
  if (!TROLL_TXT[fxn] || !mode) return;
  P.forEach(function (p) {
    if (p.remote || p.bot >= 0) return;
    if (fxn === 'nuke') p.pct = Math.min(999, p.pct + 150); else p.fxS[fxn] = dur * 60;
  });
  banner = { t: '🤡 ' + TROLL_TXT[fxn], l: 180, c: '#ff5a3c' }; snd(200, .4, 'sawtooth', .08, 800);
});

// ---------------- online ----------------
var NET = { code: null, slot: -1, host: false, mn: 0, myF: -1, es: null, pp: null, lobbyT: null, states: {}, recvT: {}, gh: [], dh: [], dhSeq: 0, dhSeen: {}, ghSeen: {},
  hidden: {}, claimed: {}, ic: [], hostItems: null, sending: false, lastSend: 0, q: 0, off: 0, offOK: false, quick: false, quickT: null, players: {}, lagMsg: false,
  startAt: 0, sendN: 0, autoAt: 0, ready: {} };
function fb(path, method, body) {
  return fetch(FB + '/' + path + '.json', { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body), headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, keepalive: method === 'DELETE' })
    .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
}
function rp() { return 'rooms/fight/' + NET.code; }
function netMsg(t) { $('netMsg').textContent = t; }
function onlineView(v) { $('onStart').style.display = v === 'start' ? 'flex' : 'none'; $('lobby').style.display = v === 'lobby' ? 'flex' : 'none'; }
function byId(id) { for (var i = 0; i < P.length; i++) if (P[i].i === id) return P[i]; return null; }
function serverOffset() {
  if (NET.offOK) return Promise.resolve(NET.off);
  var k = 'tb' + Math.random().toString(36).slice(2, 8);
  return fb('rooms/probe/' + k, 'PUT', { t: { '.sv': 'timestamp' } }).then(function (r) {
    if (r && typeof r.t === 'number') { NET.off = r.t - Date.now(); NET.offOK = true; }
    fb('rooms/probe/' + k, 'DELETE'); return NET.off;
  });
}
function srvNow() { return Date.now() + NET.off; }
function meEntry() { return { n: myName().slice(0, 14), ch: me.ch, cos: me.cos, t: Date.now() }; }
function norm(obj) { var o = {}; if (obj) for (var k in obj) if (obj[k]) o[k] = obj[k]; return o; }

function makeRoom(quick) {
  var L = 'ABCDEFGHJKMNPQRSTUVWXYZ', code = '';
  for (var i = 0; i < 4; i++) code += L[Math.floor(Math.random() * L.length)];
  NET.code = code; NET.slot = 0; NET.host = true; NET.mn = 0; NET.quick = !!quick; NET.autoAt = 0;
  netMsg('making room...');
  return fb(rp(), 'PUT', { p: { 0: meEntry() }, m: { mn: 0 } }).then(function (r) {
    if (r === null) { netMsg("couldn't reach the server, try again"); NET.code = null; return false; }
    enterLobby(); netMsg(quick ? 'waiting for players (quick match)...' : 'send ur friends the code!'); return true;
  });
}
function joinRoom(code) {
  NET.code = code; NET.host = false; NET.quick = false; netMsg('joining...');
  return fb(rp() + '/p').then(function (p) {
    p = norm(p);
    if (!p[0]) { netMsg('no room with that code'); NET.code = null; return false; }
    var free = -1; for (var i = 0; i < 4; i++) if (!p[i]) { free = i; break; }
    if (free < 0) { netMsg('that room is full (4/4)'); NET.code = null; return false; }
    NET.slot = free;
    return fb(rp() + '/p/' + free, 'PUT', meEntry()).then(function () { return fb(rp() + '/m'); }).then(function (m) {
      NET.mn = (m && m.mn) || 0; enterLobby(); netMsg('joined! waiting for the host to start'); return true;
    });
  });
}
function enterLobby() {
  onlineView('lobby'); $('code').textContent = NET.code;
  $('hostCtl').style.display = NET.host ? 'flex' : 'none';
  clearInterval(NET.lobbyT); NET.lobbyT = setInterval(lobbyPoll, 1000); lobbyPoll();
}
function lobbyPoll() {
  if (!NET.code) return;
  if (mode === 'online' && (state === 'play' || state === 'count' || state === 'over')) return;
  Promise.all([fb(rp() + '/p'), fb(rp() + '/m'), NET.host ? fb(rp() + '/r') : null]).then(function (res) {
    if (!NET.code) return;
    var p = norm(res[0]), m = res[1] || {};
    NET.players = p;
    if (!p[0]) { netMsg('the host left the room'); leaveOnline(); onlineView('start'); if (mode) quitToMenu(); return; }
    if (NET.slot >= 0 && !p[NET.slot] && !NET.host) { netMsg('u got removed from the room'); leaveOnline(); onlineView('start'); return; }
    renderLobby();
    if (m.mn > NET.mn && m.pl) { beginOnline(m); return; }
    var cnt = Object.keys(p).length;
    if (NET.host) {
      $('startOn').disabled = cnt < 2;
      if (state === 'results') {
        var rd = norm(res[2]), humans = Object.keys(p).filter(function (k) { return !p[k].bot && +k !== 0; }), ready = humans.filter(function (k) { return rd[k] === NET.mn; }).length;
        $('overNote').textContent = humans.length ? ready + '/' + humans.length + ' ready for rematch' : '';
      }
      if (NET.quick) {
        if (cnt >= 2) {
          if (!NET.autoAt) NET.autoAt = performance.now() + 8000;
          var left = Math.ceil((NET.autoAt - performance.now()) / 1000);
          netMsg('match found! starting in ' + Math.max(0, left) + '...');
          if (cnt >= 4 || left <= 0) startOnlineMatch();
        }
      }
    }
  });
}
function renderLobby() {
  var box = $('plist'); box.innerHTML = '';
  for (var i = 0; i < 4; i++) {
    var e = NET.players[i], d = document.createElement('div'); d.className = 'pl';
    if (!e) { d.innerHTML = '<div style="color:#555">open slot</div>'; box.appendChild(d); continue; }
    var tags = (i === 0 ? 'HOST ' : '') + (i === NET.slot ? 'YOU' : '') + (e.bot ? 'CPU' : '');
    d.style.boxShadow = '0 0 0 3px ' + PCOL[i];
    d.innerHTML = '<div style="color:' + PCOL[i] + '">P' + (i + 1) + ' ' + tags + '</div><canvas width="48" height="40"></canvas><div>' + String(e.bot ? 'CPU' : e.n || 'player').replace(/[<>&"]/g, '').slice(0, 12) + '</div><div style="color:#888;font-size:8px">' + (CH[e.ch] ? CH[e.ch].name : '') + '</div>';
    var g = d.querySelector('canvas').getContext('2d'); g.imageSmoothingEnabled = false;
    var img = sheet(CH[e.ch] ? e.ch : 'tt', e.cos | 0); if (img && (img.width || img.naturalWidth)) g.drawImage(img, 0, 0, FW, FH, 0, 0, FW, FH);
    box.appendChild(d);
  }
}
function startOnlineMatch() {
  var pl = {}, cnt = 0; for (var k in NET.players) { pl[k] = NET.players[k]; cnt++; }
  if (cnt < 2) { netMsg('need at least 2 players'); return; }
  var m = { mn: NET.mn + 1, cfg: { map: resolveMap(), stocks: opts.stocks, items: opts.items }, pl: pl };
  if (NET.quick) { fb('rooms/quick/' + NET.code, 'DELETE'); NET.quick = false; clearInterval(NET.quickT); }
  NET.mn = m.mn - 1;
  fb(rp() + '/s', 'PUT', null).then(function () { return fb(rp() + '/m', 'PUT', m); }).then(function () { fb(rp() + '/r', 'DELETE'); beginOnline(m); });
}
function beginOnline(m) {
  if (m.mn <= NET.mn) return;
  NET.mn = m.mn;
  var list = [null, null, null, null], pl = m.pl || {};
  for (var k in pl) {
    var e = pl[k]; if (!e) continue;
    var s = +k, mine = s === NET.slot, botMine = !!e.bot && NET.host;
    list[s] = { type: e.bot ? 'bot' + e.bot : (mine ? 'you' : 'net'), ch: CH[e.ch] ? e.ch : 'tt', cos: e.cos | 0, name: e.bot ? 'CPU' : String(e.n || 'player').slice(0, 10), remote: !(mine || botMine) };
  }
  NET.states = {}; NET.recvT = {}; NET.gh = []; NET.dh = []; NET.dhSeen = {}; NET.ghSeen = {}; NET.hidden = {}; NET.claimed = {}; NET.ic = []; NET.hostItems = null; NET.q = 0; NET.sendN = 0;
  NET.startAt = performance.now(); NET.myF = NET.slot;
  mode = 'online';
  startMatch(list, m.cfg);
  openStream();
}
function openStream() {
  closeStream();
  try {
    NET.es = new EventSource(FB + '/' + rp() + '/s.json');
    var on = function (ev) {
      var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (!d || d.path == null) return;
      var parts = d.path.split('/').filter(Boolean);
      if (!parts.length) ingestAll(d.data);
      else if (parts.length === 1) ingest(parts[0], d.data);
    };
    NET.es.addEventListener('put', on); NET.es.addEventListener('patch', on);
    NET.es.onerror = function () { if (NET.es && NET.es.readyState === 2) pollStates(); };
  } catch (e) { pollStates(); }
}
function pollStates() {
  if (NET.pp) return;
  NET.pp = setInterval(function () { if (mode !== 'online') { clearInterval(NET.pp); NET.pp = null; return; } fb(rp() + '/s').then(ingestAll); }, 120);
}
function closeStream() { try { if (NET.es) NET.es.close(); } catch (e) {} NET.es = null; if (NET.pp) { clearInterval(NET.pp); NET.pp = null; } }
function ingestAll(o) { if (!o) return; for (var k in o) ingest(k, o[k]); }
function ingest(k, v) {
  if (!v) return;
  if (k === 'it') { if (!NET.host && v.mn === NET.mn) NET.hostItems = v.l || []; return; }
  var id = +k; if (isNaN(id)) return;
  var f = byId(id); if (!f || !f.remote || v.mn !== NET.mn) return;
  var old = NET.states[id]; if (old && v.q <= old.q) return;
  NET.states[id] = v; NET.recvT[id] = performance.now();
}
function r1(v) { return Math.round(v * 10) / 10; }
function r2(v) { return Math.round(v * 100) / 100; }
function stateOf(p, primary) {
  var d = { mn: NET.mn, q: ++NET.q, x: r1(p.x), y: r1(p.y), vx: r2(p.vx + p.lvx), vy: r2(p.vy + p.lvy), f: p.f, an: animFor(p), p: Math.floor(p.pct), st: p.st, mv: p.mv || 0, mt: p.mt, ms: p.ms, hs: p.hs };
  if (p.inv > 0 || p.rp > 0) d.iv = 1; if (p.dead > 0) d.dd = 1; if (p.sh) d.sh = Math.max(1, Math.round(p.shp)); if (p.cm !== 1) d.cm = r2(p.cm); if (p.chg) d.cg = p.chg;
  if (p.tn) { d.tn = p.tn; d.tq = p.tq; } if (p.lg >= 0) { d.lg = p.lg; d.la = p.lgAt; } if (p.item) d.it = p.item; if (p.sc !== 1) d.sc = p.sc; if (p.star) d.sr = 1;
  if (p.slam) d.sl = 1; if (p.helpless) d.hl = 1; if (p.rp) d.rp = 1; if (p.climb) d.cl = 1;
  var pr = projs.filter(function (q) { return !q.remote && q.o === p.i; }).map(function (q) { return [q.id, q.k, r1(q.x), r1(q.y), r2(q.vx), r2(q.vy), q.it || 0, Math.round(q.w)]; });
  if (pr.length) d.pr = pr;
  if (NET.sendN % 24 === 0 || state === 'over') d.stt = p.stt;
  if (primary) { if (NET.gh.length) d.gh = NET.gh; if (NET.dh.length) d.dh = NET.dh.slice(-8); if (NET.ic.length) d.ic = NET.ic; }
  return d;
}
function netTick() {
  if (!NET.code || NET.sending || !(state === 'play' || state === 'count' || state === 'over')) return;
  var now = performance.now(); if (now - NET.lastSend < 80) return;
  var patch = {}, any = false;
  P.forEach(function (p) { if (!p.remote) { patch[p.i] = stateOf(p, p.i === NET.slot); any = true; } });
  if (NET.host) patch.it = { mn: NET.mn, l: items.map(function (it) { return [it.id, it.t, Math.round(it.x), Math.round(it.y)]; }) };
  if (!any) return;
  NET.sending = true; NET.lastSend = now; NET.sendN++;
  fb(rp() + '/s', 'PATCH', patch).then(function () { NET.sending = false; });
}
function markGone(r, why) { r.gone = true; r.st = 0; r.dead = 1; r.outAt = frame; banner = { t: String(r.name).toUpperCase() + ' ' + (why || 'LEFT'), l: 150, c: '#aaa' }; }
function remoteStep() {
  var nowT = performance.now(); NET.lagMsg = false;
  P.forEach(function (r) {
    if (!r.remote || r.gone) return;
    var d = NET.states[r.i];
    if (!d) { if (nowT - NET.startAt > 10000) markGone(r, 'NEVER CONNECTED'); else NET.lagMsg = nowT - NET.startAt > 4000; return; }
    var age = nowT - NET.recvT[r.i];
    if (age > 8000 && state === 'play') { markGone(r); return; }
    if (age > 1500) NET.lagMsg = true;
    var fa = Math.min(150, age) / (1000 / 60), tx = d.x + (d.vx || 0) * fa, ty = d.y + (d.vy || 0) * fa * .6;
    if (Math.abs(tx - r.x) > 60 || d.dd || !r._init) { r.x = tx; r.y = ty; r._init = 1; } else { r.x += (tx - r.x) * .5; r.y += (ty - r.y) * .5; }
    r.vx = d.vx || 0; r.vy = d.vy || 0; r.lvx = 0; r.lvy = 0; r.f = d.f || 1; r.an = d.an; r.pct = d.p || 0;
    if (d.st === 0 && r.st > 0) r.outAt = frame;
    r.st = d.st; r.inv = d.iv ? 1 : 0; r.dead = d.dd ? 1 : 0; r.mv = d.mv || null; r.mt = d.mt || 0; r.ms = d.ms || 0; r.hs = d.hs || 0;
    r.sh = !!d.sh; r.shp = d.sh || 60; r.cm = d.cm || 1; r.chg = d.cg || 0; r.tn = d.tn || 0; r.tq = d.tq || 0; r.lg = d.lg != null ? d.lg : -1; r.lgAt = d.la || 0;
    r.item = d.it || null; r.sc = d.sc || 1; r.star = d.sr ? 1 : 0; r.slam = !!d.sl; r.helpless = !!d.hl; r.rp = d.rp ? 1 : 0; r.climb = d.cl ? 1 : 0;
    if (d.stt) r.stt = { taken: arr4(d.stt.taken), kos: arr4(d.stt.kos), sd: d.stt.sd || 0, falls: d.stt.falls || 0, combo: arr4(d.stt.combo) };
  });
  for (var i = projs.length - 1; i >= 0; i--) if (projs[i].remote) projs.splice(i, 1);
  P.forEach(function (r) {
    var d = NET.states[r.i]; if (!r.remote || r.gone || !d) return;
    (d.pr || []).forEach(function (a) {
      if (NET.hidden[a[0]]) return;
      var k = a[1], sp = r.c.mv.spec.proj, m = (k === 'tbomb' || k === 'boom') ? BOOM : (sp && sp.k === k ? sp : THROWN);
      projs.push({ id: a[0], o: r.i, k: k, x: a[2], y: a[3], vx: a[4], vy: a[5], it: a[6] || null, w: a[7] || m.w || 16, h: k === 'boom' ? a[7] : (m.h || 16), life: 12, m: m, remote: true });
    });
    (d.gh || []).forEach(function (id) {
      if (NET.ghSeen[id]) return; NET.ghSeen[id] = 1;
      for (var j = projs.length - 1; j >= 0; j--) if (projs[j].id === id && !projs[j].remote) { if (projs[j].k === 'tbomb') boomVis(projs[j].x, projs[j].y); projs.splice(j, 1); }
    });
    (d.dh || []).forEach(function (h) {
      var key = r.i + ':' + h[1]; if (NET.dhSeen[key]) return; NET.dhSeen[key] = 1;
      var tg = byId(h[0]); if (!tg || tg.remote) return;
      applyHit(tg, h[7], { d: h[2], bkb: h[3], kbg: h[4], an: h[5] }, h[6], 1);
    });
    if (NET.host) (d.ic || []).forEach(function (id) { for (var j = items.length - 1; j >= 0; j--) if (items[j].id === id) items.splice(j, 1); });
  });
  if (!NET.host && NET.hostItems) items = NET.hostItems.filter(function (a) { return a && !NET.claimed[a[0]]; }).map(function (a) { return { id: a[0], t: a[1], x: a[2], y: a[3], gnd: true, life: 999 }; });
}
function arr4(a) { var o = [0, 0, 0, 0]; if (a) for (var k in a) if (+k < 4) o[+k] = +a[k] || 0; return o; }
function onlineRematch() {
  if (NET.host) { var present = norm(NET.players); NET.players = present; startOnlineMatch(); }
  else { fb(rp() + '/r/' + NET.slot, 'PUT', NET.mn); $('again').textContent = 'ready!'; $('overNote').textContent = 'waiting for the host to start...'; }
}
function relobby() {
  if (!owns(me.ch, me.cos)) me.cos = 0;
  fb(rp() + '/p/' + NET.slot, 'PUT', meEntry());
  mode = null; state = 'menu'; P = []; musStop(); closeStream(); showOv('mOnline'); onlineView('lobby'); drawIdle(); lobbyPoll();
}
function leaveOnline() {
  clearInterval(NET.lobbyT); clearInterval(NET.quickT); closeStream();
  if (NET.code) {
    if (NET.host) { fb(rp(), 'DELETE'); fb('rooms/quick/' + NET.code, 'DELETE'); }
    else if (NET.slot >= 0) fb(rp() + '/p/' + NET.slot, 'DELETE');
  }
  NET.code = null; NET.slot = -1; NET.host = false; NET.quick = false; NET.players = {}; NET.mn = 0;
  $('code').textContent = '';
}
function quickMatch() {
  netMsg('looking for a match...');
  serverOffset().then(function () { return fb('rooms/quick'); }).then(function (q) {
    var list = [];
    for (var k in (q || {})) { var e = q[k]; if (e && typeof e.t === 'number' && srvNow() - e.t < 15000 && (e.c || 1) < 4) list.push(k); }
    (function tryNext() {
      if (!list.length) { makeRoom(true).then(function (ok) { if (ok) quickBeat(); }); return; }
      joinRoom(list.shift()).then(function (ok) { if (!ok) tryNext(); else netMsg('match found! starting soon...'); });
    })();
  });
}
function quickBeat() {
  clearInterval(NET.quickT);
  var beat = function () { if (!NET.code || !NET.host || !NET.quick) { clearInterval(NET.quickT); return; } fb('rooms/quick/' + NET.code, 'PUT', { t: { '.sv': 'timestamp' }, c: Math.max(1, Object.keys(NET.players).length) }); };
  beat(); NET.quickT = setInterval(beat, 4000);
}
$('mkRoom').onclick = function () { makeRoom(false); };
$('joinBtn').onclick = function () { var c = $('joinCode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { netMsg('codes are 4 letters'); return; } joinRoom(c); };
$('joinCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('joinBtn').onclick(); });
$('onBack').onclick = function () { leaveOnline(); netMsg(''); onlineView('start'); showOv('mMenu'); };
$('startOn').onclick = function () { startOnlineMatch(); };
$('addBot').onclick = function () {
  var free = -1; for (var i = 1; i < 4; i++) if (!NET.players[i]) { free = i; break; }
  if (free < 0) return;
  NET.players[free] = { n: 'CPU', ch: ORDER[Math.floor(Math.random() * ORDER.length)], cos: 0, bot: 2, t: Date.now() };
  fb(rp() + '/p/' + free, 'PUT', NET.players[free]); renderLobby();
};
$('rmBot').onclick = function () {
  for (var i = 3; i > 0; i--) if (NET.players[i] && NET.players[i].bot) { delete NET.players[i]; fb(rp() + '/p/' + i, 'DELETE'); renderLobby(); return; }
};
addEventListener('beforeunload', function () { if (NET.code) leaveOnline(); });

// ---------------- boot ----------------
coinsUI(); drawIdle(); showOv('mMenu');
window.TB = { P: function () { return P; }, state: function () { return state; }, NET: NET, SAVE: SAVE, opts: opts, slots: slots, items: function () { return items; }, projs: function () { return projs; }, me: me, mode: function () { return mode; } };
requestAnimationFrame(loop);
})();
