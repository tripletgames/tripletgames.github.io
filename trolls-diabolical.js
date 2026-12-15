// Diabolical trolls for the Arcade admin panel (Dec 2026, batch 2).
// Big, dramatic and silly, but still harmless: they only change what's on screen and play
// soft sounds. None of them touch saves, money or any player data, send anything anywhere,
// flash or strobe, or stop anyone leaving the page. Each one ends on its own after the timer
// picked in the admin panel (never more than 30 seconds), when the player presses Escape,
// on "Stop everything", or on refresh. The full-screen ones also end when clicked.
// presence.js loads this file on every page, and admin.html lists the buttons.
(function () {
  'use strict';
  if (window.__grtDiab) return; window.__grtDiab = true;
  var MAX = 30, Z = 2147483644;

  // ---------- helpers ----------
  var ac = null;
  function audio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
  // every sound fades in and out and stays quiet (gain never above 0.15)
  function tone(type, f0, f1, len, vol, at, filt) {
    var a = audio(); if (!a) return; var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.min(0.15, vol), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    var last = o; if (filt) { var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); last = f; }
    last.connect(g); g.connect(a.destination); o.start(t); o.stop(t + len + 0.05);
  }
  function noise(len, vol, freq, at) {
    var a = audio(); if (!a) return; var t = a.currentTime + (at || 0), n = Math.max(1, Math.floor(a.sampleRate * len)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq || 400;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.min(0.15, vol), t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + len + 0.05);
  }
  function el(tag, css, text, parent) { var d = document.createElement(tag); d.setAttribute('data-gr-troll', '1'); if (css) d.style.cssText = css; if (text != null) d.textContent = text; (parent || document.documentElement).appendChild(d); return d; }
  function css() {
    if (document.getElementById('grDiabCss')) return;
    var s = el('style', null, null, document.head || document.documentElement); s.id = 'grDiabCss';
    s.textContent =
      '@keyframes grdSlideIn{from{transform:translateX(110vw)}to{transform:translateX(0)}}' +
      '@keyframes grdCape{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
      '@keyframes grdSwing{0%{transform:translate(-50%,-120vh) rotate(-8deg)}55%{transform:translate(-50%,0) rotate(6deg)}75%{transform:translate(-50%,0) rotate(-3deg)}90%{transform:translate(-50%,0) rotate(1.5deg)}100%{transform:translate(-50%,0) rotate(0)}}' +
      '@keyframes grdSpin{to{transform:rotate(360deg)}}' +
      '@keyframes grdPop{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}35%{transform:translate(-50%,-50%) scale(1.15);opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}' +
      '@keyframes grdRoll{from{transform:translateX(-120px) rotate(0)}to{transform:translateX(calc(100vw + 120px)) rotate(1080deg)}}' +
      '@keyframes grdBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}';
  }
  function loop(fn) { var on = true, t0 = performance.now(); (function f(now) { if (!on) return; try { fn(((now || performance.now()) - t0) / 1000); } catch (e) { on = false; return; } requestAnimationFrame(f); })(); return function () { on = false; }; }
  var mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
  addEventListener('pointerdown', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function who() { try { var n = window.GR && window.GR.name && window.GR.name(); return String(n || 'Player').slice(0, 20); } catch (e) { return 'Player'; } }
  function custom(text) { return text == null || text === '' ? '' : String(text).slice(0, 60); }
  // types a line into a box one letter at a time; returns a function that cancels it
  function typeInto(node, text, perChar, blip) {
    var i = 0; node.textContent = '';
    var iv = setInterval(function () { i++; node.textContent = text.slice(0, i); if (blip && i % 2 === 0 && /\S/.test(text.charAt(i - 1))) blip(); if (i >= text.length) clearInterval(iv); }, perChar || 45);
    return function () { clearInterval(iv); };
  }
  // the parts of the page worth moving around (no huge wrappers, nothing nested inside another pick)
  function pageBits(maxN) {
    var els = Array.prototype.slice.call(document.querySelectorAll('body button,body a,body h1,body h2,body h3,body h4,body p,body img,body canvas,body input,body select,body label,body .card,body .tile,body .gcard'))
      .filter(function (e) { if (e.closest('[data-gr-troll],[data-gr]')) return false; var r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.width < innerWidth * 0.9 && r.height < innerHeight * 0.9 && r.bottom > 0 && r.top < innerHeight; });
    els = els.filter(function (e) { return !els.some(function (o) { return o !== e && o.contains(e); }); });
    return els.slice(0, maxN || 80);
  }
  function fadeIn(node) { requestAnimationFrame(function () { requestAnimationFrame(function () { node.style.opacity = '1'; }); }); }

  // ---------- the trolls ----------
  // each gets (seconds, custom text, end) and returns a function that undoes everything
  var T = {
    // the screen goes dark, a caped villain slides in and gives a (very dramatic) speech
    villain: function (d, text, end) {
      css(); var timers = [], cancel = [];
      var ov = el('div', 'position:fixed;inset:0;z-index:' + Z + ';background:radial-gradient(circle at 70% 65%,rgba(70,0,25,.45),rgba(0,0,0,.85));opacity:0;transition:opacity 1.2s;cursor:pointer;overflow:hidden');
      ov.onclick = end; fadeIn(ov);
      var guy = el('div', 'position:absolute;right:5vw;bottom:3vh;font-size:min(34vh,260px);line-height:1;animation:grdSlideIn 1.4s cubic-bezier(.2,.9,.3,1.1) both;filter:drop-shadow(0 12px 30px #000)', null, ov);
      el('span', 'display:inline-block;transform-origin:50% 90%;animation:grdCape 1.6s ease-in-out 1.4s infinite', '🦹', guy);
      var bub = el('div', 'position:absolute;right:calc(5vw + min(30vh,230px));bottom:calc(3vh + min(24vh,190px));max-width:min(48vw,520px);min-height:1.3em;background:#fff;color:#1a0010;border:4px solid #1a0010;border-radius:22px;padding:16px 20px;font:800 min(4.4vw,28px)/1.25 Georgia,serif;box-shadow:0 10px 40px rgba(0,0,0,.6);opacity:0;transition:opacity .4s', null, ov);
      el('div', 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);color:rgba(255,255,255,.55);font:600 13px system-ui,sans-serif;white-space:nowrap', 'click or press Esc to escape his evil grasp', ov);
      var name = who(), c = custom(text);
      var lines = c ? ['Mwahahaha!', 'So, ' + name + '... we meet at last.', c, 'MWAHAHAHA!'] :
        ['Mwahahaha!', 'So, ' + name + '... we meet at last.', 'For years I have watched you play these games...', 'And tonight I replace every win with... DEFEAT!', 'Mwahaha... ha... ha.', '...okay, that was a lie. Carry on. 😈'];
      noise(2.4, 0.13, 160, 0.1); // distant thunder
      for (var i = 0; i < 6; i++) { tone('sawtooth', 300 - i * 22, 230 - i * 20, 0.16, 0.05, 1.2 + i * 0.19, 1500); tone('square', 150 - i * 11, 115 - i * 10, 0.16, 0.03, 1.2 + i * 0.19, 900); }
      var pace = Math.max(1.8, (d - 2) / lines.length);
      lines.forEach(function (line, k) { timers.push(setTimeout(function () { bub.style.opacity = '1'; cancel.push(typeInto(bub, line, 40, function () { tone('square', rnd(480, 620), 0, 0.03, 0.02); })); }, (1.5 + k * pace) * 1000)); });
      return function () { timers.forEach(clearTimeout); cancel.forEach(function (f) { f(); }); ov.remove(); };
    },

    // a giant dinosaur stomps across the screen, shakes the page with every step and takes a bite out of the corner
    kaiju: function (d, text) {
      css(); var layer = el('div', 'position:fixed;inset:0;z-index:' + Z + ';pointer-events:none;overflow:hidden');
      el('div', 'position:absolute;left:50%;top:14px;transform:translateX(-50%);max-width:92vw;overflow:hidden;text-overflow:ellipsis;background:#ffd400;color:#111;font:900 min(4.4vw,24px) system-ui,sans-serif;padding:8px 18px;border-radius:10px;border:3px solid #111;box-shadow:0 6px 20px rgba(0,0,0,.5);white-space:nowrap', custom(text) || '🦖 A WILD KAIJU HAS ENTERED THE ARCADE', layer);
      var size = Math.min(innerHeight * 0.5, 420), k = el('div', 'position:absolute;left:0;bottom:' + (-size * 0.05) + 'px;font-size:' + size + 'px;line-height:1;transform-origin:50% 100%;will-change:transform', '🦖', layer);
      var walk = Math.max(4, d - 1), steps = Math.max(4, Math.round(walk / 0.9)), lastStep = -1, bit = false, prints = [];
      function stomp(x) {
        noise(0.4, 0.14, 120); tone('sine', 72, 34, 0.35, 0.13);
        try { document.body.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], { duration: 200 }); } catch (e) {}
        var p = el('div', 'position:absolute;left:' + x + 'px;bottom:4px;font-size:' + Math.round(size * 0.12) + 'px;opacity:.55;transition:opacity 3s;transform:rotate(90deg)', '🐾', layer);
        prints.push(p); setTimeout(function () { p.style.opacity = '0'; }, 400);
      }
      function chomp() {
        noise(1.1, 0.11, 700); tone('sawtooth', 170, 80, 1.1, 0.07, 0, 900); // roar
        tone('square', 900, 200, 0.12, 0.06, 1.0); noise(0.25, 0.1, 2500, 1.0); // crunch
        setTimeout(function () {
          var r = Math.min(innerWidth, innerHeight) * 0.13;
          var bites = [[-0.2, 0.9], [0.55, 0.75], [0.95, 0.2], [1.05, -0.45], [-0.6, 1.1]];
          [['#fff', 5], ['#0d0d0d', 0]].forEach(function (c) { bites.forEach(function (o) { el('div', 'position:absolute;right:' + (o[0] * r - c[1]) + 'px;top:' + (o[1] * r - r - c[1]) + 'px;width:' + (2 * r + 2 * c[1]) + 'px;height:' + (2 * r + 2 * c[1]) + 'px;border-radius:50%;background:' + c[0], null, layer); }); });
          el('div', 'position:absolute;right:' + (r * 2.6) + 'px;top:' + (r * 1.6) + 'px;font:900 ' + Math.round(r * 0.55) + 'px system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 #000,0 0 8px #000;transform:rotate(-12deg)', 'CHOMP!', layer);
        }, 1000);
      }
      var stopLoop = loop(function (t) {
        var prog = clamp(t / walk, 0, 1), x = -size + (innerWidth + size * 1.1) * prog, ph = prog * steps;
        k.style.transform = 'translateX(' + x + 'px) translateY(' + (-Math.abs(Math.sin(ph * Math.PI)) * size * 0.05) + 'px) scaleX(-1) rotate(' + (Math.sin(ph * Math.PI) * 4) + 'deg)';
        var s = Math.floor(ph); if (s !== lastStep && prog < 1) { lastStep = s; stomp(x + size * 0.45); }
        if (!bit && prog > 0.45) { bit = true; chomp(); }
      });
      return function () { stopLoop(); layer.remove(); };
    },

    // a black hole opens in the middle and slowly swallows the page, which springs back at the end
    blackhole: function (d) {
      css(); var cx = innerWidth / 2, cy = innerHeight / 2, maxD = Math.hypot(cx, cy) || 1, pull = clamp(d * 0.6, 3, 12), burped = false;
      var hole = el('div', 'position:fixed;left:50%;top:50%;width:0;height:0;z-index:' + Z + ';pointer-events:none;transform:translate(-50%,-50%);transition:width 2s ease-out,height 2s ease-out');
      var ring = el('div', 'position:absolute;inset:-45%;border-radius:50%;background:conic-gradient(rgba(255,140,0,0),rgba(255,180,60,.8),rgba(190,70,255,.6),rgba(255,140,0,0) 60%,rgba(90,200,255,.55),rgba(255,140,0,0));filter:blur(5px);animation:grdSpin 3s linear infinite', null, hole);
      var mask = 'radial-gradient(circle,transparent 30%,#000 36%,#000 60%,transparent 70%)'; ring.style.webkitMaskImage = mask; ring.style.maskImage = mask;
      el('div', 'position:absolute;inset:0;border-radius:50%;background:#000;box-shadow:0 0 40px 18px rgba(0,0,0,.9)', null, hole);
      setTimeout(function () { var s = Math.min(innerWidth, innerHeight) * 0.3; hole.style.width = s + 'px'; hole.style.height = s + 'px'; }, 30);
      var st = pageBits(80).map(function (e) { var r = e.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2); return { e: e, dx: dx, dy: dy, delay: Math.hypot(dx, dy) / maxD * pull * 0.45, dir: Math.random() < 0.5 ? -1 : 1, old: e.style.transform, oldT: e.style.transition }; });
      st.forEach(function (s) { s.e.style.transition = 'none'; });
      var a = audio(), hum = null;
      if (a) { try { var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 44; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.09, a.currentTime + 3); o.connect(g); g.connect(a.destination); o.start(); hum = { o: o, g: g }; } catch (e) {} }
      noise(2.5, 0.06, 900);
      var stopLoop = loop(function (t) {
        st.forEach(function (s) {
          var p = clamp((t - 1.5 - s.delay) / (pull * 0.55), 0, 1), e = p * p;
          s.e.style.transform = (s.old ? s.old + ' ' : '') + 'translate(' + (s.dx * e) + 'px,' + (s.dy * e) + 'px) rotate(' + (e * 540 * s.dir) + 'deg) scale(' + (1 - e * 0.97) + ')';
        });
        if (!burped && t > 1.6 + pull) { burped = true; tone('sine', 190, 85, 0.4, 0.12); tone('square', 95, 60, 0.35, 0.05, 0.02, 400); var b = el('div', 'position:fixed;left:50%;top:calc(50% + 18vmin);z-index:' + (Z + 1) + ';pointer-events:none;transform:translate(-50%,-50%);font:italic 900 28px Georgia,serif;color:#fff;text-shadow:0 2px 0 #000,0 0 10px #000;animation:grdPop .4s ease-out both', '*burp*'); setTimeout(function () { b.remove(); }, 1600); }
      });
      return function () {
        stopLoop(); hole.remove();
        if (hum) { try { hum.g.gain.cancelScheduledValues(a.currentTime); hum.g.gain.setValueAtTime(hum.g.gain.value, a.currentTime); hum.g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4); hum.o.stop(a.currentTime + 0.45); } catch (e) {} }
        st.forEach(function (s) { s.e.style.transition = 'transform .7s cubic-bezier(.2,1.4,.4,1)'; s.e.style.transform = s.old; setTimeout(function () { if (s.e.style.transform === s.old) s.e.style.transition = s.oldT; }, 800); });
      };
    },

    // movie-trailer drama: black bars, a slow zoom on wherever their mouse is, three big DUN stabs and a plot twist
    dundun: function (d, text, end) {
      css(); var timers = [], cancel = [], body = document.body, old = { t: body.style.transform, o: body.style.transformOrigin, tr: body.style.transition };
      var br = body.getBoundingClientRect();
      body.style.transformOrigin = (mouse.x - br.left) + 'px ' + (mouse.y - br.top) + 'px';
      body.style.transition = 'transform 2.8s cubic-bezier(.3,0,.2,1)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { body.style.transform = 'scale(1.7)'; }); });
      var ov = el('div', 'position:fixed;inset:0;z-index:' + Z + ';cursor:pointer;overflow:hidden;background:radial-gradient(circle at ' + mouse.x + 'px ' + mouse.y + 'px,transparent 18%,rgba(0,0,0,.65) 75%);opacity:0;transition:opacity 1s');
      ov.onclick = end; fadeIn(ov);
      var barCss = 'position:absolute;left:0;right:0;height:13vh;background:#000;transition:transform .8s ease-out;';
      var top = el('div', barCss + 'top:0;transform:translateY(-100%)', null, ov), bot = el('div', barCss + 'bottom:0;transform:translateY(100%);display:flex;align-items:center;justify-content:center', null, ov);
      setTimeout(function () { top.style.transform = bot.style.transform = 'translateY(0)'; }, 30);
      var cap = el('div', 'color:#fff;font:italic 600 min(4vw,24px) Georgia,serif;text-align:center;padding:0 4vw', null, bot);
      var word = el('div', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:900 min(16vw,150px) Georgia,serif;color:#d0001a;text-shadow:0 6px 0 #000,0 0 30px #000;white-space:nowrap', null, ov);
      [[[146.8, 174.6, 220], 0.45, 'DUN'], [[138.6, 164.8, 207.7], 0.45, 'DUN'], [[110, 130.8, 164.8], 2.2, 'DUNNNN!']].forEach(function (s, i) {
        var at = 0.35 + i * 0.65;
        s[0].forEach(function (f) { tone('sawtooth', f, 0, s[1], 0.05, at, 1600); }); tone('sine', s[0][0] / 2, 0, s[1], 0.12, at);
        timers.push(setTimeout(function () { word.textContent = s[2]; word.style.animation = 'none'; void word.offsetWidth; word.style.animation = 'grdPop .35s ease-out both'; }, at * 1000));
      });
      timers.push(setTimeout(function () { word.style.transition = 'opacity .6s'; word.style.opacity = '0'; cancel.push(typeInto(cap, custom(text) || 'Plot twist: ' + who() + ' was the noob all along.', 45)); }, 3200));
      return function () {
        timers.forEach(clearTimeout); cancel.forEach(function (f) { f(); }); ov.remove();
        body.style.transition = 'transform .5s ease-out'; body.style.transform = old.t;
        setTimeout(function () { if (body.style.transform === old.t) { body.style.transition = old.tr; body.style.transformOrigin = old.o; } }, 550);
      };
    },

    // the movie is over: fade to black and roll the end credits, starring the player
    credits: function (d, text, end) {
      var ov = el('div', 'position:fixed;inset:0;z-index:' + Z + ';background:#000;opacity:0;transition:opacity 1s;overflow:hidden;cursor:pointer;color:#fff;font-family:Georgia,"Times New Roman",serif;text-align:center');
      ov.onclick = end; fadeIn(ov);
      el('div', 'position:absolute;right:14px;bottom:10px;color:rgba(255,255,255,.4);font:600 12px system-ui,sans-serif;z-index:1', 'click or press Esc to skip', ov);
      var roll = el('div', 'position:absolute;left:0;right:0;top:100%;padding:0 6vw', null, ov), name = who(), c = custom(text);
      function row(size, txt, gap, color) { el('div', 'font-size:' + size + 'px;margin-top:' + (gap || 0) + 'px;color:' + (color || '#fff') + ';line-height:1.3;word-wrap:break-word', txt, roll); }
      function role(job, person) { row(14, job.toUpperCase(), 26, '#aaa'); row(24, person, 4); }
      row(64, 'THE END', 0, '#ffd34d');
      role('Starring', name); row(16, 'as The Main Character (barely)', 4, '#ccc');
      role('Directed by', 'The Admin 😈'); role('Villain', 'Lag'); role('Stunt double', 'A potato in a wig');
      role('Comic relief', 'Your last ' + Math.floor(rnd(7, 60)) + ' game overs'); role('Catering', 'Nobody. You were not fed.');
      role('Moral support', '🦆 The duck'); role('Special thanks', 'Your keyboard, for putting up with all this');
      if (c) { row(14, 'A MESSAGE FROM THE DIRECTOR', 40, '#aaa'); row(24, '"' + c + '"', 6); }
      row(15, 'No players were harmed in the making of this troll.', 48, '#888');
      row(15, '...stick around for a post-credits scene...', 60, '#888'); row(80, '🦖', 120); row(20, 'Now get back to gaming.', 10, '#ffd34d');
      var ms = Math.max(2000, (d - 1.8) * 1000);
      setTimeout(function () { roll.style.transition = 'transform ' + ms + 'ms linear'; roll.style.transform = 'translateY(' + (-(roll.offsetHeight + innerHeight * 0.55)) + 'px)'; }, 900);
      // soft movie-ending music (C, Am, F, G)
      var chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]], ci = 0;
      function chord() { chords[ci++ % 4].forEach(function (f) { tone('triangle', f, 0, 2.6, 0.035, 0, 1200); }); }
      chord(); var iv = setInterval(chord, 2500);
      return function () { clearInterval(iv); ov.remove(); };
    },

    // a WANTED poster swings down from the top, the page goes old-west sepia and a tumbleweed rolls by
    wanted: function (d, text, end) {
      css(); var h = document.documentElement, oldF = h.style.filter;
      h.style.filter = 'sepia(.7) saturate(1.3)';
      var poster = el('div', 'position:fixed;left:50%;top:7vh;z-index:' + Z + ';width:min(78vw,340px);box-sizing:border-box;padding:24px 22px 26px;background:#f1dba6;color:#3a2410;border:3px solid #8a5a2b;border-radius:4px;box-shadow:0 18px 50px rgba(0,0,0,.6),inset 0 0 40px rgba(120,70,20,.45);font-family:Georgia,serif;text-align:center;transform-origin:50% 0;animation:grdSwing 1.6s ease-out both;cursor:pointer');
      poster.onclick = end;
      el('div', 'position:absolute;left:50%;top:6px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#555;box-shadow:inset -2px -2px 0 #222', null, poster);
      el('div', 'font:900 min(13vw,56px)/1 Georgia,serif;letter-spacing:.06em', 'WANTED', poster);
      el('div', 'font:700 13px Georgia,serif;letter-spacing:.3em;margin:6px 0 12px', 'ALIVE & GAMING', poster);
      el('div', 'margin:0 auto 12px;width:120px;height:120px;border:4px double #5a3a1a;background:#e8cc8c;display:flex;align-items:center;justify-content:center;font-size:80px', pick(['🤡', '🐸', '🥸', '🤠', '😼', '🐷', '🦝']), poster);
      el('div', 'font:900 min(7vw,28px) Georgia,serif;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', who(), poster);
      el('div', 'font:italic 600 16px Georgia,serif;margin-top:10px', 'For: ' + (custom(text) || pick(['Crimes against the leaderboard', 'Rage-quitting in the first degree', 'Being suspiciously good at games', 'Stealing the high score', 'Button mashing without a license'])), poster);
      el('div', 'font:800 17px Georgia,serif;margin-top:14px;border-top:2px solid #8a5a2b;padding-top:10px', 'REWARD: 3 bananas 🍌 and a high five', poster);
      tone('sine', 1100, 1700, 0.35, 0.06, 0.1); tone('sine', 1700, 1000, 0.5, 0.06, 0.5); tone('triangle', 196, 185, 1.2, 0.08, 0.2, 1200);
      var weed = el('div', 'position:fixed;left:0;bottom:4vh;z-index:' + Z + ';pointer-events:none;width:70px;height:70px;border-radius:50%;border:4px dotted #8a6a3a;box-shadow:inset 0 0 0 9px rgba(138,106,58,.55),inset 0 0 0 18px rgba(138,106,58,.3);animation:grdRoll 4.5s linear 1.2s infinite;transform:translateX(-120px)');
      return function () { poster.remove(); weed.remove(); h.style.filter = oldF; };
    },

    // the screen floods with water while a shark fin circles to the classic two-note bass
    flood: function (d) {
      var c = el('canvas', 'position:fixed;inset:0;width:100vw;height:100vh;z-index:' + Z + ';pointer-events:none'), g = c.getContext('2d');
      var rise = clamp(d * 0.4, 3, 9), bubbles = [], timers = [], on = true;
      var stopLoop = loop(function (t) {
        var W = innerWidth, H = innerHeight; if (c.width !== W) c.width = W; if (c.height !== H) c.height = H; g.clearRect(0, 0, W, H);
        var p = clamp(t / rise, 0, 1), level = H * 0.6 * (1 - Math.pow(1 - p, 3)), ms = t * 1000;
        function surf(x) { return H - level + Math.sin(x * 0.012 + ms * 0.002) * 8 + Math.sin(x * 0.031 - ms * 0.003) * 4; }
        var gr = g.createLinearGradient(0, H - level, 0, H); gr.addColorStop(0, 'rgba(50,150,235,.45)'); gr.addColorStop(1, 'rgba(10,40,120,.65)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W; x += 12) g.lineTo(x, surf(x)); g.lineTo(W, H); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 3; g.beginPath(); for (var x2 = 0; x2 <= W; x2 += 12) { if (x2 === 0) g.moveTo(0, surf(0)); else g.lineTo(x2, surf(x2)); } g.stroke();
        if (level > 40) {
          if (Math.random() < 0.25) bubbles.push({ x: rnd(0, W), y: H + 10, r: rnd(2, 7), v: rnd(0.8, 2.2) });
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
          for (var i = bubbles.length - 1; i >= 0; i--) { var b = bubbles[i]; b.y -= b.v; b.x += Math.sin(b.y * 0.05) * 0.4; if (b.y < surf(b.x)) { bubbles.splice(i, 1); continue; } g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.stroke(); }
          [[1, 0.11, 0], [-1, 0.08, 0.5]].forEach(function (f, n) {
            if (n === 1 && p < 0.5) return; var span = W + 240, fx = ((ms * f[1] + f[2] * span) % span) - 120; if (f[0] < 0) fx = W - fx; var sy = surf(fx), s = 1.1;
            g.fillStyle = '#4a5560'; g.beginPath(); g.moveTo(fx - 34 * s * f[0], sy + 2); g.quadraticCurveTo(fx - 4 * s * f[0], sy - 20 * s, fx + 12 * s * f[0], sy - 50 * s); g.quadraticCurveTo(fx + 14 * s * f[0], sy - 20 * s, fx + 30 * s * f[0], sy + 2); g.closePath(); g.fill();
          });
          var dx = W * 0.72, dy = surf(dx); g.font = '44px serif'; g.textAlign = 'center'; g.fillText('🦆', dx, dy + 8);
        }
      });
      // the two-note shark bass, getting a little faster
      var gap = 750, n = 0;
      (function bass() { if (!on) return; var f = n++ % 2 ? 87.3 : 82.4; tone('sine', f, 0, 0.28, 0.12); tone('triangle', f * 2, 0, 0.22, 0.05); gap = Math.max(320, gap - 25); timers.push(setTimeout(bass, gap)); })();
      return function () { on = false; timers.forEach(clearTimeout); stopLoop(); c.remove(); };
    },

    // red theater curtains close over the game for an "intermission", with elevator music
    curtain: function (d, text, end) {
      var timers = [], wrap = el('div', 'position:fixed;inset:0;z-index:' + Z + ';cursor:pointer;overflow:hidden'), closing = false;
      wrap.onclick = end;
      var fold = 'repeating-linear-gradient(90deg,#6e000e 0,#b3001b 22px,#e0283c 34px,#b3001b 46px,#6e000e 68px)';
      var L = el('div', 'position:absolute;top:0;bottom:0;left:0;width:51%;background:' + fold + ';box-shadow:inset -24px 0 40px rgba(0,0,0,.55);transform:translateX(-100%);transition:transform 1.3s cubic-bezier(.5,0,.2,1)', null, wrap);
      var R = el('div', 'position:absolute;top:0;bottom:0;right:0;width:51%;background:' + fold + ';box-shadow:inset 24px 0 40px rgba(0,0,0,.55);transform:translateX(100%);transition:transform 1.3s cubic-bezier(.5,0,.2,1)', null, wrap);
      el('div', 'position:absolute;left:0;right:0;top:0;height:8vh;background:' + fold + ';border-bottom:6px solid #d4a017;box-shadow:0 6px 20px rgba(0,0,0,.6)', null, wrap);
      var sign = el('div', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,520px);text-align:center;color:#ffd97a;font-family:Georgia,serif;text-shadow:0 3px 0 #3a0006,0 0 18px rgba(0,0,0,.8);opacity:0;transition:opacity .8s', null, wrap);
      el('div', 'font:900 min(6.6vw,42px) Georgia,serif;letter-spacing:.06em;white-space:nowrap', '✨ INTERMISSION ✨', sign);
      el('div', 'font:italic 600 min(4.4vw,20px) Georgia,serif;margin-top:10px;color:#fff', custom(text) || 'The game will resume after these important messages.', sign);
      var msg = el('div', 'font:700 min(4.2vw,19px) system-ui,sans-serif;margin-top:22px;color:#fff;min-height:1.4em', null, sign);
      var count = el('div', 'font:600 14px system-ui,sans-serif;margin-top:16px;color:#ffd97a', null, sign);
      el('div', 'font:600 12px system-ui,sans-serif;margin-top:8px;color:rgba(255,255,255,.55)', 'click or press Esc to raise the curtain', sign);
      setTimeout(function () { L.style.transform = R.style.transform = 'translateX(0)'; }, 30);
      timers.push(setTimeout(function () { sign.style.opacity = '1'; }, 1300));
      var msgs = ['🍿 Popcorn now costs 40 bananas', 'Please do not feed the admin', 'Your game misses you very much', '📵 Please silence your bananas', 'The show will resume shortly... probably', '🎻 This music was recorded in an elevator'], mi = 0, t0 = Date.now();
      function tick() { msg.textContent = msgs[mi++ % msgs.length]; }
      tick(); var miv = setInterval(tick, 3000), civ = setInterval(function () { count.textContent = 'Back in ' + Math.max(0, Math.ceil(d - (Date.now() - t0) / 1000)) + 's'; }, 250);
      var notes = [261.6, 329.6, 392, 493.9, 440, 349.2, 293.7, 392], ni = 0;
      var aiv = setInterval(function () { var f = notes[ni % notes.length]; tone('triangle', f, 0, 0.3, 0.035, 0, 2000); if (ni % 4 === 0) tone('sine', f / 2, 0, 0.6, 0.05); ni++; }, 340);
      return function () {
        if (closing) return; closing = true; timers.forEach(clearTimeout); clearInterval(miv); clearInterval(civ); clearInterval(aiv);
        sign.remove(); wrap.style.pointerEvents = 'none'; L.style.transition = R.style.transition = 'transform .9s cubic-bezier(.5,0,.2,1)';
        L.style.transform = 'translateX(-100%)'; R.style.transform = 'translateX(100%)'; setTimeout(function () { wrap.remove(); }, 950);
      };
    }
  };

  var LIST = [['villain', '🦹 Evil villain speech'], ['kaiju', '🦖 Kaiju stomps through'], ['blackhole', '🕳️ Black hole eats the page'], ['dundun', '🎻 Dun dun DUNNN'], ['credits', '🎬 End credits'], ['wanted', '🤠 WANTED poster'], ['flood', '🦈 Shark flood'], ['curtain', '🎭 Intermission curtain']];

  // every troll stops by itself after at most 30 s or on Escape, and stopping twice is safe
  var OUT = {};
  Object.keys(T).forEach(function (k) {
    OUT[k] = function (dur, text) {
      var d = Math.max(3, Math.min(MAX, +dur || 15)), done = false, inner = function () {}, timer;
      var esc = function (e) { if (e.key === 'Escape' || e.key === 'Esc') stop(); };
      var stop = function () { if (done) return; done = true; clearTimeout(timer); removeEventListener('keydown', esc, true); try { inner(); } catch (e) {} };
      addEventListener('keydown', esc, true);
      try { inner = T[k](d, text, stop) || inner; } catch (e) { stop(); return function () {}; }
      timer = setTimeout(stop, d * 1000);
      return stop;
    };
  });
  window.GR_DIAB_TROLL_LIST = LIST;
  window.GR_DIAB_TROLLS = OUT;
  if (window.GR && typeof window.GR.addTrolls === 'function') window.GR.addTrolls(OUT);
})();
