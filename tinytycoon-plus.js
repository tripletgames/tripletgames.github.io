// Tiny Tycoon Plus: the parts that make Tiny Tycoon a complete game.
// City slots, game modes, settings, music, advisor, year report cards, city charts,
// bank loans and bankruptcy, Hall of Fame, tutorial help, minimap and phone buttons.
// Needs the small window.TT hook block in tinytycoon.html. If TT is missing it does nothing.
(function () {
'use strict';
const TT = window.TT; if (!TT || !TT.hooks) return;
const $ = id => document.getElementById(id);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const on = (k, f) => (TT.hooks[k] = TT.hooks[k] || []).push(f);
const fmt = n => TT.fmt(n), S = () => TT.S;
const live = () => TT.S && !TT.S.demo && TT.playing;

// ---------------- settings ----------------
const SET = Object.assign({ music: true, mvol: .45, svol: .8, advisor: true, pad: 'auto', map: true }, ls.get('tyc_set', {}));
const saveSet = () => ls.set('tyc_set', SET);
const padOn = () => SET.pad === 'on' || (SET.pad === 'auto' && TT.TOUCH);

// ---------------- modes ----------------
const MODES = {
  relax: { n: 'Relaxed', ic: '🌼', d: 'More money to start, 25% more income, no disasters, and you can never go broke.', money: 3000, inc: 1.25, dis: false, broke: 0 },
  normal: { n: 'Normal', ic: '🏙️', d: 'The classic game. Disasters happen, and if you stay in debt too long the bank steps in with a rescue loan.', money: 1000, inc: 1, dis: true, broke: 1 },
  hard: { n: 'Hard', ic: '🔥', d: 'Little money, 15% less income, more disasters, and big cities cost a lot to run. Stay in debt too long and your city goes bankrupt!', money: 500, inc: .85, dis: true, broke: 2, disRate: 1.6, big: 6000 },
  sandbox: { n: 'Sandbox', ic: '🧸', d: 'Endless money and every building unlocked. Just build! (No Hall of Fame.)', money: 9999999, inc: 1, dis: false, broke: 0 },
};
const modeOf = s => MODES[(s && s.mode) || 'normal'] || MODES.normal;

// ---------------- styles ----------------
const css = document.createElement('style');
css.textContent = `
.ttp-slot { display: flex; gap: 8px; align-items: center; background: #f0f6ff; border: 2px solid #d0e0f0; border-radius: 14px; padding: 8px 10px; margin: 8px 0; text-align: left; }
.ttp-slot .sl-i { font-size: 30px; width: 40px; text-align: center; }
.ttp-slot .sl-t { flex: 1; min-width: 0; } .ttp-slot .sl-t b { display: block; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ttp-slot .sl-t small { color: #5a6a7a; font-weight: 700; font-size: 12px; }
.ttp-slot .btn { width: auto; margin: 0; padding: 8px 14px; font-size: 16px; } .ttp-slot .del { background: none; border: none; font-size: 18px; cursor: pointer; padding: 4px; opacity: .6; }
.ttp-slot.empty { border-style: dashed; background: #fafcff; }
.ttp-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
.ttp-mode { border: 2px solid #d0dcea; background: #fff; border-radius: 12px; padding: 8px; cursor: pointer; font-family: inherit; text-align: center; font-weight: 900; font-size: 15px; }
.ttp-mode span { font-size: 24px; display: block; } .ttp-mode.on { background: #fff3c0; border-color: #ffb81a; box-shadow: 0 0 0 2px #ffb81a; }
.ttp-md { font-size: 13px; color: #4a5a6a; min-height: 36px; }
.ttp-row2 { display: flex; gap: 8px; } .ttp-row2 .btn { flex: 1; font-size: 16px; }
.ttp-set { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid #e8eef4; font-weight: 700; text-align: left; }
.ttp-set input[type=range] { width: 140px; }
.ttp-seg button { border: 2px solid #c8d8e8; background: #fff; border-radius: 8px; padding: 3px 8px; font-weight: 800; font-family: inherit; cursor: pointer; margin-left: 3px; } .ttp-seg button.on { background: #ffd23a; border-color: #e8a01a; }
#ttpTip { position: fixed; left: 8px; z-index: 19; display: flex; gap: 6px; align-items: center; max-width: 300px; background: rgba(255,250,225,.96); border: 2px solid #ffd23a; border-radius: 12px; padding: 5px 9px; font-size: 12px; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,.15); cursor: pointer; }
#ttpTip button { border: none; border-radius: 8px; background: #3a8aff; color: #fff; font-weight: 900; font-family: inherit; padding: 3px 8px; cursor: pointer; white-space: nowrap; font-size: 12px; }
#ttpTip button.g { background: #e0e8f0; color: #3a4a5a; }
#ttpPad { position: fixed; right: 8px; top: 50%; transform: translateY(-50%); z-index: 18; display: flex; flex-direction: column; gap: 6px; }
#ttpPad button { width: 44px; height: 44px; border-radius: 50%; border: 2px solid #c8d8e8; background: rgba(255,255,255,.92); font-size: 20px; font-weight: 900; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,.2); font-family: inherit; }
#ttpPad button.on { background: #ffd23a; border-color: #e8a01a; }
#ttpMap { position: fixed; right: 8px; top: 56px; z-index: 18; border-radius: 12px; background: rgba(20,40,70,.75); box-shadow: 0 2px 8px rgba(0,0,0,.3); cursor: pointer; touch-action: none; }
.ttp-pulse { animation: ttpP 1s infinite; position: relative; z-index: 2; }
@keyframes ttpP { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,58,90,.95); } 60% { box-shadow: 0 0 0 9px rgba(255,58,90,0); } }
.ttp-grade { font-size: 74px; font-weight: 900; line-height: 1; margin: 6px 0; }
.ttp-tbl { width: 100%; border-collapse: collapse; font-size: 14px; margin: 8px 0; text-align: left; } .ttp-tbl td { padding: 5px 4px; border-bottom: 1px solid #eef2f6; } .ttp-tbl td:last-child { text-align: right; font-weight: 800; }
.ttp-chart { width: 100%; height: 96px; display: block; background: #f6f9fc; border-radius: 10px; margin: 4px 0 10px; }
.ttp-iss { text-align: left; padding: 7px 0; border-bottom: 1px solid #eef2f6; font-size: 14px; display: flex; gap: 8px; align-items: center; } .ttp-iss span { flex: 1; } .ttp-iss button { border: none; background: #3a8aff; color: #fff; border-radius: 8px; padding: 4px 10px; font-weight: 900; font-family: inherit; cursor: pointer; }
.ttp-keys { text-align: left; font-size: 14px; line-height: 1.9; } .ttp-keys kbd { background: #eef2f6; border: 1px solid #c8d4e0; border-bottom-width: 3px; border-radius: 6px; padding: 1px 6px; font-family: inherit; font-weight: 800; font-size: 12px; }
.ttp-stars { font-size: 40px; letter-spacing: 4px; }
.ttp-fame { text-align: left; font-size: 14px; } .ttp-fame div { padding: 6px 0; border-bottom: 1px solid #eef2f6; }
@media (max-width: 700px) { #ttpMap { top: 50px; } #ttpTip { max-width: 210px; font-size: 11px; } }
`;
document.head.appendChild(css);

// ---------------- generic modal ----------------
let pausedFor = 0, speedBefore = 1;
function pause() { if (!pausedFor++ && TT.playing) { speedBefore = TT.speed; TT.setSpeed(0); } }
function resume() { if (pausedFor && !--pausedFor && TT.playing && speedBefore) TT.setSpeed(speedBefore); }
function modal(html, opts) {
  opts = opts || {};
  const m = document.createElement('div'); m.className = 'modal'; m.style.zIndex = opts.z || 55;
  m.innerHTML = `<div class="card">${html}</div>`; document.body.appendChild(m);
  const keep = TT.playing; if (keep) pause();
  m.close = () => { if (!m.parentNode) return; m.remove(); if (keep) resume(); if (opts.onClose) opts.onClose(); };
  m.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { TT.SFX.click(); m.close(); });
  return m;
}

// yes/no question inside the game (browser confirm() boxes are ugly and blocked in some frames)
function ask(title, text, yes, fn) {
  const m = modal(`<h2>${title}</h2><p>${text}</p><button class="btn o" id="ttpYes">${yes}</button><button class="btn g" data-x>Cancel</button>`, { z: 65 });
  m.querySelector('#ttpYes').onclick = () => { m.close(); fn(); };
}

// ---------------- city slots ----------------
// The game itself keeps the city you are playing in 'tyc_save'. Other cities wait in 'tyc_slot0..2'.
// Old saves keep working: an existing 'tyc_save' simply becomes slot 1.
const NS = 3, slotKey = k => 'tyc_slot' + k;
let active = clamp(ls.get('tyc_active', 0) | 0, 0, NS - 1);
function slotData(k) { return k === active ? ls.get('tyc_save', null) : ls.get(slotKey(k), null); }
function setActive(k) {
  if (k === active) return;
  const cur = ls.get('tyc_save', null);
  if (cur) ls.set(slotKey(active), cur); else ls.del(slotKey(active));
  const nx = ls.get(slotKey(k), null);
  if (nx) ls.set('tyc_save', nx); else ls.del('tyc_save');
  ls.del(slotKey(k)); active = k; ls.set('tyc_active', k);
}
function showDemo() { TT.newCity('Demo'); TT.S.demo = 1; TT.demoTown(); TT.centerOn((TT.OFF || 0) + 22, TT.N / 2 | 0); }
function playSlot(k) {
  TT.SFX.click();
  if (k !== active) { setActive(k); if (!TT.load()) return; }
  else if (!TT.S || TT.S.demo || TT.S.ch || TT.S.name !== (slotData(k) || {}).name) { if (!TT.load()) return; }
  TT.S.demo = 0; TT.offline(); TT.startPlaying();
}
function deleteSlot(k) {
  const d = slotData(k); if (!d) return; TT.SFX.click();
  ask('🗑️ Delete city?', `Delete <b>${esc(d.name)}</b> for good? This can't be undone.`, '🗑️ Delete it', () => {
    if (k === active) { ls.del('tyc_save'); showDemo(); } else ls.del(slotKey(k));
    TT.SFX.bull(); titleExtras();
  });
}
let newSlot = 0, newMode = 'normal';
function openNew(k) {
  TT.SFX.click(); newSlot = k; newMode = 'normal';
  $('mTitle').classList.add('hidden'); $('mNew').classList.remove('hidden');
  $('cityName').value = randomName(); drawModes();
}
function randomName() { const a = ['Banana', 'Sunny', 'Maple', 'Pickle', 'Rocket', 'Taco', 'Bubble', 'Crystal', 'Thunder', 'Pancake', 'Dino', 'Lucky', 'Pizza', 'Noodle', 'Cosmic', 'Turtle', 'Waffle', 'Mango', 'Pixel', 'Comet', 'Jelly', 'Rainbow'], b = ['Falls', 'Ville', 'Town', 'City', 'Springs', 'Bay', 'Heights', 'Harbor', 'Valley', 'Park', 'Island', 'Beach', 'Hills', 'Port']; return a[Math.random() * a.length | 0] + ' ' + b[Math.random() * b.length | 0]; }
function drawModes() {
  let box = $('ttpModes');
  if (!box) { box = document.createElement('div'); box.id = 'ttpModes'; $('bGoNew').parentNode.insertBefore(box, $('bGoNew')); }
  box.innerHTML = '<div class="ttp-modes">' + Object.entries(MODES).map(([id, m]) => `<button class="ttp-mode${id === newMode ? ' on' : ''}" data-m="${id}"><span>${m.ic}</span>${m.n}</button>`).join('') + `</div><div class="ttp-md">${MODES[newMode].d}</div>`;
  box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { TT.SFX.click(); newMode = b.dataset.m; drawModes(); });
}
function goNew() {
  const old = slotData(newSlot);
  if (old) return ask('🏗️ Replace city?', `Start a new city here? <b>${esc(old.name)}</b> will be replaced.`, 'Replace it', makeNew);
  makeNew();
}
function makeNew() {
  setActive(newSlot); ls.del('tyc_save');
  const m = MODES[newMode];
  TT.SFX.unlock(); TT.newCity(($('cityName').value || randomName()).trim().slice(0, 22) || randomName());
  const s = TT.S; s.mode = newMode; s.money = m.money; s.dis = m.dis; if (newMode === 'sandbox') s.sandbox = 1;
  $('mNew').classList.add('hidden'); TT.startPlaying(); TT.save(); TT.buildBar();
  welcome();
}
function titleExtras() {
  const box = $('tCont'); if (!box) return;
  $('bNew').classList.add('hidden');
  let h = '';
  for (let k = 0; k < NS; k++) {
    const d = slotData(k);
    if (d && d.name) {
      const m = modeOf(d), tro = Object.keys(d.troph || {}).length;
      h += `<div class="ttp-slot"><span class="sl-i">${d.over ? '💀' : d.won ? '🏆' : m.ic}</span><span class="sl-t"><b>${esc(d.name)}</b><small>${m.n} · 👥 ${(d.pop || 0).toLocaleString()} · Day ${d.day || 1} · 🏆 ${tro}${d.over ? ' · Bankrupt' : ''}</small></span><button class="btn b" data-p="${k}">▶ Play</button><button class="del" data-d="${k}" title="Delete city">🗑️</button></div>`;
    } else h += `<div class="ttp-slot empty"><span class="sl-i">🌱</span><span class="sl-t"><b>Empty lot ${k + 1}</b><small>Room for a new city</small></span><button class="btn" data-n="${k}">＋ New city</button></div>`;
  }
  h += `<div class="ttp-row2"><button class="btn g" id="ttpSetB">⚙️ Settings</button><button class="btn o" id="ttpFameB">🏆 Hall of Fame</button></div>`;
  box.innerHTML = h;
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => playSlot(+b.dataset.p));
  box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => deleteSlot(+b.dataset.d));
  box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => openNew(+b.dataset.n));
  $('ttpSetB').onclick = () => { TT.SFX.click(); openSettings(); };
  $('ttpFameB').onclick = () => { TT.SFX.click(); openFame(); };
  hideHud();
}
$('bGoNew').onclick = goNew;
$('bRandName').onclick = () => { TT.SFX.click(); $('cityName').value = randomName(); };

