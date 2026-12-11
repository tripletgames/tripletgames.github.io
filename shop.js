/* Triple T Games · Item Shop (home page skins)
   Spend coins (the shared arc_coins wallet, earned in every game) on looks for the home page:
   backgrounds, title styles, card frames, effects and name badges. The shop sells a new lineup every day
   (same for everyone, picked from the date), with one featured item, one deal and a daily free coin gift.
   Saves: skin_own (owned ids), skin_eq (equipped per slot), skin_gift (daily gift streak), skin_seen, skin_new
   (coins earned in games since your last visit, written by coins.js). All of them back up to accounts. */
(function () {
  'use strict';
  if (window.TTSHOP) return;
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const coins = () => Math.floor(get('arc_coins', 0)) || 0;
  const addCoins = n => set('arc_coins', coins() + n);
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SLOTS = [['bg', 'Backgrounds', '🖼️'], ['title', 'Title styles', '🔤'], ['frame', 'Card frames', '🖼'], ['fx', 'Effects', '✨'], ['tag', 'Name badges', '🏷️']];
  const SLOTN = Object.fromEntries(SLOTS.map(s => [s[0], s[1].replace(/s$/, '')]));
  const RAR = { c: ['Common', '#b8c2cc'], r: ['Rare', '#4aa8ff'], e: ['Epic', '#c07cff'], l: ['Legendary', '#ffb020'] };
  const V = (accent, panel, line, muted, panel2) => ({ accent, panel, line, muted, panel2 });

  // ---------------- catalog ----------------
  const ITEMS = [
    // backgrounds: bg = CSS background, v = theme colors, cv = animated canvas layer
    { id: 'midnight', s: 'bg', n: 'Midnight', r: 'c', p: 150, bg: 'linear-gradient(160deg,#0b1026,#1b2550 60%,#0b1026)', v: V('#7fb2ff', 'rgba(20,30,70,.8)', '#3a4f8f', '#b9c8ef', '#24346a') },
    { id: 'grape', s: 'bg', n: 'Grape Soda', r: 'c', p: 150, bg: 'linear-gradient(160deg,#1a0526,#4a1470 55%,#22073a)', v: V('#d38bff', 'rgba(60,20,90,.8)', '#7a3aa8', '#e2c4f5', '#4a1f6e') },
    { id: 'mint', s: 'bg', n: 'Mint Chip', r: 'c', p: 120, bg: 'linear-gradient(160deg,#04201a,#0d4a3a 55%,#062b22)', v: V('#6effc6', 'rgba(10,60,48,.8)', '#1f8a6a', '#bff3df', '#145e4a') },
    { id: 'cherry', s: 'bg', n: 'Cherry Cola', r: 'c', p: 120, bg: 'linear-gradient(160deg,#1f0306,#5a0d16 55%,#2a0408)', v: V('#ff6b7d', 'rgba(80,12,22,.82)', '#a3283a', '#ffc2ca', '#6e1626') },
    { id: 'blueprint', s: 'bg', n: 'Blueprint', r: 'r', p: 300, bg: 'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(rgba(255,255,255,.14) 1px,transparent 1px) 0 0/120px 120px,linear-gradient(90deg,rgba(255,255,255,.14) 1px,transparent 1px) 0 0/120px 120px,#0d2a52', v: V('#9fd4ff', 'rgba(10,40,80,.85)', '#3d72b0', '#c6e2ff', '#163f75') },
    { id: 'sunset', s: 'bg', n: 'Sunset Strip', r: 'r', p: 350, bg: 'linear-gradient(180deg,#2b0f3a 0%,#7a1f5c 45%,#d9473a 80%,#ff9f45 100%)', v: V('#ffcf5a', 'rgba(60,15,50,.78)', '#a8406a', '#ffd9c2', '#5e1c48') },
    { id: 'candy', s: 'bg', n: 'Candy Stripes', r: 'r', p: 400, bg: 'repeating-linear-gradient(45deg,#3a0f3a 0 28px,#521555 28px 56px)', v: V('#ff8ad8', 'rgba(70,15,70,.85)', '#a8409e', '#ffd0f0', '#5e1a5c') },
    { id: 'ocean', s: 'bg', n: 'Deep Ocean', r: 'r', p: 450, bg: 'linear-gradient(200deg,#014f86,#012a4a,#013a63,#01497c,#012a4a)', an: 'skshift 22s ease-in-out infinite alternate', size: '400% 400%', v: V('#5ad1ff', 'rgba(1,40,70,.82)', '#1f6fa8', '#bfe8ff', '#0c4a78') },
    { id: 'lava', s: 'bg', n: 'Lava Lamp', r: 'e', p: 950, bg: 'radial-gradient(circle at 20% 30%,#ff5a1f 0,transparent 28%),radial-gradient(circle at 80% 70%,#ff2f6e 0,transparent 32%),radial-gradient(circle at 50% 50%,#ffb000 0,transparent 22%),#2a0505', an: 'sklava 16s ease-in-out infinite alternate', size: '200% 200%', v: V('#ffb000', 'rgba(60,8,8,.8)', '#a8301f', '#ffd0b0', '#5a1410') },
    { id: 'stars', s: 'bg', n: 'Starry Night', r: 'e', p: 800, bg: 'radial-gradient(ellipse at 50% 120%,#1b2a5a 0,#050816 60%)', cv: 'stars', v: V('#ffe680', 'rgba(15,20,50,.8)', '#3a4a8a', '#cfd8ff', '#1f2a5a') },
    { id: 'synth', s: 'bg', n: 'Synthwave', r: 'e', p: 900, bg: 'linear-gradient(#0a0018 0%,#2b0a4a 55%,#140024 100%)', cv: 'synth', v: V('#ff4fd8', 'rgba(30,5,50,.82)', '#8a2fb0', '#f5c4ff', '#3e0f66') },
    { id: 'tungwall', s: 'bg', n: 'Tung Wallpaper', r: 'e', p: 1000, bg: 'linear-gradient(rgba(14,8,3,.8),rgba(14,8,3,.8)),url(tt/tung.png) 0 0/46px auto repeat,#1a0f06', v: V('#ffb347', 'rgba(54,32,15,.85)', '#6b4420', '#e3c59a', '#4a2c14') },
    { id: 'aurora', s: 'bg', n: 'Aurora', r: 'l', p: 1800, bg: 'linear-gradient(180deg,#020a14 0%,#06182a 60%,#0a2230 100%)', cv: 'aurora', v: V('#7affc8', 'rgba(5,25,40,.8)', '#1f7a7a', '#c4fff0', '#0f3a48') },
    { id: 'matrix', s: 'bg', n: 'The Matrix', r: 'l', p: 2000, bg: '#000', cv: 'matrix', v: V('#39ff6a', 'rgba(0,20,6,.85)', '#1c8a3a', '#a8ffbf', '#0a3a16') },
    { id: 'goldvault', s: 'bg', n: 'Gold Vault', r: 'l', p: 2200, bg: 'radial-gradient(ellipse at 50% 0%,#6a4e00 0,#2a1d00 45%,#0e0900 100%)', cv: 'glitter', v: V('#ffd23a', 'rgba(50,35,0,.82)', '#a07800', '#ffe9a8', '#4a3500') },

    // title styles: t = CSS for the title, sp = CSS for each letter (letters get --i = their position)
    { id: 'bubble', s: 'title', n: 'Bubblegum', r: 'c', p: 100, t: 'color:#ff8ad8;text-shadow:3px 3px 0 #8a1f6a,6px 6px 0 rgba(0,0,0,.4)' },
    { id: 'comic', s: 'title', n: 'Comic Pop', r: 'c', p: 120, t: 'color:#ffe14a;-webkit-text-stroke:2px #000;text-shadow:4px 4px 0 #000;letter-spacing:1px' },
    { id: 'wobble', s: 'title', n: 'Wobbly', r: 'c', p: 150, t: 'color:#fff', sp: 'display:inline-block;animation:skwob 1.1s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -.13s)' },
    { id: 'ice', s: 'title', n: 'Frozen', r: 'r', p: 300, t: 'color:#e4f9ff;text-shadow:0 0 6px #7fdcff,0 0 18px #3aa0ff,2px 2px 0 #2a6fb0' },
    { id: 'wave', s: 'title', n: 'Ocean Wave', r: 'r', p: 350, t: 'color:#5ad1ff', sp: 'display:inline-block;color:hsl(calc(185 + var(--i) * 9),90%,65%);animation:skwave 1.4s ease-in-out infinite;animation-delay:calc(var(--i) * .09s)' },
    { id: 'neon', s: 'title', n: 'Neon Sign', r: 'r', p: 400, t: 'color:#fff;text-shadow:0 0 4px #fff,0 0 12px #ff2fa0,0 0 26px #ff2fa0,0 0 46px #ff2fa0;animation:skflick 5s infinite' },
    { id: 'bounce', s: 'title', n: 'Bouncy', r: 'r', p: 450, t: 'color:#ffe14a;text-shadow:3px 3px 0 #b05a00', sp: 'display:inline-block;animation:skbounce 1.6s ease-in-out infinite;animation-delay:calc(var(--i) * .07s)' },
    { id: 'fire', s: 'title', n: 'On Fire', r: 'e', p: 800, t: 'background:linear-gradient(0deg,#ff2a00,#ff8a00 40%,#ffe14a 75%,#fff8d0 100%);background-size:100% 160%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:skfire .8s ease-in-out infinite alternate;filter:drop-shadow(0 0 8px rgba(255,90,0,.75))' },
    { id: 'rainbow', s: 'title', n: 'Rainbow Road', r: 'e', p: 900, t: 'background:linear-gradient(90deg,#ff004c,#ffb000,#ffe600,#00e676,#00b0ff,#7c4dff,#ff004c);background-size:200% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:skslide 3s linear infinite' },
    { id: 'gold', s: 'title', n: 'Pure Gold', r: 'l', p: 1600, t: 'background:linear-gradient(110deg,#a8700a 0%,#ffe680 20%,#c8900a 35%,#fff6c0 50%,#c8900a 65%,#ffe680 80%,#a8700a 100%);background-size:250% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:skslide 3.5s linear infinite;filter:drop-shadow(0 3px 0 #5a3a00) drop-shadow(0 0 10px rgba(255,210,60,.5))' },
    { id: 'glitch', s: 'title', n: 'Glitch', r: 'l', p: 1800, t: 'color:#fff;text-shadow:2px 0 #ff00c8,-2px 0 #00fff9;animation:skglitch 2.4s infinite' },

    // card frames: c = CSS for each game cover, a = card sticker (::after), ca = shine on the cover, h = on hover
    { id: 'polaroid', s: 'frame', n: 'Polaroid', r: 'c', p: 100, c: 'border:6px solid #f5f1e6;border-radius:2px;box-shadow:0 6px 14px rgba(0,0,0,.5)' },
    { id: 'tape', s: 'frame', n: 'Taped Up', r: 'c', p: 120, c: 'border:1px solid #666;transform:rotate(-1deg)', a: 'content:"";position:absolute;top:-9px;left:50%;width:58px;height:18px;margin-left:-29px;background:rgba(255,240,180,.72);transform:rotate(-4deg);box-shadow:0 1px 3px rgba(0,0,0,.4);z-index:3;pointer-events:none' },
    { id: 'doodle', s: 'frame', n: 'Doodle', r: 'c', p: 150, c: 'border:3px dashed #fff4e6;border-radius:12px' },
    { id: 'neonpink', s: 'frame', n: 'Neon Pink', r: 'r', p: 300, c: 'border:2px solid #ff4fd8;border-radius:8px;box-shadow:0 0 8px #ff4fd8,0 0 20px rgba(255,79,216,.55)' },
    { id: 'neonblue', s: 'frame', n: 'Electric Blue', r: 'r', p: 300, c: 'border:2px solid #3ae8ff;border-radius:8px;box-shadow:0 0 8px #3ae8ff,0 0 20px rgba(58,232,255,.55)' },
    { id: 'pixel', s: 'frame', n: 'Pixel Art', r: 'r', p: 400, c: 'border:0;border-radius:0;box-shadow:4px 0 0 #fff,-4px 0 0 #fff,0 4px 0 #fff,0 -4px 0 #fff,8px 0 0 #000,-8px 0 0 #000,0 8px 0 #000,0 -8px 0 #000,4px 4px 0 #000,-4px 4px 0 #000,4px -4px 0 #000,-4px -4px 0 #000' },
    { id: 'jelly', s: 'frame', n: 'Jelly Hover', r: 'e', p: 700, c: 'border:3px solid #7affc8;border-radius:18px', h: 'animation:skjelly .55s ease' },
    { id: 'goldframe', s: 'frame', n: 'Golden Frame', r: 'e', p: 900, c: 'border:5px solid #c8900a;border-image:linear-gradient(135deg,#7a5200,#ffe680,#b07d0a,#fff3b0,#7a5200) 1;box-shadow:0 0 0 2px #3a2600,0 6px 16px rgba(0,0,0,.6)' },
    { id: 'rainbowloop', s: 'frame', n: 'Rainbow Loop', r: 'l', p: 1600, c: 'border:4px solid transparent;border-radius:10px;background:linear-gradient(#111,#111) padding-box,conic-gradient(from var(--skA),#ff004c,#ffb000,#ffe600,#00e676,#00b0ff,#7c4dff,#ff004c) border-box;animation:skspin 3s linear infinite' },
    { id: 'holo', s: 'frame', n: 'Holographic', r: 'l', p: 1800, c: 'border:2px solid rgba(200,230,255,.85);border-radius:8px;position:relative;box-shadow:0 0 14px rgba(150,200,255,.35)', ca: 'content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.4) 45%,rgba(120,200,255,.35) 50%,rgba(255,120,220,.35) 55%,transparent 70%);background-size:250% 100%;animation:skholo 3s linear infinite;mix-blend-mode:screen;pointer-events:none' },

    // effects: things floating over the page
    { id: 'snow', s: 'fx', n: 'Snowfall', r: 'c', p: 150, e: '❄️' },
    { id: 'leaves', s: 'fx', n: 'Autumn Leaves', r: 'c', p: 120, e: '🍂' },
    { id: 'bubbles', s: 'fx', n: 'Bubbles', r: 'r', p: 300, e: '🫧' },
    { id: 'hearts', s: 'fx', n: 'Love Mode', r: 'r', p: 350, e: '💖' },
    { id: 'fireflies', s: 'fx', n: 'Fireflies', r: 'r', p: 400, e: '✨' },
    { id: 'sparkle', s: 'fx', n: 'Sparkle Cursor', r: 'e', p: 750, e: '🌟' },
    { id: 'confetti', s: 'fx', n: 'Confetti Party', r: 'e', p: 800, e: '🎉' },
    { id: 'coinrain', s: 'fx', n: 'Coin Rain', r: 'e', p: 900, e: '🪙' },
    { id: 'shooting', s: 'fx', n: 'Shooting Stars', r: 'l', p: 1500, e: '🌠' },
    { id: 'tungrain', s: 'fx', n: 'Tung Rain', r: 'l', p: 2000, img: 'tt/tung.png' },

    // name badges: shown next to your name at the top of the page
    { id: 'b_fire', s: 'tag', n: 'Fire', r: 'c', p: 60, e: '🔥' },
    { id: 'b_cool', s: 'tag', n: 'Too Cool', r: 'c', p: 60, e: '😎' },
    { id: 'b_pizza', s: 'tag', n: 'Pizza', r: 'c', p: 60, e: '🍕' },
    { id: 'b_frog', s: 'tag', n: 'Frog', r: 'c', p: 80, e: '🐸' },
    { id: 'b_robot', s: 'tag', n: 'Robot', r: 'c', p: 100, e: '🤖' },
    { id: 'b_alien', s: 'tag', n: 'Alien', r: 'c', p: 100, e: '👽' },
    { id: 'b_dino', s: 'tag', n: 'Dino', r: 'r', p: 250, e: '🦖' },
    { id: 'b_rainbow', s: 'tag', n: 'Rainbow', r: 'r', p: 250, e: '🌈' },
    { id: 'b_goat', s: 'tag', n: 'The GOAT', r: 'r', p: 300, e: '🐐' },
    { id: 'b_diamond', s: 'tag', n: 'Diamond', r: 'e', p: 600, e: '💎', an: 'skpulse 1.6s ease-in-out infinite' },
    { id: 'b_crown', s: 'tag', n: 'Crown', r: 'e', p: 800, e: '👑', an: 'skpulse 1.6s ease-in-out infinite' },
    { id: 'b_star', s: 'tag', n: 'Superstar', r: 'l', p: 1200, e: '⭐', an: 'skspinY 2.4s linear infinite' }
  ];
  const BY = Object.fromEntries(ITEMS.map(it => [it.id, it]));

  // ---------------- today's shop (same for everyone, picked from the date) ----------------
  function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  const W = { c: 45, r: 32, e: 16, l: 7 };
  function pickW(list, R) { let tot = 0; list.forEach(it => tot += W[it.r]); let x = R() * tot; for (const it of list) { x -= W[it.r]; if (x <= 0) return it; } return list[list.length - 1]; }
  function lineup(key = dayKey()) {
    const R = rng('tt-shop|' + key);
    const big = ITEMS.filter(it => it.r === 'e' || it.r === 'l' || it.s === 'bg' && it.r === 'r');
    const featured = big[Math.floor(R() * big.length)];
    const rest = SLOTS.map(([s]) => pickW(ITEMS.filter(it => it.s === s && it !== featured), R));
    const deal = rest[Math.floor(R() * rest.length)].id;
    return { featured, rest, deal };
  }
  function price(it, L) { return L && L.deal === it.id ? Math.round(it.p * 0.75 / 5) * 5 : it.p; }
  function msToMidnight() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return m - n; }

  // ---------------- saves ----------------
  const owned = () => get('skin_own', {}) || {};
  const eq = () => get('skin_eq', {}) || {};
  function own(id) { const o = owned(); o[id] = 1; set('skin_own', o); }
  function equipId(slot, id) { const e = eq(); if (id) e[slot] = id; else delete e[slot]; set('skin_eq', e); apply(); }

  // ---------------- styles ----------------
  const kf = `
@property --skA{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes skshift{0%{background-position:0% 50%}100%{background-position:100% 50%}}
@keyframes sklava{0%{background-position:0% 0%,100% 100%,50% 50%}50%{background-position:100% 30%,0% 60%,20% 80%}100%{background-position:40% 100%,60% 0%,90% 20%}}
@keyframes skwob{from{transform:rotate(-7deg)}to{transform:rotate(7deg) translateY(-2px)}}
@keyframes skwave{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes skbounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-14px) scale(1.08,.92)}}
@keyframes skflick{0%,18%,22%,25%,53%,57%,100%{opacity:1}20%,24%,55%{opacity:.45}}
@keyframes skfire{from{background-position:0 0}to{background-position:0 100%}}
@keyframes skslide{to{background-position:200% center}}
@keyframes skglitch{0%,88%,100%{transform:none;text-shadow:2px 0 #ff00c8,-2px 0 #00fff9}90%{transform:skewX(-12deg) translateX(-3px);text-shadow:-4px 0 #ff00c8,4px 0 #00fff9}92%{transform:skewX(10deg) translateX(4px);text-shadow:5px 1px #ff00c8,-5px -1px #00fff9}94%{transform:translateX(-2px);clip-path:inset(20% 0 40% 0)}96%{clip-path:none}}
@keyframes skjelly{0%{transform:scale(1)}30%{transform:scale(1.08,.92)}50%{transform:scale(.95,1.05)}70%{transform:scale(1.03,.97)}100%{transform:scale(1)}}
@keyframes skspin{to{--skA:360deg}}
@keyframes skholo{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes skpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
@keyframes skspinY{to{transform:rotateY(360deg)}}
@keyframes skpop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
@keyframes skglow{0%,100%{box-shadow:0 0 0 2px #ffb020,0 0 18px rgba(255,176,32,.35)}50%{box-shadow:0 0 0 2px #ffe08a,0 0 30px rgba(255,176,32,.7)}}
`;
  function itemCSS() {
    let c = '';
    for (const it of ITEMS) {
      if (it.s === 'bg') {
        const pg = `html[data-bg="${it.id}"]`;
        c += `${pg}{--accent:${it.v.accent};--panel:${it.v.panel};--line:${it.v.line};--muted:${it.v.muted};--panel-2:${it.v.panel2}}`;
        c += `${pg} body,.sk-bg-${it.id}{background:${it.bg};${it.size ? 'background-size:' + it.size + ';' : ''}${it.an ? 'animation:' + it.an + ';' : ''}}${pg} body{background-attachment:fixed}`;
        c += `${pg} .chip.on,${pg} .poph,${pg} .catlabel{color:${it.v.accent}}`;
      } else if (it.s === 'title') {
        c += `html[data-title="${it.id}"] h1#logo,.sk-tt-${it.id}{${it.t}}`;
        if (it.sp) c += `html[data-title="${it.id}"] h1#logo .skL,.sk-tt-${it.id} .skL{${it.sp}}`;
      } else if (it.s === 'frame') {
        const pg = `html[data-frame="${it.id}"] .card`, sw = `.sk-fr-${it.id}`;
        c += `${pg} .cover,${sw} .cover{${it.c}}`;
        if (it.a) c += `${pg}::after,${sw}::after{${it.a}}`;
        if (it.ca) c += `${pg} .cover::after,${sw} .cover::after{${it.ca}}`;
        if (it.h) c += `${pg}:hover .cover,${sw}:hover .cover{${it.h}}`;
      } else if (it.s === 'tag' && it.an) {
        c += `.sk-tag-${it.id}{display:inline-block;animation:${it.an}}`;
      }
    }
    return c;
  }
  const ui = `
.wrap{position:relative;z-index:1}
#skBg{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:none}
#skFx{position:fixed;inset:0;width:100%;height:100%;z-index:40;pointer-events:none;display:none}
#skTag{margin-right:5px}
#shopBtn{position:relative;font-weight:700}
#shopBtn .dot{position:absolute;top:-6px;right:-6px;background:#ff3b3b;color:#fff;font:800 10px system-ui;padding:2px 6px;border-radius:999px;border:2px solid #fff4e6;transform:rotate(8deg)}
#skM{position:fixed;inset:0;z-index:9000;background:rgba(5,3,1,.8);display:none;align-items:center;justify-content:center;padding:12px;font-family:'Comic Sans MS','Comic Sans','Fredoka',system-ui,sans-serif;color:#fff4e6}
#skM.on{display:flex}
#skM .bx{background:#1c130c;border:2px solid var(--accent);border-radius:20px;width:min(860px,100%);max-height:92vh;overflow:auto;padding:18px 18px 22px;box-shadow:0 14px 50px rgba(0,0,0,.7);animation:skpop .25s ease}
#skM .hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#skM h2{font-size:26px;margin-right:auto}
#skM .wal{background:#2c1f12;border:2px solid #ffd23a;color:#ffd23a;border-radius:999px;padding:6px 14px;font-weight:800;font-size:16px}
#skM .x{background:none;border:0;color:#bba;font-size:26px;cursor:pointer;line-height:1}
#skM .tabs{display:flex;gap:6px;margin:14px 0 12px}
#skM .tab{background:#2c1f12;border:2px solid #4a3520;color:#e3c59a;border-radius:999px;padding:7px 16px;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}
#skM .tab.on{background:var(--accent);border-color:var(--accent);color:#1a0f06}
#skM .sub{color:#c9b090;font-size:13px;margin:0 0 12px}
#skM .row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px}
#skM .gift{flex:1 1 220px;background:linear-gradient(135deg,#3a2510,#2a1a0c);border:2px dashed #ffd23a;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:12px}
#skM .gift .em{font-size:38px}
#skM .gift b{display:block;font-size:16px}#skM .gift small{color:#c9b090}
#skM .timer{flex:1 1 180px;background:#2a1d10;border:2px solid #4a3520;border-radius:16px;padding:12px 14px;text-align:center}
#skM .timer b{display:block;font-size:22px;color:var(--accent)}#skM .timer small{color:#c9b090}
#skM .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
#skM .it{position:relative;background:#271a0f;border:2px solid #4a3520;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:7px;text-align:center}
#skM .it.feat{grid-column:span 2;grid-row:span 2;animation:skglow 2.4s ease-in-out infinite;border-color:#ffb020}
#skM .it .rb{position:absolute;top:0;left:0;right:0;height:5px;border-radius:14px 14px 0 0}
#skM .it .tg{position:absolute;top:-9px;right:8px;background:#ff3b3b;color:#fff;font:800 11px system-ui;padding:3px 8px;border-radius:999px;transform:rotate(6deg);z-index:2}
#skM .it .tg.f{background:#ffb020;color:#2a1400;left:8px;right:auto;transform:rotate(-6deg)}
#skM .pv{height:96px;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#120b06;position:relative}
#skM .it.feat .pv{height:230px}
#skM .it b{font-size:15px}
#skM .it .meta{font-size:11px;font-weight:700}
#skM .it .btns{display:flex;gap:6px;margin-top:auto}
#skM .it button{flex:1;border:0;border-radius:10px;padding:8px 6px;font:800 13px system-ui;cursor:pointer;background:var(--accent);color:#1a0f06}
#skM .it button.try{flex:0 0 auto;background:#3a2a18;color:#f3dcb8}
#skM .it button:disabled{background:#3a3028;color:#9a8a78;cursor:default}
#skM .it s{opacity:.6;font-weight:600;margin-right:4px}
#skM .sec{font-size:17px;font-weight:700;margin:16px 0 8px;color:var(--accent)}
#skM .lock{display:flex;gap:8px;flex-wrap:wrap}
#skM .lk{background:#271a0f;border:2px solid #4a3520;border-radius:12px;padding:6px 10px 6px 6px;display:flex;align-items:center;gap:8px;cursor:pointer;color:#f3dcb8;font-weight:600;font-size:13px;font-family:inherit}
#skM .lk.on{border-color:var(--accent);background:#3a2a18}
#skM .lk .mini{width:34px;height:34px;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#120b06;font-size:20px}
#skM .none{color:#a08868;font-size:13px;padding:4px 2px}
#skM .how{margin-top:16px;background:#22170d;border-radius:12px;padding:10px 14px;color:#c9b090;font-size:13px;line-height:1.6}
.sk-tt{font:700 30px 'Comic Sans MS','Comic Sans',system-ui,sans-serif;white-space:nowrap}
#skM .it.feat .sk-tt{font-size:46px}
.sk-card{position:relative;width:72%;max-width:150px}
.sk-card .cover{aspect-ratio:16/11;border-radius:3px;overflow:hidden;background:linear-gradient(135deg,#ff5a3c,#ffd23a);border:1px solid #444}
.sk-fxp{font-size:44px}
#skM .it.feat .sk-fxp{font-size:80px}
.sk-tagp{font-size:48px}
#skPrev{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9001;background:#1c130c;border:2px solid var(--accent);border-radius:999px;padding:8px 10px 8px 18px;display:none;align-items:center;gap:10px;font:700 15px 'Comic Sans MS','Comic Sans',system-ui,sans-serif;color:#fff4e6;box-shadow:0 8px 30px rgba(0,0,0,.6);white-space:nowrap}
#skPrev.on{display:flex}
#skPrev button{border:0;border-radius:999px;padding:8px 14px;font:800 14px system-ui;cursor:pointer;background:var(--accent);color:#1a0f06}
#skPrev button.g{background:#3a2a18;color:#f3dcb8}
#skToast{position:fixed;left:50%;top:18px;transform:translate(-50%,-160%);z-index:9002;background:#ffd23a;color:#2a1400;border-radius:14px;padding:10px 18px;font:800 15px 'Comic Sans MS','Comic Sans',system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5);transition:transform .35s;text-align:center;max-width:92vw}
#skToast.on{transform:translate(-50%,0)}
@media (max-width:560px){#skM .it.feat{grid-column:span 2;grid-row:auto}#skM .it.feat .pv{height:150px}#skM h2{font-size:22px}}
@media (prefers-reduced-motion:reduce){html[data-bg] body,h1#logo,h1#logo .skL,.card .cover,.card .cover::after{animation:none!important}}
`;
  const st = document.createElement('style'); st.id = 'skStyle'; st.textContent = kf + itemCSS() + ui;
  (document.head || document.documentElement).appendChild(st);

  // ---------------- applying the looks ----------------
  let preview = null; // { slot, id } while trying something on
  function looks() { const e = eq(); if (preview) e[preview.slot] = preview.id; return e; }
  function apply() {
    const e = looks(), H = document.documentElement;
    ['bg', 'title', 'frame'].forEach(s => { if (e[s] && BY[e[s]]) H.dataset[s] = e[s]; else delete H.dataset[s]; });
    if (!document.body) return;
    const t = document.getElementById('skTag'); if (t) { const it = BY[e.tag]; t.innerHTML = it ? `<span class="sk-tag-${it.id}">${it.e}</span>` : ''; }
    const bgIt = BY[e.bg]; setCanvas('bg', bgIt && bgIt.cv || null);
    setCanvas('fx', e.fx && BY[e.fx] ? e.fx : null);
  }
  function splitTitle() {
    const h = document.getElementById('logo'); if (!h || h.dataset.sk) return; h.dataset.sk = 1;
    const txt = h.textContent; h.textContent = '';
    [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'skL'; s.style.setProperty('--i', i); s.textContent = ch === ' ' ? ' ' : ch; h.appendChild(s); });
  }
  function letters(txt) { return [...txt].map((ch, i) => `<span class="skL" style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join(''); }

  // ---------------- animated layers (one loop for both canvases) ----------------
  const L = { bg: { cv: null, kind: null, P: [], t0: 0 }, fx: { cv: null, kind: null, P: [], t0: 0 } };
  let raf = 0, mouse = { x: -99, y: -99, moved: 0 };
  const rnd = (a, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const tungImg = new Image(); let tungOk = false; tungImg.onload = () => tungOk = true;
  function setCanvas(which, kind) {
    const l = L[which]; if (!l.cv) { l.cv = document.getElementById(which === 'bg' ? 'skBg' : 'skFx'); if (!l.cv) return; }
    if (REDUCE && which === 'fx') kind = null;
    if (l.kind === kind) return;
    l.kind = kind; l.P = []; l.t0 = performance.now(); l.cv.style.display = kind ? 'block' : 'none';
    if (kind === 'tungrain' && !tungImg.src) tungImg.src = 'tt/tung.png';
    resize(); if (kind && !raf) raf = requestAnimationFrame(loop);
  }
  function resize() {
    for (const k in L) { const c = L[k].cv; if (!c) continue; const d = Math.min(devicePixelRatio || 1, k === 'fx' ? 1.5 : 1.25); c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); c._d = d; L[k].P = []; L[k].seeded = 0; }
    if ((L.bg.kind || L.fx.kind) && !raf) raf = requestAnimationFrame(loop);
  }
  addEventListener('resize', () => { clearTimeout(resize._t); resize._t = setTimeout(resize, 150); });
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = performance.now(); }, { passive: true });

  const FX = {
    snow: { n: 80, make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : -8, r: rnd(1, 3.4), v: rnd(.4, 1.3), ph: rnd(7) }), step: (p, t) => { p.y += p.v; p.x += Math.sin(t / 900 + p.ph) * .5; }, draw: (g, p) => { g.globalAlpha = .85; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } },
    leaves: { n: 22, emo: ['🍂', '🍁', '🍃'], make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : -30, z: rnd(16, 26), v: rnd(.6, 1.4), ph: rnd(7), a: rnd(7), va: rnd(-.03, .03), e: rnd(3) | 0 }), step: (p, t) => { p.y += p.v; p.x += Math.sin(t / 1100 + p.ph) * 1.1; p.a += p.va; } },
    bubbles: { n: 34, make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : h + 20, r: rnd(5, 20), v: rnd(.4, 1.2), ph: rnd(7) }), step: (p, t) => { p.y -= p.v; p.x += Math.sin(t / 800 + p.ph) * .6; }, dead: (p) => p.y < -30, draw: (g, p) => { g.globalAlpha = .55; g.strokeStyle = '#bfefff'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); g.globalAlpha = .5; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .2, 0, 7); g.fill(); } },
    hearts: { n: 20, emo: ['💖', '💕', '💗', '❤️'], make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : h + 30, z: rnd(14, 26), v: rnd(.5, 1.2), ph: rnd(7), a: 0, va: 0, e: rnd(4) | 0 }), step: (p, t) => { p.y -= p.v; p.x += Math.sin(t / 700 + p.ph) * .7; p.al = Math.min(1, p.y / 300); }, dead: (p) => p.y < -40 },
    fireflies: { n: 36, make: (w, h) => ({ x: rnd(w), y: rnd(h), vx: rnd(-.4, .4), vy: rnd(-.4, .4), ph: rnd(7) }), step: (p, t, w, h) => { p.vx += rnd(-.05, .05); p.vy += rnd(-.05, .05); p.vx *= .98; p.vy *= .98; p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h; }, dead: () => false, draw: (g, p, t) => { const a = .35 + .65 * Math.max(0, Math.sin(t / 600 + p.ph)); const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10); gr.addColorStop(0, `rgba(255,250,170,${a})`); gr.addColorStop(1, 'rgba(255,230,80,0)'); g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); } },
    confetti: { n: 70, cols: ['#ff004c', '#ffb000', '#ffe600', '#00e676', '#00b0ff', '#7c4dff', '#ff4fd8'], make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : -10, w: rnd(5, 9), h: rnd(8, 14), v: rnd(1, 2.4), ph: rnd(7), a: rnd(7), va: rnd(-.12, .12), c: rnd(7) | 0 }), step: (p, t) => { p.y += p.v; p.x += Math.sin(t / 500 + p.ph) * .8; p.a += p.va; }, draw: (g, p) => { g.globalAlpha = .9; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 2)); g.fillStyle = FX.confetti.cols[p.c]; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); } },
    coinrain: { n: 22, emo: ['🪙'], make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : -30, z: rnd(16, 28), v: rnd(1.2, 2.6), ph: 0, a: rnd(-.4, .4), va: rnd(-.04, .04), e: 0 }), step: (p) => { p.y += p.v; p.a += p.va; } },
    sparkle: { n: 0, spawn: true, draw: (g, p) => { g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); const r = p.r * p.life; g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r; g.lineTo(Math.cos(i * Math.PI / 4) * rr, Math.sin(i * Math.PI / 4) * rr); } g.closePath(); g.fill(); g.restore(); } },
    shooting: { n: 0, spawn: true },
    tungrain: { n: 14, make: (w, h, s) => ({ x: rnd(w), y: s ? rnd(h) : -60, z: rnd(.09, .16), v: rnd(1, 2.2), a: rnd(-.5, .5), va: rnd(-.03, .03) }), step: (p) => { p.y += p.v; p.a += p.va; }, dead: (p, w, h) => p.y > h + 70, draw: (g, p) => { if (!tungOk) return; g.globalAlpha = .9; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.drawImage(tungImg, -68 * p.z, -185 * p.z, 136 * p.z, 370 * p.z); g.restore(); } }
  };
  function drawEmoji(g, p, list) { g.globalAlpha = p.al == null ? .9 : Math.max(0, p.al); g.save(); g.translate(p.x, p.y); g.rotate(p.a || 0); g.font = p.z + 'px system-ui,"Apple Color Emoji","Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(list[p.e], 0, 0); g.restore(); }

  function stepFx(l, g, w, h, t) {
    const F = FX[l.kind]; if (!F) return;
    if (F.n) {
      if (!l.seeded) { for (let i = 0; i < F.n; i++) l.P.push(F.make(w, h, true)); l.seeded = 1; }
      for (let i = 0; i < l.P.length; i++) {
        const p = l.P[i]; F.step(p, t, w, h);
        if ((F.dead ? F.dead(p, w, h) : p.y > h + 30)) l.P[i] = F.make(w, h, false);
        if (F.draw) F.draw(g, p, t); else drawEmoji(g, p, F.emo);
      }
    } else if (l.kind === 'sparkle') {
      if (t - mouse.moved < 60 && mouse.x > 0) for (let i = 0; i < 2; i++) l.P.push({ x: mouse.x + rnd(-6, 6), y: mouse.y + rnd(-6, 6), vx: rnd(-.8, .8), vy: rnd(-.5, 1.2), r: rnd(3, 7), a: rnd(7), life: 1, c: ['#fff6a0', '#ffd23a', '#ffffff', '#ffb0f0'][rnd(4) | 0] });
      if (t - l.t0 < 1200 && !l.P.length) for (let i = 0; i < 18; i++) l.P.push({ x: w / 2 + rnd(-60, 60), y: h / 3 + rnd(-30, 30), vx: rnd(-2, 2), vy: rnd(-2, 1), r: rnd(3, 7), a: rnd(7), life: 1, c: '#ffd23a' });
      l.P = l.P.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += .03; p.a += .1; p.life -= .022; if (p.life > 0) FX.sparkle.draw(g, p); return p.life > 0; });
    } else if (l.kind === 'shooting') {
      if (Math.random() < .012 || t - l.t0 < 60 && !l.P.length) l.P.push({ x: rnd(w * .1, w), y: rnd(-20, h * .4), v: rnd(9, 15), len: rnd(90, 180), life: 1 });
      l.P = l.P.filter(p => {
        p.x -= p.v; p.y += p.v * .45; p.life -= .012;
        const gr = g.createLinearGradient(p.x, p.y, p.x + p.len, p.y - p.len * .45); gr.addColorStop(0, `rgba(255,255,255,${p.life})`); gr.addColorStop(1, 'rgba(160,200,255,0)');
        g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.len, p.y - p.len * .45); g.stroke();
        g.fillStyle = `rgba(255,255,255,${p.life})`; g.beginPath(); g.arc(p.x, p.y, 2.2, 0, 7); g.fill();
        return p.life > 0 && p.x > -200 && p.y < h + 100;
      });
    }
  }
  const BG = {
    stars(l, g, w, h, t) {
      if (!l.seeded) { for (let i = 0; i < Math.round(w * h / 5000); i++) l.P.push({ x: rnd(w), y: rnd(h), r: Math.random() < .1 ? rnd(1.4, 2.2) : rnd(.4, 1.3), ph: rnd(7), sp: rnd(.6, 2) }); l.seeded = 1; }
      g.fillStyle = '#fff';
      for (const p of l.P) { g.globalAlpha = REDUCE ? .7 : .3 + .7 * Math.abs(Math.sin(t / 1000 * p.sp + p.ph)); g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      g.globalAlpha = .9; g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(w * .82, h * .16, 34, 0, 7); g.fill(); g.fillStyle = '#060a1c'; g.beginPath(); g.arc(w * .82 + 14, h * .16 - 8, 30, 0, 7); g.fill();
    },
    synth(l, g, w, h, t) {
      const hz = h * .58, cx = w / 2, sr = Math.min(w, h) * .2;
      const sg = g.createLinearGradient(0, hz - sr * 2, 0, hz); sg.addColorStop(0, '#ffe14a'); sg.addColorStop(1, '#ff2fa0');
      g.globalAlpha = 1; g.fillStyle = sg; g.beginPath(); g.arc(cx, hz, sr, Math.PI, 0); g.fill();
      g.fillStyle = '#2b0a4a'; for (let i = 0; i < 6; i++) { const y = hz - sr * .12 - i * sr * .16; g.fillRect(cx - sr, y, sr * 2, 2 + i * .9); }
      g.fillStyle = '#140024'; g.fillRect(0, hz, w, h - hz);
      g.strokeStyle = '#ff4fd8'; g.lineWidth = 1.5; g.shadowColor = '#ff4fd8'; g.shadowBlur = 8;
      const off = REDUCE ? 0 : (t / 1400) % 1;
      for (let i = 0; i < 16; i++) { const z = (i + off) / 16, y = hz + (h - hz) * z * z; g.globalAlpha = Math.min(1, z * 2); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.globalAlpha = .8; for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * 18, hz); g.lineTo(cx + i * w * .12, h); g.stroke(); }
      g.shadowBlur = 0;
    },
    aurora(l, g, w, h, t) {
      if (!l.seeded) { for (let i = 0; i < Math.round(w * h / 9000); i++) l.P.push({ x: rnd(w), y: rnd(h * .7), r: rnd(.4, 1.3) }); l.seeded = 1; }
      g.fillStyle = '#fff'; g.globalAlpha = .6; for (const p of l.P) { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'lighter';
      const bands = [['80,255,180', 0, .26], ['60,200,255', 2.1, .34], ['190,110,255', 4.2, .2]];
      const T = REDUCE ? 0 : t / 1000;
      for (const [col, ph, yb] of bands) {
        for (let x = 0; x < w; x += 6) {
          const y = h * yb + Math.sin(x / 210 + T * .5 + ph) * 46 + Math.sin(x / 90 + T * .9 + ph) * 16;
          const hh = 120 + Math.sin(x / 140 + T * .7 + ph) * 60;
          const gr = g.createLinearGradient(0, y - hh, 0, y + 30); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.75, `rgba(${col},.22)`); gr.addColorStop(1, `rgba(${col},0)`);
          g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y - hh, 7, hh + 30);
        }
      }
      g.globalCompositeOperation = 'source-over';
    },
    matrix(l, g, w, h, t) {
      const fs = 16, cols = Math.ceil(w / fs);
      if (!l.seeded) { l.P = Array.from({ length: cols }, () => ({ y: rnd(-h, h), v: rnd(2, 6) })); l.seeded = 1; l.buf = document.createElement('canvas'); l.buf.width = w; l.buf.height = h; }
      const b = l.buf.getContext('2d');
      b.fillStyle = 'rgba(0,0,0,.08)'; b.fillRect(0, 0, w, h);
      b.font = fs + 'px monospace'; b.textAlign = 'center';
      for (let i = 0; i < l.P.length; i++) {
        const c = l.P[i]; c.y += REDUCE ? 0 : c.v;
        const ch = String.fromCharCode(Math.random() < .5 ? 0x30A0 + rnd(96) : 48 + rnd(10));
        b.fillStyle = '#d8ffe0'; b.fillText(ch, i * fs + fs / 2, c.y);
        b.fillStyle = '#22c74a'; b.fillText(String.fromCharCode(0x30A0 + rnd(96)), i * fs + fs / 2, c.y - fs);
        if (c.y > h + rnd(400)) { c.y = rnd(-200, 0); c.v = rnd(2, 6); }
      }
      g.globalAlpha = .55; g.drawImage(l.buf, 0, 0);
    },
    glitter(l, g, w, h, t) {
      if (!l.seeded) { for (let i = 0; i < 70; i++) l.P.push({ x: rnd(w), y: rnd(h), ph: rnd(7), sp: rnd(.5, 1.6), r: rnd(2, 5) }); l.seeded = 1; }
      for (const p of l.P) {
        const a = Math.max(0, Math.sin(t / 900 * p.sp + p.ph)); if (a < .05) continue;
        g.globalAlpha = REDUCE ? .5 : a; g.fillStyle = '#ffe680'; const r = p.r * a + 1;
        g.beginPath(); g.moveTo(p.x, p.y - r * 2); g.lineTo(p.x + r * .4, p.y - r * .4); g.lineTo(p.x + r * 2, p.y); g.lineTo(p.x + r * .4, p.y + r * .4); g.lineTo(p.x, p.y + r * 2); g.lineTo(p.x - r * .4, p.y + r * .4); g.lineTo(p.x - r * 2, p.y); g.lineTo(p.x - r * .4, p.y - r * .4); g.closePath(); g.fill();
      }
    }
  };
  function loop(t) {
    raf = 0; let any = false;
    for (const k in L) {
      const l = L[k]; if (!l.kind || !l.cv) continue; any = true;
      const g = l.cv.getContext('2d'), d = l.cv._d || 1, w = l.cv.width / d, h = l.cv.height / d;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 1;
      if (k === 'bg') { if (BG[l.kind]) BG[l.kind](l, g, w, h, t); } else stepFx(l, g, w, h, t);
      g.globalAlpha = 1;
    }
    if (any && !REDUCE) raf = requestAnimationFrame(loop);
  }

  // ---------------- previews used in the shop ----------------
  function pv(it, big) {
    if (it.s === 'bg') return `<div class="sk-bg-${it.id}" style="position:absolute;inset:0;background-attachment:scroll"></div>${it.cv ? `<div style="position:relative;font-size:${big ? 54 : 30}px">${{ stars: '🌙', synth: '🌇', aurora: '🌌', matrix: '💚', glitter: '💰' }[it.cv]}</div>` : ''}`;
    if (it.s === 'title') return `<span class="sk-tt sk-tt-${it.id}">${letters(big ? 'Triple T' : 'TTG')}</span>`;
    if (it.s === 'frame') return `<div class="sk-card sk-fr-${it.id}"><div class="cover"></div></div>`;
    if (it.s === 'fx') return it.img ? `<img src="${it.img}" alt="" style="height:${big ? 170 : 78}px">` : `<span class="sk-fxp">${it.e}</span>`;
    return `<span class="sk-tagp sk-tag-${it.id}">${it.e}</span>`;
  }
  function mini(it) {
    if (!it) return '<div class="mini">🚫</div>';
    if (it.s === 'bg') return `<div class="mini sk-bg-${it.id}"></div>`;
    if (it.s === 'title') return `<div class="mini"><span class="sk-tt sk-tt-${it.id}" style="font-size:15px">${letters('Tt')}</span></div>`;
    if (it.s === 'frame') return `<div class="mini"><div class="sk-card sk-fr-${it.id}" style="width:26px"><div class="cover" style="border-width:2px"></div></div></div>`;
    if (it.img) return `<div class="mini"><img src="${it.img}" alt="" style="height:30px"></div>`;
    return `<div class="mini">${it.e}</div>`;
  }

  // ---------------- shop window ----------------
  let M, tab = 'shop', timerT = 0;
  function el(id) { return document.getElementById(id); }
  function giftInfo() { const g = get('skin_gift', null) || {}, k = dayKey(), y = new Date(); y.setDate(y.getDate() - 1); const streak = g.d === k ? g.st : g.d === dayKey(y) ? (g.st || 0) + 1 : 1; return { claimed: g.d === k, streak, amt: 20 + 5 * Math.min(streak - 1, 8) }; }
  function fmt(ms) { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${m}m` : `${m}m ${s % 60}s`; }
  function card(it, Ld, feat) {
    const o = owned()[it.id], e = eq()[it.s] === it.id, pr = price(it, Ld), can = coins() >= pr, rc = RAR[it.r];
    const btn = e ? `<button disabled>Equipped</button>` : o ? `<button data-eq="${it.id}">Equip</button>` : `<button data-buy="${it.id}"${can ? '' : ' disabled'}>${pr < it.p ? `<s>${it.p}</s>` : ''}🪙 ${pr.toLocaleString()}</button>`;
    return `<div class="it${feat ? ' feat' : ''}" style="border-color:${feat ? '#ffb020' : rc[1] + '66'}">${feat ? '<span class="tg f">⭐ FEATURED</span>' : ''}${Ld.deal === it.id && !o ? '<span class="tg">25% OFF</span>' : ''}<div class="rb" style="background:${rc[1]}"></div>
      <div class="pv">${pv(it, feat)}</div><b>${it.n}</b><div class="meta"><span style="color:${rc[1]}">${rc[0]}</span> · <span style="color:#c9b090">${SLOTN[it.s]}</span></div>
      <div class="btns">${o ? '' : `<button class="try" data-try="${it.id}" title="Try it on">👁</button>`}${btn}</div></div>`;
  }
  function draw() {
    if (!M) return;
    const Ld = lineup(), gi = giftInfo(), c = coins();
    let h = `<div class="bx" role="dialog" aria-label="Item shop"><div class="hd"><h2>🛒 Item Shop</h2><span class="wal">🪙 ${c.toLocaleString()}</span><button class="x" aria-label="Close">✕</button></div>
      <div class="tabs"><button class="tab${tab === 'shop' ? ' on' : ''}" data-tab="shop">Today's shop</button><button class="tab${tab === 'mine' ? ' on' : ''}" data-tab="mine">My stuff (${Object.keys(owned()).filter(id => BY[id]).length})</button></div>`;
    if (tab === 'shop') {
      h += `<div class="row"><div class="gift"><span class="em">🎁</span><div style="flex:1"><b>Daily gift: 🪙 ${gi.amt}</b><small>${gi.claimed ? 'Claimed! Come back tomorrow for more.' : gi.streak > 1 ? `Day ${gi.streak} in a row, so it's bigger!` : 'Free coins every day. Grows each day in a row.'}</small></div>${gi.claimed ? '' : '<div class="btns" style="display:flex"><button class="btn" data-gift="1" style="border:0;border-radius:10px;padding:9px 14px;font:800 14px system-ui;cursor:pointer;background:#ffd23a;color:#2a1400">Claim</button></div>'}</div>
        <div class="timer"><small>New items in</small><b id="skTimer">${fmt(msToMidnight())}</b><small>Missed something? It comes back another day.</small></div></div>`;
      h += `<div class="g">${card(Ld.featured, Ld, true)}${Ld.rest.map(it => card(it, Ld, false)).join('')}</div>`;
    } else {
      const o = owned(), e = eq();
      SLOTS.forEach(([s, name, ico]) => {
        const mine = ITEMS.filter(it => it.s === s && o[it.id]);
        h += `<div class="sec">${ico} ${name}</div><div class="lock"><button class="lk${!e[s] ? ' on' : ''}" data-set="${s}:">${mini(null)}${s === 'bg' || s === 'title' || s === 'frame' ? 'Classic' : 'None'}</button>`;
        h += mine.map(it => `<button class="lk${e[s] === it.id ? ' on' : ''}" data-set="${s}:${it.id}">${mini(it)}${it.n}</button>`).join('');
        if (!mine.length) h += `<span class="none">Nothing yet. Check today's shop!</span>`;
        h += '</div>';
      });
    }
    h += `<div class="how">💡 <b>How to get coins:</b> play any game on the site. You earn 🪙 3 for every minute you play (up to 300 a day), and the quick arcade games pay coins every run, double for your first game each day. Plus grab the free daily gift here. Log in to keep your coins and skins on any computer.</div></div>`;
    M.innerHTML = h;
    set('skin_seen', dayKey()); dot();
  }
  function open(t) { build(); tab = t || 'shop'; draw(); M.classList.add('on'); clearInterval(timerT); timerT = setInterval(() => { const x = el('skTimer'); if (x) x.textContent = fmt(msToMidnight()); if (msToMidnight() < 1500) setTimeout(draw, 2000); }, 1000); }
  function close() { if (M) M.classList.remove('on'); clearInterval(timerT); }
  function toast(html, ms) { let t = el('skToast'); if (!t) { t = document.createElement('div'); t.id = 'skToast'; document.body.appendChild(t); } t.innerHTML = html; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms || 3500); }
  function startPreview(id) {
    const it = BY[id]; if (!it) return; preview = { slot: it.s, id }; apply(); close();
    if (it.s === 'title') { const h = el('logo'); if (h) h.scrollIntoView({ block: 'center' }); }
    const b = el('skPrev'), Ld = lineup(), pr = price(it, Ld);
    b.innerHTML = `<span>👁 Trying on <b>${it.n}</b></span><button data-pbuy="${id}"${coins() >= pr ? '' : ' disabled style="opacity:.5"'}>🪙 ${pr.toLocaleString()} Buy</button><button class="g" data-pback="1">Back to shop</button>`;
    b.classList.add('on');
  }
  function endPreview(reopen) { preview = null; apply(); const b = el('skPrev'); if (b) b.classList.remove('on'); if (reopen) open('shop'); }
  function buy(id) {
    const it = BY[id], Ld = lineup(); if (!it || owned()[id]) return;
    const onSale = Ld.featured.id === id || Ld.rest.some(x => x.id === id); if (!onSale) { toast('That one left the shop. It comes back another day!'); return; }
    const pr = price(it, Ld); if (coins() < pr) { toast(`You need 🪙 ${(pr - coins()).toLocaleString()} more. Go play something!`); return; }
    addCoins(-pr); own(id); equipId(it.s, id); label();
    toast(`🎉 You got <b>${it.n}</b>! It's on now. Change it any time in My stuff.`);
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) { if (e.target === M) close(); return; }
    const d = b.dataset;
    if (b.classList.contains('x')) close();
    else if (d.tab) { tab = d.tab; draw(); }
    else if (d.try) startPreview(d.try);
    else if (d.buy) { buy(d.buy); draw(); }
    else if (d.eq) { equipId(BY[d.eq].s, d.eq); draw(); }
    else if (d.set != null) { const [s, id] = d.set.split(':'); equipId(s, id || null); draw(); }
    else if (d.gift) { const gi = giftInfo(); if (gi.claimed) return; set('skin_gift', { d: dayKey(), st: gi.streak }); addCoins(gi.amt); label(); toast(`🎁 +${gi.amt} 🪙 daily gift!`); draw(); }
  }
  function build() {
    if (M) return;
    M = document.createElement('div'); M.id = 'skM'; document.body.appendChild(M);
    M.addEventListener('click', onClick);
    const p = document.createElement('div'); p.id = 'skPrev'; document.body.appendChild(p);
    p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pbuy) { const id = b.dataset.pbuy; preview = null; buy(id); endPreview(false); } else endPreview(true); });
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (M.classList.contains('on')) close(); else if (preview) endPreview(true); });
  }
  function label() { const b = el('shopBtn'); if (b) b.querySelector('b').textContent = '🪙 ' + coins().toLocaleString(); }
  function dot() { const b = el('shopBtn'); if (!b) return; const d = b.querySelector('.dot'); if (d) d.style.display = get('skin_seen', '') === dayKey() ? 'none' : ''; }

  // ---------------- start ----------------
  apply();
  function ready() {
    if (!el('skBg')) { const a = document.createElement('canvas'); a.id = 'skBg'; const f = document.createElement('canvas'); f.id = 'skFx'; document.body.prepend(a); document.body.appendChild(f); }
    splitTitle();
    const hb = document.querySelector('.hbtns');
    if (hb && !el('shopBtn')) { const b = document.createElement('button'); b.className = 'me'; b.id = 'shopBtn'; b.innerHTML = '🛒 Shop <b></b><span class="dot">NEW</span>'; b.onclick = () => open('shop'); hb.prepend(b); label(); dot(); }
    const me = el('meBtn'); if (me && !el('skTag')) { const t = document.createElement('span'); t.id = 'skTag'; me.prepend(t); }
    apply();
    const w = get('skin_new', null);
    if (w && w.n > 0) {
      const top = Object.entries(w.g || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([g, n]) => { const G = (typeof GAMES !== 'undefined' ? GAMES : []).find(x => x.href === g + '.html'); return `${G ? G.t : g} ${n}`; });
      setTimeout(() => toast(`+${w.n.toLocaleString()} 🪙 from playing!${top.length ? `<br><small>${top.join(' · ')}</small>` : ''}<br><small>Spend them in the 🛒 Shop</small>`, 5000), 900);
      set('skin_new', { n: 0, g: {} });
    }
    setInterval(label, 4000);
    // the shop changes at midnight even if the page stays open
    setTimeout(function nd() { dot(); if (M && M.classList.contains('on')) draw(); setTimeout(nd, msToMidnight() + 1500); }, msToMidnight() + 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  window.TTSHOP = { open, lineup, items: ITEMS, coins };
})();
