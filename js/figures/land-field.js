/* Working figure for Hearthside: an outline from hills.
   The village is the real one: land-field-engine.js holds the app's own files. This file adds the pretend desktop icons,
   the three maps of the field, and a small demonstration that runs until somebody touches it. */
import hearthside from './land-field-engine.js';

const ART = '/assets/figures/land-field/', HOUR = 17.55;   // late afternoon, always
const ICONS = [['Projects', 'folder', .30, .20], ['Notes', 'doc', .385, .20], ['Photos', 'image', .345, .375], ['Playlist', 'music', .66, .30], ['Taxes', 'folder', .76, .64], ['Trip', 'image', .20, .70], ['Browser', 'app', .50, .72]];
const SMALL = [['Projects', 'folder', .30, .20], ['Notes', 'doc', .47, .20], ['Photos', 'image', .72, .42], ['Playlist', 'music', .27, .62], ['Trip', 'image', .62, .80]];
const VIEWS = [
  ['Village', 'Drop an icon and a clearing opens around it. The change spreads out from the spot where you let go.'],
  ['Hills', 'Every icon adds a soft hill, and so does every path. Hills that are close together add up. The white line is the height where a clearing starts.'],
  ['Outline', 'Everything above that height is open ground. A little noise bends the hills first, so the line looks drawn by hand.'],
  ['Distance', 'How far every spot is from the line, one ring for every 8 pixels. A house or tree with its foot on open ground, or within 5 pixels of it, tucks away.'],
];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (t) => t * t * (3 - 2 * t);
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage') || el;
  let HS = null, st = null, dead = false, seen = false, raf = 0, last = 0, w = 0, h = 0, s = 1, view = 0, mix = 0, touched = false, ready = false, took = 0, live = false, lost = false;
  const cv = node('<canvas class="lf-land" aria-hidden="true"></canvas>'), desk = node('<div class="lf-desk" role="group" aria-label="Desktop icons. Drag one, or use the arrow keys, and the village makes room."></div>');
  const hand = node('<svg class="lf-hand" viewBox="0 0 28 32" aria-hidden="true"><path d="M9.2 28.6c-2-2.7-4.6-6.6-6-8.7-1.3-2 .6-3.8 2.5-2.6l2.8 2.2V6.2c0-2.7 3.7-2.7 3.7 0v7c.2-2 3.5-2 3.7.2.3-1.7 3.4-1.6 3.6.6.4-1.4 3.4-1.2 3.4 1.2v6.2c0 3-1 4.6-1.9 7.2z" fill="#fff8ec" stroke="#26160c" stroke-width="1.8" stroke-linejoin="round"/></svg>');
  const panel = node(`<div class="fx"><div class="fx-row"><div class="fx-seg lf-views" role="group" aria-label="What to show">${VIEWS.map((v, i) => `<button type="button" aria-pressed="${!i}" data-v="${i}">${v[0]}</button>`).join('')}</div>
    <button type="button" class="btn quiet lf-shuffle">Shuffle the icons</button></div>
    <p class="lf-say"></p><p class="fx-note lf-ms"></p></div>`);
  stage.append(cv, desk, hand); stage.after(panel);
  const segs = [...panel.querySelectorAll('[data-v]')], say = panel.querySelector('.lf-say'), msEl = panel.querySelector('.lf-ms');
  let items = [];

  /* ---------- icons ---------- */
  const rects = () => items.map((i) => ({ x: i.x, y: i.y, w: HS.ICON_W, h: HS.ICON_H }));
  const place = (i) => { i.el.style.transform = `translate(${i.x * s}px,${i.y * s}px)`; };
  function free(x, y, except) {   // nearest spot that is on the desktop and not on another icon
    const W = HS.ICON_W, H = HS.ICON_H, X = st.view.w - W - 4, Y = st.view.h - H - 4, ok = (a, b) => a >= 4 && b >= 4 && a <= X && b <= Y && items.every((o) => o === except || Math.abs(o.x - a) >= W || Math.abs(o.y - b) >= H);
    x = clamp(x, 4, X); y = clamp(y, 4, Y); if (ok(x, y)) return [x, y];
    for (let r = 6; r < 900; r += 6) for (let k = 0; k < 24; k++) { const a = x + Math.cos(k * .2618) * r, b = y + Math.sin(k * .2618) * r; if (ok(a, b)) return [a, b]; }
    return [x, y];
  }
  function icons() {
    const list = w < 600 ? SMALL : ICONS; if (items.length === list.length) return; desk.textContent = ''; items = [];
    for (const [name, kind, x, y] of list) {
      const b = node(`<button type="button" class="lf-icon"><svg viewBox="0 0 44 44" aria-hidden="true">${HS.GLYPHS[kind]}</svg><span>${name}</span></button>`), i = { el: b, name, fx: x, fy: y, x: 0, y: 0 };
      desk.append(b); items.push(i); let off = null, wait = 0;
      b.addEventListener('pointerdown', (e) => { if (e.button || !ready) return; mine(); const r = desk.getBoundingClientRect(); off = [(e.clientX - r.left) / s - i.x, (e.clientY - r.top) / s - i.y, i.x, i.y]; b.setPointerCapture(e.pointerId); b.classList.add('held'); });
      b.addEventListener('pointermove', (e) => { if (!off) return; const r = desk.getBoundingClientRect(); i.x = clamp((e.clientX - r.left) / s - off[0], -10, st.view.w - 60); i.y = clamp((e.clientY - r.top) / s - off[1], -10, st.view.h - 60); place(i); live = view > 0; if (reduced && live) { recount(); paint(); } });
      const drop = () => { if (!off) return; const moved = Math.hypot(i.x - off[2], i.y - off[3]) > 3; off = null; b.classList.remove('held'); live = false; if (moved) land(i); else { i.x = Math.round(i.x); place(i); } };
      b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
      b.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !ready) return; e.preventDefault(); mine(); clearTimeout(wait);
        i.x = clamp(i.x + d[0] * 24, 4, st.view.w - HS.ICON_W - 4); i.y = clamp(i.y + d[1] * 24, 4, st.view.h - HS.ICON_H - 4); place(i); if (view) recount(); if (reduced) paint(); wait = setTimeout(() => { if (!dead) land(i); }, 260);
      });
    }
  }
  function land(i) {   // let go: the village makes room, starting from here
    [i.x, i.y] = free(i.x, i.y, i); place(i); i.fx = i.x / st.view.w; i.fy = i.y / st.view.h;
    st.moved(rects(), reduced ? null : { x: i.x + HS.ICON_W / 2, y: i.y + HS.ICON_H / 2 }); count(); if (reduced) paint();
  }
  // the field alone, with the paths as they were: this is what runs while you drag with a map open
  const recount = () => { const t = performance.now(); st.world.field.update(rects(), [], st.world.lines, null, null); st.world.dirty = true; told(performance.now() - t); };
  function count() { const f = st.world.field, keep = [f.old.slice(), f.t, f.drop], t = performance.now(); f.update(rects(), [], st.world.lines, null, null); const ms = performance.now() - t; f.old.set(keep[0]); f.t = keep[1]; f.drop = keep[2]; told(ms); }   // timed on its own, then the ripple put back
  let toldAt = 0;
  function told(ms) { took = took ? took * .6 + ms * .4 : ms; const now = performance.now(); if (now - toldAt < 250 && toldAt) return; toldAt = now; const f = st.world.field; msEl.textContent = `Measured here: ${took < 10 ? took.toFixed(1) : Math.round(took)} ms to work out the field, ${(f.w * f.h).toLocaleString('en-US')} squares of 4 by 4 pixels.${view ? ' With a map open it is redone while you drag. The app only does it when you let go.' : ' This runs once each time you let go of an icon.'}`; }

  /* ---------- views ---------- */
  function show(v) { view = v; segs.forEach((b, i) => b.setAttribute('aria-pressed', i === v)); say.textContent = VIEWS[v][1]; el.classList.toggle('lf-map', v > 0); toldAt = 0; if (st) { if (v) st.renderer.ground.map = v; if (took) told(took); st.world.dirty = true; if (reduced) { mix = v ? 1 : 0; paint(); } } }
  const mine = () => { touched = true; say.setAttribute('aria-live', 'polite'); hand.style.opacity = 0; if (act) { act.el.classList.remove('held'); act = null; live = false; } };
  segs.forEach((b) => b.addEventListener('click', () => { mine(); show(+b.dataset.v); }));
  panel.querySelector('.lf-shuffle').addEventListener('click', () => {
    if (!ready) return; mine(); let far = null;
    for (const i of items) { i.x = -999; }
    for (const i of items) { [i.x, i.y] = free(30 + Math.random() * (st.view.w - 140), 20 + Math.random() * (st.view.h - 130), i); i.el.classList.add('slide'); place(i); far = i; }
    setTimeout(() => items.forEach((i) => i.el.classList.remove('slide')), 420); land(far);
  });

  /* ---------- left alone: a hand moves an icon, in the village first and then on each map ---------- */
  let act = null, idle = .7, turn = 0;
  const TOUR = [[3, .42, .52, 0], [2, .60, .16, 0], [3, .60, .40, 1], [0, .16, .30, 1], [3, .44, .42, 2], [2, .36, .40, 3], [0, .30, .16, 3], [3, .68, .30, 0]];
  function demo(dt) {
    if (!act) {
      if ((idle -= dt) > 0) return; const t = TOUR[turn++ % TOUR.length], i = items[t[0] % items.length]; if (t[3] !== view) { show(t[3]); idle = .8; turn--; return; }
      act = { el: i.el, i, x: i.x, y: i.y, tx: t[1] * st.view.w, ty: t[2] * st.view.h, t: -.35 }; hand.style.opacity = 1;
    }
    const a = act, i = a.i; a.t += dt; const k = ease(clamp(a.t / 1.05, 0, 1)); a.el.classList.toggle('held', a.t > 0 && a.t < 1.2);
    i.x = a.x + (a.tx - a.x) * k; i.y = a.y + (a.ty - a.y) * k - Math.sin(k * Math.PI) * 24; place(i); live = view > 0 && a.t > 0 && a.t < 1.05;
    hand.style.transform = `translate(${(i.x + 44) * s}px,${(i.y + 40) * s + (a.t < 0 ? -a.t * 60 : 0)}px)`;
    if (a.t > 1.2) { a.el.classList.remove('held'); hand.style.opacity = 0; act = null; live = false; idle = view ? 2.2 : 3.2; land(i); }
  }

  /* ---------- running ---------- */
  const paint = () => { if (!ready || lost) return; st.renderer.ground.mapMix = ease(mix); st.draw(0, HOUR, true); };
  let gap = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop); if (!ready || now - last < 30) return; const dt = Math.min(.06, (now - last) / 1000); last = now;
    if (!touched) demo(dt);
    const to = view ? 1 : 0; if (mix !== to) { mix = clamp(mix + (to ? dt : -dt) * 2.6, 0, 1); st.world.dirty = true; }
    if (live && ++gap % 2) recount();
    st.renderer.ground.mapMix = ease(mix); st.draw(dt, HOUR, false);
  }
  function size() {
    const a = stage.clientWidth, b = stage.clientHeight; if (!a || !HS || !st || dead || lost || (Math.abs(a - w) < 2 && Math.abs(b - h) < 2)) return; w = a; h = b;
    // the size of the screen decides where the village stands, so try a few sizes and take the one with the most houses
    let most = -1; const from = w < 600 ? 540 : w < 860 ? 960 : 1320; icons();
    for (let W = from; W <= from * 1.2; W += from * .025) { const H = h / w * W, t = new HS.World(W, H, HS.sprites); t.update(items.map((i) => ({ x: i.fx * W, y: i.fy * H, w: HS.ICON_W, h: HS.ICON_H })), null); const n = t.houses.reduce((a, o) => a + o.target, 0); if (n > most) { most = n; s = w / W; } }
    el.style.setProperty('--lf', s);
    const W = w / s, H = h / s; st.view.w = W; st.view.h = H; for (const i of items) { i.x = clamp(i.fx * W, 4, W - HS.ICON_W - 4); i.y = clamp(i.fy * H, 4, H - HS.ICON_H - 4); }
    for (const i of items) { [i.x, i.y] = free(i.x, i.y, i); place(i); }
    st.build(W, H, s * Math.min(devicePixelRatio || 1, 2, 1700 / w), rects()); st.settle(12); for (let i = 0; i < 4; i++) count(); took = 0; toldAt = 0; count(); if (ready) paint();
  }
  const fail = (e) => { if (dead) return; console.warn('land-field: ' + e.message); dead = true; ready = false; cancelAnimationFrame(raf); el.classList.remove('lf-on'); for (const n of [cv, desk, hand, panel]) n.remove(); };
  (async () => {
    HS = hearthside(ART); const sprites = HS.buildSprites(); await HS.loadArt(sprites); if (dead) return;
    st = HS.Stage(cv, sprites); st.renderer.releaseSprites(HS.allSprites(sprites)); await new Promise((ok) => st.renderer.ground.loadTextures(ok)); if (dead) return;
    size(); ready = true; paint(); show(view); el.classList.add('lf-on');
  })().catch(fail);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; ready = false; cancelAnimationFrame(raf); el.classList.remove('lf-on'); panel.hidden = true; });
  let later = 0; const ro = new ResizeObserver(() => { clearTimeout(later); later = setTimeout(size, 150); }); ro.observe(stage);
  const wake = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !reduced && !dead && !lost) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', wake); show(0);
  return {
    see(v) { seen = v; wake(); },
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(later); ro.disconnect(); document.removeEventListener('visibilitychange', wake); const gl = st && st.renderer.gl, x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); for (const n of [cv, desk, hand, panel]) n.remove(); el.classList.remove('lf-on', 'lf-map'); },
  };
}