// ---------------- welcome & tutorial help ----------------
function welcome() {
  const s = S(), m = modeOf(s);
  modal(`<h2>👋 Welcome, Mayor!</h2><p><b>${esc(s.name)}</b> is just an empty field next to a highway. Let's turn it into a city!</p>
  <div class="steps">🛣️ <b>Roads</b> connect everything to the highway.<br>🏠🏪🏭 <b>Zones</b> grow homes, shops and factories by themselves.<br>⚡ <b>Power</b> is needed before anything grows.<br>😊 <b>Happy</b> people pay more taxes, so add parks and services.<br>💡 The yellow tip box tells you what your city needs.</div>
  <p style="font-size:13px">${m.ic} <b>${m.n} mode:</b> ${m.d}</p>
  ${TT.TOUCH ? '<p style="font-size:13px">📱 Move the map with two fingers, or pick 🔍 Look and drag.</p>' : '<p style="font-size:13px">⌨️ Press <b>?</b> any time to see the keyboard shortcuts.</p>'}
  <button class="btn" data-x>Let's build! ▶</button>`);
}
const TUTT = [['road'], ['R'], ['power'], ['C', 'I'], ['spd2']];
function tutHighlight() {
  document.querySelectorAll('.ttp-pulse').forEach(e => e.classList.remove('ttp-pulse'));
  const s = S(); if (!live() || s.tut >= 5 || s.sandbox && s.tut >= 5) return;
  for (const id of TUTT[s.tut] || []) {
    if (id === 'spd2') { $('spd2') && $('spd2').classList.add('ttp-pulse'); continue; }
    const t = TT.TM[id]; if (!t) continue;
    if (TT.tool === t) continue;
    let hit = null;
    document.querySelectorAll('#bar .tb').forEach(b => { if ((b.title || '').replace(/^\[\d\] /, '').startsWith(t.n + ' —')) hit = b; });
    if (hit) hit.classList.add('ttp-pulse');
    else { const tab = TT.TABS.find(x => x[0] === t.cat); document.querySelectorAll('#bar .tab').forEach(b => { if (tab && b.textContent.indexOf(tab[2]) >= 0) b.classList.add('ttp-pulse'); }); }
  }
}

