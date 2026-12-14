/* Triple T Games · accounts + saved progress
   Username + PIN. Real name (first name + last initial) is required, encrypted so only the admin panel can read it.
   Every game's save (localStorage) is backed up to the account and restored on any device. */
(function () {
  'use strict';
  if (window.TTACC) return;
  var PUB = {"kty": "RSA", "n": "nsG_aKhsyc5lWe8FJsK7n95KtEY4uPt9EWU2aXVQiXrYttsn29ykgIJURIOXD4q3VFHOQ4UraqUkE58Qbys9eoEhXhVNmaMA2etjLzqsjldGB1THYCH7sJMwj7J8cbtA77dKIvwwLWsBl28bNvaiGQwxgvS5oAH14z-P5xLAc4pDacyFndjPi9A-ISDM1xaF0qBCFNlcN4o1oxDZP3GPxvZm6YD-dKH2xb11s3vf4PFAciY8MwOnxKzGW0vIAA7ANFCbdXZys-GfejDEHeysCRfgxGMib_tJkSzbd7p06LP97vS1woy6V8INAb76Qa6rMKshvXZV_OP72Mcc28zOKQ", "e": "AQAB", "alg": "RSA-OAEP-256"};
  var LS = window.localStorage, FB = function () { return window.GR && GR.FB; };
  var get = function (k, d) { try { var v = LS.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  var put = function (k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function fb(path, method, body) { if (!FB()) return Promise.resolve(null); return fetch(FB() + '/' + path + '.json', { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body), keepalive: method && method !== 'GET' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  var enc = new TextEncoder();
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function b64(b) { var s = '', a = new Uint8Array(b); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function rand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); }
  function pinHash(pin, salt) { return crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 60000, hash: 'SHA-256' }, k, 256); }).then(hex); }
  function seal(text) { return crypto.subtle.importKey('jwk', PUB, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']).then(function (k) { return crypto.subtle.encrypt({ name: 'RSA-OAEP' }, k, enc.encode(text)); }).then(b64); }
  // ---------- which saves get synced ----------
  function tracked(k) { if (!k) return false; if (/^(gr_|adm_|tt_acct|ttacc_)/.test(k) && !/^gr_plays/.test(k)) return false; if (/_mute$|^lb_|^firebase|^debug/i.test(k)) return false; return true; }
  function fbKey(k) { return encodeURIComponent(k).replace(/\./g, '%2E'); }
  function unKey(k) { try { return decodeURIComponent(k); } catch (e) { return k; } }
  function snapshot() { var o = {}; for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (!tracked(k)) continue; var v = LS.getItem(k); if (v != null && v.length < 80000) o[k] = v; } return o; }
  function hasProgress(s) { return Object.keys(s).some(function (k) { return !/^(arc_day|gr_plays)/.test(k); }); }
  // ---------- session ----------
  var me = get('tt_acct', null), last = {}, syncT = 0, cfg = { invite: false };
  function user() { return me && me.u ? me : null; }
  async function verifySession() {
    if (!user() || !FB()) return;
    var a = await fb('acct/' + me.u); if (!a || a.ph !== me.ph) { logout(true); return; }
    cfg = await fb('acctcfg') || cfg;
    if (a.fix) { me.fix = 1; put('tt_acct', me); fixName(a.fix); return; } else if (me.fix) { me.fix = 0; put('tt_acct', me); }
    if (cfg.invite && !a.ok) { me.pending = 1; put('tt_acct', me); return; }
    me.pending = 0; me.disp = a.disp || me.u; put('tt_acct', me);
    if (window.GR && GR.name() !== me.disp) GR.setName(me.disp);
    fb('acct/' + me.u + '/last', 'PUT', { '.sv': 'timestamp' });
    await pullNewer();
    startSync();
  }
  function startSync() { clearInterval(syncT); last = get('ttacc_last', {}) || {}; syncT = setInterval(push, 8000); addEventListener('pagehide', push); document.addEventListener('visibilitychange', function () { if (document.hidden) push(); }); }
  function push() {
    if (!user() || me.pending || me.fix) return; var now = snapshot(), diff = {}, n = 0;
    for (var k in now) if (now[k] !== last[k]) { diff[fbKey(k)] = now[k]; n++; }
    for (var j in last) if (!(j in now)) { diff[fbKey(j)] = null; n++; }
    if (!n) return; last = now; put('ttacc_last', last);
    fb('save/' + me.u + '/d', 'PATCH', diff); fb('save/' + me.u + '/t', 'PUT', { '.sv': 'timestamp' }).then(function (t) { if (t) put('ttacc_t', t); });
  }
  async function pullNewer() {
    try { var ct = await fb('save/' + me.u + '/t'), lt = get('ttacc_t', 0); if (!ct || ct <= lt) return;
      var cloud = await pullAll(), base = get('ttacc_last', null), changed = 0; if (!base) return;
      for (var k in cloud) { var lv = LS.getItem(k); if (cloud[k] !== lv && (lv === base[k] || lv == null)) { LS.setItem(k, cloud[k]); base[k] = cloud[k]; changed++; } }
      put('ttacc_last', base); last = base; put('ttacc_t', ct);
      if (changed && !/index\.html$|\/$/.test(location.pathname)) setTimeout(function () { location.reload(); }, 50); else if (changed) setTimeout(function () { location.reload(); }, 50);
    } catch (e) {} }
  async function pullAll() { var s = await fb('save/' + me.u + '/d'); var out = {}; if (s) for (var k in s) out[unKey(k)] = s[k]; return out; }
  function applyCloud(cloud) { var local = snapshot(); for (var k in local) if (!(k in cloud)) try { LS.removeItem(k); } catch (e) {} for (var c in cloud) try { LS.setItem(c, cloud[c]); } catch (e) {} last = snapshot(); put('ttacc_last', last); }
  async function uploadAll() { var s = snapshot(), d = {}; for (var k in s) d[fbKey(k)] = s[k]; await fb('save/' + me.u, 'PUT', { d: d, t: { '.sv': 'timestamp' } }); last = s; put('ttacc_last', last); }
  function logout(silent) { push(); me = null; try { LS.removeItem('tt_acct'); LS.removeItem('ttacc_last'); } catch (e) {} clearInterval(syncT); if (!silent) location.reload(); }
  // ---------- validation ----------
  function cap(s) { s = String(s || '').trim().toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function loadNames() { if (window.TT_NAMES) return Promise.resolve(); return new Promise(function (res) { var s = document.createElement('script'); s.src = 'names.js?v=1'; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }
  var tries = get('ttacc_tries', { n: 0, until: 0 });
  // ---------- UI ----------
  var css = '#ttA{position:fixed;inset:0;z-index:99996;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;font:15px system-ui,sans-serif;color:#fff}#ttA.on{display:flex}' +
    '#ttA .bx{background:#1b1410;border:2px solid #ffb347;border-radius:18px;width:min(440px,94vw);max-height:92vh;overflow:auto;padding:20px 22px;box-shadow:0 14px 50px rgba(0,0,0,.7)}' +
    '#ttA h3{margin:0 0 4px;font:900 24px system-ui;color:#ffb347}#ttA .sub{color:#c8b498;font-size:13px;margin-bottom:12px}#ttA .x{float:right;background:none;border:0;color:#aaa;font-size:24px;cursor:pointer}' +
    '#ttA .tabs{display:flex;gap:6px;margin:10px 0 14px}#ttA .tabs button{flex:1;background:#2c2018;color:#c8b498;border:0;border-radius:10px;padding:9px;font-weight:800;cursor:pointer}#ttA .tabs button.on{background:#ffb347;color:#2a1500}' +
    '#ttA label{display:block;font-size:12px;font-weight:700;color:#c8b498;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.04em}#ttA label small{text-transform:none;letter-spacing:0;font-weight:400;opacity:.8}' +
    '#ttA input[type=text],#ttA input[type=password]{width:100%;box-sizing:border-box;background:#0f0b08;border:2px solid #4a3424;border-radius:10px;color:#fff;font:600 16px system-ui;padding:10px 12px;outline:none}#ttA input:focus{border-color:#ffb347}' +
    '#ttA .row{display:flex;gap:8px}#ttA .row>div{flex:1}#ttA .go{width:100%;margin-top:16px;background:#ffb347;color:#2a1500;border:0;border-radius:12px;padding:12px;font:900 18px system-ui;cursor:pointer}#ttA .go:disabled{opacity:.5}' +
    '#ttA .err{color:#ff7a7a;font-size:13px;margin-top:10px;min-height:16px}#ttA .ok{color:#7aff9a}#ttA .lnk{background:none;border:0;color:#ffb347;text-decoration:underline;cursor:pointer;font-size:13px;padding:0}#ttA .chk{display:flex;gap:6px;align-items:center;font-size:12px;color:#c8b498;margin-top:6px;text-transform:none;letter-spacing:0;font-weight:400}' +
    '#ttA .card{background:#2c2018;border-radius:12px;padding:12px 14px;margin:10px 0}#ttA .two{display:flex;gap:8px;margin-top:12px}#ttA .two button{flex:1;border:0;border-radius:10px;padding:11px;font-weight:800;cursor:pointer}';
  var M = null, tab = 'in';
  function el() { if (M) return M; var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); M = document.createElement('div'); M.id = 'ttA'; document.body.appendChild(M); M.addEventListener('keydown', function (e) { e.stopPropagation(); }, true); M.addEventListener('mousedown', function (e) { if (e.target === M) close(); }); return M; }
  function close() { if (M) M.classList.remove('on'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, ''); }
  function open(t) {
    el(); if (t) tab = t; M.classList.add('on');
    if (user()) {
      M.innerHTML = '<div class="bx"><button class="x">✕</button><h3>👤 ' + esc(me.disp || me.u) + '</h3><div class="sub">Logged in as <b>' + esc(me.u) + '</b>' + (me.pending ? ' · <span style="color:#ffb347">waiting for approval</span>' : ' · your progress saves automatically') + '</div>' +
        '<div class="card">✅ Coins, skins, upgrades and best scores in every game back up to your account. Log in on any computer to get them back.</div>' +
        '<label>Change display name <small>(what everyone sees)</small></label><input type="text" id="aDisp" maxlength="16" value="' + esc(me.disp || '') + '"><button class="go" id="aSaveDisp">Save name</button><div class="err" id="aErr"></div>' +
        '<div class="two"><button id="aSync" style="background:#2c2018;color:#fff">☁️ Back up now</button><button id="aOut" style="background:#5a2020;color:#fff">Log out</button></div></div>';
      M.querySelector('.x').onclick = close; M.querySelector('#aOut').onclick = function () { logout(); };
      M.querySelector('#aSync').onclick = function () { push(); M.querySelector('#aErr').innerHTML = '<span class="ok">Backed up ✓</span>'; };
      M.querySelector('#aSaveDisp').onclick = async function () { var d = M.querySelector('#aDisp').value.trim(), e = M.querySelector('#aErr'); if (d.length < 2) { e.textContent = 'At least 2 letters'; return; } if (window.GR && GR.okName && !GR.okName(d)) { e.textContent = 'That name isn\'t allowed'; return; } await fb('acct/' + me.u + '/disp', 'PUT', d); me.disp = d; put('tt_acct', me); if (window.GR) GR.setName(d); e.innerHTML = '<span class="ok">Saved ✓</span>'; };
      return;
    }
    var signup = tab === 'up';
    M.innerHTML = '<div class="bx"><button class="x">✕</button><h3>🔐 Save your progress</h3><div class="sub">Make an account to keep your coins, skins and scores on any computer.</div>' +
      '<div class="tabs"><button data-t="in" class="' + (signup ? '' : 'on') + '">Log in</button><button data-t="up" class="' + (signup ? 'on' : '') + '">Make an account</button></div>' +
      (signup ?
        '<div class="row"><div><label>First name</label><input type="text" id="aFirst" maxlength="15" autocomplete="off"></div><div style="flex:0 0 96px"><label>Last initial</label><input type="text" id="aLast" maxlength="1" autocomplete="off" style="text-align:center;text-transform:uppercase"></div></div>' +
        '<label class="chk"><input type="checkbox" id="aOdd"> My first name isn\'t being accepted (it\'ll be checked by hand)</label>' +
        '<div class="sub" style="margin:6px 0 0;font-size:12px">🔒 Your real name is private. It\'s scrambled and only the site owner can see it. Nobody else ever does.</div>' +
        '<label>Username <small>(3-16 letters, numbers, _)</small></label><input type="text" id="aUser" maxlength="16" autocomplete="off">' +
        '<label>Display name <small>(optional · shown on leaderboards instead of your username)</small></label><input type="text" id="aDisp" maxlength="16" autocomplete="off">' +
        '<div class="row"><div><label>PIN <small>(4-6 digits)</small></label><input type="password" id="aPin" maxlength="6" inputmode="numeric"></div><div><label>PIN again</label><input type="password" id="aPin2" maxlength="6" inputmode="numeric"></div></div>' +
        '<button class="go" id="aGo">Make my account</button>'
        :
        '<label>Username</label><input type="text" id="aUser" maxlength="16" autocomplete="off"><label>PIN</label><input type="password" id="aPin" maxlength="6" inputmode="numeric"><button class="go" id="aGo">Log in</button>') +
      '<div class="err" id="aErr"></div>' + (window.GR && !GR.hasName || true ? '<div style="text-align:center;margin-top:8px"><button class="lnk" id="aGuest">or keep playing as a guest</button></div>' : '') + '</div>';
    M.querySelector('.x').onclick = close; M.querySelector('#aGuest').onclick = function () { close(); };
    M.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; open(); }; });
    M.querySelector('#aGo').onclick = signup ? doSignup : doLogin;
    M.querySelectorAll('input').forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') M.querySelector('#aGo').click(); }); });
    setTimeout(function () { var f = M.querySelector('input[type=text]'); if (f) f.focus(); }, 50);
    if (signup) loadNames();
  }
  function err(t) { var e = M.querySelector('#aErr'); if (e) e.innerHTML = t; }
  function busy(on) { var b = M.querySelector('#aGo'); if (b) b.disabled = on; }
  async function doSignup() {
    if (!FB()) { err('Accounts need the online database'); return; }
    var first = cap(M.querySelector('#aFirst').value), li = String(M.querySelector('#aLast').value || '').trim().toUpperCase(), odd = M.querySelector('#aOdd').checked;
    var u = String(M.querySelector('#aUser').value || '').trim().toLowerCase(), d = String(M.querySelector('#aDisp').value || '').trim(), pin = M.querySelector('#aPin').value, pin2 = M.querySelector('#aPin2').value;
    await loadNames();
    if (!/^[A-Za-z]{2,15}$/.test(first)) { err('Type your real first name (letters only)'); return; }
    if (!/^[A-Z]$/.test(li)) { err('Type the first letter of your last name'); return; }
    var known = window.TT_NAMES ? window.TT_NAMES.has(first) : true;
    if (!known && !odd) { err('"' + esc(first) + '" doesn\'t look like a first name. If it really is your name, tick the box above.'); return; }
    if (window.GR && GR.okName && !GR.okName(first)) { err('That name isn\'t allowed'); return; }
    if (!known && first.length < 3) { err('Type your full first name'); return; }
    if (!/^[a-z0-9_]{3,16}$/.test(u)) { err('Username: 3-16 letters, numbers or _'); return; }
    if (window.GR && GR.okName && (!GR.okName(u) || (d && !GR.okName(d)))) { err('That name isn\'t allowed'); return; }
    if (d && d.length < 2) { err('Display name needs at least 2 letters'); return; }
    if (!/^\d{4,6}$/.test(pin)) { err('PIN must be 4-6 numbers'); return; }
    if (pin !== pin2) { err('The two PINs don\'t match'); return; }
    if (/^(\d)\1+$/.test(pin) || pin === '1234' || pin === '123456') { err('That PIN is too easy to guess. Pick another.'); return; }
    busy(true); err('Making your account…');
    if (await fb('acct/' + u)) { busy(false); err('That username is taken'); return; }
    var salt = rand(12), ph = await pinHash(pin, salt), rn = await seal(first + ' ' + li);
    cfg = await fb('acctcfg') || cfg;
    var a = { salt: salt, ph: ph, disp: d || u, rn: rn, rnv: known ? 1 : 0, made: { '.sv': 'timestamp' }, last: { '.sv': 'timestamp' }, ok: cfg.invite ? false : true, gid: window.GR ? GR.id : '' };
    var r = await fb('acct/' + u, 'PUT', a); if (!r) { busy(false); err('Couldn\'t make the account. Try again.'); return; }
    me = { u: u, ph: ph, disp: a.disp, pending: cfg.invite ? 1 : 0 }; put('tt_acct', me);
    if (window.GR) GR.setName(a.disp);
    await uploadAll();
    if (me.pending) { err('<span class="ok">Account made! The site is invite-only right now, so the owner has to approve you first.</span>'); return; }
    err('<span class="ok">Account made! Your progress is now saved ✓</span>'); startSync(); setTimeout(function () { close(); location.reload(); }, 1200);
  }
  async function doLogin() {
    if (!FB()) { err('Accounts need the online database'); return; }
    if (tries.until > Date.now()) { err('Too many wrong PINs. Wait ' + Math.ceil((tries.until - Date.now()) / 1000) + 's.'); return; }
    var u = String(M.querySelector('#aUser').value || '').trim().toLowerCase(), pin = M.querySelector('#aPin').value;
    if (!u || !pin) { err('Type your username and PIN'); return; }
    busy(true); err('Checking…');
    var a = await fb('acct/' + u);
    var ok = a && a.salt && (await pinHash(pin, a.salt)) === a.ph;
    if (!ok) { tries.n++; if (tries.n >= 5) { tries.until = Date.now() + 60000 * Math.min(10, tries.n - 4); } put('ttacc_tries', tries); busy(false); err('Wrong username or PIN'); return; }
    tries = { n: 0, until: 0 }; put('ttacc_tries', tries);
    if (a.fix) { me = { u: u, ph: a.ph, disp: a.disp || u, fix: 1 }; put('tt_acct', me); close(); fixName(a.fix); return; }
    cfg = await fb('acctcfg') || cfg;
    me = { u: u, ph: a.ph, disp: a.disp || u, pending: cfg.invite && !a.ok ? 1 : 0 }; put('tt_acct', me);
    if (me.pending) { busy(false); err('<span class="ok">Logged in, but the site is invite-only right now. The owner needs to approve your account.</span>'); return; }
    if (window.GR) GR.setName(me.disp);
    var cloud = await pullAll(), local = snapshot();
    if (!Object.keys(cloud).length) { await uploadAll(); err('<span class="ok">Logged in! This computer\'s progress is now saved to your account ✓</span>'); setTimeout(function () { close(); location.reload(); }, 1100); return; }
    if (!hasProgress(local) || JSON.stringify(local) === JSON.stringify(cloud)) { applyCloud(cloud); err('<span class="ok">Logged in! Loading your progress…</span>'); setTimeout(function () { location.reload(); }, 700); return; }
    busy(false);
    M.querySelector('.bx').insertAdjacentHTML('beforeend', '<div class="card" id="aPick"><b>This computer already has some progress.</b><div class="sub" style="margin:4px 0 0">Which do you want to keep?</div><div class="two"><button id="aUseCloud" style="background:#ffb347;color:#2a1500">☁️ My account\'s progress<br><small>(recommended)</small></button><button id="aUseLocal" style="background:#2c2018;color:#fff">💻 This computer\'s<br><small>(replaces your account)</small></button></div></div>');
    err('');
    M.querySelector('#aUseCloud').onclick = function () { applyCloud(cloud); location.reload(); };
    M.querySelector('#aUseLocal').onclick = async function () { await uploadAll(); location.reload(); };
  }
  // ---------- admin flagged this account's real name as fake: block until they fix it ----------
  function sha(t) { return crypto.subtle.digest('SHA-256', enc.encode(t)).then(hex); }
  function normRN(f, l) { return cap(f) + ' ' + String(l || '').trim().toUpperCase(); }
  function fixName(badHash) {
    if (document.getElementById('ttFix')) return;
    var go = function () { if (!document.body) { setTimeout(go, 200); return; } el();
      var d = document.createElement('div'); d.id = 'ttFix'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(10,5,5,.97);display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif;color:#fff';
      d.innerHTML = '<div style="background:#1b1410;border:2px solid #ff5a5a;border-radius:18px;width:min(420px,92vw);padding:22px"><h3 style="margin:0 0 6px;font:900 24px system-ui;color:#ff7a7a">🚫 Fix your real name</h3><div style="color:#d8c4b0;font-size:14px;line-height:1.45">The site owner flagged the real name on <b>' + esc(me.u) + '</b> as fake. Put your <b>actual</b> first name and last initial to keep using your account.<br><br>🔒 Only the owner ever sees it. Everyone else still sees your display name.</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px"><input id="fxF" placeholder="First name" maxlength="15" style="flex:1;min-width:0;background:#0f0b08;border:2px solid #4a3424;border-radius:10px;color:#fff;font:600 16px system-ui;padding:10px"><input id="fxL" placeholder="L" maxlength="1" style="width:60px;text-align:center;text-transform:uppercase;background:#0f0b08;border:2px solid #4a3424;border-radius:10px;color:#fff;font:600 16px system-ui;padding:10px"></div>' +
        '<label style="display:flex;gap:6px;align-items:center;font-size:12px;color:#c8b498;margin-top:8px"><input type="checkbox" id="fxOdd"> My first name isn\'t being accepted</label>' +
        '<button id="fxGo" style="width:100%;margin-top:14px;background:#ff7a5a;color:#200;border:0;border-radius:12px;padding:12px;font:900 17px system-ui;cursor:pointer">Save my real name</button><div id="fxErr" style="color:#ff9a9a;font-size:13px;margin-top:10px;min-height:16px"></div>' +
        '<div style="text-align:center;margin-top:6px"><button id="fxOut" style="background:none;border:0;color:#aaa;text-decoration:underline;cursor:pointer;font-size:12px">log out instead</button></div></div>';
      document.body.appendChild(d); d.addEventListener('keydown', function (e) { e.stopPropagation(); }, true);
      d.querySelector('#fxOut').onclick = function () { logout(); };
      d.querySelector('#fxGo').onclick = async function () {
        var f = cap(d.querySelector('#fxF').value), l = String(d.querySelector('#fxL').value || '').trim().toUpperCase(), odd = d.querySelector('#fxOdd').checked, e = d.querySelector('#fxErr');
        await loadNames();
        if (!/^[A-Za-z]{2,15}$/.test(f)) { e.textContent = 'Type your real first name (letters only)'; return; }
        if (!/^[A-Z]$/.test(l)) { e.textContent = 'Type the first letter of your last name'; return; }
        var known = window.TT_NAMES ? window.TT_NAMES.has(f) : true; if (!known && !odd) { e.textContent = '"' + f + '" doesn\'t look like a first name. If it really is, tick the box.'; return; }
        if ((window.GR && GR.okName && !GR.okName(f)) || (!known && f.length < 3)) { e.textContent = 'Type your real, full first name'; return; }
        if (badHash && (await sha('bn:' + normRN(f, l))) === badHash) { e.textContent = 'That\'s the same name that got flagged. Use your real one.'; return; }
        e.textContent = 'Saving…';
        var r = await fb('acct/' + me.u, 'PATCH', { rn: await seal(normRN(f, l)), rnv: known ? 1 : 0, fix: null, fixed: { '.sv': 'timestamp' } });
        if (!r) { e.textContent = 'Couldn\'t save. Try again.'; return; }
        me.fix = 0; put('tt_acct', me); d.remove(); verifySession();
      };
    }; go();
  }
  window.TTACC = { open: open, user: user, logout: logout, push: push };
  // keep the game's name in sync with the account and start backing up
  if (user()) setTimeout(verifySession, 900);
})();
