/* Working figure for Gremlets: where you can stand.
   Pretend windows, and the rule the app uses to find the edges of them that you can see: visibleTop() and build() from
   Sources/GremletsCore/Surfaces.swift in github.com/braydon2622/gremlets, with y counting down as it does on a web page.
   The creatures are the app's own pictures. Their manners here are a short version written for this page. */

const ART = '/assets/gremlets/', KINDS = ['lilypip', 'alpocco', 'kindlet', 'flurrie', 'capyzen', 'swirlby', 'mossfawn', 'dandelet'];
const CELL = 32, FRAMES = { idle: [0, 11, 5], walk: [11, 8, 10], up: [19, 1, 1], down: [20, 1, 1], fall: [21, 2, 9], land: [23, 2, 7], sleep: [25, 4, 2.5], sit: [29, 8, 3.5], ride: [19, 2, 5], held: [21, 2, 6] };
const MIN_SEGMENT = 24, HEADROOM = 40;                     // both from the app
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const Name = (g) => g.kind[0].toUpperCase() + g.kind.slice(1);

/* ---------- the rule ---------- */
const subtract = (spans, lo, hi) => spans.flatMap(([a, b]) => (hi <= a || lo >= b ? [[a, b]] : [[a, lo], [hi, b]].filter(([p, q]) => q > p)));
function visibleTop(i, wins, W) {                          // wins: front to back
  const w = wins[i]; let spans = [[Math.max(w.x, 0), Math.min(w.x + w.w, W)]];
  for (const f of wins.slice(0, i)) if (f.y < w.y + 2 && f.y + f.h > w.y - 2) { spans = subtract(spans, f.x, f.x + f.w); if (!spans.length) break; }
  return spans;
}
function build(wins, W, floor, whole) {
  const ground = { id: null, y: floor, a: 0, b: W }, stand = [ground], green = [ground], hidden = [], short = [];
  wins.forEach((w, i) => {
    const all = [Math.max(w.x, 0), Math.min(w.x + w.w, W)], seen = visibleTop(i, wins, W); let gone = [all];
    for (const [a, b] of seen) gone = subtract(gone, a, b);
    for (const [a, b] of gone) hidden.push({ id: w.id, y: w.y, a, b });
    if (w.y < HEADROOM) return;                            // no room to stand under the top of the screen
    for (const [a, b] of seen) (b - a >= MIN_SEGMENT ? green : short).push({ id: w.id, y: w.y, a, b });
    if (whole) stand.push({ id: w.id, y: w.y, a: all[0], b: all[1] });
  });
  return { stand: whole ? stand : green, green, hidden, short };
}

/* ---------- the pretend windows ---------- */
const BODY = {
  browser: '<div class="wl-bar">can a snail wear a hat</div><p class="wl-hit">Hats for snails, sizes 0 to 0</p><p>Yes, but it will need a very slow fitting. Bring a book.</p><p class="wl-hit">Is my snail cold or just quiet</p><p>Snails are always quiet. Ask again in spring.</p><p class="wl-hit">Snail hat shops near me</p><p>None yet. Somebody should open one.</p>',
  notes: '<ul><li><s>eggs</s></li><li><s>milk</s></li><li>a small hat</li><li>who ate the eggs</li><li>say sorry to the frog</li></ul>',
  budget: '<div class="wl-row"><span>Rent</span><i style="--w:62%"></i></div><div class="wl-row"><span>Food</span><i style="--w:34%"></i></div><div class="wl-row"><span>Snacks</span><i style="--w:96%"></i></div><div class="wl-row"><span>Hats</span><i style="--w:21%"></i></div><div class="wl-row"><span>Savings</span><i style="--w:3%"></i></div>',
  music: '<div class="wl-tune"><i></i><p><b>Rain on a tin roof</b><br>Side B, all of it</p></div><div class="wl-seek"></div>',
  terminal: '<div class="wl-pre">$ whoami\nnot the frog\n<span>$ ls ledge\nfrog  llama  candle\n</span>$ <u></u></div>',
};
const TITLE = { browser: 'Browser', notes: 'Shopping', budget: 'Budget', music: 'Music', terminal: 'Terminal' };
// front to back: x, y, width, height
const WIDE = { size: [1144, 643], wins: { music: [404, 424, 280, 146], budget: [752, 306, 300, 226], terminal: [214, 118, 312, 176], notes: [628, 142, 236, 236], browser: [84, 262, 452, 288] },
  who: [['lilypip', 'budget', .28], ['kindlet', 'budget', .62], ['alpocco', 'terminal', .3], ['swirlby', 'browser', .13], ['capyzen', 'music', .55], ['flurrie', 'notes', .25]],
  tour: [['music', 744, 232], ['notes', 560, 104], ['music', 404, 424], ['terminal', 330, 196], ['notes', 628, 142], ['budget', 640, 330], ['terminal', 214, 118], ['budget', 752, 306]] };