// ---------------- advisor ----------------
function issues() {
  const s = S(), out = []; if (!s || !s.t) return out;
  const cov = TT.cov, N = TT.N;
  let noPw = 0, noRd = 0, fire = 0, noPol = 0, noSch = 0, noHos = 0, grown = 0, firstPw = null, firstRd = null, firstFire = null, firstPol = null, firstSch = null, firstHos = null;
  for (let k = 0; k < s.t.length; k++) {
    const q = s.t[k], i = k % N, j = k / N | 0;
    if (q.fire) { fire++; firstFire = firstFire || [i, j]; }
    if (q.k !== 'zone') continue;
    if (!q.pw) { noPw++; firstPw = firstPw || [i, j]; }
    if (!q.ra) { noRd++; firstRd = firstRd || [i, j]; }
    if (q.lv > 0 && cov) { grown++;
      if (!cov.police[k]) { noPol++; firstPol = firstPol || [i, j]; }
      if (!cov.school[k]) { noSch++; firstSch = firstSch || [i, j]; }
      if (!cov.hospital[k]) { noHos++; firstHos = firstHos || [i, j]; } }
  }
  const has = id => TT.TM[id] && (!TT.TM[id].u || s.sandbox || s.best >= TT.TM[id].u);
  if (fire) out.push({ p: 100, ic: '🔥', t: `${fire} building${fire > 1 ? 's are' : ' is'} on fire! ${has('fire') ? 'A 🚒 Fire Station nearby puts fires out.' : 'Bulldoze next to it to stop it spreading.'}`, at: firstFire, tool: has('fire') ? 'fire' : 'bull' });
  if (s.money < 0) out.push({ p: 95, ic: '💸', t: `You are in debt${s.debtDays ? ' for ' + s.debtDays + ' days' : ''}. Raise taxes, grow more homes, or visit the 🏦 Bank.`, act: 'bank' });
  if (noPw >= 3) out.push({ p: 90, ic: '⚡', t: `${noPw} zoned lots have no power. Build a power plant close to them.`, at: firstPw, tool: has('wind') && s.pop > 200 ? 'wind' : 'power' });
  if (noRd >= 3) out.push({ p: 85, ic: '🛣️', t: `${noRd} zoned lots are not next to a road, so they can't grow.`, at: firstRd, tool: 'road' });
  const unemp = s.workers - s.jobs;
  if (s.pop > 30 && unemp > 15 + s.pop * .08) out.push({ p: 80, ic: '💼', t: `${unemp.toLocaleString()} people need jobs. Zone more 🏪 shops and 🏭 factories.`, tool: s.D.I > s.D.C ? 'I' : 'C' });
  if (s.pop > 60 && s.hap < 45) out.push({ p: 75, ic: '😟', t: `People are unhappy (${s.hap}%). Add parks, services, or lower taxes.`, tool: 'park' });
  if (s.pop > 100 && noPol > grown * .3 && has('police')) out.push({ p: 70, ic: '🚓', t: `${noPol} buildings have no police nearby.`, at: firstPol, tool: 'police' });
  if (s.pop > 60 && noSch > grown * .3 && has('school')) out.push({ p: 68, ic: '🏫', t: `${noSch} buildings have no school nearby. Tall buildings need one.`, at: firstSch, tool: 'school' });
  if (s.pop > 250 && noHos > grown * .3 && has('hospital')) out.push({ p: 66, ic: '🏥', t: `${noHos} buildings have no hospital nearby.`, at: firstHos, tool: 'hospital' });
  if ((s.jam || 0) > .35 && s.pop > 150) out.push({ p: 60, ic: '🚦', t: 'Traffic jams! Add more roads' + (has('bus') ? ', a 🚌 Bus Depot' : '') + (has('train') ? ' or a 🚆 Train Station' : '') + '.', tool: has('bus') ? 'bus' : 'road' });
  const D = s.D || {};
  if (D.R > .55) out.push({ p: 50, ic: '🏠', t: 'Lots of people want to move in. Zone more homes!', tool: 'R' });
  if (D.C > .55 && s.pop > 20) out.push({ p: 48, ic: '🏪', t: 'Shoppers want more shops. Zone some!', tool: 'C' });
  if (D.I > .55 && s.pop > 20) out.push({ p: 46, ic: '🏭', t: 'Businesses want factories. Zone some!', tool: 'I' });
  if (s.loan > 0) out.push({ p: 20, ic: '🏦', t: `You owe the bank ${fmt(s.loan)} (paying ${fmt(s.loanPay || 0)} a day).`, act: 'bank' });
  if (s.inc < 0 && s.money >= 0 && s.pop > 0) out.push({ p: 40, ic: '📉', t: `You lose ${fmt(-s.inc)} every day. Grow your city or cut costly buildings.`, act: 'report' });
  return out.sort((a, b) => b.p - a.p);
}
function fixIssue(x) {
  TT.SFX.click();
  if (x.act === 'bank') return openBank(); if (x.act === 'report') return openReport();
  if (x.tool && TT.TM[x.tool]) TT.selTool(x.tool);
  if (x.at) TT.flyTo(x.at[0], x.at[1]);
}
let tipEl = null, tipCache = [], tipAcc = 0;
function drawTip() {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.id = 'ttpTip'; document.body.appendChild(tipEl); }
  const s = S();
  if (!live()) { tipEl.style.display = 'none'; return; }
  const goal = $('goal'), r = goal.getBoundingClientRect(), small = innerWidth <= 700;
  if (small) { tipEl.style.top = 'auto'; tipEl.style.bottom = (innerHeight - r.top + 6) + 'px'; } else { tipEl.style.bottom = 'auto'; tipEl.style.top = (r.bottom + 6) + 'px'; }
  let html = '';
  if (s.tut < 5) html = `<span>🎓 Follow the flashing button!</span><button class="g" id="ttpSkip">Skip tutorial</button>`;
  else if (SET.advisor && tipCache.length) { const x = tipCache[0]; html = `<span>${x.ic} ${x.t}</span>` + (x.tool || x.at || x.act ? '<button id="ttpFix">Fix</button>' : ''); }
  if (!html) { tipEl.style.display = 'none'; return; }
  if (tipEl.dataset.h !== html) { tipEl.innerHTML = html; tipEl.dataset.h = html;
    const sk = $('ttpSkip'); if (sk) sk.onclick = e => { e.stopPropagation(); TT.SFX.click(); S().tut = 5; S().tutDone = 1; TT.toast('🎓 Tutorial skipped. The 💡 tips will still help you.'); };
    const fx = $('ttpFix'); if (fx) fx.onclick = e => { e.stopPropagation(); fixIssue(tipCache[0]); };
    tipEl.onclick = () => { if (S().tut >= 5) openAdvisor(); };
  }
  tipEl.style.display = 'flex';
}
function openAdvisor() {
  TT.SFX.click(); const list = issues();
  const m = modal(`<h2>💡 Advisor</h2>${list.length ? list.map((x, k) => `<div class="ttp-iss">${x.ic}<span>${x.t}</span>${x.tool || x.at || x.act ? `<button data-f="${k}">Fix</button>` : ''}</div>`).join('') : '<p>Everything looks great! Keep growing. 😎</p>'}<button class="btn" data-x>OK</button>`);
  m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { m.close(); fixIssue(list[+b.dataset.f]); });
}

