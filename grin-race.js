/* Grin Climb · Race mode (online, up to 6, same course, first to the goal wins) */
'use strict';
(function () {
  const $ = id => document.getElementById(id), G = () => window.__grin;
  const GOAL = 250, MAXP = 6, COLORS = ['#ffd23a', '#5ad0ff', '#ff5aa8', '#7aff8a', '#c88aff', '#ff8a3a'];
  const NET = { code: null, slot: -1, host: false, off: 0, es: null, pollT: 0, lobbyT: 0, sendT: 0, beatT: 0, quickT: 0, quick: false };
  const R = window.RACE = { seed: 1, goal: GOAL, on: false, at: 0, others: {}, bots: [], fin: null, me: null, players: {}, ended: false };
  const FB = () => window.GR && GR.FB;
  function fb(path, method, body) { if (!FB()) return Promise.resolve(null); return fetch(FB() + '/' + path + '.json', { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.ok ? r.json() : null).catch(() => null); }
  const rp = () => 'rooms/grin/' + NET.code;
  const srvNow = () => Date.now() + NET.off;
  const myName = () => (window.GR && GR.name ? GR.name() : 'Player').slice(0, 14);
  const mySkin = () => { try { return G().SV().skin; } catch (e) { return 'grin'; } };
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, '');
  const clean = n => (window.GR && GR.clean ? GR.clean(n) : n);
  function view(v) { ['rStart', 'rLobby', 'rCount', 'rRes'].forEach(k => $(k).style.display = k === v ? 'flex' : 'none'); $('rBack').style.display = v === 'rCount' || v === 'rRes' ? 'none' : ''; }
  function msg(t) { $('rMsg').textContent = t || ''; }
  function syncClock() { const k = 'g' + Math.random().toString(36).slice(2, 8), t0 = Date.now(); return fb('rooms/probe/' + k, 'PUT', { t: { '.sv': 'timestamp' } }).then(r => { const t1 = Date.now(); if (r && r.t) NET.off = r.t - (t0 + t1) / 2; fb('rooms/probe/' + k, 'DELETE'); }); }
  const entry = () => ({ n: myName(), sk: mySkin(), t: { '.sv': 'timestamp' } });

  // ---------- rooms ----------
  function code4() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  async function create(quick) {
    if (!FB()) { msg('Racing needs the online database'); return; }
    msg('Making a room…'); await syncClock(); NET.code = code4(); NET.slot = 0; NET.host = true; NET.quick = !!quick;
    await fb(rp(), 'PUT', { p: { 0: entry() }, st: 'lobby', made: { '.sv': 'timestamp' } });
    if (quick) { const ad = () => fb('rooms/grinq/' + NET.code, 'PUT', { t: { '.sv': 'timestamp' } }); ad(); clearInterval(NET.quickT); NET.quickT = setInterval(ad, 4000); }
    lobby();
  }
  async function join(code) {
    if (!FB()) { msg('Racing needs the online database'); return false; }
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (code.length !== 4) { msg('Codes are 4 letters'); return false; }
    msg('Joining…'); await syncClock(); NET.code = code;
    const room = await fb(rp()); if (!room || !room.p) { msg('No room with that code'); NET.code = null; return false; }
    if (room.st !== 'lobby') { msg('That race already started'); NET.code = null; return false; }
    let free = -1; for (let i = 0; i < MAXP; i++) if (!room.p[i]) { free = i; break; }
    if (free < 0) { msg('That room is full'); NET.code = null; return false; }
    NET.slot = free; NET.host = false; await fb(rp() + '/p/' + free, 'PUT', entry()); lobby(); return true;
  }
  async function quick() {
    if (!FB()) { msg('Racing needs the online database'); return; }
    msg('Finding a race…'); await syncClock();
    const list = await fb('rooms/grinq') || {}, now = srvNow();
    const codes = Object.keys(list).filter(c => list[c] && now - (list[c].t || 0) < 12000).sort(() => Math.random() - .5);
    for (const c of codes) { if (await join(c)) return; }
    create(true);
  }
  function leave() {
    clearInterval(NET.lobbyT); clearInterval(NET.quickT); clearInterval(NET.sendT); closeStream();
    if (NET.code) { if (NET.host) { fb('rooms/grinq/' + NET.code, 'DELETE'); fb(rp(), 'DELETE'); } else fb(rp() + '/p/' + NET.slot, 'DELETE'); }
    NET.code = null; NET.slot = -1; NET.host = false; R.on = false; R.others = {}; R.bots = [];
  }
  // ---------- lobby ----------
  function lobby() { view('rLobby'); msg(''); $('rCodeShow').textContent = NET.code; $('rGo').style.display = NET.host ? '' : 'none'; $('rBotsL').style.display = NET.host ? '' : 'none'; $('rWait').textContent = NET.host ? '' : 'Waiting for the host to start…'; clearInterval(NET.lobbyT); NET.lobbyT = setInterval(lobbyPoll, 1000); lobbyPoll(); }
  async function lobbyPoll() {
    if (!NET.code) return; const room = await fb(rp());
    if (!room) { if (!R.on) { clearInterval(NET.lobbyT); view('rStart'); msg('The host closed the room'); NET.code = null; } return; }
    const p = room.p || {}; R.players = p;
    if (NET.slot >= 0 && !p[NET.slot] && !R.on) { fb(rp() + '/p/' + NET.slot, 'PUT', entry()); }
    fb(rp() + '/p/' + NET.slot + '/t', 'PUT', { '.sv': 'timestamp' });
    $('rPlayers').innerHTML = '<div class="hd">Racers (' + Object.keys(p).length + '/' + MAXP + ')</div>' + Object.keys(p).sort().map(k => '<div class="' + (+k === NET.slot ? 'me' : '') + '"><span><b style="color:' + COLORS[k % 6] + '">●</b> ' + esc(clean(p[k].n)) + (+k === 0 ? ' 👑' : '') + '</span><span>' + (+k === NET.slot ? 'you' : '') + '</span></div>').join('');
    if (NET.host) { // drop players who left (no heartbeat for 8s)
      const now = srvNow(); Object.keys(p).forEach(k => { if (+k !== 0 && p[k].t && now - p[k].t > 8000) fb(rp() + '/p/' + k, 'DELETE'); });
    }
    if (room.m && room.st === 'go' && !R.on) begin(room.m, p);
  }
  async function hostStart() {
    const p = R.players || {}, humans = Object.keys(p).length;
    const bots = $('rBots').checked && humans < 3 ? Math.min(2, 3 - humans + 1) : 0;
    const m = { seed: Math.floor(Math.random() * 1e9), at: srvNow() + 4200, goal: GOAL, bots };
    clearInterval(NET.quickT); fb('rooms/grinq/' + NET.code, 'DELETE');
    await fb(rp() + '/m', 'PUT', m); await fb(rp() + '/st', 'PUT', 'go'); begin(m, p);
  }
  // ---------- race ----------
  const BOTN = ['Bot Bongo', 'Bot Kiwi', 'Bot Mango', 'Bot Pip'];
  function mkBots(n, seed) { const out = []; for (let i = 0; i < n; i++) { let a = (seed + i * 7919) >>> 0; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; out.push({ n: BOTN[i], sk: ['specs', 'pug', 'lady', 'shaggy'][i], sp: 3.1 + rnd() * 1.1, ph: rnd() * 6, fall: [], rnd }); const b = out[i]; for (let k = 0; k < 6; k++) b.fall.push(12 + rnd() * 70); } return out; }
  function botMeters(b, t) { let m = 0, tt = 0; for (let s = 0; s < t; s += .1) { m += b.sp * .1 * (1 + Math.sin(s * .7 + b.ph) * .35); if (b.fall.some(f => Math.abs(s - f) < .05)) m = Math.max(0, m - 18); } return Math.min(R.goal, m); }
  function begin(m, players) {
    clearInterval(NET.lobbyT); R.on = true; R.ended = false; R.seed = m.seed; R.goal = m.goal || GOAL; R.at = m.at; R.fin = null; R.others = {}; R.players = players || {};
    R.bots = mkBots(m.bots || 0, m.seed); R.botFin = {};
    view('rCount'); const tick = () => { const left = R.at - srvNow(); if (left <= 0) { go(); return; } $('rCount').textContent = Math.ceil(left / 1000); setTimeout(tick, 100); }; tick();
    openStream();
  }
  function go() {
    G().mode = 'race'; G().start(); G().showOnly(null);
    clearInterval(NET.sendT); NET.sendT = setInterval(sendMe, 110);
  }
  function sendMe() {
    if (!R.on || !NET.code) return; const g = G(), P = g.P; if (!P) return;
    fb(rp() + '/s/' + NET.slot, 'PUT', { x: Math.round(P.x), y: Math.round(P.y), m: g.meters(-g.maxY), sk: mySkin(), n: myName(), f: R.fin || 0 });
  }
  function openStream() {
    closeStream();
    try {
      NET.es = new EventSource(FB() + '/' + rp() + '/s.json');
      const on = ev => { let d; try { d = JSON.parse(ev.data); } catch (e) { return; } if (!d) return; const path = d.path || '/', data = d.data;
        if (path === '/') { if (data) for (const k in data) ingest(k, data[k]); } else { const parts = path.split('/').filter(Boolean), k = parts[0]; if (parts.length === 1) ingest(k, data); else { const cur = Object.assign({}, R.others[k] || {}); cur[parts[1]] = data; ingest(k, cur); } } };
      NET.es.addEventListener('put', on); NET.es.addEventListener('patch', on);
      NET.es.onerror = () => { if (NET.es && NET.es.readyState === 2) poll(); };
    } catch (e) { poll(); }
  }
  function poll() { clearInterval(NET.pollT); NET.pollT = setInterval(() => { if (!R.on) { clearInterval(NET.pollT); return; } fb(rp() + '/s').then(o => { if (o) for (const k in o) ingest(k, o[k]); }); }, 150); }
  function closeStream() { try { if (NET.es) NET.es.close(); } catch (e) {} NET.es = null; clearInterval(NET.pollT); }
  function ingest(k, v) { if (+k === NET.slot) return; if (!v) { delete R.others[k]; return; } const o = R.others[k] || {}; o.tx = v.x; o.ty = v.y; if (o.x == null) { o.x = v.x; o.y = v.y; } o.m = v.m || 0; o.sk = v.sk; o.n = v.n; o.f = v.f || 0; o.seen = Date.now(); R.others[k] = o; }
  // called from the game every frame
  R.tick = function (dt) {
    if (!R.on) return; const g = G();
    for (const k in R.others) { const o = R.others[k]; o.x += (o.tx - o.x) * Math.min(1, dt * 10); o.y += (o.ty - o.y) * Math.min(1, dt * 10); }
    const t = (srvNow() - R.at) / 1000;
    R.bots.forEach((b, i) => { b.m = botMeters(b, t); b.x = (240 + Math.sin(t * .9 + b.ph) * 170); if (b.m >= R.goal && !R.botFin[i]) R.botFin[i] = Math.round(t * 1000); });
    if (!R.fin && g.meters(-g.maxY) >= R.goal) { R.fin = Math.max(1, Math.round(srvNow() - R.at)); sendMe(); g.SFX.world(); g.burst(g.P.x, g.P.y, ['#ffd23a', '#fff', '#ff5aa8', '#5ad0ff'], 60, 500, 300, 1.4); g.float(g.P.x, g.P.y - 60, '🏁 FINISHED!', '#ffd23a'); setTimeout(finish, 1400); }
    // everyone else done or 60 s after the first finisher / 4 min cap → results
    if (!R.ended && t > 240) finish();
  };
  R.respawn = function () {
    const g = G(), P = g.P; P.hurt = false; P.rot = 0; P.vx = 0; P.vy = 0; P.y = g.cam + g.H * 0.55; P.power = 'prop'; P.powT = P.powMax = 1.3; P.bub = 2; g.state = 'play';
    g.float(P.x, P.y - 50, '↺ RESPAWN', '#7ad8ff');
  };
  R.quit = function () { leave(); G().mode = 'normal'; G().state = 'menu'; G().showOnly('menu'); G().coinsUI(); };
  function standings() {
    const rows = [], t = (srvNow() - R.at) / 1000, g = G();
    rows.push({ n: myName() + ' (you)', me: 1, m: g.meters(-g.maxY), f: R.fin || 0, c: COLORS[NET.slot % 6] });
    for (const k in R.others) { const o = R.others[k]; if (Date.now() - (o.seen || 0) > 20000 && !o.f) continue; rows.push({ n: clean(o.n || '?'), m: o.m, f: o.f, c: COLORS[k % 6] }); }
    R.bots.forEach((b, i) => rows.push({ n: b.n, m: b.m || 0, f: R.botFin[i] || 0, c: '#aaa', bot: 1 }));
    rows.sort((a, b) => (a.f && b.f) ? a.f - b.f : a.f ? -1 : b.f ? 1 : b.m - a.m); return rows;
  }
  function finish() {
    if (R.ended) return; R.ended = true; const g = G();
    g.state = 'over'; clearInterval(NET.sendT); sendMe();
    view('rRes'); g.showOnly('race'); $('rBack').style.display = 'none';
    const render = () => {
      const rows = standings(); $('rResList').innerHTML = '<div class="hd">🏁 Results</div>' + rows.map((r, i) => '<div class="' + (r.me ? 'me' : '') + '"><span>' + (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' <b style="color:' + r.c + '">●</b> ' + esc(r.n) + '</span><span>' + (r.f ? (r.f / 1000).toFixed(1) + 's' : r.m + 'm') + '</span></div>').join('');
      return rows.findIndex(r => r.me);
    };
    const place = render(); let ups = 0; const live = setInterval(() => { render(); if (++ups > 40 || !R.ended) clearInterval(live); }, 1500);
    // rewards
    g.reloadSV(); const SV = g.SV(), coins = R.fin ? [400, 250, 150][place] || 75 : 40, xp = R.fin ? [500, 350, 250][place] || 150 : 80;
    SV.coins += coins; SV.s2 = SV.s2 || { xp: 0, got: {} }; SV.s2.xp += xp; SV.races = (SV.races || 0) + 1; if (R.fin && place === 0) SV.raceWins = (SV.raceWins || 0) + 1;
    const unl = g.grantTiers(); g.saveSV(); g.coinsUI();
    $('rRew').innerHTML = (R.fin ? (place === 0 ? '🏆 YOU WON! ' : 'You finished ' + (place + 1) + (['st', 'nd', 'rd'][place] || 'th') + '! ') : 'Time up! ') + '+' + coins + ' 🪙 · +' + xp + ' Season XP' + (unl.length ? '<br>🎟️ Unlocked: ' + unl.join(' · ') : '') + '<br><small>Race wins: ' + (SV.raceWins || 0) + '</small>';
  }
  R.drawWorld = function (cx) {
    if (!R.on) return; const g = G(), gy = -R.goal * 50;
    // finish line
    if (gy > g.cam - 40 && gy < g.cam + g.H + 40) { for (let x = 0; x < g.W; x += 20) for (let r = 0; r < 2; r++) { cx.fillStyle = ((x / 20 + r) % 2) ? '#fff' : '#111'; cx.fillRect(x, gy - 20 + r * 10, 20, 10); } cx.fillStyle = '#ffd23a'; cx.font = '900 18px system-ui'; cx.textAlign = 'center'; cx.fillText('🏁 FINISH · ' + R.goal + 'm', g.W / 2, gy - 28); }
    const ghost = (x, y, sk, name, col) => { if (y < g.cam - 60 || y > g.cam + g.H + 60) return; cx.save(); cx.globalAlpha = .5; g.drawFace(x, y, 1, 1, 0, g.PR * 2.1, sk && g.SKINS.some(s => s.id === sk) ? sk : 'grin'); cx.restore(); cx.font = '800 12px system-ui'; cx.textAlign = 'center'; cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillText(name, x + 1, y - g.PR - 13); cx.fillStyle = col; cx.fillText(name, x, y - g.PR - 14); };
    for (const k in R.others) { const o = R.others[k]; ghost(o.x, o.y, o.sk, clean(o.n || '?'), COLORS[k % 6]); }
    R.bots.forEach(b => ghost(b.x, -b.m * 50 - 20, b.sk, b.n, '#ccc'));
  };
  R.drawHud = function (cx) {
    if (!R.on) return; const g = G(), x = g.W - 18, top = 120, h = 300;
    cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(x - 3, top, 6, h); cx.fillStyle = '#ffd23a'; cx.font = '14px system-ui'; cx.textAlign = 'center'; cx.fillText('🏁', x, top - 6);
    const dot = (m, col, me) => { const y = top + h - Math.min(1, m / R.goal) * h; cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, me ? 8 : 6, 0, 7); cx.fill(); if (me) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); } };
    R.bots.forEach(b => dot(b.m || 0, '#aaa')); for (const k in R.others) dot(R.others[k].m || 0, COLORS[k % 6]); dot(g.meters(-g.maxY), COLORS[NET.slot % 6], 1);
    const t = Math.max(0, (srvNow() - R.at) / 1000); cx.textAlign = 'center'; cx.font = '900 20px system-ui'; cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fillText('⏱ ' + t.toFixed(1) + 's', g.W / 2 + 1, 33); cx.fillStyle = '#fff'; cx.fillText('⏱ ' + t.toFixed(1) + 's', g.W / 2, 32);
    const rows = standings(), me = rows.findIndex(r => r.me); cx.font = '800 13px system-ui'; cx.fillStyle = '#ffd23a'; cx.fillText('Place ' + (me + 1) + '/' + rows.length, g.W / 2, 52);
  };
  // ---------- buttons ----------
  $('raceBtn').onclick = () => { G().showOnly('race'); view(NET.code ? 'rLobby' : 'rStart'); msg(''); };
  $('rBack').onclick = () => { leave(); G().showOnly('menu'); };
  $('rQuick').onclick = quick; $('rCreate').onclick = () => create(false); $('rJoin').onclick = () => join($('rCode').value);
  $('rCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join($('rCode').value); });
  $('rGo').onclick = hostStart;
  $('rAgain').onclick = () => { const wasHost = NET.host; leave(); G().mode = 'normal'; view('rStart'); G().showOnly('race'); quick(); };
  $('rMenu').onclick = () => { leave(); G().mode = 'normal'; G().state = 'menu'; G().showOnly('menu'); };
  addEventListener('beforeunload', leave);
})();
