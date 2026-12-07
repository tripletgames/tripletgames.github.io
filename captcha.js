/* Fake "verify you are not a robot" troll. Opened by presence.js when the admin sends { k: 'captcha' }.
   Nothing here asks for or stores anything real: it's just clicking, dragging and typing random letters. */
(function () {
  'use strict';
  if (window.GRCAP) return;
  var KEY = 'gr_cap', root = null, timer = null, step = 0, plan = [], cfg = null, failsLeft = {};
  var STEPS = { easy: ['box', 'grid', 'text'], normal: ['box', 'grid', 'text', 'slider', 'math', 'grid2'], hard: ['box', 'grid', 'text', 'slider', 'hold', 'math', 'rotate', 'order', 'grid3', 'text2'],
    evil: ['box', 'grid', 'text', 'slider', 'hold', 'grid2', 'math2', 'rotate', 'order', 'text2', 'grid3', 'odd', 'hold2', 'final'] };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  function el(tag, css, html) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var CSS = '#grcap{position:fixed;inset:0;z-index:2147483646;background:rgba(10,12,18,.72);display:flex;align-items:center;justify-content:center;font-family:Roboto,Arial,Helvetica,sans-serif;color:#222;-webkit-user-select:none;user-select:none}' +
    '#grcap *{box-sizing:border-box}#grcap .cd{background:#fff;width:400px;max-width:94vw;border-radius:3px;box-shadow:0 4px 30px rgba(0,0,0,.45);overflow:hidden}' +
    '#grcap .hd{background:#1a73e8;color:#fff;padding:18px 20px}#grcap .hd small{display:block;font-size:13px;opacity:.95}#grcap .hd b{display:block;font-size:24px;font-weight:700;margin:2px 0}' +
    '#grcap .bd{padding:14px 16px}#grcap .ft{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #e3e3e3;padding:10px 12px}' +
    '#grcap .vb{background:#1a73e8;color:#fff;border:0;border-radius:2px;padding:10px 22px;font:600 14px Roboto,Arial;cursor:pointer;text-transform:uppercase}#grcap .vb:disabled{opacity:.5}' +
    '#grcap .ic{color:#777;font-size:20px;cursor:pointer;margin-right:12px}#grcap .er{color:#d93025;font-size:13px;min-height:18px;margin-top:8px}' +
    '#grcap .g{display:grid;gap:4px}#grcap .g div{position:relative;cursor:pointer;background:#f1f1f1;aspect-ratio:1/1;overflow:hidden;transition:transform .12s}#grcap .g div.on{transform:scale(.86)}' +
    '#grcap .g div.on:after{content:"✓";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#1a73e8;color:#fff;font:700 14px/22px Arial;text-align:center}' +
    '#grcap .bx{display:flex;align-items:center;gap:14px;border:1px solid #d3d3d3;border-radius:3px;background:#f9f9f9;padding:18px 14px;width:300px;max-width:100%;margin:6px auto;box-shadow:0 0 4px rgba(0,0,0,.08)}' +
    '#grcap .ck{width:28px;height:28px;border:2px solid #c1c1c1;border-radius:2px;background:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}' +
    '#grcap .sp{width:24px;height:24px;border:3px solid #1a73e8;border-top-color:transparent;border-radius:50%;animation:grcs .8s linear infinite}@keyframes grcs{to{transform:rotate(360deg)}}' +
    '#grcap input[type=text]{width:100%;font:18px Arial;padding:10px;border:1px solid #bbb;border-radius:2px;margin-top:10px;color:#222;background:#fff}' +
    '#grcap .pb{height:10px;background:#e8eaed;border-radius:5px;overflow:hidden;margin:12px 0}#grcap .pb i{display:block;height:100%;width:0;background:#1a73e8}' +
    '#grcap .note{font-size:11px;color:#777;line-height:1.4}#grcap .shield{display:flex;align-items:center;gap:6px;font-size:11px;color:#555}';

  // ---------- little drawn pictures for the image grids ----------
  var PIC = {
    light: function () { return '<rect x="38" y="12" width="24" height="56" rx="4" fill="#2b2b2b"/><circle cx="50" cy="24" r="7" fill="#e53935"/><circle cx="50" cy="40" r="7" fill="#fbc02d"/><circle cx="50" cy="56" r="7" fill="#43a047"/><rect x="47" y="68" width="6" height="26" fill="#555"/>'; },
    bus: function () { return '<rect x="10" y="30" width="80" height="40" rx="6" fill="#f9a825"/><rect x="16" y="36" width="14" height="12" fill="#bbdefb"/><rect x="34" y="36" width="14" height="12" fill="#bbdefb"/><rect x="52" y="36" width="14" height="12" fill="#bbdefb"/><rect x="70" y="36" width="14" height="12" fill="#bbdefb"/><circle cx="28" cy="72" r="7" fill="#222"/><circle cx="72" cy="72" r="7" fill="#222"/>'; },
    bike: function () { return '<circle cx="28" cy="62" r="15" fill="none" stroke="#333" stroke-width="4"/><circle cx="72" cy="62" r="15" fill="none" stroke="#333" stroke-width="4"/><path d="M28 62 L44 38 L64 38 L72 62 M44 38 L52 62 L64 38 M40 30 L50 30 M64 38 L62 28 L70 28" stroke="#c62828" stroke-width="4" fill="none"/>'; },
    cross: function () { var s = ''; for (var i = 0; i < 6; i++) s += '<rect x="' + (8 + i * 15) + '" y="20" width="9" height="60" fill="#fafafa"/>'; return '<rect x="0" y="0" width="100" height="100" fill="#616161"/>' + s; },
    hydrant: function () { return '<rect x="36" y="30" width="28" height="52" rx="5" fill="#d32f2f"/><rect x="30" y="44" width="40" height="9" rx="3" fill="#b71c1c"/><rect x="40" y="20" width="20" height="12" rx="4" fill="#c62828"/><rect x="30" y="82" width="40" height="8" fill="#8d1c1c"/>'; },
    car: function () { return '<path d="M14 58 L24 38 L70 38 L84 58 Z" fill="#1e88e5"/><rect x="10" y="56" width="80" height="16" rx="4" fill="#1565c0"/><rect x="30" y="42" width="16" height="12" fill="#bbdefb"/><rect x="50" y="42" width="16" height="12" fill="#bbdefb"/><circle cx="28" cy="74" r="7" fill="#222"/><circle cx="72" cy="74" r="7" fill="#222"/>'; },
    tree: function () { return '<rect x="44" y="60" width="12" height="30" fill="#6d4c41"/><circle cx="50" cy="40" r="26" fill="#43a047"/><circle cx="36" cy="52" r="14" fill="#388e3c"/><circle cx="64" cy="52" r="14" fill="#2e7d32"/>'; },
    house: function () { return '<path d="M14 48 L50 16 L86 48 Z" fill="#8d6e63"/><rect x="22" y="48" width="56" height="40" fill="#efebe9"/><rect x="44" y="62" width="14" height="26" fill="#6d4c41"/><rect x="28" y="56" width="12" height="12" fill="#90caf9"/>'; },
    stairs: function () { return '<path d="M10 90 L10 74 L30 74 L30 58 L50 58 L50 42 L70 42 L70 26 L90 26 L90 90 Z" fill="#9e9e9e"/>'; },
    boat: function () { return '<rect x="0" y="60" width="100" height="40" fill="#4fc3f7"/><path d="M18 58 L82 58 L72 72 L28 72 Z" fill="#6d4c41"/><path d="M50 16 L50 56 L76 56 Z" fill="#fafafa"/><rect x="48" y="14" width="3" height="44" fill="#5d4037"/>'; }
  };
  var NAMES = { light: 'traffic lights', bus: 'buses', bike: 'bicycles', cross: 'crosswalks', hydrant: 'fire hydrants', car: 'cars', stairs: 'stairs', boat: 'boats' };
  function tile(kind) {
    var hue = rnd(40) - 20, bgs = ['#cfd8dc', '#d7ccc8', '#c8e6c9', '#e1f5fe', '#eceff1', '#f5f5f5'];
    return '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block;background:' + bgs[rnd(bgs.length)] + ';filter:hue-rotate(' + hue + 'deg) contrast(.9) blur(.4px)">' + PIC[kind]() + '</svg>';
  }

  // ---------- frame ----------
  function frame(title, big, sub) {
    var cd = el('div', ''), hd = el('div', '', ''); cd.className = 'cd'; hd.className = 'hd';
    hd.innerHTML = '<small>' + title + '</small><b>' + big + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
    var bd = el('div'); bd.className = 'bd'; var er = el('div'); er.className = 'er';
    var ft = el('div'); ft.className = 'ft'; var left = el('div', '', '<span class="ic" title="Get a new challenge">⟳</span><span class="ic" title="Help">ⓘ</span>');
    var vb = el('button', '', 'Verify'); vb.className = 'vb'; ft.appendChild(left); ft.appendChild(vb);
    left.querySelector('.ic').onclick = function () { er.textContent = 'Please complete the current challenge.'; };
    cd.appendChild(hd); cd.appendChild(bd); bd.appendChild(er); cd.appendChild(ft);
    return { cd: cd, bd: bd, er: er, vb: vb, setBody: function (n) { bd.insertBefore(n, er); } };
  }
  function show(node) { var w = root.querySelector('.wrap'); w.innerHTML = ''; w.appendChild(node); }
  function fakeFailOnce(id) { if (failsLeft[id] == null) failsLeft[id] = cfg.diff === 'easy' ? 0 : 1; if (failsLeft[id] > 0) { failsLeft[id]--; return true; } return false; }
  function busy(f, ms, then) { f.vb.disabled = true; f.vb.innerHTML = '<span class="sp" style="display:inline-block;width:14px;height:14px;border-width:2px;border-color:#fff;border-top-color:transparent;vertical-align:middle"></span>'; setTimeout(function () { f.vb.disabled = false; f.vb.textContent = 'Verify'; then(); }, ms); }

  // ---------- challenges ----------
  var CH = {};
  CH.box = function (done) {
    var c = el('div', 'padding:18px'), b = el('div'); b.className = 'bx';
    var ck = el('div'); ck.className = 'ck'; b.appendChild(ck); b.appendChild(el('div', 'font-size:15px', "I'm not a robot")); b.appendChild(el('div', 'margin-left:auto;text-align:center', '<div style="font-size:22px">🛡️</div><div style="font-size:9px;color:#555">Human Check</div><div style="font-size:8px;color:#999">Privacy - Terms</div>'));
    c.appendChild(el('div', 'font-size:18px;font-weight:600;margin-bottom:6px;text-align:center', 'Verify you are not a robot'));
    c.appendChild(b); c.appendChild(el('div', 'text-align:center;margin-top:10px', '<span class="note">This site needs to review the security of your connection before proceeding.</span>'));
    var dodges = cfg.diff === 'evil' ? 3 : (cfg.diff === 'hard' ? 1 : 0);
    ck.onmouseenter = function () { if (dodges > 0) { dodges--; b.style.transform = 'translateX(' + (rnd(2) ? 60 : -60) + 'px)'; setTimeout(function () { b.style.transform = ''; }, 700); } };
    ck.onclick = function () { ck.innerHTML = '<div class="sp"></div>'; ck.style.border = '0'; setTimeout(function () { ck.innerHTML = '<span style="color:#d93025;font-size:12px">!</span>'; ck.style.border = '2px solid #d93025'; c.lastChild.innerHTML = '<span class="note" style="color:#d93025">Additional verification required.</span>'; setTimeout(done, 1100); }, 1400 + rnd(900)); };
    var w = el('div', 'background:#fff;border-radius:3px;width:400px;max-width:94vw;box-shadow:0 4px 30px rgba(0,0,0,.45)'); w.appendChild(c); return w;
  };
  function gridCh(n, rounds, id) {
    return function (done) {
      var kinds = Object.keys(NAMES), target = kinds[rnd(kinds.length)], others = Object.keys(PIC).filter(function (k) { return k !== target; }), round = 0;
      var f = frame('Select all images with', NAMES[target], rounds > 1 ? 'Click verify once there are none left.' : 'If there are none, click skip');
      var g = el('div'); g.className = 'g'; g.style.gridTemplateColumns = 'repeat(' + n + ',1fr)'; f.setBody(g);
      var cells = [];
      function deal() {
        g.innerHTML = ''; cells = []; var cnt = 2 + rnd(Math.max(2, n));
        var list = []; for (var i = 0; i < n * n; i++) list.push(i < cnt ? target : others[rnd(others.length)]); shuffle(list);
        list.forEach(function (k) { var d = el('div', '', tile(k)); d.dataset.k = k; d.onclick = function () { d.classList.toggle('on'); f.er.textContent = ''; }; g.appendChild(d); cells.push(d); });
      }
      deal();
      f.vb.onclick = function () {
        var ok = cells.every(function (d) { return d.classList.contains('on') === (d.dataset.k === target); });
        busy(f, 700, function () {
          if (!ok) { f.er.textContent = 'Please select all matching images.'; deal(); return; }
          if (fakeFailOnce(id)) { f.er.textContent = 'Please try again.'; deal(); return; }
          if (++round < rounds) { f.er.textContent = ''; deal(); return; }
          done();
        });
      };
      return f.cd;
    };
  }
  CH.grid = gridCh(3, 1, 'g1'); CH.grid2 = gridCh(3, 2, 'g2'); CH.grid3 = gridCh(4, 3, 'g3');
  function textCh(len, id) {
    return function (done) {
      var f = frame('Type the characters', 'you see in the image', 'Not case sensitive'), cv = el('canvas', 'width:100%;height:90px;background:#f1f1f1;border-radius:2px;display:block'); cv.width = 360; cv.height = 90;
      var inp = el('input'); inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; f.setBody(cv); f.setBody(inp);
      var answer = '';
      function draw() {
        var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abdefghkmnpqrtuy'; answer = ''; for (var i = 0; i < len; i++) answer += A[rnd(A.length)];
        var g = cv.getContext('2d'); g.clearRect(0, 0, 360, 90); g.fillStyle = '#eef0f2'; g.fillRect(0, 0, 360, 90);
        for (var k = 0; k < 7; k++) { g.strokeStyle = 'rgba(0,0,0,' + (.15 + Math.random() * .25) + ')'; g.lineWidth = 1 + rnd(2); g.beginPath(); g.moveTo(rnd(360), rnd(90)); g.bezierCurveTo(rnd(360), rnd(90), rnd(360), rnd(90), rnd(360), rnd(90)); g.stroke(); }
        for (var j = 0; j < len; j++) { g.save(); g.translate(30 + j * (300 / len), 55 + rnd(14) - 7); g.rotate((Math.random() - .5) * .7); g.font = (30 + rnd(10)) + 'px ' + ['Georgia', 'Courier New', 'Arial', 'Times New Roman'][rnd(4)]; g.fillStyle = ['#333', '#1a237e', '#4e342e', '#263238'][rnd(4)]; g.fillText(answer[j], 0, 0); g.restore(); }
        for (var d = 0; d < 300; d++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(rnd(360), rnd(90), 1, 1); }
        inp.value = '';
      }
      draw();
      f.vb.onclick = function () { var v = inp.value.replace(/\s/g, '').toLowerCase(); busy(f, 600, function () { if (v !== answer.toLowerCase() || fakeFailOnce(id)) { f.er.textContent = 'The characters did not match. Try again.'; draw(); return; } done(); }); };
      inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') f.vb.onclick(); };
      setTimeout(function () { inp.focus(); }, 50);
      return f.cd;
    };
  }
  CH.text = textCh(5, 't1'); CH.text2 = textCh(7, 't2');
  CH.slider = function (done) {
    var f = frame('Drag the slider', 'to fit the puzzle piece', ''), W = 340, gx = 160 + rnd(140), cv = el('canvas', 'width:100%;display:block;border-radius:2px'); cv.width = W; cv.height = 150;
    var bar = el('div', 'position:relative;height:40px;background:#f1f3f4;border:1px solid #dadce0;border-radius:20px;margin-top:10px'), knob = el('div', 'position:absolute;left:0;top:-1px;width:40px;height:40px;border-radius:50%;background:#1a73e8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:grab;font-size:18px', '→');
    bar.appendChild(knob); f.setBody(cv); f.setBody(bar); f.vb.style.visibility = 'hidden';
    var px = 0, nudges = cfg.diff === 'easy' ? 0 : (cfg.diff === 'evil' ? 2 : 1);
    function draw() {
      var g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, W, 150); gr.addColorStop(0, '#81d4fa'); gr.addColorStop(1, '#a5d6a7'); g.fillStyle = gr; g.fillRect(0, 0, W, 150);
      g.fillStyle = '#558b2f'; g.beginPath(); g.moveTo(0, 150); for (var x = 0; x <= W; x += 20) g.lineTo(x, 110 + Math.sin(x / 30) * 12); g.lineTo(W, 150); g.fill();
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(gx, 50, 44, 44);
      g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = 2; g.fillRect(4 + px, 50, 44, 44); g.strokeRect(4 + px, 50, 44, 44);
    }
    draw();
    var drag = false, sx = 0;
    knob.onpointerdown = function (e) { drag = true; sx = e.clientX - px; try { knob.setPointerCapture(e.pointerId); } catch (x) {} };
    knob.onpointermove = function (e) { if (!drag) return; px = Math.max(0, Math.min(W - 48, e.clientX - sx)); knob.style.left = (px / W * (bar.clientWidth - 40) * (W / (W - 48))) + 'px'; draw(); };
    knob.onpointerup = function () {
      if (!drag) return; drag = false;
      if (Math.abs(4 + px - gx) < 6) { if (nudges > 0) { nudges--; f.er.textContent = 'Please try again.'; gx = 120 + rnd(180); px = 0; knob.style.left = '0px'; draw(); return; } f.er.style.color = '#188038'; f.er.textContent = '✓'; setTimeout(done, 500); }
      else { f.er.textContent = 'Please try again.'; px = 0; knob.style.left = '0px'; draw(); }
    };
    return f.cd;
  };
  function holdCh(secs, id) {
    return function (done) {
      var f = frame('Press and hold', 'the button to verify', 'Keep holding until the bar is full'), pb = el('div', '', '<i></i>'); pb.className = 'pb'; var hb = el('button', 'width:100%;padding:16px;font:600 16px Arial;border:2px solid #1a73e8;background:#fff;color:#1a73e8;border-radius:3px;cursor:pointer', 'PRESS AND HOLD');
      f.setBody(pb); f.setBody(hb); f.vb.style.visibility = 'hidden';
      var t0 = 0, raf = 0, tricked = false;
      function tick() { var p = Math.min(1, (performance.now() - t0) / (secs * 1000)); if (!tricked && p > .99 && fakeFailOnce(id)) { tricked = true; stop(); f.er.textContent = 'Connection timed out. Retrying…'; return; } pb.firstChild.style.width = (p * 100) + '%'; if (p >= 1) { stop(); hb.textContent = '✓ VERIFIED'; setTimeout(done, 500); return; } raf = requestAnimationFrame(tick); }
      function stop() { cancelAnimationFrame(raf); raf = 0; }
      hb.onpointerdown = function () { if (raf) return; f.er.textContent = ''; tricked = false; t0 = performance.now(); raf = requestAnimationFrame(tick); };
      hb.onpointerup = hb.onpointerleave = function () { if (raf) { stop(); pb.firstChild.style.width = '0'; f.er.textContent = 'You let go too early.'; } };
      return f.cd;
    };
  }
  CH.hold = holdCh(4, 'h1'); CH.hold2 = holdCh(7, 'h2');
  function mathCh(hard) {
    return function (done) {
      var a = 3 + rnd(hard ? 15 : 30), b2 = 2 + rnd(hard ? 9 : 30), c = rnd(20), q = hard ? a + ' × ' + b2 + ' − ' + c : a + ' + ' + b2, ans = hard ? a * b2 - c : a + b2;
      var f = frame('Solve to continue', q + ' = ?', 'Enter the number'), inp = el('input'); inp.type = 'text'; inp.inputMode = 'numeric'; f.setBody(inp);
      f.vb.onclick = function () { busy(f, 500, function () { if (+inp.value.trim() !== ans) { f.er.textContent = 'Incorrect answer.'; inp.value = ''; return; } done(); }); };
      inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') f.vb.onclick(); };
      setTimeout(function () { inp.focus(); }, 50); return f.cd;
    };
  }
  CH.math = mathCh(false); CH.math2 = mathCh(true);
  CH.rotate = function (done) {
    var f = frame('Rotate the image', 'until it is upright', 'Use the arrows'), ang = (1 + rnd(7)) * 45, box = el('div', 'display:flex;align-items:center;justify-content:center;gap:16px;padding:10px'),
      img = el('div', 'width:150px;height:150px;transition:transform .2s', '<svg viewBox="0 0 100 100" width="150" height="150"><rect width="100" height="100" fill="#e3f2fd"/>' + PIC.house() + '</svg>');
    var l = el('button', 'font-size:26px;width:50px;height:50px;border-radius:50%;border:1px solid #ccc;background:#fff;cursor:pointer', '↺'), r = el('button', l.style.cssText, '↻');
    box.appendChild(l); box.appendChild(img); box.appendChild(r); f.setBody(box);
    function upd() { img.style.transform = 'rotate(' + ang + 'deg)'; } upd();
    l.onclick = function () { ang -= 45; upd(); }; r.onclick = function () { ang += 45; upd(); };
    f.vb.onclick = function () { busy(f, 500, function () { if (((ang % 360) + 360) % 360 !== 0) { f.er.textContent = 'The image is not upright.'; return; } if (fakeFailOnce('rot')) { f.er.textContent = 'Please try again.'; ang = 135; upd(); return; } done(); }); };
    return f.cd;
  };
  CH.order = function (done) {
    var all = shuffle(Object.keys(PIC)).slice(0, 6), seq = shuffle(all.slice()).slice(0, 3), got = [];
    var f = frame('Click the images', 'in this order', ''), top = el('div', 'display:flex;gap:6px;justify-content:center;margin-bottom:10px');
    seq.forEach(function (k, i) { top.appendChild(el('div', 'width:56px;height:56px;position:relative', tile(k) + '<span style="position:absolute;left:2px;top:0;font:700 14px Arial;color:#fff;text-shadow:0 0 3px #000">' + (i + 1) + '</span>')); });
    var g = el('div'); g.className = 'g'; g.style.gridTemplateColumns = 'repeat(3,1fr)';
    shuffle(all.slice()).forEach(function (k) { var d = el('div', '', tile(k)); d.onclick = function () { if (d.classList.contains('on')) return; d.classList.add('on'); got.push(k); f.er.textContent = ''; }; g.appendChild(d); });
    f.setBody(top); f.setBody(g);
    f.vb.onclick = function () { busy(f, 600, function () { if (got.join() !== seq.join()) { f.er.textContent = 'Wrong order. Try again.'; got = []; g.querySelectorAll('.on').forEach(function (d) { d.classList.remove('on'); }); return; } done(); }); };
    return f.cd;
  };
  CH.odd = function (done) {
    var kinds = shuffle(Object.keys(PIC)), main = kinds[0], odd = kinds[1], pos = rnd(9);
    var f = frame('Select the image', 'that does not belong', ''), g = el('div'); g.className = 'g'; g.style.gridTemplateColumns = 'repeat(3,1fr)';
    for (var i = 0; i < 9; i++) (function (i) { var d = el('div', '', tile(i === pos ? odd : main)); d.onclick = function () { g.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); }); d.classList.add('on'); d.dataset.pick = 1; }; d.dataset.i = i; g.appendChild(d); })(i);
    f.setBody(g);
    f.vb.onclick = function () { var on = g.querySelector('.on'); busy(f, 600, function () { if (!on || +on.dataset.i !== pos) { f.er.textContent = 'Incorrect. Try again.'; return; } done(); }); };
    return f.cd;
  };
  CH.final = function (done) {
    var f = frame('Final step', 'Confirming your device', ''), pb = el('div', '', '<i></i>'); pb.className = 'pb'; f.setBody(pb); f.vb.style.visibility = 'hidden';
    var p = 0, iv = setInterval(function () { p += 2 + Math.random() * 4; pb.firstChild.style.width = Math.min(100, p) + '%'; if (p >= 100) { clearInterval(iv); done(); } }, 120);
    return f.cd;
  };

  function run() {
    if (!cfg) return;
    if (step >= plan.length) {
      if (cfg.loop) { suspect(); return; }
      var ok = el('div', 'background:#fff;border-radius:3px;padding:30px 40px;text-align:center;box-shadow:0 4px 30px rgba(0,0,0,.45)', '<div style="font-size:48px;color:#188038">✓</div><div style="font-size:18px;margin-top:8px">Verification complete</div><div class="note" style="margin-top:6px">Redirecting…</div>');
      show(ok); setTimeout(close, 1400); return;
    }
    var name = plan[step], node = CH[name](function () { step++; cfg.step = step; save(); run(); });
    show(node);
  }
  function suspect() {
    var c = el('div', 'background:#fff;border-radius:3px;width:420px;max-width:94vw;box-shadow:0 4px 30px rgba(0,0,0,.45);overflow:hidden');
    c.innerHTML = '<div style="background:#d93025;color:#fff;padding:18px 20px"><div style="font-size:13px">Security check failed</div><div style="font-size:22px;font-weight:700;margin-top:2px">⚠️ AI bot suspected</div></div>' +
      '<div style="padding:16px 20px;font-size:14px;line-height:1.5">Unusual automated activity was detected from your device. Your responses matched patterns used by AI bots.<br><br>You must restart verification to continue.<div class="note" style="margin-top:10px">Error code: HV-' + (1000 + rnd(9000)) + '-' + ['AX', 'BT', 'QZ', 'RM'][rnd(4)] + '</div></div>' +
      '<div style="display:flex;justify-content:flex-end;border-top:1px solid #e3e3e3;padding:10px 12px"><button class="vb" style="background:#d93025">Restart verification</button></div>';
    c.querySelector('button').onclick = function () { step = 0; failsLeft = {}; cfg.step = 0; plan = buildPlan(); save(); run(); };
    show(c);
  }
  function buildPlan() { return (STEPS[cfg.diff] || STEPS.normal).slice(); }
  function block(e) { if (!root) return; if (e.target && root.contains(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); }
  function open(d) {
    var diff = STEPS[d.diff] ? d.diff : 'normal', dur = Math.max(0, Math.min(600, +d.dur || 0));
    cfg = { diff: diff, loop: !!d.loop, until: Date.now() + (dur ? dur : 600) * 1000, step: 0 };
    save(); start();
  }
  function start() {
    if (!cfg || Date.now() > cfg.until) { close(); return; }
    if (!root) {
      var st = document.createElement('style'); st.id = 'grcapcss'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
      root = el('div', '', '<div class="wrap"></div>'); root.id = 'grcap'; document.documentElement.appendChild(root);
      ['keydown', 'keyup', 'keypress'].forEach(function (t) { window.addEventListener(t, block, true); });
    }
    step = cfg.step || 0; plan = buildPlan(); failsLeft = {};
    clearTimeout(timer); timer = setTimeout(close, Math.max(1000, cfg.until - Date.now()));
    run();
  }
  function close() {
    clearTimeout(timer); cfg = null; try { localStorage.removeItem(KEY); } catch (e) {}
    if (root) { root.remove(); root = null; var st = document.getElementById('grcapcss'); if (st) st.remove(); ['keydown', 'keyup', 'keypress'].forEach(function (t) { window.removeEventListener(t, block, true); }); }
  }
  window.GRCAP = { open: open, close: close, resume: function () { try { cfg = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cfg = null; } if (cfg) start(); } };
})();