// ---------------- history, year report, bank, bankruptcy ----------------
const YEAR = 120;
function sample(s) {
  s.hist = s.hist || [];
  if (s.day % 3 && s.hist.length) return;
  s.hist.push([s.day, s.pop, Math.round(s.money), s.hap, Math.round(s.inc)]);
  if (s.hist.length > 360) s.hist = s.hist.filter((_, k) => k % 2 === 0 || k === s.hist.length - 1);
}
function yearStart(s) { s.yr = { d: s.day, p: s.pop, m: Math.round(s.money), e: s.earned || 0, hs: 0, n: 0, jam: 0, dis: (s.stats && s.stats.dis) || 0, tro: Object.keys(s.troph || {}).length }; }
function gradeYear(s) {
  const y = s.yr, n = Math.max(1, y.n), hap = y.hs / n, jam = y.jam / n;
  const growth = s.pop - y.p, rel = y.p > 0 ? growth / y.p : (s.pop > 0 ? 1 : 0);
  const earned = (s.earned || 0) - y.e;
  let pts = 0;
  pts += rel >= .2 ? 35 : rel >= .05 ? 28 : rel >= -.02 ? 22 : rel >= -.1 ? 12 : 4;        // growth (steady is fine)
  pts += hap >= 75 ? 30 : hap >= 62 ? 24 : hap >= 50 ? 17 : hap >= 40 ? 10 : 4;            // happiness
  pts += s.money >= 0 && s.inc > 0 ? 20 : s.money >= 0 ? 12 : 3;                           // money
  pts += jam < .15 ? 15 : jam < .3 ? 11 : jam < .45 ? 6 : 2;                                // traffic
  const G = pts >= 92 ? 'A+' : pts >= 80 ? 'A' : pts >= 68 ? 'B' : pts >= 55 ? 'C' : pts >= 40 ? 'D' : 'F';
  const base = { 'A+': 3000, A: 2000, B: 1200, C: 600, D: 0, F: 0 }[G];
  const bonus = s.sandbox ? 0 : Math.round(base * (1 + s.pop / 800) * modeOf(s).inc / 100) * 100;
  return { G, pts, hap: Math.round(hap), jam, growth, earned: Math.round(earned), bonus, pop: s.pop, year: Math.round(s.day / YEAR) };
}
const GCOL = { 'A+': '#1aa84a', A: '#2ab85a', B: '#3a8aff', C: '#e8a01a', D: '#e8701a', F: '#d82a2a' };
function yearReport(s) {
  const r = gradeYear(s); s.grades = s.grades || []; s.grades.push([r.year, r.G, r.pop]); if (s.grades.length > 60) s.grades.shift();
  if (r.bonus) s.money += r.bonus;
  const msg = { 'A+': 'Amazing year! People are cheering in the streets!', A: 'A great year for the city!', B: 'A good year. Keep it up!', C: 'An okay year. Check the 💡 tips to do better.', D: 'A rough year. People are worried.', F: 'A terrible year. Time to turn things around!' }[r.G];
  TT.SFX.unlock(); if (r.G[0] === 'A') TT.confetti();
  modal(`<h2>📋 Year ${r.year} Report Card</h2><div class="ttp-grade" style="color:${GCOL[r.G]}">${r.G}</div><p><b>${msg}</b></p>
  <table class="ttp-tbl"><tr><td>👥 Population</td><td>${r.pop.toLocaleString()} (${r.growth >= 0 ? '+' : ''}${r.growth.toLocaleString()})</td></tr><tr><td>😊 Average happiness</td><td>${r.hap}%</td></tr><tr><td>💰 Money earned this year</td><td>${fmt(r.earned)}</td></tr><tr><td>🚦 Traffic</td><td>${r.jam < .15 ? 'Smooth' : r.jam < .35 ? 'Busy' : 'Jammed'}</td></tr></table>
  ${r.bonus ? `<p>🎁 The people send a thank-you gift: <b style="color:#1a8a3a">+${fmt(r.bonus)}</b></p>` : ''}<button class="btn" data-x>Next year ▶</button>`);
  yearStart(s);
}
function loanMax(s) { return Math.round((4000 + s.pop * 25 + Math.max(0, s.inc) * 30) / 500) * 500; }
function borrow(s, amt, rescue) {
  const owe = Math.round(amt * (rescue ? 1.25 : 1.1));
  s.loan = (s.loan || 0) + owe; s.loanPay = Math.max(5, Math.ceil(s.loan / 100)); s.money += amt;
  TT.SFX.cash(); TT.toast(`🏦 Borrowed <b>${fmt(amt)}</b>. You pay back ${fmt(owe)} over time.`);
}
function openBank() {
  TT.SFX.click(); const s = S(); if (!s || s.demo) return;
  if (s.sandbox) { modal('<h2>🏦 Bank</h2><p>Sandbox cities have endless money. No loans needed!</p><button class="btn" data-x>OK</button>'); return; }
  const max = loanMax(s), left = Math.max(0, max - (s.loan || 0));
  const opts = [.25, .5, 1].map(f => Math.round(left * f / 500) * 500).filter((v, k, a) => v >= 500 && a.indexOf(v) === k);
  const m = modal(`<h2>🏦 Bank</h2><p>Borrow money now and pay it back a little every day. Each loan costs 10% extra.</p>
  <table class="ttp-tbl"><tr><td>You owe</td><td>${fmt(s.loan || 0)}</td></tr><tr><td>Daily payment</td><td>${fmt(s.loan ? s.loanPay : 0)}</td></tr><tr><td>You can still borrow</td><td>${fmt(left)}</td></tr></table>
  ${opts.map(v => `<button class="btn b" data-b="${v}">Borrow ${fmt(v)}</button>`).join('') || '<p>The bank will lend more once your city grows.</p>'}
  ${s.loan > 0 ? `<button class="btn o" id="ttpRepay">Pay it all back (${fmt(s.loan)})</button>` : ''}<button class="btn g" data-x>Close</button>`);
  m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { borrow(s, +b.dataset.b); m.close(); });
  const rp = m.querySelector('#ttpRepay'); if (rp) rp.onclick = () => { if (s.money < s.loan) { TT.SFX.no(); TT.toast('💸 Not enough money to pay it all back yet.'); return; } s.money -= s.loan; s.loan = 0; s.loanPay = 0; TT.SFX.cash(); TT.toast('🏦 Loan paid off! 🎉'); m.close(); };
}
const BROKE_DAYS = 45;
function checkDebt(s) {
  const m = modeOf(s);
  if (s.money < 0) s.debtDays = (s.debtDays || 0) + 1; else { s.debtDays = 0; return; }
  if (!m.broke) return;
  const left = BROKE_DAYS - s.debtDays;
  if (left === 30 || left === 15 || left === 5) TT.toast(`🏦 ${left} days left to get out of debt, or ${m.broke === 2 ? 'your city goes bankrupt!' : 'the bank steps in.'}`);
  if (left > 0 || s.money > -300) return;
  if (m.broke === 1) {
    const amt = Math.round((-s.money + 1500) / 100) * 100; borrow(s, amt, true); s.debtDays = 0;
    TT.SFX.siren(); modal(`<h2>🏦 The bank stepped in!</h2><p>${esc(s.name)} was in debt for too long, so the bank paid your bills with a rescue loan of <b>${fmt(amt)}</b>.</p><p>You owe <b>${fmt(s.loan)}</b> now and pay it back every day. Try to earn more than you spend!</p><button class="btn" data-x>I'll do better</button>`);
  } else gameOver(s);
}
function gameOver(s) {
  s.over = s.day; TT.save(); TT.SFX.boom();
  const m = modal(`<h2>💀 Bankrupt!</h2><p><b>${esc(s.name)}</b> ran out of money and the bank closed the city.</p><table class="ttp-tbl"><tr><td>👥 Best population</td><td>${s.best.toLocaleString()}</td></tr><tr><td>📅 Days</td><td>${s.day}</td></tr><tr><td>🏆 Trophies</td><td>${Object.keys(s.troph || {}).length}</td></tr></table><p style="font-size:13px">Hard mode is tough! Try again, or pick Normal mode for rescue loans.</p><button class="btn" id="ttpRetry">🏗️ Build a new city here</button><button class="btn g" id="ttpToTitle">🏠 Title screen</button>`, { z: 60 });
  m.querySelector('#ttpRetry').onclick = () => { m.close(); TT.titleScreen(); openNew(active); };
  m.querySelector('#ttpToTitle').onclick = () => { m.close(); TT.titleScreen(); };
}

