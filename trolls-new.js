// New silly trolls for the Arcade admin panel (Dec 2026 batch).
// presence.js loads this file and it adds itself to the troll list (see WIRING.md).
// Every troll here is harmless: it only changes what's on screen or plays a short sound.
// None of them touch saves or money, ask for anything, or flash. Each one stops on its own
// after the timer picked in the admin panel (never more than 30 seconds), on "Stop everything", or on refresh.
(function () {
  'use strict';
  if (window.__grtNew) return; window.__grtNew = true;
  var MAX = 30, Z = 2147483644;

  // ---------- helpers ----------
  var ac = null;
  function audio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
  function tone(type, f0, f1, len, vol, at) {
    var a = audio(); if (!a) return; var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function el(tag, css, text) { var d = document.createElement(tag); d.setAttribute('data-gr-troll', '1'); if (css) d.style.cssText = css; if (text != null) d.textContent = text; document.documentElement.appendChild(d); return d; }
  function style(text) { var s = document.createElement('style'); s.setAttribute('data-gr-troll', '1'); s.textContent = text; (document.head || document.documentElement).appendChild(s); return function () { s.remove(); }; }
  function htmlStyle(props) { var h = document.documentElement, old = {}; for (var p in props) { old[p] = h.style[p]; h.style[p] = props[p]; } return function () { for (var p in old) h.style[p] = old[p]; }; }
  function loop(fn) { var on = true; (function f(t) { if (!on) return; try { fn(t || 0); } catch (e) { on = false; return; } requestAnimationFrame(f); })(); return function () { on = false; }; }
  function canvas() { var c = el('canvas', 'position:fixed;inset:0;width:100vw;height:100vh;z-index:' + Z + ';pointer-events:none'); return c; }
  var mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
  addEventListener('pointerdown', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  var pops = [];
  function clearPops() { pops.forEach(function (d) { d.remove(); }); pops = []; }
  function popWord(x, y, text, size) {
    var d = el('div', 'position:fixed;left:' + x + 'px;top:' + y + 'px;z-index:' + (Z + 1) + ';pointer-events:none;font:900 ' + (size || 26) + 'px system-ui,sans-serif;color:#fff;text-shadow:0 2px 0 #000,0 0 6px #000;white-space:nowrap;transform:translate(-50%,-50%)', text);
    try { d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: 'translate(-50%,-140%) scale(1.1)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,-220%) scale(1)', opacity: 0 }], { duration: 900, easing: 'ease-out' }); } catch (e) {}
    pops.push(d); setTimeout(function () { d.remove(); var i = pops.indexOf(d); if (i >= 0) pops.splice(i, 1); }, 900);
  }
  function keyOrClick(fn) {
    var last = 0, h = function (e) { if (e.repeat) return; var now = Date.now(); if (now - last < 120) return; last = now; var p = e.type === 'keydown' ? { x: rnd(innerWidth * 0.2, innerWidth * 0.8), y: rnd(innerHeight * 0.3, innerHeight * 0.7) } : { x: e.clientX, y: e.clientY }; fn(p.x, p.y); };
    addEventListener('pointerdown', h, true); addEventListener('keydown', h, true);
    return function () { removeEventListener('pointerdown', h, true); removeEventListener('keydown', h, true); };
  }
  function cluck() { tone('square', 900, 600, 0.07, 0.07); tone('square', 1100, 500, 0.12, 0.07, 0.09); }
  function honk() { tone('sawtooth', 330, 300, 0.22, 0.09); tone('square', 415, 380, 0.22, 0.05); }
  function quack() { tone('sawtooth', 620, 380, 0.16, 0.06); }
  function popSound() { tone('sine', 900, 1500, 0.06, 0.08); }
  function thump() { tone('triangle', 160, 50, 0.25, 0.18); }

  // ---------- the trolls ----------
  var T = {
    // confetti shoots up from both bottom corners every second
    cannon: function () {
      var c = canvas(), g = c.getContext('2d'), parts = [], cols = ['#ff4a4a', '#ffd23a', '#4ade80', '#5ac8ff', '#c878ff', '#ff8ad8', '#fff'];
      function burst() { var W = innerWidth, H = innerHeight; [[0, 1], [W, -1]].forEach(function (s) { for (var i = 0; i < 70; i++) { var a = -Math.PI / 2 + s[1] * rnd(0.15, 0.75), v = rnd(9, 19); parts.push({ x: s[0], y: H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6.3), vr: rnd(-0.3, 0.3), w: rnd(6, 12), h: rnd(4, 7), c: pick(cols), life: 1 }); } }); thump(); }
      burst(); var iv = setInterval(burst, 1100);
      var stopLoop = loop(function () {
        if (c.width !== innerWidth) c.width = innerWidth; if (c.height !== innerHeight) c.height = innerHeight;
        g.clearRect(0, 0, c.width, c.height);
        for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.006; if (p.life <= 0 || p.y > c.height + 30) { parts.splice(i, 1); continue; } g.save(); g.globalAlpha = Math.min(1, p.life * 2); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); g.restore(); }
      });
      return function () { clearInterval(iv); stopLoop(); c.remove(); };
    },

    // emojis rain down; custom text = your own emojis (separate with spaces)
    emojirain: function (dur, text) {
      var set = text ? String(text).split(/\s+/).filter(Boolean).slice(0, 10).map(function (s) { return s.slice(0, 8); }) : [];
      if (!set.length) set = ['😂', '🤪', '🥳', '🙃', '😜', '🤡', '🍕', '🦄', '🌮', '🐸'];
      var wrap = el('div', 'position:fixed;inset:0;z-index:' + Z + ';pointer-events:none;overflow:hidden');
      var iv = setInterval(function () {
        var d = document.createElement('div'); d.textContent = pick(set); d.style.cssText = 'position:absolute;top:-60px;left:' + rnd(0, 97) + 'vw;font-size:' + rnd(26, 54) + 'px;white-space:nowrap'; wrap.appendChild(d);
        var ms = rnd(2200, 3800); try { d.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(' + (innerHeight + 120) + 'px) rotate(' + rnd(-540, 540) + 'deg)' }], { duration: ms, easing: 'linear' }); } catch (e) {}
        setTimeout(function () { d.remove(); }, ms);
      }, 140);
      return function () { clearInterval(iv); wrap.remove(); };
    },

    // a big "YOU WON!" banner, then "...just kidding". Never blocks clicks, no buttons.
    fakewin: function (dur, text) {
      var show = Math.min(dur, 7);
      var css = style('@keyframes grtWin{0%{transform:translate(-50%,-50%) scale(.2) rotate(-12deg);opacity:0}60%{transform:translate(-50%,-50%) scale(1.1) rotate(3deg);opacity:1}100%{transform:translate(-50%,-50%) scale(1) rotate(0)}}@keyframes grtBob{0%,100%{translate:0 0}50%{translate:0 -10px}}');
      var b = el('div', 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:' + (Z + 2) + ';pointer-events:none;text-align:center;padding:26px 44px;border-radius:22px;background:linear-gradient(160deg,#ffe66d,#ffb703);border:5px solid #fff;box-shadow:0 18px 60px rgba(0,0,0,.55);color:#3a2500;font-family:system-ui,sans-serif;animation:grtWin .6s cubic-bezier(.2,1.5,.4,1) both;max-width:88vw');
      b.innerHTML = '<div style="font-size:64px;animation:grtBob 1s ease-in-out infinite">🏆</div><div style="font:900 min(9vw,56px) system-ui,sans-serif;letter-spacing:.04em">YOU WON!</div><div class="s" style="font:700 18px system-ui,sans-serif;margin-top:6px"></div>';
      b.querySelector('.s').textContent = text ? String(text).slice(0, 60) : 'First place in being awesome';
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone('triangle', f, 0, 0.18, 0.08, i * 0.12); });
      var t = setTimeout(function () { b.querySelector('.s').textContent = '...just kidding 😜'; tone('sawtooth', 400, 150, 0.6, 0.06); }, Math.max(2000, show * 1000 - 2200));
      var t2 = setTimeout(function () { try { b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }); } catch (e) {} }, show * 1000 - 400);
      return function () { clearTimeout(t); clearTimeout(t2); b.remove(); css(); };
    },

    // your mouse pointer is a chicken and every click or key press clucks
    chicken: function () {
      var hide = style('*,*:hover{cursor:none !important}');
      var ch = el('div', 'position:fixed;left:0;top:0;z-index:' + (Z + 3) + ';pointer-events:none;font-size:44px;line-height:1;transform:translate(-50%,-50%)', '🐔');
      var flip = 1, lastX = mouse.x;
      var stopLoop = loop(function (t) { if (mouse.x < lastX - 1) flip = 1; else if (mouse.x > lastX + 1) flip = -1; lastX = mouse.x; ch.style.transform = 'translate(' + (mouse.x - 22) + 'px,' + (mouse.y - 22) + 'px) scaleX(' + flip + ') rotate(' + Math.sin(t / 90) * 8 + 'deg)'; });
      var off = keyOrClick(function (x, y) { cluck(); popWord(x, y - 20, pick(['BAWK!', 'BUK BUK!', 'cluck', '🥚']), 24); });
      cluck();
      return function () { off(); stopLoop(); ch.remove(); hide(); clearPops(); };
    },

    // a huge mouse pointer
    bigcursor: function () {
      var hide = style('*,*:hover{cursor:none !important}');
      var cur = el('div', 'position:fixed;left:0;top:0;z-index:' + (Z + 3) + ';pointer-events:none');
      cur.innerHTML = '<svg width="96" height="138" viewBox="0 0 18 26"><path d="M1 1 L1 20 L6 15 L10 24 L13 23 L9 14 L16 14 Z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>';
      var stopLoop = loop(function () { cur.style.transform = 'translate(' + (mouse.x - 5) + 'px,' + (mouse.y - 5) + 'px)'; });
      return function () { stopLoop(); cur.remove(); hide(); };
    },

    // text and buttons wobble like jelly (uses rotate/scale so nothing jumps out of place)
    wobble: function () {
      return style('@keyframes grtWob{0%{rotate:-3deg;scale:1 1}50%{scale:1.04 .96}100%{rotate:3deg;scale:1 1}}h1,h2,h3,h4,h5,h6,p,button,label,li,td,th,input,select,.btn,.chip,.title{animation:grtWob .7s ease-in-out infinite alternate !important}h1:nth-child(odd),h2:nth-child(odd),p:nth-child(odd),button:nth-child(odd),li:nth-child(odd),.btn:nth-child(odd),.chip:nth-child(odd){animation-direction:alternate-reverse !important;animation-duration:.85s !important}');
    },

    // the whole page squishes and stretches like jelly
    jelly: function () {
      var css = style('@keyframes grtJelly{0%,100%{scale:1 1}25%{scale:1.05 .95}50%{scale:.96 1.04}75%{scale:1.02 .98}}');
      var undo = htmlStyle({ animation: 'grtJelly 1.1s ease-in-out infinite' });
      return function () { undo(); css(); };
    },

    // looks like an old VHS tape: sepia, scanlines, a "PLAY" label (no flicker)
    oldtv: function () {
      var css = style('@keyframes grtRoll{0%{top:-12%}100%{top:110%}}');
      var undo = htmlStyle({ filter: 'sepia(.7) contrast(1.15) saturate(.8)' });
      var ov = el('div', 'position:fixed;inset:0;z-index:' + Z + ';pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0,rgba(0,0,0,.16) 1px,transparent 2px,transparent 4px),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55) 100%)');
      var bar = el('div', 'position:fixed;left:0;right:0;height:10%;z-index:' + Z + ';pointer-events:none;background:linear-gradient(transparent,rgba(255,255,255,.07),transparent);animation:grtRoll 5s linear infinite');
      var lbl = el('div', 'position:fixed;left:24px;top:18px;z-index:' + (Z + 1) + ';pointer-events:none;font:700 26px "Courier New",monospace;color:#fff;text-shadow:2px 2px 0 #000;letter-spacing:2px');
      var s = 0, tick = function () { var m = Math.floor(s / 60), ss = s % 60; lbl.textContent = 'PLAY ▶  0:' + (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; s++; }; tick(); var iv = setInterval(tick, 1000);
      return function () { clearInterval(iv); undo(); ov.remove(); bar.remove(); lbl.remove(); css(); };
    },

    // bubbles float up; touch them with the mouse to pop them
    bubbles: function () {
      var list = [], iv = setInterval(function () {
        if (list.length > 40) return; var r = rnd(16, 46), d = el('div', 'position:fixed;left:0;top:0;z-index:' + Z + ';pointer-events:none;width:' + r * 2 + 'px;height:' + r * 2 + 'px;border-radius:50%;background:radial-gradient(circle at 32% 30%,rgba(255,255,255,.95) 0 8%,rgba(255,255,255,.18) 18%,rgba(140,210,255,.12) 60%,rgba(200,140,255,.35) 100%);border:1px solid rgba(255,255,255,.55);box-shadow:inset 0 0 12px rgba(255,255,255,.35)');
        list.push({ d: d, r: r, x: rnd(r, innerWidth - r), y: innerHeight + r, v: rnd(0.8, 2.2), w: rnd(0, 6.3) });
      }, 280);
      var stopLoop = loop(function () {
        for (var i = list.length - 1; i >= 0; i--) { var b = list[i]; b.y -= b.v; b.w += 0.03; var x = b.x + Math.sin(b.w) * 18;
          if (Math.hypot(mouse.x - x, mouse.y - b.y) < b.r) { popSound(); popWord(x, b.y, 'pop!', 18); b.d.remove(); list.splice(i, 1); continue; }
          if (b.y < -b.r * 2) { b.d.remove(); list.splice(i, 1); continue; }
          b.d.style.transform = 'translate(' + (x - b.r) + 'px,' + (b.y - b.r) + 'px)'; }
      });
      return function () { clearInterval(iv); stopLoop(); list.forEach(function (b) { b.d.remove(); }); list = []; clearPops(); };
    },

    // every click or key press honks like a clown horn
    honk: function () {
      var off = keyOrClick(function (x, y) { honk(); popWord(x, y - 20, pick(['HONK!', 'HONK HONK', '🤡', '📯']), 26); });
      honk();
      return function () { off(); clearPops(); };
    },

    // googly eyes stuck on buttons, headings and the game, watching your mouse
    googly: function () {
      var cands = Array.prototype.slice.call(document.querySelectorAll('canvas,button,h1,h2,h3,img,.btn,.card,.tile')).filter(function (e) { if (e.closest('[data-gr-troll],[data-gr],[data-gr-scare]')) return false; var r = e.getBoundingClientRect(); return r.width > 30 && r.height > 18 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; });
      cands.sort(function (a, b) { return (b.tagName === 'CANVAS') - (a.tagName === 'CANVAS'); }); cands = cands.slice(0, 12);
      var eyes = [];
      function pair(target) { var w = el('div', 'position:fixed;left:0;top:0;z-index:' + Z + ';pointer-events:none;display:flex;gap:2px'), ps = [];
        for (var i = 0; i < 2; i++) { var e = document.createElement('div'), p = document.createElement('div'); e.style.cssText = 'position:relative;border-radius:50%;background:#fff;border:2px solid #111;box-shadow:0 2px 6px rgba(0,0,0,.4)'; p.style.cssText = 'position:absolute;left:50%;top:50%;border-radius:50%;background:#111'; e.appendChild(p); w.appendChild(e); ps.push({ e: e, p: p, x: 0, y: 0, vx: 0, vy: 0 }); }
        eyes.push({ w: w, ps: ps, t: target }); }
      if (cands.length) cands.forEach(pair); else for (var k = 0; k < 4; k++) pair(null);
      eyes.forEach(function (o, i) { if (!o.t) { o.fx = rnd(0.1, 0.85) * innerWidth; o.fy = rnd(0.1, 0.8) * innerHeight; o.fs = 34; } });
      var stopLoop = loop(function () {
        eyes.forEach(function (o) { var s, cx, cy;
          if (o.t) { if (!o.t.isConnected) { o.w.style.display = 'none'; return; } var r = o.t.getBoundingClientRect(); s = Math.max(14, Math.min(o.t.tagName === 'CANVAS' ? 70 : 34, r.height * 0.45)); cx = r.left + r.width / 2; cy = r.top + Math.min(r.height * 0.3, s * 0.9); }
          else { s = o.fs; cx = o.fx; cy = o.fy; }
          o.w.style.transform = 'translate(' + (cx - s - 1) + 'px,' + (cy - s / 2) + 'px)';
          o.ps.forEach(function (q) { q.e.style.width = q.e.style.height = s + 'px'; var ps = s * 0.42; q.p.style.width = q.p.style.height = ps + 'px';
            var er = q.e.getBoundingClientRect(), ex = er.left + er.width / 2, ey = er.top + er.height / 2, a = Math.atan2(mouse.y - ey, mouse.x - ex), lim = (s - ps) / 2 - 2, d = Math.min(lim, Math.hypot(mouse.x - ex, mouse.y - ey) / 6);
            var tx = Math.cos(a) * d, ty = Math.sin(a) * d; q.vx = (q.vx + (tx - q.x) * 0.25) * 0.72; q.vy = (q.vy + (ty - q.y) * 0.25 + 0.4) * 0.72; q.x += q.vx; q.y += q.vy;
            var m = Math.hypot(q.x, q.y); if (m > lim) { q.x *= lim / m; q.y *= lim / m; }
            q.p.style.transform = 'translate(calc(-50% + ' + q.x + 'px),calc(-50% + ' + q.y + 'px))'; }); });
      });
      return function () { stopLoop(); eyes.forEach(function (o) { o.w.remove(); }); };
    },

    // a mama duck and her ducklings waddle across the bottom of the screen
    ducks: function () {
      var row = ['🦆', '🐥', '🐥', '🐥', '🐥'], ds = row.map(function (e, i) { return el('div', 'position:fixed;left:0;bottom:6px;z-index:' + Z + ';pointer-events:none;font-size:' + (i ? 32 : 52) + 'px;line-height:1', e); });
      var x = innerWidth + 40, spd = 2.2;
      quack();
      var stopLoop = loop(function (t) { x -= spd; var last = x + 60 + (row.length - 1) * 46; if (last < -60) { x = innerWidth + 40; quack(); }
        ds.forEach(function (d, i) { var px = x + (i ? 60 + (i - 1) * 46 : 0); d.style.transform = 'translate(' + px + 'px,' + (-Math.abs(Math.sin(t / 110 + i)) * 6) + 'px) rotate(' + Math.sin(t / 110 + i) * 10 + 'deg)'; }); });
      return function () { stopLoop(); ds.forEach(function (d) { d.remove(); }); };
    },

    // the whole page leans over a bit, like it's tired
    tilt: function () {
      var undo = htmlStyle({ transition: 'rotate .8s ease' });
      requestAnimationFrame(function () { document.documentElement.style.rotate = pick(['-7deg', '7deg']); });
      return function () { document.documentElement.style.rotate = ''; undo(); };
    },

    // soft colored lights slowly sweep around and a disco ball spins (slow, no flashing)
    disco: function () {
      var css = style('@keyframes grtBall{to{rotate:360deg}}');
      var ov = el('div', 'position:fixed;inset:0;z-index:' + Z + ';pointer-events:none;mix-blend-mode:screen;opacity:.55');
      var ball = el('div', 'position:fixed;left:50%;top:6px;margin-left:-28px;z-index:' + (Z + 1) + ';pointer-events:none;font-size:56px;line-height:1;animation:grtBall 6s linear infinite', '🪩');
      var spots = [['255,60,170', 0, 5600], ['60,200,255', 2, 6800], ['255,220,60', 4, 7600], ['120,255,120', 1, 9000]];
      var stopLoop = loop(function (t) { ov.style.background = spots.map(function (s) { var a = s[1] + t / s[2] * 6.283, x = 50 + Math.cos(a) * 34, y = 50 + Math.sin(a * 1.3) * 30; return 'radial-gradient(circle at ' + x.toFixed(1) + '% ' + y.toFixed(1) + '%,rgba(' + s[0] + ',.6) 0,rgba(' + s[0] + ',0) 22%)'; }).join(','); });
      return function () { stopLoop(); ov.remove(); ball.remove(); css(); };
    }
  };

  // ---------- labels for the admin panel (same order shows in the panel) ----------
  var LIST = [['cannon', '🎊 Confetti cannon'], ['emojirain', '🌧️ Emoji rain'], ['fakewin', '🏆 Fake "You won!"'], ['chicken', '🐔 Chicken mode'], ['bigcursor', '🖱️ Giant cursor'], ['wobble', '〰️ Wobbly text'], ['jelly', '🍮 Jelly screen'], ['oldtv', '📺 Old TV'], ['bubbles', '🫧 Bubbles'], ['honk', '📯 Clown horn'], ['googly', '👀 Googly eyes'], ['ducks', '🦆 Duck parade'], ['tilt', '📐 Tilted screen'], ['disco', '🪩 Disco lights']];

  // every troll stops by itself after at most 30 s, and stopping twice is safe
  var OUT = {};
  Object.keys(T).forEach(function (k) {
    OUT[k] = function (dur, text) {
      var d = Math.max(3, Math.min(MAX, +dur || 15)), done = false, inner = function () {}, timer;
      var stop = function () { if (done) return; done = true; clearTimeout(timer); try { inner(); } catch (e) {} };
      try { inner = T[k](d, text) || inner; } catch (e) { done = true; return function () {}; }
      timer = setTimeout(stop, d * 1000);
      return stop;
    };
  });
  window.GR_NEW_TROLL_LIST = LIST;
  window.GR_EXTRA_TROLLS = OUT;
  if (window.GR && typeof window.GR.addTrolls === 'function') window.GR.addTrolls(OUT);
})();
