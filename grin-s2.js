/* Grin Climb · Season 2: Sky High */
'use strict';
const cv = document.getElementById('c'), W = 480, H = 720, $ = id => document.getElementById(id);
let cx = cv.getContext('2d');
let DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR;
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const R = Math.random;

// ================= characters, trails, upgrades =================
// acc = accessory drawn over the face, f = canvas filter. pass = unlocked by Season Pass tier.
const SKINS = [
  { id: 'grin', n: 'Grin', img: 'grin.png', c: 0, d: 'The original. No perk.' },
  { id: 'specs', n: 'Specs Pup', img: 'sk_specs.png', c: 400, d: 'Built-in banana magnet' },
  { id: 'lady', n: 'Lady Dog', img: 'sk_lady.png', c: 800, d: 'Bananas worth 2 coins' },
  { id: 'pug', n: 'Rocker Pug', img: 'sk_pug.png', c: 1500, d: '+1 bee shield every run' },
  { id: 'shaggy', n: 'Shaggy', img: 'sk_shaggy.png', c: 2500, d: '15% higher jumps' },
  { id: 'gold', n: 'Golden Grin', img: 'grin.png', c: 6000, d: 'All coins x1.5 + gold glow', f: 'sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.1)', glow: '#ffd23a' },
  { id: 'cool', n: 'Cool Grin', img: 'grin.png', c: 1200, acc: 'shades', d: 'S2 · Too cool. +5% coins', s2: 1 },
  { id: 'candy', n: 'Candy Grin', img: 'grin.png', pass: 9, acc: 'sprinkles', f: 'hue-rotate(-40deg) saturate(1.6) brightness(1.08)', d: 'S2 · Gum bounces even higher', s2: 1 },
  { id: 'ninja', n: 'Ninja Grin', img: 'grin.png', c: 3000, acc: 'band', d: 'S2 · Stomps launch you way up', s2: 1 },
  { id: 'astro', n: 'Astro Grin', img: 'grin.png', pass: 18, acc: 'helmet', d: 'S2 · Extra floaty in space', s2: 1 },
  { id: 'lava', n: 'Lava Grin', img: 'grin.png', pass: 23, acc: 'flames', f: 'sepia(.6) saturate(2.5) hue-rotate(-25deg)', glow: '#ff6a2a', d: 'S2 · Fireballs can\'t hurt you', s2: 1 },
  { id: 'king', n: 'King Grin', img: 'grin.png', c: 10000, acc: 'crown', d: 'S2 · All coins x1.3', s2: 1 },
  { id: 'rainbow', n: 'Rainbow Grin', img: 'grin.png', pass: 30, acc: 'rainbow', glow: '#fff', d: 'S2 · Bananas x2 + rainbow aura', s2: 1 },
  // ---- new skins: bought with coins ----
  { id: 'party', n: 'Party Grin', img: 'grin.png', c: 600, acc: 'partyhat', d: 'NEW · Starts every run with a leaf copter', nw: 1 },
  { id: 'chef', n: 'Chef Grin', img: 'grin.png', c: 1000, acc: 'chef', d: 'NEW · Power-ups last 25% longer', nw: 1 },
  { id: 'pirate', n: 'Pirate Grin', img: 'grin.png', c: 2000, acc: 'pirate', d: 'NEW · Golden bananas worth double', nw: 1 },
  { id: 'frosty', n: 'Frosty Grin', img: 'grin.png', c: 3500, acc: 'beanie', f: 'hue-rotate(170deg) saturate(.55) brightness(1.2)', glow: '#9ae8ff', d: 'NEW · Lava rocks sink 40% slower', nw: 1 },
  { id: 'robo', n: 'Robo Grin', img: 'grin.png', c: 5000, acc: 'robo', f: 'grayscale(1) contrast(1.25) brightness(1.1)', d: 'NEW · Banana magnet + 1 bee shield', nw: 1 },
  { id: 'wizard', n: 'Wizard Grin', img: 'grin.png', c: 8000, acc: 'wizard', glow: '#b07aff', d: 'NEW · Power-ups last 60% longer', nw: 1 },
  // ---- new skins: earned by playing (ch = goal, counted over all your runs) ----
  { id: 'explorer', n: 'Explorer Grin', img: 'grin.png', ch: { k: 'top', n: 600, t: 'Reach 600m (Outer Space)' }, acc: 'safari', d: 'Springs launch 15% higher', nw: 1 },
  { id: 'flower', n: 'Flower Grin', img: 'grin.png', ch: { k: 'days', n: 7, t: 'Play the Daily Climb on 7 days' }, acc: 'flowers', d: 'Daily missions pay +100 coins', nw: 1 },
  { id: 'buzz', n: 'Buzz Grin', img: 'grin.png', ch: { k: 'stomps', n: 150, t: 'Stomp 150 enemies in total' }, acc: 'buzz', d: '+5 coins for every stomp', nw: 1 },
  { id: 'banana', n: 'Banana Grin', img: 'grin.png', ch: { k: 'nanas', n: 3000, t: 'Grab 3,000 bananas in total' }, acc: 'bananahat', d: 'Pulls in bananas from far away', nw: 1 },
  { id: 'champ', n: 'Champ Grin', img: 'grin.png', ch: { k: 'wins', n: 3, t: 'Win 3 races' }, acc: 'medal', d: '+15% Season XP', nw: 1 },
  { id: 'ghost', n: 'Ghost Grin', img: 'grin.png', ch: { k: 'top', n: 1300, t: 'Reach 1,300m (Rainbow Realm)' }, acc: 'ghost', f: 'grayscale(1) brightness(1.45) sepia(.25) hue-rotate(170deg)', glow: '#cfe8ff', a: .78, d: 'Your first revive each run is free', nw: 1 }];
// lifetime stats for challenge skins
function chalVal(k) { const s = SV.st || {}; return k === 'wins' ? SV.raceWins || 0 : s[k] || 0; }
function checkChal() {
  SV.st = SV.st || {}; let db = {}; try { db = ls.get('grin_daily', {}) || {}; } catch (e) {}
  SV.st.top = Math.max(SV.st.top || 0, ls.get('grin_best', 0) || 0, db.h || 0);
  const out = []; SKINS.forEach(k => { if (k.ch && !SV.own[k.id] && chalVal(k.ch.k) >= k.ch.n) { SV.own[k.id] = 1; out.push('🏅 ' + k.n); } });
  return out;
}
const TRAILS = [
  { id: 'none', n: 'No trail', c: 0, ic: '⭕' }, { id: 'leaves', n: 'Leaves', c: 0, ic: '🍃' }, { id: 'sparkle', n: 'Sparkles', c: 500, pass: 2, ic: '✨' },
  { id: 'bubbles', n: 'Bubbles', c: 800, pass: 6, ic: '🫧' }, { id: 'hearts', n: 'Hearts', pass: 11, ic: '💖' }, { id: 'fire', n: 'Fire', c: 1500, pass: 15, ic: '🔥' },
  { id: 'stars', n: 'Stardust', pass: 20, ic: '⭐' }, { id: 'rainbowt', n: 'Rainbow', pass: 25, ic: '🌈' }];
const UPS = [
  { id: 'legs', n: 'Spring Legs', ic: '🦵', d: l => '+' + l * 4 + '% jump height', c: [100, 250, 500, 900, 1500] },
  { id: 'mag', n: 'Banana Magnet', ic: '🧲', d: l => l ? 'Pulls bananas from ' + (40 + l * 40) + 'px' : 'Pulls bananas to you', c: [150, 350, 700, 1200, 2000] },
  { id: 'pow', n: 'Power Boost', ic: '⚡', d: l => 'Power-ups last +' + l * 20 + '%', c: [120, 300, 600, 1000, 1600] },
  { id: 'shield', n: 'Bee Shield', ic: '🛡️', d: l => 'Survive ' + l + ' hit' + (l === 1 ? '' : 's') + ' per run', c: [300, 800, 1800] },
  { id: 'start', n: 'Head Start', ic: '🚀', d: l => l ? 'Start with a ' + [0, 1.5, 3, 4.5][l] + 's rocket' : 'Start the run with a rocket', c: [250, 700, 1600] },
  { id: 'cash', n: 'Coin Bonus', ic: '🪙', d: l => '+' + l * 10 + '% coins', c: [200, 500, 1000, 1700, 2600] }];
let SV = Object.assign({ coins: 0, skin: 'grin', own: { grin: 1 }, up: {} }, ls.get('grin_save', {}));
function fixSV() { SV.own = SV.own || { grin: 1 }; SV.up = SV.up || {}; SV.s2 = SV.s2 || { xp: 0, got: {} }; SV.s2.got = SV.s2.got || {}; SV.trails = SV.trails || { none: 1, leaves: 1 }; SV.trail = SV.trail || 'leaves'; if (!SKINS.some(k => k.id === SV.skin)) SV.skin = 'grin'; }
fixSV();
function saveSV() { ls.set('grin_save', SV); }
function reloadSV() { const keep = { skin: SV.skin, trail: SV.trail }; SV = Object.assign(SV, ls.get('grin_save', {}), keep); fixSV(); }
const lv = id => (mode !== 'normal' ? 0 : SV.up[id] || 0), skinOf = () => SKINS.find(k => k.id === SV.skin) || SKINS[0];
const perk = id => mode === 'normal' && SV.skin === id;
const powM = () => 1 + lv('pow') * .2 + (perk('chef') ? .25 : 0) + (perk('wizard') ? .6 : 0);
const IMGS = {}; SKINS.forEach(k => { if (!IMGS[k.img]) { const im = new Image(); im.src = k.img; im.onload = () => menuFace(); IMGS[k.img] = im; } });

// ================= season pass =================
const TIER_XP = 300, TIERS = 30;
const PASS = { 1: ['c', 100], 2: ['t', 'sparkle'], 3: ['c', 150], 4: ['s', 'cool'], 5: ['c', 200], 6: ['t', 'bubbles'], 7: ['c', 250], 8: ['c', 300], 9: ['s', 'candy'], 10: ['c', 400],
  11: ['t', 'hearts'], 12: ['c', 300], 13: ['c', 500], 14: ['s', 'ninja'], 15: ['t', 'fire'], 16: ['c', 500], 17: ['c', 600], 18: ['s', 'astro'], 19: ['c', 700], 20: ['t', 'stars'],
  21: ['c', 800], 22: ['c', 800], 23: ['s', 'lava'], 24: ['c', 900], 25: ['t', 'rainbowt'], 26: ['c', 1000], 27: ['c', 1000], 28: ['s', 'king'], 29: ['c', 1500], 30: ['s', 'rainbow'] };
const tierOf = xp => Math.min(TIERS, Math.floor(xp / TIER_XP));
function grantTiers() {
  const out = [], t = tierOf(SV.s2.xp);
  for (let i = 1; i <= t; i++) if (!SV.s2.got[i]) { SV.s2.got[i] = 1; const r = PASS[i];
    if (r[0] === 'c') { SV.coins += r[1]; out.push('🪙 ' + r[1]); }
    else if (r[0] === 's') { SV.own[r[1]] = 1; out.push('😎 ' + SKINS.find(k => k.id === r[1]).n); }
    else { SV.trails[r[1]] = 1; out.push(TRAILS.find(k => k.id === r[1]).ic + ' ' + TRAILS.find(k => k.id === r[1]).n + ' trail'); } }
  return out.concat(checkChal());
}
function xpBar(el) { const xp = SV.s2.xp, t = tierOf(xp), into = t >= TIERS ? TIER_XP : xp - t * TIER_XP; el.innerHTML = '<i style="width:' + (into / TIER_XP * 100) + '%"></i><b>🎟️ TIER ' + t + '/' + TIERS + (t >= TIERS ? ' · MAXED' : ' · ' + into + '/' + TIER_XP + ' XP') + '</b>'; }
function renderPass() {
  xpBar($('pXp')); const t = tierOf(SV.s2.xp);
  $('tiers').innerHTML = Object.keys(PASS).map(i => { i = +i; const r = PASS[i];
    let ic = r[0] === 'c' ? '🪙' : r[0] === 't' ? TRAILS.find(k => k.id === r[1]).ic : '<img src="grin.png" style="' + skinCss(r[1]) + '">';
    const nm = r[0] === 'c' ? r[1] + ' coins' : r[0] === 't' ? TRAILS.find(k => k.id === r[1]).n + ' trail' : SKINS.find(k => k.id === r[1]).n;
    return '<div class="tier' + (i <= t ? ' got' : i === t + 1 ? ' next' : '') + '"><span class="n">' + (i <= t ? '✓ ' : '') + 'TIER ' + i + '</span><span class="ic">' + ic + '</span><span>' + nm + '</span></div>'; }).join('');
}
function skinCss(id) { const k = SKINS.find(x => x.id === id); return k && k.f ? 'filter:' + k.f : (id === 'rainbow' ? 'filter:hue-rotate(120deg) saturate(2)' : ''); }

// ================= daily missions =================
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MPOOL = [
  { id: 'h', t: n => 'Reach ' + n + 'm in one run', ns: [250, 400, 600, 900], k: 'height', run: 1 },
  { id: 'b', t: n => 'Grab ' + n + ' bananas in one run', ns: [25, 45, 70], k: 'nanas', run: 1 },
  { id: 's', t: n => 'Stomp ' + n + ' enemies', ns: [5, 12, 20], k: 'stomps' },
  { id: 'w', t: n => 'Reach ' + WORLDS[n].n, ns: [1, 2, 3], k: 'world', run: 1 },
  { id: 'p', t: n => 'Grab ' + n + ' power-ups', ns: [3, 6, 10], k: 'powers' },
  { id: 'g', t: n => 'Bounce on ' + n + ' gum platforms', ns: [8, 20], k: 'gum' },
  { id: 'd', t: () => 'Play the Daily Climb', ns: [1], k: 'daily' },
  { id: 'r', t: n => 'Play ' + n + ' runs', ns: [3, 5, 8], k: 'runs' },
  { id: 'gb', t: () => 'Find a golden banana', ns: [1], k: 'golden' },
  { id: 'sp', t: n => 'Bounce on ' + n + ' springs', ns: [3, 6], k: 'springs' }];
function missions() {
  const day = today();
  if (!SV.ms || SV.ms.day !== day) {
    const rg = seeded(day * 7 + 3), pool = MPOOL.slice(), list = [];
    while (list.length < 3) { const m = pool.splice(Math.floor(rg() * pool.length), 1)[0]; const n = m.ns[Math.floor(rg() * m.ns.length)]; list.push({ id: m.id, n, p: 0, done: 0 }); }
    SV.ms = { day, list }; saveSV();
  }
  return SV.ms.list;
}
function renderMs(el) {
  const L = missions(); el.innerHTML = '<div class="hd">🎯 Today\'s missions · 🪙 ' + (SV.skin === 'flower' ? 300 : 200) + ' + 150 XP each</div>' + L.map(m => { const d = MPOOL.find(x => x.id === m.id); return '<div class="m' + (m.done ? ' done' : '') + '"><span>' + (m.done ? '✓ ' : '') + d.t(m.n) + '</span><div class="bar2"><i style="width:' + Math.min(100, m.p / m.n * 100) + '%"></i></div></div>'; }).join('');
}