// ---------------- win & Hall of Fame ----------------
function stars(day) { return day <= 360 ? 3 : day <= 720 ? 2 : 1; } // 3 years, 6 years
function recordWin(s) {
  if (s.fame || s.sandbox) { s.fame = 1; return; }
  s.fame = 1; const st = stars(s.won);
  const fame = ls.get('tyc_fame', []); fame.push({ n: s.name, m: s.mode || 'normal', d: s.won, p: s.pop, s: st, t: Date.now() });
  fame.sort((a, b) => b.s - a.s || a.d - b.d); ls.set('tyc_fame', fame.slice(0, 10));
  TT.showMsg('⭐ Tycoon Rating', `<div class="ttp-stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>You won in <b>${s.won} days</b> on ${modeOf(s).ic} ${modeOf(s).n} mode.<br>${st < 3 ? `Win within ${st === 1 ? 6 : 3} years (${st === 1 ? 720 : 360} days) for ${st + 1} stars!` : 'A perfect tycoon! 👑'}<br><br>${esc(s.name)} is now in the 🏆 Hall of Fame.`);
}
function openFame() {
  const f = ls.get('tyc_fame', []);
  modal(`<h2>🏆 Hall of Fame</h2>${f.length ? '<div class="ttp-fame">' + f.map((x, k) => `<div>${k + 1}. <b>${esc(x.n)}</b> ${'⭐'.repeat(x.s)}<br><small>${(MODES[x.m] || MODES.normal).ic} ${(MODES[x.m] || MODES.normal).n} · won on day ${x.d} · 👥 ${x.p.toLocaleString()}</small></div>`).join('') + '</div>' : '<p>No cities yet! Build the 🏙️ Tycoon Tower to get your city in here.</p><p style="font-size:13px">⭐⭐⭐ win within 3 years (360 days) · ⭐⭐ within 6 years · ⭐ any time</p>'}<button class="btn" data-x>Back</button>`);
}

