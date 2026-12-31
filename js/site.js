/* Small things every page shares. Plain modules, no libraries.
   Figures: <figure class="fig" data-figure="ID"> loads css/figures/ID.css and js/figures/ID.js
   when it comes close, and is told when it is on screen and when it is not. */
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 700px)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* run something once an element is near */
export function near(el, margin, fn) {
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
  io.observe(el);
}
/* tell something when an element comes and goes */
export function watch(el, fn, margin = '0px') {
  const io = new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting), { rootMargin: margin });
  io.observe(el);
  return io;
}

/* ---------- the top bar: clear at the top, solid after that, out of the way going down ---------- */
const nav = $('.nav');
if (nav) {
  let last = scrollY;
  const f = () => {
    const y = scrollY;
    nav.classList.toggle('down', y > 30);
    if (Math.abs(y - last) > 6) { nav.classList.toggle('up', y > last && y > Math.min(500, innerHeight * .8)); last = y; }
  };
  f();
  addEventListener('scroll', f, { passive: true });
}

/* ---------- working figures ---------- */
const css = (href) => new Promise((ok) => {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = ok;
  document.head.append(l);
});
/* data-far: on a long page a figure gives everything back when it is far away and starts again when it is near,
   because a page may hold two drawings at once and the home page has more than two */
for (const el of $$('[data-figure]')) near(el, '600px', async () => {
  const id = el.dataset.figure;
  try {
    const [mod] = await Promise.all([import(`/js/figures/${id}.js`), css(`/css/figures/${id}.css`)]);
    if ('far' in el.dataset) {
      let f = null, seen = false;
      watch(el, (v) => { if (v && !f) { f = mod.default(el, { reduced }) || {}; if (f.see) f.see(seen); } else if (!v && f) { if (f.destroy) f.destroy(); f = null; } }, '600px');
      watch(el, (v) => { seen = v; if (f && f.see) f.see(v); });
      el.classList.add('on'); return;
    }
    const f = mod.default(el, { reduced }) || {}, room = f.gpu && $('[data-desk*=\'"live"\']');
    el.classList.add('on');
    if (f.see) watch(el, f.see);
    let timer = 0;                                                        // two drawings at once is the limit, and the desk with a live wallpaper is two
    if (room) watch(room, (v) => { clearTimeout(timer); if (v) f.gpu(false); else timer = setTimeout(f.gpu, 900, true); });
    else if (f.gpu) f.gpu(true);
  } catch (e) { console.warn('figure', id, e); }   // the still picture and its caption stay
});

/* ---------- the room on project pages ---------- */
const loaded = new Promise((go) => (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true })));
for (const el of $$('[data-desk]')) loaded.then(() => {                  // the still picture comes first, the room and the clip once the page is there
  const o = JSON.parse(el.dataset.desk);
  if (phone && o.slim) {                                                 // a phone gets the lighter picture and clip
    const s = o.screen; if (s.video && o.slim.video) s.video = o.slim.video;
    if (o.slim.still) for (const k of ['still', 'poster', 'image']) if (s[k]) s[k] = o.slim.still;
  }
  if (reduced && o.screen.live) o.screen = { image: o.screen.still };     // the picked still says more than a wallpaper that may not move
  if (o.screen.video && navigator.connection && navigator.connection.saveData) o.screen = { image: o.screen.poster, pixel: o.screen.pixel };
  return import('/js/desk/desk.js').then((m) => m.desk(el, o)).then((d) => { if (el.dataset.light) d.light(el.dataset.light); });
}).catch((e) => console.warn('desk', e));                                // if the room cannot be drawn, the still picture stays

