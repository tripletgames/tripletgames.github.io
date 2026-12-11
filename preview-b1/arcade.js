/* Triple T Games · Arcade Coins
   One coin wallet shared by all the quick arcade games. Each game pays coins at the end of a run
   and has its own unlockable looks in a 🛒 shop.
   Game API:
     ARC.init('snake', { items: [{ id, n, c (price), sw: [colors for the swatch], ... }], pay: score => coins, onChange: item => {} })
     ARC.item()          -> the equipped item for this game
     ARC.reward(score)   -> call once at the end of a run */
(function () {
  'use strict';
  var L = { get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var game = null, cfg = null, btn, modal, toast, tT = 0, open = false;
  function coins() { return Math.floor(L.get('arc_coins', 0)); }
  function addCoins(n) { L.set('arc_coins', coins() + n); }
  function owned() { var o = L.get('arc_own', {}); o[game] = o[game] || {}; o[game][cfg.items[0].id] = 1; return o; }
  function eqId() { var e = L.get('arc_eq', {}); return e[game] || cfg.items[0].id; }
  function item() { if (!cfg) return null; var id = eqId(); for (var i = 0; i < cfg.items.length; i++) if (cfg.items[i].id === id) return cfg.items[i]; return cfg.items[0]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function esc(s) { return String(s).replace(/[<>&"]/g, ''); }
  function swatch(it) { var c = it.sw || ['#888']; if (c.length === 1) return c[0]; return 'linear-gradient(135deg,' + c.join(',') + ')'; }

  var css = '#arcB{position:fixed;left:14px;bottom:14px;z-index:99990;background:#7aff9a;color:#062a10;border:0;border-radius:999px;padding:9px 14px;font:800 14px system-ui;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}#arcB:hover{transform:scale(1.05)}' +
    '#arcM{position:fixed;inset:0;z-index:99995;background:rgba(0,0,0,.7);display:none;align-items:center;justify-content:center;font:14px system-ui;color:#fff}#arcM.on{display:flex}' +
    '#arcM .bx{background:#15121f;border:2px solid #7aff9a;border-radius:16px;padding:16px 18px;width:min(560px,94vw);max-height:86vh;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.6)}' +
    '#arcM h3{margin:0;font:900 22px system-ui;color:#7aff9a}#arcM .sub{color:#aaa;font-size:12px;margin:4px 0 12px}#arcM .x{float:right;background:none;border:0;color:#aaa;font-size:22px;cursor:pointer}' +
    '#arcM .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}#arcM .it{background:rgba(255,255,255,.06);border:2px solid transparent;border-radius:12px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}' +
    '#arcM .it.eq{border-color:#7aff9a}#arcM .sw{width:64px;height:64px;border-radius:14px;box-shadow:inset 0 0 0 3px rgba(255,255,255,.15)}#arcM .it b{font-size:13px}#arcM .it small{color:#aaa;font-size:11px;min-height:14px}' +
    '#arcM .it button{border:0;border-radius:8px;padding:6px 10px;font-weight:800;cursor:pointer;background:#7aff9a;color:#062a10;width:100%}#arcM .it button:disabled{background:#333;color:#888;cursor:default}' +
    '#arcT{position:fixed;left:50%;bottom:70px;transform:translateX(-50%) translateY(140px);z-index:99992;background:#7aff9a;color:#062a10;border-radius:12px;padding:10px 18px;font:800 15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.5);transition:transform .35s;pointer-events:none;text-align:center}#arcT.on{transform:translateX(-50%) translateY(0)}';
  function ui() {
    if (btn || !document.body) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    btn = document.createElement('button'); btn.id = 'arcB'; btn.tabIndex = -1;
    modal = document.createElement('div'); modal.id = 'arcM';
    toast = document.createElement('div'); toast.id = 'arcT';
    document.body.appendChild(btn); document.body.appendChild(modal); document.body.appendChild(toast);
    btn.onclick = function (e) { e.stopPropagation(); btn.blur(); show(); };
    modal.addEventListener('mousedown', function (e) { e.stopPropagation(); if (e.target === modal) hide(); });
    modal.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    // keep game controls from firing while the shop is open
    addEventListener('keydown', function (e) { if (!open) return; if (e.key === 'Escape') hide(); e.stopImmediatePropagation(); e.preventDefault(); }, true);
    addEventListener('keyup', function (e) { if (open) { e.stopImmediatePropagation(); } }, true);
    label();
  }
  function label() { if (btn) btn.textContent = '🛒 Shop · 🪙 ' + coins().toLocaleString(); }
  function show() { open = true; modal.classList.add('on'); draw(); }
  function hide() { open = false; modal.classList.remove('on'); }
  function draw() {
    var own = owned()[game], eq = eqId(), c = coins();
    var h = '<div class="bx"><button class="x">✕</button><h3>🛒 ' + esc(cfg.title || 'Shop') + '</h3><div class="sub">🪙 ' + c.toLocaleString() + ' coins · earned by playing any game on the site. Spend them here or on home page skins in the 🛒 Shop.</div><div class="g">';
    cfg.items.forEach(function (it) {
      var o = !!own[it.id], e = it.id === eq, can = c >= (it.c || 0);
      h += '<div class="it' + (e ? ' eq' : '') + '"><div class="sw" style="background:' + swatch(it) + '"></div><b>' + esc(it.n) + '</b><small>' + esc(it.d || '') + '</small><button data-id="' + esc(it.id) + '"' + (e || (!o && !can) ? ' disabled' : '') + '>' + (e ? 'Equipped' : o ? 'Equip' : '🪙 ' + (it.c || 0).toLocaleString()) + '</button></div>';
    });
    modal.innerHTML = h + '</div></div>';
    modal.querySelector('.x').onclick = hide;
    modal.querySelectorAll('button[data-id]').forEach(function (b) {
      b.onclick = function () {
        var it = cfg.items.filter(function (x) { return x.id === b.dataset.id; })[0], o = owned();
        if (!o[game][it.id]) { if (coins() < (it.c || 0)) return; addCoins(-(it.c || 0)); o[game][it.id] = 1; L.set('arc_own', o); }
        var e = L.get('arc_eq', {}); e[game] = it.id; L.set('arc_eq', e);
        label(); draw(); if (cfg.onChange) try { cfg.onChange(it); } catch (er) {}
      };
    });
  }
  function say(t) { ui(); toast.innerHTML = t; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { toast.classList.remove('on'); }, 3200); }
  function reward(score) {
    if (!cfg) return 0; score = +score || 0;
    var n = Math.max(0, Math.floor(cfg.pay ? cfg.pay(score) : score)); if (n <= 0 && score > 0) n = 1;
    var day = L.get('arc_day', ''), first = day !== today();
    if (first && n > 0) { n *= 2; L.set('arc_day', today()); }
    if (n > 0) { addCoins(n); label(); say('+' + n + ' 🪙 Arcade Coins' + (first ? ' <small>(first game today x2!)</small>' : '') + '<br><small>' + coins().toLocaleString() + ' total · spend them in 🛒 Shop</small>'); }
    return n;
  }
  // ---- shared hats for games whose player is a round face (catch, flappy) ----
  var HATS = [
    { id: 'none', n: 'No hat', c: 0, sw: ['#333', '#555'] },
    { id: 'party', n: 'Party Hat', c: 60, sw: ['#ff5aa8', '#ffd23a'] },
    { id: 'cap', n: 'Ball Cap', c: 100, sw: ['#3b82f6', '#1e3a8a'] },
    { id: 'shades', n: 'Shades', c: 150, sw: ['#111', '#444'] },
    { id: 'phones', n: 'Headphones', c: 220, sw: ['#ef4444', '#222'] },
    { id: 'wizard', n: 'Wizard Hat', c: 350, sw: ['#6d28d9', '#facc15'] },
    { id: 'viking', n: 'Viking Helm', c: 500, sw: ['#9ca3af', '#f5f5dc'] },
    { id: 'halo', n: 'Halo', c: 800, sw: ['#fff8c0', '#ffd23a'] },
    { id: 'crown', n: 'Crown', c: 1200, sw: ['#ffe14a', '#c89a00'] }];
  function hat(g, r, id) {
    id = id || (item() || {}).id; if (!id || id === 'none') return; var u = r / 30; g.save(); g.lineJoin = 'round';
    if (id === 'party') { g.fillStyle = '#ff5aa8'; g.beginPath(); g.moveTo(-14 * u, -24 * u); g.lineTo(4 * u, -62 * u); g.lineTo(16 * u, -22 * u); g.closePath(); g.fill(); g.fillStyle = '#ffd23a'; for (var i = 0; i < 3; i++) { g.beginPath(); g.arc((-4 + i * 6) * u, (-30 - i * 9) * u, 2.6 * u, 0, 7); g.fill(); } g.beginPath(); g.arc(4 * u, -63 * u, 5 * u, 0, 7); g.fill(); }
    else if (id === 'cap') { g.fillStyle = '#3b82f6'; g.beginPath(); g.arc(0, -18 * u, 24 * u, Math.PI, 0); g.fill(); g.fillStyle = '#1e3a8a'; g.beginPath(); g.ellipse(18 * u, -19 * u, 20 * u, 5 * u, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -40 * u, 3 * u, 0, 7); g.fill(); }
    else if (id === 'shades') { g.fillStyle = '#111'; g.beginPath(); g.roundRect(-25 * u, -12 * u, 21 * u, 12 * u, 4 * u); g.roundRect(4 * u, -12 * u, 21 * u, 12 * u, 4 * u); g.fill(); g.fillRect(-5 * u, -9 * u, 10 * u, 3 * u); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-21 * u, -10 * u, 6 * u, 3 * u); g.fillRect(8 * u, -10 * u, 6 * u, 3 * u); }
    else if (id === 'phones') { g.strokeStyle = '#222'; g.lineWidth = 5 * u; g.beginPath(); g.arc(0, -2 * u, 30 * u, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.roundRect(-36 * u, -14 * u, 11 * u, 22 * u, 4 * u); g.roundRect(25 * u, -14 * u, 11 * u, 22 * u, 4 * u); g.fill(); }
    else if (id === 'wizard') { g.fillStyle = '#6d28d9'; g.beginPath(); g.moveTo(-26 * u, -20 * u); g.quadraticCurveTo(2 * u, -40 * u, 14 * u, -76 * u); g.quadraticCurveTo(12 * u, -40 * u, 28 * u, -20 * u); g.closePath(); g.fill(); g.fillStyle = '#5b21b6'; g.beginPath(); g.ellipse(0, -20 * u, 34 * u, 7 * u, 0, 0, 7); g.fill(); g.fillStyle = '#facc15'; g.font = (12 * u) + 'px serif'; g.textAlign = 'center'; g.fillText('★', 2 * u, -38 * u); g.fillText('✦', 10 * u, -56 * u); }
    else if (id === 'viking') { g.fillStyle = '#f5f5dc'; g.beginPath(); g.moveTo(-22 * u, -22 * u); g.quadraticCurveTo(-44 * u, -30 * u, -40 * u, -56 * u); g.quadraticCurveTo(-30 * u, -36 * u, -14 * u, -30 * u); g.fill(); g.beginPath(); g.moveTo(22 * u, -22 * u); g.quadraticCurveTo(44 * u, -30 * u, 40 * u, -56 * u); g.quadraticCurveTo(30 * u, -36 * u, 14 * u, -30 * u); g.fill(); g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(0, -16 * u, 26 * u, Math.PI, 0); g.fill(); g.fillStyle = '#6b7280'; g.fillRect(-26 * u, -19 * u, 52 * u, 6 * u); }
    else if (id === 'halo') { g.strokeStyle = '#ffd23a'; g.shadowColor = '#fff8c0'; g.shadowBlur = 12 * u; g.lineWidth = 5 * u; g.beginPath(); g.ellipse(0, -42 * u, 22 * u, 7 * u, 0, 0, 7); g.stroke(); }
    else if (id === 'crown') { g.fillStyle = '#ffe14a'; g.strokeStyle = '#a07800'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(-22 * u, -20 * u); g.lineTo(-26 * u, -48 * u); g.lineTo(-11 * u, -34 * u); g.lineTo(0, -54 * u); g.lineTo(11 * u, -34 * u); g.lineTo(26 * u, -48 * u); g.lineTo(22 * u, -20 * u); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(0, -30 * u, 4 * u, 0, 7); g.fill(); g.fillStyle = '#3b82f6'; g.beginPath(); g.arc(-14 * u, -27 * u, 3 * u, 0, 7); g.arc(14 * u, -27 * u, 3 * u, 0, 7); g.fill(); }
    g.restore();
  }
  window.ARC = {
    HATS: HATS, hat: hat,
    init: function (g, c) { game = g; cfg = c; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui(); },
    item: item, reward: reward, coins: coins, refresh: label, show: function () { ui(); show(); }
  };
})();