const TALL = { size: [350, 438], wins: { music: [128, 296, 196, 92], notes: [192, 128, 146, 122], terminal: [18, 88, 164, 98], browser: [28, 172, 214, 156] },
  who: [['lilypip', 'notes', .3], ['alpocco', 'terminal', .4], ['kindlet', 'notes', .75], ['swirlby', 'music', .75]],
  tour: [['music', 146, 84], ['terminal', 40, 214], ['music', 128, 296], ['notes', 120, 110], ['terminal', 18, 88], ['notes', 196, 128]] };

const MID = { size: [690, 388], wins: { music: [246, 262, 198, 92], budget: [462, 196, 184, 136], terminal: [128, 82, 176, 98], notes: [372, 92, 148, 122], browser: [40, 164, 244, 172] },
  who: [['lilypip', 'budget', .3], ['kindlet', 'budget', .7], ['alpocco', 'terminal', .3], ['swirlby', 'browser', .16], ['capyzen', 'music', .6], ['flurrie', 'notes', .3]],
  tour: [['music', 456, 148], ['notes', 330, 66], ['music', 246, 262], ['terminal', 196, 128], ['notes', 372, 92], ['budget', 396, 212], ['terminal', 128, 82], ['budget', 462, 196]] };

/* ---------- the wallpaper: a quiet evening, four screen pixels to a dot ---------- */
function wallpaper(c, W, H, floor) {
  const P = 4, w = c.width = Math.ceil(W / P), h = c.height = Math.ceil(H / P), g = c.getContext('2d'), sky = ['#1f2147', '#2c2a5a', '#43356e', '#644379', '#8f557f', '#bd6d7b', '#e08e74', '#f2b37c'], B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const line = Math.round(floor / P), hor = h * .8;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = clamp(y / hor, 0, .999) * (sky.length - 1), i = Math.floor(v); g.fillStyle = sky[i + (v - i > (B[(y % 4) * 4 + x % 4] + .5) / 16 ? 1 : 0)]; g.fillRect(x, y, 1, 1); }
  for (let i = 0; i < w * h / 330; i++) { const x = Math.floor(hash(i, 3) * w), y = Math.floor(hash(i, 9) ** 1.7 * h * .5); g.fillStyle = hash(i, 5) > .84 ? '#fff3d8' : 'rgba(255,240,220,.38)'; g.fillRect(x, y, 1, 1); }
  const mx = w * .87, my = h * .17, mr = Math.max(7, w * .032); for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y < mr * mr) { g.fillStyle = (x + mr * .25) ** 2 + (y + mr * .1) ** 2 < mr * mr * .62 ? '#fff4da' : '#f6dcb4'; g.fillRect(Math.round(mx + x), Math.round(my + y), 1, 1); }
  const cloud = (cx, cy, n, col) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const l = Math.round((1 - Math.abs(i / (n - 1) - .5) * 1.5) * n * 2.2 + hash(i, cx) * 5); g.fillRect(Math.round(cx - l / 2 + hash(i, cy) * 8), Math.round(cy + i), l, 1); } };
  cloud(w * .2, h * .3, 6, 'rgba(240,170,140,.35)'); cloud(w * .68, h * .4, 8, 'rgba(255,190,150,.35)'); cloud(w * .45, h * .16, 5, 'rgba(200,140,170,.28)');
  const wave = (x, s, k) => Math.sin(x / s + k) * .5 + Math.sin(x / s * 2.3 + k * 2.1) * .28 + Math.sin(x / s * 5.1 + k) * .1;
  [['#7b5085', '#8a5c8b', .60, 34, 9, 1], ['#4c4272', '#5a4c7d', .70, 26, 8, 4], ['#2f3560', '#3a406b', .79, 20, 6, 7]].forEach(([col, lit, at, s, amp, k], n) => {
    for (let x = 0; x < w; x++) {
      let y = Math.round(h * at - wave(x, s, k) * amp); g.fillStyle = col; g.fillRect(x, y, 1, h - y); g.fillStyle = lit; g.fillRect(x, y, 1, 1);
      if (n && hash(x, n * 31) < (n === 2 ? .17 : .1)) { const t = Math.round(4 + hash(x, 77) * (n === 2 ? 9 : 5)); g.fillStyle = col; for (let j = 0; j < t; j++) { const r = Math.floor(j * .32 + (j % 3 === 2 ? 1 : 0)); g.fillRect(x - r, y - t + j + 1, r * 2 + 1, 1); } }
    }
  });
  for (let x = 0; x < w; x++) { g.fillStyle = '#24492f'; g.fillRect(x, line, 1, h - line); for (let y = line + 1; y < h; y++) if (hash(x, y) < .22) { g.fillStyle = hash(x, y + 50) < .5 ? '#1c3b28' : '#2f5b37'; g.fillRect(x, y, 1, 1); } }
}