/* ---------- moving pictures: the clip is fetched when it is near and stops when it is not on screen ---------- */
for (const el of $$('.clip')) {
  const box = $('.clip-screen', el), img = $('img', box), picks = $$('.clip-pick button', el), turns = 'turn' in el.dataset;
  let v = null, seen = false, paused = reduced, stop = null, timer = 0, at = 0, close = false;
  const play = () => { if (v) (seen && !paused ? v.play().catch(() => {}) : v.pause()); };
  const load = (src) => {
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); v = null; }
    if (!src || paused) return;
    v = Object.assign(document.createElement('video'), { src, muted: true, loop: true, playsInline: true, preload: 'auto' });
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    const mine = v; v.addEventListener('playing', () => mine.classList.add('on'), { once: true });
    img.after(v); play();
  };
  const of = (e) => (phone && e.dataset.lite) || e.dataset.clip, src = () => of(picks.length ? picks[at] : el);
  const show = (i) => {
    at = i; const b = picks[i];
    picks.forEach((x, k) => x.setAttribute('aria-pressed', k === i));
    img.removeAttribute('srcset'); img.src = b.dataset.still; img.alt = b.dataset.alt; load(of(b));
  };
  const tick = () => { clearInterval(timer); if (turns && seen && !paused) timer = setInterval(() => show((at + 1) % picks.length), 4200); };
  picks.forEach((b, i) => b.addEventListener('click', () => { if (turns) hold(true); show(i); }));
  const hold = (on) => {
    paused = on; if (stop) { stop.setAttribute('aria-pressed', on); stop.setAttribute('aria-label', on ? 'Play the picture' : 'Stop the picture moving'); }
    if (!on && !v && close) load(src());
    play(); tick();
  };
  if (el.dataset.clip || turns) {
    stop = document.createElement('button'); stop.type = 'button'; stop.className = 'clip-stop'; box.append(stop); hold(paused);
    stop.addEventListener('click', () => hold(!paused));
    near(el, '350px', () => { close = true; load(src()); });
    watch(el, (on) => { seen = on; play(); tick(); });
  }
}

/* ---------- the lagoon that runs in the page ---------- */
for (const el of $$('.piece-lagoon')) near(el, '700px', () => import('/js/lagoon.js').then((m) => m.default(el)).catch((e) => console.warn('lagoon', e)));

/* ---------- another site in a frame, only once someone asks for it ---------- */
const roomy = (el) => el.clientWidth >= 560;                             // a phone gets the whole page to itself
function frame(box, o) {
  const w = +o.w || 1180, h = +o.h || 664, f = Object.assign(document.createElement('iframe'), { src: o.embed, title: o.title || 'Live demo', width: w, height: h });
  f.allow = 'autoplay; fullscreen';
  const fit = () => { f.style.transform = `scale(${box.clientWidth / w})`; };
  box.append(f); fit(); new ResizeObserver(fit).observe(box); f.focus({ preventScroll: true });
}
for (const el of $$('.frame[data-embed]')) {
  const go = $('.btn', el), start = () => { frame(el, el.dataset); go.remove(); };
  go.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || !roomy(el)) return; e.preventDefault(); start(); });
  /* you pressed Run it somewhere else on this site: do not ask again */
  if (location.hash === '#run' && document.referrer.startsWith(location.origin) && roomy(el)) start();
  addEventListener('hashchange', () => { if (location.hash === '#run' && go.isConnected && roomy(el)) start(); });
}
/* on the home page it opens where you pressed the button */
for (const el of $$('.in-place')) {
  const go = $('[data-run]', el.parentElement), box = $('.frame', el);
  if (!go) continue;
  go.setAttribute('aria-expanded', 'false');
  const open = (on) => { el.hidden = !on; go.setAttribute('aria-expanded', on); if (on) { frame(box, el.dataset); el.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' }); } else box.replaceChildren(); };
  go.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || innerWidth < 700) return; e.preventDefault(); if (el.hidden) open(true); else el.scrollIntoView({ block: 'center' }); });
  $('.in-place-row .btn', el).addEventListener('click', () => { open(false); go.focus(); });
}
for (const b of $$('.js-print')) { b.hidden = false; b.addEventListener('click', () => print()); }

/* ---------- before and after ---------- */
for (const el of $$('.compare')) {
  const box = $('.compare-in', el), r = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 100, step: .5, value: 50 }), g = document.createElement('i');
  r.setAttribute('aria-label', 'Slide between before and after'); g.className = 'grip';
  box.append(r, g); el.classList.add('on');
  r.addEventListener('input', () => box.style.setProperty('--x', r.value + '%'));
}

/* ---------- the room follows the project you are looking at ---------- */
const table = $('.home-table'), lit = $$('[data-lit]');
if (table && lit.length) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) table.style.setProperty('--lit', e.target.dataset.lit); }, { rootMargin: '-46% 0px -46% 0px' });
  lit.forEach((e) => io.observe(e));
}