// ---------------- the daily hook ----------------
on('day', () => {
  const s = S(); if (!s || s.demo) return;
  const m = modeOf(s);
  if (s.sandbox) { if (s.money < 5e6) s.money = 9999999; }
  else if (m.inc !== 1 && s.inc > 0) { const extra = s.inc * (m.inc - 1); s.money += extra; s.inc += extra; }
  if (m.big) { s.bigCost = Math.round(s.pop * s.pop / m.big); s.money -= s.bigCost; s.inc -= s.bigCost; } // Hard: big cities cost more to run
  if (m.disRate && s.dis && s.best >= 80 && Math.random() < m.disRate - 1) s.nextDis--;
  if (s.loan > 0) { const pay = Math.min(s.loan, s.loanPay || Math.ceil(s.loan / 100)); s.money -= pay; s.loan -= pay; s.inc -= pay; if (s.loan <= 0) { s.loan = 0; s.loanPay = 0; TT.toast('🏦 Loan paid off! 🎉'); } }
  if (!s.yr) yearStart(s);
  s.yr.hs += s.hap; s.yr.n++; s.yr.jam += s.jam || 0;
  sample(s);
  if (s.day - s.yr.d >= YEAR && !s.over) yearReport(s);
  if (!s.over) checkDebt(s);
  if (s.won && !s.fame && !s.ch) recordWin(s);
  if (s.tut >= 5 && !s.tutDone) { s.tutDone = 1; if (!s.sandbox) s.money += 500; TT.SFX.unlock(); TT.showMsg('🎓 Tutorial complete!', 'Your town is alive! From now on the <b>🎯 goal box</b> shows your next population goal and the <b>💡 tip box</b> tells you what your city needs.<br><br>' + (s.sandbox ? '' : 'Bonus: <b style="color:#1a8a3a">+$500</b><br><br>') + 'Every 120 days you get a 📋 report card. Win by building the 🏙️ Tycoon Tower!'); }
  if (s.day % 2 === 0) tipCache = issues();
});
on('start', () => {
  const s = S(); if (!s) return;
  if (!s.mode) s.mode = 'normal';
  if (!s.yr) yearStart(s);
  if (s.tutDone == null) s.tutDone = s.tut >= 5 ? 1 : 0; // old cities already finished the tutorial
  tipCache = issues(); showHud();
  if (s.over) setTimeout(() => gameOver(s), 50);
  else if (TT.TOUCH && !ls.get('tyc_touchtip', 0)) { ls.set('tyc_touchtip', 1); TT.toast('📱 Two fingers move and zoom the map. The ＋ − buttons zoom too.'); }
  music.start();
});
on('title', () => { titleExtras(); music.start(); });

// ---------------- extra menu buttons ----------------
(function menuExtras() {
  const card = $('bTroph') && $('bTroph').parentNode; if (!card) return;
  const add = (id, cls, txt, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.id = id; b.innerHTML = txt; b.onclick = () => { TT.SFX.click(); $('mMenu').classList.add('hidden'); resume(); fn(); }; card.insertBefore(b, $('bTroph')); };
  add('ttpRepB', 'b', '📊 City report', openReport);
  add('ttpBankB', 'g', '🏦 Bank', openBank);
  add('ttpAdvB', 'g', '💡 Advisor', openAdvisor);
  add('ttpSetM', 'g', '⚙️ Settings', openSettings);
  // pause the city while the menu is open
  $('menuB').addEventListener('click', () => pause());
  for (const id of ['bClose', 'bTitle', 'bTroph']) $(id).addEventListener('click', () => resume());
  $('bTrophX').addEventListener('click', () => pause());
  // the 'tSnd' toggle in the menu now lives in Settings; keep it working
  // show the city's mode in the menu stats
  $('menuB').addEventListener('click', () => { const s = S(); if (!s) return; const el = $('mStats'); if (el) el.innerHTML += `<br>${modeOf(s).ic} ${modeOf(s).n} mode` + (s.loan ? ` · 🏦 owe ${fmt(s.loan)}` : ''); });
  if (S() && S().sandbox) {}
})();

// ---------------- city report ----------------
function chart(cv, data, col, label, fmtV) {
  const g = cv.getContext('2d'), W = cv.width = cv.clientWidth * 2 || 600, H = cv.height = 192;
  g.clearRect(0, 0, W, H);
  if (data.length < 2) { g.fillStyle = '#8a9aaa'; g.font = '700 22px system-ui'; g.fillText(label + ': not enough days yet', 14, H / 2); return; }
  let lo = Math.min(0, ...data.map(d => d[1])), hi = Math.max(...data.map(d => d[1])); if (hi === lo) hi = lo + 1;
  const d0 = data[0][0], d1 = data[data.length - 1][0] || 1, X = d => 10 + (d - d0) / Math.max(1, d1 - d0) * (W - 20), Y = v => H - 22 - (v - lo) / (hi - lo) * (H - 52);
  if (lo < 0) { g.strokeStyle = '#d8a0a0'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); g.setLineDash([]); }
  g.beginPath(); data.forEach(([d, v], k) => k ? g.lineTo(X(d), Y(v)) : g.moveTo(X(d), Y(v)));
  g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
  g.lineTo(X(d1), H - 22); g.lineTo(X(d0), H - 22); g.closePath(); g.globalAlpha = .12; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#3a4a5a'; g.font = '800 22px system-ui'; g.fillText(label + ': ' + fmtV(data[data.length - 1][1]), 14, 26);
  g.fillStyle = '#8a9aaa'; g.font = '700 18px system-ui'; g.fillText('Day ' + d0, 10, H - 2); const t = 'Day ' + d1; g.fillText(t, W - 10 - g.measureText(t).width, H - 2);
}
function openReport() {
  const s = S(); if (!s) return; const h = s.hist || [];
  const y = s.yr || { d: s.day }, left = YEAR - (s.day - y.d), r = s.yr ? gradeYear(s) : null;
  const m = modal(`<h2>📊 ${esc(s.name)}</h2><p style="font-size:13px">${modeOf(s).ic} ${modeOf(s).n} mode · Day ${s.day} · next 📋 report card in ${Math.max(0, left)} days${r ? ` · on track for <b style="color:${GCOL[r.G]}">${r.G}</b>` : ''}</p>
  <canvas class="ttp-chart" id="ttpC1"></canvas><canvas class="ttp-chart" id="ttpC2"></canvas><canvas class="ttp-chart" id="ttpC3"></canvas>
  <table class="ttp-tbl"><tr><td>💼 Jobs / workers</td><td>${(s.jobs || 0).toLocaleString()} / ${(s.workers || 0).toLocaleString()}</td></tr><tr><td>📈 Money per day</td><td>${fmt(s.inc || 0)}</td></tr><tr><td>💸 Taxes</td><td>${TT.TAX[s.tax].n} ${TT.TAX[s.tax].p}%</td></tr>${s.loan ? `<tr><td>🏦 Loan</td><td>${fmt(s.loan)}</td></tr>` : ''}${s.bigCost ? `<tr><td>🏙️ Big city costs</td><td>${fmt(s.bigCost)}/day</td></tr>` : ''}<tr><td>🏗️ Buildings built</td><td>${(s.stats.built || 0).toLocaleString()}</td></tr><tr><td>☄️ Disasters survived</td><td>${(s.stats.dis || 0)}</td></tr></table>
  ${(s.grades || []).length ? '<p><b>Past report cards:</b> ' + s.grades.slice(-12).map(g => `<span style="color:${GCOL[g[1]]};font-weight:900">Y${g[0]} ${g[1]}</span>`).join(' · ') + '</p>' : ''}
  <button class="btn" data-x>Back to the city</button>`);
  setTimeout(() => {
    chart(m.querySelector('#ttpC1'), h.map(x => [x[0], x[1]]), '#3a8aff', '👥 People', v => Math.round(v).toLocaleString());
    chart(m.querySelector('#ttpC2'), h.map(x => [x[0], x[2]]), '#2a9a3a', '💰 Money', v => fmt(v));
    chart(m.querySelector('#ttpC3'), h.map(x => [x[0], x[3]]), '#e8a01a', '😊 Happiness', v => Math.round(v) + '%');
  }, 0);
}

