// Arcade online system: presence, history, admin messages, jumpscares and trolls.
// Uses the Firebase Realtime Database when FB is set (saves history for everyone, all the time),
// otherwise falls back to a direct browser-to-browser link to an open admin panel.
(function () {
  'use strict';
  if (window.__grPresence) return; window.__grPresence = true;
  // saves carried over from the old web address (the old site sends people here with their saves in the #gsmig= part)
  try { if (location.hash.indexOf('#gsmig=') === 0) { var mig = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(7))))); if (!localStorage.getItem('gs_migrated')) { var ms = mig.s || {}; for (var mk in ms) if (typeof ms[mk] === 'string') localStorage.setItem(mk, ms[mk]); } localStorage.setItem('gs_migrated', '1'); history.replaceState(null, '', location.pathname + location.search + (mig.h || '')); location.reload(); return; } } catch (e) {}
  var FB = 'https://game-site-2a81e-default-rtdb.firebaseio.com';
  var HUB = 'gameroom-hub-f8417eabf5faff202eed';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // the ID is kept in a cookie too, so clearing site storage doesn't hand out a fresh one
  function ck(k) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function setCk(k, v) { try { document.cookie = k + '=' + encodeURIComponent(v) + ';max-age=315360000;path=/;SameSite=Lax'; } catch (e) {} }
  var id = get('gr_uid') || ck('gr_uid'); if (!/^[a-z0-9]{4,12}$/.test(id || '')) id = Math.random().toString(36).slice(2, 10); set('gr_uid', id); setCk('gr_uid', id);
  // ---- name filter: blocks slurs & profanity, incl. leetspeak / spacing / repeats ----
  var BAD = ['niger', 'niga', 'nigr', 'kike', 'chink', 'gook', 'wetback', 'beaner', 'coon', 'spick', 'fagot', 'fag', 'kkk', 'klux', 'nazi', 'hitler', 'pedo', 'pedofile', 'rapist', 'molest', 'cunt', 'fuck', 'fuk', 'shit', 'bitch', 'asshole', 'ashole', 'whore', 'slut', 'pussy', 'pusy', 'penis', 'vagina', 'cock', 'dick', 'dildo', 'boner', 'retard', 'dih', 'sexy', 'nlgg', 'nlga', 'nlger', 'niqq', 'nigg'];
  var LEET_I = ['niga', 'nigr', 'niger', 'fag', 'kike', 'chink', 'spick', 'dick', 'dih', 'shit', 'bitch'];
  function nameAllowed(raw) {
    var t = String(raw == null ? '' : raw).trim(); if (t.length < 2 || !/[a-z]/i.test(t) || /^guest/i.test(t.replace(/[^a-z]/gi, ''))) return false;
    var s = String(raw == null ? '' : raw); try { s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    s = s.replace(/[\u0456\u0131\u04CF\u0406]/g, 'i').replace(/[\u043E\u041E]/g, 'o').replace(/[\u0430\u0410]/g, 'a').replace(/[\u0435\u0415]/g, 'e').replace(/[\u0441\u0421]/g, 'c').replace(/[\u0440\u0420]/g, 'p').toLowerCase();
    s = s.replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g');
    var letters = s.replace(/[^a-z]/g, ''), collapsed = letters.replace(/(.)\1+/g, '$1');
    for (var i = 0; i < BAD.length; i++) if (letters.indexOf(BAD[i]) >= 0 || collapsed.indexOf(BAD[i]) >= 0) return false;
    var li = letters.replace(/l/g, 'i'), lic = li.replace(/(.)\1+/g, '$1'); // l used as i ("nlgger")
    for (var j = 0; j < LEET_I.length; j++) if (li.indexOf(LEET_I[j]) >= 0 || lic.indexOf(LEET_I[j]) >= 0) { if (LEET_I[j] === 'dih' && /dih/.test(letters) === false) continue; return false; }
    return true;
  }
  function cleanName(raw) { return nameAllowed(raw) ? String(raw) : '😶 hidden'; }
  function name() { var n = get('gr_name'); return (n && nameAllowed(n)) ? n : ('Guest-' + id.slice(0, 4)); }
  var file = location.pathname.split('/').pop() || 'index.html';
  var isAdmin = file === 'admin.html';

  // =============== bans ===============
  // A ban is saved online (bans/<id>, or fpbans/<fingerprint> for a whole computer) and, once seen, in
  // three places on the computer (localStorage, a cookie and IndexedDB). Any one of them is enough to stay banned.
  // Only an unban from the admin panel (unban/<key>) lifts it; banned.html checks for that.
  function idb(cb) { try { var r = indexedDB.open('arcade', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { cb(r.result); }; r.onerror = function () { cb(null); }; } catch (e) { cb(null); } }
  function idbGet(k, cb) { idb(function (db) { if (!db) return cb(null); try { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { cb(q.result == null ? null : q.result); }; q.onerror = function () { cb(null); }; } catch (e) { cb(null); } }); }
  function idbSet(k, v) { idb(function (db) { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) {} }); }
  function h32(s, seed) { var h = seed >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function fingerprint() { // what this computer looks like (screen, graphics card, fonts, time zone)
    var p = [screen.width, screen.height, screen.colorDepth, window.devicePixelRatio, navigator.hardwareConcurrency, navigator.deviceMemory, navigator.platform, (navigator.languages || []).join(','), new Date().getTimezoneOffset()];
    try { p.push(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) {}
    try { var c = document.createElement('canvas'), gl = c.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); p.push(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : ''); var lose = gl && gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {}
    try { var c2 = document.createElement('canvas'); c2.width = 240; c2.height = 34; var g = c2.getContext('2d'); g.textBaseline = 'top'; g.font = '17px Arial'; g.fillStyle = '#f60'; g.fillRect(2, 2, 70, 22); g.fillStyle = '#069'; g.fillText('Arcade ✓ fp 0123 Ωж', 3, 5); g.font = '13px serif'; g.fillStyle = 'rgba(40,200,80,.7)'; g.fillText('😀 mwqx', 120, 14); p.push(h32(c2.toDataURL(), 7)); } catch (e) {}
    var s = p.join('|'); return h32(s, 2166136261) + h32(s, 99991);
  }
  var fp = ''; try { fp = fingerprint(); } catch (e) {}
  var BANK = 'gr_cfg';
  function goBanned() { if (file === 'banned.html') return; try { window.stop(); } catch (e) {} location.replace('banned.html'); }
  function markBan(k) { set(BANK, k); setCk(BANK, k); idbSet('cfg', k); goBanned(); }
  if (!isAdmin && file !== 'banned.html') {
    var mark = get(BANK) || ck(BANK); if (mark) markBan(mark);
    idbGet('cfg', function (v) { if (v) markBan(v); });
    var getJ = function (p) { return fetch(FB + '/' + p + '.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    var checkId = function (u) { getJ('bans/' + u).then(function (b) { if (b) markBan('u_' + u); }); };
    checkId(id); if (fp) getJ('fpbans/' + fp).then(function (b) { if (b) markBan('f_' + fp); });
    idbGet('uid', function (old) { if (!old) idbSet('uid', id); else if (old !== id && /^[a-z0-9]{4,12}$/.test(old)) { checkId(old); alt = old; } }); // they cleared storage: check their old ID too
  }
  var alt = null;
  function page() {
    if (isAdmin) return 'Admin panel';
    var t = (document.title || '').split('·')[0].trim();
    if (file === 'index.html' || file === '') { var h = (location.hash || '').slice(1); if (h === 'ttt') return 'Tic-Tac-Toe'; return 'Home page'; }
    if (file === 'casino.html' && location.hash.length > 1) return 'Casino: ' + location.hash.slice(1);
    return t || file;
  }
  var dev = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'phone' : /CrOS/.test(navigator.userAgent) ? 'chromebook' : 'computer';
  var since = Date.now(), offset = null;
  function plays() { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('gr_open_') === 0) n += +localStorage.getItem(k) || 0; } } catch (e) {} return n; }
  function serverNow() { return Date.now() + (offset || 0); }
  var SV = { '.sv': 'timestamp' }, INC = function (n) { return { '.sv': { increment: n } }; };
  function key(s) { return String(s).replace(/[.#$\[\]\/]/g, '_').slice(0, 60) || '_'; }

  // =============== Firebase transport ===============
  function fb(path, method, body, keep) {
    return fetch(FB + '/' + path + '.json', { method: method || 'GET', body: body == null ? undefined : JSON.stringify(body), keepalive: !!keep, headers: body == null ? undefined : { 'Content-Type': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  var sess = null, lastBeat = Date.now(), curPage = page();
  function beat(final) {
    var now = Date.now(), visible = document.visibilityState !== 'hidden', dt = Math.round((now - lastBeat) / 1000); lastBeat = now;
    var body = { name: name(), page: curPage, file: file, dev: dev, vis: document.visibilityState, since: since, last: SV, plays: plays(), online: !final, fp: fp };
    if (alt) body.alt = alt;
    try { var ac = JSON.parse(localStorage.getItem('tt_acct') || 'null'); body.acct = ac && ac.u ? ac.u : null; } catch (e) {}
    body.wal = wallet() || null;
    if (visible && dt > 0 && dt < 120) body.secs = INC(dt);
    fb('u/' + id, 'PATCH', body, final).then(function (r) { if (r && typeof r.last === 'number') offset = r.last - Date.now(); });
    if (sess && sess.key) fb('h/' + id + '/' + sess.key, 'PATCH', { d: Math.round((now - sess.start) / 1000) }, final);
  }
  function startSession() {
    curPage = page(); sess = { start: Date.now(), key: null };
    var s = sess;
    fb('h/' + id, 'POST', { p: curPage, s: SV, d: 0 }).then(function (r) { if (r && r.name) s.key = r.name; });
    var up = { visits: INC(1) }; if (curPage !== 'Home page') { up['games/' + key(curPage)] = INC(1); }
    fb('u/' + id, 'PATCH', up);
    fb('ev', 'POST', { k: 'page', uid: id, name: name(), page: curPage, t: SV });
  }
  function listen(path) {
    // Poll instead of holding an EventSource open: the free Firebase plan caps simultaneous
    // connections (~100), and a persistent stream per player blows past that once a lot of
    // people are on at once. Short polls don't count as held connections, so this scales.
    var seen = {}, told = {};
    // run a command once, then send the admin a receipt (1 = done). Commands wait while the tab is hidden and run when they come back (up to 10 min).
    function exec(k, c) { if (seen[k]) return; seen[k] = 1; fb(path + '/' + k, 'DELETE'); if (!c || typeof c !== 'object') return; if (typeof c.t === 'number' && offset != null && serverNow() - c.t > 600000) return; try { handle(c); } catch (e) {} if (c.k !== 'peek') fb('rcpt/' + k + '/' + id, 'PUT', 1); }
    var busy = false, busyAt = 0;
    function poll() { if (busy && Date.now() - busyAt < 8000) return; busy = true; busyAt = Date.now(); fb(path).then(function (d) { busy = false; if (!d || typeof d !== 'object') return;
      if (document.visibilityState === 'hidden') { for (var k in d) if (!told[k] && !(d[k] && d[k].k === 'peek')) { told[k] = 1; fb('rcpt/' + k + '/' + id, 'PUT', 2); } return; } // 2 = waiting until they look at the tab
      for (var k2 in d) exec(k2, d[k2]); }, function () { busy = false; }); }
    poll(); setInterval(function () { if (document.visibilityState !== 'hidden' || Math.random() < .25) poll(); }, 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden') { busy = false; poll(); } });
    window.addEventListener('focus', function () { busy = false; poll(); });
  }
  function ack(what) {
    if (FB) fb('ev', 'POST', { k: 'got', uid: id, name: name(), what: what, page: curPage, t: SV });
    else try { if (conn && conn.open) conn.send({ t: 'scared', id: id, what: what }); } catch (e) {}
  }
  function startFB() {
    startSession(); beat();
    setInterval(beat, 20000);
    document.addEventListener('visibilitychange', function () { beat(); });
    window.addEventListener('pagehide', function () { beat(true); });
    window.addEventListener('hashchange', function () { if (page() !== curPage) { beat(); startSession(); } });
    listen('cmd/' + id); // one connection per player (admin sends 'everyone' commands into each inbox)
  }

  // =============== direct (PeerJS) fallback ===============
  var peer = null, conn = null, retry = null, tries = 0;
  function state() { return { t: 'state', id: id, name: name(), page: page(), file: file, dev: dev, since: since, vis: document.visibilityState, plays: plays() }; }
  function send() { try { if (conn && conn.open) conn.send(state()); } catch (e) {} }
  function schedule() { clearTimeout(retry); retry = setTimeout(function () { if (!conn) connect(); }, Math.min(30000, 6000 + tries * 2000)); }
  function connect() {
    if (!peer || peer.destroyed) return;
    if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} schedule(); return; }
    tries++;
    try { var c = peer.connect(HUB, { reliable: true }); c.on('open', function () { conn = c; tries = 0; send(); }); c.on('data', function (d) { if (d && d.t === 'ping') send(); else handle(d); }); c.on('close', function () { if (conn === c) conn = null; schedule(); }); c.on('error', function () {}); } catch (e) {}
    schedule();
  }
  function startPeer() {
    if (!window.Peer) { var s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = startPeer; s.onerror = function () {}; document.head.appendChild(s); return; }
    try { peer = new window.Peer({ config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } }); } catch (e) { return; }
    peer.on('open', connect); peer.on('error', function (e) { if (e && e.type === 'peer-unavailable') conn = null; }); peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) {} });
    document.addEventListener('visibilitychange', send); window.addEventListener('hashchange', send); setInterval(send, 20000);
    window.addEventListener('pagehide', function () { try { if (conn && conn.open) conn.send({ t: 'bye', id: id }); } catch (e) {} });
  }

  // =============== commands ===============
  function hardReload() {
    var done = false, go = function () { if (done) return; done = true; location.reload(); };
    var urls = [location.href.split('#')[0]]; try { document.querySelectorAll('script[src],link[rel=stylesheet]').forEach(function (e) { urls.push(e.src || e.href); }); } catch (e) {}
    try { Promise.all(urls.map(function (u) { return fetch(u, { cache: 'reload' }).catch(function () {}); })).then(go, go); } catch (e) { go(); }
    setTimeout(go, 4000);
  }
  function handle(d) {
    if (!d || typeof d !== 'object') return;
    var k = d.k || d.t;
    if (k === 'ban' && !isAdmin) { markBan('u_' + id); return; }
    if (k === 'msg' && typeof d.text === 'string') { showMsg(d.text.slice(0, 300), d.style); ack('message'); }
    else if (k === 'img' && okImg(d.img)) { setTimeout(function () { var tx = typeof d.text === 'string' ? d.text.slice(0, 80) : '', du = Math.max(3, Math.min(120, +d.dur || 10)); if (d.mode === 'google') showGoogle(d.img, tx, du); else showImage(d.img, tx, du, d.mode === 'block'); }, Math.max(0, Math.min(20000, +d.delay || 0))); }
    else if (k === 'scare') { var kind = SCARES[d.kind] ? d.kind : 'face', fc = okImg(d.img) ? d.img : { pug: 'pug.jpg', lady: 'ladydog.jpg', monkey: null, ghoul: 'm:ghoul', shadow: 'm:shadow', doll: 'm:doll', smiler: 'm:smiler', hollow: 'm:hollow', watcher: 'm:watcher', any: 'm:any' }[d.face]; setTimeout(function () { scare(kind, fc); }, Math.max(0, Math.min(20000, +d.delay || 0))); }
    else if (k === 'money' && !isAdmin) money(d);
    else if (k === 'nice') nice(d);
    else if (k === 'items' && !isAdmin) itemsReset(d);
    else if (k === 'brawl' && !isAdmin) { try { window.dispatchEvent(new CustomEvent('gr-brawl', { detail: d })); } catch (e) {} }
    else if (k === 'grief' && !isAdmin) { try { window.dispatchEvent(new CustomEvent('gr-grief', { detail: d })); } catch (e) {} }
    else if (k === 'stopall') { stopAll(); ack('stopped everything'); }
    else if (k === 'troll' && TROLLS[d.kind] && String(d.kind).charAt(0) !== '_') { setTimeout(function () { troll(d.kind, Math.max(3, Math.min(120, +d.dur || 15)), d.text); }, Math.max(0, Math.min(20000, +d.delay || 0))); }
    else if (k === 'goto' && typeof d.file === 'string' && /^[a-z0-9_-]+\.html(\?[a-z0-9=&_-]*)?(#[a-z0-9_-]*)?$/i.test(d.file)) { ack('sent to ' + d.file); setTimeout(function () { location.href = d.file; }, 300); }
    else if (k === 'rename' && typeof d.name === 'string' && d.name.trim() && nameAllowed(d.name)) { set('gr_name', d.name.trim().slice(0, 20)); ack('renamed'); if (FB) beat(); else send(); }
    else if (k === 'reload' && !isAdmin) hardReload();
    else if (k === 'peek') startPeek(d);
    else if (k === 'captcha' && !isAdmin) capLoad(function () { window.GRCAP.open(d); });
    else if (k === 'captchaOff' && !isAdmin) { if (window.GRCAP) window.GRCAP.close(); else try { localStorage.removeItem('gr_cap'); } catch (e) {} }
  }
  function capLoad(cb) { if (window.GRCAP) return cb(); var s = document.createElement('script'); s.src = 'captcha.js?v=1'; s.onload = cb; (document.head || document.documentElement).appendChild(s); }
  if (!isAdmin && file !== 'banned.html') { try { var cs = JSON.parse(localStorage.getItem('gr_cap')); if (cs && cs.until > Date.now()) capLoad(function () { window.GRCAP.resume(); }); } catch (e) {} }

  // =============== live screen peek ===============
  // Draws a picture of this Arcade page (canvases, images, boxes, text) and uploads it while the admin is watching.
  var peekUntil = 0, peekTimer = null, peekW = 480, peekEvery = 1500;
  function rgbaOk(c) { return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); }
  function radius(cs, r) { var v = parseFloat(cs.borderTopLeftRadius) || 0; return Math.min(v, r.width / 2, r.height / 2); }
  function rr(g, r, rad) { g.beginPath(); if (g.roundRect && rad > 0) g.roundRect(r.left, r.top, r.width, r.height, rad); else g.rect(r.left, r.top, r.width, r.height); }
  function capture(W) {
    var vw = innerWidth, vh = innerHeight, s = W / vw, H = Math.round(vh * s), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'); g.scale(s, s);
    var bcs = getComputedStyle(document.body), hcs = getComputedStyle(document.documentElement);
    g.fillStyle = rgbaOk(bcs.backgroundColor) ? bcs.backgroundColor : rgbaOk(hcs.backgroundColor) ? hcs.backgroundColor : '#fff'; g.fillRect(0, 0, vw, vh);
    paintBg(g, document.body, bcs, { left: 0, top: 0, width: vw, height: vh });
    var count = 0, range = document.createRange();
    function vis(r) { return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh; }
    function walk(el, alpha) { for (var n = el.firstChild; n; n = n.nextSibling) { if (++count > 4000) return; one(n, el, alpha); } }
    function one(n, el, alpha) {
      {
        if (n.nodeType === 3) { text(n, el, alpha); return; }
        if (n.nodeType !== 1) return;
        var tag = n.tagName; if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'HEAD' || tag === 'NOSCRIPT') return;
        var cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
        var a = alpha * (parseFloat(cs.opacity) || 0); if (a < 0.03) return;
        var r = n.getBoundingClientRect(); g.globalAlpha = a;
        if (vis(r)) {
          var rad = radius(cs, r);
          if (rgbaOk(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; rr(g, r, rad); g.fill(); }
          paintBg(g, n, cs, r, rad);
          var bw = parseFloat(cs.borderTopWidth) || 0; if (bw > 0 && rgbaOk(cs.borderTopColor) && cs.borderTopStyle !== 'none') { g.strokeStyle = cs.borderTopColor; g.lineWidth = bw; rr(g, { left: r.left + bw / 2, top: r.top + bw / 2, width: r.width - bw, height: r.height - bw }, rad); g.stroke(); }
          try { if (tag === 'CANVAS' || (tag === 'IMG' && n.complete && n.naturalWidth)) g.drawImage(n, r.left, r.top, r.width, r.height); } catch (e) {}
          if ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && n.type !== 'checkbox' && n.type !== 'range' && n.type !== 'password') { var v = tag === 'SELECT' ? (n.options[n.selectedIndex] || {}).text : n.value; if (v) { g.fillStyle = cs.color; g.font = cs.font; g.textBaseline = 'middle'; g.fillText(String(v).slice(0, 80), r.left + 8, r.top + r.height / 2, r.width - 12); } }
        }
        if (tag !== 'CANVAS' && tag !== 'IMG' && tag !== 'SVG' && tag !== 'svg' && tag !== 'SELECT') walk(n, a);
      }
    }
    function text(node, parent, alpha) {
      var t = node.nodeValue; if (!t || !/\S/.test(t)) return;
      var cs = getComputedStyle(parent); g.globalAlpha = alpha; g.fillStyle = cs.color; g.font = cs.font; g.textBaseline = 'middle';
      range.selectNodeContents(node); var rects = range.getClientRects(); if (!rects.length) return;
      if (rects.length === 1) { var r = rects[0]; if (vis(r)) g.fillText(t.trim(), r.left, r.top + r.height / 2); return; }
      var re = /\S+/g, m; while ((m = re.exec(t))) { range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); var wr = range.getBoundingClientRect(); if (vis(wr)) g.fillText(m[0], wr.left, wr.top + wr.height / 2); }
    }
    walk(document.body, 1);
    for (var c = document.documentElement.firstChild; c; c = c.nextSibling) if (c !== document.body && c !== document.head && c.nodeType === 1) one(c, document.documentElement, 1);
    g.globalAlpha = 1;
    return cv.toDataURL('image/jpeg', 0.55);
  }
  function paintBg(g, el, cs, r, rad) {
    var bi = cs.backgroundImage; if (!bi || bi === 'none' || bi.indexOf('gradient') < 0) return;
    var cols = bi.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi); if (!cols || !cols.length) return;
    var gr = /radial/.test(bi) ? g.createRadialGradient(r.left + r.width / 2, r.top + r.height / 2, 0, r.left + r.width / 2, r.top + r.height / 2, Math.max(r.width, r.height) * 0.7) : /90deg|to right/.test(bi) ? g.createLinearGradient(r.left, 0, r.left + r.width, 0) : /135deg/.test(bi) ? g.createLinearGradient(r.left, r.top, r.left + r.width, r.top + r.height) : g.createLinearGradient(0, r.top, 0, r.top + r.height);
    cols.forEach(function (c, i) { try { gr.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), c); } catch (e) {} });
    g.fillStyle = gr; rr(g, r, rad || 0); g.fill();
  }
  var peekGen = 0;
  function peekShot() {
    var my = ++peekGen; clearTimeout(peekTimer); peekTimer = null;
    if (Date.now() > peekUntil) { fb('peek/' + id, 'DELETE'); return; } // nobody watching: clear the old picture
    if (document.visibilityState === 'hidden') { fb('peek/' + id + '/vis', 'PUT', 'hidden'); peekTimer = setTimeout(peekShot, 3000); return; }
    peekTimer = setTimeout(peekShot, peekEvery + 3000); // backup in case the frame callback never runs
    requestAnimationFrame(function () { // run right after the game draws, so WebGL canvases are still filled in
      if (my !== peekGen) return;
      var img = null; try { img = capture(peekW); } catch (e) {}
      if (img) fb('peek/' + id, 'PUT', { img: img, t: SV, page: curPage, name: name(), vis: document.visibilityState });
      clearTimeout(peekTimer); peekTimer = setTimeout(peekShot, peekEvery);
    });
  }
  function startPeek(d) {
    if (!FB) return;
    peekUntil = Date.now() + Math.max(5, Math.min(60, +d.dur || 20)) * 1000; peekW = Math.max(200, Math.min(800, +d.w || 480)); peekEvery = Math.max(800, Math.min(10000, +d.every || 1500));
    if (!peekTimer) peekShot();
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden' && Date.now() < peekUntil) { clearTimeout(peekTimer); peekTimer = null; peekShot(); } });

  // =============== audio ===============
  var ac = null;
  function audio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }
  window.addEventListener('pointerdown', function () { audio(); }, { capture: true });
  window.addEventListener('keydown', function () { audio(); }, { capture: true });
  function noiseBuf(a, dur, shape) { var len = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / len) : 1); return b; }
  function out(a) { var c = a.createDynamicsCompressor(); c.threshold.value = -18; c.ratio.value = 8; c.connect(a.destination); return c; }
  function scream(t0, len) {
    var a = audio(); if (!a) return; len = len || 2.2;
    try {
      var o = out(a), shaper = a.createWaveShaper(), curve = new Float32Array(2048);
      for (var i = 0; i < 2048; i++) { var x = i / 1024 - 1; curve[i] = Math.tanh(x * 9); }
      shaper.curve = curve; var master = a.createGain(); master.gain.setValueAtTime(0.0001, t0); master.gain.exponentialRampToValueAtTime(1, t0 + 0.02); master.gain.setValueAtTime(1, t0 + len - 0.6); master.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      shaper.connect(master); master.connect(o);
      // shrieking voices
      [180, 247, 311, 415, 587, 830, 1240].forEach(function (f, i) {
        var os = a.createOscillator(); os.type = i % 3 === 0 ? 'sawtooth' : i % 3 === 1 ? 'square' : 'triangle';
        os.frequency.setValueAtTime(f * 0.5, t0); os.frequency.exponentialRampToValueAtTime(f * 2.1, t0 + 0.18); os.frequency.exponentialRampToValueAtTime(f * 1.4, t0 + len);
        var lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 7 + i * 4.3; lg.gain.value = f * 0.14; lfo.connect(lg); lg.connect(os.frequency); lfo.start(t0); lfo.stop(t0 + len);
        var g = a.createGain(); g.gain.value = 0.13; os.connect(g); g.connect(shaper); os.start(t0); os.stop(t0 + len);
      });
      // breath / distortion noise
      var n = a.createBufferSource(); n.buffer = noiseBuf(a, len); var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1200, t0); bp.frequency.exponentialRampToValueAtTime(4200, t0 + 0.3); bp.Q.value = 0.9; var ng = a.createGain(); ng.gain.value = 0.7; n.connect(bp); bp.connect(ng); ng.connect(shaper); n.start(t0);
      // bass hit
      var th = a.createOscillator(), tg = a.createGain(); th.type = 'sine'; th.frequency.setValueAtTime(120, t0); th.frequency.exponentialRampToValueAtTime(28, t0 + 0.6); tg.gain.setValueAtTime(1.2, t0); tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8); th.connect(tg); tg.connect(o); th.start(t0); th.stop(t0 + 0.9);
      var cr = a.createBufferSource(); cr.buffer = noiseBuf(a, 0.25, function (u) { return Math.pow(1 - u, 2); }); var cg = a.createGain(); cg.gain.value = 1; cr.connect(cg); cg.connect(o); cr.start(t0);
    } catch (e) {}
  }
  function heartbeat(t, n, speedup) { var a = audio(); if (!a) return; var tt = t; for (var i = 0; i < n; i++) { [0, 0.2].forEach(function (off, k) { var o = a.createOscillator(), g = a.createGain(), x = tt + off; o.type = 'sine'; o.frequency.setValueAtTime(65, x); o.frequency.exponentialRampToValueAtTime(38, x + 0.15); g.gain.setValueAtTime(k ? 0.45 : 0.7, x); g.gain.exponentialRampToValueAtTime(0.0001, x + 0.22); o.connect(g); g.connect(a.destination); o.start(x); o.stop(x + 0.25); }); tt += Math.max(0.35, 0.8 - i * (speedup || 0)); } }
  function staticNoise(t, dur, vol) { var a = audio(); if (!a) return; var n = a.createBufferSource(); n.buffer = noiseBuf(a, dur); var g = a.createGain(); g.gain.value = vol || 0.3; n.connect(g); g.connect(a.destination); n.start(t); }
  function knock(t, n) { var a = audio(); if (!a) return; for (var i = 0; i < n; i++) { var x = t + i * 0.32 + (i % 3 === 2 ? 0.25 : 0); var s = a.createBufferSource(); s.buffer = noiseBuf(a, 0.09, function (u) { return Math.pow(1 - u, 6); }); var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; var g = a.createGain(); g.gain.value = 2.4; s.connect(f); f.connect(g); g.connect(a.destination); s.start(x); var o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(110, x); o.frequency.exponentialRampToValueAtTime(60, x + 0.1); og.gain.setValueAtTime(0.6, x); og.gain.exponentialRampToValueAtTime(0.0001, x + 0.12); o.connect(og); og.connect(a.destination); o.start(x); o.stop(x + 0.13); } }
  function whisperSnd(t, dur) { var a = audio(); if (!a) return; var n = a.createBufferSource(); n.buffer = noiseBuf(a, dur, function (u) { return 0.5 + 0.5 * Math.sin(u * dur * 9) * Math.sin(u * dur * 2.3); }); var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3000; f.Q.value = 2.5; var g = a.createGain(); g.gain.value = 0.9; n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); }
  function drone(t, dur) { var a = audio(); if (!a) return; [55, 58.3, 82.4].forEach(function (fq) { var o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = fq; var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.8); g.gain.setValueAtTime(0.12, t + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05); }); }

  // =============== jumpscares ===============
  var faceA = new Image(), faceB = new Image(); faceA.src = 'demetrius_nightmare.jpg'; faceB.src = 'demetrius.jpg';
  function css() {
    if (document.getElementById('gr-fx-css')) return;
    var st = document.createElement('style'); st.id = 'gr-fx-css';
    st.textContent = '@keyframes grShake{0%,100%{translate:0 0}20%{translate:-22px 14px}40%{translate:18px -16px}60%{translate:-14px -18px}80%{translate:20px 15px}}@keyframes grFade{to{opacity:0}}@keyframes grSpin{to{rotate:360deg}}@keyframes grWob{0%,100%{rotate:-3deg;scale:1.02}50%{rotate:3deg;scale:.98}}@keyframes grHue{to{filter:hue-rotate(360deg) saturate(2)}}@keyframes grJit{0%,100%{translate:0 0}25%{translate:-3px 2px}50%{translate:3px -2px}75%{translate:-2px -3px}}@keyframes grBlink{0%,92%,100%{opacity:1}95%{opacity:0}}';
    document.head.appendChild(st);
  }
  function overlay(bg) { var ov = document.createElement('div'); ov.setAttribute('data-gr-scare', '1'); ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:' + (bg || '#000') + ';display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:none;user-select:none'; document.documentElement.appendChild(ov); return ov; }
  function proceduralFace(g, w, h, t) { // fallback creepy face
    g.fillStyle = '#0a0000'; g.fillRect(0, 0, w, h); var cx = w / 2, cy = h / 2, s = Math.min(w, h) * (0.45 + t * 0.4);
    g.fillStyle = '#d9cfc4'; g.beginPath(); g.ellipse(cx, cy, s * 0.62, s * 0.82, 0, 0, 7); g.fill();
    g.fillStyle = '#000'; [-1, 1].forEach(function (k) { g.beginPath(); g.ellipse(cx + k * s * 0.24, cy - s * 0.15, s * 0.14, s * 0.2, k * 0.2, 0, 7); g.fill(); g.fillStyle = '#ff0000'; g.beginPath(); g.arc(cx + k * s * 0.24, cy - s * 0.12, s * 0.025, 0, 7); g.fill(); g.fillStyle = '#000'; });
    g.beginPath(); g.ellipse(cx, cy + s * 0.38, s * 0.26, s * 0.3, 0, 0, 7); g.fill();
    g.fillStyle = '#e8e2d0'; for (var i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * s * 0.055 - s * 0.025, cy + s * 0.12); g.lineTo(cx + i * s * 0.055 + s * 0.025, cy + s * 0.12); g.lineTo(cx + i * s * 0.055, cy + s * 0.24); g.fill(); }
  }
  function showFace(ov, done) {
    ov.innerHTML = ''; ov.style.background = '#000'; ov.style.pointerEvents = 'auto';
    var cv = document.createElement('canvas'), W = Math.min(1600, innerWidth), H = Math.round(W * innerHeight / innerWidth); cv.width = W; cv.height = H;
    cv.style.cssText = 'position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;animation:grShake .07s linear infinite'; ov.appendChild(cv);
    var g = cv.getContext('2d'), img = faceOv ? faceOv : faceA.complete && faceA.naturalWidth ? faceA : faceB.complete && faceB.naturalWidth ? faceB : null, t0 = performance.now(), D = 2100;
    scream(audio() ? audio().currentTime + 0.01 : 0);
    try { if (navigator.vibrate) navigator.vibrate([400, 80, 600]); } catch (e) {}
    (function frame(now) {
      var u = (now - t0) / D; if (u >= 1) { ov.style.animation = 'grFade .35s forwards'; setTimeout(function () { ov.remove(); faceOv = null; done(); }, 360); return; }
      var z = 1.05 + Math.min(1, u * 5) * 0.55 + u * 0.4; // lunge toward the screen
      if (img) { var nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height, isMon = img.tagName === 'CANVAS', r = (isMon ? H / nh * (0.92 + Math.min(1, u * 5) * 0.25 + u * 0.15) : Math.max(W / nw, H / nh) * z), iw = nw * r, ih = nh * r; if (isMon) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } g.drawImage(img, (W - iw) / 2 + (Math.random() - .5) * 30, (H - ih) / 2 + (Math.random() - .5) * 30, iw, ih); }
      else proceduralFace(g, W, H, u);
      // glitch slices
      for (var i = 0; i < 6; i++) { var y = Math.random() * H, hh = 8 + Math.random() * 60, dx = (Math.random() - .5) * 120; try { g.drawImage(cv, 0, y, W, hh, dx, y, W, hh); } catch (e) {} }
      g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(190,0,0,' + ((img && img.tagName === 'CANVAS' ? 0.08 : 0.35) + Math.random() * (img && img.tagName === 'CANVAS' ? 0.12 : 0.3)) + ')'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      var vg = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      if (Math.random() < 0.12) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
      if (Math.random() < 0.06) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
      requestAnimationFrame(frame);
    })(t0);
    ack('jumpscare');
  }
  function typeText(el, text, ms, cb) { var i = 0; (function step() { el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, ms); else if (cb) cb(); })(); }
  // ---------- original horror faces, drawn in code ----------
  // extra horror faces + texture
  function grain(g, S, amt) { var d = g.getImageData(0, 0, S, S), p = d.data; for (var i = 0; i < p.length; i += 4) { var n = (Math.random() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
  function monster2(kind, g, S) {
    var cx = S / 2, cy = S / 2, seed = 11, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    if (kind === 'smiler') {
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
      var sk = g.createRadialGradient(cx, cy - 80, 30, cx, cy, 420); sk.addColorStop(0, '#efe6da'); sk.addColorStop(.55, '#b8ab9a'); sk.addColorStop(1, '#2a241e'); g.fillStyle = sk; g.beginPath(); g.ellipse(cx, cy, 300, 380, 0, 0, 7); g.fill();
      [-1, 1].forEach(function (k) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx + k * 110, cy - 120, 52, 34, k * .2, 0, 7); g.fill(); g.fillStyle = '#e8e0c0'; g.beginPath(); g.arc(cx + k * 110, cy - 118, 13, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(cx + k * 110, cy - 118, 6, 0, 7); g.fill(); });
      g.strokeStyle = 'rgba(60,40,30,.5)'; g.lineWidth = 3; [-1, 1].forEach(function (k) { g.beginPath(); g.moveTo(cx + k * 50, cy - 170); g.quadraticCurveTo(cx + k * 110, cy - 190, cx + k * 170, cy - 165); g.stroke(); });
      g.fillStyle = '#1a0505'; g.beginPath(); g.moveTo(cx - 270, cy + 20); g.quadraticCurveTo(cx, cy + 330, cx + 270, cy + 20); g.quadraticCurveTo(cx, cy + 150, cx - 270, cy + 20); g.fill();
      g.fillStyle = '#f4ecd0'; for (var i = 0; i < 26; i++) { var t = i / 25, x = cx - 255 + t * 510, yTop = cy + 20 + Math.sin(t * Math.PI) * 125, w = 19; g.beginPath(); g.moveTo(x - w / 2, yTop); g.lineTo(x + w / 2, yTop); g.lineTo(x, yTop + 30 + rnd() * 10); g.fill(); var yb = cy + 20 + Math.sin(t * Math.PI) * 300 - 2; g.beginPath(); g.moveTo(x - w / 2, yb); g.lineTo(x + w / 2, yb); g.lineTo(x, yb - 28 - rnd() * 10); g.fill(); }
      g.strokeStyle = 'rgba(60,40,30,.55)'; g.lineWidth = 3; [-1, 1].forEach(function (k) { g.beginPath(); g.moveTo(cx + k * 255, cy + 20); g.quadraticCurveTo(cx + k * 290, cy - 30, cx + k * 240, cy - 70); g.stroke(); });
    } else if (kind === 'hollow') {
      var bg = g.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, '#0a0d10'); bg.addColorStop(1, '#000'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
      g.fillStyle = 'rgba(10,10,10,.9)'; g.beginPath(); g.ellipse(cx, cy - 120, 330, 330, 0, Math.PI, 0); g.fill(); for (var h = 0; h < 50; h++) { g.strokeStyle = 'rgba(20,20,20,.9)'; g.lineWidth = 6; var hx = cx - 320 + h * 13; g.beginPath(); g.moveTo(hx, cy - 300); g.quadraticCurveTo(hx + (rnd() - .5) * 40, cy + 100, hx + (rnd() - .5) * 60, S); g.stroke(); }
      var sk2 = g.createRadialGradient(cx, cy - 40, 20, cx, cy + 40, 330); sk2.addColorStop(0, '#c4ccd0'); sk2.addColorStop(.6, '#7a858c'); sk2.addColorStop(1, '#1a2024'); g.fillStyle = sk2; g.beginPath(); g.moveTo(cx - 190, cy - 200); g.quadraticCurveTo(cx, cy - 290, cx + 190, cy - 200); g.quadraticCurveTo(cx + 230, cy + 160, cx + 90, cy + 420); g.quadraticCurveTo(cx, cy + 460, cx - 90, cy + 420); g.quadraticCurveTo(cx - 230, cy + 160, cx - 190, cy - 200); g.fill();
      [-1, 1].forEach(function (k) { var eg = g.createRadialGradient(cx + k * 80, cy - 60, 5, cx + k * 80, cy - 60, 80); eg.addColorStop(0, '#000'); eg.addColorStop(.7, '#000'); eg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = eg; g.beginPath(); g.ellipse(cx + k * 80, cy - 60, 62, 86, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.moveTo(cx + k * 80 - 14, cy + 10); g.quadraticCurveTo(cx + k * 84, cy + 150, cx + k * 78, cy + 230); g.lineTo(cx + k * 80 + 12, cy + 10); g.fill(); });
      var mg = g.createLinearGradient(0, cy + 130, 0, cy + 400); mg.addColorStop(0, '#000'); mg.addColorStop(1, '#100'); g.fillStyle = mg; g.beginPath(); g.ellipse(cx, cy + 260, 58, 150, 0, 0, 7); g.fill();
    } else { // watcher: a face that is mostly eyes
      var bg3 = g.createRadialGradient(cx, cy, 100, cx, cy, S * .7); bg3.addColorStop(0, '#2a0a0a'); bg3.addColorStop(1, '#000'); g.fillStyle = bg3; g.fillRect(0, 0, S, S);
      var sk3 = g.createRadialGradient(cx, cy, 40, cx, cy, 400); sk3.addColorStop(0, '#d0b8a0'); sk3.addColorStop(1, '#3a2418'); g.fillStyle = sk3; g.beginPath(); g.ellipse(cx, cy, 330, 400, 0, 0, 7); g.fill();
      var eyes = [[cx - 120, cy - 120, 70], [cx + 120, cy - 120, 70], [cx, cy - 10, 60], [cx - 180, cy + 60, 40], [cx + 180, cy + 60, 40], [cx - 70, cy + 140, 45], [cx + 70, cy + 140, 45], [cx, cy - 230, 42], [cx - 230, cy - 220, 28], [cx + 230, cy - 220, 28]];
      eyes.forEach(function (e) { g.fillStyle = '#1a0a05'; g.beginPath(); g.ellipse(e[0], e[1], e[2] * 1.2, e[2] * .95, 0, 0, 7); g.fill(); g.fillStyle = '#f0ece0'; g.beginPath(); g.ellipse(e[0], e[1], e[2], e[2] * .75, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(180,40,40,.7)'; g.lineWidth = 2; for (var v = 0; v < 5; v++) { var a = rnd() * 6.3; g.beginPath(); g.moveTo(e[0] + Math.cos(a) * e[2] * .95, e[1] + Math.sin(a) * e[2] * .7); g.lineTo(e[0] + Math.cos(a) * e[2] * .55, e[1] + Math.sin(a) * e[2] * .4); g.stroke(); } g.fillStyle = '#000'; g.beginPath(); g.arc(e[0] + (cx - e[0]) * .06, e[1] + (cy - e[1]) * .06, e[2] * .32, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(e[0] - e[2] * .12, e[1] - e[2] * .12, e[2] * .09, 0, 7); g.fill(); });
      var wm = g.createRadialGradient(cx, cy + 290, 5, cx, cy + 290, 70); wm.addColorStop(0, '#000'); wm.addColorStop(1, '#200'); g.fillStyle = wm; g.beginPath(); g.ellipse(cx, cy + 290, 48, 72, 0, 0, 7); g.fill();
    }
  }
  // the scary reveal: black, then the face rushes at you with shaking, flicker and color split
  function scaryReveal(ov, img, done) {
    var c = document.createElement('canvas'), W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; ov.innerHTML = ''; ov.style.background = '#000'; ov.appendChild(c);
    var a = audio(); if (a) { screech(a.currentTime + .14); try { var o = out(a), b = a.createBuffer(1, a.sampleRate * .6, a.sampleRate), ch = b.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2); var s = a.createBufferSource(), gn = a.createGain(); gn.gain.value = .7; s.buffer = b; s.connect(gn); gn.connect(o); s.start(a.currentTime + .14); } catch (e) {} }
    if (navigator.vibrate) try { navigator.vibrate([0, 140, 400]); } catch (e) {}
    var t0 = performance.now(), D = 1900;
    (function f(now) { var t = (now - t0) / 1000; if (t * 1000 > D) { ov.remove(); faceOv = null; done(); return; }
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      if (t > .14) { var u = t - .14, z = Math.min(1, u / .12), sc = (H / img.height) * (0.35 + z * 0.85 + u * .12), sh = (1 - Math.min(1, u / 1.2)) * 46 + 6, dx = (Math.random() - .5) * sh, dy = (Math.random() - .5) * sh, iw = img.width * sc, ih = img.height * sc, x = (W - iw) / 2 + dx, y = (H - ih) / 2 + dy;
        var dark = Math.random() < .12 && u > .25; if (!dark) {
          g.globalAlpha = .55; g.globalCompositeOperation = 'lighter'; g.filter = 'sepia(1) saturate(8) hue-rotate(-50deg)'; g.drawImage(img, x - 14, y, iw, ih); g.filter = 'sepia(1) saturate(8) hue-rotate(150deg)'; g.drawImage(img, x + 14, y, iw, ih); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
          g.drawImage(img, x, y, iw, ih);
          for (var k = 0; k < 4; k++) if (Math.random() < .5) { var sy = Math.random() * H, hh = 8 + Math.random() * 40; g.drawImage(c, 0, sy, W, hh, (Math.random() - .5) * 80, sy, W, hh); }
          if (Math.random() < .15) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
        } }
      requestAnimationFrame(f); })(t0);
  }
  function monster(kind) {
    var S = 900, c = document.createElement('canvas'); c.width = S; c.height = S; var g = c.getContext('2d'), cx = S / 2, cy = S / 2, r = Math.random;
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var crack = function (x, y, n, len, col, w) { g.strokeStyle = col; g.lineWidth = w; for (var i = 0; i < n; i++) { var px = x, py = y, a = rnd() * 6.3; g.beginPath(); g.moveTo(px, py); for (var j = 0; j < 7; j++) { a += (rnd() - .5) * 1.2; px += Math.cos(a) * len / 7; py += Math.sin(a) * len / 7; g.lineTo(px, py); } g.stroke(); } };
    if (kind === 'smiler' || kind === 'hollow' || kind === 'watcher') { monster2(kind, g, S); }
    else if (kind === 'ghoul') {
      var bg = g.createRadialGradient(cx, cy, 50, cx, cy, S * .7); bg.addColorStop(0, '#1a1414'); bg.addColorStop(1, '#000'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
      var sk = g.createRadialGradient(cx - 60, cy - 120, 40, cx, cy, 420); sk.addColorStop(0, '#d8d4cc'); sk.addColorStop(.6, '#9a958c'); sk.addColorStop(1, '#3a3632'); g.fillStyle = sk;
      g.beginPath(); g.moveTo(cx, cy - 400); g.bezierCurveTo(cx + 300, cy - 400, cx + 320, cy - 40, cx + 230, cy + 200); g.bezierCurveTo(cx + 160, cy + 400, cx - 160, cy + 400, cx - 230, cy + 200); g.bezierCurveTo(cx - 320, cy - 40, cx - 300, cy - 400, cx, cy - 400); g.fill();
      [-1, 1].forEach(function (k) { var ex = cx + k * 115, ey = cy - 90, eg = g.createRadialGradient(ex, ey, 10, ex, ey, 110); eg.addColorStop(0, '#000'); eg.addColorStop(.55, '#000'); eg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = eg; g.beginPath(); g.ellipse(ex, ey, 100, 120, k * .25, 0, 7); g.fill(); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 25; g.beginPath(); g.arc(ex + k * 6, ey + 8, 9, 0, 7); g.fill(); g.shadowBlur = 0; });
      g.fillStyle = '#4a4540'; g.beginPath(); g.moveTo(cx - 14, cy + 10); g.lineTo(cx, cy + 50); g.lineTo(cx + 14, cy + 10); g.fill();
      var mg = g.createLinearGradient(0, cy + 100, 0, cy + 360); mg.addColorStop(0, '#000'); mg.addColorStop(1, '#200'); g.fillStyle = mg; g.beginPath(); g.moveTo(cx - 210, cy + 130); g.quadraticCurveTo(cx, cy + 90, cx + 210, cy + 130); g.quadraticCurveTo(cx + 90, cy + 400, cx, cy + 380); g.quadraticCurveTo(cx - 90, cy + 400, cx - 210, cy + 130); g.fill();
      g.fillStyle = '#c8c0a8'; for (var i = -7; i <= 7; i++) { var tx = cx + i * 26, ty = cy + 112 + Math.abs(i) * 2.6; g.beginPath(); g.moveTo(tx - 11, ty); g.lineTo(tx + 11, ty); g.lineTo(tx + 2, ty + 34 + rnd() * 16); g.fill(); }
      crack(cx + 140, cy - 300, 4, 220, 'rgba(40,30,25,.6)', 3); crack(cx - 200, cy + 60, 3, 160, 'rgba(40,30,25,.5)', 2.5);
    } else if (kind === 'shadow') {
      var bg2 = g.createRadialGradient(cx, cy, 80, cx, cy, S * .75); bg2.addColorStop(0, '#3a0000'); bg2.addColorStop(1, '#050000'); g.fillStyle = bg2; g.fillRect(0, 0, S, S);
      g.fillStyle = '#000'; g.shadowColor = '#000'; g.shadowBlur = 60; g.beginPath(); g.ellipse(cx, cy - 40, 260, 330, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - 420, S); g.quadraticCurveTo(cx - 300, cy + 220, cx, cy + 230); g.quadraticCurveTo(cx + 300, cy + 220, cx + 420, S); g.fill(); g.shadowBlur = 0;
      [-1, 1].forEach(function (k) { g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 40; g.beginPath(); g.ellipse(cx + k * 100, cy - 110, 46, 22, k * -.35, 0, 7); g.fill(); g.shadowBlur = 0; });
      g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,255,255,.7)'; g.shadowBlur = 30; g.beginPath(); g.moveTo(cx - 200, cy + 30); g.quadraticCurveTo(cx, cy + 230, cx + 200, cy + 30); g.quadraticCurveTo(cx, cy + 120, cx - 200, cy + 30); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = '#000'; g.lineWidth = 6; for (var t = -6; t <= 6; t++) { var x = cx + t * 30; g.beginPath(); g.moveTo(x, cy + 50 + Math.abs(t) * -3); g.lineTo(x, cy + 150 - Math.abs(t) * 13); g.stroke(); }
      g.beginPath(); g.moveTo(cx - 190, cy + 50); g.quadraticCurveTo(cx, cy + 130, cx + 190, cy + 50); g.stroke();
    } else { // cracked doll
      var bg3 = g.createLinearGradient(0, 0, 0, S); bg3.addColorStop(0, '#1a1010'); bg3.addColorStop(1, '#000'); g.fillStyle = bg3; g.fillRect(0, 0, S, S);
      g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(cx, cy - 60, 360, 400, 0, 0, 7); g.fill(); for (var h = 0; h < 30; h++) { g.strokeStyle = 'rgba(80,50,30,.5)'; g.lineWidth = 3; g.beginPath(); var hx = cx - 340 + h * 23; g.moveTo(hx, cy - 300); g.quadraticCurveTo(hx + (rnd() - .5) * 60, cy, hx + (rnd() - .5) * 40, cy + 330); g.stroke(); }
      var pk = g.createRadialGradient(cx - 50, cy - 100, 30, cx, cy, 330); pk.addColorStop(0, '#fbf3ec'); pk.addColorStop(.7, '#e4d4c8'); pk.addColorStop(1, '#a89080'); g.fillStyle = pk; g.beginPath(); g.ellipse(cx, cy, 270, 320, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(220,90,100,.35)'; [-1, 1].forEach(function (k) { g.beginPath(); g.arc(cx + k * 150, cy + 80, 55, 0, 7); g.fill(); });
      [-1, 1].forEach(function (k) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx + k * 105, cy - 40, 62, 72, 0, 0, 7); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 4; for (var l = 0; l < 9; l++) { g.beginPath(); g.moveTo(cx + k * 105 + (l - 4) * 14, cy - 108); g.lineTo(cx + k * 105 + (l - 4) * 18, cy - 136); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.moveTo(cx + k * 105 - 10, cy + 30); g.quadraticCurveTo(cx + k * 105, cy + 160, cx + k * 105 + 6, cy + 210); g.lineTo(cx + k * 105 + 14, cy + 30); g.fill(); });
      g.fillStyle = '#7a0a14'; g.beginPath(); g.moveTo(cx - 90, cy + 150); g.quadraticCurveTo(cx - 10, cy + 200, cx + 110, cy + 130); g.quadraticCurveTo(cx + 20, cy + 230, cx - 90, cy + 150); g.fill();
      crack(cx + 40, cy - 220, 5, 260, '#3a2a20', 4); crack(cx - 120, cy + 40, 3, 180, '#3a2a20', 3);
      g.fillStyle = '#000'; g.beginPath(); g.moveTo(cx + 60, cy - 250); g.lineTo(cx + 130, cy - 190); g.lineTo(cx + 90, cy - 150); g.lineTo(cx + 150, cy - 110); g.lineTo(cx + 40, cy - 160); g.closePath(); g.fill();
    }
    var v = g.createRadialGradient(cx, cy, S * .3, cx, cy, S * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = v; g.fillRect(0, 0, S, S);
    try { grain(g, S, 26); } catch (e) {}
    return c;
  }
  function screech(t0) { var a = audio(); if (!a) return; try { var o = out(a); [880, 1245, 1661].forEach(function (f, i) { var os = a.createOscillator(), gn = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f * .6, t0); os.frequency.exponentialRampToValueAtTime(f * 1.4, t0 + .35); os.frequency.exponentialRampToValueAtTime(f * .5, t0 + 1.8); lfo.frequency.value = 31 + i * 7; lg.gain.value = f * .08; lfo.connect(lg); lg.connect(os.frequency); gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(.16, t0 + .04); gn.gain.exponentialRampToValueAtTime(.001, t0 + 1.9); os.connect(gn); gn.connect(o); os.start(t0); lfo.start(t0); os.stop(t0 + 2); lfo.stop(t0 + 2); }); } catch (e) {} }
  var faceOv = null;
  function imgFace(file, go) { var im = new Image(), done = false; function g() { if (done) return; done = true; if (im.naturalWidth) faceOv = im; go(); } im.onload = g; im.onerror = g; setTimeout(g, 2500); im.src = file.indexOf('data:') === 0 ? file : POP_SRC.replace('monkeypop.jpg', file); }
  function okImg(u) { return typeof u === 'string' && u.length < 700000 && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(u); }
  // a photo the site owner shares onto the screen
  function showImage(src, text, dur, block) {
    if (!document.body) return; css(); [].forEach.call(document.querySelectorAll('[data-gr-img]'), function (n) { n.remove(); });
    var ov = document.createElement('div'); ov.setAttribute('data-gr-troll', '1'); ov.setAttribute('data-gr-img', '1');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:' + (block ? '#000' : 'rgba(0,0,0,.9)') + ';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 0 ' + (text ? '14px' : '0') + ';box-sizing:border-box;transition:opacity .3s;opacity:0';
    var im = document.createElement('img'); im.src = src; im.alt = ''; im.draggable = false;
    // fill the whole screen (scaled up if the photo is small), keeping the photo's shape
    im.style.cssText = 'display:block;flex:1 1 0;min-height:0;width:100%;height:100%;object-fit:contain' + (block ? '' : ';transform:scale(.3) rotate(-8deg);transition:transform .45s cubic-bezier(.2,1.6,.4,1)');
    ov.appendChild(im);
    if (text) { var t = document.createElement('div'); t.textContent = text; t.style.cssText = 'flex:0 0 auto;color:#fff;font:900 clamp(20px,4vw,38px) system-ui,sans-serif;text-align:center;text-shadow:0 3px 10px #000;max-width:90vw'; ov.appendChild(t); }
    var x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'position:absolute;right:18px;top:14px;z-index:1;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#111;font:900 20px system-ui;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.6);display:none';
    ov.appendChild(x);
    var done = false, close = function () { if (done) return; done = true; ov.style.opacity = '0'; setTimeout(function () { ov.remove(); }, 320); };
    x.onclick = close; if (!block) setTimeout(function () { if (!done) x.style.display = 'block'; }, 1500);
    document.documentElement.appendChild(ov); popSnd();
    requestAnimationFrame(function () { ov.style.opacity = '1'; im.style.transform = 'none'; });
    setTimeout(close, dur * 1000); ack('image');
  }
  // the same photo, framed like a Google Images results page for what they "searched".
  // Display only: nothing on it can be typed in or clicked through, and nothing is sent anywhere.
  var GRG_CSS = '.grg,.grg *{box-sizing:border-box;margin:0;padding:0;font-family:arial,sans-serif;line-height:1.3;letter-spacing:normal;text-transform:none;text-align:left;color:inherit}' +
    '.grg{color:#202124}' +
    '.grg .gh{display:flex;align-items:center;gap:28px;padding:20px 20px 0 28px}' +
    '.grg .gl{flex:none;font:400 30px/1 "Product Sans",arial,sans-serif;letter-spacing:-1px;user-select:none}' +
    '.grg .gb{flex:1;max-width:690px;height:46px;border-radius:24px;background:#fff;box-shadow:0 1px 6px rgba(32,33,36,.28);display:flex;align-items:center;gap:10px;padding:0 14px 0 20px}' +
    '.grg .gq{flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.grg .gx{color:#70757a;font-size:22px;padding:0 4px}.grg .gd{width:1px;height:28px;background:#dadce0}' +
    '.grg svg{display:block;flex:none}' +
    '.grg .gr{margin-left:auto;display:flex;align-items:center;gap:18px;flex:none}' +
    '.grg .ga{width:32px;height:32px;border-radius:50%;background:#7b1fa2;color:#fff;font:500 15px/32px arial,sans-serif;text-align:center}' +
    '.grg .gt{display:flex;gap:24px;padding:16px 0 0 152px;font-size:14px;color:#5f6368;border-bottom:1px solid #ebebeb;overflow:hidden;white-space:nowrap}' +
    '.grg .gt span{padding:0 2px 11px;border-bottom:3px solid transparent}.grg .gt .on{color:#1a73e8;border-color:#1a73e8}' +
    '.grg .gc{display:flex;gap:8px;padding:12px 20px 4px 152px;overflow:hidden;white-space:nowrap}' +
    '.grg .gc div{display:flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 4px;border:1px solid #dadce0;border-radius:8px;font-size:14px;flex:none}' +
    '.grg .gc img{width:28px;height:28px;border-radius:6px;object-fit:cover}' +
    '.grg .gm{display:flex;align-items:flex-start}' +
    '.grg .gg{flex:1;min-width:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:18px 12px;padding:14px 20px 40px 152px}' +
    '.grg .gw{height:170px;border-radius:12px;overflow:hidden;background:#f1f3f4}' +
    '.grg .gw img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.grg .sel .gw{outline:3px solid #1a73e8;outline-offset:2px}' +
    '.grg .gs{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:#4d5156;white-space:nowrap;overflow:hidden}' +
    '.grg .gf{width:16px;height:16px;border-radius:50%;color:#fff;font:700 9px/16px arial,sans-serif;text-align:center;flex:none}' +
    '.grg .gn{font-size:14px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.grg .gp{flex:none;width:42%;max-width:640px;position:sticky;top:0;align-self:flex-start;padding:18px 24px;border-left:1px solid #ebebeb;margin-top:14px}' +
    '.grg .gp .gs{margin:0 0 14px;font-size:14px}.grg .gp .gf{width:26px;height:26px;font-size:13px;line-height:26px}' +
    '.grg .gv{background:#f1f3f4;border-radius:12px;overflow:hidden;display:flex;justify-content:center}' +
    '.grg .gv img{display:block;max-width:100%;width:100%;max-height:58vh;object-fit:contain}' +
    '.grg .gp h3{font:400 22px/1.3 arial,sans-serif;margin:16px 0 6px}' +
    '.grg .gp p{font-size:12px;color:#70757a}' +
    '.grg .go{display:inline-block;margin-top:14px;padding:9px 22px;border-radius:20px;background:#1a73e8;color:#fff;font-size:14px}' +
    '@media(max-width:899px){.grg .gp{display:none}.grg .gh{flex-wrap:wrap;gap:12px;padding:10px 12px 0}.grg .gl{order:1;font-size:26px}.grg .gr{order:2}.grg .gb{order:3;flex:1 1 100%;max-width:none;height:44px}' +
    '.grg .gt,.grg .gc{padding-left:14px}.grg .gt{gap:20px;padding-top:12px}.grg .gg{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 8px;padding:12px 12px 40px}' +
    '.grg .gw{height:150px}.grg .big{grid-column:span 2}.grg .big .gw{height:min(62vw,300px)}.grg .big .gw img{object-fit:contain}.grg .sel .gw{outline:0}}';
  function showGoogle(src, q, dur) {
    if (!document.body) return; css(); [].forEach.call(document.querySelectorAll('[data-gr-img]'), function (n) { n.remove(); });
    q = String(q || '').trim() || 'pictures';
    var ov = document.createElement('div'); ov.setAttribute('data-gr-troll', '1'); ov.setAttribute('data-gr-img', '1'); ov.className = 'grg';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#fff;overflow-y:auto;overflow-x:hidden;transition:opacity .25s;opacity:0';
    var st = document.createElement('style'); st.textContent = GRG_CSS; ov.appendChild(st);
    function el(tag, cls, parent, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
    function pic(parent, how) { var im = el('img', '', parent); im.src = src; im.alt = ''; im.draggable = false; if (how) im.style.cssText = how; return im; }
    var ICON = {
      search: '<svg width="22" height="22" viewBox="0 0 24 24"><path fill="#4285f4" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
      mic: '<svg width="22" height="22" viewBox="0 0 24 24"><path fill="#4285f4" d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3z"/><path fill="#34a853" d="M11 18.92V21h2v-2.08A7 7 0 0 0 19 12h-2a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92z"/></svg>',
      lens: '<svg width="22" height="22" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#ea4335" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="#4285f4"/><circle cx="17.5" cy="17.5" r="2" fill="#fbbc05"/></svg>',
      apps: '<svg width="22" height="22" viewBox="0 0 24 24" fill="#5f6368"><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg>'
    };
    // header: wordmark, the "search box" (just text, nothing to type in), apps and the player's initial
    var gh = el('div', 'gh', ov), gl = el('div', 'gl', gh);
    [['G', '#4285f4'], ['o', '#ea4335'], ['o', '#fbbc05'], ['g', '#4285f4'], ['l', '#34a853'], ['e', '#ea4335']].forEach(function (c) { el('span', '', gl, c[0]).style.color = c[1]; });
    var gb = el('div', 'gb', gh); el('div', 'gq', gb, q); el('span', 'gx', gb, '×'); el('span', 'gd', gb);
    ['mic', 'lens', 'search'].forEach(function (k) { el('span', '', gb).innerHTML = ICON[k]; });
    var gr = el('div', 'gr', gh); el('span', '', gr).innerHTML = ICON.apps;
    var who = ''; try { who = String(name() || '').trim(); } catch (e) {} el('div', 'ga', gr, (who.charAt(0) || 'G').toUpperCase());
    var gt = el('div', 'gt', ov); ['All', 'Images', 'Videos', 'Short videos', 'News', 'Shopping', 'Web', 'More'].forEach(function (t) { el('span', t === 'Images' ? 'on' : '', gt, t); });
    var gc = el('div', 'gc', ov); [q + ' meme', 'funny', 'real life', 'cute', 'HD', 'aesthetic', 'reaction', 'original'].forEach(function (t, i) { var c = el('div', '', gc); pic(c, 'object-position:' + (i * 13 % 100) + '% ' + (i * 29 % 100) + '%'); el('span', '', c, t); });
    // results: the photo in every tile, cropped and flipped a little differently each time
    var SITES = [['pinterest.com', '#e60023'], ['reddit.com', '#ff4500'], ['imgur.com', '#1bb76e'], ['tiktok.com', '#111'], ['instagram.com', '#d62976'], ['x.com', '#000'], ['facebook.com', '#1877f2'], ['knowyourmeme.com', '#13133e'], ['tumblr.com', '#36465d'], ['wikimedia.org', '#3366cc'], ['deviantart.com', '#05cc47'], ['flickr.com', '#ff0084']];
    var TITLES = [q, q + ' meme', 'funny ' + q + ' pics', q + ' HD wallpaper', q + ' in real life', 'best ' + q + ' ever', q + ' reaction pic', q + ' (2026)', 'cursed ' + q, q + ' compilation', 'rare ' + q + ' photo', q + ' aesthetic', 'who is ' + q + '?', q + ' explained', q + ' fan art', 'original ' + q + ' picture', q + ' moments', q + ' pfp'];
    var POS = ['50% 50%', '30% 40%', '70% 35%', '50% 20%', '20% 70%', '80% 75%', '40% 60%', '60% 30%'], SC = [1, 1.25, 1.5, 1.15, 1.8, 1.35];
    var gm = el('div', 'gm', ov), gg = el('div', 'gg', gm);
    TITLES.forEach(function (t, i) {
      var s = SITES[i % SITES.length], k = el('div', i === 0 ? 'big sel' : '', gg), w = el('div', 'gw', k);
      pic(w, i === 0 ? '' : 'object-position:' + POS[i % POS.length] + ';transform:scale(' + SC[i % SC.length] + ')' + (i % 4 === 3 ? ' scaleX(-1)' : '') + (i % 5 === 2 ? ';filter:saturate(1.3) contrast(1.05)' : i % 7 === 4 ? ';filter:grayscale(.35)' : ''));
      var gs = el('div', 'gs', k); el('span', 'gf', gs, s[0].charAt(0).toUpperCase()).style.background = s[1]; el('span', '', gs, s[0]);
      el('div', 'gn', k, t);
    });
    // the "opened" result on the right, like clicking the first picture (computers only)
    var gp = el('div', 'gp', gm), ps = el('div', 'gs', gp); el('span', 'gf', ps, 'P').style.background = SITES[0][1]; el('span', '', ps, SITES[0][0]);
    pic(el('div', 'gv', gp)); el('h3', '', gp, q); el('p', '', gp, 'Images may be subject to copyright.'); el('div', 'go', gp, 'Visit');
    var x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'position:fixed;right:18px;top:14px;z-index:2147483647;width:44px;height:44px;border-radius:50%;border:0;background:#202124;color:#fff;font:900 20px system-ui;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.4);display:none';
    ov.appendChild(x);
    var done = false, close = function () { if (done) return; done = true; ov.style.opacity = '0'; setTimeout(function () { ov.remove(); }, 320); };
    x.onclick = close; setTimeout(function () { if (!done) x.style.display = 'block'; }, 1500);
    document.documentElement.appendChild(ov);
    requestAnimationFrame(function () { ov.style.opacity = '1'; });
    setTimeout(close, dur * 1000); ack('image');
  }
  var SCARES = {
    // ---------- season 2 jumpscares: longer build-ups ----------
    calm: function (ov, go) { ov.style.background = 'linear-gradient(160deg,#9ad8e8,#c8b8ff)'; ov.style.cursor = 'default';
      ov.innerHTML = '<div style="text-align:center;color:#2a3a5a;font:300 30px system-ui,sans-serif"><div class="c" style="width:140px;height:140px;border-radius:50%;margin:0 auto 34px;background:rgba(255,255,255,.55);transition:transform 2.8s ease-in-out"></div><div class="t">relax and breathe in…</div><div style="font-size:14px;margin-top:14px;opacity:.6">a 10 second calm break</div></div>';
      var a = audio(); if (a) { [261.6, 329.6, 392].forEach(function (f, i) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.025, a.currentTime + 1.5); g.gain.linearRampToValueAtTime(0, a.currentTime + 6.5); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 6.6); }); }
      var c = ov.querySelector('.c'), t = ov.querySelector('.t'), n = 0, iv = setInterval(function () { n++; c.style.transform = n % 2 ? 'scale(1.5)' : 'scale(1)'; t.textContent = n % 2 ? 'and breathe out…' : 'breathe in…'; }, 2900);
      requestAnimationFrame(function () { c.style.transform = 'scale(1.5)'; }); setTimeout(function () { clearInterval(iv); go(); }, 6600 + Math.random() * 1500); },
    call: function (ov, go) { ov.style.background = 'linear-gradient(#1c2a3a,#0a0f18)'; ov.style.cursor = 'default'; var done = false;
      ov.innerHTML = '<div style="text-align:center;color:#fff;font:400 18px system-ui,sans-serif"><div style="font-size:15px;opacity:.7;letter-spacing:2px">INCOMING CALL</div><div style="width:120px;height:120px;border-radius:50%;background:#3a4a5a;margin:26px auto;display:flex;align-items:center;justify-content:center;font-size:60px;animation:grWob 1s ease-in-out infinite">👤</div><div style="font-size:32px;font-weight:600">Unknown</div><div style="opacity:.6;margin-top:6px">calling you…</div><div style="display:flex;gap:70px;justify-content:center;margin-top:60px"><button class="no" style="width:76px;height:76px;border-radius:50%;border:0;background:#e5484d;font-size:32px;cursor:pointer">📵</button><button class="yes" style="width:76px;height:76px;border-radius:50%;border:0;background:#30a46c;font-size:32px;cursor:pointer;animation:grWob .6s ease-in-out infinite">📞</button></div></div>';
      var a = audio(), ring = setInterval(function () { if (!a) return; [0, .25].forEach(function (off) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = 480; var o2 = a.createOscillator(); o2.frequency.value = 620; g.gain.setValueAtTime(.06, a.currentTime + off); g.gain.setValueAtTime(0, a.currentTime + off + .2); o.connect(g); o2.connect(g); g.connect(a.destination); o.start(a.currentTime + off); o2.start(a.currentTime + off); o.stop(a.currentTime + off + .21); o2.stop(a.currentTime + off + .21); }); }, 1600);
      var fin = function () { if (done) return; done = true; clearInterval(ring); go(); }; ov.querySelector('.yes').onclick = function () { ov.querySelector('.yes').parentNode.parentNode.innerHTML = '<div style="font-size:26px">Connected</div><div style="opacity:.6;margin-top:10px">… hello?</div>'; setTimeout(fin, 1700); }; ov.querySelector('.no').onclick = function () { setTimeout(fin, 300); }; setTimeout(fin, 8000); },
    spot: function (ov, go) { ov.style.background = '#f4efe4'; ov.style.cursor = 'crosshair';
      var pic = function (diff) { var s = '<svg viewBox="0 0 300 220" width="40vw" style="max-width:520px;border:4px solid #333;border-radius:8px;background:#bfe8ff"><rect y="150" width="300" height="70" fill="#7ac45a"/><circle cx="250" cy="45" r="26" fill="' + (diff ? '#ffb03a' : '#ffd23a') + '"/><rect x="60" y="90" width="90" height="70" fill="#d8573a"/><polygon points="50,92 105,50 160,92" fill="#7a3a22"/><rect x="92" y="125" width="26" height="35" fill="#5a2a12"/>' + (diff ? '' : '<rect x="70" y="102" width="20" height="18" fill="#bfe8ff"/>') + '<rect x="122" y="102" width="20" height="18" fill="#bfe8ff"/><circle cx="215" cy="150" r="' + (diff ? 20 : 24) + '" fill="#2f8a2a"/><rect x="211" y="150" width="8" height="25" fill="#6a4a22"/>' + (diff ? '<circle cx="40" cy="40" r="10" fill="#fff"/>' : '') + '</svg>'; return s; };
      ov.innerHTML = '<div style="text-align:center;color:#333;font:700 26px system-ui,sans-serif">🔍 Find the 5 differences<div style="font-size:14px;font-weight:400;opacity:.7;margin:6px 0 18px">look really closely…</div><div style="display:flex;gap:20px;justify-content:center">' + pic(0) + pic(1) + '</div></div>';
      setTimeout(go, 7500 + Math.random() * 2500); },
    countdown: function (ov, go) { ov.style.background = '#000'; var d = document.createElement('div'); d.style.cssText = 'color:#c00;font:900 22vh system-ui,sans-serif;text-shadow:0 0 40px #f00'; ov.appendChild(d); var n = 5, a = audio(); if (a) heartbeat(a.currentTime, 6, true);
      (function tick() { if (n === 0) { go(); return; } d.textContent = n; d.style.transform = 'scale(1.4)'; d.style.transition = 'none'; requestAnimationFrame(function () { d.style.transition = 'transform .8s'; d.style.transform = 'scale(1)'; }); n--; setTimeout(tick, 950 - (5 - n) * 90); })(); },
    tvoff: function (ov, go) { ov.style.background = 'transparent'; ov.style.pointerEvents = 'none'; var el = document.documentElement, old = el.style.transform;
      el.style.transition = 'transform .25s ease-in, filter .25s'; el.style.filter = 'brightness(3)'; el.style.transform = 'scaleY(.005)';
      setTimeout(function () { el.style.transform = 'scale(.002,.005)'; }, 280); setTimeout(function () { ov.style.background = '#000'; ov.style.pointerEvents = 'auto'; el.style.transition = 'none'; el.style.transform = old; el.style.filter = ''; var a = audio(); if (a) drone(a.currentTime, 2.2); }, 620); setTimeout(go, 2600); },
    search: function (ov, go) { ov.style.background = '#000'; ov.style.cursor = 'none'; var mx = innerWidth / 2, my = innerHeight / 2, hx = innerWidth * (.15 + Math.random() * .7), hy = innerHeight * (.2 + Math.random() * .6), done = false, t0 = Date.now();
      var light = document.createElement('div'); light.style.cssText = 'position:absolute;inset:0;pointer-events:none'; ov.appendChild(light); var txt = document.createElement('div'); txt.style.cssText = 'position:absolute;top:8%;width:100%;text-align:center;color:#888;font:italic 22px Georgia,serif;letter-spacing:3px'; ov.appendChild(txt); typeText(txt, 'something is in here with you…', 80);
      var a = audio(); if (a) drone(a.currentTime, 8);
      var mv = function (e) { mx = e.clientX; my = e.clientY; }; ov.addEventListener('mousemove', mv);
      (function f() { if (done) return; light.style.background = 'radial-gradient(circle at ' + mx + 'px ' + my + 'px, rgba(255,240,200,.22) 0, rgba(0,0,0,0) 110px, #000 170px)'; if (Math.hypot(mx - hx, my - hy) < 90 || Date.now() - t0 > 9000) { done = true; go(); return; } requestAnimationFrame(f); })(); },
    pug: function (ov, go) { imgFace('pug.jpg', go); },
    ladydog: function (ov, go) { var im = new Image(), done = false; function g() { if (done) return; done = true; if (im.naturalWidth) faceOv = im; go(); } im.onload = g; im.onerror = g; setTimeout(g, 2500); im.src = POP_SRC.replace('monkeypop.jpg', 'ladydog.jpg'); },
    face: function (ov, go) { go(); },
    static: function (ov, go) { var cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated'; ov.appendChild(cv); var g = cv.getContext('2d'), im = g.createImageData(320, 180), stop = Date.now() + 1500; staticNoise(audio() && audio().currentTime, 1.5, 0.35); (function n() { if (Date.now() > stop) return go(); for (var i = 0; i < im.data.length; i += 4) { var v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); requestAnimationFrame(n); })(); },
    creep: function (ov, go) { ov.style.background = 'rgba(0,0,0,0)'; ov.style.transition = 'background 3s ease-in'; ov.style.pointerEvents = 'none'; requestAnimationFrame(function () { ov.style.background = 'rgba(0,0,0,.95)'; }); var w = document.createElement('div'); w.style.cssText = 'color:#8a0000;font:700 24px Georgia,serif;letter-spacing:4px;text-shadow:0 0 14px #f00'; ov.appendChild(w); setTimeout(function () { typeText(w, "...don't turn around", 90); }, 900); var a = audio(); if (a) { heartbeat(a.currentTime + 0.2, 6, 0.06); drone(a.currentTime, 3.6); } setTimeout(go, 3800); },
    glitch: function (ov, go) { ov.style.background = 'transparent'; ov.style.pointerEvents = 'none'; var b = document.body, steps = 0; var old = b.style.filter; staticNoise(audio() && audio().currentTime, 2.2, 0.15);
      var iv = setInterval(function () { steps++; b.style.filter = 'hue-rotate(' + Math.random() * 360 + 'deg) contrast(' + (1 + Math.random() * 3) + ')' + (Math.random() < 0.3 ? ' invert(1)' : ''); b.style.transform = 'translate(' + (Math.random() - .5) * 40 + 'px,' + (Math.random() - .5) * 20 + 'px) skewX(' + (Math.random() - .5) * 20 + 'deg)'; if (steps === 14) { ov.style.background = '#000'; var t = document.createElement('div'); t.style.cssText = 'color:#ff1a1a;font:900 min(9vw,90px) Impact,sans-serif;letter-spacing:6px;text-align:center;animation:grJit .06s infinite;text-shadow:4px 0 #0ff,-4px 0 #f0f'; t.textContent = 'I SEE YOU, ' + name().toUpperCase(); ov.appendChild(t); } if (steps > 24) { clearInterval(iv); b.style.filter = old; b.style.transform = ''; go(); } }, 90); },
    crash: function (ov, go) { ov.style.background = '#fff'; ov.style.cursor = 'default'; ov.innerHTML = '<div style="font-family:Segoe UI,system-ui,sans-serif;color:#5f6368;max-width:520px;padding:20px"><div style="font-size:64px;margin-bottom:24px">🙁</div><div style="font-size:26px;color:#202124;margin-bottom:12px">Aw, Snap!</div><div style="font-size:15px;margin-bottom:6px">Something went wrong while displaying this webpage.</div><div style="font-size:13px;margin:16px 0">Error code: STATUS_ACCESS_VIOLATION</div><button style="background:#1a73e8;color:#fff;border:none;border-radius:4px;padding:9px 20px;font-size:14px">Reload</button></div>'; setTimeout(go, 2600); },
    hallway: function (ov, go) { var a = audio(); if (a) drone(a.currentTime, 4); var eyes = document.createElement('div'); eyes.style.cssText = 'position:absolute;left:50%;top:48%;transform:translate(-50%,-50%) scale(.2);transition:transform .08s;display:flex;gap:60px'; eyes.innerHTML = '<span style="width:30px;height:16px;border-radius:50%;background:#f00;box-shadow:0 0 30px #f00,0 0 60px #f00"></span><span style="width:30px;height:16px;border-radius:50%;background:#f00;box-shadow:0 0 30px #f00,0 0 60px #f00"></span>'; ov.appendChild(eyes); var sc = [0.25, 0.6, 1.3, 2.6]; sc.forEach(function (s, i) { setTimeout(function () { eyes.style.opacity = 1; eyes.style.transform = 'translate(-50%,-50%) scale(' + s + ')'; if (a) knock(a.currentTime, 1); setTimeout(function () { eyes.style.opacity = 0; }, 260); }, 600 + i * 900); }); setTimeout(go, 600 + sc.length * 900); },
    whisper: function (ov, go) { var a = audio(); if (a) whisperSnd(a.currentTime, 3.4); var t = document.createElement('div'); t.style.cssText = 'color:#ddd;font:italic 400 26px Georgia,serif;letter-spacing:2px;opacity:.85;text-align:center;line-height:2'; ov.appendChild(t); typeText(t, name().toLowerCase() + '... ' + name().toLowerCase() + '...\nlook behind you', 95, function () { setTimeout(go, 500); }); t.style.whiteSpace = 'pre'; },
    knock: function (ov, go) { ov.style.background = 'rgba(0,0,0,.0)'; ov.style.pointerEvents = 'none'; ov.style.transition = 'background .6s'; var a = audio(); if (a) { knock(a.currentTime + 0.3, 3); knock(a.currentTime + 2.2, 3); } setTimeout(function () { ov.style.background = 'rgba(0,0,0,.6)'; }, 2000); setTimeout(go, 4000); },
    blackout: function (ov, go) { var a = audio(); if (a) { drone(a.currentTime, 3); heartbeat(a.currentTime + 0.4, 4, 0.08); } var t = document.createElement('div'); t.style.cssText = 'color:#555;font:600 14px monospace'; t.textContent = 'connection lost'; ov.appendChild(t); setTimeout(function () { t.textContent = ''; }, 1500); setTimeout(go, 3000); }
  };
  var scaring = false;
  function scare(kind, faceFile) {
    if (scaring || !document.body) return; scaring = true; css(); audio();
    var ov = overlay();
    var mon = faceFile && faceFile.indexOf('m:') === 0 ? faceFile.slice(2) : null;
    if (faceFile && !mon) { var pre = new Image(); pre.src = faceFile.indexOf('data:') === 0 ? faceFile : POP_SRC.replace('monkeypop.jpg', faceFile); }
    if (mon === 'any') mon = ['ghoul', 'shadow', 'doll', 'smiler', 'hollow', 'watcher'][Math.floor(Math.random() * 6)];
    var reveal = function () { if (mon) { scaryReveal(ov, monster(mon), function () { scaring = false; }); return; } if (faceFile && !faceOv) imgFace(faceFile, function () { showFace(ov, function () { scaring = false; }); }); else showFace(ov, function () { scaring = false; }); };
    try { SCARES[kind](ov, reveal); } catch (e) { showFace(ov, function () { scaring = false; }); }
  }

  // =============== trolls ===============
  function sty(text) { var s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); return function () { s.remove(); }; }
  function fart() { var a = audio(); if (!a) return; var t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95 + Math.random() * 40, t); o.frequency.linearRampToValueAtTime(55, t + 0.5); var l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 22 + Math.random() * 14; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(f); f.connect(g); g.connect(a.destination); o.start(t); l.start(t); o.stop(t + 0.6); l.stop(t + 0.6); }
  function crashSound() { var a = audio(); if (!a) return; var n = a.createBufferSource(); n.buffer = noiseBuf(a, 0.7, function (u) { return Math.pow(1 - u, 3) * (Math.random() < 0.3 ? 1 : 0.3); }); var f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; var g = a.createGain(); g.gain.value = 1.2; n.connect(f); f.connect(g); g.connect(a.destination); n.start(); }
  function layer() { var c = document.createElement('canvas'); c.setAttribute('data-gr-troll', '1'); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483645;pointer-events:none'; document.documentElement.appendChild(c); return c; }
  function htmlStyle(prop, val) { var el = document.documentElement, old = el.style[prop]; el.style[prop] = val; return function () { el.style[prop] = old; }; }
  function box(html, extra) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483646;background:#fff;color:#111;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.6);font:500 15px Segoe UI,system-ui,sans-serif;padding:22px 26px;min-width:320px;max-width:90vw;text-align:center;' + (extra || ''); d.innerHTML = html; document.documentElement.appendChild(d); return d; }
  var POP_SRC = (function () { try { return new URL('monkeypop.jpg', (document.currentScript && document.currentScript.src) || location.href).href; } catch (e) { return 'monkeypop.jpg'; } })();
  function popSnd() { var a = audio(); if (!a) return; var t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.12); o.frequency.exponentialRampToValueAtTime(300, t + 0.35); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.4); }
  function blocker(f) { return TROLLS._blk(f); }
  function popper(f) { return TROLLS._pop(f); }
  var TROLLS = {
    dogblock: function () { return blocker('dogblock.jpg'); },
    ladyblock: function () { return blocker('ladydog.jpg'); },
    grinpop: function () { return popper('monkeypop.jpg'); },
    ladypop: function () { return popper('ladydog.jpg'); },
    pugpop: function () { return popper('pug.jpg'); },
    pugblock: function () { return blocker('pug.jpg'); },
    _blk: function (file) {
      var src = POP_SRC.replace('monkeypop.jpg', file), d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000 url(' + src + ') center 25%/cover no-repeat;cursor:none;opacity:0;transition:opacity .25s';
      var stop = function (e) { e.preventDefault(); e.stopPropagation(); };
      ['mousedown', 'mouseup', 'click', 'contextmenu', 'wheel', 'touchstart', 'pointerdown'].forEach(function (ev) { d.addEventListener(ev, stop, true); });
      var kb = function (e) { if (!e.__gr) { e.preventDefault(); e.stopImmediatePropagation(); } };
      window.addEventListener('keydown', kb, true); window.addEventListener('keyup', kb, true);
      document.documentElement.appendChild(d); requestAnimationFrame(function () { d.style.opacity = '1'; });
      return function () { d.remove(); window.removeEventListener('keydown', kb, true); window.removeEventListener('keyup', kb, true); };
    },
    _pop: function (file) {
      if (!document.getElementById('grPopCss')) { var st = document.createElement('style'); st.id = 'grPopCss'; st.textContent = '@keyframes grPop{0%{transform:translate(-50%,-50%) scale(0) rotate(-20deg)}60%{transform:translate(-50%,-50%) scale(1.15) rotate(6deg)}80%{transform:translate(-50%,-50%) scale(.95) rotate(-3deg)}100%{transform:translate(-50%,-50%) scale(1) rotate(0)}}@keyframes grWob{0%,100%{transform:translate(-50%,-50%) rotate(-4deg) scale(1)}50%{transform:translate(-50%,-50%) rotate(4deg) scale(1.06)}}'; document.documentElement.appendChild(st); }
      var list = [];
      function pop(big) { var im = document.createElement('img'); im.src = POP_SRC.replace('monkeypop.jpg', file); var h = big ? Math.min(innerHeight * 0.92, innerWidth * 1.6) : 120 + Math.random() * 180; im.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;height:' + h + 'px;border-radius:' + (big ? '24px' : '50%') + ';box-shadow:0 10px 40px rgba(0,0,0,.6);left:' + (big ? 50 : 8 + Math.random() * 84) + 'vw;top:' + (big ? 50 : 8 + Math.random() * 84) + 'vh;transform:translate(-50%,-50%);animation:grPop .35s cubic-bezier(.2,1.6,.4,1) both' + (big ? ',grWob .5s .35s ease-in-out infinite' : '') + (big ? '' : ';aspect-ratio:1;object-fit:cover'); document.documentElement.appendChild(im); list.push(im); popSnd(); return im; }
      pop(true); var iv = setInterval(function () { pop(false); }, 900);
      return function () { clearInterval(iv); list.forEach(function (d) { d.remove(); }); };
    },
    flip: function () { document.documentElement.style.transition = 'transform 1s'; return htmlStyle('transform', 'rotate(180deg)'); },
    mirror: function () { return htmlStyle('transform', 'scaleX(-1)'); },
    spin: function () { css(); return htmlStyle('animation', 'grSpin 3s linear infinite'); },
    shake: function () { css(); return htmlStyle('animation', 'grShake .12s linear infinite'); },
    drunk: function () { css(); var a = htmlStyle('animation', 'grWob 2.4s ease-in-out infinite'), b = htmlStyle('filter', 'blur(1.4px)'); return function () { a(); b(); }; },
    invert: function () { return htmlStyle('filter', 'invert(1) hue-rotate(180deg)'); },
    blur: function () { return htmlStyle('filter', 'blur(5px)'); },
    rainbow: function () { css(); return htmlStyle('animation', 'grHue 2s linear infinite'); },
    tiny: function () { document.documentElement.style.transition = 'transform .8s'; return htmlStyle('transform', 'scale(.3)'); },
    giant: function () { document.documentElement.style.transition = 'transform .8s'; return htmlStyle('transform', 'scale(2.6)'); },
    zoom: function (dur) { document.documentElement.style.transition = 'transform ' + dur + 's linear'; var r = htmlStyle('transform', 'scale(1)'); requestAnimationFrame(function () { document.documentElement.style.transform = 'scale(2.2) rotate(8deg)'; }); return function () { document.documentElement.style.transition = ''; r(); }; },
    comic: function () { return sty('*{font-family:"Comic Sans MS","Comic Sans",cursive !important}'); },
    blink: function () { css(); return htmlStyle('animation', 'grBlink 1.3s infinite'); },
    gravity: function () {
      var els = Array.prototype.slice.call(document.querySelectorAll('button,a,h1,h2,h3,h4,p,img,canvas,input,select,.card,.pc,.tile,span.chip,label')).filter(function (e) { var r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.width < innerWidth * 0.9 && r.bottom > 0 && r.top < innerHeight; }).slice(0, 90);
      var st = els.map(function (e) { var r = e.getBoundingClientRect(); return { e: e, y: 0, vy: -Math.random() * 3, rot: 0, vr: (Math.random() - .5) * 6, bottom: r.bottom, old: e.style.transform, delay: Math.random() * 40 }; }), on = true;
      (function f() { if (!on) return; st.forEach(function (s) { if (s.delay > 0) { s.delay--; return; } s.vy += 0.6; s.y += s.vy; s.rot += s.vr; if (s.bottom + s.y > innerHeight) { s.y = innerHeight - s.bottom; s.vy *= -0.35; s.vr *= 0.6; } s.e.style.transform = 'translateY(' + s.y + 'px) rotate(' + s.rot + 'deg)'; }); requestAnimationFrame(f); })();
      return function () { on = false; st.forEach(function (s) { s.e.style.transform = s.old; }); };
    },
    runaway: function () {
      var off = new Map(), h = function (e) { document.querySelectorAll('button,a,input,select,.tile,.card,.gcard').forEach(function (b) { var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = cx - e.clientX, dy = cy - e.clientY, d = Math.hypot(dx, dy); if (d < 140) { var o = off.get(b) || { x: 0, y: 0, old: b.style.transform }; var bl = r.left - o.x, bt = r.top - o.y; o.x += dx / (d || 1) * 60; o.y += dy / (d || 1) * 60; o.x = Math.max(-bl, Math.min(innerWidth - bl - r.width, o.x)); o.y = Math.max(-bt, Math.min(innerHeight - bt - r.height, o.y)); off.set(b, o); b.style.transition = 'transform .15s'; b.style.transform = 'translate(' + o.x + 'px,' + o.y + 'px)'; } }); };
      addEventListener('mousemove', h, true); return function () { removeEventListener('mousemove', h, true); off.forEach(function (o, b) { b.style.transform = o.old; }); };
    },
    spiders: function () {
      var bugs = [], on = true; for (var i = 0; i < 14; i++) { var d = document.createElement('div'); d.textContent = '🕷️'; d.style.cssText = 'position:fixed;z-index:2147483646;font-size:' + (26 + Math.random() * 26) + 'px;pointer-events:none;left:0;top:0'; document.documentElement.appendChild(d); bugs.push({ d: d, x: Math.random() * innerWidth, y: -40 - Math.random() * 300, a: Math.PI / 2 + (Math.random() - .5), v: 1.5 + Math.random() * 2.5 }); }
      (function f() { if (!on) return; bugs.forEach(function (b) { b.a += (Math.random() - .5) * 0.35; b.x += Math.cos(b.a) * b.v; b.y += Math.sin(b.a) * b.v; if (b.x < 0 || b.x > innerWidth) b.a = Math.PI - b.a; if (b.y > innerHeight + 40) { b.y = -40; } if (b.y < -60) b.a = Math.PI / 2; b.d.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px) rotate(' + (b.a + Math.PI / 2) + 'rad)'; }); requestAnimationFrame(f); })();
      return function () { on = false; bugs.forEach(function (b) { b.d.remove(); }); };
    },
    crack: function () {
      crashSound(); var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); svg.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none';
      var cx = innerWidth * (0.3 + Math.random() * 0.4), cy = innerHeight * (0.3 + Math.random() * 0.4), path = '';
      for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2 + Math.random() * 0.3, x = cx, y = cy; path += 'M' + x + ' ' + y; for (var k = 0; k < 7; k++) { a += (Math.random() - .5) * 0.5; var L = 30 + Math.random() * 90; x += Math.cos(a) * L; y += Math.sin(a) * L; path += 'L' + x + ' ' + y; } }
      for (var r = 30; r < 200; r += 45) { path += 'M' + (cx + r) + ' ' + cy; for (var q = 1; q <= 12; q++) { var aa = q / 12 * Math.PI * 2, rr = r * (0.8 + Math.random() * 0.4); path += 'L' + (cx + Math.cos(aa) * rr) + ' ' + (cy + Math.sin(aa) * rr); } }
      [['rgba(0,0,0,.55)', 3.5], ['rgba(255,255,255,.85)', 1.2]].forEach(function (p) { var e = document.createElementNS(ns, 'path'); e.setAttribute('d', path); e.setAttribute('stroke', p[0]); e.setAttribute('stroke-width', p[1]); e.setAttribute('fill', 'none'); svg.appendChild(e); });
      document.documentElement.appendChild(svg); return function () { svg.remove(); };
    },
    fart: function () { var h = function () { fart(); }; addEventListener('pointerdown', h, true); addEventListener('keydown', h, true); fart(); return function () { removeEventListener('pointerdown', h, true); removeEventListener('keydown', h, true); }; },
    freeze: function () { var ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:2147483646;cursor:wait;background:rgba(255,255,255,.08)'; ov.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); }, true); document.documentElement.appendChild(ov); var t = document.title; document.title = t + ' (Not Responding)'; var f = htmlStyle('filter', 'grayscale(.6) brightness(.85)'); var k = function (e) { e.preventDefault(); e.stopPropagation(); }; addEventListener('keydown', k, true); return function () { ov.remove(); document.title = t; f(); removeEventListener('keydown', k, true); }; },
    loading: function (dur, text) { var d = box('<div style="font-weight:700;font-size:17px;margin-bottom:12px">' + esc(text || 'Deleting homework folder…') + '</div><div style="height:14px;background:#e6e6e6;border-radius:7px;overflow:hidden"><div id="grbar" style="height:100%;width:0;background:#e5484d;transition:width .3s"></div></div><div id="grpct" style="margin-top:8px;font-weight:700">0%</div>'); var p = 0, iv = setInterval(function () { p = Math.min(100, p + Math.random() * 100 / (dur * 2.5)); d.querySelector('#grbar').style.width = p + '%'; d.querySelector('#grpct').textContent = Math.floor(p) + '%'; if (p >= 100) { clearInterval(iv); d.querySelector('#grpct').textContent = 'Done. 100 files deleted… jk 😜'; } }, 400); return function () { clearInterval(iv); d.remove(); }; },
    typeit: function (dur, text) { var phrase = (text || 'conner is the goat').slice(0, 60), ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.7)'; document.documentElement.appendChild(ov); var d = box('<div style="font-weight:800;font-size:18px;margin-bottom:6px">🔒 Verification required</div><div style="margin-bottom:12px">Type <b>' + esc(phrase) + '</b> to keep playing</div><input style="width:100%;font:600 16px system-ui;padding:9px;border:2px solid #ccc;border-radius:8px" autocomplete="off"><div style="color:#c00;font-size:13px;margin-top:6px;min-height:16px"></div>'); var inp = d.querySelector('input'), err = d.querySelector('div:last-child'); setTimeout(function () { inp.focus(); }, 50); var close = function () { ov.remove(); d.remove(); }; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { if (inp.value.trim().toLowerCase() === phrase.toLowerCase()) { close(); ack('typed it'); } else { err.textContent = 'Wrong. Try again.'; inp.select(); } } }, true); return close; },
    ban: function (dur) { var ov = overlay('#111'); ov.style.cursor = 'default'; ov.innerHTML = '<div style="text-align:center;color:#fff;font-family:system-ui"><div style="font-size:70px">⛔</div><div style="font:900 34px system-ui;margin:10px 0;color:#ff4d4d">You have been banned</div><div style="color:#aaa">Reason: being too good at games<br>Ban ends in <b id="grban">' + dur + '</b> seconds</div></div>'; var n = dur, iv = setInterval(function () { n--; var e = ov.querySelector('#grban'); if (e) e.textContent = Math.max(0, n); }, 1000); return function () { clearInterval(iv); ov.innerHTML = '<div style="color:#fff;font:800 40px system-ui">jk 😜</div>'; setTimeout(function () { ov.remove(); }, 1200); }; },
    popups: function () { var list = [], spawn = function () { if (list.length > 28) return; var d = box('<div style="font-weight:700;margin-bottom:12px">' + ['Are you sure?', 'Are you REALLY sure?', 'Error: success', 'Click OK to continue', 'Your computer is too cool', 'Task failed successfully'][Math.floor(Math.random() * 6)] + '</div><button style="background:#1a73e8;color:#fff;border:none;border-radius:6px;padding:8px 22px;font-weight:700;cursor:pointer">OK</button>', 'left:' + (10 + Math.random() * 60) + '%;top:' + (10 + Math.random() * 60) + '%;transform:none;min-width:240px'); list.push(d); d.querySelector('button').onclick = function () { d.remove(); spawn(); spawn(); }; }; spawn(); return function () { list.forEach(function (d) { d.remove(); }); list = []; spawn = function () {}; }; },
    cursors: function () { var cs = [], pos = [], on = true, mx = innerWidth / 2, my = innerHeight / 2; var mv = function (e) { mx = e.clientX; my = e.clientY; }; addEventListener('mousemove', mv, true); for (var i = 0; i < 10; i++) { var d = document.createElement('div'); d.innerHTML = '<svg width="18" height="26" viewBox="0 0 18 26"><path d="M1 1 L1 20 L6 15 L10 24 L13 23 L9 14 L16 14 Z" fill="#fff" stroke="#000" stroke-width="1.5"/></svg>'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none'; document.documentElement.appendChild(d); cs.push(d); pos.push([mx, my, Math.random() * 6.28]); }
      (function f() { if (!on) return; cs.forEach(function (d, i) { var p = pos[i]; p[2] += 0.03 + i * 0.004; var tx = mx + Math.cos(p[2] * (i % 2 ? 1 : -1)) * (40 + i * 18), ty = my + Math.sin(p[2]) * (30 + i * 14); p[0] += (tx - p[0]) * 0.08; p[1] += (ty - p[1]) * 0.08; d.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; }); requestAnimationFrame(f); })();
      return function () { on = false; removeEventListener('mousemove', mv, true); cs.forEach(function (d) { d.remove(); }); }; },
    monkeys: function () { var on = true, list = [], iv = setInterval(function () { var d = document.createElement('div'); d.textContent = ['🐒', '🙈', '🍌', '🐵'][Math.floor(Math.random() * 4)]; d.style.cssText = 'position:fixed;top:-60px;left:' + Math.random() * 100 + 'vw;z-index:2147483646;font-size:' + (30 + Math.random() * 40) + 'px;pointer-events:none;transition:transform ' + (2 + Math.random() * 2) + 's linear'; document.documentElement.appendChild(d); list.push(d); requestAnimationFrame(function () { d.style.transform = 'translateY(' + (innerHeight + 120) + 'px) rotate(' + (Math.random() * 720 - 360) + 'deg)'; }); setTimeout(function () { d.remove(); }, 4200); }, 120); return function () { clearInterval(iv); list.forEach(function (d) { d.remove(); }); }; },
    party: function () { css(); var a = htmlStyle('animation', 'grHue 1s linear infinite'), m = TROLLS.monkeys(); var au = audio(); if (au) [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { var o = au.createOscillator(), g = au.createGain(), t = au.currentTime + i * 0.13; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); g.connect(au.destination); o.start(t); o.stop(t + 0.13); }); return function () { a(); m(); }; },
    knock: function () { var a = audio(); if (a) { knock(a.currentTime + 0.1, 3); knock(a.currentTime + 2.5, 3); } return function () {}; },
    whisper: function () { var a = audio(); if (a) whisperSnd(a.currentTime, 3); var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:8%;transform:translateX(-50%);z-index:2147483646;color:rgba(160,0,0,.85);font:italic 22px Georgia,serif;letter-spacing:3px;pointer-events:none;text-shadow:0 0 10px #f00'; document.documentElement.appendChild(d); typeText(d, name().toLowerCase() + '... i can see you', 110); return function () { d.remove(); }; },
    upside: function () { return sty('body *{transform:rotate(180deg)}'); },
    // ---------- season 2 trolls ----------
    snow: function (dur) { var cv = layer(), g = cv.getContext('2d'), fl = [], pile = new Float32Array(160), on = true, t0 = Date.now();
      (function f() { if (!on) return; var W = cv.width = innerWidth, H = cv.height = innerHeight, cw = W / 160; g.clearRect(0, 0, W, H);
        for (var i = 0; i < 6; i++) fl.push({ x: Math.random() * W, y: -10, v: 40 + Math.random() * 80, r: 2 + Math.random() * 4, w: Math.random() * 6 });
        g.fillStyle = '#fff'; fl = fl.filter(function (p) { p.y += p.v / 60; p.x += Math.sin(p.y / 30 + p.w) * .6; var c = Math.max(0, Math.min(159, Math.floor(p.x / cw))); if (p.y > H - pile[c]) { pile[c] += p.r * .9; return false; } g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); return true; });
        for (var k = 1; k < 159; k++) pile[k] = (pile[k - 1] + pile[k] * 2 + pile[k + 1]) / 4;
        g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(0, H); for (var j = 0; j < 160; j++) g.lineTo(j * cw, H - pile[j]); g.lineTo(W, H); g.fill(); requestAnimationFrame(f); })();
      return function () { on = false; cv.remove(); }; },
    dvd: function () { var d = document.createElement('div'); d.setAttribute('data-gr-troll', '1'); d.textContent = 'TT'; var x = 50, y = 50, vx = 3, vy = 2.4, on = true, cols = ['#ff4a4a', '#ffd23a', '#4ade80', '#5ac8ff', '#c878ff', '#ff8a2a'], ci = 0;
      d.style.cssText = 'position:fixed;z-index:2147483646;width:220px;height:110px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 56px system-ui,sans-serif;color:#111;pointer-events:none;box-shadow:0 6px 30px rgba(0,0,0,.5)'; document.documentElement.appendChild(d);
      (function f() { if (!on) return; x += vx; y += vy; var hit = false; if (x < 0 || x > innerWidth - 220) { vx = -vx; hit = true; } if (y < 0 || y > innerHeight - 110) { vy = -vy; hit = true; } if (hit) ci = (ci + 1) % cols.length; d.style.background = cols[ci]; d.style.left = x + 'px'; d.style.top = y + 'px'; requestAnimationFrame(f); })();
      return function () { on = false; d.remove(); }; },
    fly: function () { var on = true, flies = [], a = audio(), buzz = null;
      if (a) { var o = a.createOscillator(), gn = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 220; lfo.frequency.value = 23; lg.gain.value = 40; lfo.connect(lg); lg.connect(o.frequency); gn.gain.value = .025; o.connect(gn); gn.connect(a.destination); o.start(); lfo.start(); buzz = { o: o, l: lfo, g: gn }; }
      function spawn() { var d = document.createElement('div'); d.setAttribute('data-gr-troll', '1'); d.textContent = '🪰'; d.style.cssText = 'position:fixed;z-index:2147483646;font-size:34px;cursor:crosshair;user-select:none;transition:transform .1s'; var f = { d: d, x: Math.random() * innerWidth, y: Math.random() * innerHeight, tx: 0, ty: 0, t: 0 }; d.onmousedown = d.onpointerdown = function (e) { e.preventDefault(); e.stopPropagation(); d.textContent = '💥'; setTimeout(function () { d.remove(); }, 250); flies.splice(flies.indexOf(f), 1); setTimeout(function () { if (on) { spawn(); spawn(); } }, 900); }; document.documentElement.appendChild(d); flies.push(f); }
      spawn(); (function step() { if (!on) return; flies.forEach(function (f) { if (--f.t <= 0) { f.tx = Math.random() * innerWidth; f.ty = Math.random() * innerHeight; f.t = 20 + Math.random() * 60; } f.x += (f.tx - f.x) * .06 + (Math.random() - .5) * 9; f.y += (f.ty - f.y) * .06 + (Math.random() - .5) * 9; f.d.style.left = f.x + 'px'; f.d.style.top = f.y + 'px'; f.d.style.transform = 'rotate(' + (Math.random() * 40 - 20) + 'deg)'; }); if (buzz && flies[0]) buzz.o.frequency.setTargetAtTime(200 + (flies[0].y / innerHeight) * 80, a.currentTime, .05); requestAnimationFrame(step); })();
      return function () { on = false; flies.forEach(function (f) { f.d.remove(); }); if (buzz) { buzz.g.gain.value = 0; try { buzz.o.stop(); buzz.l.stop(); } catch (e) {} } }; },
    bananify: function () { var changed = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = walker.nextNode())) { if (n.parentNode && /SCRIPT|STYLE|TEXTAREA|INPUT/.test(n.parentNode.nodeName)) continue; if (n.nodeValue.trim().length > 2) list.push(n); }
      var iv = setInterval(function () { for (var k = 0; k < 6; k++) { var t = list[Math.floor(Math.random() * list.length)]; if (!t) return; var words = t.nodeValue.split(/(\s+)/), idx = []; words.forEach(function (w, i) { if (/[A-Za-z]{3,}/.test(w) && w !== 'banana') idx.push(i); }); if (!idx.length) continue; var i = idx[Math.floor(Math.random() * idx.length)]; changed.push([t, t.nodeValue]); words[i] = 'banana'; t.nodeValue = words.join(''); } }, 400);
      return function () { clearInterval(iv); for (var i = changed.length - 1; i >= 0; i--) changed[i][0].nodeValue = changed[i][1]; }; },
    tabspam: function () { var old = document.title, i = 0, msgs = ['(1) New message', '⚠️ VIRUS DETECTED', '(3) Someone liked your post', '🔔 Your mom is calling', '(9) New messages', '🎁 YOU WON!!!', '❗ Look behind you'];
      var iv = setInterval(function () { document.title = i % 2 ? old : msgs[Math.floor(Math.random() * msgs.length)]; i++; }, 700); return function () { clearInterval(iv); document.title = old; }; },
    helper: function () { var d = document.createElement('div'); d.setAttribute('data-gr-troll', '1'); var tips = ['It looks like you are losing. Want help losing faster?', 'Tip: Try being better at the game.', 'Did you know? Blinking is optional.', 'You seem stressed. Have you tried screaming?', 'Fun fact: I will never leave.', 'Want me to close this game for you? Too bad.', 'Pro tip: press Alt+F4 for... no, don\'t.', 'Click me 10 times for a secret!', 'I\'m not annoying, YOU\'RE annoying 😊'], mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, on = true, clicks = 0;
      d.style.cssText = 'position:fixed;z-index:2147483646;display:flex;align-items:flex-end;gap:6px;pointer-events:auto;cursor:pointer;font:600 14px system-ui,sans-serif'; d.innerHTML = '<div style="font-size:54px;line-height:1;animation:grWob 1.2s ease-in-out infinite">🍌</div><div class="b" style="background:#fffbe0;color:#222;border:2px solid #222;border-radius:12px;padding:8px 10px;max-width:230px;box-shadow:3px 3px 0 #222"></div>'; css(); document.documentElement.appendChild(d);
      var b = d.querySelector('.b'), say = function () { b.textContent = tips[Math.floor(Math.random() * tips.length)]; }; say(); var iv = setInterval(say, 3500);
      d.onclick = function (e) { e.stopPropagation(); clicks++; b.textContent = clicks >= 10 ? 'The secret is: I lied. 🍌' : 'Hehe that tickles (' + clicks + '/10)'; };
      var mv = function (e) { mx = e.clientX; my = e.clientY; }; addEventListener('mousemove', mv, true);
      (function f() { if (!on) return; x += (mx + 30 - x) * .05; y += (my + 30 - y) * .05; d.style.left = Math.min(innerWidth - 300, x) + 'px'; d.style.top = Math.min(innerHeight - 100, y) + 'px'; requestAnimationFrame(f); })();
      return function () { on = false; clearInterval(iv); removeEventListener('mousemove', mv, true); d.remove(); }; },
    boomclick: function () { var h = function () { var a = audio(); if (a) { var t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + .9); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + 1); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1); }
        var el = document.documentElement; el.style.transition = 'none'; el.style.transform = 'scale(1.06) rotate(' + (Math.random() * 4 - 2) + 'deg)'; setTimeout(function () { el.style.transition = 'transform .4s'; el.style.transform = ''; }, 90); };
      addEventListener('pointerdown', h, true); return function () { removeEventListener('pointerdown', h, true); document.documentElement.style.transform = ''; }; },
    bsod: function (dur) { var ov = overlay('#0b5cad'); ov.style.cursor = 'none'; ov.style.justifyContent = 'flex-start'; ov.style.alignItems = 'flex-start'; ov.innerHTML = '<div style="color:#fff;font:300 22px Segoe UI,system-ui,sans-serif;padding:10vh 10vw;max-width:900px"><div style="font-size:120px;line-height:1">:(</div><p style="margin:30px 0 20px;font-size:26px">Your computer ran into a problem and needs to restart. We\'re just collecting some error info, and then we\'ll restart for you.</p><p style="font-size:24px"><span class="pc">0</span>% complete</p><p style="margin-top:30px;font-size:14px;opacity:.85">Stop code: TOO_MUCH_GAMING</p></div>';
      var pc = ov.querySelector('.pc'), v = 0, iv = setInterval(function () { v = Math.min(100, v + Math.floor(Math.random() * 9)); pc.textContent = v; if (v >= 100) { clearInterval(iv); pc.parentNode.innerHTML = 'jk 😂 get back to gaming'; setTimeout(function () { ov.remove(); }, 1600); } }, Math.max(150, dur * 1000 / 18)); crashSound();
      return function () { clearInterval(iv); ov.remove(); }; },
    nocursor: function () { return sty('*,*:hover{cursor:none !important}'); },
    lag: function () { var on = true; (function f() { if (!on) return; var t = Date.now() + 120 + Math.random() * 250; while (Date.now() < t) {} setTimeout(f, 300 + Math.random() * 700); })(); return function () { on = false; }; }
  };
  // =============== in-game money (admin can wipe or take it) ===============
  // =============== kindness: confetti, hearts, fireworks + a nice message ===============
  function chime() { var a = audio(); if (!a) return; var t = a.currentTime; [523, 659, 784, 1047].forEach(function (f, i) { var o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.4); o.connect(g).connect(a.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.45); }); }
  function partyRain(emojis, n, dur, rise) {
    var wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483640;pointer-events:none;overflow:hidden'; document.documentElement.appendChild(wrap);
    for (var i = 0; i < n; i++) { var e = document.createElement('div'); e.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      e.style.cssText = 'position:absolute;left:' + (Math.random() * 100) + 'vw;' + (rise ? 'bottom:-40px' : 'top:-40px') + ';font-size:' + (18 + Math.random() * 26) + 'px'; wrap.appendChild(e);
      try { e.animate([{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(' + (rise ? -1 : 1) * (innerHeight + 90) + 'px) rotate(' + ((Math.random() - .5) * 720) + 'deg)', opacity: 1 }], { duration: dur - 600 + Math.random() * 900, delay: Math.random() * 1200, easing: 'linear' }); } catch (x) {} }
    setTimeout(function () { wrap.remove(); }, dur + 1800);
  }
  function fireworksFx() {
    var c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;z-index:2147483640;pointer-events:none'; c.width = innerWidth; c.height = innerHeight; document.documentElement.appendChild(c);
    var g = c.getContext('2d'), parts = [], t0 = performance.now(), cols = ['#ffd23a', '#ff6ab0', '#6ad0ff', '#7CFC00', '#ff7a1a', '#fff'];
    function burst() { var bx = innerWidth * (0.2 + Math.random() * 0.6), by = innerHeight * (0.2 + Math.random() * 0.4), col = cols[Math.floor(Math.random() * cols.length)]; for (var i = 0; i < 42; i++) { var a = Math.random() * 7, v = 1 + Math.random() * 4; parts.push({ x: bx, y: by, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 1.5, c: col, life: 1 }); } }
    var bi = setInterval(burst, 480); burst();
    (function frame(now) { var dt = now - t0; g.clearRect(0, 0, c.width, c.height); for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.life -= 0.012; if (p.life <= 0) { parts.splice(i, 1); continue; } g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.fillRect(p.x, p.y, 3, 3); } g.globalAlpha = 1; if (dt < 4500) requestAnimationFrame(frame); else { clearInterval(bi); c.remove(); } })(t0);
  }
  var CELEB = { confetti: function () { partyRain(['🎉', '🎊', '⭐', '✨', '🌈'], 60, 4500); }, hearts: function () { partyRain(['💖', '💗', '💕', '❤️', '🥰'], 48, 4500, true); }, fireworks: fireworksFx, stars: function () { partyRain(['⭐', '🌟', '✨', '💫'], 52, 4500); } };
  function nice(d) { var kind = CELEB[d.kind] ? d.kind : 'confetti'; if (d.text) showMsg(String(d.text).slice(0, 200), d.big ? 'big' : undefined); try { chime(); } catch (e) {} try { CELEB[kind](); } catch (e) {} ack('💖'); }

  var WALLETS = { casino: { k: 'gs_bal', f: 'casino.html' }, storm: { k: 'si_prof', p: 'coins', f: 'storm.html' }, clicker: { k: 'clickerSave', p: 'n', f: 'clicker.html' }, conner: { k: 'connerClickerSave', p: 'n', f: 'connerclicker.html' }, survivors: { k: 'nsSave', p: 'coins', f: 'survivors.html' }, grin: { k: 'grin_save', p: 'coins', f: 'grin.html' }, ttrun: { k: 'ttrun_save', p: 'coins', f: 'ttrun.html' }, tung2: { k: 'tung2_save', p: 'coins', f: 'tung2.html' }, brawl: { k: 'tb_save', p: 'coins', f: 'tungbrawl.html' } };
  function readWal(w) { try { var v = JSON.parse(localStorage.getItem(w.k)); if (v == null) return null; var n = w.p ? v[w.p] : v; return typeof n === 'number' && isFinite(n) ? n : null; } catch (e) { return null; } }
  function wallet() { var o = {}, any = false; for (var g in WALLETS) { var n = readWal(WALLETS[g]); if (n != null) { o[g] = Math.round(n * 100) / 100; any = true; } } return any ? o : null; }
  var blocked = {}, origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (this === window.localStorage && blocked[k]) return; return origSet.apply(this, arguments); };
  // secret: on a computer logged into the admin panel, type "money" in any game with money to add some to yourself
  (function () { var adm = false; try { adm = !!localStorage.getItem('gr_admin_code'); } catch (e) {} if (!adm || isAdmin) return; var buf = '';
    window.addEventListener('keydown', function (e) { if (!e.key || e.key.length !== 1) return; buf = (buf + e.key.toLowerCase()).slice(-5); if (buf !== 'money') return; buf = '';
      var g = null; for (var k in WALLETS) if (WALLETS[k].f === file) g = k; if (!g) return;
      var cur = readWal(WALLETS[g]); var v = +prompt('🤫 Add how much money to yourself in this game?' + (cur != null ? ' (you have ' + cur + ')' : ''), '10000');
      if (!(v > 0)) return; if (cur == null) { alert('Play this game once first so it has a save.'); return; } money({ g: g, op: 'give', v: v }); }, true); })();
  var ITEMRESET = {
    grin: { k: 'grin_save', f: 'grin.html', r: function (o) { o.own = { grin: 1 }; o.up = {}; o.skin = 'grin'; } },
    tung2: { k: 'tung2_save', f: 'tung2.html', r: function (o) { o.own = { classic: 1 }; o.up = {}; o.skin = 'classic'; } },
    ttrun: { k: 'ttrun_save', f: 'ttrun.html', r: function (o) { o.up = {}; } },
    survivors: { k: 'nsSave', f: 'survivors.html', r: function (o) { o.up = {}; o.chars = { scout: 1 }; o.char = 'scout'; } },
    storm: { k: 'si_prof', f: 'storm.html', r: function (o) { o.owned = ['o0', 'b0', 'b1', 'p0', 'g0', 'w0', 'e0']; o.eq = { outfit: 'o0', backpack: 'b1', pickaxe: 'p0', glider: 'g0', wrap: 'w0', emote: 'e0' }; } },
    clicker: { k: 'clickerSave', f: 'clicker.html', r: function (o) { o.own = {}; } },
    conner: { k: 'connerClickerSave', f: 'connerclicker.html', r: function (o) { o.own = {}; } },
    brawl: { k: 'tb_save', f: 'tungbrawl.html', r: function (o) { o.own = {}; o.cos = {}; o.w = {}; o.allGold = false; } }
  };
  function itemsReset(d) {
    var list = d.g === 'all' ? Object.keys(ITEMRESET) : [d.g], reload = false;
    list.forEach(function (g) { var w = ITEMRESET[g]; if (!w) return;
      try { var raw = JSON.parse(localStorage.getItem(w.k)); if (!raw || typeof raw !== 'object') return; w.r(raw); origSet.call(localStorage, w.k, JSON.stringify(raw)); } catch (e) { return; }
      if (file === w.f) { blocked[w.k] = 1; reload = true; } });
    if (d.text) showMsg(d.text);
    if (reload) setTimeout(function () { location.reload(); }, d.text ? 1600 : 150);
  }
  function money(d) {
    var list = d.g === 'all' ? Object.keys(WALLETS) : [d.g], reload = false, amt = Math.max(0, +d.v || 0);
    list.forEach(function (g) { var w = WALLETS[g]; if (!w) return; var cur = readWal(w); if (cur == null) return;
      var nv = d.op === 'zero' ? 0 : d.op === 'set' ? amt : d.op === 'give' ? Math.min(1e15, cur + amt) : d.op === 'debt' ? -amt : Math.max(0, cur - amt);
      try { var raw = JSON.parse(localStorage.getItem(w.k)); if (w.p) raw[w.p] = nv; else raw = nv; origSet.call(localStorage, w.k, JSON.stringify(raw)); } catch (e) { return; }
      if (file === w.f) { blocked[w.k] = 1; reload = true; } });
    if (d.text) showMsg(d.text);
    beat(); if (reload) setTimeout(function () { location.reload(); }, d.text ? 1600 : 150);
  }

  // =============== in-game trolls: mess with the controls and the clock (work in every game) ===============
  try { var spc = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = function () { try { return spc.apply(this, arguments); } catch (e) {} }; } catch (e) {}
  var IN = { rev: 0, sticky: 0, drop: 0, delay: 0, mirror: 0 }, droppedK = {}, stuck = {}, downEl = null;
  var REV = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft', ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp', KeyA: 'KeyD', KeyD: 'KeyA', KeyW: 'KeyS', KeyS: 'KeyW' };
  var KEYOF = { ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], KeyA: ['a', 65], KeyD: ['d', 68], KeyW: ['w', 87], KeyS: ['s', 83], Space: [' ', 32], KeyJ: ['j', 74], KeyK: ['k', 75], KeyF: ['f', 70] };
  function fakeKey(type, code, e, target) {
    var kk = KEYOF[code], key = kk ? kk[0] : (e ? e.key : code), kc = kk ? kk[1] : (e ? e.keyCode : 0);
    var ev = new KeyboardEvent(type, { key: key, code: code, bubbles: true, cancelable: true, shiftKey: e ? e.shiftKey : false, ctrlKey: e ? e.ctrlKey : false, altKey: e ? e.altKey : false, repeat: e ? e.repeat : false });
    try { Object.defineProperty(ev, 'keyCode', { get: function () { return kc; } }); Object.defineProperty(ev, 'which', { get: function () { return kc; } }); } catch (x) {}
    ev.__gr = 1; (target && target.isConnected ? target : document.activeElement || document.body).dispatchEvent(ev);
  }
  function keyFilter(e) {
    if (e.__gr || !(IN.rev || IN.sticky || IN.drop || IN.delay)) return;
    var tag = e.target && e.target.tagName; if ((tag === 'INPUT' || tag === 'TEXTAREA') && !IN.drop && !IN.delay && !(IN.rev && REV[e.code])) return;
    e.stopImmediatePropagation(); if (!(e.ctrlKey || e.metaKey)) e.preventDefault();
    var code = e.code, down = e.type === 'keydown', t = e.target;
    if (IN.drop) { if (down && !e.repeat && Math.random() < 0.45) { droppedK[code] = 1; return; } if (droppedK[code]) { if (!down) delete droppedK[code]; return; } }
    if (IN.rev && REV[code]) code = REV[code];
    var go = function () { fakeKey(e.type, code, e, t); };
    if (!down && IN.sticky) { clearTimeout(stuck[code]); stuck[code] = setTimeout(go, 900 + Math.random() * 600); return; }
    if (down && stuck[code]) { clearTimeout(stuck[code]); delete stuck[code]; if (e.repeat) return; }
    if (IN.delay) setTimeout(go, 380); else go();
  }
  addEventListener('keydown', keyFilter, true); addEventListener('keyup', keyFilter, true);
  var MT = ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick'], droppedP = 0, fakeCur = null;
  function cloneMouse(e, x, y, target) {
    var o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: e.screenX + (x - e.clientX), screenY: e.screenY + (y - e.clientY), button: e.button, buttons: e.buttons, detail: e.detail, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, movementX: IN.mirror ? -e.movementX : e.movementX, movementY: e.movementY };
    if (window.PointerEvent && e instanceof PointerEvent) { o.pointerId = e.pointerId; o.pointerType = e.pointerType; o.isPrimary = e.isPrimary; o.width = e.width; o.height = e.height; o.pressure = e.pressure; }
    var ev = new e.constructor(e.type, o); ev.__gr = 1; (target && target.isConnected ? target : document.body).dispatchEvent(ev);
  }
  function mouseFilter(e) {
    if (e.__gr || !(IN.mirror || IN.delay || IN.drop)) return;
    var t = e.target; if (t && t.closest && t.closest('[data-gr]')) return;
    var isDown = e.type === 'pointerdown' || e.type === 'mousedown';
    if (IN.drop && isDown && Math.random() < 0.45) { droppedP = 2; e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (IN.drop && droppedP && (e.type === 'pointerup' || e.type === 'mouseup' || e.type === 'click')) { e.stopImmediatePropagation(); e.preventDefault(); if (e.type === 'click' || --droppedP <= 0) droppedP = 0; return; }
    if (!IN.mirror && !IN.delay) return;
    e.stopImmediatePropagation(); if (!/move|down/.test(e.type)) e.preventDefault();
    var x = e.clientX, y = e.clientY;
    if (document.pointerLockElement) t = document.pointerLockElement;
    else if (IN.mirror) { x = innerWidth - 1 - e.clientX; if (fakeCur) fakeCur.style.transform = 'translate(' + x + 'px,' + y + 'px)'; var under = document.elementFromPoint(x, y); t = (e.buttons && downEl && e.type.indexOf('down') < 0) ? downEl : under || t; if (isDown) downEl = t; }
    var go = function () { cloneMouse(e, x, y, t); };
    if (IN.delay) setTimeout(go, 380); else go();
  }
  MT.forEach(function (k) { addEventListener(k, mouseFilter, true); });
  var realNow = performance.now.bind(performance), realRAF = window.requestAnimationFrame.bind(window), warp = { s: 1, b: 0, v: 0 }, warped = false;
  function vnow() { var r = realNow(); return warp.v + (r - warp.b) * warp.s; }
  function setSpeed(s) { if (!warped) { warped = true; warp.b = warp.v = realNow(); performance.now = vnow; window.requestAnimationFrame = function (cb) { return realRAF(function () { cb(vnow()); }); }; } warp.v = vnow(); warp.b = realNow(); warp.s = s; }
  var flag = function (k) { IN[k]++; return function () { IN[k] = Math.max(0, IN[k] - 1); }; };
  var GAME_TROLLS = {
    reverse: function () { return flag('rev'); },
    sticky: function () { return flag('sticky'); },
    dropinput: function () { return flag('drop'); },
    delay: function () { return flag('delay'); },
    slowmo: function () { setSpeed(0.35); return function () { setSpeed(1); }; },
    turbo: function () { setSpeed(2.2); return function () { setSpeed(1); }; },
    timewarp: function () { var on = true; (function f() { if (!on) return; setSpeed([0.25, 0.5, 1, 1.8, 2.5][Math.floor(Math.random() * 5)]); setTimeout(f, 900 + Math.random() * 1500); })(); return function () { on = false; setSpeed(1); }; },
    ghost: function () { var on = true, keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
      (function f() { if (!on) return; var c = keys[Math.floor(Math.random() * keys.length)], tg = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body; fakeKey('keydown', c, null, tg); setTimeout(function () { fakeKey('keyup', c, null, tg); }, 120 + Math.random() * 280); setTimeout(f, 250 + Math.random() * 550); })();
      return function () { on = false; }; },
    mirrormouse: function () { if (!fakeCur) { fakeCur = document.createElement('div'); fakeCur.setAttribute('data-gr', '1'); fakeCur.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:20px solid #fff;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);margin-left:-9px;transform:translate(-50px,-50px)'; document.documentElement.appendChild(fakeCur); }
      var undo = sty('*{cursor:none !important}'), un = flag('mirror'); return function () { un(); undo(); if (!IN.mirror && fakeCur) { fakeCur.remove(); fakeCur = null; } }; },
    flashlight: function () { var d = document.createElement('div'), x = innerWidth / 2, y = innerHeight / 2; d.setAttribute('data-gr', '1'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483645;pointer-events:none';
      var draw = function () { d.style.background = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, transparent 0, transparent 70px, rgba(0,0,0,.97) 140px)'; }, mv = function (e) { x = e.clientX; y = e.clientY; draw(); }; draw();
      addEventListener('mousemove', mv, true); document.documentElement.appendChild(d); return function () { removeEventListener('mousemove', mv, true); d.remove(); }; },
    // the super serious one: everything at once, getting worse every few seconds
    meltdown: function (dur, text) { var on = true, timers = [], stops = [], start = function (k, at) { timers.push(setTimeout(function () { if (!on || !TROLLS[k]) return; try { var s = TROLLS[k](Math.max(3, dur - at), text); if (s) stops.push(s); } catch (e) {} }, at * 1000)); };
      var bar = document.createElement('div'); bar.setAttribute('data-gr', '1'); bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;pointer-events:none;background:#d0001a;color:#fff;font:900 22px system-ui,sans-serif;text-align:center;padding:10px;letter-spacing:.08em;box-shadow:0 0 40px #f00';
      bar.textContent = '⚠ ' + (text || 'SYSTEM MELTDOWN') + ' ⚠'; document.documentElement.appendChild(bar); var bl = setInterval(function () { bar.style.opacity = bar.style.opacity === '0.3' ? '1' : '0.3'; }, 400);
      [['reverse', 0], ['shake', 0], ['dropinput', 2], ['ghost', 3], ['timewarp', 4], ['drunk', 5], ['rainbow', 7], ['cursors', 8], ['spiders', 9], ['mirrormouse', 11], ['crack', 12], ['popups', 14], ['flashlight', 16], ['invert', 18], ['monkeys', 20]].forEach(function (s) { if (s[1] < dur - 2) start(s[0], s[1]); });
      return function () { on = false; timers.forEach(clearTimeout); stops.forEach(function (s) { try { s(); } catch (e) {} }); clearInterval(bl); bar.remove(); setSpeed(1); IN.rev = IN.drop = IN.mirror = IN.sticky = IN.delay = 0; if (fakeCur) { fakeCur.remove(); fakeCur = null; } }; },
  };
  for (var gk in GAME_TROLLS) TROLLS[gk] = GAME_TROLLS[gk];
  // extra trolls from trolls-new.js: it hands them over through GR.addTrolls (never replaces a troll that already exists)
  function addTrolls(o) { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && /^[a-z0-9]+$/i.test(k) && typeof o[k] === 'function' && !TROLLS[k]) TROLLS[k] = o[k]; }
  if (window.GR_EXTRA_TROLLS) addTrolls(window.GR_EXTRA_TROLLS);
  if (window.GR_DIAB_TROLLS) addTrolls(window.GR_DIAB_TROLLS); // the diabolical batch from trolls-diabolical.js
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var active = {};
  function stopAll() {
    for (var k in active) { try { clearTimeout(active[k].t); active[k].stop(); } catch (e) {} delete active[k]; }
    try { document.querySelectorAll('[data-gr-scare],[data-gr-troll]').forEach(function (n) { n.remove(); }); } catch (e) {}
    scaring = false; try { if (window.GRCAP && window.GRCAP.close) window.GRCAP.close(); } catch (e) {}
    try { document.documentElement.style.transform = ''; document.documentElement.style.filter = ''; document.documentElement.style.animation = ''; } catch (e) {}
  }
  function troll(kind, dur, text) {
    if (!document.body) return; if (active[kind]) { clearTimeout(active[kind].t); active[kind].stop(); }
    var stop = function () {}; try { stop = TROLLS[kind](dur, text) || stop; } catch (e) {}
    active[kind] = { stop: stop, t: setTimeout(function () { try { stop(); } catch (e) {} delete active[kind]; }, dur * 1000) };
    ack(kind);
  }

  function showMsg(text, style) {
    var b = document.createElement('div'); b.setAttribute('role', 'alert');
    if (style === 'big') { b.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:30px;cursor:pointer'; var t = document.createElement('div'); t.style.cssText = 'color:#fff;font:900 min(7vw,64px) system-ui,sans-serif;text-align:center;text-shadow:0 4px 0 #000'; t.textContent = text; b.appendChild(t); }
    else { b.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2147483646;background:#ffcc33;color:#1a1300;font:700 16px system-ui,sans-serif;padding:12px 18px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.45);max-width:90vw;cursor:pointer;text-align:center'; b.textContent = '📣 ' + text; }
    b.onclick = function () { b.remove(); }; document.documentElement.appendChild(b); setTimeout(function () { if (b.parentNode) b.remove(); }, style === 'big' ? 6000 : 9000);
  }

  window.GR = { name: name, setName: function (n) { if (!nameAllowed(n)) return false; set('gr_name', String(n).slice(0, 20)); if (FB) beat(); else send(); return true; }, okName: function (n) { return nameAllowed(n); }, clean: cleanName, hasName: function () { var h = get('gr_name'); return !!h && nameAllowed(h); }, id: id, FB: FB, addTrolls: addTrolls, test: { scare: scare, troll: troll, msg: showMsg, img: showImage, list: function () { return { scares: Object.keys(SCARES), trolls: Object.keys(TROLLS) }; } } };
  if (!window.__grtNew) { var grt = document.createElement('script'); grt.src = POP_SRC.replace('monkeypop.jpg', 'trolls-new.js?v=1'); (document.head || document.documentElement).appendChild(grt); }
  if (!window.__grtDiab) { var grd = document.createElement('script'); grd.src = POP_SRC.replace('monkeypop.jpg', 'trolls-diabolical.js?v=1'); (document.head || document.documentElement).appendChild(grd); }
  if (!isAdmin && file !== 'banned.html') setTimeout(function () { if (FB) startFB(); else startPeer(); }, 800);
  // accounts + saved progress
  try { if (!window.TTACC && !/admin\.html/.test(location.pathname)) { var as = document.createElement('script'); as.src = 'account.js?v=5'; (document.head || document.documentElement).appendChild(as); } } catch (e) {}
  // coins for playing (spent in the home page 🛒 Shop)
  try { if (!/(admin|mod|banned|test|index)\.html$/.test(location.pathname) && !/\/$/.test(location.pathname) && !window.__ttCoins) { var cs = document.createElement('script'); cs.src = 'coins.js?v=1'; (document.head || document.documentElement).appendChild(cs); } } catch (e) {}
  // ---------- everyone needs a real name (no "Guest") ----------
  function needName() {
    if (/(admin|mod|banned)\.html/.test(location.pathname)) return;
    var n = get('gr_name'); if (n && nameAllowed(n)) return;
    try { var a = JSON.parse(localStorage.getItem('tt_acct') || 'null'); if (a && a.u) return; } catch (e) {}
    var acc = document.getElementById('ttA'); if (acc && acc.classList.contains('on')) { setTimeout(needName, 1500); return; }
    if (document.getElementById('grNeedName')) return;
    if (!document.body) { setTimeout(needName, 500); return; }
    var d = document.createElement('div'); d.id = 'grNeedName';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif;color:#fff';
    d.innerHTML = '<div style="background:#1b1410;border:2px solid #ffb347;border-radius:18px;width:min(380px,92vw);padding:22px;text-align:center"><div style="font-size:40px">👋</div><h3 style="margin:6px 0 4px;font:900 22px system-ui;color:#ffb347">What should we call you?</h3><div style="color:#c8b498;font-size:13px">This is the name everyone sees on leaderboards and in games.</div>' +
      '<input id="grNN" maxlength="16" autocomplete="off" placeholder="Your name" style="width:100%;box-sizing:border-box;margin:14px 0 6px;background:#0f0b08;border:2px solid #4a3424;border-radius:10px;color:#fff;font:700 18px system-ui;padding:11px;text-align:center;outline:none">' +
      '<div id="grNNe" style="color:#ff8a8a;font-size:13px;min-height:16px"></div><button id="grNNgo" style="width:100%;margin-top:6px;background:#ffb347;color:#2a1500;border:0;border-radius:12px;padding:12px;font:900 17px system-ui;cursor:pointer">Let\'s play</button>' +
      '<div style="margin-top:10px"><button id="grNNacct" style="background:none;border:0;color:#ffb347;text-decoration:underline;cursor:pointer;font-size:13px">or make an account to save your progress</button></div></div>';
    document.body.appendChild(d);
    var inp = d.querySelector('#grNN'), err = d.querySelector('#grNNe');
    d.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') d.querySelector('#grNNgo').click(); }, true);
    d.addEventListener('keyup', function (e) { e.stopPropagation(); }, true);
    d.querySelector('#grNNgo').onclick = function () { var v = String(inp.value || '').trim(); if (v.length < 2) { err.textContent = 'At least 2 letters'; return; } if (/^guest/i.test(v.replace(/[^a-z]/gi, ''))) { err.textContent = 'Pick a real name, not "Guest"'; return; } if (!nameAllowed(v)) { err.textContent = 'That name isn\'t allowed'; return; } set('gr_name', v.slice(0, 20)); if (FB) beat(); else send(); d.remove(); };
    d.querySelector('#grNNacct').onclick = function () { if (window.TTACC) { d.remove(); TTACC.open('up'); setTimeout(needName, 2000); } else location.href = 'index.html'; };
    setTimeout(function () { inp.focus(); }, 50);
  }
  setTimeout(needName, /index\.html$|\/$/.test(location.pathname) ? 2600 : 900);
})();