// ================= worlds =================
const WORLDS = [
  { id: 'jungle', n: 'The Jungle', m: 0, sky: ['1f6a3a', '0f3a1f'], hint: 'Bounce up, grab bananas, stomp bees' },
  { id: 'sky', n: 'Sky Kingdom', m: 150, sky: ['5ab8e8', '2f7aa8'], hint: 'Birds fly across · more clouds' },
  { id: 'candy', n: 'Candy Land', m: 350, sky: ['ff9ad5', '8a4ad0'], hint: 'Pink gum = SUPER bounce · brown caramel = sticky' },
  { id: 'space', n: 'Outer Space', m: 600, sky: ['0a0830', '1a1050'], hint: 'Low gravity · ⭐ stars warp you up · METEORS' },
  { id: 'lava', n: 'Lava Planet', m: 900, sky: ['2a0505', '7a2205'], hint: 'Rocks sink after one bounce · dodge FIREBALLS' },
  { id: 'rainbow', n: 'Rainbow Realm', m: 1300, sky: ['3a1a6a', '1a3a7a'], hint: 'Everything at once · DOUBLE bananas' }];
const meters = y => Math.max(0, Math.round(-y / 50));
function worldAt(m) { let w = 0; for (let i = 0; i < WORLDS.length; i++) if (m >= WORLDS[i].m) w = i; return w; }

// ================= state =================
const G = 1900, JUMP = -990, SPRING = -1650, PW = 80, PH = 16, PR = 30;
let mode = 'normal', RG = R, JM = 1, MAG = 0, state = 'menu', P, plats, bees, items, parts, cam, maxY, best = ls.get('grin_best', 0), bananas, nextY, T = 0, shake = 0, keys = {}, mouseX = null, mouseT = 0, flash = 0, deadT = 0, floatTxt = [];
let lastMain = 'norm', curW = 0, banner = null, hazT = 3, RUN = null, rvT = 0;

// ================= sound =================
let AC = null, muted = ls.get('grin_mute', false);
function au() { if (muted) return null; if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, type, v, f2, delay) { const a = au(); if (!a) return; const t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(v || .2, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d); }
function noise(d, v, fq) { const a = au(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = fq || 1500; g.gain.value = v || .3; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(); }
const SFX = { hop: () => tone(260 + Math.random() * 40, .14, 'sine', .16, 520), spring: () => { tone(200, .35, 'triangle', .2, 1200); tone(400, .3, 'sine', .08, 1600, .05); }, crack: () => noise(.25, .3, 1200), nana: () => { tone(880, .08, 'triangle', .12); tone(1320, .12, 'triangle', .1, null, .07); }, stomp: () => { tone(500, .15, 'square', .08, 150); noise(.1, .2, 3000); }, hurt: () => { tone(300, .5, 'sawtooth', .12, 80); }, power: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .14, 'triangle', .12, null, i * .06)), fall: () => tone(700, 1.1, 'sine', .15, 90), cloud: () => tone(600, .2, 'sine', .1, 300),
  gum: () => { tone(180, .3, 'sine', .2, 900); tone(360, .25, 'triangle', .08, 1400, .04); }, goo: () => tone(160, .25, 'sine', .15, 90), warp: () => { tone(400, .3, 'sine', .12, 2000); tone(800, .25, 'triangle', .06, 3000, .08); },
  sink: () => noise(.3, .2, 500), boom: () => { noise(.5, .35, 700); tone(120, .5, 'sawtooth', .1, 40); }, warn: () => tone(880, .1, 'square', .05), world: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .12, null, i * .09)), gold: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .12, 'triangle', .12, null, i * .05)) };
$('snd').textContent = muted ? '🔇' : '🔊'; $('snd').onclick = () => { muted = !muted; ls.set('grin_mute', muted); $('snd').textContent = muted ? '🔇' : '🔊'; };

// ================= world generation =================
function diff() { return Math.min(1, -nextY / 26000); }
const PTYPES_RB = ['norm', 'move', 'cloud', 'gum', 'caramel', 'warp', 'sink', 'norm'];
function addRow() {
  const m = meters(nextY), wi = worldAt(m), w = WORLDS[wi].id, d = diff();
  let gap = (75 + d * 120) * (0.62 + RG() * 0.38); if (w === 'space') gap *= 1.2;
  // a caramel platform only bounces ~150px, so the next one must be within reach
  if (lastMain === 'caramel') gap = Math.min(gap, 125);
  nextY -= gap;
  const r = RG(); let type = 'norm';
  if (w === 'candy') { if (r < .2) type = 'gum'; else if (r < .34) type = 'caramel'; else if (r < .44 + d * .18) type = 'move'; }
  else if (w === 'space') { if (r < .1) type = 'warp'; else if (r < .3 + d * .2) type = 'move'; }
  else if (w === 'lava') { if (r < .4) type = 'sink'; else if (r < .52 + d * .15) type = 'move'; }
  else if (w === 'rainbow') type = PTYPES_RB[Math.floor(RG() * PTYPES_RB.length)];
  else { if (r < 0.08 + d * 0.28) type = 'move'; else if (r < 0.12 + d * 0.38 + (w === 'sky' ? .14 : 0) && -nextY > 1500) type = 'cloud'; }
  const p = { x: 20 + RG() * (W - 40 - PW), y: nextY, type, vx: type === 'move' ? (RG() < .5 ? -1 : 1) * (60 + d * 110 + RG() * 40) : 0, squash: 0, w: wi };
  plats.push(p); lastMain = type;
  const ir = RG(), deep = -nextY;
  if (type !== 'cloud' && type !== 'sink' && type !== 'warp' && ir < 0.06) p.spring = { x: 10 + RG() * (PW - 30), t: 0 };
  else if (ir < 0.08 && deep > 800) items.push({ k: 'prop', x: p.x + PW / 2, y: p.y - 28, p });
  else if (ir < 0.092 && deep > 2500) items.push({ k: 'rocket', x: p.x + PW / 2, y: p.y - 30, p });
  else if (ir < 0.102 && deep > 5000) items.push({ k: 'bubble', x: p.x + PW / 2, y: p.y - 30, p });
  else if (ir < 0.112 && deep > 4000) items.push({ k: 'double', x: p.x + PW / 2, y: p.y - 30, p });
  else if (ir < 0.122 && deep > 6000) items.push({ k: 'boots', x: p.x + PW / 2, y: p.y - 30, p });
  else if (ir < 0.13 && deep > 3000) items.push({ k: 'gold', x: p.x + PW / 2, y: p.y - 40, p: null });
  else if (ir < (w === 'rainbow' ? 0.6 : 0.43)) items.push({ k: 'nana', x: p.x + PW / 2, y: p.y - 34 - RG() * 40, p: RG() < .6 ? p : null });
  if (w !== 'space' && w !== 'lava' && RG() < 0.08 + d * 0.22 && deep > 400) plats.push({ x: 20 + RG() * (W - 40 - PW), y: nextY - gap * (0.3 + RG() * 0.4), type: 'break', vx: 0, squash: 0, w: wi });
  if (RG() < 0.03 + d * 0.07 && deep > 2200) {
    const y = nextY - gap * 0.5;
    let kind = 'bee', q = RG();
    if (w === 'sky') kind = q < .6 ? 'bird' : 'bee'; else if (w === 'candy') kind = q < .7 ? 'jelly' : 'bee'; else if (w === 'space') kind = 'ufo'; else if (w === 'lava') kind = 'ember';
    else if (w === 'rainbow') kind = ['bee', 'bird', 'jelly', 'ufo', 'ember'][Math.floor(q * 5)];
    const b = { kind, x: 60 + RG() * (W - 120), y, amp: 40 + RG() * 90, ph: RG() * 6, sp: 1.4 + RG() * 1.2 + d, alive: true, vy: 0, vx: (RG() < .5 ? -1 : 1) * (110 + d * 90) };
    if (kind === 'ember') b.sp *= 1.5;
    b.x0 = b.x; bees.push(b);
  }
}

// ================= admin grief / help (from the admin panel) =================
const GF = { heavy: 0, tiny: 0, wind: 0, wd: 1, blind: 0, rev: 0, ice: 0, dark: 0, drunk: 0, quake: 0, superj: 0, net: 0, mag: 0, msg: 0, txt: '', good: 0 };
function griefMsg(t, good) { GF.txt = t; GF.msg = 2.5; GF.good = good ? 1 : 0; }
function mkBee(y, sp) { const b = { kind: 'bee', x: 40 + R() * (W - 80), y, amp: 50 + R() * 90, ph: R() * 6, sp, alive: true, vy: 0 }; b.x0 = b.x; return b; }
window.addEventListener('gr-grief', e => { const d = e.detail || {}; if (d.g !== 'grin' || (state !== 'play' && state !== 'pause')) return;
  if (state === 'pause') { state = 'play'; $('pause').classList.remove('on'); }
  const k = d.kind, dur = Math.max(3, Math.min(60, +d.dur || 12));
  if (k === 'knock') { P.power = null; P.vy = 1100; P.vx = (R() < .5 ? -1 : 1) * 400; shake = 14; flash = .6; SFX.hurt(); griefMsg('💥 KNOCKED DOWN'); }
  else if (k === 'crumble') { for (const p of plats) if (!p.gone && p.y > cam - 40 && p.y < cam + H + 40) { if (p.type === 'cloud') { p.gone = true; p.puff = 1; } else { p.type = 'break'; p.gone = true; p.fall = 0; } burst(p.x + PW / 2, p.y, ['#8a5a32', '#b07a42'], 6, 200, 900, .8); } P.power = null; SFX.crack(); shake = 10; griefMsg('🪵 EVERYTHING CRUMBLED'); }
  else if (k === 'bees') { for (let i = 0; i < 6; i++) bees.push(mkBee(P.y - 120 - i * 70 + R() * 30, 2 + R() * 1.5)); griefMsg('🐝 BEE SWARM'); }
  else if (k === 'kill') { if (state === 'play') { P.revived = true; die(0, '☠️ ELIMINATED'); griefMsg('☠️ ELIMINATED'); } }
  else if (k === 'heavy') { GF.heavy = dur; griefMsg('🪨 HEAVY GRAVITY'); }
  else if (k === 'tiny') { GF.tiny = dur; griefMsg('🦗 TINY JUMPS'); }
  else if (k === 'wind') { GF.wind = dur; GF.wd = R() < .5 ? -1 : 1; griefMsg(GF.wd > 0 ? '🌬️ WIND →' : '🌬️ ← WIND'); }
  else if (k === 'blind') { GF.blind = dur; griefMsg('🙈 INVISIBLE PLATFORMS'); }
  else if (k === 'rev') { GF.rev = dur; griefMsg('🔄 CONTROLS REVERSED'); }
  else if (k === 'ice') { GF.ice = dur; griefMsg('🧊 ICY CONTROLS'); }
  else if (k === 'dark') { GF.dark = dur; griefMsg('🌑 LIGHTS OUT'); }
  else if (k === 'drunk') { GF.drunk = dur; griefMsg('🥴 DIZZY'); }
  else if (k === 'quake') { GF.quake = dur; shake = 12; griefMsg('🌋 EARTHQUAKE'); }
  else if (k === 'clouds') { for (const p of plats) if (!p.gone && p.y < cam + H + 40) { p.type = 'cloud'; p.spring = null; } griefMsg('☁️ ALL CLOUDS NOW'); }
  else if (k === 'strip') { P.power = null; P.shields = 0; GF.superj = 0; GF.net = 0; GF.mag = 0; P.dbl = 0; P.boots = 0; griefMsg('🫳 POWERS STOLEN'); }
  else if (k === 'drop') { if (state === 'play') { P.power = null; P.y = cam + H - 30; P.vy = 600; shake = 10; SFX.hurt(); griefMsg('⬇️ YEETED DOWN'); } }
  else if (k === 'megabees') { for (let i = 0; i < 16; i++) bees.push(mkBee(P.y - 80 - i * 45 + R() * 30, 2.5 + R() * 2)); griefMsg('🐝🐝 MEGA SWARM'); }
  else if (k === 'nanas0') { bananas = 0; griefMsg('🍌 BANANAS STOLEN'); }
  else if (k === 'rocket') { P.power = 'rocket'; P.powT = P.powMax = 5; SFX.power(); griefMsg('🚀 ROCKET BOOST', 1); }
  else if (k === 'shield') { P.shields += 3; griefMsg('🛡️ +3 SHIELDS', 1); }
  else if (k === 'nanas') { bananas += 100; float(P.x, P.y - 50, '+100 🍌', '#ffd23a'); griefMsg('🍌 +100 BANANAS', 1); }
  else if (k === 'superj') { GF.superj = dur; griefMsg('🦘 SUPER JUMPS', 1); }
  else if (k === 'net') { GF.net = dur; griefMsg('🪢 SAFETY NET', 1); }
  else if (k === 'mag') { GF.mag = dur; griefMsg('🧲 BANANA MAGNET', 1); }
  else if (k === 'calm') { GF.heavy = GF.tiny = GF.wind = GF.blind = GF.rev = GF.ice = GF.dark = GF.drunk = GF.quake = 0; for (const b of bees) if (b.alive) { b.alive = false; b.vy = -300; } griefMsg('😇 ALL GRIEFS CLEARED', 1); }
});
window.addEventListener('gr-grief', e => { const d = e.detail || {}; if (d.g !== 'grin' || d.kind !== 'revive') return;
  if (state === 'dying' || state === 'revive') { reviveNow(); griefMsg('💖 REVIVED', 1); }
});