// ---------------- settings ----------------
function openSettings() {
  const s = S(), inCity = live();
  const seg = (k, vals) => `<span class="ttp-seg">${vals.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${SET[k] === v ? 'on' : ''}">${t}</button>`).join('')}</span>`;
  const m = modal(`<h2>⚙️ Settings</h2>
  <div class="ttp-set"><span>🎵 Music</span>${seg('music', [[true, 'ON'], [false, 'OFF']])}</div>
  <div class="ttp-set"><span>🎵 Music volume</span><input type="range" min="0" max="100" id="ttpMV" value="${Math.round(SET.mvol * 100)}"></div>
  <div class="ttp-set"><span>🔊 Sound effects</span><span class="ttp-seg"><button id="ttpSfx" class="${TT.SOUND ? 'on' : ''}">${TT.SOUND ? 'ON' : 'OFF'}</button></span></div>
  <div class="ttp-set"><span>🔊 Effects volume</span><input type="range" min="0" max="100" id="ttpSV" value="${Math.round(SET.svol * 100)}"></div>
  <div class="ttp-set"><span>💡 Advisor tips</span>${seg('advisor', [[true, 'ON'], [false, 'OFF']])}</div>
  <div class="ttp-set"><span>🗺️ Minimap</span>${seg('map', [[true, 'ON'], [false, 'OFF']])}</div>
  <div class="ttp-set"><span>📱 Zoom buttons</span>${seg('pad', [['auto', 'Auto'], ['on', 'ON'], ['off', 'OFF']])}</div>
  ${inCity && !s.sandbox ? `<div class="ttp-set"><span>☄️ Disasters in this city</span><span class="ttp-seg"><button id="ttpDis" class="${s.dis ? 'on' : ''}">${s.dis ? 'ON' : 'OFF'}</button></span></div>` : ''}
  ${inCity && s.sandbox ? '<button class="btn o" id="ttpDisNow">☄️ Start a disaster now</button>' : ''}
  <button class="btn g" id="ttpKeys">⌨️ Keyboard shortcuts</button><button class="btn" data-x>Done</button>`);
  m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, raw = b.dataset.v; SET[k] = raw === 'true' ? true : raw === 'false' ? false : raw; saveSet(); TT.SFX.click(); m.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); applySet(); });
  m.querySelector('#ttpMV').oninput = e => { SET.mvol = e.target.value / 100; saveSet(); applySet(); };
  m.querySelector('#ttpSV').oninput = e => { SET.svol = e.target.value / 100; saveSet(); applySet(); };
  m.querySelector('#ttpSV').onchange = () => TT.SFX.cash();
  m.querySelector('#ttpSfx').onclick = e => { TT.SOUND = !TT.SOUND; ls.set('tyc_snd', TT.SOUND); e.target.textContent = TT.SOUND ? 'ON' : 'OFF'; e.target.classList.toggle('on', TT.SOUND); TT.SFX.click(); };
  const d = m.querySelector('#ttpDis'); if (d) d.onclick = () => { s.dis = !s.dis; d.textContent = s.dis ? 'ON' : 'OFF'; d.classList.toggle('on', s.dis); };
  const dn = m.querySelector('#ttpDisNow'); if (dn) dn.onclick = () => { m.close(); TT.disaster(); };
  m.querySelector('#ttpKeys').onclick = () => { m.close(); openKeys(); };
}
function applySet() {
  if (TT.master) TT.master.gain.value = .4 * SET.svol / .8;
  music.vol();
  showHud();
}
function openKeys() {
  modal(`<h2>⌨️ Shortcuts</h2><div class="ttp-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: move the map<br><kbd>+</kbd> <kbd>−</kbd> or mouse wheel: zoom<br><kbd>Tab</kbd>: next toolbar tab · <kbd>1</kbd>–<kbd>9</kbd>: pick a tool<br><kbd>Space</kbd> or <kbd>P</kbd>: pause · <kbd>F</kbd>: fast forward<br><kbd>Esc</kbd>: back to 🔍 Look<br><kbd>M</kbd>: minimap · <kbd>R</kbd>: city report · <kbd>B</kbd>: bank<br><kbd>?</kbd>: this list<br>Right-drag or middle-drag: move the map with any tool</div><button class="btn" data-x>OK</button>`);
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') { const ms = [...document.querySelectorAll('.modal')].filter(m => m.close); if (ms.length) { ms[ms.length - 1].close(); return; } }
  if (!live() || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  if (document.querySelector('.modal:not(.hidden)')) return;
  const k = e.key;
  if (k === '?' || (k === '/' && e.shiftKey)) openKeys();
  else if (k === 'p' || k === 'P') TT.setSpeed(TT.speed ? 0 : 1);
  else if (k === 'f' || k === 'F') TT.setSpeed(TT.speed === 2 ? 1 : 2);
  else if (k === 'm' || k === 'M') { SET.map = !SET.map; saveSet(); showHud(); }
  else if (k === 'r' || k === 'R') openReport();
  else if (k === 'b' || k === 'B') openBank();
});

