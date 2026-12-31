// What is on the monitor: a live wallpaper, a loop video or a picture. One thing at a time, and never more
// than one graphics context. When a wallpaper is put away its last frame stays, so the screen is never blank.
import { reduce } from '../../live/stage.js?v=235';
const NIGHT = { school: 26, whale: 29 }; // seconds into a wave to drop in at: the shark as it swims in, the whale just before it rises
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(kind, canvas, opt) { // like open() in live/stage.js, without the spare context it makes to try the browser first
  let L = null; try { const m = await import(new URL(`../../live/${kind}.js?v=235`, import.meta.url).href); L = new m.Live(canvas, { still: reduce, ...opt }); L.scenes = m.SCENES; await L.start(); return L; } catch (e) { console.warn('live wallpaper: ' + e.message); if (L && L.cv) L.cv.remove(); return null; }
}
const canvasOf = (L) => (L.kind === 'reef' ? L.cv.querySelector('canvas') : L.cv);

function end(L) { // stop a wallpaper and give its context back
  L.onlost = L.onscene = L.ontick = L.onsize2 = null; clearInterval(L.wait); L.see(false);
  if (L.kind === 'reef') { if (L.r) { L.r.destroy(); L.r = null; } else L.r = {}; } // in the middle of a rebuild: it sees this and throws the new one away
  else { const g = L.cv.getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  L.cv.remove();
}

export class Screen {
  constructor(mon) {
    this.mon = mon; this.pic = mon.querySelector('img') || mon.appendChild(Object.assign(new Image(), { alt: '' }));
    this.ice = document.createElement('canvas'); this.ice.className = 'desk-ice'; this.ice.hidden = true; this.pic.after(this.ice);
    this.L = null; this.vid = null; this.now = null; this.turn = 0; this.seen = true; this.level = 0; this.rects = []; this.dead = false; this.queue = Promise.resolve();
    this.hidden = () => this.L && this.L.wake(); document.addEventListener('visibilitychange', this.hidden);
  }
  get small() { return this.mon.offsetWidth < 760; }
  /* s: { live: { engine, scene, hour, weather }, still } or { video, poster } or { image, pixel, fit: 'contain' } */
  async show(s) {
    ++this.turn; this.now = s; this.fresh = true;
    if (s.live && this.L && this.L.kind === s.live.engine) return this.scene(s);
    if (s.live) { this.still(s.still); if (this.L) this.put(); return this.run(); }
    this.put(); this.dropVideo(); this.still(s.poster || s.image, s);
    if (s.video && !reduce) {
      const v = this.vid = Object.assign(document.createElement('video'), { src: s.video, muted: true, loop: true, playsInline: true, preload: 'auto' });
      v.setAttribute('aria-hidden', 'true'); v.style.opacity = 0; this.ice.after(v);
      v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); v.addEventListener('error', () => { if (this.vid === v) this.dropVideo(); });
      if (this.seen) v.play().catch(() => {});
    }
  }
  still(src, s = {}) {
    if (!src) return; this.mon.classList.toggle('contain', s.fit === 'contain'); this.pic.classList.toggle('pixel', !!s.pixel); this.mon.style.setProperty('--pic', s.fit === 'contain' ? `url("${src}")` : 'none');
    const u = new URL(src, document.baseURI).href; if (this.pic.currentSrc === u || this.pic.src === u) { this.fresh = true; return; }
    const i = new Image(), t = this.turn; i.onload = () => { if (t !== this.turn) return; this.pic.removeAttribute('srcset'); this.pic.src = u; this.fresh = true; if (!this.L) this.ice.hidden = true; }; i.src = u;
  }
  run() { return (this.queue = this.queue.then(() => this.start()).catch((e) => console.warn('desk: ' + e.message))); } // one at a time, so two wallpapers never hold a context together
  async start() {
    const off = () => this.dead || this.asleep || !this.now || !this.now.live; if (off() || this.failed || this.L && this.L.kind === this.now.live.engine) return;
    const s = this.now.live, k = s.engine, c = document.createElement('canvas'), small = this.small;
    c.className = 'desk-cv'; c.setAttribute('aria-hidden', 'true'); c.style.opacity = 0; this.ice.after(c);
    const L = await open(k, c, { box: this.mon, letters: k === 'sea' ? (small ? 9 : 12) : (small ? 6 : 8), scene: s.scene, at: NIGHT[s.scene], hour: s.hour, weather: s.weather || 'clear' });
    if (off() || this.now.live.engine !== k) { if (L) end(L); else c.remove(); return; }
    if (!L) { c.remove(); this.failed = true; this.onfail && this.onfail(k); return; }
    this.L = L; this.tune(L); L.onlost = () => { if (this.L !== L) return; this.L = null; L.cv.remove(); this.lostAt && performance.now() - this.lostAt < 2e4 ? (this.failed = true, this.onfail && this.onfail(k)) : setTimeout(() => this.now && this.now.live && this.run(), 1500); this.lostAt = performance.now(); };
    this.onopen && this.onopen(L); const n = this.now.live; if (L.id !== n.scene) L.scene(n.scene, NIGHT[n.scene]); L.hour(n.hour); if (n.weather && L.weather) L.weather(n.weather);
    L.see(this.seen); if (this.rects.length) L.icons(this.rects); this.quality(this.level);
    if (k !== 'reef') { L.ontick = () => queueMicrotask(() => { this.painted = performance.now(); this.ontick && this.ontick(L.cv); }); return this.up(L); }
    if (reduce) return this.up(L);
    // the lagoon is shown once its islands are up and its light is right, and again when it rebuilds itself for a slower computer
    const ready = () => { const r = L.r; if (this.L !== L) return; if (!r) return setTimeout(ready, 120); const f = r.frames, t = performance.now(), h = this.now.live.hour; if (h < 5.5 || h > 19.5) { r.env.night = 1; r.env.warm = 0; } const go = () => { if (this.L !== L) return; if (L.r !== r) return L.r ? ready() : setTimeout(go, 120); if (r.frames - f > 12 && r.water && r.water.B && r.water.mix > .6 || performance.now() - t > 16e3 && r.frames - f > 2) return this.up(L); setTimeout(go, 60); }; this.rects.length ? L.settled(go) : go(); };
    L.onsize2 = () => { L.cv.style.opacity = 0; if (this.late) { this.late = false; const n = this.now.live; L.scene(n.scene); L.hour(n.hour); } if (this.rects.length) L.icons(this.rects); this.quality(this.level); ready(); }; ready();
  }
  up(L) { L.cv.style.opacity = 1; this.fresh = true; this.onlive && this.onlive(L); setTimeout(() => { if (this.L === L) { this.ice.hidden = true; this.dropVideo(); } }, 700); }
  async scene(s) {
    const L = this.L, n = s.live, turn = this.turn; if (L.kind === 'reef' && !L.r) { this.late = true; this.still(s.still); return; } // it is rebuilding itself: tell it afterwards
    this.pic.src && this.still(s.still);
    if (L.kind === 'sea' && L.id !== n.scene) { L.cv.style.opacity = 0; await wait(reduce ? 0 : 280); if (turn !== this.turn || this.L !== L) return; L.scene(n.scene, NIGHT[n.scene]); this.icons(this.rects, true); L.cv.style.opacity = 1; }
    else if (L.id !== n.scene || L.wanted) L.scene(n.scene);
    if (L.weather) L.weather(n.weather || 'clear'); L.hour(n.hour);
  }
  hour(h) { if (this.now && this.now.live) this.now.live.hour = h; if (this.L) this.L.kind === 'reef' && !this.L.r ? (this.late = true) : this.L.hour(h); }
  weather(w) { if (this.now && this.now.live) this.now.live.weather = w; if (this.L && this.L.weather) this.L.weather(w); }
  icons(list, again) { this.rects = list; if (!this.L || this.L.kind === 'reef' && !this.L.r) return; if (again) this.L.ik = null; this.L.icons(list); }
  see(v) { this.seen = v; if (this.L) this.L.see(v); if (this.vid) v ? this.vid.play().catch(() => {}) : this.vid.pause(); }
  /* the frame on screen right now, as a plain canvas */
  grab(max = 1600) {
    const L = this.L, src = L ? canvasOf(L) : this.vid && this.vid.readyState > 1 ? this.vid : null; if (!src) return null;
    if (L) { try { L.kind === 'reef' ? L.r.step(.001) : L.kind === 'realm' ? L.R.draw(0) : L.S.draw(); } catch (e) { return null; } }
    const w = src.videoWidth || src.width, h = src.videoHeight || src.height, k = Math.min(1, max / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  put() { // put the wallpaper away, keep its picture
    const L = this.L; if (!L) return; const c = this.grab(1280); if (c) { this.ice.width = c.width; this.ice.height = c.height; this.ice.getContext('2d').drawImage(c, 0, 0); this.ice.hidden = false; } this.L = null; end(L);
  }
  sleep() { if (this.asleep) return; this.asleep = true; ++this.turn; this.put(); }
  wake() { if (!this.asleep) return; this.asleep = false; if (this.now && this.now.live && !this.L) this.run(); }
  dropVideo() { if (this.vid) { this.vid.pause(); this.vid.removeAttribute('src'); this.vid.load(); this.vid.remove(); this.vid = null; } }
  size() { clearTimeout(this.st); this.st = setTimeout(() => { const L = this.L, w = this.mon.offsetWidth, h = this.mon.offsetHeight; if (!L || !w || w === L.W0 && Math.abs(h - L.H0) < 5) return; L.W0 = w; L.H0 = h; L.size(); this.onsize && this.onsize(); }, 160); }
  tune(L) { // the paintings can be drawn at fewer dots per letter on a slow computer
    L.W0 = this.mon.offsetWidth; L.H0 = this.mon.offsetHeight; if (L.kind !== 'realm') return;
    L.size = () => { const w = this.mon.clientWidth, h = this.mon.clientHeight; if (!w || !h) return; L.pw = w; L.ph = h; L.R.resize(w, h, Math.min(devicePixelRatio || 1, [2, 1.25, 1, .75][this.level]), 0); if (L.still && L.id) L.R.draw(.1); };
  }
  quality(n) { const was = this.level; this.level = n; const L = this.L; if (!L) return; const fps = [30, 24, 18, 12][n]; if (L.kind === 'reef') { if (L.r) L.r.fps = fps; } else if (L.loop) L.loop.fps = fps; if (L.kind === 'realm' && n !== was) L.size(); }
  destroy() { this.dead = true; ++this.turn; document.removeEventListener('visibilitychange', this.hidden); if (this.L) { const L = this.L; this.L = null; end(L); } this.dropVideo(); }
}
