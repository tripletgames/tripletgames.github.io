/* Triple T Games · coins for playing
   Loaded by presence.js on every game page. While you're actually playing (tab open and you pressed a key,
   clicked or tapped in the last minute), you earn coins into the shared wallet (arc_coins, the same coins the
   arcade games pay). Spend them in the 🛒 Shop on the home page.
   Rate: 3 coins per minute of play, up to 300 a day from play time. */
(function () {
  'use strict';
  if (window.__ttCoins) return; window.__ttCoins = true;
  var PER_MIN = 3, DAY_CAP = 300, IDLE_MS = 60000, TICK = 5000;
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var lastInput = 0;
  function poke() { lastInput = Date.now(); }
  ['keydown', 'pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(function (ev) { addEventListener(ev, poke, { capture: true, passive: true }); });
  var lastMove = 0; addEventListener('mousemove', function () { var n = Date.now(); if (n - lastMove > 2000) { lastMove = n; poke(); } }, { capture: true, passive: true });
  var game = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  setInterval(function () {
    if (document.visibilityState === 'hidden' || Date.now() - lastInput > IDLE_MS) return;
    var p = get('skin_pt', null), d = today();
    if (!p || p.d !== d) p = { d: d, c: 0, s: 0 };
    if (p.c >= DAY_CAP) return;
    p.s += TICK / 1000;
    if (p.s >= 60) {
      p.s -= 60; var n = Math.min(PER_MIN, DAY_CAP - p.c); p.c += n;
      set('arc_coins', Math.floor(get('arc_coins', 0)) + n);
      var w = get('skin_new', { n: 0, g: {} }); w.n += n; w.g = w.g || {}; w.g[game] = (w.g[game] || 0) + n; set('skin_new', w);
      if (window.ARC && ARC.refresh) ARC.refresh();
    }
    set('skin_pt', p);
  }, TICK);
})();