/* ---------- Gremlets on the edge of the page. They walk, stop, sit, doze. Poke one and it jumps ----------
   Every strip has the same 37 frames: stand 0 to 10, walk 11 to 18, jump 19 and 20, fall 21 and 22, land 23 and 24, sleep 25 to 28, sit 29 to 36 */
const ACT = { stand: [0, 11, 7], walk: [11, 8, 11], sleep: [25, 4, 2.2], sit: [29, 8, 5], land: [23, 2, 9] };
for (const el of $$('[data-walk]')) {
  const mites = $$('.mite', el).map((b, i) => ({ b, art: $('i', b), i, x: 0, y: 0, vy: 0, dir: i % 3 ? 1 : -1, act: ['walk', 'stand', 'walk', 'sit', 'walk', 'walk', 'sleep', 'walk'][i % 8], t: i * .7, left: 1 + i * 1.1 }));
  let s = 5, W = 1, on = false, was = 0;
  const size = () => {
    const W0 = W; W = el.clientWidth; s = parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 5;
    for (const m of mites) m.x = W0 === 1 ? m.b.offsetLeft : m.x * W / W0;
    for (const m of mites) m.b.style.left = 0;
    draw(0);
  };
  const next = (m) => {
    const r = Math.random();
    m.act = m.act === 'walk' ? (r < .45 ? 'stand' : r < .8 ? 'sit' : 'walk') : m.act === 'sit' && r < .3 ? 'sleep' : 'walk';
    m.left = m.act === 'walk' ? 3 + Math.random() * 6 : m.act === 'sleep' ? 6 + Math.random() * 6 : 1.5 + Math.random() * 2.5; m.t = 0;
    if (m.act === 'walk' && Math.random() < .4) m.dir *= -1;
  };
  const draw = (dt) => {
    for (const m of mites) {
      if (!m.b.offsetParent && dt) continue;
      let f;
      m.t += dt; m.left -= dt;
      if (m.y > 0 || m.vy > 0) {
        m.vy -= 260 * dt; m.y = Math.max(0, m.y + m.vy * dt); f = m.vy > 0 ? 19 + (m.t * 9 | 0) % 2 : 21 + (m.t * 9 | 0) % 2;
        if (m.y === 0) { m.vy = 0; m.act = 'land'; m.t = 0; m.left = .22; }
      } else {
        if (m.left <= 0 && dt) next(m);
        const a = ACT[m.act]; f = a[0] + (m.t * a[2] | 0) % a[1];
        if (m.act === 'walk') { m.x += m.dir * s * 11 * dt; if (m.x < -s * 34) m.x = W; if (m.x > W + s * 2) m.x = -s * 32; }
      }
      m.b.style.transform = `translate3d(${Math.round(m.x / s) * s}px,${-Math.round(m.y) * s}px,0)`;
      m.art.style.transform = m.dir < 0 ? 'scaleX(-1)' : ''; m.art.style.setProperty('--f', f);
    }
  };
  const step = (now) => { if (!on) return; draw(Math.min(.05, (now - was) / 1000)); was = now; requestAnimationFrame(step); };
  size(); new ResizeObserver(size).observe(el);
  for (const m of mites) m.b.addEventListener('click', () => { if (reduced) { m.act = m.act === 'sit' ? 'stand' : 'sit'; m.t = 0; draw(0); return; } if (!m.y) { m.vy = 92; m.t = 0; } });
  if (!reduced) watch(el, (v) => { if (v && !on) { on = true; was = performance.now(); requestAnimationFrame(step); } else on = v; });
}
/* one of them sleeps on the edge of the hire sheet. It sits up when you come near */
for (const el of $$('[data-nap]')) {
  let f = 25, wake = false, t = 0; const home = el.parentElement;
  if (reduced) continue;
  home.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); wake = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.bottom) < 170; });
  home.addEventListener('pointerleave', () => { wake = false; });
  watch(el, (v) => { clearInterval(t); if (v) t = setInterval(() => { f = wake ? (f < 29 ? 29 : 29 + (f - 28) % 8) : (f > 28 ? 25 : 25 + (f - 24) % 4); el.style.setProperty('--f', f); }, 330); });
}