const art = {};
const load = (k) => art[k] || (art[k] = new Promise((ok, no) => {
  const i = new Image(); i.onerror = () => no(new Error(k)); i.src = `${ART}${k}.png`;
  i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); ok({ img: i, px: g.getImageData(0, 0, i.width, i.height).data, w: i.width }); };
}));

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage') || el;
  const wall = node('<canvas class="wl-wall" aria-hidden="true"></canvas>'), desk = node('<div class="wl-desk"></div>'), cv = node('<canvas class="wl-top" aria-hidden="true"></canvas>');
  const hand = node('<svg class="wl-hand" viewBox="0 0 28 32" aria-hidden="true"><path d="M9.2 28.6c-2-2.7-4.6-6.6-6-8.7-1.3-2 .6-3.8 2.5-2.6l2.8 2.2V6.2c0-2.7 3.7-2.7 3.7 0v7c.2-2 3.5-2 3.7.2.3-1.7 3.4-1.6 3.6.6.4-1.4 3.4-1.2 3.4 1.2v6.2c0 3-1 4.6-1.9 7.2z" fill="#fff8ec" stroke="#26160c" stroke-width="1.8" stroke-linejoin="round"/></svg>');
  const panel = node(`<div class="fx"><div class="fx-row"><div class="fx-seg" role="group" aria-label="Which edges count"><button type="button" aria-pressed="true" data-m="0">Only what you can see</button><button type="button" aria-pressed="false" data-m="1">Every top edge</button></div>
    <div class="wl-more"><button type="button" class="btn quiet" data-add>Drop in another</button><button type="button" class="btn quiet" data-back>Put the windows back</button></div></div>
    <p class="wl-news"></p><ul class="wl-key"><li class="can"></li><li class="gone"></li><li class="short"></li></ul></div>`);
  stage.append(wall, desk, cv, hand); stage.after(panel);
  const g = cv.getContext('2d'), news = panel.querySelector('.wl-news'), keys = [...panel.querySelectorAll('.wl-key li')], modes = [...panel.querySelectorAll('[data-m]')];
  let dead = false, seen = false, raf = 0, last = 0, ready = false, W = 0, H = 0, floor = 0, set = null, k = 1, S = 2, D = 1, whole = false, wins = [], gang = [], bits = [], map = { stand: [], green: [], hidden: [], short: [] }, touched = false;

  const say = (t) => { if (news.textContent !== t) news.textContent = t; };
  const winOf = (id) => wins.find((w) => w.id === id), where = (id) => (id ? TITLE[id] : 'the grass');

  /* ---------- windows ---------- */
  const place = (w) => { w.el.style.transform = `translate(${w.x}px,${w.y}px)`; };
  function order() { wins.forEach((w, i) => { w.el.style.zIndex = wins.length - i; w.el.classList.toggle('front', !i); }); }
  const front = (w) => { if (wins[0] === w) return; wins = [w, ...wins.filter((o) => o !== w)]; order(); };
  function make(id) {
    const [x, y, ww, hh] = set.wins[id], w = { id, x: x * k, y: y * k + (H - set.size[1] * k) * .5, w: ww * k, h: hh * k, dx: 0, dy: 0 };
    w.el = node(`<section class="wl-win wl-${id}" tabindex="0" aria-label="${TITLE[id]}, a pretend window. Arrow keys move it, Delete closes it."><header><span>${TITLE[id]}</span><button type="button" aria-label="Close ${TITLE[id]}"></button></header><div class="wl-body">${BODY[id]}</div></section>`);
    w.el.style.width = w.w + 'px'; w.el.style.height = w.h + 'px'; place(w); desk.append(w.el);
    let off = null;
    w.el.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; mine(); if (e.pointerType === 'touch' && !e.target.closest('header')) { front(w); if (reduced) settle(); return; }   // a finger on the page of a window scrolls; the title bar drags
      off = [e.clientX - w.x, e.clientY - w.y]; w.el.setPointerCapture(e.pointerId); w.el.classList.add('held'); front(w); if (reduced) settle(); });
    w.el.addEventListener('pointermove', (e) => { if (!off) return; to(w, e.clientX - off[0], e.clientY - off[1]); });
    const up = () => { if (!off) return; off = null; w.el.classList.remove('held'); };
    w.el.addEventListener('pointerup', up); w.el.addEventListener('pointercancel', up);
    w.el.addEventListener('focus', () => { if (w.el.matches(':focus-visible')) { mine(); front(w); if (reduced) settle(); } });
    w.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) { e.preventDefault(); mine(); front(w); to(w, w.x + d[0] * 16, w.y + d[1] * 16); } else if ((e.key === 'Delete' || e.key === 'Backspace') && e.target === w.el) { e.preventDefault(); shut(w); }
    });
    w.el.querySelector('button').addEventListener('click', () => shut(w));
    return w;
  }
  function to(w, x, y) {
    x = clamp(x, 60 - w.w, W - 60); y = clamp(y, 4, floor - 34); const dx = x - w.x, dy = y - w.y; w.x = x; w.y = y; w.dx += dx; w.dy += dy; place(w);
    for (const c of gang) if (c.on === w.id && c.state !== 'held') { c.x += dx; c.y += dy; }     // it remembers whose window it is on, and goes along
    if (reduced) settle();
  }
  function shut(w) { mine(); const i = wins.indexOf(w); if (i < 0) return; const next = wins[i + 1] || wins[i - 1], had = w.el.contains(document.activeElement); wins.splice(i, 1); w.el.remove(); if (had) (next ? next.el : panel.querySelector('[data-back]')).focus({ preventScroll: true }); order(); say(`You closed ${TITLE[w.id]}.`); if (reduced) settle(); }
  function reset() { for (const w of wins) w.el.remove(); wins = Object.keys(set.wins).map(make); order(); }

  /* ---------- Gremlets ---------- */
  const add = (kind, x, y, on) => { const c = { kind, art: null, x, y, vx: 0, vy: 0, on, state: 'idle', t: 0, wait: rnd(.6, 2.4), face: Math.random() < .5 ? -1 : 1, seed: Math.random() * 9 }; load(kind).then((a) => { c.art = a; }); gang.push(c); return c; };
  const go = (c, state, wait = 1) => { c.state = state; c.t = 0; c.wait = wait; };
  const under = (c) => map.stand.find((s) => s.id === c.on && Math.abs(s.y - c.y) < 3 && c.x >= s.a - 5 && c.x <= s.b + 5);
  const G = 1500;
  function leap(c, s) {                                    // a jump that lands on s, if nothing moves in the meantime
    const tx = clamp(c.x + rnd(-120, 120) * k, s.a + 12, s.b - 12), top = Math.min(c.y, s.y) - rnd(26, 46), up = Math.sqrt(2 * G * (c.y - top)), T = up / G + Math.sqrt(2 * (s.y - top) / G);
    c.vy = -up; c.vx = (tx - c.x) / T; c.face = c.vx < 0 ? -1 : 1; c.from = c.on; c.on = undefined; c.aim = s; go(c, 'jump');
  }
  function think(c, s) {
    const r = Math.random(), size = 32 * S, reach = map.stand.filter((o) => o !== s && o.b - o.a > 26 && c.y - o.y < 250 * Math.max(k, .6) && o.y - c.y < 330 && Math.max(o.a - c.x, c.x - o.b, 0) < 240 * Math.max(k, .5) && (o.id !== null || Math.random() < .2));
    if (reach.length && r < (c.on === null ? .62 : .24)) return leap(c, pick(reach));
    if (r < .62 && s.b - s.a > size * .9) { c.goal = rnd(s.a + 14, s.b - 14); c.face = c.goal < c.x ? -1 : 1; return go(c, 'walk', 6); }
    if (r < .80) return go(c, 'sit', rnd(3, 7)); if (r < .88) return go(c, 'sleep', rnd(5, 10)); go(c, 'idle', rnd(1, 3));
  }
  function tip(c, w) {                                     // the ground went away
    const n = w ? TITLE[w.id] : null; c.vx = w ? clamp(w.dx * 8, -160, 160) : 0; c.vy = 0; c.lost = c.on; c.on = undefined; go(c, 'fall');
    if (c.quiet) { c.quiet = false; c.fell = null; } else if (n) { c.fell = n; say(`Something covered the edge of ${n}, and ${Name(c)} was standing on it.`); } else c.fell = c.fell || 'a window that closed';
  }
  function step(c, dt, ai) {
    c.t += dt;
    if (c.state === 'held') return;
    if (c.state === 'jump' || c.state === 'fall') {
      const y0 = c.y; c.vy = Math.min(c.vy + G * dt, 1100); c.x = clamp(c.x + c.vx * dt, 12, W - 12); c.y += c.vy * dt;
      if (c.vy > 0) { let hit = null; for (const s of map.stand) if (s.y >= y0 - 2 && s.y <= c.y && c.x >= s.a - 2 && c.x <= s.b + 2 && (!hit || s.y < hit.y)) hit = s;
        if (hit) { c.y = hit.y; c.on = hit.id; c.vx = c.vy = 0; const f = c.state === 'fall'; go(c, 'land', .34); puff(c); if (f && c.fell === where(hit.id)) say(`${Name(c)} slipped, and hopped back onto ${c.fell}.`); else if (f && c.fell) say(`${Name(c)} fell off ${c.fell}, landed on ${where(hit.id)} and is fine.`); else if (c.put) say(`${Name(c)} landed on ${where(hit.id)}.`); c.fell = c.put = null; } }
      return;
    }
    const w = c.on ? winOf(c.on) : null, s = under(c);
    if (!s) { const near = !w && c.on !== null ? null : map.stand.find((o) => o.id === c.on && Math.abs(o.y - c.y) < 3 && c.x > o.a - 14 && c.x < o.b + 14); if (near) { c.x = clamp(c.x, near.a + 4, near.b - 4); } else return tip(c, w); }
    const fast = w ? Math.hypot(w.dx, w.dy) / Math.max(dt, .008) : 0;
    if (fast > 90 && c.state !== 'land') { if (c.state !== 'ride') { go(c, 'ride', .35); say(`${Name(c)} is riding ${TITLE[c.on]}.`); } c.t = Math.min(c.t, c.wait * .4); }
    else if (c.state === 'ride' && c.t > c.wait) { go(c, 'idle', rnd(.5, 1.2)); if (Math.random() < .7) heart(c); }
    if (!ai) return;
    if (c.state === 'walk') { const v = 34 * (c.kind === 'swirlby' ? .5 : 1) * Math.max(k, .7), d = c.goal - c.x; if (Math.abs(d) < 2 || c.t > c.wait || !s || c.goal < s.a || c.goal > s.b) return go(c, 'idle', rnd(.4, 1.6)); c.face = d < 0 ? -1 : 1; c.x += c.face * v * dt; return; }
    if (c.state === 'sleep' && Math.floor(c.t / 1.1) !== Math.floor((c.t - dt) / 1.1)) bits.push({ what: 'z', x: c.x + 10 * c.face, y: c.y - 15 * S, vx: 7, vy: -14, t: 0, life: 1.8 });
    if (c.t > c.wait) { if (c.state === 'land') go(c, 'idle', rnd(.4, 1.4)); else if (s) think(c, s); }
  }
  const heart = (c) => bits.push({ what: 'heart', x: c.x, y: c.y - 26 * S, vx: 0, vy: -22, t: 0, life: 1.1 });
  const puff = (c) => { for (const d of [-1, 1]) bits.push({ what: 'dust', x: c.x + d * 9, y: c.y - 3, vx: d * 34, vy: -8, t: 0, life: .35 }); };

  /* ---------- drawing ---------- */
  function moss(s, bad) {                                       // grows wherever somebody could stand, in two pixel dots
    const w = s.id ? winOf(s.id) : null, ox = w ? w.x : 0, key = s.id ? s.id.length * 13 + s.id.charCodeAt(0) : 1, U = 2, n = Math.floor((s.b - s.a) / U), base = Math.floor((s.a - ox) / U);
    const edge = bad ? ['#d98a3a', '#f0b45c', '#8f5420'] : ['#6ca84a', '#94cf63', '#3f7430'];
    g.fillStyle = edge[0]; g.fillRect(s.a, s.y - 2, s.b - s.a, 5); g.fillStyle = edge[1]; g.fillRect(s.a, s.y - 2, s.b - s.a, 2);
    for (let i = 0; i < n; i++) {
      const q = base + i, r = hash(q, key), t = hash(q >> 2, key + 5), x = s.a + i * U; if (s.id) { const drip = t > .45 ? Math.floor(t * 5 * (.4 + r * .8)) : r > .7 ? 1 : 0; if (drip) { g.fillStyle = edge[2]; g.fillRect(x, s.y + 3, U, drip * U); } }
      if (r > .86) { g.fillStyle = edge[1]; g.fillRect(x, s.y - 2 - U * (r > .95 ? 3 : 2), U, U * (r > .95 ? 3 : 2)); }
      else if (r < .010 && i > 3 && i < n - 4) { g.fillStyle = '#f4ead2'; g.fillRect(x, s.y - 8, U, 6); g.fillStyle = hash(q, 3) > .5 ? '#f08a8a' : '#ffd97a'; g.fillRect(x - U, s.y - 12, U * 3, 4); g.fillRect(x, s.y - 14, U, 2); }
    }
  }
  const HEART = ['01010', '11111', '11111', '01110', '00100'], ZED = ['1111', '0010', '0100', '1111'], ASK = ['111', '001', '011', '000', '010'];
  const stamp = (rows, x, y, u, col, edge) => { for (const [c, o] of edge ? [[edge, 1], [col, 0]] : [[col, 0]]) { g.fillStyle = c; rows.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') { if (o) g.fillRect(x + i * u - u, y + j * u - u, u * 3, u * 3); else g.fillRect(x + i * u, y + j * u, u, u); } })); } };
  function frame(c) {
    let key = c.state; if (key === 'jump') key = c.vy < 0 ? 'up' : 'down'; const [a, n, fps] = FRAMES[key]; if (key === 'land') return a + (c.t < .16 ? 0 : 1);
    return a + (reduced ? (key === 'idle' ? 0 : key === 'sit' ? 0 : 1) : Math.floor(c.t * fps + (key === 'idle' ? c.seed : 0))) % n;
  }
  const lost = (c) => whole && c.on && map.hidden.some((h) => h.id === c.on && c.x > h.a && c.x < h.b);
  function draw() {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    for (const s of map.hidden) { if (!whole) { g.beginPath(); g.strokeStyle = 'rgba(255,248,236,.95)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.moveTo(s.a + 2, Math.round(s.y)); g.lineTo(s.b - 2, Math.round(s.y)); g.stroke(); g.strokeStyle = 'rgba(28,18,12,.7)'; g.beginPath(); g.lineDashOffset = 5; g.moveTo(s.a + 2, Math.round(s.y)); g.lineTo(s.b - 2, Math.round(s.y)); g.stroke(); g.lineDashOffset = 0; g.setLineDash([]); } }
    for (const s of map.short) { g.fillStyle = '#3a1408'; g.fillRect(s.a, s.y - 3, s.b - s.a, 6); g.fillStyle = '#ff7a5c'; g.fillRect(s.a + 1, s.y - 2, s.b - s.a - 2, 4); }
    for (const s of map.green) moss(s); if (whole) for (const s of map.hidden) moss(s, true);
    for (const c of gang) {
      if (!c.art) continue; const f = frame(c), z = CELL * S, x = Math.round((c.x - z / 2) * D) / D, y = Math.round((c.y - z + S * .5) * D) / D;
      g.save(); if (c.face < 0) { g.translate(x + z, y); g.scale(-1, 1); } else g.translate(x, y); g.drawImage(c.art.img, f * CELL, 0, CELL, CELL, 0, 0, z, z); g.restore();
      if (lost(c)) stamp(ASK, c.x - 6, c.y - 29 * S - 16, 4, '#fff3e0', '#26160c');
    }
    for (const b of bits) { g.globalAlpha = clamp((b.life - b.t) * 3, 0, 1); if (b.what === 'heart') stamp(HEART, b.x - 7, b.y, 3, '#ff7d8f', '#3c1120'); else if (b.what === 'z') stamp(ZED, b.x, b.y, 2, '#fff', '#26304a'); else { g.fillStyle = '#e9dcc4'; g.fillRect(b.x, b.y, 4, 4); } g.globalAlpha = 1; }
  }
  function tell() {
    const n = (c, a, b) => `${c} ${c === 1 ? a : b}`, st = map.green.filter((s) => s.id).length;
    const t = [`${n(st, 'stretch', 'stretches')} you can see`, `${n(map.hidden.length, 'stretch', 'stretches')} covered${whole ? ' but counted anyway' : ''}`, `${map.short.length} too short, under ${MIN_SEGMENT} pixels`]; keys.forEach((li, i) => { if (li.textContent !== t[i]) li.textContent = t[i]; }); el.classList.toggle('wl-whole', whole);
  }

  /* ---------- left alone: a hand moves the windows about ---------- */
  let act = null, idle = .9, turn = 0;
  const mine = () => { touched = true; hand.style.opacity = 0; if (act) { act.w.el.classList.remove('held'); act = null; } };
  function demo(dt) {
    if (!act) {
      if ((idle -= dt) > 0) return; const [id, x, y] = set.tour[turn++ % set.tour.length], w = winOf(id); if (!w) return;
      act = { w, x: w.x, y: w.y, tx: x * k, ty: y * k + (H - set.size[1] * k) * .5, t: -.35 }; hand.style.opacity = 1;
    }
    const a = act; a.t += dt; if (a.t > 0 && !a.up) { a.up = true; front(a.w); a.w.el.classList.add('held'); }
    const q = clamp(a.t / 1.5, 0, 1), e = q * q * (3 - 2 * q); if (a.t > 0) to(a.w, a.x + (a.tx - a.x) * e, a.y + (a.ty - a.y) * e);
    hand.style.transform = `translate(${a.w.x + a.w.w * .5}px,${a.w.y + 14 + (a.t < 0 ? -a.t * 70 : 0)}px)`;
    if (a.t > 1.7) { a.w.el.classList.remove('held'); hand.style.opacity = 0; act = null; idle = 2.6; }
  }

  /* ---------- picking one up: only where the picture is solid ---------- */
  const at = (x, y) => { for (let i = gang.length; i--;) { const c = gang[i]; if (!c.art) continue; let px = Math.floor((x - c.x) / S + CELL / 2), py = Math.floor((y - c.y) / S + CELL); if (px < 0 || py < 0 || px >= CELL || py >= CELL) continue; if (c.face < 0) px = CELL - 1 - px; if (c.art.px[(py * c.art.w + frame(c) * CELL + px) * 4 + 3] > 40) return c; } return null; };
  const spot = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let hold = null;
  const grab = (e) => { if (e.button || !ready || (e.target.closest && e.target.closest('.wl-win button'))) return; const [x, y] = spot(e), c = e.pointerType === 'touch' ? near(x, y) : at(x, y); if (!c) return; e.preventDefault(); e.stopPropagation(); mine(); hold = { c, x, y, ox: c.x - x, oy: c.y - y, far: false, px: x, vx: 0, was: c.on }; gang = [...gang.filter((o) => o !== c), c]; stage.setPointerCapture(e.pointerId); };
  const drag = (e) => {
    const [x, y] = spot(e); if (!hold) { if (e.pointerType === 'mouse') stage.classList.toggle('wl-over', !!at(x, y)); return; }
    if (!hold.far && Math.hypot(x - hold.x, y - hold.y) < 5) return; if (!hold.far) { hold.far = true; hold.c.on = undefined; go(hold.c, 'held'); say(`You picked up ${Name(hold.c)}.`); stage.classList.add('wl-carry'); }
    hold.vx = (x - hold.px) * .6 + hold.vx * .4; hold.px = x; hold.c.x = clamp(x + hold.ox, 14, W - 14); hold.c.y = clamp(y + hold.oy, 40, floor); if (reduced) draw();
  };
  const finger = (e) => { const t = e.touches[0], [x, y] = spot(t); if (!t.target.closest('.wl-win button') && near(x, y)) e.preventDefault(); };   // a finger on a Gremlet does not scroll the page
  const near = (x, y) => at(x, y) || at(x - 7, y) || at(x + 7, y) || at(x, y - 7) || at(x, y + 7);
  const drop = () => { if (!hold) return; const { c, far, vx } = hold; hold = null; stage.classList.remove('wl-carry'); if (!far) { heart(c); say(`You petted ${Name(c)}. ${Name(c)} liked that.`); if (c.on !== undefined && !reduced) go(c, 'idle', 1.4); if (reduced) { draw(); bits = []; } return; } c.vx = clamp(vx * 22, -320, 320); c.vy = 0; c.fell = null; c.put = true; go(c, 'fall'); if (reduced) settle(); };
  stage.addEventListener('touchstart', finger, { passive: false }); stage.addEventListener('pointerdown', grab, true); stage.addEventListener('pointermove', drag); stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

  /* ---------- controls ---------- */
  modes.forEach((b) => b.addEventListener('click', () => {
    mine(); const was = whole; whole = b.dataset.m === '1'; modes.forEach((m) => m.setAttribute('aria-pressed', m === b)); if (whole === was) return;
    if (whole) say('Now covered edges count too. Wait a moment and somebody will be standing on nothing.'); else { const up = gang.filter((c) => c.on && map.hidden.some((h) => h.id === c.on && c.x > h.a && c.x < h.b)), n = up.length; up.forEach((c) => { c.quiet = true; }); say(n ? `${n === 1 ? 'One Gremlet' : n + ' Gremlets'} just found out about the nothing.` : 'Back to the edges you can see.'); }
    if (whole && !reduced) { const free = gang.filter((c) => c.on !== undefined && c.state !== 'held'); map = build(wins, W, floor, whole); const over = map.hidden.filter((h) => h.b - h.a > 50); if (over.length) free.slice(0, 3).forEach((c, i) => leap(c, over[i % over.length])); }   // send a few of them there, so there is something to see
    if (reduced) settle();
  }));
  panel.querySelector('[data-back]').addEventListener('click', () => { mine(); reset(); say('Everything is back where it started. Some of the Gremlets may need a moment.'); if (reduced) settle(); });
  const more = panel.querySelector('[data-add]');
  more.addEventListener('click', () => { mine(); const c = add(KINDS[gang.length % KINDS.length], rnd(.12, .88) * W, 30, undefined); go(c, 'fall'); say(`${Name(c)} dropped in.`); if (gang.length >= 14) more.disabled = true; if (reduced) load(c.kind).then(() => settle()); });

  /* ---------- running ---------- */
  function tick(dt, ai) { map = build(wins, W, floor, whole); for (const c of gang) step(c, dt, ai); for (const w of wins) w.dx = w.dy = 0; for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter((b) => b.t < b.life); }
  function settle() { if (!ready) return; for (let i = 0; i < 240; i++) tick(1 / 60, false); for (const c of gang) if (c.state !== 'held' && c.state !== 'sit' && c.state !== 'sleep') go(c, 'idle'); bits = []; draw(); tell(); }
  function loop(now) { raf = requestAnimationFrame(loop); if (!ready) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (!touched) demo(dt); tick(dt, true); draw(); tell(); }
  function size() {
    const a = stage.clientWidth, b = stage.clientHeight; if (!a || (Math.abs(a - W) < 2 && Math.abs(b - H) < 2)) return; const next = a < 600 ? TALL : a < 860 ? MID : WIDE; W = a; H = b; D = Math.min(devicePixelRatio || 1, 3); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    set = next; k = W / set.size[0]; el.style.setProperty('--wl', clamp(k, .7, 1.25)); el.classList.toggle('wl-small', a < 860); S = W < 860 ? 1.5 : 2; floor = H - Math.max(24, Math.round(H * .05)); wallpaper(wall, W, H, floor); reset();
    if (!gang.length) for (const [kind, id, u] of set.who) { const w = winOf(id); add(kind, w.x + w.w * u, w.y, id); }
    else for (const c of gang) { c.x = clamp(c.x, 14, W - 14); c.y = Math.min(c.y, 60); c.on = undefined; c.fell = null; go(c, 'fall'); }
    map = build(wins, W, floor, whole); tell(); if (ready) { if (reduced) settle(); else draw(); }
  }
  size();
  Promise.all(gang.map((c) => load(c.kind))).then(() => {
    if (dead) return; ready = true; gang.forEach((c, i) => { if (i % 3 === 1) go(c, 'sit', 4); else if (i % 3 === 0 && i) go(c, 'sleep', 5); }); last = performance.now(); el.classList.add('wl-on'); say('A window is about to land on somebody’s ledge.'); if (reduced) { say('Move a window with the mouse or the arrow keys and see who can still stand.'); settle(); } else draw();
  }).catch((e) => { if (!dead) { console.warn('window-ledges: ' + e.message); for (const n of [wall, desk, cv, hand, panel]) n.remove(); } });
  let later = 0; const ro = new ResizeObserver(() => { clearTimeout(later); later = setTimeout(() => { if (!dead) size(); }, 120); }); ro.observe(stage);
  const wake = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !reduced && !dead) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', wake);
  return {
    see(v) { seen = v; wake(); },
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(later); ro.disconnect(); document.removeEventListener('visibilitychange', wake); stage.removeEventListener('touchstart', finger); stage.removeEventListener('pointerdown', grab, true); stage.removeEventListener('pointermove', drag); stage.removeEventListener('pointerup', drop); stage.removeEventListener('pointercancel', drop); for (const n of [wall, desk, cv, hand, panel]) n.remove(); stage.classList.remove('wl-over', 'wl-carry'); el.classList.remove('wl-on', 'wl-whole', 'wl-small'); },
  };
}