// ================= run setup =================
function reset() {
  for (const k in GF) if (typeof GF[k] === 'number' && k !== 'wd') GF[k] = 0;
  RG = mode === 'daily' ? seeded(today() * 31 + 17) : mode === 'race' && window.RACE ? seeded(RACE.seed) : R;
  JM = 1 + lv('legs') * .04 + (perk('shaggy') ? .15 : 0); MAG = (lv('mag') ? 40 + lv('mag') * 40 : 0) + (perk('specs') ? 90 : 0) + (perk('robo') ? 70 : 0) + (perk('banana') ? 200 : 0);
  P = { x: W / 2, y: -40, vx: 0, vy: JUMP, sx: 1, sy: 1, rot: 0, power: null, powT: 0, hurt: false, shields: lv('shield') + (perk('pug') ? 1 : 0) + (perk('robo') ? 1 : 0), dbl: 0, boots: 0, bub: 0, revived: false };
  if (lv('start')) { P.power = 'rocket'; P.powT = P.powMax = [0, 1.5, 3, 4.5][lv('start')]; }
  else if (perk('party')) { P.power = 'prop'; P.powT = P.powMax = 2.5; }
  plats = [{ x: W / 2 - PW / 2, y: 0, type: 'norm', vx: 0, squash: 0, w: 0 }]; bees = []; items = []; parts = []; floatTxt = []; cam = -H + 140; maxY = 0; bananas = 0; nextY = 0; deadT = 0;
  for (let i = 0; i < 4; i++) plats.push({ x: 40 + i * 110, y: -60 - (i % 2) * 70, type: 'norm', vx: 0, squash: 0, w: 0 });
  nextY = -130; lastMain = 'norm'; while (nextY > cam - 200) addRow();
  curW = 0; banner = { t: mode === 'daily' ? '📅 DAILY CLIMB' : mode === 'race' ? '🏁 RACE TO ' + (window.RACE ? RACE.goal : 250) + 'm!' : 'WORLD 1 · ' + WORLDS[0].n.toUpperCase(), s: mode === 'daily' ? 'same course for everyone today' : mode === 'race' ? 'same course for everyone · falling just respawns you' : WORLDS[0].hint, l: 2.6 }; hazT = 3;
  RUN = { nanas: 0, stomps: 0, powers: 0, gum: 0, golden: 0, springs: 0, world: 0 };
}
// ================= effects =================
const LEAVES = ['#3f9a3a', '#5fbf4a', '#2f7a2f', '#8acf5a'];
function burst(x, y, cols, n, sp, g, life) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = R() * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * .3, g: g ?? 900, l: life || .7, L: life || .7, c: cols[i % cols.length], w: 3 + R() * 4, r: R() * 6, vr: (R() - .5) * 12, leaf: cols === LEAVES }); } }
function float(x, y, t, c) { floatTxt.push({ x, y, t, c: c || '#fff', l: 1 }); }
function trailFx() {
  const t = SV.trail; if (t === 'none' || state !== 'play' || R() > .55) return; const x = P.x + (R() - .5) * 18, y = P.y + PR * .6;
  if (t === 'leaves') { if (R() < .3) parts.push({ x, y, vx: (R() - .5) * 40, vy: 30, g: 80, l: .8, L: .8, c: LEAVES[Math.floor(R() * 4)], w: 6, r: R() * 6, vr: (R() - .5) * 8, leaf: true }); }
  else if (t === 'sparkle') parts.push({ x, y, vx: (R() - .5) * 30, vy: 20, g: 0, l: .6, L: .6, c: R() < .5 ? '#fff' : '#ffe98a', w: 3, r: 0, vr: 0, star: 1 });
  else if (t === 'bubbles') parts.push({ x, y, vx: (R() - .5) * 20, vy: -10, g: -40, l: 1, L: 1, c: 'rgba(150,220,255,.8)', w: 4 + R() * 6, r: 0, vr: 0, ring: 1 });
  else if (t === 'hearts') parts.push({ x, y, vx: (R() - .5) * 30, vy: 10, g: -30, l: .9, L: .9, c: '#ff5aa8', w: 12, r: 0, vr: 0, txt: '♥' });
  else if (t === 'fire') parts.push({ x, y, vx: (R() - .5) * 30, vy: 60, g: -200, l: .45, L: .45, c: ['#ffd23a', '#ff8a2a', '#ff3b1a'][Math.floor(R() * 3)], w: 6 + R() * 4, r: R() * 6, vr: 3 });
  else if (t === 'stars') parts.push({ x, y, vx: (R() - .5) * 40, vy: 20, g: 40, l: .8, L: .8, c: '#fff6a8', w: 12, r: 0, vr: 0, txt: '★' });
  else if (t === 'rainbowt') parts.push({ x, y, vx: 0, vy: 40, g: 0, l: .7, L: .7, c: 'hsl(' + (T * 400 % 360) + ',90%,60%)', w: 10, r: 0, vr: 0 });
}

// ================= input & menus =================
addEventListener('keydown', e => { keys[e.code] = true; if ((e.code === 'Space' || e.code === 'Enter') && (state === 'menu' || state === 'over') && !anyPanel()) { e.preventDefault(); start(); } if ((e.code === 'KeyP' || e.code === 'Escape') && (state === 'play' || state === 'pause') && mode !== 'race') togglePause(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mouseX = (e.clientX - r.left) / r.width * W; mouseT = 1.5; });
cv.addEventListener('mouseleave', () => { mouseX = null; });
const PANELS = ['shop', 'pass', 'daily', 'revive', 'race'];
const anyPanel = () => PANELS.some(p => $(p).classList.contains('on'));
let shopTab = 'c', shopFrom = 'menu';
function showOnly(id) { ['menu', 'over', 'pause', 'shop', 'pass', 'daily', 'revive', 'race'].forEach(k => $(k).classList.toggle('on', k === id)); }
function openShop(from) { shopFrom = from; showOnly('shop'); renderShop(); }
function coinsUI() { ['mCoins', 'sCoins'].forEach(i => $(i).textContent = '🪙 ' + Math.floor(SV.coins).toLocaleString()); menuFace(); xpBar($('mXp')); renderMs($('mMs')); }
function renderShop() { coinsUI(); ['C', 'U', 'T'].forEach(t => $('tab' + t).className = shopTab === t.toLowerCase() ? 'on' : ''); const g = $('sGrid'), tier = tierOf(SV.s2.xp);
  if (shopTab === 'c') { if (checkChal().length) saveSV(); let hNew = 0, hCh = 0; g.innerHTML = SKINS.map(k => { const own = SV.own[k.id], eq = SV.skin === k.id, lock = !own && ((k.pass && !k.c) || k.ch);
    let hd = ''; if (k.nw && !k.ch && !hNew++) hd = '<div class="shd">✨ New skins</div>'; if (k.ch && !hCh++) hd = '<div class="shd">🏅 Challenge skins <span>· free, earned by playing</span></div>';
    const v = k.ch ? Math.min(k.ch.n, chalVal(k.ch.k)) : 0, prog = k.ch && !own ? '<div class="cp"><i style="width:' + (v / k.ch.n * 100) + '%"></i></div><div class="cpt">' + v.toLocaleString() + ' / ' + k.ch.n.toLocaleString() + '</div>' : '';
    const lbl = eq ? 'Equipped' : own ? 'Equip' : k.ch ? '🔒 Locked' : k.pass && !k.c ? '🎟️ Tier ' + k.pass : '🪙 ' + k.c.toLocaleString();
    return hd + '<div class="it' + (eq ? ' eq' : '') + (k.ch ? ' chl' : '') + '"><canvas width="128" height="128" data-face="' + k.id + '" style="width:64px;height:64px"></canvas><b>' + k.n + '</b>' + (k.ch ? '<div class="ct">' + k.ch.t + '</div>' + prog : '') + '<div class="d">' + k.d + '</div><button data-s="' + k.id + '"' + (eq || lock || (!own && SV.coins < k.c) ? ' disabled' : '') + '>' + lbl + '</button></div>'; }).join(''); }
  else if (shopTab === 't') g.innerHTML = TRAILS.map(t => { const own = SV.trails[t.id], eq = SV.trail === t.id, lock = !own && !t.c;
    return '<div class="it' + (eq ? ' eq' : '') + '"><div style="font-size:40px">' + t.ic + '</div><b>' + t.n + '</b><div class="d">' + (t.pass ? 'Season Pass tier ' + t.pass : 'Free') + '</div><button data-t="' + t.id + '"' + (eq || lock || (!own && SV.coins < t.c) ? ' disabled' : '') + '>' + (eq ? 'Equipped' : own ? 'Equip' : lock ? '🎟️ Tier ' + t.pass : '🪙 ' + t.c.toLocaleString()) + '</button></div>'; }).join('');
  else g.innerHTML = UPS.map(u => { const l = SV.up[u.id] || 0, max = l >= u.c.length, cost = u.c[l]; return '<div class="it up"><div class="ic">' + u.ic + '</div><div class="tx"><b>' + u.n + '</b> <span class="pips">' + '●'.repeat(l) + '○'.repeat(u.c.length - l) + '</span><div class="d">' + u.d(max ? l : l + 1) + (max ? '' : l ? ' (now: ' + u.d(l) + ')' : '') + '</div></div><button data-u="' + u.id + '"' + (max || SV.coins < cost ? ' disabled' : '') + '>' + (max ? 'MAX' : '🪙 ' + cost.toLocaleString()) + '</button></div>'; }).join('');
  g.querySelectorAll('canvas[data-face]').forEach(c => faceInto(c, c.dataset.face));
  g.querySelectorAll('button[data-s]').forEach(b => b.onclick = () => { const k = SKINS.find(x => x.id === b.dataset.s); if (!SV.own[k.id]) { if (!k.c || SV.coins < k.c) return; SV.coins -= k.c; SV.own[k.id] = 1; SFX.power(); } SV.skin = k.id; saveSV(); renderShop(); });
  g.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => { const t = TRAILS.find(x => x.id === b.dataset.t); if (!SV.trails[t.id]) { if (!t.c || SV.coins < t.c) return; SV.coins -= t.c; SV.trails[t.id] = 1; SFX.power(); } SV.trail = t.id; saveSV(); renderShop(); });
  g.querySelectorAll('button[data-u]').forEach(b => b.onclick = () => { const u = UPS.find(x => x.id === b.dataset.u), l = SV.up[u.id] || 0, cost = u.c[l]; if (cost == null || SV.coins < cost) return; SV.coins -= cost; SV.up[u.id] = l + 1; saveSV(); SFX.power(); renderShop(); }); }
$('shopBtn1').onclick = () => openShop('menu'); $('shopBtn2').onclick = () => openShop('over'); $('shopBack').onclick = () => { showOnly(shopFrom); coinsUI(); };
$('tabC').onclick = () => { shopTab = 'c'; renderShop(); }; $('tabU').onclick = () => { shopTab = 'u'; renderShop(); }; $('tabT').onclick = () => { shopTab = 't'; renderShop(); };
$('passBtn').onclick = () => { showOnly('pass'); renderPass(); }; $('passBack').onclick = () => { showOnly('menu'); coinsUI(); };
$('dailyBtn').onclick = () => { showOnly('daily'); const db = ls.get('grin_daily', {}); $('dBest').textContent = db.day === today() ? 'Your best today: ' + db.h + 'm' : 'You haven\'t climbed today yet'; leaderboard($('lbD'), 0, 'lb/grin_daily/' + today(), '📅 Today\'s top climbers'); };
$('dBack').onclick = () => { showOnly('menu'); }; $('dPlay').onclick = () => { mode = 'daily'; start(); };
$('playBtn').onclick = () => { mode = 'normal'; start(); }; window.__grinAgainMode = () => mode; $('againBtn').onclick = () => { if (mode === 'race') mode = 'normal'; start(); }; $('resBtn').onclick = togglePause;
$('quitBtn').onclick = () => { if (mode === 'race' && window.RACE) { RACE.quit(); return; } if (state === 'pause') { state = 'play'; $('pause').classList.remove('on'); P.revived = true; gameOver(); } };
function togglePause() { if (state === 'play') { state = 'pause'; $('pause').classList.add('on'); } else if (state === 'pause') { state = 'play'; $('pause').classList.remove('on'); } }
function start() { if ($('shop').classList.contains('on') || $('pass').classList.contains('on')) return; au(); reset(); state = 'play'; showOnly(null); }

