// casino-plus.js: extra games and features for the Gambling Simulator (casino.html).
// Play money only. Loaded after the main casino script; it uses that script's shared helpers
// (game, take, pay, betBox, toast, sfx, BAL, ST ...) and adds:
//   new games: Craps, Scratch Cards, Horse Race, Tower
//   daily bonus with a streak, VIP levels (by total bet) that unlock table colors,
//   achievements, per-game stats, win pop-ups and coin showers, and a mute button.
(function () {
  'use strict';
  if (typeof game !== 'function' || typeof take !== 'function' || !document.getElementById('view')) return;
  if (window.__gsPlus) return; window.__gsPlus = true;

  // ---------- saved data ----------
  const firstRun = (() => { try { return localStorage.getItem('gsp') == null; } catch (e) { return false; } })();
  let quiet = firstRun; // on the very first visit, quietly credit what the player already did
  const D = Object.assign({ g: {}, ach: {}, daily: { last: '', streak: 0, total: 0 }, low: false, felt: 'green', mute: false, passRun: 0, played: [] }, ld('gsp', {}));
  if (!D.g || typeof D.g !== 'object') D.g = {};
  if (!D.ach || typeof D.ach !== 'object') D.ach = {};
  if (!Array.isArray(D.played)) D.played = [];
  const saveP = () => sv('gsp', D);
  const NEW_IDS = ['craps', 'scratch', 'horses', 'tower'];

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent = `
  .gsp-pill { display:flex; align-items:center; gap:6px; background:var(--panel2); border-radius:8px; padding:7px 11px; font-weight:700; font-size:13px; white-space:nowrap; }
  .gsp-bar { display:grid; grid-template-columns: 1.1fr 1.2fr 1fr; gap:12px; margin-bottom:18px; }
  @media (max-width: 820px) { .gsp-bar { grid-template-columns: 1fr; } .gsp-pill.vipname { display:none; } }
  .gsp-card { background:var(--panel); border:1px solid var(--line); border-radius:14px; padding:14px 16px; display:flex; flex-direction:column; gap:8px; justify-content:center; }
  .gsp-card h4 { font-size:13px; color:var(--muted); font-weight:700; display:flex; justify-content:space-between; gap:8px; }
  .gsp-card .big { font-size:22px; font-weight:900; }
  .gsp-card .btn { padding:9px 16px; font-size:14px; min-width:0; }
  .gsp-prog { height:9px; background:#0d1016; border-radius:6px; overflow:hidden; }
  .gsp-prog i { display:block; height:100%; background:linear-gradient(90deg,var(--gold),#ffe58a); border-radius:6px; }
  .gsp-links { display:flex; flex-direction:column; gap:6px; }
  .gsp-links button { background:var(--panel2); border:none; border-radius:8px; padding:9px 12px; font-weight:700; font-size:14px; text-align:left; }
  .gsp-links button:hover { background:#283042; }
  .gsp-new { position:absolute; top:8px; left:8px; background:var(--gold); color:#231a00; border-radius:6px; padding:2px 7px; font-size:11px; font-weight:900; }
  .gsp-modal { position:fixed; inset:0; background:rgba(0,0,0,.6); z-index:120; display:flex; align-items:center; justify-content:center; padding:18px; }
  .gsp-box { background:var(--panel); border:1px solid var(--line); border-radius:16px; width:min(720px,100%); max-height:86vh; overflow:auto; padding:20px; position:relative; }
  .gsp-box h3 { font-size:20px; margin-bottom:12px; }
  .gsp-x { position:absolute; top:12px; right:12px; background:var(--panel2); border:none; border-radius:8px; width:34px; height:34px; font-size:18px; }
  .gsp-ach { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:8px; }
  .gsp-ach div { background:#0f131b; border:1px solid var(--line); border-radius:10px; padding:10px; display:flex; gap:10px; align-items:center; font-size:12.5px; color:var(--muted); }
  .gsp-ach div b { display:block; color:var(--text); font-size:14px; }
  .gsp-ach div span { font-size:28px; }
  .gsp-ach div.lock { opacity:.45; } .gsp-ach div.lock span { filter:grayscale(1); }
  .gsp-tbl { width:100%; border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums; }
  .gsp-tbl th, .gsp-tbl td { padding:7px 8px; border-bottom:1px solid var(--line); text-align:right; }
  .gsp-tbl th:first-child, .gsp-tbl td:first-child { text-align:left; }
  .gsp-tbl th { color:var(--muted); font-weight:700; }
  .gsp-felts { display:grid; grid-template-columns:repeat(auto-fill,minmax(120px,1fr)); gap:10px; }
  .gsp-felts button { border:3px solid transparent; border-radius:12px; height:84px; color:#fff; font-weight:800; font-size:13px; display:flex; align-items:flex-end; justify-content:center; padding:8px; }
  .gsp-felts button.on { border-color:var(--gold); }
  .gsp-felts button:disabled { opacity:.35; cursor:default; }
  .gsp-float { position:fixed; z-index:96; font-weight:900; font-size:20px; color:#7ff0a8; text-shadow:0 2px 6px rgba(0,0,0,.6); pointer-events:none; animation:gspf 1.3s ease-out forwards; }
  @keyframes gspf { 0% { opacity:0; transform:translate(-50%,0) scale(.7); } 15% { opacity:1; transform:translate(-50%,6px) scale(1.1); } 100% { opacity:0; transform:translate(-50%,46px) scale(1); } }
  .gsp-coin { position:fixed; top:-40px; font-size:30px; z-index:96; pointer-events:none; animation:gspc linear forwards; }
  @keyframes gspc { to { transform:translateY(calc(100vh + 80px)) rotate(540deg); } }
  .gsp-toasts { position:fixed; right:16px; bottom:16px; display:flex; flex-direction:column; gap:8px; z-index:110; pointer-events:none; }
  .gsp-at { background:linear-gradient(135deg,#2a2210,#1d2330); border:1px solid #8a6a10; border-radius:12px; padding:10px 14px; display:flex; gap:12px; align-items:center; box-shadow:0 8px 24px rgba(0,0,0,.5); animation:gspa 4.2s forwards; min-width:240px; }
  .gsp-at span { font-size:30px; } .gsp-at small { display:block; color:var(--gold); font-weight:800; font-size:11px; letter-spacing:.06em; } .gsp-at b { font-size:15px; }
  @keyframes gspa { 0% { opacity:0; transform:translateX(40px); } 8% { opacity:1; transform:none; } 88% { opacity:1; } 100% { opacity:0; transform:translateX(40px); } }
  /* craps */
  .crp-dice { display:flex; gap:16px; justify-content:center; min-height:84px; }
  .die { width:72px; height:72px; background:#fbfbf8; border-radius:14px; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); padding:9px; box-shadow:0 4px 10px rgba(0,0,0,.45), inset 0 -4px 0 #d9d6cc; }
  .die i { width:14px; height:14px; border-radius:50%; background:#1a1c20; margin:auto; visibility:hidden; } .die i.on { visibility:visible; }
  .die.red { background:#d62f3a; box-shadow:0 4px 10px rgba(0,0,0,.45), inset 0 -4px 0 #9c1f28; } .die.red i { background:#fff; }
  .die.spin { animation:dspin .12s linear infinite; } @keyframes dspin { 50% { transform:rotate(14deg) translateY(-6px); } }
  .crp-pts { display:grid; grid-template-columns:repeat(6,1fr); gap:6px; max-width:560px; margin:14px auto 0; }
  .crp-pts div { border:2px solid rgba(255,255,255,.35); border-radius:8px; text-align:center; padding:8px 0; font-weight:900; font-size:20px; position:relative; }
  .crp-pts div.on { border-color:var(--gold); background:rgba(242,201,76,.15); }
  .crp-pts div.on::after { content:'ON'; position:absolute; top:-11px; left:50%; transform:translateX(-50%); background:#fff; color:#111; border-radius:50%; width:26px; height:26px; font-size:10px; line-height:26px; box-shadow:0 2px 4px rgba(0,0,0,.5); }
  .crp-spots { display:grid; grid-template-columns:1fr 1fr; gap:10px; max-width:640px; margin:14px auto 0; }
  .crp-spots .spot.wide { grid-column:span 2; }
  .crp-spots .spot.off { opacity:.4; cursor:default; }
  .crp-spots .spot.won { box-shadow:0 0 0 3px #7ff0a8, 0 0 16px #7ff0a8; }
  .crp-spots .spot.lost { box-shadow:0 0 0 3px #ff8a8d; }
  /* scratch */
  .scr-card { width:min(420px,100%); margin:0 auto; background:linear-gradient(145deg,#ffcf3a,#ff8a1f); border-radius:18px; padding:16px; box-shadow:0 10px 30px rgba(0,0,0,.5); color:#3a1600; }
  .scr-card h3 { text-align:center; font-size:22px; font-weight:900; letter-spacing:.02em; }
  .scr-card p { text-align:center; font-size:12px; font-weight:700; margin:2px 0 10px; }
  .scr-area { position:relative; aspect-ratio:1; border-radius:12px; overflow:hidden; background:#fff7dc; touch-action:none; }
  .scr-grid { position:absolute; inset:0; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); }
  .scr-grid div { display:flex; align-items:center; justify-content:center; font-size:48px; border:1px dashed rgba(120,60,0,.25); }
  .scr-grid div.hit { background:rgba(47,191,113,.35); animation:pulse .6s infinite alternate; }
  .scr-area canvas { position:absolute; inset:0; width:100%; height:100%; cursor:crosshair; }
  .scr-cover { position:absolute; inset:0; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); }
  .scr-cover button { border:1px solid #999; background:linear-gradient(135deg,#c9ccd3,#8e939c); font-weight:900; color:#555; }
  .scr-pays { display:grid; grid-template-columns:repeat(auto-fill,minmax(110px,1fr)); gap:6px; margin-top:12px; font-size:13px; }
  .scr-pays div { background:var(--panel); border-radius:8px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center; }
  .scr-pays span:first-child { font-size:20px; }
  /* horses */
  .hr-list { display:flex; flex-direction:column; gap:6px; }
  .hr-list button { display:flex; align-items:center; gap:10px; background:#0d1016; border:2px solid transparent; border-radius:10px; padding:8px 10px; text-align:left; font-size:13px; }
  .hr-list button.on { border-color:var(--gold); background:#1d2330; }
  .hr-list button:disabled { cursor:default; }
  .hr-list i { width:24px; height:24px; border-radius:6px; display:flex; align-items:center; justify-content:center; font-style:normal; font-weight:900; color:#fff; flex:none; text-shadow:0 1px 2px #000; }
  .hr-list b { flex:1; } .hr-list em { font-style:normal; font-weight:800; color:var(--gold); }
  .hr-list .pl { font-weight:900; color:#7ff0a8; width:28px; text-align:right; }
  /* tower */
  .tw { display:flex; flex-direction:column; gap:7px; padding:20px; max-width:560px; margin:0 auto; }
  .tw-row { display:flex; gap:8px; align-items:center; }
  .tw-row .m { width:74px; font-weight:800; font-size:13px; color:var(--muted); text-align:right; font-variant-numeric:tabular-nums; }
  .tw-row.cur .m { color:var(--gold); }
  .tw-row .doors { flex:1; display:flex; gap:8px; }
  .tw-row .doors button { flex:1; height:44px; border:none; border-radius:9px; background:#2a3346; box-shadow:inset 0 -4px 0 #1d2433; font-size:22px; transition:transform .1s, background .2s; }
  .tw-row.cur .doors button { background:#3b4a6a; box-shadow:inset 0 -4px 0 #26324a, 0 0 0 2px rgba(242,201,76,.5); }
  .tw-row.cur .doors button:hover { transform:translateY(-2px); background:#4a5b80; }
  .tw-row .doors button.safe { background:#123a2a; box-shadow:none; animation:pop .25s; }
  .tw-row .doors button.trap { background:#4a1418; box-shadow:none; animation:pop .25s; }
  .tw-row .doors button.dim { opacity:.45; }
  .tw-row.done .m { color:#7ff0a8; }
  /* phones */
  @media (max-width: 600px) {
    .gsp-pill { padding:6px 8px; font-size:12px; }
    .gsp-card { padding:12px; } .gsp-card .big { font-size:19px; }
    .gsp-toasts { left:8px; right:8px; bottom:8px; } .gsp-at { min-width:0; }
    .gsp-box { padding:16px 12px; }
    .crp-dice { gap:12px; min-height:68px; } .die { width:60px; height:60px; padding:7px; border-radius:12px; } .die i { width:11px; height:11px; }
    .crp-pts { gap:4px; } .crp-pts div { font-size:16px; padding:6px 0; }
    .crp-spots { gap:8px; grid-template-columns:minmax(0,1fr) minmax(0,1fr); } .crp-spots .spot { min-width:0; padding:10px 6px; } .crp-pts { grid-template-columns:repeat(6,minmax(0,1fr)); }
    .scr-card { padding:12px; } .scr-card h3 { font-size:19px; } .scr-grid div { font-size:38px; }
    .scr-pays { grid-template-columns:repeat(2,1fr); }
    .hr-list button { padding:7px 8px; gap:8px; }
    .tw { padding:10px 2px; gap:6px; } .tw-row .doors, .tw-row .doors button { min-width:0; } .tw-row { gap:6px; } .tw-row .m { width:54px; font-size:12px; } .tw-row .doors { gap:6px; } .tw-row .doors button { height:40px; font-size:19px; }
  }
  @media (max-width: 430px) { .gsp-pill { display:none; } }
  `;
  document.head.appendChild(css);

  // ---------- helpers ----------
  const todayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const yesterdayKey = () => { const d = new Date(); return todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)); };
  function grant(a) { // free play money (daily bonus), not counted as a win
    a = round2(a); BAL = round2(BAL + a); ST.peak = Math.max(ST.peak, BAL); save(); renderBal('up'); floatText('+' + fmt(a)); check();
  }
  function floatText(t, color) {
    const b = document.getElementById('bal'); if (!b) return; const r = b.getBoundingClientRect();
    const f = el('div', 'gsp-float', t); f.style.left = (r.left + r.width / 2 || innerWidth - 160) + 'px'; f.style.top = (r.bottom + 4 || 60) + 'px'; if (color) f.style.color = color;
    document.body.appendChild(f); setTimeout(() => f.remove(), 1400);
  }
  function coinShower(n) {
    for (let i = 0; i < (n || 36); i++) { const c = el('div', 'gsp-coin', ['🪙', '💰', '💵', '💎'][i % 4]); c.style.left = Math.random() * 100 + 'vw'; const d = 1.6 + Math.random() * 1.6; c.style.animationDuration = d + 's'; c.style.animationDelay = Math.random() * 0.8 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), (d + 1) * 1000); }
  }
  function modal(title, body) {
    const m = el('div', 'gsp-modal'), b = el('div', 'gsp-box', '<h3>' + title + '</h3>'), x = el('button', 'gsp-x', '✕');
    b.appendChild(x); b.appendChild(body); m.appendChild(b); document.body.appendChild(m);
    const close = () => { m.remove(); removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') close(); };
    x.onclick = close; m.onclick = e => { if (e.target === m) close(); }; addEventListener('keydown', esc); return close;
  }
  const gstat = id => (D.g[id] = D.g[id] || { r: 0, b: 0, w: 0, best: 0 });

  // ---------- VIP levels and table colors ----------
  const VIP = [{ n: 'Bronze', i: '🥉', at: 0, bonus: 1000 }, { n: 'Silver', i: '🥈', at: 50000, bonus: 1500 }, { n: 'Gold', i: '🥇', at: 250000, bonus: 2500 }, { n: 'Platinum', i: '💠', at: 1000000, bonus: 4000 }, { n: 'Diamond', i: '💎', at: 5000000, bonus: 6000 }];
  const vipLevel = () => { let k = 0; VIP.forEach((v, i) => { if (ST.wagered >= v.at) k = i; }); return k; };
  const FELTS = { green: ['Classic green', '#17643f', '#0d3f27', '#3a2414', 0], blue: ['Ocean blue', '#1b5a9a', '#0c2747', '#2a1d12', 1], red: ['Ruby red', '#9a1f30', '#3f0a12', '#2a1408', 2], purple: ['Royal purple', '#6a2fa0', '#26103f', '#1d1024', 3], black: ['Black & gold', '#2c2c30', '#0d0d0f', '#b8902a', 4] };
  const feltCss = document.createElement('style'); document.head.appendChild(feltCss);
  function applyFelt() {
    const f = FELTS[D.felt] && vipLevel() >= FELTS[D.felt][4] ? FELTS[D.felt] : FELTS.green;
    feltCss.textContent = '.table:not([style*="background"]) { background: radial-gradient(ellipse at 50% 20%, ' + f[1] + ', ' + f[2] + ' 80%); border-color: ' + f[3] + '; }';
  }
  applyFelt();

  // ---------- achievements ----------
  const ACH = [
    ['first', '🎟️', 'First Chip', 'Place your first bet.'],
    ['r100', '🔁', 'Regular', 'Play 100 rounds.'],
    ['r1000', '🏛️', 'Lives Here Now', 'Play 1,000 rounds.'],
    ['w100k', '💸', 'Big Spender', 'Bet $100,000 in total.'],
    ['w1m', '🏦', 'Whale', 'Bet $1,000,000 in total.'],
    ['high', '🎩', 'High Roller', 'Bet $5,000 or more at once.'],
    ['allin', '🫣', 'All In', 'Bet everything you have (at least $1,000).'],
    ['x10', '✨', 'Nice Hit', 'Win 10× your bet.'],
    ['x100', '🌟', 'Huge Hit', 'Win 100× your bet.'],
    ['x1000', '☄️', 'Legendary Hit', 'Win 1,000× your bet.'],
    ['p10k', '💵', 'Five Figures', 'Win $10,000 or more in one go.'],
    ['peak25', '📈', 'On a Roll', 'Reach a $25,000 balance.'],
    ['peak100', '🚀', 'Six Figures', 'Reach a $100,000 balance.'],
    ['peak1m', '👑', 'Millionaire', 'Reach a $1,000,000 balance.'],
    ['broke', '🕳️', 'Rock Bottom', 'Lose every last dollar.'],
    ['comeback', '🔥', 'Comeback Kid', 'Drop under $500, then climb back to $10,000 without a reset.'],
    ['explorer', '🧭', 'Tourist', 'Play every game in the casino.'],
    ['d3', '📅', 'Regular Visitor', 'Claim the daily bonus 3 days in a row.'],
    ['d7', '🗓️', 'Loyal Guest', 'Claim the daily bonus 7 days in a row.'],
    ['gold', '🥇', 'Gold Member', 'Reach Gold VIP.'],
    ['diamond', '💎', 'Diamond Member', 'Reach Diamond VIP.'],
    ['craps3', '🎲', 'Hot Shooter', 'Win 3 Pass Line bets in a row in Craps.'],
    ['longshot', '🐴', 'Longshot', 'Win on a horse paying 10× or more.'],
    ['towertop', '🗼', 'Top of the Tower', 'Climb all 8 floors in Tower.'],
    ['scratch', '🎫', 'Lucky Ticket', 'Find a 💎 or 7️⃣ prize on a scratch card.']
  ];
  const toasts = el('div', 'gsp-toasts'); document.body.appendChild(toasts);
  function achieve(id) {
    if (D.ach[id]) return; const a = ACH.find(x => x[0] === id); if (!a) return;
    D.ach[id] = Date.now(); saveP(); if (quiet) return;
    const t = el('div', 'gsp-at', '<span>' + a[1] + '</span><div><small>ACHIEVEMENT UNLOCKED</small><b>' + a[2] + '</b></div>'); toasts.appendChild(t); setTimeout(() => t.remove(), 4300);
    try { sfx('win'); } catch (e) {}
  }
  function check() {
    if (ST.rounds >= 1) achieve('first'); if (ST.rounds >= 100) achieve('r100'); if (ST.rounds >= 1000) achieve('r1000');
    if (ST.wagered >= 100000) achieve('w100k'); if (ST.wagered >= 1000000) achieve('w1m');
    if (ST.peak >= 25000) achieve('peak25'); if (ST.peak >= 100000) achieve('peak100'); if (ST.peak >= 1000000) achieve('peak1m');
    const lv = vipLevel(); if (lv >= 2) achieve('gold'); if (lv >= 4) achieve('diamond');
    if (GAMES.length && GAMES.every(g => D.played.includes(g.id))) achieve('explorer');
    renderTop();
  }

  // ---------- wrap the shared money functions ----------
  let cur = null; // game on screen
  const _take = take, _pay = pay, _open = open, _lobby = lobby, _sfx = sfx;
  window.take = function (a) {
    const before = BAL, ok = _take.apply(this, arguments); if (!ok) return ok;
    const amt = round2(before - BAL), id = cur || 'other', s = gstat(id); s.r++; s.b = round2(s.b + amt);
    if (cur && !D.played.includes(cur)) D.played.push(cur);
    if (amt >= 5000) achieve('high'); if (amt >= 1000 && amt >= before - 0.005) achieve('allin');
    if (BAL < 500) D.low = true; if (BAL < 1) achieve('broke');
    saveP(); check(); return ok;
  };
  window.pay = function (a, bet) {
    const before = BAL, r = _pay.apply(this, arguments), got = round2(BAL - before); if (!(got > 0)) return r;
    const s = gstat(cur || 'other'); s.w = round2(s.w + got);
    if (bet >= 1) { const m = got / bet; if (m > s.best) s.best = Math.round(m * 100) / 100; if (m >= 10) achieve('x10'); if (m >= 100) achieve('x100'); if (m >= 1000) achieve('x1000'); if (m >= 50 && got >= 500) coinShower(); }
    if (got - (bet || 0) >= 10000) achieve('p10k');
    if (got - (bet || 0) > 0) floatText('+' + fmt(round2(got - (bet || 0))));
    if (D.low && BAL >= 10000) { achieve('comeback'); D.low = false; }
    saveP(); check(); return r;
  };
  window.sfx = function (k) { if (D.mute) return; return _sfx.apply(this, arguments); };
  window.open = function (id) { const r = _open.apply(this, arguments); cur = GAMES.some(g => g.id === id) ? id : null; return r; }; // cur changes after the old game's round settles, so its stats stay with it
  if (typeof refund === 'function') { const _refund = refund; window.refund = function (a) { const s = D.g[cur || 'other'], amt = round2(a); if (s && amt > 0) { s.r = Math.max(0, s.r - 1); s.b = Math.max(0, round2(s.b - amt)); saveP(); } return _refund.apply(this, arguments); }; }
  document.getElementById('resetBtn').addEventListener('click', () => { if (BAL === START) { D.low = false; saveP(); } });

  // ---------- top bar: VIP badge and mute ----------
  const vipPill = el('div', 'gsp-pill'), muteB = el('button', 'tb', '');
  const top = document.querySelector('.top'), balEl = document.getElementById('bal');
  if (top && balEl) { top.insertBefore(vipPill, balEl); top.appendChild(muteB); }
  muteB.title = 'Sound on or off'; muteB.onclick = () => { D.mute = !D.mute; saveP(); renderTop(); };
  function renderTop() { const v = VIP[vipLevel()]; vipPill.innerHTML = v.i + '<span class="vipname">' + v.n + '</span>'; vipPill.title = v.n + ' VIP'; muteB.textContent = D.mute ? '🔇' : '🔊'; }

  // ---------- lobby panel ----------
  function dailyAmount(streak) { return VIP[vipLevel()].bonus + 250 * Math.min(Math.max(streak - 1, 0), 6); }
  window.lobby = function (v) {
    check(); _lobby.apply(this, arguments);
    const bar = el('div', 'gsp-bar'), hero = v.querySelector('.hero');
    if (hero && hero.nextSibling) v.insertBefore(bar, hero.nextSibling); else v.insertBefore(bar, v.firstChild);
    // daily bonus
    const dc = el('div', 'gsp-card'); bar.appendChild(dc);
    const t = todayKey(), claimed = D.daily.last === t, nextStreak = D.daily.last === yesterdayKey() ? D.daily.streak + 1 : 1;
    if (claimed) dc.innerHTML = '<h4><span>🎁 Daily bonus</span><span>🔥 ' + D.daily.streak + ' day' + (D.daily.streak === 1 ? '' : 's') + '</span></h4><div class="big" style="color:#7ff0a8">Claimed ✓</div><div style="font-size:12.5px;color:var(--muted)">Come back tomorrow for ' + fmt(dailyAmount(D.daily.streak + 1)) + '.</div>';
    else {
      dc.innerHTML = '<h4><span>🎁 Daily bonus</span><span>' + (nextStreak > 1 ? '🔥 day ' + nextStreak : 'day 1') + '</span></h4><div class="big">' + fmt(dailyAmount(nextStreak)) + '</div>';
      const cb = el('button', 'btn grn', 'Claim'); dc.appendChild(cb);
      cb.onclick = () => { if (D.daily.last === todayKey()) return; const amt = dailyAmount(nextStreak); D.daily = { last: todayKey(), streak: nextStreak, total: round2((D.daily.total || 0) + amt) }; saveP(); grant(amt); if (nextStreak >= 3) achieve('d3'); if (nextStreak >= 7) achieve('d7'); toast('Daily bonus: ' + fmt(amt) + ' added'); open(null); };
    }
    // VIP
    const lv = vipLevel(), vv = VIP[lv], nx = VIP[lv + 1], vc = el('div', 'gsp-card'); bar.appendChild(vc);
    const pct = nx ? Math.min(100, (ST.wagered - vv.at) / (nx.at - vv.at) * 100) : 100;
    vc.innerHTML = '<h4><span>VIP level</span><span>daily bonus ' + fmt(vv.bonus) + '+</span></h4><div class="big">' + vv.i + ' ' + vv.n + '</div><div class="gsp-prog"><i style="width:' + pct.toFixed(1) + '%"></i></div><div style="font-size:12.5px;color:var(--muted)">' +
      (nx ? 'Bet ' + fmt(round2(nx.at - ST.wagered)) + ' more to reach ' + nx.i + ' ' + nx.n + '. New levels unlock table colors and a bigger daily bonus.' : 'Top level reached. Every table color is yours.') + '</div>';
    // links
    const lc = el('div', 'gsp-card gsp-links'); bar.appendChild(lc);
    const got = ACH.filter(a => D.ach[a[0]]).length;
    const b1 = el('button', '', '🏆 Achievements · ' + got + ' / ' + ACH.length), b2 = el('button', '', '📊 Stats by game'), b3 = el('button', '', '🎨 Table color');
    b1.onclick = showAch; b2.onclick = showStats; b3.onclick = showFelts; lc.append(b1, b2, b3);
    // NEW badges on the new games
    const cards = v.querySelectorAll('.gcard'); GAMES.forEach((g, i) => { if (NEW_IDS.includes(g.id) && cards[i]) cards[i].appendChild(el('span', 'gsp-new', 'NEW')); });
  };
  function showAch() {
    const w = el('div', 'gsp-ach');
    ACH.forEach(a => { const on = D.ach[a[0]]; w.appendChild(el('div', on ? '' : 'lock', '<span>' + a[1] + '</span><div><b>' + a[2] + '</b>' + a[3] + (on ? '<br><span style="font-size:11px;color:#7ff0a8">Unlocked ' + new Date(on).toLocaleDateString() + '</span>' : '') + '</div>')); });
    const got = ACH.filter(a => D.ach[a[0]]).length; modal('🏆 Achievements · ' + got + ' of ' + ACH.length, w);
  }
  function showStats() {
    const w = el('div'); let rows = '', tb = 0, tw = 0;
    GAMES.forEach(g => { const s = D.g[g.id]; if (!s || !s.r) return; tb += s.b; tw += s.w; const net = round2(s.w - s.b); rows += '<tr><td>' + g.icon + ' ' + g.name + '</td><td>' + s.r.toLocaleString() + '</td><td>' + fmt(round2(s.b)) + '</td><td>' + fmt(round2(s.w)) + '</td><td style="color:' + (net >= 0 ? '#7ff0a8' : '#ff8a8d') + '">' + fmt(net) + '</td><td>' + (s.best ? s.best + '×' : '–') + '</td></tr>'; });
    w.innerHTML = rows ? '<table class="gsp-tbl"><tr><th>Game</th><th>Rounds</th><th>Bet</th><th>Paid back</th><th>Net</th><th>Best win</th></tr>' + rows + '</table>' : '<p style="color:var(--muted)">Play a few rounds and your stats show up here.</p>';
    const fav = GAMES.filter(g => D.g[g.id]).sort((a, b) => D.g[b.id].r - D.g[a.id].r)[0];
    w.appendChild(el('p', '', '<br>' + (fav ? 'Favorite game: <b>' + fav.icon + ' ' + fav.name + '</b> · ' : '') + 'Daily bonuses claimed: <b>' + fmt(D.daily.total || 0) + '</b>' + (tb ? ' · Paid back per $1 bet: <b>$' + (tw / tb).toFixed(2) + '</b>' : '')));
    w.appendChild(el('p', '', '<span style="color:var(--muted);font-size:12.5px">Stats count from when this panel was added. "Paid back per $1 bet" under $1.00 is the house edge at work.</span>'));
    modal('📊 Stats by game', w);
  }
  function showFelts() {
    const w = el('div', 'gsp-felts'), lv = vipLevel();
    for (const k in FELTS) { const f = FELTS[k], b = el('button', D.felt === k ? 'on' : '', f[0] + (lv < f[4] ? '<br>🔒 ' + VIP[f[4]].n : '')); b.style.background = 'radial-gradient(ellipse at 50% 20%,' + f[1] + ',' + f[2] + ' 80%)'; b.style.borderColor = D.felt === k ? '' : f[3]; b.disabled = lv < f[4]; b.onclick = () => { D.felt = k; saveP(); applyFelt(); close(); toast(f[0] + ' tables'); }; w.appendChild(b); }
    const close = modal('🎨 Table color', w); w.after(el('p', '', '<br><span style="color:var(--muted);font-size:12.5px">Used on the felt tables (Blackjack, Roulette, Craps and more). Higher VIP levels unlock more colors.</span>'));
  }

  // =================== CRAPS ===================
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function dieEl(n, red) { const d = el('div', 'die' + (red ? ' red' : '')); for (let i = 0; i < 9; i++) d.appendChild(el('i', PIPS[n].includes(i) ? 'on' : '')); return d; }
  function setDie(d, n) { [...d.children].forEach((p, i) => p.className = PIPS[n].includes(i) ? 'on' : ''); }
  game('craps', 'Craps', 'Roll the dice. Pass Line, Field, Any 7 and odds.', '🎲', 'linear-gradient(135deg,#b4232f,#3b0a10)', 'Pass Line 1.41% house edge · odds bets have no edge · Field 5.6% · Any 7 16.7%', v => {
    const KEYS = ['pass', 'dont', 'field', 'any7', 'odds'];
    const saved = ld('gsp_craps', null), zero = () => ({ pass: 0, dont: 0, field: 0, any7: 0, odds: 0 });
    let bets = Object.assign(zero(), saved && saved.bets), staked = Object.assign(zero(), saved && saved.staked), point = saved && saved.point || 0, busy = false, hist = ld('gsp_chist', []);
    const keep = () => sv('gsp_craps', { bets, staked, point });
    const t = el('div', 'table'); v.appendChild(t);
    const dice = el('div', 'crp-dice'); t.appendChild(dice); const d1 = dieEl(rint(6) + 1, true), d2 = dieEl(rint(6) + 1, true); dice.append(d1, d2);
    const pts = el('div', 'crp-pts'); t.appendChild(pts); const PB = {}; [4, 5, 6, 8, 9, 10].forEach(n => { PB[n] = el('div', '', n === 6 ? 'SIX' : n === 9 ? 'NINE' : n); pts.appendChild(PB[n]); });
    const lbl = el('div', 'lbl'); t.appendChild(lbl);
    const spots = el('div', 'crp-spots'); t.appendChild(spots); const S = {};
    [['pass', 'PASS LINE', 'Come-out: 7 or 11 wins, 2, 3, 12 lose. Then hit the point before a 7. Pays 1:1', ''], ['dont', "DON'T PASS", 'The opposite of Pass. 12 on the come-out is a tie. Pays 1:1', ''],
     ['field', 'FIELD', 'One roll: 3, 4, 9, 10, 11 pay 1:1 · 2 and 12 pay 2:1', ''], ['any7', 'ANY SEVEN', 'One roll: a 7 pays 4:1', ''],
     ['odds', 'PASS ODDS', 'After a point is set, back your Pass bet up to 3×. Pays true odds: 2:1 on 4/10, 3:2 on 5/9, 6:5 on 6/8', 'wide']].forEach(([k, n, d, c]) => {
      const s = el('div', 'spot ' + c, '<b>' + n + '</b><small>' + d + '</small><div class="amt"></div>'); s.onclick = () => add(k); s.oncontextmenu = e => { e.preventDefault(); remove(k); }; spots.appendChild(s); S[k] = s; });
    const res = el('div', 'result'); t.appendChild(res);
    const hs = el('div', 'hist'); t.appendChild(hs);
    const ctr = el('div', 'controls'); v.appendChild(ctr); const bb = betBox('craps', 25); bb.el.querySelector('label').textContent = 'Chip'; ctr.appendChild(bb.el);
    const clr = el('button', 'btn sec', 'Clear'), rollB = el('button', 'btn', 'Roll'); ctr.append(clr, rollB);
    v.appendChild(el('div', 'note', 'Click a spot to put a chip on it (right-click takes one off). Bets stay on the table between rolls until you clear them. Space rolls.'));
    const sum = o => round2(KEYS.reduce((a, k) => a + o[k], 0));
    function ui() {
      for (const k of KEYS) S[k].querySelector('.amt').textContent = bets[k] ? fmt(bets[k]) + (!staked[k] ? ' · on next roll' : bets[k] > staked[k] ? ' (+' + fmt(round2(bets[k] - staked[k])) + ' next roll)' : ' · in play') : '';
      S.odds.classList.toggle('off', !point || !bets.pass); S.pass.classList.toggle('off', !!point); S.dont.classList.toggle('off', !!point);
      for (const n in PB) PB[n].classList.toggle('on', +n === point);
      lbl.innerHTML = point ? 'Point is <b>' + point + '</b> · hit it again before a 7' : 'Come-out roll';
      hs.innerHTML = hist.slice(0, 18).map(x => '<span style="color:' + (x === 7 ? '#ff8a8d' : x === 2 || x === 3 || x === 12 ? '#f2c94c' : '#eef1f6') + '">' + x + '</span>').join('');
      rollB.disabled = busy; clr.disabled = busy || sum(bets) === sum(staked); keep();
    }
    function add(k) {
      if (busy) return; const c = bb.get(); if (!(c > 0)) return toast('Pick a chip size first');
      if ((k === 'pass' || k === 'dont') && point) return toast('Pass and Don\'t Pass go on before the come-out roll');
      if (k === 'odds') { if (!point || !bets.pass) return toast('Odds need a Pass Line bet and a point'); if (bets.odds + c > bets.pass * 3 + 1e-9) return toast('Odds can be up to 3× your Pass bet (' + fmt(bets.pass * 3) + ')'); }
      if (round2(sum(bets) - sum(staked) + c) > BAL + 1e-9) return toast('Not enough money');
      bets[k] = round2(bets[k] + c); sfx('chip'); S[k].classList.remove('won', 'lost'); ui();
    }
    function remove(k) { if (busy) return; const free = round2(bets[k] - staked[k]); if (free <= 0) return toast('That bet is in play'); bets[k] = round2(bets[k] - Math.min(free, bb.get() || free)); sfx('tick'); ui(); }
    clr.onclick = () => { if (busy) return; for (const k of KEYS) bets[k] = staked[k]; sfx('tick'); ui(); };
    function roll() {
      if (busy) return; if (!sum(bets)) return toast('Put a chip on a spot first');
      const fresh = round2(sum(bets) - sum(staked)); if (fresh > 0 && !take(fresh)) return;
      staked = Object.assign({}, bets); busy = true; setResult(res, ''); for (const k of KEYS) S[k].classList.remove('won', 'lost'); ui();
      d1.classList.add('spin'); d2.classList.add('spin'); const a = rint(6) + 1, b = rint(6) + 1; let n = 0;
      const iv = setInterval(() => { setDie(d1, rint(6) + 1); setDie(d2, rint(6) + 1); sfx('roll'); if (++n >= 11) { clearInterval(iv); d1.classList.remove('spin'); d2.classList.remove('spin'); setDie(d1, a); setDie(d2, b); settle(a, b); } }, 70);
      timers.push(iv);
    }
    function settle(a, b) {
      const s = a + b, msg = []; let win = 0, lose = 0;
      const W = (k, amt, txt) => { pay(amt, bets[k]); win += amt - bets[k]; S[k].classList.add('won'); msg.push(txt); };
      const L = k => { lose += bets[k]; S[k].classList.add('lost'); };
      if (bets.field) { if (s === 2 || s === 12) W('field', bets.field * 3, 'Field pays 2:1'); else if ([3, 4, 9, 10, 11].includes(s)) W('field', bets.field * 2, 'Field wins'); else L('field'); staked.field = 0; }
      if (bets.any7) { if (s === 7) W('any7', bets.any7 * 5, 'Any 7 pays 4:1'); else L('any7'); staked.any7 = 0; }
      let decided = false;
      if (!point) {
        if (s === 7 || s === 11) { if (bets.pass) { W('pass', bets.pass * 2, 'Pass wins'); passWin(); } if (bets.dont) L('dont'); decided = true; }
        else if (s === 2 || s === 3) { if (bets.pass) { L('pass'); D.passRun = 0; } if (bets.dont) W('dont', bets.dont * 2, "Don't Pass wins"); decided = true; }
        else if (s === 12) { if (bets.pass) { L('pass'); D.passRun = 0; } if (bets.dont) { pay(bets.dont, bets.dont); msg.push("Don't Pass ties"); } decided = true; }
        else { point = s; msg.push('Point is ' + s); }
      } else if (s === point) {
        if (bets.pass) { W('pass', bets.pass * 2, 'Pass wins'); passWin(); }
        if (bets.odds) { const r = { 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 }[point]; W('odds', round2(bets.odds * (1 + r)), 'Odds pay ' + ({ 2: '2:1', 1.5: '3:2', 1.2: '6:5' })[r]); }
        if (bets.dont) L('dont'); point = 0; decided = true;
      } else if (s === 7) {
        if (bets.pass) { L('pass'); D.passRun = 0; } if (bets.odds) L('odds'); if (bets.dont) W('dont', bets.dont * 2, "Don't Pass wins"); point = 0; decided = true; msg.push('Seven out');
      }
      if (decided) { staked.pass = staked.dont = 0; bets.odds = staked.odds = 0; }
      hist.unshift(s); hist = hist.slice(0, 30); sv('gsp_chist', hist); saveP();
      const head = 'Rolled ' + s + (a === b && s !== 2 && s !== 12 ? ' (hard ' + s + ')' : '') + '. ';
      if (win > 0) { setResult(res, head + msg.join(' · ') + ' · +' + fmt(round2(win)), 'win'); sfx('win'); }
      else if (lose > 0) { setResult(res, head + (msg.length ? msg.join(' · ') + ' · ' : '') + 'lost ' + fmt(round2(lose)), 'lose'); sfx('lose'); }
      else setResult(res, head + msg.join(' · '), 'push');
      busy = false; ui();
    }
    function passWin() { D.passRun = (D.passRun || 0) + 1; if (D.passRun >= 3) achieve('craps3'); }
    rollB.onclick = roll;
    const timers = [], key = e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Space') { e.preventDefault(); roll(); } }; addEventListener('keydown', key);
    ui();
    return () => { removeEventListener('keydown', key); timers.forEach(clearInterval); if (busy) { /* a roll in flight still settles fairly */ const a = rint(6) + 1, b = rint(6) + 1; settle(a, b); toast('Craps: ' + res.textContent); } else if (sum(staked)) toast('Your Craps bets stay on the table for next time'); };
  });

  // =================== SCRATCH CARDS ===================
  const PRIZES = [['7️⃣', 1000, 0.00004], ['💎', 100, 0.001], ['👑', 20, 0.005], ['🍀', 10, 0.012], ['⭐', 5, 0.03], ['🍒', 2, 0.13], ['🔔', 1, 0.18]];
  game('scratch', 'Scratch Cards', 'Scratch 9 spots. Match 3 to win up to 1,000×.', '🎫', 'linear-gradient(135deg,#ff9f1c,#7a2e00)', '~95% return · match 3 of the same symbol anywhere on the card', v => {
    let live = false, bet = 0, prize = null, grid = [], revealed = false;
    const wrap = el('div', ''); v.appendChild(wrap);
    const card = el('div', 'scr-card', '<h3>💰 LUCKY 3s 💰</h3><p>Match 3 symbols to win that prize</p>'); wrap.appendChild(card);
    const area = el('div', 'scr-area'); card.appendChild(area); const gEl = el('div', 'scr-grid'); area.appendChild(gEl);
    const cells = []; for (let i = 0; i < 9; i++) { const c = el('div', '', ''); gEl.appendChild(c); cells.push(c); }
    const res = el('div', 'result'); wrap.appendChild(res);
    const ctr = el('div', 'controls'); v.appendChild(ctr); const bb = betBox('scratch', 20); bb.el.querySelector('label').textContent = 'Ticket'; ctr.appendChild(bb.el);
    const buyB = el('button', 'btn', 'Buy ticket'), allB = el('button', 'btn sec', 'Reveal all'); ctr.append(buyB, allB);
    const pays = el('div', 'scr-pays'); v.appendChild(pays); pays.innerHTML = PRIZES.map(p => '<div><span>' + p[0] + p[0] + p[0] + '</span><b>' + p[1].toLocaleString() + '×</b></div>').join('');
    let cv = null, g = null, cover = null, strokes = 0;
    function makeGrid() {
      let u = rnd(1); prize = null; for (const p of PRIZES) { if (u < p[2]) { prize = p; break; } u -= p[2]; }
      const pool = []; for (const p of PRIZES) if (!prize || p[0] !== prize[0]) pool.push(p[0], p[0]); // each other symbol at most twice: no accidental win
      for (let i = pool.length - 1; i > 0; i--) { const j = rint(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const cs = prize ? [prize[0], prize[0], prize[0]].concat(pool.slice(0, 6)) : pool.slice(0, 9);
      for (let i = cs.length - 1; i > 0; i--) { const j = rint(i + 1); [cs[i], cs[j]] = [cs[j], cs[i]]; }
      return cs;
    }
    function coverUp() {
      if (cv) cv.remove(); if (cover) cover.remove(); cv = null; g = null; cover = null; strokes = 0;
      const c = document.createElement('canvas'); let ctx = null; try { ctx = c.getContext && c.getContext('2d'); } catch (e) {}
      if (ctx) {
        cv = c; g = ctx; area.appendChild(cv); const W = 600; cv.width = W; cv.height = W;
        const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#d9dce2'); gr.addColorStop(0.5, '#a8adb7'); gr.addColorStop(1, '#ced2d9'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
        g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 260; i++) g.fillRect(rnd(W), rnd(W), 2, 2);
        g.fillStyle = 'rgba(90,95,105,.8)'; g.font = '900 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < 9; i++) g.fillText('?', (i % 3 + 0.5) * W / 3, (Math.floor(i / 3) + 0.5) * W / 3);
        g.font = '900 30px system-ui, sans-serif'; g.fillStyle = 'rgba(60,64,72,.55)'; g.fillText('SCRATCH HERE', W / 2, W / 2 + 60);
        let down = false, last = null;
        const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / (r.width || W) * W, (e.clientY - r.top) / (r.height || W) * W]; };
        const scr = p => { g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 64; g.beginPath(); g.moveTo(...(last || p)); g.lineTo(...p); g.stroke(); g.globalCompositeOperation = 'source-over'; last = p; if (++strokes % 6 === 0) checkCleared(); if (strokes % 3 === 0) sfx('roll'); };
        const up = () => { down = false; last = null; if (live) checkCleared(); };
        cv.addEventListener('pointerdown', e => { if (!live || revealed) return; e.preventDefault(); down = true; last = null; try { cv.setPointerCapture(e.pointerId); } catch (x) {} scr(pt(e)); });
        cv.addEventListener('pointermove', e => { if (down && live && !revealed) scr(pt(e)); });
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      } else { // no canvas: tap each spot to uncover it
        cover = el('div', 'scr-cover'); area.appendChild(cover);
        for (let i = 0; i < 9; i++) { const b = el('button', '', '?'); b.onclick = () => { if (!live) return; b.style.visibility = 'hidden'; sfx('roll'); if ([...cover.children].every(x => x.style.visibility === 'hidden')) finish(); }; cover.appendChild(b); }
      }
    }
    function checkCleared() { // per spot: how much is scratched off
      if (!g || revealed) return; let open = 0;
      try { const W = cv.width, data = g.getImageData(0, 0, W, W).data, step = 20; let tot = 0, clear = 0; for (let y = step / 2; y < W; y += step) for (let x = step / 2; x < W; x += step) { tot++; if (data[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] < 128) clear++; } open = clear / tot; } catch (e) { open = strokes > 80 ? 1 : 0; }
      if (open > 0.62) finish();
    }
    function finish() {
      if (!live || revealed) return; revealed = true; live = false;
      if (cv) { cv.style.transition = 'opacity .5s'; cv.style.opacity = '0'; } if (cover) cover.style.display = 'none';
      if (prize) { cells.forEach(c => c.classList.toggle('hit', c.textContent === prize[0])); const amt = round2(bet * prize[1]); pay(amt, bet); setResult(res, prize[0] + prize[0] + prize[0] + ' · ' + (prize[1] === 1 ? 'money back' : 'won ' + fmt(round2(amt - bet)) + ' (' + prize[1] + '×)'), prize[1] > 1 ? 'win' : 'push'); sfx(prize[1] >= 20 ? 'big' : 'win'); if (prize[1] >= 100) achieve('scratch'); }
      else { setResult(res, 'No match this time', 'lose'); sfx('lose'); }
      ui();
    }
    function ui() { buyB.disabled = live; allB.disabled = !live; bb.lock(live); buyB.textContent = revealed ? 'Buy another' : 'Buy ticket'; }
    buyB.onclick = () => { if (live) return; bet = bb.get(); if (!take(bet)) return; grid = makeGrid(); cells.forEach((c, i) => { c.textContent = grid[i]; c.classList.remove('hit'); }); revealed = false; live = true; setResult(res, 'Scratch the card, or press Reveal all'); sfx('card'); coverUp(); ui(); };
    allB.onclick = finish;
    cells.forEach(c => c.textContent = ''); coverUp(); ui(); setResult(res, 'Pick a ticket price and buy a card');
    return () => { if (live) { finish(); toast('Scratch card: ' + res.textContent); } };
  });

  // =================== HORSE RACE ===================
  const HN = ['Thunder Toast', 'Lucky Noodle', 'Midnight Pickle', 'Sir Gallops', 'Hay Fever', 'Disco Pony', 'Neigh Sayer', 'Waffle Hooves', 'Moonwalker', 'Gravy Train', 'Captain Oats', 'Turbo Turnip', 'Buttercup Blitz', 'Saddle Up Sally', 'Pepper Jack'];
  const HC = ['#e5484d', '#5b8def', '#f2c94c', '#2fbf71', '#a06cf0', '#ff8a3d'];
  game('horses', 'Horse Race', 'Six horses, one winner. Longshots pay big.', '🏇', 'linear-gradient(135deg,#7a5a2a,#2a1a08)', '~93% return · each horse\'s payout is set by its real chance to win', v => {
    let field = [], pick = ld('gsp_hpick', 0), state = 'bet', bet = 0, raf = 0, order = [], T0 = 0, finish = [];
    const two = el('div', 'two'); v.appendChild(two); const side = el('div', 'side'); two.appendChild(side); const stage = el('div', 'stage'); two.appendChild(stage);
    const bb = betBox('horses', 50); side.appendChild(bb.el);
    const list = el('div', 'hr-list'); side.appendChild(list);
    const goB = el('button', 'btn', 'Start race'); side.appendChild(goB);
    const info = el('div', ''); info.style.cssText = 'font-size:12.5px;color:#8d97a8;line-height:1.5'; side.appendChild(info);
    info.textContent = 'Pick a horse and press Start. Favorites win more often but pay less.';
    const cv = el('canvas'); cv.style.display = 'block'; stage.appendChild(cv); let g = null; try { g = cv.getContext('2d'); } catch (e) {}
    const res = el('div', 'result'); res.style.marginBottom = '14px'; stage.appendChild(res);
    const DPR = Math.min(2, window.devicePixelRatio || 1); let W = 760; const H = 380;
    function size() { W = stage.clientWidth || 760; if (cv.width !== Math.round(W * DPR)) { cv.width = Math.round(W * DPR); cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px'; } }
    function newField() {
      const names = HN.slice(); for (let i = names.length - 1; i > 0; i--) { const j = rint(i + 1); [names[i], names[j]] = [names[j], names[i]]; }
      const s = HC.map(() => Math.pow(0.25 + rnd(1), 2.2)), tot = s.reduce((a, b) => a + b, 0);
      field = HC.map((c, i) => { const p = s[i] / tot; return { name: names[i], c, p, m: Math.max(1.2, Math.floor(0.93 / p * 10) / 10), x: 0, place: 0 }; });
      if (pick >= field.length) pick = 0; finish = []; order = []; state = 'bet'; setResult(res, ''); renderList(); draw(0);
    }
    function renderList() {
      list.innerHTML = '';
      field.forEach((h, i) => { const b = el('button', i === pick ? 'on' : '', '<i style="background:' + h.c + '">' + (i + 1) + '</i><b>' + h.name + '</b><em>' + h.m.toFixed(1) + '×</em>' + (h.place ? '<span class="pl">' + ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][h.place] + '</span>' : ''));
        b.disabled = state !== 'bet'; b.onclick = () => { if (state !== 'bet') return; pick = i; sv('gsp_hpick', pick); sfx('tick'); renderList(); draw(0); }; list.appendChild(b); });
      goB.textContent = state === 'done' ? 'Next race' : state === 'run' ? 'Racing…' : 'Start race · ' + field[pick].name; goB.disabled = state === 'run'; bb.lock(state === 'run');
    }
    function placingOrder() { // winner by real chance, then the rest the same way
      const left = field.map((h, i) => i), out = [];
      while (left.length) { const tot = left.reduce((a, i) => a + field[i].p, 0); let u = rnd(tot), k = 0; for (; k < left.length - 1; k++) { u -= field[left[k]].p; if (u < 0) break; } out.push(left.splice(k, 1)[0]); }
      return out;
    }
    function start() {
      if (state === 'done') { newField(); return; } if (state !== 'bet') return;
      bet = bb.get(); if (!take(bet)) return; state = 'run'; sfx('chip');
      order = placingOrder(); const base = 6.2; finish = field.map(() => 0); order.forEach((hi, k) => finish[hi] = base + k * (0.18 + rnd(0.35)));
      field.forEach(h => { h.k = 2 + rnd(3); h.ph = rnd(6.28); h.a = 0.03 + rnd(0.03); h.place = 0; });
      renderList(); setResult(res, 'And they\'re off!'); T0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function pos(i, t) { const T = finish[i], u = Math.min(1, t / T), h = field[i]; return Math.min(t >= T ? 1 : 0.995, u + h.a * Math.sin(u * Math.PI * h.k + h.ph) * Math.sin(u * Math.PI)); }
    function frame(now) {
      const t = (now - T0) / 1000; let all = true;
      field.forEach((h, i) => { h.x = pos(i, t); if (t >= finish[i] && !h.place) h.place = order.indexOf(i) + 1; if (t < finish[i]) all = false; });
      draw(t); if (Math.floor(t * 4) !== Math.floor((t - 0.016) * 4) && !all) sfx('roll');
      if (all) return done(); raf = requestAnimationFrame(frame);
    }
    function done() {
      state = 'done'; const w = field[order[0]], mine = field[pick];
      if (order[0] === pick) { const amt = round2(bet * mine.m); pay(amt, bet); setResult(res, w.name + ' wins! You won ' + fmt(round2(amt - bet)), 'win'); sfx(mine.m >= 10 ? 'big' : 'win'); if (mine.m >= 10) achieve('longshot'); }
      else { setResult(res, w.name + ' wins. ' + mine.name + ' came ' + ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][mine.place] + '.', 'lose'); sfx('lose'); }
      renderList(); draw(99);
    }
    function horse(x, y, c, n, t, run) {
      const L = run ? Math.sin(t * 22) : 0;
      g.save(); g.translate(x, y);
      g.strokeStyle = '#3a2410'; g.lineWidth = 3.5; g.lineCap = 'round';
      [[-14, 1], [-9, -1], [9, 1], [14, -1]].forEach(([lx, s]) => { g.beginPath(); g.moveTo(lx, 4); g.lineTo(lx + L * 7 * s, 18); g.stroke(); });
      g.fillStyle = '#7a4a22'; g.beginPath(); g.ellipse(0, 0, 21, 9, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(12, -4); g.lineTo(24, -17); g.lineTo(30, -13); g.lineTo(19, 2); g.fill();
      g.beginPath(); g.ellipse(30, -16, 8, 4.5, 0.35, 0, 7); g.fill();
      g.strokeStyle = '#2a1608'; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -3); g.quadraticCurveTo(-30, -2 + L * 3, -32, 8); g.stroke();
      g.fillStyle = c; g.fillRect(-7, -22, 15, 13); g.beginPath(); g.arc(3, -27, 5.5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '900 10px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0.5, -15);
      g.restore();
    }
    function draw(t) {
      if (!g) return; size(); g.setTransform(DPR, 0, 0, DPR, 0, 0);
      const top = 34, lane = (H - top - 14) / 6, x0 = 70, x1 = W - 100;
      g.fillStyle = '#2d6b2f'; g.fillRect(0, 0, W, H); g.fillStyle = '#b07a44'; g.fillRect(0, top - 6, W, H - top - 2);
      g.fillStyle = 'rgba(242,201,76,.18)'; g.fillRect(0, top + pick * lane + 1, W, lane - 2);
      for (let i = 0; i <= 6; i++) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, top + i * lane - 1, W, 2); }
      for (let r = 0; r < 12; r++) for (let k = 0; k < 2; k++) { g.fillStyle = (r + k) % 2 ? '#fff' : '#111'; g.fillRect(x1 + 34 + k * 6, top + r * (lane * 6 / 12), 6, lane * 6 / 12); }
      g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x0 - 26, top, 3, lane * 6);
      g.fillStyle = '#eef1f6'; g.font = '800 13px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(state === 'run' ? 'Race time ' + t.toFixed(1) + 's' : state === 'done' ? 'Result: ' + order.slice(0, 3).map(i => (i + 1) + ' ' + field[i].name).join(' · ') : 'Your horse: ' + (pick + 1) + ' ' + field[pick].name, 12, 16);
      g.textAlign = 'right'; g.fillText('FINISH', W - 14, 16);
      field.forEach((h, i) => { const y = top + (i + 0.5) * lane + 4;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.font = '800 12px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText((i + 1) + ' ' + h.name, 8, top + i * lane + 12);
        horse(x0 + h.x * (x1 - x0), y + 2, h.c, i + 1, t, state === 'run' && h.x < 1);
        if (h.place && h.place <= 3) { g.fillStyle = ['', '#f2c94c', '#d8dde6', '#d08a4a'][h.place]; g.beginPath(); g.arc(W - 28, y, 11, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '900 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(h.place, W - 28, y + 1); } });
    }
    goB.onclick = start;
    const rs = () => draw(state === 'run' ? (performance.now() - T0) / 1000 : 99); addEventListener('resize', rs);
    newField();
    return () => { removeEventListener('resize', rs); cancelAnimationFrame(raf); if (state === 'run') { field.forEach((h, i) => { h.place = order.indexOf(i) + 1; }); done(); toast('Horse Race: ' + res.textContent); } };
  });

  // =================== TOWER ===================
  const TMODES = { easy: [4, 1, 'Easy'], medium: [3, 1, 'Medium'], hard: [2, 1, 'Hard'], expert: [3, 2, 'Expert'] };
  game('tower', 'Tower', 'Climb 8 floors. Pick a safe door each time.', '🗼', 'linear-gradient(135deg,#3a4fd8,#0b1240)', '2% house edge · cash out any time after the first floor', v => {
    const FL = 8; let mode = ld('gsp_tmode', 'medium'); if (!TMODES[mode]) mode = 'medium';
    let live = false, bet = 0, floor = 0, traps = [];
    const two = el('div', 'two'); v.appendChild(two); const side = el('div', 'side'); two.appendChild(side); const stage = el('div', 'stage'); two.appendChild(stage);
    const bb = betBox('tower', 50); side.appendChild(bb.el);
    const seg = el('div', 'seg'); side.appendChild(seg); const SB = {};
    for (const k in TMODES) { const b = el('button', '', TMODES[k][2]); b.onclick = () => { if (live) return; mode = k; sv('gsp_tmode', mode); sfx('tick'); build(); }; seg.appendChild(b); SB[k] = b; }
    const goB = el('button', 'btn', 'Start'); side.appendChild(goB);
    const info = el('div', ''); info.style.cssText = 'font-size:12.5px;color:#8d97a8;line-height:1.5'; side.appendChild(info);
    const tw = el('div', 'tw'); stage.appendChild(tw);
    const res = el('div', 'result'); res.style.marginBottom = '16px'; stage.appendChild(res);
    const mult = k => { const [d, t] = TMODES[mode]; return k ? Math.floor(0.98 * Math.pow(d / (d - t), k) * 100) / 100 : 1; };
    let rows = [];
    function build() {
      tw.innerHTML = ''; rows = []; const [d] = TMODES[mode];
      for (let f = FL - 1; f >= 0; f--) { const r = el('div', 'tw-row', '<div class="m">' + mult(f + 1).toLocaleString('en-US') + '×</div>'), ds = el('div', 'doors'); r.appendChild(ds); const bs = [];
        for (let i = 0; i < d; i++) { const b = el('button', '', ''); b.onclick = () => choose(f, i); ds.appendChild(b); bs.push(b); }
        tw.appendChild(r); rows[f] = { r, bs }; }
      ui();
    }
    function ui() {
      for (const k in SB) SB[k].classList.toggle('on', k === mode);
      rows.forEach((x, f) => { x.r.classList.toggle('cur', live && f === floor); x.r.classList.toggle('done', f < floor && (live || floor > 0)); x.bs.forEach(b => b.disabled = !(live && f === floor)); });
      bb.lock(live); seg.querySelectorAll('button').forEach(b => b.disabled = live);
      if (live) { goB.className = 'btn grn'; goB.textContent = floor ? 'Cash out ' + fmt(round2(bet * mult(floor))) : 'Pick a door…'; goB.disabled = !floor; }
      else { goB.className = 'btn'; goB.textContent = 'Start'; goB.disabled = false; }
      const [d, t] = TMODES[mode];
      info.innerHTML = (live ? 'Floor <b style="color:#eef1f6">' + (floor + 1) + ' of ' + FL + '</b> · next ' + mult(floor + 1) + '×<br>' : '') + d + ' doors per floor, ' + t + ' trap' + (t > 1 ? 's' : '') + '. Top floor pays ' + mult(FL).toLocaleString('en-US') + '×.';
    }
    function start() {
      if (live) return cash(); bet = bb.get(); if (!take(bet)) return; build();
      const [d, t] = TMODES[mode]; traps = []; for (let f = 0; f < FL; f++) { const s = new Set(); while (s.size < t) s.add(rint(d)); traps.push(s); }
      live = true; floor = 0; setResult(res, ''); sfx('chip'); ui();
    }
    function choose(f, i) {
      if (!live || f !== floor) return; const b = rows[f].bs[i];
      if (traps[f].has(i)) { b.className = 'trap'; b.textContent = '💀'; sfx('boom'); end(false); return; }
      b.className = 'safe'; b.textContent = '⭐'; sfx('gem'); floor++;
      if (floor >= FL) { achieve('towertop'); cash(); return; } ui();
    }
    function cash() { if (!live || !floor) return; const m = mult(floor), amt = round2(bet * m); pay(amt, bet); sfx('win'); end(true, m, amt); }
    function end(win, m, amt) {
      live = false; traps.forEach((s, f) => rows[f].bs.forEach((b, i) => { if (!b.textContent) { b.textContent = s.has(i) ? '💀' : '⭐'; b.className = (s.has(i) ? 'trap' : 'safe') + ' dim'; } b.disabled = true; }));
      if (win) setResult(res, 'Cashed out at ' + m + '× · won ' + fmt(round2(amt - bet)), 'win'); else setResult(res, 'Trap! Lost ' + fmt(bet), 'lose');
      ui(); rows.forEach(x => x.bs.forEach(b => b.disabled = true));
    }
    goB.onclick = start; build();
    return () => { if (live) { if (floor) { cash(); toast('Tower: ' + res.textContent); } else { live = false; if (typeof refund === 'function') refund(bet); else pay(bet, bet); toast('Tower: bet returned'); } } };
  });

  // ---------- start ----------
  renderTop(); check(); quiet = false;
  const h = typeof window.__gsHash === 'string' ? window.__gsHash : location.hash.slice(1); // casino.html notes the address's #game before its own start clears it
  if (!h || NEW_IDS.includes(h)) window.open(h || null); else cur = GAMES.some(g => g.id === h) ? h : null;
  window.__gsPlus = { D, achieve, ACH, VIP, vipLevel, grant };
})();
