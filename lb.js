/* Triple T Games · shared global leaderboards.
   Watches each game's "best score" save and posts it online, and adds a 🏆 button with the top 10. */
(function () {
  'use strict';
  var page = (location.pathname.split('/').pop() || '').replace('.html', '');
  // key: localStorage key the game already saves its best into. low: lower is better. get: turn the saved value into a number.
  // max: highest score the game can really reach; anything above it is never posted.
  var CFG = {
    '2048': { key: 'best2048', t: '2048', u: 'pts' },
    breakout: { key: 'breakoutBest', t: 'Brick Blitz', u: 'pts' },
    catch: { key: 'catchBest', t: 'Catch', u: 'pts' },
    flappy: { key: 'flappyBest', t: 'Flappy', u: 'pts' },
    golf: { key: 'golf_best', t: 'Mini Golf', u: 'strokes', low: 1 },
    hog: { key: 'hogBest', t: 'Hog', u: 'pts' },
    hopper: { key: 'rh_best', t: 'Hopper', u: 'pts' },
    invaders: { key: 'invBest', t: 'Invaders', u: 'pts' },
    reaction: { key: 'reflexBest', t: 'Reaction Time', u: 'ms', low: 1 },
    rhythm: { key: 'nr_best', t: 'Rhythm', u: 'pts', get: function (v) { var o = JSON.parse(v) || {}, m = 0; for (var k in o) if (o[k] && +o[k].s > m) m = +o[k].s; return m; } },
    simon: { key: 'simonBest', t: 'Simon', u: 'rounds' },
    snake: { key: 'snake2Best', t: 'Snake', u: 'pts' },
    stack: { key: 'stackBest', t: 'Stack', u: 'floors' },
    whack: { key: 'whackBest', t: 'Whack', u: 'pts' },
    dontlook: { key: 'dlBest', t: "Don't Look", u: 's', low: 1 },
    pig: { key: 'pigBest', t: 'Pig', u: 'pts' },
    blocks: { key: 'blocksBest', t: 'Blocks', u: 'pts' },
    swing: { key: 'swingBest', t: 'Demetrius Swing', u: 'm' },
    strike: { key: 'strikeBest', t: 'Spin Strike', u: 'pts' },
    rocket: { key: 'rocketBest', t: 'Rocket Rise', u: 'm', fmt: function (m) { return m >= 10000 ? (m / 1000).toFixed(1) + ' km' : Math.floor(m).toLocaleString() + ' m'; } },
    mine: { key: 'mineBest', t: 'Deep Dig', u: 'm deep', quiet: 1, max: 9790 }, // blocks past 9,790m can't be broken in normal play
    zombies: { key: 'zombiesBest', t: 'Zombie Siege 3D', u: 'waves' },
    dungeon: { key: 'dungeonBest', t: 'Dungeon Delve', u: 'pts' },
    obby: { key: 'obbyBest', t: 'Obby Rush 3D', u: 'stages' },
    nova: { key: 'novaBest', t: 'Nova Strike', u: 'pts' },
    kart: { key: 'kartWins', t: 'Kart Clash 3D', u: 'wins' },
    castle: { key: 'castleStars', t: 'Kingdom Charge', u: 'stars' },
    getaway: { key: 'gwEarned', t: 'Getaway 3D', u: '$ earned' },
    madlab: { key: 'mlStars', t: 'Mad Lab', u: 'stars' },
    monstertamer: { key: 'mtDex', t: 'Monster Tamer', u: 'monsters caught' },
    arenalegends: { key: 'alWins', t: 'Arena Legends', u: 'wins' },
    toybox: { key: 'tbtWins', t: 'Toybox Takedown', u: 'wins' },
    tinytycoon: { key: 'tycPop', t: 'Tiny Tycoon', u: 'people' },
    deepblue: { key: 'deepBlueBest', t: 'Sub Safari', u: 'm deep' },
    hoopstars: { key: 'hoopWins', t: 'Hoop Stars', u: 'wins' },
    rocketball: { key: 'rbWins', t: 'Turbo Goal 3D', u: 'wins' },
    starflipper: { key: 'sfBest', t: 'Star Flipper', u: 'pts' },
    gemcascade: { key: 'gcStars', t: 'Gem Cascade', u: 'stars' },
    snackshack: { key: 'ssBest', t: 'Snack Shack', u: '$ earned' },
    saddleup: { key: 'saddleStars', t: 'Saddle Up', u: 'stars' },
    pinpalace: { key: 'bowlBest', t: 'Pin Palace', u: 'pts' },
    poplagoon: { key: 'lagoonBest', t: 'Pop Lagoon', u: 'pts' },
    cratecrew: { key: 'crateStars', t: 'Crate Crew', u: 'stars' },
    tinytactics: { key: 'tinytacStars', t: 'Tiny Tactics', u: 'stars' },
    powderrun: { key: 'powderBest', t: 'Powder Run', u: 'pts' },
    oddfish: { key: 'odd_best', t: 'Odd Fish', u: 'pts' },
    keyboardkaiju: { key: 'kkBest', t: 'Keyboard Kaiju', u: 'pts' },
    lifestory: { key: 'ls_best', t: 'Life Story', u: 'pts' },
    survivors: { t: 'Survivors', u: 's', fmt: function (s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); } }
  };
  var C = CFG[page]; if (!C) return;
  C.t = (document.title || C.t).split(' · ')[0] || C.t;
  var path = 'lb/g_' + page;
  function GR() { return window.GR && window.GR.FB ? window.GR : null; }
  function fmt(s) { return C.fmt ? C.fmt(s) : (Math.round(s * 10) / 10).toLocaleString() + ' ' + C.u; }
  function esc(s) { return String(s).replace(/[<>&"]/g, ''); }
  function possible(s) { return isFinite(s) && s > 0 && !(C.max && s > C.max); }
  function better(a, b) { return b == null || (C.low ? a < b : a > b); }

  // ---------- UI ----------
  var css = document.createElement('style');
  css.textContent = '#ttlbB{position:fixed;right:14px;bottom:14px;z-index:99990;background:#ffd23a;color:#2a1c00;border:0;border-radius:999px;padding:9px 14px;font:800 14px system-ui;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}#ttlbB:hover{transform:scale(1.05)}' +
    '#ttlbP{position:fixed;right:14px;bottom:62px;z-index:99991;width:290px;max-height:70vh;overflow:auto;background:#15121f;color:#fff;border:2px solid #ffd23a;border-radius:14px;padding:12px 14px;font:14px system-ui;box-shadow:0 10px 40px rgba(0,0,0,.6);display:none}' +
    '#ttlbP h3{margin:0 0 2px;font:900 18px system-ui;color:#ffd23a}#ttlbP .s{color:#aaa;font-size:12px;margin-bottom:8px}#ttlbP .r{display:flex;justify-content:space-between;padding:5px 8px;border-radius:8px}#ttlbP .r:nth-child(odd){background:rgba(255,255,255,.05)}#ttlbP .me{background:#ffd23a!important;color:#2a1c00;font-weight:800}#ttlbP .x{float:right;background:none;border:0;color:#aaa;font-size:18px;cursor:pointer}' +
    '#ttlbT{position:fixed;left:50%;top:18px;transform:translateX(-50%) translateY(-120px);z-index:99992;background:#ffd23a;color:#2a1c00;border-radius:12px;padding:10px 18px;font:800 15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.5);transition:transform .35s}#ttlbT.on{transform:translateX(-50%) translateY(0)}';
  var btn, panel, toast, open = false;
  function ui() {
    if (btn || !document.body) return;
    document.head.appendChild(css);
    btn = document.createElement('button'); btn.id = 'ttlbB'; btn.textContent = '🏆 Leaderboard'; btn.tabIndex = -1;
    panel = document.createElement('div'); panel.id = 'ttlbP';
    toast = document.createElement('div'); toast.id = 'ttlbT';
    document.body.appendChild(btn); document.body.appendChild(panel); document.body.appendChild(toast);
    btn.onclick = function (e) { e.stopPropagation(); btn.blur(); open = !open; panel.style.display = open ? 'block' : 'none'; if (open) render(); };
    panel.addEventListener('mousedown', function (e) { e.stopPropagation(); });
  }
  function load() { var g = GR(); if (!g) return Promise.reject(); return fetch(g.FB + '/' + path + '.json').then(function (r) { return r.json(); }).then(function (d) {
      return Object.keys(d || {}).map(function (k) { return { k: k, n: d[k] && d[k].n, s: d[k] && +d[k].s }; }).filter(function (r) { return r.n && isFinite(r.s) && r.s > 0; })
        .sort(function (a, b) { return C.low ? a.s - b.s : b.s - a.s; }); }); }
  function render() {
    var g = GR(); panel.innerHTML = '<button class="x">✕</button><h3>🏆 ' + esc(C.t) + '</h3><div class="s">Loading…</div>';
    panel.querySelector('.x').onclick = function () { open = false; panel.style.display = 'none'; };
    if (!g) { panel.querySelector('.s').textContent = 'Leaderboard is offline right now'; return; }
    load().then(function (rows) {
      var me = g.id, mi = -1; rows.forEach(function (r, i) { if (r.k === me) mi = i; });
      var h = '<div class="s">' + rows.length + ' player' + (rows.length === 1 ? '' : 's') + ' · ' + (C.low ? 'lowest' : 'highest') + ' wins' + (mi >= 0 ? ' · you are #' + (mi + 1) : '') + '</div>';
      h += rows.slice(0, 10).map(function (r, i) { return '<div class="r' + (r.k === me ? ' me' : '') + '"><span>' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1) + '.') + ' ' + esc(g.clean ? g.clean(r.n) : r.n) + '</span><span>' + fmt(r.s) + '</span></div>'; }).join('');
      if (mi >= 10) h += '<div class="r me"><span>' + (mi + 1) + '. You</span><span>' + fmt(rows[mi].s) + '</span></div>';
      if (!rows.length) h += '<div class="s">No scores yet. Be the first!</div>';
      panel.innerHTML = '<button class="x">✕</button><h3>🏆 ' + esc(C.t) + '</h3>' + h;
      panel.querySelector('.x').onclick = function () { open = false; panel.style.display = 'none'; };
    }).catch(function () { panel.querySelector('.s').textContent = 'Leaderboard unavailable right now'; });
  }
  var tT = 0; function say(t) { ui(); if (!toast) return; toast.textContent = t; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { toast.classList.remove('on'); }, 3500); }

  // ---------- posting ----------
  var busy = null;
  function post(score) {
    score = +score; if (!possible(score)) return;
    var g = GR(); if (!g) { setTimeout(function () { post(score); }, 1500); return; }
    if (busy === score) return; busy = score;
    var url = g.FB + '/' + path + '/' + g.id + '.json';
    fetch(url).then(function (r) { return r.json(); }).then(function (cur) {
      if (cur && !better(score, +cur.s)) return null;
      return fetch(url, { method: 'PUT', body: JSON.stringify({ n: String(g.name()).slice(0, 20), s: score, t: { '.sv': 'timestamp' } }) }).then(load).then(function (rows) {
        var i = -1; rows.forEach(function (r, j) { if (r.k === g.id) i = j; });
        if (!C.quiet) say('🏆 New best posted: ' + fmt(score) + (i >= 0 ? ' · #' + (i + 1) + ' of ' + rows.length + ' worldwide' : ''));
        if (open) render();
      });
    }).catch(function () {}).then(function () { busy = null; });
  }
  window.TTLB = { post: post, show: function () { ui(); open = true; panel.style.display = 'block'; render(); } };

  // watch the game's own best-score save
  if (C.key) {
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      orig.apply(this, arguments);
      if (this === window.localStorage && k === C.key) { try { post(C.get ? C.get(v) : parseFloat(JSON.parse(v))); } catch (e) { post(parseFloat(v)); } }
    };
    // post an existing best once (so old records show up on the board)
    setTimeout(function () { try { var v = localStorage.getItem(C.key); if (v != null) { var s = C.get ? C.get(v) : parseFloat(JSON.parse(v)); var g = GR(); if (g && possible(s)) { var url = g.FB + '/' + path + '/' + g.id + '.json'; fetch(url).then(function (r) { return r.json(); }).then(function (cur) { if (!cur || better(s, +cur.s)) fetch(url, { method: 'PUT', body: JSON.stringify({ n: String(g.name()).slice(0, 20), s: s, t: { '.sv': 'timestamp' } }) }); }).catch(function () {}); } } } catch (e) {} }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
})();