/* ---------- the fish in the O. They wander. Tap the bowl and they come for the food ---------- */
const tank = $('.tank');
if (tank) near(tank, '200px', () => {
  const say = $('.tank-say'), colours = ['#ff9a4d', '#ffe0b5', '#ffb46b', '#9fe3e6', '#ffd49b'];
  const fish = colours.map((c, i) => {
    const w = document.createElement('b'), e = document.createElement('span');
    e.textContent = '><>'; w.setAttribute('aria-hidden', 'true'); e.style.cssText = `display:block;color:${c};font-size:${[1, .72, .86, .6, .5][i]}em`;
    w.append(e); tank.append(w);
    return { w, x: .3 + i * .1, y: .45 + (i * .17) % .36, vx: (i % 2 ? -1 : 1) * .06, vy: 0, tx: .5, ty: .6, n: 0 };
  });
  let food = [], eaten = 0, W = 1, H = 1, on = false, was = 0;
  const size = () => { W = tank.clientWidth; H = tank.clientHeight; };
  const aim = (f, t) => {
    if (food.length) { const q = food.reduce((a, b) => (Math.hypot(b.x - f.x, b.y - f.y) < Math.hypot(a.x - f.x, a.y - f.y) ? b : a)); f.tx = q.x; f.ty = q.y; return 1; }
    if (t > f.n) { f.n = t + 1.5 + Math.random() * 3; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()); f.tx = .5 + Math.cos(a) * r * .33; f.ty = .58 + Math.sin(a) * r * .21; }
    return .28;
  };
  const step = (now) => {
    const t = now / 1000, dt = Math.min(.05, t - was); was = t;
    for (const q of food) { q.y += dt * .07; q.e.style.transform = `translate(${q.x * W}px,${q.y * H}px)`; }
    food = food.filter((q) => { if (q.y > .82) { q.e.remove(); return false; } return true; });
    for (const f of fish) {
      const s = aim(f, t), dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1;
      f.vx += (dx / d * .3 * s - f.vx) * dt * 2.6; f.vy += (dy / d * .16 * s - f.vy) * dt * 2.6; f.x += f.vx * dt; f.y += f.vy * dt;
      const m = food.findIndex((q) => Math.hypot(q.x - f.x, q.y - f.y) < .06);
      if (m >= 0) { food[m].e.remove(); food.splice(m, 1); eaten++; say.textContent = eaten === 1 ? 'One flake eaten.' : `${eaten} flakes eaten.`; }
      f.w.style.transform = `translate(${f.x * W}px,${f.y * H}px) translate(-50%,-50%) scaleX(${f.vx < 0 ? -1 : 1})`;
    }
    if (on && !reduced) requestAnimationFrame(step);
  };
  tank.addEventListener('click', (e) => {
    if (reduced) { say.textContent = 'Fed.'; return; }
    const r = tank.getBoundingClientRect(), cx = e.detail ? (e.clientX - r.left) / r.width : .5;
    for (let i = 0; i < 5; i++) { const n = document.createElement('i'); n.textContent = '*'; tank.append(n); food.push({ e: n, x: Math.max(.24, Math.min(.76, cx + (Math.random() - .5) * .22)), y: .3 + Math.random() * .05 }); }
  });
  size(); new ResizeObserver(size).observe(tank); requestAnimationFrame(step);
  if (!reduced) watch(tank, (v) => { if (v && !on) { on = true; requestAnimationFrame(step); } else on = v; });
});

/* ---------- release emails. Each one is forwarded by formsubmit.co. Without scripts the form posts there itself ---------- */
for (const f of $$('form.signup')) f.addEventListener('submit', (e) => {
  e.preventDefault();
  const say = $('.signup-say', f), btn = $('button', f), to = f.dataset.to;
  if (f.elements._honey.value) return;
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:') { say.textContent = 'This is a preview, so nothing was sent.'; return; }
  btn.disabled = true; say.textContent = 'Sending.';
  fetch('https://formsubmit.co/ajax/' + to, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: f.elements.email.value, list: 'Azoki Studios', _subject: 'Azoki Studios sign-up', _template: 'table' }) })
    .then((r) => r.json())
    .then((d) => { if (String(d.success) !== 'true') throw 0; say.textContent = 'Got it. You will hear from me when something ships.'; f.reset(); })
    .catch(() => { say.textContent = `That did not send. Try again in a bit, or write to ${to}.`; })
    .finally(() => { btn.disabled = false; });
});