// ================= secret admin cheats (only on a computer logged into the admin panel) =================
const CH = { god: false, fly: false, mag: false }; let chOK = false;
(async () => { try { const c0 = localStorage.getItem('gr_admin_code'); if (!c0) return; const c = String(c0).toLowerCase().replace(/[\s\-_.]/g, ''); const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chk:' + c)); chOK = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === '67c178791bf71890fdb31592dab6aee513c1a41abe22ab30c6873b03fbf13d08'; } catch (e) {} if (chOK) cheatsOn(); })();
function cheatsOn() {
  addEventListener('keydown', e => { if (e.code === 'Backquote') { e.preventDefault(); const p = $('cheatP'); p.style.display = p.style.display === 'none' ? 'flex' : 'none'; } }, true);
  ['god', 'fly', 'mag'].forEach(k => { const el = $('ch' + k[0].toUpperCase() + k.slice(1)); el.onchange = () => { CH[k] = el.checked; el.blur(); }; });
  $('chRocket').onclick = e => { e.target.blur(); if (state === 'play') { P.power = 'rocket'; P.powT = P.powMax = 4; SFX.power(); } };
  $('chCoins').onclick = e => { e.target.blur(); const v = +prompt('How many coins?', '10000'); if (v > 0) { SV.coins += v; saveSV(); coinsUI(); if ($('shop').classList.contains('on')) renderShop(); } };
  $('chUnlock').onclick = e => { e.target.blur(); SKINS.forEach(k => SV.own[k.id] = 1); TRAILS.forEach(t => SV.trails[t.id] = 1); UPS.forEach(u => SV.up[u.id] = u.c.length); saveSV(); coinsUI(); if ($('shop').classList.contains('on')) renderShop(); alert('Everything unlocked and maxed.'); };
  let FBU = null, ME = null; let plist = [], pick = null;
  const ACTS = [['steal', '💰 Steal coins'], ['knock', '💥 Knock down'], ['crumble', '🪵 Crumble'], ['bees', '🐝 Bees'], ['heavy', '🪨 Heavy'], ['tiny', '🦗 Tiny jumps'], ['wind', '🌬️ Wind'], ['blind', '🙈 No platforms'], ['kill', '☠️ Kill'],
    ['t:reverse', '🔄 Reverse keys'], ['t:dropinput', '🙈 Ignore keys'], ['t:slowmo', '🐌 Slow-mo'], ['t:flashlight', '🔦 Flashlight'], ['t:shake', '🫨 Shake'], ['t:flip', '🙃 Flip screen'], ['t:grinpop', '😁 Grin pop'], ['t:dogblock', '🐶 Dog block'], ['t:pugblock', '🐶 Pug block'], ['s:pug', '😱 Pug scare'], ['t:meltdown', '☢️ MELTDOWN']];
  async function loadP() { FBU = window.GR && GR.FB; ME = window.GR && GR.id; if (!FBU) { $('chList').textContent = 'Offline'; return; } try { const u = await (await fetch(FBU + '/u.json')).json() || {}; const now = Date.now();
      plist = Object.keys(u).filter(id => id !== ME && u[id] && u[id].online && typeof u[id].last === 'number' && now - u[id].last < 90000).sort((x, y) => u[y].last - u[x].last).map(id => ({ id, n: u[id].name || 'Guest', f: u[id].file, c: (u[id].wal && u[id].wal.grin) || 0, k: (u[id].fp || id) + '|' + (u[id].name || '') })).filter((x, i, A) => A.findIndex(y => y.k === x.k) === i);
      if (pick && !plist.some(x => x.id === pick)) pick = null;
      $('chList').innerHTML = plist.length ? plist.map(x => '<div data-id="' + x.id + '" style="cursor:pointer;padding:3px 6px;border-radius:6px;background:' + (pick === x.id ? '#ffd23a;color:#2a1c00' : 'rgba(255,255,255,.08)') + '">' + (x.f === 'grin.html' ? '🐵 ' : '') + x.n.replace(/[<>&]/g, '') + ' <span style="float:right">🪙' + Math.floor(x.c) + '</span></div>').join('') : '<i>Nobody else online</i>';
      $('chList').querySelectorAll('[data-id]').forEach(d => d.onclick = () => { pick = pick === d.dataset.id ? null : d.dataset.id; loadP(); });
    } catch (e) { $('chList').textContent = 'Could not load'; } }
  function cmd(id, c) { return fetch(FBU + '/cmd/' + id + '.json', { method: 'POST', body: JSON.stringify(Object.assign({ t: { '.sv': 'timestamp' } }, c)) }).catch(() => {}); }
  $('chActs').innerHTML = ACTS.map(a => '<button class="sbtn" data-a="' + a[0] + '" style="padding:4px;font-size:11px">' + a[1] + '</button>').join('');
  $('chActs').querySelectorAll('button').forEach(b => b.onclick = () => { b.blur(); const a = b.dataset.a, tg = pick ? plist.filter(x => x.id === pick) : plist; if (!tg.length) return;
    if (a === 'steal') { let got = 0; tg.forEach(x => { if (x.c > 0) { got += Math.floor(x.c); cmd(x.id, { k: 'money', g: 'grin', op: 'take', v: Math.floor(x.c) }); } }); SV.coins += got; saveSV(); coinsUI(); float(P ? P.x : W / 2, P ? P.y - 60 : H / 2, '+' + got + ' 🪙 stolen', '#ffd23a'); setTimeout(loadP, 1500); return; }
    tg.forEach(x => { if (a.startsWith('t:')) cmd(x.id, { k: 'troll', kind: a.slice(2), dur: a === 't:meltdown' ? 45 : 12 }); else if (a.startsWith('s:')) cmd(x.id, { k: 'scare', kind: a.slice(2), delay: 0 }); else cmd(x.id, { k: 'grief', g: 'grin', kind: a, dur: 12 }); });
    b.textContent = '✓ sent'; setTimeout(() => { b.textContent = ACTS.find(z => z[0] === a)[1]; }, 900); });
  $('chRef').onclick = loadP;
  addEventListener('keydown', e => { if (e.code === 'Backquote' && $('cheatP').style.display !== 'none') loadP(); }, true);
}

// ================= dying / second chance =================
function die(dx, why) {
  if (state !== 'play') return;
  P.hurt = true; P.power = null; P.vy = Math.max(P.vy, 200); P.vx = dx > 0 ? 200 : dx < 0 ? -200 : 0; SFX.hurt(); flash = 1; shake = 12; burst(P.x, P.y, ['#ffd23a', '#fff'], 16, 260, 400, .6);
  if (why) float(P.x, P.y - 50, why, '#ff5a5a');
  offerRevive();
}
const reviveCost = () => 50 + Math.floor(meters(-maxY) / 2);
function offerRevive() {
  if (mode === 'race') { if (window.RACE) RACE.respawn(); return; }
  const free = perk('ghost');
  if (P.revived || mode === 'daily' || CH.god || (!free && SV.coins < reviveCost())) { state = 'dying'; return; }
  state = 'revive'; rvT = 4; $('rvYes').textContent = free ? '👻 FREE · KEEP CLIMBING' : '🪙 ' + reviveCost() + ' · KEEP CLIMBING'; $('rvT').textContent = '4'; $('revive').classList.add('on');
}
function reviveNow(paid) {
  if (paid && !perk('ghost')) { reloadSV(); if (SV.coins < reviveCost()) return; SV.coins -= reviveCost(); saveSV(); }
  $('revive').classList.remove('on'); state = 'play'; P.hurt = false; P.revived = true; deadT = 0; P.rot = 0;
  P.y = Math.min(P.y, cam + H - 100); P.vx = 0; P.power = 'rocket'; P.powT = P.powMax = 2.2; P.bub = 3; SFX.power(); float(P.x, P.y - 60, '💖 SECOND CHANCE', '#ff8ad0');
  for (const b of bees) if (b.alive && Math.abs(b.y - P.y) < 300 && (b.kind === 'meteor' || b.kind === 'fire')) b.alive = false;
}
$('rvYes').onclick = () => reviveNow(true); $('rvNo').onclick = () => { $('revive').classList.remove('on'); state = 'dying'; };

// ================= update =================
function hazards(dt, wi) {
  const w = WORLDS[wi].id; if (!(w === 'space' || w === 'lava' || w === 'rainbow') || state !== 'play') return;
  hazT -= dt; if (hazT > 0) return;
  const d = Math.min(1, maxY / 60000);
  if (w === 'space' || (w === 'rainbow' && R() < .5)) { bees.push({ kind: 'meteor', x: 30 + R() * (W - 60), y: cam - 50, vx: (R() - .5) * 140, vy: 560 + d * 200, warn: .9, alive: true }); hazT = (w === 'rainbow' ? 4 : 2.6) + R() * 2.5 - d; }
  else { bees.push({ kind: 'fire', x: 30 + R() * (W - 60), y: cam + H + 50, vx: 0, vy: -(760 + R() * 220), warn: .9, alive: true }); hazT = (w === 'rainbow' ? 4 : 2.3) + R() * 2.2 - d; }
  SFX.warn();
}
function hit(b, dx, dy) {
  const deadly = b.kind === 'meteor' || b.kind === 'fire';
  if (P.power || P.bub > 0) { b.alive = false; b.vy = -400; SFX.stomp(); RUN.stomps++; burst(b.x, b.y, ['#ffd23a', '#fff'], 10, 200, 400, .5); return; }
  if (b.kind === 'fire' && perk('lava')) { b.alive = false; float(P.x, P.y - 40, '🔥 IMMUNE', '#ff8a2a'); return; }
  if (!deadly && P.vy > 0 && dy < -10) { b.alive = false; b.vy = -200; P.vy = JUMP * JM * (perk('ninja') ? 1.6 : 1.1); P.sx = 1.25; P.sy = .76; SFX.stomp(); RUN.stomps++; burst(b.x, b.yb || b.y, ['#ffd23a', '#222'], 12, 220, 600, .7); float(b.x, (b.yb || b.y) - 20, 'STOMP!', '#ffd23a'); shake = 6; return; }
  if (CH.god) { b.alive = false; b.vy = -300; if (!deadly) P.vy = JUMP * JM; SFX.stomp(); return; }
  if (P.shields > 0) { P.shields--; b.alive = false; b.vy = -300; if (!deadly) P.vy = JUMP * JM; SFX.stomp(); shake = 8; burst(P.x, P.y, ['#7ad8ff', '#fff'], 18, 260, 300, .6); float(P.x, P.y - 50, '🛡️ SHIELD!', '#7ad8ff'); return; }
  die(dx, b.kind === 'meteor' ? '☄️ METEOR!' : b.kind === 'fire' ? '🔥 BURNED!' : null);
}
function update(dt) {
  for (const k in GF) if (typeof GF[k] === 'number' && k !== 'wd') GF[k] = Math.max(0, GF[k] - dt);
  T += dt;
  if (state === 'revive') { rvT -= dt; $('rvT').textContent = Math.max(0, Math.ceil(rvT)); if (rvT <= 0) { $('revive').classList.remove('on'); state = 'dying'; } return; }
  if (state === 'play' || state === 'dying') {
    const wi = worldAt(meters(P.y)), space = WORLDS[wi].id === 'space';
    // world change banner
    const topW = worldAt(meters(-maxY));
    if (topW > curW && state === 'play') { curW = topW; RUN.world = Math.max(RUN.world, curW); banner = { t: 'WORLD ' + (curW + 1) + ' · ' + WORLDS[curW].n.toUpperCase(), s: WORLDS[curW].hint, l: 3 }; SFX.world(); burst(P.x, P.y, ['#ffd23a', '#fff', '#ff5aa8', '#5ad0ff'], 40, 400, 300, 1.2); }
    let want = 0; if (keys.ArrowLeft || keys.KeyA) want -= 1; if (keys.ArrowRight || keys.KeyD) want += 1;
    mouseT -= dt; if (!want && mouseX != null && mouseT > 0 && state === 'play') { let dx = mouseX - P.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; want = Math.max(-1, Math.min(1, dx / 60)); }
    if (GF.rev > 0) want = -want; if (GF.drunk > 0) want += Math.sin(T * 2.3) * .9;
    if (state === 'play') P.vx += (want * 430 - P.vx) * Math.min(1, dt * (GF.ice > 0 ? 1.2 : (want ? 9 : 6)));
    if (P.dbl > 0) P.dbl -= dt; if (P.boots > 0) P.boots -= dt; if (P.bub > 0) P.bub -= dt;
    const gm = (space ? (perk('astro') ? .58 : .7) : 1) * (GF.heavy > 0 ? 1.9 : 1);
    if (P.power) { P.powT -= dt; P.vy = P.power === 'rocket' ? -1350 : -720; if (P.powT <= 0) { P.power = null; P.vy = -400; } if (P.power === 'rocket' && R() < .8) burst(P.x + (R() - .5) * 10, P.y + 44, ['#ffb24a', '#ff6a2a', '#ffe08a'], 2, 120, -200, .4); }
    else if (CH.fly && (keys.ArrowUp || keys.KeyW)) P.vy = Math.max(P.vy - 4000 * dt, -800);
    else P.vy += G * gm * dt;
    if (GF.wind > 0 && state === 'play') P.x += GF.wd * 260 * dt;
    if (GF.quake > 0) for (const p of plats) { if (!p.qv) p.qv = (R() < .5 ? -1 : 1) * (80 + R() * 120); p.x += p.qv * dt; if (p.x < 0) { p.x = 0; p.qv = Math.abs(p.qv); } if (p.x > W - PW) { p.x = W - PW; p.qv = -Math.abs(p.qv); } }
    const oy = P.y; P.x += P.vx * dt; P.y += P.vy * dt;
    if (P.x < -PR) P.x += W + PR * 2; if (P.x > W + PR) P.x -= W + PR * 2;
    if (state === 'play') trailFx();
    // landing
    if (P.vy > 0 && state === 'play') {
      for (const p of plats) { if (p.gone) continue; const foot = P.y + PR * 0.9, ofoot = oy + PR * 0.9;
        if (ofoot <= p.y + 2 && foot >= p.y && P.x > p.x - 14 && P.x < p.x + PW + 14) {
          if (p.type === 'break') { p.gone = true; p.fall = 0; SFX.crack(); burst(p.x + PW / 2, p.y, ['#8a5a32', '#b07a42', '#5a3a1a'], 14, 220, 900, 1); continue; }
          const jm = JM * (GF.tiny > 0 ? .6 : 1) * (GF.superj > 0 ? 1.45 : 1);
          if ((p.spring && P.x > p.x + p.spring.x - 8 && P.x < p.x + p.spring.x + 28) || P.boots > 0) { P.vy = SPRING * JM * (perk('explorer') ? 1.15 : 1); if (p.spring) p.spring.t = 1; SFX.spring(); float(P.x, P.y - 40, 'BOING!', '#ffd23a'); RUN.springs++; }
          else if (p.type === 'gum') { P.vy = JUMP * jm * (perk('candy') ? 1.58 : 1.38); SFX.gum(); RUN.gum++; burst(P.x, p.y, ['#ff7ac8', '#ffc0e4'], 10, 160, 400, .5); }
          else if (p.type === 'caramel') { P.vy = JUMP * jm * .76; P.vx *= .3; SFX.goo(); burst(P.x, p.y, ['#a06a2a', '#d09a4a'], 6, 80, 600, .5); }
          else { P.vy = JUMP * jm; SFX.hop(); }
          P.y = p.y - PR * 0.9; P.sx = 1.28; P.sy = 0.74; p.squash = 1; burst(P.x, p.y, ['rgba(255,255,255,.8)'], 5, 90, 200, .35);
          if (p.type === 'cloud') { p.gone = true; p.puff = 1; SFX.cloud(); burst(p.x + PW / 2, p.y, ['#ffffff', '#e8f4ff'], 12, 160, -50, .8); }
          if (p.type === 'sink' && !p.sinking) { p.sinking = 1; SFX.sink(); }
          if (p.type === 'warp') { SFX.warp(); burst(P.x, P.y, ['#fff6a8', '#9a7aff', '#fff'], 24, 300, 0, .7); P.y -= 260; P.vy = JUMP * .7; float(P.x, P.y - 40, '⭐ WARP!', '#fff6a8'); p.type = 'norm'; }
          break; } } }
    // enemies & hazards
    hazards(dt, wi);
    for (const b of bees) {
      if (!b.alive) { b.vy = (b.vy || 0) + G * dt; b.y += b.vy * dt; b.rot = (b.rot || 0) + dt * 10; continue; }
      if (b.kind === 'meteor' || b.kind === 'fire') { if (b.warn > 0) { b.warn -= dt; if (b.kind === 'meteor') b.y = cam - 50; else b.y = cam + H + 50; continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.yb = b.y; if (R() < .9) burst(b.x, b.y + (b.kind === 'fire' ? 20 : -20), b.kind === 'fire' ? ['#ffd23a', '#ff6a2a'] : ['#ffb24a', '#aaa'], 1, 60, 0, .4); }
      else if (b.kind === 'bird') { b.x += b.vx * dt; if (b.x < -40) b.x = W + 40; if (b.x > W + 40) b.x = -40; b.yb = b.y + Math.sin(T * 5 + b.ph) * 8; }
      else if (b.kind === 'jelly') { b.x = b.x0; b.yb = b.y - Math.abs(Math.sin(T * b.sp + b.ph)) * 70; }
      else if (b.kind === 'ufo') { if (Math.abs(P.y - b.y) < 420) b.x += Math.sign(P.x - b.x) * Math.min(Math.abs(P.x - b.x), 55 * dt); b.yb = b.y + Math.sin(T * 3 + b.ph) * 10; }
      else { b.x = b.x0 + Math.sin(T * b.sp + b.ph) * b.amp; b.yb = b.y + Math.sin(T * 6 + b.ph) * 5; }
      if (state !== 'play') continue;
      const dx = P.x - b.x, dy = P.y - b.yb, rr = b.kind === 'meteor' || b.kind === 'fire' ? PR + 12 : PR + 16;
      if (dx * dx + dy * dy < rr * rr) hit(b, dx, dy);
    }
    // items
    for (const it of items) { if (it.got) continue; if (it.p) { it.x += it.p.vx * dt; if (it.p.sinking) it.y = it.p.y - 34; if (it.p.gone && it.k !== 'nana') it.got = true; }
      if ((MAG || CH.mag || GF.mag > 0) && (it.k === 'nana' || it.k === 'gold') && state === 'play' && Math.hypot(P.x - it.x, P.y - it.y) < (CH.mag || GF.mag > 0 ? 2000 : MAG)) { it.p = null; it.x += (P.x - it.x) * Math.min(1, dt * 9); it.y += (P.y - it.y) * Math.min(1, dt * 9); }
      if (state === 'play' && Math.hypot(P.x - it.x, P.y - it.y) < PR + 16) { it.got = true;
        const mul = (P.dbl > 0 ? 2 : 1) * (WORLDS[wi].id === 'rainbow' ? 2 : 1) * (perk('rainbow') ? 2 : 1);
        if (it.k === 'nana') { bananas += mul; RUN.nanas += mul; SFX.nana(); float(it.x, it.y - 10, '+' + mul + ' 🍌', '#ffd23a'); burst(it.x, it.y, ['#ffd23a', '#fff7a8'], 8, 140, 200, .5); }
        else if (it.k === 'gold') { const gm2 = perk('pirate') ? 2 : 1; bananas += 10 * mul * gm2; RUN.nanas += 10 * mul * gm2; RUN.golden++; SFX.gold(); float(it.x, it.y - 10, '+' + (10 * mul * gm2) + ' 🍌 GOLDEN!', '#ffe14a'); burst(it.x, it.y, ['#ffe14a', '#fff', '#ffb000'], 24, 260, 200, .8); }
        else if (it.k === 'bubble') { P.bub = 6 * powM(); RUN.powers++; SFX.power(); float(it.x, it.y - 20, 'BUBBLE SHIELD!', '#7ad8ff'); }
        else if (it.k === 'double') { P.dbl = 10 * powM(); RUN.powers++; SFX.power(); float(it.x, it.y - 20, '2X BANANAS!', '#ffd23a'); }
        else if (it.k === 'boots') { P.boots = 5 * powM(); RUN.powers++; SFX.power(); float(it.x, it.y - 20, 'SPRING BOOTS!', '#ff8a5a'); }
        else { P.power = it.k; P.powT = (it.k === 'rocket' ? 2.4 : 3.2) * powM(); P.powMax = P.powT; RUN.powers++; SFX.power(); float(it.x, it.y - 20, it.k === 'rocket' ? 'BANANA ROCKET!' : 'LEAF COPTER!', '#7affb0'); } } }
    // platforms
    for (const p of plats) {
      if (p.type === 'move' && !p.gone) { p.x += p.vx * dt; if (p.x < 6 || p.x > W - PW - 6) { p.vx *= -1; p.x = Math.max(6, Math.min(W - PW - 6, p.x)); } }
      if (p.gone && p.type === 'break') { p.fall += dt; p.y += 420 * dt * (1 + p.fall * 3); }
      if (p.sinking && !p.gone) { p.sinking += dt * (perk('frosty') ? .6 : 1); p.y += 90 * dt * p.sinking; if (p.sinking > 1.4) { p.gone = true; p.type = 'break'; p.fall = 0; } }
      p.squash = Math.max(0, p.squash - dt * 5); if (p.spring) p.spring.t = Math.max(0, p.spring.t - dt * 3); if (p.puff) p.puff = Math.max(0, p.puff - dt * 3); }
    // camera + score
    const target = P.y - H * 0.42; if (target < cam) cam += (target - cam) * Math.min(1, dt * 10);
    maxY = Math.max(maxY, -P.y); while (nextY > cam - 300) addRow();
    if (mode === 'race' && window.RACE) RACE.tick(dt);
    plats = plats.filter(p => p.y < cam + H + 120); items = items.filter(i => !i.got && i.y < cam + H + 80);
    bees = bees.filter(b => b.y < cam + H + 220 && !(b.kind === 'fire' && b.y < cam - 200));
    P.sx += (1 - P.sx) * Math.min(1, dt * 10); P.sy += (1 - P.sy) * Math.min(1, dt * 10); P.rot = P.hurt ? P.rot + dt * 9 : P.vx * 0.0007;
    if (P.vy < 0 && !P.power) { P.sy = Math.max(P.sy, 1 + Math.min(.12, -P.vy / 9000)); }
    if ((CH.god || GF.net > 0) && state === 'play' && P.y > cam + H - 40) { P.y = cam + H - 40; P.vy = SPRING * 1.1; SFX.spring(); }
    if (P.y > cam + H + 60) {
      if (state === 'play') { SFX.fall(); P.hurt = true; offerRevive(); if (state === 'revive' || mode === 'race') return; }
      deadT += dt; cam += (P.y - H * 0.6 - cam) * Math.min(1, dt * 4); if (deadT > 0.9) gameOver();
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.l -= dt; if (q.l <= 0) { parts.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.vx *= 1 - dt * 1.5; }
  for (let i = floatTxt.length - 1; i >= 0; i--) { const f = floatTxt[i]; f.l -= dt * .9; f.y -= 40 * dt; if (f.l <= 0) floatTxt.splice(i, 1); }
  if (banner) { banner.l -= dt; if (banner.l <= 0) banner = null; }
  shake = Math.max(0, shake - dt * 40); flash = Math.max(0, flash - dt * 2);
}

// ================= game over =================
function gameOver() {
  state = 'over'; const h = meters(-maxY), daily = mode === 'daily';
  let nb = false;
  if (!daily) { nb = h > best; if (nb) { best = h; ls.set('grin_best', best); } }
  else { const db = ls.get('grin_daily', {}); if (db.day !== today() || h > db.h) { nb = db.day === today(); ls.set('grin_daily', { day: today(), h }); } }
  $('oH').innerHTML = h + '<small>m</small>'; $('oB').textContent = '🍌 ' + bananas + ' bananas · ' + WORLDS[worldAt(h)].n;
  $('oNew').innerHTML = nb ? '<div class="nb">NEW BEST!</div>' : '<div class="keys">' + (daily ? 'Daily best: ' + ls.get('grin_daily', {}).h + 'm' : 'Best: ' + best + 'm') + '</div>';
  reloadSV();
  const earn = Math.round((bananas * (perk('lady') ? 2 : 1) + Math.floor(h / 10)) * (1 + lv('cash') * .1) * (perk('gold') ? 1.5 : 1) * (perk('king') ? 1.3 : 1) * (perk('cool') ? 1.05 : 1)) + (perk('buzz') ? RUN.stomps * 5 : 0);
  SV.coins += earn;
  // lifetime stats for challenge skins (race mode never reaches here)
  SV.st = SV.st || {}; SV.st.stomps = (SV.st.stomps || 0) + RUN.stomps; SV.st.nanas = (SV.st.nanas || 0) + RUN.nanas; SV.st.top = Math.max(SV.st.top || 0, h);
  if (daily && SV.st.dLast !== today()) { SV.st.dLast = today(); SV.st.days = (SV.st.days || 0) + 1; }
  // missions
  const L = missions(), runV = { height: h, nanas: RUN.nanas, stomps: RUN.stomps, world: worldAt(h), powers: RUN.powers, gum: RUN.gum, daily: daily ? 1 : 0, runs: 1, golden: RUN.golden, springs: RUN.springs };
  let msDone = [], msXp = 0;
  for (const m of L) { if (m.done) continue; const d = MPOOL.find(x => x.id === m.id); const v = runV[d.k] || 0;
    m.p = d.run ? Math.max(m.p, v) : m.p + v;
    if (m.p >= m.n) { m.done = 1; SV.coins += 200 + (SV.skin === 'flower' ? 100 : 0); msXp += 150; msDone.push(d.t(m.n)); } }
  // season xp
  const xp = Math.round(h + RUN.nanas * 2 + RUN.stomps * 15 + worldAt(h) * 60 + msXp) * (daily ? 1.5 : 1) * (perk('champ') ? 1.15 : 1) | 0;
  const t0 = tierOf(SV.s2.xp); SV.s2.xp += xp; const rew = grantTiers(), t1 = tierOf(SV.s2.xp);
  saveSV(); coinsUI();
  $('oCoins').innerHTML = '+' + earn.toLocaleString() + ' 🪙 <span style="color:#9fc0a6;font-size:14px">(' + Math.floor(SV.coins).toLocaleString() + ' total)</span>';
  xpBar($('oXp'));
  $('oRew').innerHTML = '<div class="keys">+' + xp + ' Season XP' + (t1 > t0 ? ' · <b style="background:#ff5aa8">TIER ' + t1 + '!</b>' : '') + '</div>' +
    (msDone.length ? '<div class="rew">🎯 Mission done: ' + msDone.join(' · ') + ' (+🪙' + 200 * msDone.length + ')</div>' : '') +
    (rew.length ? '<div class="rew">🎟️ Unlocked: ' + rew.join(' · ') + '</div>' : '');
  showOnly('over');
  if (daily) leaderboard($('lb2'), h, 'lb/grin_daily/' + today(), '📅 Today\'s top climbers'); else leaderboard($('lb2'), h);
}

// ================= drawing =================
const lerpC = (a, b, t) => { const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16)); return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')'; };
function skyAt(m) {
  const wi = worldAt(m), a = WORLDS[wi], b = WORLDS[wi + 1];
  if (a.id === 'rainbow') { const hh = T * 20 % 360; return ['hsl(' + hh + ',45%,30%)', 'hsl(' + ((hh + 80) % 360) + ',45%,22%)']; }
  if (!b) return ['#' + a.sky[0], '#' + a.sky[1]];
  const t = Math.max(0, Math.min(1, (m - (b.m - 50)) / 50));
  return [lerpC(a.sky[0], b.sky[0], t), lerpC(a.sky[1], b.sky[1], t)];
}
function drawAcc(acc, s) {
  const u = s / 100; cx.save();
  if (acc === 'shades') { cx.fillStyle = '#111'; cx.beginPath(); cx.roundRect(-44 * u, -40 * u, 38 * u, 20 * u, 6 * u); cx.roundRect(4 * u, -40 * u, 38 * u, 20 * u, 6 * u); cx.fill(); cx.fillRect(-8 * u, -36 * u, 14 * u, 4 * u); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(-38 * u, -37 * u, 10 * u, 4 * u); cx.fillRect(10 * u, -37 * u, 10 * u, 4 * u); }
  else if (acc === 'band') { cx.fillStyle = '#d62828'; cx.fillRect(-50 * u, -58 * u, 100 * u, 13 * u); cx.beginPath(); cx.moveTo(-46 * u, -52 * u); cx.lineTo(-70 * u, -44 * u); cx.lineTo(-66 * u, -36 * u); cx.lineTo(-44 * u, -48 * u); cx.fill(); cx.beginPath(); cx.moveTo(-46 * u, -50 * u); cx.lineTo(-74 * u, -30 * u); cx.lineTo(-64 * u, -26 * u); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, -51 * u, 4 * u, 0, 7); cx.fill(); }
  else if (acc === 'helmet') { cx.strokeStyle = 'rgba(220,240,255,.9)'; cx.lineWidth = 4 * u; cx.fillStyle = 'rgba(170,220,255,.18)'; cx.beginPath(); cx.arc(0, 0, 62 * u, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.45)'; cx.beginPath(); cx.ellipse(-30 * u, -32 * u, 12 * u, 20 * u, -.6, 0, 7); cx.fill(); cx.strokeStyle = '#ccc'; cx.lineWidth = 3 * u; cx.beginPath(); cx.moveTo(20 * u, -58 * u); cx.lineTo(30 * u, -80 * u); cx.stroke(); cx.fillStyle = '#ff3b4a'; cx.beginPath(); cx.arc(30 * u, -82 * u, 6 * u, 0, 7); cx.fill(); }
  else if (acc === 'crown') { cx.fillStyle = '#ffd23a'; cx.strokeStyle = '#b38a00'; cx.lineWidth = 2 * u; cx.beginPath(); cx.moveTo(-36 * u, -52 * u); cx.lineTo(-40 * u, -82 * u); cx.lineTo(-18 * u, -64 * u); cx.lineTo(0, -90 * u); cx.lineTo(18 * u, -64 * u); cx.lineTo(40 * u, -82 * u); cx.lineTo(36 * u, -52 * u); cx.closePath(); cx.fill(); cx.stroke(); cx.fillStyle = '#ff3b6a'; cx.beginPath(); cx.arc(0, -64 * u, 5 * u, 0, 7); cx.fill(); cx.fillStyle = '#3ab0ff'; cx.beginPath(); cx.arc(-24 * u, -60 * u, 4 * u, 0, 7); cx.arc(24 * u, -60 * u, 4 * u, 0, 7); cx.fill(); }
  else if (acc === 'sprinkles') { const C = ['#ff3b6a', '#3ab0ff', '#ffd23a', '#7aff8a', '#fff']; for (let i = 0; i < 18; i++) { const a = i * 2.4, r = (20 + (i * 13) % 26) * u; cx.save(); cx.translate(Math.cos(a) * r, -30 * u + Math.sin(a) * r * .5 - 10 * u); cx.rotate(a); cx.fillStyle = C[i % 5]; cx.fillRect(-4 * u, -1.5 * u, 8 * u, 3 * u); cx.restore(); } }
  else if (acc === 'flames') { for (let i = -2; i <= 2; i++) { const fl = Math.sin(T * 12 + i) * 6 * u; cx.fillStyle = i % 2 ? '#ff6a1a' : '#ffd23a'; cx.beginPath(); cx.moveTo((i * 18 - 12) * u, -46 * u); cx.quadraticCurveTo(i * 18 * u, (-92 - Math.abs(i) * -8) * u + fl, (i * 18 + 12) * u, -46 * u); cx.fill(); } }
  else if (acc === 'partyhat') {
    cx.save(); cx.translate(10 * u, -46 * u); cx.rotate(.22);
    cx.fillStyle = '#3ab0ff'; cx.beginPath(); cx.moveTo(-26 * u, 0); cx.lineTo(0, -66 * u); cx.lineTo(26 * u, 0); cx.closePath(); cx.fill();
    cx.save(); cx.clip(); cx.fillStyle = '#ff5aa8'; for (let i = 0; i < 4; i++) { cx.beginPath(); cx.moveTo(-40 * u, (-8 - i * 17) * u); cx.lineTo(40 * u, (-20 - i * 17) * u); cx.lineTo(40 * u, (-28 - i * 17) * u); cx.lineTo(-40 * u, (-16 - i * 17) * u); cx.fill(); } cx.restore();
    cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.ellipse(0, 0, 28 * u, 6 * u, 0, 0, 7); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, -68 * u, 9 * u, 0, 7); cx.fill(); cx.restore();
    const C = ['#ff3b6a', '#3ab0ff', '#ffd23a', '#7aff8a']; for (let i = 0; i < 10; i++) { const a = i * 2.1 + T * .8, r = 62 * u; cx.fillStyle = C[i % 4]; cx.save(); cx.translate(Math.cos(a) * r, Math.sin(a) * r * .9); cx.rotate(a * 3); cx.fillRect(-4 * u, -2 * u, 8 * u, 4 * u); cx.restore(); } }
  else if (acc === 'chef') {
    cx.fillStyle = '#fff'; cx.strokeStyle = '#d8d8d8'; cx.lineWidth = 2 * u;
    cx.beginPath(); cx.roundRect(-30 * u, -62 * u, 60 * u, 20 * u, 4 * u); cx.fill(); cx.stroke();
    cx.beginPath(); cx.arc(-20 * u, -67 * u, 14 * u, 0, 7); cx.arc(0, -72 * u, 15 * u, 0, 7); cx.arc(20 * u, -67 * u, 14 * u, 0, 7); cx.fill();
    cx.fillStyle = '#e8e8e8'; cx.fillRect(-30 * u, -48 * u, 60 * u, 5 * u);
    cx.strokeStyle = '#3a2210'; cx.lineWidth = 6 * u; cx.lineCap = 'round'; cx.beginPath();
    cx.moveTo(-6 * u, 6 * u); cx.quadraticCurveTo(-22 * u, 14 * u, -34 * u, 2 * u); cx.quadraticCurveTo(-40 * u, -4 * u, -34 * u, -6 * u);
    cx.moveTo(-2 * u, 6 * u); cx.quadraticCurveTo(14 * u, 14 * u, 26 * u, 2 * u); cx.quadraticCurveTo(32 * u, -4 * u, 26 * u, -6 * u); cx.stroke(); }
  else if (acc === 'pirate') {
    cx.strokeStyle = '#111'; cx.lineWidth = 3 * u; cx.beginPath(); cx.moveTo(-50 * u, -46 * u); cx.lineTo(48 * u, -20 * u); cx.stroke();
    cx.fillStyle = '#111'; cx.beginPath(); cx.ellipse(12 * u, -29 * u, 13 * u, 11 * u, .2, 0, 7); cx.fill();
    cx.fillStyle = '#1a1a1a'; cx.beginPath(); cx.moveTo(-64 * u, -46 * u); cx.quadraticCurveTo(-40 * u, -58 * u, -30 * u, -86 * u); cx.quadraticCurveTo(0, -74 * u, 30 * u, -86 * u); cx.quadraticCurveTo(40 * u, -58 * u, 64 * u, -46 * u); cx.quadraticCurveTo(0, -60 * u, -64 * u, -46 * u); cx.fill();
    cx.strokeStyle = '#ffd23a'; cx.lineWidth = 2.5 * u; cx.beginPath(); cx.moveTo(-58 * u, -49 * u); cx.quadraticCurveTo(0, -62 * u, 58 * u, -49 * u); cx.stroke();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, -72 * u, 6 * u, 0, 7); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2.5 * u; cx.beginPath(); cx.moveTo(-9 * u, -62 * u); cx.lineTo(9 * u, -55 * u); cx.moveTo(9 * u, -62 * u); cx.lineTo(-9 * u, -55 * u); cx.stroke(); }
  else if (acc === 'beanie') {
    cx.fillStyle = '#2a7ad8'; cx.beginPath(); cx.moveTo(-50 * u, -38 * u); cx.quadraticCurveTo(-48 * u, -82 * u, 0, -82 * u); cx.quadraticCurveTo(48 * u, -82 * u, 50 * u, -38 * u); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 3 * u; for (let i = -3; i <= 3; i++) { cx.beginPath(); cx.moveTo(i * 12 * u, -52 * u); cx.lineTo(i * 10 * u, -78 * u); cx.stroke(); }
    cx.fillStyle = '#e8f6ff'; cx.beginPath(); cx.roundRect(-54 * u, -52 * u, 108 * u, 16 * u, 6 * u); cx.fill();
    cx.beginPath(); cx.arc(0, -82 * u, 10 * u, 0, 7); cx.fill();
    cx.strokeStyle = '#e8f6ff'; cx.lineWidth = 2 * u; for (let i = 0; i < 4; i++) { const a = i * 1.7 + T * .5, x = Math.cos(a) * 64 * u, y = Math.sin(a) * 58 * u; for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3; cx.beginPath(); cx.moveTo(x - Math.cos(b) * 6 * u, y - Math.sin(b) * 6 * u); cx.lineTo(x + Math.cos(b) * 6 * u, y + Math.sin(b) * 6 * u); cx.stroke(); } } }
  else if (acc === 'robo') {
    cx.fillStyle = '#6a7484'; cx.beginPath(); cx.roundRect(-52 * u, -44 * u, 104 * u, 26 * u, 10 * u); cx.fill();
    const gl = .6 + Math.sin(T * 6) * .25; cx.fillStyle = 'rgba(255,40,60,' + gl + ')'; cx.shadowColor = '#ff2a3a'; cx.shadowBlur = 12 * u; cx.beginPath(); cx.roundRect(-44 * u, -38 * u, 88 * u, 13 * u, 6 * u); cx.fill(); cx.shadowBlur = 0;
    cx.fillStyle = '#fff'; cx.fillRect((-30 + ((T * 60) % 60)) * u, -36 * u, 10 * u, 3 * u);
    cx.strokeStyle = '#8a94a4'; cx.lineWidth = 4 * u; cx.beginPath(); cx.moveTo(0, -48 * u); cx.lineTo(0, -78 * u); cx.stroke();
    cx.fillStyle = Math.sin(T * 5) > 0 ? '#7affb0' : '#2a8a5a'; cx.beginPath(); cx.arc(0, -82 * u, 7 * u, 0, 7); cx.fill();
    cx.fillStyle = '#9aa4b4'; for (const sx2 of [-1, 1]) { cx.beginPath(); cx.arc(sx2 * 50 * u, 4 * u, 9 * u, 0, 7); cx.fill(); cx.strokeStyle = '#5a6474'; cx.lineWidth = 2 * u; cx.beginPath(); cx.moveTo(sx2 * 50 * u - 5 * u, 4 * u); cx.lineTo(sx2 * 50 * u + 5 * u, 4 * u); cx.stroke(); } }
  else if (acc === 'wizard') {
    for (let i = 0; i < 5; i++) { const a = T * 2 + i * 1.26, x = Math.cos(a) * 64 * u, y = Math.sin(a) * 30 * u + 10 * u; cx.fillStyle = i % 2 ? '#ffe36a' : '#d0a8ff'; cx.save(); cx.translate(x, y); cx.rotate(T * 3 + i); cx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 2.5 * u : 7 * u, b = j * Math.PI / 4; cx.lineTo(Math.cos(b) * r, Math.sin(b) * r); } cx.fill(); cx.restore(); }
    cx.fillStyle = '#5a2aa8'; cx.beginPath(); cx.moveTo(-34 * u, -50 * u); cx.quadraticCurveTo(-10 * u, -72 * u, 6 * u, -88 * u); cx.quadraticCurveTo(12 * u, -76 * u, 30 * u, -72 * u); cx.quadraticCurveTo(24 * u, -62 * u, 34 * u, -50 * u); cx.closePath(); cx.fill();
    cx.fillStyle = '#6a3ac0'; cx.beginPath(); cx.ellipse(0, -50 * u, 62 * u, 11 * u, 0, 0, 7); cx.fill();
    cx.fillStyle = '#ffd23a'; cx.fillRect(-30 * u, -60 * u, 62 * u, 6 * u);
    cx.fillStyle = '#ffe36a'; for (const [x, y, r] of [[-10, -64, 5.5], [8, -76, 3.5], [20, -64, 3]]) { cx.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? r * .45 * u : r * u, b = j * Math.PI / 5 - Math.PI / 2; cx.lineTo(x * u + Math.cos(b) * rr, y * u + Math.sin(b) * rr); } cx.fill(); } }
  else if (acc === 'safari') {
    cx.fillStyle = '#c8a86a'; cx.beginPath(); cx.ellipse(0, -48 * u, 70 * u, 13 * u, 0, 0, 7); cx.fill();
    cx.fillStyle = '#d8bc80'; cx.beginPath(); cx.moveTo(-44 * u, -50 * u); cx.quadraticCurveTo(-44 * u, -96 * u, 0, -96 * u); cx.quadraticCurveTo(44 * u, -96 * u, 44 * u, -50 * u); cx.closePath(); cx.fill();
    cx.fillStyle = '#6a4a22'; cx.fillRect(-44 * u, -60 * u, 88 * u, 9 * u);
    cx.fillStyle = '#4fae46'; cx.beginPath(); cx.ellipse(32 * u, -66 * u, 14 * u, 6 * u, -.7, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(0,0,0,.15)'; cx.lineWidth = 2 * u; cx.beginPath(); cx.moveTo(0, -94 * u); cx.lineTo(0, -62 * u); cx.stroke(); }
  else if (acc === 'flowers') {
    cx.strokeStyle = '#3f9a3a'; cx.lineWidth = 5 * u; cx.beginPath(); cx.ellipse(0, -46 * u, 54 * u, 16 * u, 0, Math.PI, 0); cx.stroke();
    const FC = [['#ff7ab0', '#ffd23a'], ['#fff', '#ffb03a'], ['#ffd23a', '#ff6a2a'], ['#b08aff', '#fff'], ['#ff5a5a', '#ffd23a']];
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) * Math.PI / 7, x = Math.cos(a) * 54 * u, y = -46 * u + Math.sin(a) * 16 * u, c = FC[i % 5];
      cx.fillStyle = '#4fbf4a'; cx.beginPath(); cx.ellipse(x + 8 * u, y + 3 * u, 7 * u, 3 * u, .5, 0, 7); cx.fill();
      cx.fillStyle = c[0]; for (let j = 0; j < 5; j++) { const b = j * 1.2566 + i; cx.beginPath(); cx.arc(x + Math.cos(b) * 6 * u, y + Math.sin(b) * 6 * u, 5.5 * u, 0, 7); cx.fill(); }
      cx.fillStyle = c[1]; cx.beginPath(); cx.arc(x, y, 4.5 * u, 0, 7); cx.fill(); } }
  else if (acc === 'buzz') {
    cx.fillStyle = '#ffd23a'; cx.fillRect(-50 * u, -56 * u, 100 * u, 14 * u); cx.fillStyle = '#1a1a1a'; for (let i = -4; i <= 3; i += 2) cx.fillRect(i * 12.5 * u, -56 * u, 12.5 * u, 14 * u);
    cx.strokeStyle = '#1a1a1a'; cx.lineWidth = 4 * u; cx.lineCap = 'round'; for (const sx2 of [-1, 1]) { cx.beginPath(); cx.moveTo(sx2 * 16 * u, -56 * u); cx.quadraticCurveTo(sx2 * 22 * u, -82 * u, sx2 * 36 * u, -92 * u + Math.sin(T * 8 + sx2) * 3 * u); cx.stroke(); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.arc(sx2 * 36 * u, -92 * u + Math.sin(T * 8 + sx2) * 3 * u, 8 * u, 0, 7); cx.fill(); cx.fillStyle = '#1a1a1a'; cx.beginPath(); cx.arc(sx2 * 36 * u, -92 * u + Math.sin(T * 8 + sx2) * 3 * u, 3 * u, 0, 7); cx.fill(); } }
  else if (acc === 'bananahat') {
    cx.fillStyle = '#fff3b8'; cx.strokeStyle = '#d8c070'; cx.lineWidth = 2 * u; cx.beginPath(); cx.ellipse(0, -70 * u, 11 * u, 16 * u, 0, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#ffd83a'; cx.strokeStyle = '#c8a000'; cx.lineWidth = 2 * u;
    for (const sd of [-1, 0, 1]) { cx.beginPath(); cx.moveTo(-12 * u, -58 * u); cx.quadraticCurveTo(sd * 30 * u - 10 * u, -60 * u, sd * 34 * u, -42 * u + Math.abs(sd) * 2 * u); cx.quadraticCurveTo(sd * 22 * u + 8 * u, -52 * u, 12 * u, -58 * u); cx.closePath(); cx.fill(); cx.stroke(); }
    cx.fillStyle = '#ffd83a'; cx.beginPath(); cx.roundRect(-14 * u, -62 * u, 28 * u, 14 * u, 5 * u); cx.fill(); cx.stroke();
    cx.fillStyle = '#6a4a1a'; for (const sd of [-1, 0, 1]) { cx.beginPath(); cx.arc(sd * 34 * u, -42 * u + Math.abs(sd) * 2 * u, 3 * u, 0, 7); cx.fill(); } }
  else if (acc === 'medal') {
    cx.fillStyle = '#2a6ad8'; cx.fillRect(-50 * u, -58 * u, 100 * u, 13 * u); cx.fillStyle = '#fff'; cx.fillRect(-50 * u, -53 * u, 100 * u, 3 * u);
    cx.fillStyle = '#d62828'; cx.beginPath(); cx.moveTo(-24 * u, 22 * u); cx.lineTo(-6 * u, 46 * u); cx.lineTo(6 * u, 46 * u); cx.lineTo(-10 * u, 22 * u); cx.fill(); cx.fillStyle = '#2a6ad8'; cx.beginPath(); cx.moveTo(24 * u, 22 * u); cx.lineTo(6 * u, 46 * u); cx.lineTo(-6 * u, 46 * u); cx.lineTo(10 * u, 22 * u); cx.fill();
    cx.fillStyle = '#ffd23a'; cx.strokeStyle = '#b38a00'; cx.lineWidth = 3 * u; cx.beginPath(); cx.arc(0, 54 * u, 13 * u, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#b38a00'; cx.font = '900 ' + (16 * u) + 'px system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('1', 0, 55 * u); }
  cx.restore();
}
function drawGhostTail(s) {
  const u = s / 100; cx.fillStyle = 'rgba(230,244,255,.85)'; cx.beginPath(); cx.moveTo(-50 * u, 0);
  cx.lineTo(-50 * u, 52 * u); for (let i = 0; i < 5; i++) { const x0 = -50 * u + i * 20 * u, w = Math.sin(T * 6 + i) * 4 * u; cx.quadraticCurveTo(x0 + 5 * u, 70 * u + w, x0 + 10 * u, 56 * u); cx.quadraticCurveTo(x0 + 15 * u, 44 * u - w, x0 + 20 * u, 56 * u); }
  cx.lineTo(50 * u, 0); cx.closePath(); cx.fill();
}
function drawFace(x, y, sx, sy, rot, size, skinId) {
  const k = SKINS.find(s => s.id === (skinId || SV.skin)) || SKINS[0], img = IMGS[k.img];
  cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(sx, sy);
  if (k.a) { cx.globalAlpha *= k.a; cx.translate(0, Math.sin(T * 3) * size * .04); }
  if (k.acc === 'ghost') drawGhostTail(size);
  else { cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(3, 6, size / 2, size / 2, 0, 0, 7); cx.fill(); }
  if (k.id === 'rainbow' && !skinId) { cx.fillStyle = 'hsla(' + (T * 200 % 360) + ',90%,60%,.35)'; cx.beginPath(); cx.arc(0, 0, size * .62, 0, 7); cx.fill(); }
  if (img && img.complete && img.naturalWidth) {
    if (k.glow) { cx.shadowColor = k.glow; cx.shadowBlur = 18; }
    cx.filter = k.id === 'rainbow' ? 'hue-rotate(' + (T * 200 % 360) + 'deg) saturate(1.8)' : (k.f || 'none');
    cx.drawImage(img, -size / 2, -size / 2, size, size); cx.filter = 'none'; cx.shadowBlur = 0;
  } else { cx.fillStyle = '#d8a27a'; cx.beginPath(); cx.arc(0, 0, size / 2, 0, 7); cx.fill(); }
  if (k.acc && k.acc !== 'rainbow') drawAcc(k.acc, size);
  cx.restore();
}
function faceInto(canvas, id) { const g = canvas.getContext('2d'), keep = cx, s = canvas.width; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s); cx = g; try { drawFace(s / 2, s / 2 + s * .06, 1, 1, 0, s * .66, id); } finally { cx = keep; } }
function menuFace() { const c = $('menuFace'); if (c) faceInto(c, SV.skin); }

function drawPlat(p, y) {
  const wi = p.w || 0, t = p.type;
  if (t === 'cloud') { cx.globalAlpha = p.gone ? p.puff : .95; cx.fillStyle = wi === 3 ? '#c8c0ff' : '#ffffff'; cx.beginPath(); cx.ellipse(p.x + 20, y + 6, 22, 11, 0, 0, 7); cx.ellipse(p.x + 44, y + 2, 26, 14, 0, 0, 7); cx.ellipse(p.x + 64, y + 7, 18, 10, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(160,200,230,.5)'; cx.fillRect(p.x + 6, y + 12, PW - 12, 4); cx.globalAlpha = 1; return; }
  cx.save(); if (p.gone) { cx.translate(p.x + PW / 2, y); cx.rotate(p.fall * 2); cx.translate(-p.x - PW / 2, -y); cx.globalAlpha = Math.max(0, 1 - p.fall * 1.5); }
  cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.roundRect(p.x + 3, y + 5, PW, PH, 8); cx.fill();
  let c1 = '#b07a42', c2 = '#6a4320', top = '#4fae46';
  const pal = { jungle: ['#b07a42', '#6a4320', '#4fae46'], sky: ['#e8eef8', '#9aa8c0', '#bfe8ff'], candy: ['#7a4a2a', '#4a2a1a', '#ff9ad5'], space: ['#9aa4b8', '#4a5068', '#5ad0ff'], lava: ['#4a3a3a', '#1a1010', '#ff6a1a'], rainbow: ['#fff', '#aaa', '#fff'] }[WORLDS[wi].id];
  [c1, c2, top] = pal;
  if (WORLDS[wi].id === 'rainbow') { const hh = (p.x * 2 + p.y * .3) % 360; c1 = 'hsl(' + hh + ',80%,62%)'; c2 = 'hsl(' + hh + ',70%,40%)'; top = 'hsl(' + ((hh + 60) % 360) + ',90%,75%)'; }
  if (t === 'move') { c1 = '#9a6ad6'; c2 = '#5a3a9a'; top = '#c9a8ff'; }
  if (t === 'break') { c1 = '#a0784e'; c2 = '#6a4a2a'; }
  if (t === 'gum') { c1 = '#ff7ac8'; c2 = '#d0408a'; top = '#ffd0ea'; }
  if (t === 'caramel') { c1 = '#c88a3a'; c2 = '#8a5a1a'; top = '#e8b060'; }
  if (t === 'sink') { const h2 = p.sinking ? Math.min(1, p.sinking) : 0; c1 = lerpC('5a4a4a', 'ff5a1a', h2); c2 = lerpC('2a1a1a', 'a02a0a', h2); top = '#ff8a2a'; }
  if (t === 'warp') { c1 = '#3a2a7a'; c2 = '#1a1050'; top = '#fff6a8'; }
  const wood = cx.createLinearGradient(0, y, 0, y + PH); wood.addColorStop(0, c1); wood.addColorStop(1, c2);
  cx.fillStyle = wood; cx.beginPath(); cx.roundRect(p.x, y, PW, PH, 8); cx.fill();
  if (t === 'gum') { cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.ellipse(p.x + 22, y + 4, 10, 3, 0, 0, 7); cx.fill(); cx.fillStyle = '#ff7ac8'; cx.beginPath(); cx.ellipse(p.x + 60, y + PH + 2, 4, 6 + Math.sin(T * 3 + p.x) * 2, 0, 0, 7); cx.fill(); }
  else if (t === 'caramel') { cx.fillStyle = '#c88a3a'; for (const dx of [14, 46, 66]) { cx.beginPath(); cx.ellipse(p.x + dx, y + PH + 3, 3, 5 + Math.sin(T * 2 + dx) * 2, 0, 0, 7); cx.fill(); } }
  else if (t === 'warp') { cx.save(); cx.translate(p.x + PW / 2, y + 8); cx.rotate(T * 2); cx.fillStyle = '#fff6a8'; cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i * Math.PI / 5; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.fill(); cx.restore(); }
  else if (t === 'sink') { cx.strokeStyle = '#ff8a2a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x + 14, y + 4); cx.lineTo(p.x + 24, y + 11); cx.lineTo(p.x + 34, y + 5); cx.moveTo(p.x + 50, y + 10); cx.lineTo(p.x + 60, y + 4); cx.lineTo(p.x + 70, y + 10); cx.stroke(); }
  else { cx.strokeStyle = 'rgba(0,0,0,.18)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(p.x + 10, y + 6); cx.lineTo(p.x + 40, y + 6); cx.moveTo(p.x + 30, y + 11); cx.lineTo(p.x + 66, y + 11); cx.stroke(); }
  if (t === 'break') { cx.strokeStyle = '#2a1a0a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x + 38, y); cx.lineTo(p.x + 34, y + 7); cx.lineTo(p.x + 42, y + 10); cx.lineTo(p.x + 38, y + PH); cx.stroke(); }
  else if (t === 'norm' || t === 'move') {
    const wid = WORLDS[wi].id; cx.fillStyle = top;
    if (wid === 'jungle' || t === 'move') for (const lx of [8, 70]) { cx.beginPath(); cx.ellipse(p.x + lx, y - 2, 10, 5, lx < 30 ? -.4 : .4, 0, 7); cx.fill(); }
    else if (wid === 'candy') { cx.beginPath(); cx.roundRect(p.x + 2, y - 3, PW - 4, 6, 3); cx.fill(); cx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) cx.fillRect(p.x + 8 + i * 15, y - 2, 4, 2); }
    else if (wid === 'space') { for (const lx of [10, 40, 70]) { cx.fillStyle = Math.sin(T * 5 + lx + p.x) > 0 ? '#5ad0ff' : '#2a5a7a'; cx.fillRect(p.x + lx - 3, y + 5, 6, 4); } }
    else if (wid === 'sky') { cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.ellipse(p.x + 12, y + 2, 12, 5, 0, 0, 7); cx.ellipse(p.x + 68, y + 2, 12, 5, 0, 0, 7); cx.fill(); }
    else if (wid === 'lava') { cx.fillStyle = 'rgba(255,106,26,' + (.5 + Math.sin(T * 4 + p.x) * .3) + ')'; cx.fillRect(p.x + 18, y + 6, 40, 2); }
  }
  if (p.spring) { const s = p.spring, st = s.t, sxp = p.x + s.x; cx.strokeStyle = '#d0d4dc'; cx.lineWidth = 3; cx.beginPath(); for (let k = 0; k <= 4; k++) cx.lineTo(sxp + (k % 2 ? 4 : 16), y - k * (st ? 6 : 3.2)); cx.stroke(); cx.fillStyle = '#ff3b4a'; cx.fillRect(sxp - 2, y - (st ? 26 : 16), 24, 5); }
  cx.restore();
}
function drawFoe(b) {
  const y = b.alive ? (b.yb != null ? b.yb : b.y) : b.y;
  if ((b.kind === 'meteor' || b.kind === 'fire') && b.warn > 0) {
    const sy = b.kind === 'meteor' ? cam + 30 : cam + H - 30, a = .5 + Math.sin(T * 25) * .4;
    cx.fillStyle = 'rgba(255,60,40,' + a + ')'; cx.beginPath(); cx.moveTo(b.x, sy + (b.kind === 'meteor' ? 16 : -16)); cx.lineTo(b.x - 14, sy - (b.kind === 'meteor' ? 8 : -8)); cx.lineTo(b.x + 14, sy - (b.kind === 'meteor' ? 8 : -8)); cx.fill();
    cx.font = '900 18px system-ui'; cx.textAlign = 'center'; cx.fillText('!', b.x, sy + (b.kind === 'meteor' ? 4 : 8)); return;
  }
  cx.save(); cx.translate(b.x, y); if (!b.alive) cx.rotate(b.rot || 0);
  if (b.kind === 'meteor') { cx.fillStyle = 'rgba(255,160,60,.35)'; cx.beginPath(); cx.ellipse(-b.vx * .03, -26, 12, 30, 0, 0, 7); cx.fill(); cx.fillStyle = '#7a5a4a'; cx.beginPath(); cx.arc(0, 0, 17, 0, 7); cx.fill(); cx.fillStyle = '#5a3a2a'; cx.beginPath(); cx.arc(-5, -4, 5, 0, 7); cx.arc(6, 5, 4, 0, 7); cx.fill(); }
  else if (b.kind === 'fire') { const f = Math.sin(T * 30) * 3; cx.fillStyle = '#ff6a1a'; cx.beginPath(); cx.moveTo(-16, 0); cx.quadraticCurveTo(0, 46 + f, 16, 0); cx.arc(0, 0, 16, 0, Math.PI, true); cx.fill(); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.arc(0, 2, 9, 0, 7); cx.fill(); }
  else if (b.kind === 'bird') { const dir = b.vx > 0 ? 1 : -1; cx.scale(dir, 1); const fl = Math.sin(T * 18) * 10; cx.fillStyle = '#f4f4f4'; cx.beginPath(); cx.moveTo(-4, -2); cx.lineTo(-18, -10 - fl); cx.lineTo(4, -4); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(0, 0, 16, 10, 0, 0, 7); cx.fill(); cx.fillStyle = '#ffa82a'; cx.beginPath(); cx.moveTo(15, -2); cx.lineTo(24, 1); cx.lineTo(15, 4); cx.fill(); cx.fillStyle = '#000'; cx.beginPath(); cx.arc(9, -3, 2, 0, 7); cx.fill(); cx.fillStyle = '#ddd'; cx.beginPath(); cx.moveTo(-14, 0); cx.lineTo(-24, -4); cx.lineTo(-22, 4); cx.fill(); }
  else if (b.kind === 'jelly') { const sq = 1 + Math.sin(T * b.sp * 2 + b.ph) * .1; cx.scale(1 / sq, sq); cx.fillStyle = 'rgba(120,230,140,.85)'; cx.beginPath(); cx.arc(-9, -12, 6, 0, 7); cx.arc(9, -12, 6, 0, 7); cx.fill(); cx.beginPath(); cx.roundRect(-14, -12, 28, 26, 10); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.5)'; cx.fillRect(-8, -6, 4, 8); cx.fillStyle = '#1a4a2a'; cx.beginPath(); cx.arc(-5, -4, 2, 0, 7); cx.arc(5, -4, 2, 0, 7); cx.fill(); }
  else if (b.kind === 'ufo') { cx.fillStyle = 'rgba(170,240,255,.6)'; cx.beginPath(); cx.arc(0, -6, 11, Math.PI, 0); cx.fill(); cx.fillStyle = '#9aa4b8'; cx.beginPath(); cx.ellipse(0, 0, 24, 8, 0, 0, 7); cx.fill(); for (let i = -2; i <= 2; i++) { cx.fillStyle = Math.sin(T * 8 + i) > 0 ? '#ffd23a' : '#ff5a5a'; cx.beginPath(); cx.arc(i * 9, 2, 2.5, 0, 7); cx.fill(); } cx.fillStyle = '#7aff8a'; cx.beginPath(); cx.arc(0, -8, 4, 0, 7); cx.fill(); }
  else if (b.kind === 'ember') { cx.fillStyle = 'rgba(255,120,30,.35)'; cx.beginPath(); cx.arc(0, 0, 22, 0, 7); cx.fill(); cx.fillStyle = '#ff6a1a'; cx.beginPath(); cx.arc(0, 0, 14, 0, 7); cx.fill(); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.arc(0, 0, 8, 0, 7); cx.fill(); cx.fillStyle = '#3a0a00'; cx.beginPath(); cx.arc(-4, -2, 2, 0, 7); cx.arc(4, -2, 2, 0, 7); cx.fill(); }
  else {
    const dir = Math.cos(T * b.sp + b.ph) >= 0 ? 1 : -1; cx.scale(dir, 1);
    cx.fillStyle = 'rgba(220,240,255,.7)'; const fl = Math.sin(T * 50) * 3; cx.beginPath(); cx.ellipse(-3, -12 - fl, 8, 11, -.4, 0, 7); cx.ellipse(6, -12 + fl, 7, 10, .4, 0, 7); cx.fill();
    cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.ellipse(0, 0, 17, 12, 0, 0, 7); cx.fill(); cx.save(); cx.beginPath(); cx.ellipse(0, 0, 17, 12, 0, 0, 7); cx.clip(); cx.fillStyle = '#1a1a1a'; cx.fillRect(-6, -12, 5, 24); cx.fillRect(4, -12, 5, 24); cx.restore();
    cx.fillStyle = '#1a1a1a'; cx.beginPath(); cx.moveTo(-17, -2); cx.lineTo(-25, 0); cx.lineTo(-17, 3); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(11, -3, 4, 0, 7); cx.fill(); cx.fillStyle = '#000'; cx.beginPath(); cx.arc(12.5, -3, 2, 0, 7); cx.fill();
    cx.strokeStyle = '#000'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(8, -8); cx.lineTo(14, -6); cx.stroke();
  }
  cx.restore();
}
function drawItem(it) {
  const bob = Math.sin(T * 4 + it.x) * 4; cx.save(); cx.translate(it.x, it.y + bob);
  const glow = (c, r) => { cx.fillStyle = c; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); };
  if (it.k === 'nana' || it.k === 'gold') { if (it.k === 'gold') { glow('rgba(255,225,74,.35)', 22 + Math.sin(T * 8) * 3); cx.scale(1.25, 1.25); } cx.rotate(Math.sin(T * 3 + it.x) * .3); cx.fillStyle = it.k === 'gold' ? '#ffe14a' : '#ffd23a'; cx.strokeStyle = it.k === 'gold' ? '#fff' : '#b98a00'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-13, -5); cx.quadraticCurveTo(0, 16, 14, -7); cx.quadraticCurveTo(12, 4, 2, 7); cx.quadraticCurveTo(-9, 9, -13, -5); cx.fill(); cx.stroke(); cx.fillStyle = '#6b4a10'; cx.fillRect(12, -10, 4, 5); }
  else if (it.k === 'prop') { glow('rgba(122,255,176,.25)', 20); cx.rotate(T * 8); cx.fillStyle = '#4fbf4a'; for (let k = 0; k < 3; k++) { cx.rotate(2.094); cx.beginPath(); cx.ellipse(10, 0, 11, 5, 0, 0, 7); cx.fill(); } cx.fillStyle = '#6a4320'; cx.beginPath(); cx.arc(0, 0, 4, 0, 7); cx.fill(); }
  else if (it.k === 'rocket') { glow('rgba(255,180,74,.25)', 22); cx.rotate(-.5); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.ellipse(0, 0, 8, 18, 0, 0, 7); cx.fill(); cx.fillStyle = '#ff3b4a'; cx.beginPath(); cx.moveTo(-8, 8); cx.lineTo(-14, 18); cx.lineTo(-4, 14); cx.moveTo(8, 8); cx.lineTo(14, 18); cx.lineTo(4, 14); cx.fill(); cx.fillStyle = '#ff9a2a'; cx.beginPath(); cx.moveTo(-5, 17); cx.lineTo(0, 27 + Math.sin(T * 30) * 3); cx.lineTo(5, 17); cx.fill(); }
  else if (it.k === 'bubble') { glow('rgba(122,216,255,.25)', 22); cx.strokeStyle = '#bfefff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, 0, 14, 0, 7); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.ellipse(-5, -6, 4, 6, -.6, 0, 7); cx.fill(); }
  else if (it.k === 'double') { glow('rgba(255,210,58,.3)', 22); cx.fillStyle = '#ffd23a'; cx.font = '900 20px system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('2X', 0, 1); cx.textBaseline = 'alphabetic'; }
  else if (it.k === 'boots') { glow('rgba(255,138,90,.3)', 22); cx.fillStyle = '#ff6a3a'; cx.beginPath(); cx.roundRect(-10, -12, 12, 16, 3); cx.roundRect(-10, 0, 20, 8, 3); cx.fill(); cx.strokeStyle = '#ddd'; cx.lineWidth = 2; cx.beginPath(); for (let k = 0; k <= 3; k++) cx.lineTo(k % 2 ? -8 : 6, 9 + k * 3); cx.stroke(); }
  cx.restore();
}
function drawBG(h) {
  const wi = worldAt(h), w = WORLDS[wi].id, nextM = WORLDS[wi + 1] ? WORLDS[wi + 1].m : 1e9, blend = Math.max(0, Math.min(1, (h - (nextM - 50)) / 50));
  const layer = (id, a) => {
    if (a <= 0) return; cx.globalAlpha = a;
    if (id === 'jungle') { for (let i = 0; i < 5; i++) { const x = i * 110 + 20, off = ((-cam * 0.4) % 140 + 140) % 140; cx.strokeStyle = 'rgba(20,60,25,.55)'; cx.lineWidth = 5; cx.beginPath(); for (let y = -140; y < H + 140; y += 20) cx.lineTo(x + Math.sin((y + off) * 0.03 + i) * 12, y + off - 140); cx.stroke(); cx.fillStyle = 'rgba(40,110,45,.55)'; for (let y = -140; y < H + 140; y += 70) { const ly = y + off - 140 + i * 13, lx = x + Math.sin((y + off) * 0.03 + i) * 12; cx.beginPath(); cx.ellipse(lx + 12, ly, 16, 7, .5, 0, 7); cx.fill(); } } }
    else if (id === 'sky') { cx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 7; i++) { const x = ((i * 157 + T * (8 + i * 3)) % (W + 200)) - 100, y = ((i * 260 - cam * 0.3) % (H + 200) + H + 200) % (H + 200) - 100; cx.beginPath(); cx.ellipse(x, y, 60, 18, 0, 0, 7); cx.ellipse(x + 30, y - 12, 34, 20, 0, 0, 7); cx.fill(); } }
    else if (id === 'candy') { for (let i = 0; i < 6; i++) { const x = (i * 97 + 30) % W, y = ((i * 230 - cam * 0.25) % (H + 260) + H + 260) % (H + 260) - 130; cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x, y + 20); cx.lineTo(x, y + 90); cx.stroke(); const c = ['rgba(255,90,168,.4)', 'rgba(90,208,255,.4)', 'rgba(255,210,58,.4)'][i % 3]; cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, 22, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, 12, 0, 5); cx.stroke(); } }
    else if (id === 'space' || id === 'rainbow') { cx.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { const sx = (i * 97) % W, sy = ((i * 173 - cam * 0.05) % H + H) % H, tw = .5 + Math.sin(T * 3 + i) * .5; cx.globalAlpha = a * (.4 + tw * .6); cx.fillRect(sx, sy, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5); } cx.globalAlpha = a;
      if (id === 'space') { const py = ((300 - cam * 0.03) % (H + 400) + H + 400) % (H + 400) - 200; cx.fillStyle = 'rgba(255,140,90,.7)'; cx.beginPath(); cx.arc(380, py, 46, 0, 7); cx.fill(); cx.strokeStyle = 'rgba(255,220,170,.6)'; cx.lineWidth = 4; cx.beginPath(); cx.ellipse(380, py, 78, 14, -.3, 0, 7); cx.stroke(); cx.fillStyle = 'rgba(120,180,255,.5)'; cx.beginPath(); cx.arc(70, py + 380, 24, 0, 7); cx.fill(); }
      else { for (let i = 0; i < 3; i++) { const yy = ((i * 330 - cam * 0.2) % (H + 300) + H + 300) % (H + 300) - 150; for (let k = 0; k < 6; k++) { cx.strokeStyle = 'hsla(' + (k * 55 + T * 40) + ',90%,65%,.35)'; cx.lineWidth = 6; cx.beginPath(); cx.arc(W / 2 + (i - 1) * 150, yy + 140, 130 - k * 7, Math.PI, 0); cx.stroke(); } } } }
    else if (id === 'lava') { for (let i = 0; i < 3; i++) { const x = i * 190 - 20, yy = ((i * 260 - cam * 0.15) % (H + 300) + H + 300) % (H + 300) - 150; cx.fillStyle = 'rgba(20,5,5,.7)'; cx.beginPath(); cx.moveTo(x, yy + 200); cx.lineTo(x + 90, yy); cx.lineTo(x + 120, yy); cx.lineTo(x + 210, yy + 200); cx.fill(); cx.fillStyle = 'rgba(255,90,20,.6)'; cx.fillRect(x + 92, yy, 26, 6); }
      cx.fillStyle = '#ff8a2a'; for (let i = 0; i < 30; i++) { const ex = (i * 71 + Math.sin(T + i) * 20) % W, ey = (((i * 113 - T * (40 + i % 5 * 15)) % H) + H) % H; cx.globalAlpha = a * .7; cx.fillRect(ex, ey, 3, 3); } cx.globalAlpha = a;
      const g2 = cx.createLinearGradient(0, H - 120, 0, H); g2.addColorStop(0, 'rgba(255,80,20,0)'); g2.addColorStop(1, 'rgba(255,80,20,.45)'); cx.fillStyle = g2; cx.fillRect(0, H - 120, W, 120); }
    cx.globalAlpha = 1;
  };
  layer(w, 1 - blend); if (blend > 0 && WORLDS[wi + 1]) layer(WORLDS[wi + 1].id, blend);
}
function draw() {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); const h = Math.max(0, meters(cam + H * .5)), [top, bot] = skyAt(h);
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (shake) cx.translate((R() - .5) * shake, (R() - .5) * shake);
  drawBG(h);
  cx.save(); cx.translate(0, -cam);
  // world boundary markers
  for (let i = 1; i < WORLDS.length; i++) { const wy = -WORLDS[i].m * 50; if (wy > cam - 20 && wy < cam + H + 20) { cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(0, wy - 2, W, 4); cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '900 14px system-ui'; cx.textAlign = 'left'; cx.fillText('WORLD ' + (i + 1) + ' · ' + WORLDS[i].n.toUpperCase() + ' · ' + WORLDS[i].m + 'm', 10, wy - 8); } }
  const bh = mode === 'daily' ? (ls.get('grin_daily', {}).day === today() ? ls.get('grin_daily', {}).h : 0) : best;
  if (bh > 0) { const by = -bh * 50; if (by > cam - 20 && by < cam + H + 20) { cx.setLineDash([10, 8]); cx.strokeStyle = 'rgba(255,210,58,.7)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, by); cx.lineTo(W, by); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#ffd23a'; cx.font = '800 13px system-ui'; cx.textAlign = 'right'; cx.fillText('BEST ' + bh + 'm', W - 8, by - 6); } }
  for (const p of plats) { if (GF.blind > 0 && state === 'play') break; if (p.gone && p.type === 'cloud' && !p.puff) continue; drawPlat(p, p.y + p.squash * 4); }
  for (const it of items) drawItem(it);
  for (const b of bees) drawFoe(b);
  if (state !== 'menu') {
    if (P.power === 'prop') { cx.save(); cx.translate(P.x, P.y - PR - 8); cx.fillStyle = '#6a4320'; cx.fillRect(-2, 0, 4, 10); cx.scale(Math.cos(T * 30), 1); cx.fillStyle = '#4fbf4a'; cx.beginPath(); cx.ellipse(-16, 0, 18, 6, 0, 0, 7); cx.ellipse(16, 0, 18, 6, 0, 0, 7); cx.fill(); cx.restore(); }
    if (P.power === 'rocket') { cx.save(); cx.translate(P.x, P.y + PR + 8); cx.fillStyle = '#ffd23a'; cx.beginPath(); cx.ellipse(0, 0, 12, 22, 0, 0, 7); cx.fill(); cx.fillStyle = '#ff3b4a'; cx.fillRect(-14, 6, 6, 14); cx.fillRect(8, 6, 6, 14); cx.restore(); }
    if (P.boots > 0) { cx.fillStyle = '#ff6a3a'; cx.fillRect(P.x - 18, P.y + PR - 4, 14, 8); cx.fillRect(P.x + 4, P.y + PR - 4, 14, 8); }
    if (P.shields > 0) { cx.strokeStyle = 'rgba(122,216,255,' + (.5 + Math.sin(T * 6) * .2) + ')'; cx.lineWidth = 3; cx.beginPath(); cx.arc(P.x, P.y, PR + 10, 0, 7); cx.stroke(); }
    if (P.bub > 0 && (P.bub > 1.2 || Math.sin(T * 20) > 0)) { cx.fillStyle = 'rgba(150,220,255,.22)'; cx.strokeStyle = 'rgba(220,245,255,.9)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(P.x, P.y, PR + 18, 0, 7); cx.fill(); cx.stroke(); }
    drawFace(P.x, P.y, P.sx, P.sy, P.rot, PR * 2.3);
    if (P.x < PR) drawFace(P.x + W, P.y, P.sx, P.sy, P.rot, PR * 2.3); else if (P.x > W - PR) drawFace(P.x - W, P.y, P.sx, P.sy, P.rot, PR * 2.3);
    if (P.hurt) for (let k = 0; k < 3; k++) { const a = T * 6 + k * 2.09; cx.fillStyle = '#ffd23a'; cx.font = '18px system-ui'; cx.textAlign = 'center'; cx.fillText('★', P.x + Math.cos(a) * 34, P.y - PR - 6 + Math.sin(a) * 8); }
  }
  for (const q of parts) { cx.globalAlpha = Math.min(1, q.l / q.L * 2); cx.fillStyle = q.c; cx.strokeStyle = q.c;
    if (q.txt) { cx.font = q.w + 'px system-ui'; cx.textAlign = 'center'; cx.fillText(q.txt, q.x, q.y); }
    else if (q.ring) { cx.lineWidth = 1.5; cx.beginPath(); cx.arc(q.x, q.y, q.w / 2, 0, 7); cx.stroke(); }
    else { cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r); cx.fillRect(-q.w / 2, -q.w / 2, q.w, q.w * (q.leaf ? .5 : 1)); cx.restore(); } } cx.globalAlpha = 1;
  if (mode === 'race' && window.RACE && state !== 'menu') RACE.drawWorld(cx);
  for (const f of floatTxt) { cx.globalAlpha = Math.min(1, f.l * 2); cx.font = '900 20px system-ui'; cx.textAlign = 'center'; cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fillText(f.t, f.x + 2, f.y + 2); cx.fillStyle = f.c; cx.fillText(f.t, f.x, f.y); } cx.globalAlpha = 1;
  cx.restore();
  // HUD
  if (state === 'play' || state === 'dying' || state === 'pause' || state === 'revive') {
    const m = meters(-maxY), wi = worldAt(m), nx = WORLDS[wi + 1];
    cx.font = '900 34px system-ui'; cx.textAlign = 'left'; cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillText(m + 'm', 18, 48); cx.fillStyle = '#fff'; cx.fillText(m + 'm', 16, 46);
    cx.font = '800 12px system-ui'; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillText((mode === 'daily' ? '📅 ' : '') + WORLDS[wi].n.toUpperCase(), 17, 64);
    if (nx) { const t = (m - WORLDS[wi].m) / (nx.m - WORLDS[wi].m); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(16, 70, 110, 5); cx.fillStyle = '#ff9ad5'; cx.fillRect(16, 70, 110 * t, 5); cx.font = '700 10px system-ui'; cx.fillStyle = 'rgba(255,255,255,.7)'; cx.fillText('next: ' + nx.n + ' ' + nx.m + 'm', 16, 88); }
    cx.font = '800 20px system-ui'; cx.textAlign = 'right'; cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillText('🍌 ' + bananas, W - 14, 44); cx.fillStyle = '#ffd23a'; cx.fillText('🍌 ' + bananas, W - 16, 42);
    let hy = 70; if (P.shields > 0) { cx.font = '20px system-ui'; cx.fillText('🛡️'.repeat(Math.min(6, P.shields)), W - 16, hy); hy += 24; }
    cx.font = '800 13px system-ui';
    if (P.dbl > 0) { cx.fillStyle = '#ffd23a'; cx.fillText('2X 🍌 ' + Math.ceil(P.dbl) + 's', W - 16, hy); hy += 18; }
    if (P.boots > 0) { cx.fillStyle = '#ff8a5a'; cx.fillText('👟 BOOTS ' + Math.ceil(P.boots) + 's', W - 16, hy); hy += 18; }
    if (P.bub > 0) { cx.fillStyle = '#7ad8ff'; cx.fillText('🫧 BUBBLE ' + Math.ceil(P.bub) + 's', W - 16, hy); hy += 18; }
    if (P.power) { const tot = P.powMax || 3; cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(140, 30, 120, 8); cx.fillStyle = '#7affb0'; cx.fillRect(140, 30, 120 * Math.max(0, P.powT / tot), 8); }
  }
  if (mode === 'race' && window.RACE && state !== 'menu') RACE.drawHud(cx);
  if (banner && state !== 'menu') { const a = Math.min(1, banner.l * 2, (3 - banner.l) * 3 + .2); cx.globalAlpha = Math.max(0, a); cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0, H * .2 - 40, W, 78); cx.textAlign = 'center'; cx.font = '900 26px system-ui'; cx.fillStyle = '#fff'; cx.fillText(banner.t, W / 2, H * .2); cx.font = '700 14px system-ui'; cx.fillStyle = '#ffd23a'; cx.fillText(banner.s, W / 2, H * .2 + 24); cx.globalAlpha = 1; }
  if (GF.wind > 0) { cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = (i * 61) % H, x = ((i * 137 + T * 700 * GF.wd) % (W + 120) + W + 120) % (W + 120) - 60; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 50 * GF.wd, y); cx.stroke(); } }
  if (GF.dark > 0 && P) { const sy = P.y - cam; const gg = cx.createRadialGradient(P.x, sy, 40, P.x, sy, 150); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,.97)'); cx.fillStyle = gg; cx.fillRect(0, 0, W, H); }
  if (GF.msg > 0) { cx.globalAlpha = Math.min(1, GF.msg); cx.font = '900 30px system-ui'; cx.textAlign = 'center'; cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillText(GF.txt, W / 2 + 2, H * .3 + 2); cx.fillStyle = GF.good ? '#5fe07a' : '#ff4a5a'; cx.fillText(GF.txt, W / 2, H * .3); cx.globalAlpha = 1; }
  if (flash) { cx.fillStyle = 'rgba(255,60,60,' + flash * .35 + ')'; cx.fillRect(0, 0, W, H); }
}