// ---------------- minimap & zoom buttons ----------------
let mapCv = null, mapOff = null, padEl = null;
const MAPW = 150;
function hideHud() { if (mapCv) mapCv.style.display = 'none'; if (padEl) padEl.style.display = 'none'; if (tipEl) tipEl.style.display = 'none'; }
function showHud() {
  if (!live()) return hideHud();
  if (!padEl) {
    padEl = document.createElement('div'); padEl.id = 'ttpPad';
    padEl.innerHTML = '<button id="ttpZi" title="Zoom in">＋</button><button id="ttpZo" title="Zoom out">−</button><button id="ttpHome" title="Go to city center">🎯</button><button id="ttpMapB" title="Minimap">🗺️</button>';
    document.body.appendChild(padEl);
    const zoom = f => { TT.cam.z = clamp(TT.cam.z * f, .35, 2.5); TT.SFX.click(); };
    $('ttpZi').onclick = () => zoom(1.25); $('ttpZo').onclick = () => zoom(1 / 1.25);
    $('ttpHome').onclick = () => { TT.SFX.click(); const c = cityCenter(); TT.flyTo(c[0], c[1]); };
    $('ttpMapB').onclick = () => { TT.SFX.click(); SET.map = !SET.map; saveSet(); showHud(); };
  }
  padEl.style.display = padOn() ? 'flex' : 'none';
  $('ttpMapB').classList.toggle('on', !!SET.map);
  if (!mapCv) {
    mapCv = document.createElement('canvas'); mapCv.id = 'ttpMap'; document.body.appendChild(mapCv);
    const jump = e => { const r = mapCv.getBoundingClientRect(), f = mapScale(); TT.cam.x = (e.clientX - r.left - MAPW / 2) / f; TT.cam.y = (e.clientY - r.top - 6) / f; };
    let down = false;
    mapCv.addEventListener('pointerdown', e => { down = true; mapCv.setPointerCapture && mapCv.setPointerCapture(e.pointerId); jump(e); e.stopPropagation(); });
    mapCv.addEventListener('pointermove', e => { if (down) jump(e); });
    mapCv.addEventListener('pointerup', () => { down = false; });
  }
  mapCv.style.display = SET.map ? 'block' : 'none';
}
function cityCenter() { const s = S(), N = TT.N; let si = 0, sj = 0, n = 0; s.t.forEach((q, k) => { if (q.k === 'zone' || q.k === 'b') { si += k % N; sj += k / N | 0; n++; } }); return n ? [si / n, sj / n] : [(TT.OFF || 0) + 16, N / 2 | 0]; }
// minimap is drawn as a diamond like the game view: world x = (i-j)*HW, y = (i+j)*HH
const mapScale = () => (MAPW - 12) / (2 * TT.N * TT.HW);
const MCOL = { road: '#5a6068', tree: '#2f7a2f', rub: '#8a6a4a' }, ZCOL = { R: '#3ac85a', C: '#3a8aff', I: '#ffb81a' };
function drawMap() {
  if (!mapCv || mapCv.style.display === 'none') return;
  const info = $('info'); mapCv.style.visibility = info && !info.classList.contains('hidden') ? 'hidden' : 'visible';
  const s = S(), N = TT.N, f = mapScale(), H = Math.ceil(N * TT.HH * 2 * f) + 12;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (mapCv.width !== MAPW * dpr) { mapCv.width = MAPW * dpr; mapCv.height = H * dpr; mapCv.style.width = MAPW + 'px'; mapCv.style.height = H + 'px'; }
  if (!mapOff || mapOff.width !== N) { mapOff = document.createElement('canvas'); mapOff.width = N; mapOff.height = N; }
  const og = mapOff.getContext('2d'), img = og.createImageData(N, N), D = img.data;
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const winter = TT.season() === 3;
  for (let k = 0; k < s.t.length; k++) {
    const q = s.t[k]; let c;
    if (q.fire) c = '#ff3a1a';
    else if (q.k === 'road') c = q.g === 1 ? '#8a8a90' : MCOL.road;
    else if (q.k === 'zone') c = q.lv ? ZCOL[q.z] : shadeHex(ZCOL[q.z]);
    else if (q.k === 'b') c = '#c84aff';
    else if (q.k === 'tree') c = MCOL.tree;
    else if (q.k === 'rub') c = MCOL.rub;
    else c = q.g === 1 ? '#3a8ad8' : q.g === 2 ? '#e8d8a0' : winter ? '#e4ebf0' : '#6cc04a';
    let [r, g2, b] = hex(c); if (TT.owned && q.g !== 1 && !TT.owned(k % N, k / N | 0)) { r = r * .45 + 236 * .55 | 0; g2 = g2 * .45 + 242 * .55 | 0; b = b * .45 + 255 * .55 | 0; } // land for sale looks misty
    D[k * 4] = r; D[k * 4 + 1] = g2; D[k * 4 + 2] = b; D[k * 4 + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  const g = mapCv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, MAPW, H);
  // tile (i,j) -> (MAPW/2 + (i-j)*HW*f, 6 + (i+j)*HH*f)
  const a = TT.HW * f, b = TT.HH * f;
  g.save(); g.setTransform(dpr * a, dpr * b, -dpr * a, dpr * b, dpr * MAPW / 2, dpr * 6); g.imageSmoothingEnabled = false; g.drawImage(mapOff, 0, 0); g.restore();
  const vw = innerWidth / TT.cam.z * f, vh = innerHeight / TT.cam.z * f, cx = MAPW / 2 + TT.cam.x * f, cy = 6 + TT.cam.y * f;
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(cx - vw / 2, cy - vh / 2, vw, vh);
}
function shadeHex(c) { const n = parseInt(c.slice(1), 16), m = v => Math.round(v * .55 + 255 * .45); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(m).map(v => v.toString(16).padStart(2, '0')).join(''); }

// ---------------- music ----------------
// A gentle looping tune made on the fly. Changes with the seasons and gets softer at night.
const music = (function () {
  let gain = null, timer = 0, step = 0, nextT = 0, started = false;
  const KEYS = [[0, 4, 7, 11], [2, 5, 9, 12], [4, 7, 11, 14], [5, 9, 12, 16]]; // Cmaj7 Dm7 Em7 Fmaj7 shapes
  const PROG = [[0, 5, 3, 4], [0, 3, 5, 4], [5, 3, 0, 4], [0, 4, 5, 3]]; // per season: degrees
  const DEG = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  const hz = n => 261.63 * Math.pow(2, n / 12);
  function vol() { if (gain && TT.AC) gain.gain.setTargetAtTime(SET.music ? SET.mvol * .22 : 0, TT.AC.currentTime, .3); }
  function note(f, t, d, type, v) { const a = TT.AC, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(gain); o.start(t); o.stop(t + d + .05); }
  function tick() {
    const a = TT.AC; if (!a || a.state !== 'running' || !SET.music) return;
    if (!gain) { gain = a.createGain(); gain.gain.value = 0; gain.connect(a.destination); vol(); nextT = a.currentTime + .1; }
    const s = TT.S, se = s && s.day ? TT.season() : 0, beat = .36;
    while (nextT < a.currentTime + .5) {
      const bar = (step >> 3) % 4, b8 = step % 8, root = DEG[PROG[se][bar]] - 12, ch = [0, 2, 4, 6].map(k => DEG[(PROG[se][bar] + k) % 7] + (PROG[se][bar] + k >= 7 ? 12 : 0) - 12);
      if (b8 === 0) { ch.forEach((n, k) => note(hz(n), nextT, beat * 7.5, 'triangle', .05 - k * .006)); note(hz(root - 12), nextT, beat * 3.5, 'sine', .12); }
      if (b8 === 4) note(hz(root - 12 + 7), nextT, beat * 3, 'sine', .08);
      const play = (step * 7 + bar * 3) % 5 !== 1 && (b8 % 2 === 0 || Math.random() < .35);
      if (play) { const n = PENTA[(step * 3 + bar * 2 + (Math.random() * 3 | 0)) % PENTA.length]; note(hz(n + (se === 3 ? 12 : 0)), nextT, beat * 1.6, se === 1 ? 'square' : 'sine', se === 1 ? .018 : .045); }
      if (b8 % 2 === 1 && Math.random() < .5) note(hz(ch[step % 4] + 12), nextT, beat * .5, 'triangle', .018);
      nextT += beat; step++;
    }
  }
  return { start() { if (started) return; started = true; timer = setInterval(tick, 120); }, vol, tick };
})();

// ---------------- frame loop ----------------
let acc = 0, accMap = 0, lastT = performance.now(), masterSet = null;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(.2, (ts - lastT) / 1000); lastT = ts;
  if (TT.master && TT.master !== masterSet) { masterSet = TT.master; applySet(); }
  if ((acc += dt) > .3) { acc = 0; if (live()) { drawTip(); tutHighlight(); } else if (tipEl) tipEl.style.display = 'none'; }
  if ((accMap += dt) > .4) { accMap = 0; if (live()) drawMap(); }
}
requestAnimationFrame(frame);

// the game drew its title before this file loaded
applySet();
if (!TT.playing) titleExtras();
music.start();
// browsers only allow sound after a tap or key press
const wake = () => { if (SET.music && !TT.AC) TT.au(); };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
window.TTPlus = { MODES, SET, issues, gradeYear, yearReport, openReport, openBank, openSettings, openFame, openAdvisor, setActive, slotData, playSlot, goNew, openNew, music, drawMap, get active() { return active; } };
})();
