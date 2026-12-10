/* Triple T Games · chat room (home page)
   Filtered (slurs block the message, swears get starred), no links, slow mode, admin can delete / mute / clear / turn off. */
(function () {
  'use strict';
  if (window.TTCHAT) return;
  var FB = function () { return window.GR && GR.FB; };
  function fb(path, method, body) { if (!FB()) return Promise.resolve(null); return fetch(FB() + '/' + path + '.json', { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body) }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  var SLURS = ['nigger', 'nigga', 'niger', 'niga', 'nigr', 'kike', 'chink', 'gook', 'wetback', 'beaner', 'spic', 'spick', 'faggot', 'fagot', 'fag', 'tranny', 'kkk', 'retard', 'heil'];
  var SWEARS = ['fuck', 'fuk', 'fck', 'shit', 'sht', 'bitch', 'btch', 'asshole', 'ass', 'bastard', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'penis', 'vagina', 'dildo', 'boner', 'porn', 'sex', 'nude', 'nudes', 'damn', 'crap', 'piss', 'tits', 'boob', 'boobs', 'cum', 'jizz', 'horny', 'rape', 'rapist', 'molest', 'pedo'];
  function norm(w) { return String(w).toLowerCase().replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g').replace(/[^a-z]/g, ''); }
  function collapse(w) { return w.replace(/(.)\1+/g, '$1'); }
  var EXACT = ['niger', 'niga', 'nigr', 'fag', 'kkk', 'spic', 'spick', 'kike', 'gook', 'heil', 'coon'];
  function hasSlur(text) { if (window.GR && GR.okName) { var ws = String(text).split(/\s+/); for (var w = 0; w < ws.length; w++) if (/[lI|1]/.test(ws[w]) && /^(n[l1i|I][gq]{1,2}|f[a@4][gq])/i.test(ws[w])) return true; } var all = norm(text), c = collapse(all); for (var i = 0; i < SLURS.length; i++) { var s = SLURS[i]; if (EXACT.indexOf(s) < 0 ? (all.indexOf(s) >= 0 || c.indexOf(s) >= 0) : String(text).toLowerCase().split(/[^a-z0-9@$!|]+/).some(function (w) { var n = norm(w); return n === s || collapse(n) === s || n === s + 's'; })) return true; } return false; }
  var PREFIX = ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'whore', 'slut', 'dildo', 'pussy', 'penis', 'jizz'];
  function starSwears(text) { return String(text).replace(/[A-Za-z0-9@$!|*]+/g, function (w) { var n = norm(w), c = collapse(n); for (var i = 0; i < SWEARS.length; i++) { var s = SWEARS[i]; if (n === s || c === s || n === s + 's' || n === s + 'ing' || n === s + 'er' || n === s + 'ed' || (PREFIX.indexOf(s) >= 0 && (n.indexOf(s) === 0 || c.indexOf(s) === 0))) return w.charAt(0) + '*'.repeat(Math.max(2, w.length - 1)); } return w; }); }
  var LINK = /(https?:\/\/|www\.|\.(com|net|org|gg|io|co|xyz|ly|me|tv|app|dev)\b|discord|snapchat|insta\b|tiktok\.)/i;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // ---------- state ----------
  var msgs = {}, cfg = { off: false, slow: 3 }, open = false, unread = 0, lastSend = 0, lastText = '', es = null, pollT = 0, seenMax = +(localStorage.getItem('chat_seen') || 0);
  var css = '#ttcB{position:fixed;right:14px;bottom:14px;z-index:99980;background:#5ad0ff;color:#04222e;border:0;border-radius:999px;padding:10px 16px;font:800 15px system-ui;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}#ttcB b{background:#ff3b4a;color:#fff;border-radius:99px;padding:1px 7px;margin-left:6px;font-size:12px}' +
    '#ttcP{position:fixed;right:14px;bottom:66px;z-index:99981;width:min(360px,92vw);height:min(520px,70vh);background:#151018;border:2px solid #5ad0ff;border-radius:16px;display:none;flex-direction:column;font:14px system-ui,sans-serif;color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.6)}#ttcP.on{display:flex}' +
    '#ttcP .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #2a2333;font-weight:900;color:#5ad0ff}#ttcP .hd span{flex:1}#ttcP .hd button{background:none;border:0;color:#aaa;font-size:20px;cursor:pointer}' +
    '#ttcP .ls{flex:1;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}#ttcP .m{line-height:1.35;word-wrap:break-word}#ttcP .m .n{font-weight:800;margin-right:5px}#ttcP .m .t{color:#777;font-size:11px;margin-left:4px}#ttcP .m.mine .n{color:#ffd23a}#ttcP .sys{color:#999;font-style:italic;font-size:12px;text-align:center}' +
    '#ttcP .ft{display:flex;gap:6px;padding:8px;border-top:1px solid #2a2333}#ttcP input{flex:1;min-width:0;background:#0b080d;border:2px solid #2a2333;border-radius:10px;color:#fff;font:15px system-ui;padding:9px 10px;outline:none}#ttcP input:focus{border-color:#5ad0ff}#ttcP .ft button{background:#5ad0ff;color:#04222e;border:0;border-radius:10px;padding:0 14px;font-weight:900;cursor:pointer}' +
    '#ttcP .note{color:#ff8a8a;font-size:12px;padding:0 10px 6px;min-height:14px}';
  var B, P, L, I, N;
  function ui() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    B = document.createElement('button'); B.id = 'ttcB'; B.innerHTML = '💬 Chat';
    P = document.createElement('div'); P.id = 'ttcP';
    P.innerHTML = '<div class="hd"><span>💬 Chat room</span><button title="Close">✕</button></div><div class="ls"></div><div class="note"></div><div class="ft"><input maxlength="200" placeholder="Say something nice…"><button>Send</button></div>';
    document.body.appendChild(B); document.body.appendChild(P);
    L = P.querySelector('.ls'); I = P.querySelector('input'); N = P.querySelector('.note');
    B.onclick = function () { open = !open; P.classList.toggle('on', open); if (open) { unread = 0; badge(); render(); setTimeout(function () { I.focus(); L.scrollTop = L.scrollHeight; }, 30); } };
    P.querySelector('.hd button').onclick = function () { open = false; P.classList.remove('on'); };
    P.querySelector('.ft button').onclick = send;
    I.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') send(); });
    // keep the home page's keyboard shortcuts from firing while typing
    P.addEventListener('keydown', function (e) { e.stopPropagation(); });
  }
  function badge() { B.innerHTML = '💬 Chat' + (unread ? '<b>' + (unread > 9 ? '9+' : unread) + '</b>' : ''); }
  function note(t) { N.textContent = t || ''; if (t) setTimeout(function () { if (N.textContent === t) N.textContent = ''; }, 3500); }
  var COLORS = ['#ff8a8a', '#ffb86a', '#9aff8a', '#8ad8ff', '#c8a0ff', '#ff9ad8', '#7affd0', '#ffe07a'];
  function colorOf(id) { var h = 0; for (var i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) | 0; return COLORS[Math.abs(h) % COLORS.length]; }
  function render() {
    if (!L) return; var keys = Object.keys(msgs).sort(), me = window.GR && GR.id, h = '';
    if (cfg.off) h += '<div class="sys">Chat is turned off right now.</div>';
    else if (!keys.length) h += '<div class="sys">No messages yet. Say hi!</div>';
    keys.slice(-80).forEach(function (k) { var m = msgs[k]; if (!m || !m.m) return; var mine = m.u === me, t = m.t ? new Date(m.t) : null;
      h += '<div class="m' + (mine ? ' mine' : '') + '">' + (m.u === 'admin' ? '<span class="n" style="color:#ff5a5a">🛡️ ADMIN</span>' : '<span class="n" style="color:' + (mine ? '#ffd23a' : colorOf(m.u)) + '">' + (m.a ? '👤' : '') + esc(String(window.GR && GR.clean ? GR.clean(m.n) : m.n).replace(/🛡️|🛡/g, '').replace(/admin/ig, 'adm1n')) + '</span>') + esc(m.m) + (t ? '<span class="t">' + t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '</span>' : '') + '</div>'; });
    var atBottom = L.scrollHeight - L.scrollTop - L.clientHeight < 60; L.innerHTML = h; if (atBottom) L.scrollTop = L.scrollHeight;
    I.disabled = !!cfg.off; I.placeholder = cfg.off ? 'Chat is off' : cfg.acctOnly ? 'Accounts only right now' : 'Say something nice…';
  }
  function ingest(k, v) { if (v == null) { delete msgs[k]; return; } msgs[k] = v; if (!open && v.t && v.t > seenMax && (!window.GR || v.u !== GR.id)) unread++; if (v.t && v.t > seenMax) { seenMax = v.t; try { localStorage.setItem('chat_seen', String(seenMax)); } catch (e) {} } }
  function trim() { var ks = Object.keys(msgs).sort(); while (ks.length > 120) delete msgs[ks.shift()]; }
  function listen() {
    try {
      es = new EventSource(FB() + '/chat/msgs.json');
      var on = function (ev) { var d; try { d = JSON.parse(ev.data); } catch (e) { return; } if (!d) return; var p = d.path || '/', data = d.data;
        if (p === '/') { msgs = {}; var first = true; if (data) for (var k in data) { if (!open && data[k] && data[k].t > seenMax && (!window.GR || data[k].u !== GR.id)) unread++; msgs[k] = data[k]; if (data[k] && data[k].t > seenMax) seenMax = data[k].t; } try { localStorage.setItem('chat_seen', String(seenMax)); } catch (e) {} }
        else { var parts = p.split('/').filter(Boolean); if (parts.length === 1) ingest(parts[0], data); else { var cur = Object.assign({}, msgs[parts[0]] || {}); cur[parts[1]] = data; msgs[parts[0]] = cur; } }
        trim(); badge(); render(); };
      es.addEventListener('put', on); es.addEventListener('patch', on);
      es.onerror = function () { if (es && es.readyState === 2) poll(); };
    } catch (e) { poll(); }
  }
  function poll() { clearInterval(pollT); pollT = setInterval(function () { fb('chat/msgs').then(function (d) { if (!d) { msgs = {}; render(); return; } for (var k in d) if (!msgs[k]) ingest(k, d[k]); for (var j in msgs) if (!d[j]) delete msgs[j]; trim(); badge(); render(); }); }, 3000); }
  async function send() {
    var text = String(I.value || '').replace(/\s+/g, ' ').trim(); if (!text) return;
    if (cfg.off) { note('Chat is off right now'); return; }
    var now = Date.now(), slow = Math.max(1, +cfg.slow || 3) * 1000;
    if (now - lastSend < slow) { note('Slow down! Wait ' + Math.ceil((slow - (now - lastSend)) / 1000) + 's'); return; }
    if (text.toLowerCase() === lastText) { note('You just said that'); return; }
    if (LINK.test(text)) { note('No links or socials in chat'); return; }
    if (hasSlur(text)) { note('That message isn\'t allowed'); I.value = ''; return; }
    if (/(.)\1{9,}/.test(text) || (text.length > 12 && text === text.toUpperCase() && /[A-Z]{12,}/.test(text))) { note('No spamming please'); return; }
    var ns = text.replace(/\s/g, ''), cnt = {}, top = 0; Array.from(ns).forEach(function (ch) { cnt[ch] = (cnt[ch] || 0) + 1; if (cnt[ch] > top) top = cnt[ch]; });
    if ((ns.length >= 12 && top / Array.from(ns).length > .5) || (ns.length >= 10 && Object.keys(cnt).length <= 3)) { note('No spamming please'); return; }
    if (/\b(is|are|r|so|being|ur|you'?re)\s+(so\s+)?(gay|a\s+femboy|femboys?|lesbian|homo)\b|femboy|gay\s+(relationship|couple|lovers?|for)|\bhomo\b|likes?\s+(men|boys|dudes)\b/i.test(text)) { note('Don\'t use that to insult people'); return; }
    var me = window.GR && GR.id;
    var acct = null; try { var a = JSON.parse(localStorage.getItem('tt_acct') || 'null'); acct = a && a.u && !a.pending ? a.u : null; if (a && a.fix) { note('Fix your real name first (refresh the page)'); return; } } catch (e) {}
    if (cfg.acctOnly && !acct) { note('Chat is for accounts only right now. Make one with the button at the top.'); return; }
    var mute = await fb('chat/mute/' + me); if (mute && mute > Date.now()) { note('You\'re muted for ' + Math.ceil((mute - Date.now()) / 60000) + ' more min'); return; }
    lastSend = now; lastText = text.toLowerCase(); I.value = '';
    await fb('chat/msgs', 'POST', { n: String(window.GR ? GR.name() : 'Guest').slice(0, 20), u: me, a: acct, m: starSwears(text).slice(0, 200), t: { '.sv': 'timestamp' } });
    // keep only the newest ~120 messages in the database
    var ks = Object.keys(msgs).sort(); if (ks.length > 110) ks.slice(0, ks.length - 100).forEach(function (k) { fb('chat/msgs/' + k, 'DELETE'); });
  }
  function start() { if (!FB()) { setTimeout(start, 1500); return; } ui(); badge(); fb('chat/cfg').then(function (c) { if (c) cfg = Object.assign(cfg, c); render(); }); setInterval(function () { fb('chat/cfg').then(function (c) { cfg = Object.assign({ off: false, slow: 3 }, c || {}); render(); }); }, 15000); listen(); }
  window.TTCHAT = { hasSlur: hasSlur, star: starSwears };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