// ================= leaderboard =================
function leaderboard(box, score, path, title) {
  path = path || 'lb/grin'; title = title || '🌍 Top climbers';
  const FB = window.GR && window.GR.FB; if (!FB) { box.innerHTML = '<div class="hd">Leaderboard needs the online database</div>'; return; }
  const me = window.GR.id, nm = window.GR.name(), url = FB + '/' + path;
  box.innerHTML = '<div class="hd">Loading…</div>';
  const post = score > 0 ? fetch(url + '/' + me + '.json').then(r => r.json()).then(cur => { if (!cur || score > cur.s) return fetch(url + '/' + me + '.json', { method: 'PUT', body: JSON.stringify({ n: String(nm).slice(0, 20), s: score }) }); }).catch(() => {}) : Promise.resolve();
  post.then(() => fetch(url + '.json')).then(r => r.json()).then(d => {
    const rows = Object.entries(d || {}).map(([k, v]) => ({ k, n: v && v.n, s: v && +v.s || 0 })).filter(r => r.n).sort((a, b) => b.s - a.s).slice(0, 7);
    box.innerHTML = '<div class="hd">' + title + '</div>' + (rows.length ? rows.map((r, i) => '<div class="' + (r.k === me ? 'me' : '') + '"><span>' + (i + 1) + '. ' + String(window.GR && GR.clean ? GR.clean(r.n) : r.n).replace(/[<>&"]/g, '') + '</span><span>' + r.s + 'm</span></div>').join('') : '<div class="hd">No climbs yet. Be the first!</div>');
  }).catch(() => { box.innerHTML = '<div class="hd">Leaderboard unavailable right now</div>'; });
}

// ================= boot =================
coinsUI();
setTimeout(() => leaderboard($('lb1'), 0), 600);
reset(); state = 'menu';
let last = performance.now();
function frame(now) { const dt = Math.min(0.033, (now - last) / 1000); last = now; if (state === 'menu') { T += dt; cam = -H + 140; } else if (state !== 'pause' && state !== 'over') update(dt); draw(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
window.__grin = { get P() { return P; }, get state() { return state; }, set state(v) { state = v; }, get maxY() { return maxY; }, get plats() { return plats; }, get bees() { return bees; }, get cam() { return cam; }, get T() { return T; }, get mode() { return mode; }, start, set mode(v) { mode = v; }, SV: () => SV, WORLDS, drawFace: (...a) => drawFace(...a), meters, showOnly, saveSV, reloadSV, coinsUI, grantTiers, burst, float, SFX, W, H, PR, SKINS };
