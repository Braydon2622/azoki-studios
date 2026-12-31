// The night desk. Every page of the site is this room, lit by whatever runs on the monitor.
//
//   import { desk } from '/js/desk/desk.js';
//   const d = await desk(el, { mode: 'home' | 'page', screen, glow: '#hex', lean: 0..1 });
//
// screen   what is on the monitor, one of:
//            { live: { engine: 'realm' | 'sea' | 'reef', scene: 'high-pass', hour: 23.6, weather: 'clear' }, still: 'picture.jpg' }
//            { video: 'loop.mp4', poster: 'loop.jpg' }
//            { image: 'cover.jpg', pixel: true, fit: 'contain' }     pixel keeps pixel art sharp, contain shows all of an odd shape
// glow     the light to start with, before the picture has been read
// lean     how far the camera has leaned in, 0 is the chair and 1 fills the page with the screen
//
// THE MARKUP. `el` is a complete still page without scripts. This file adds the room and the monitor behind it.
//   <section class="desk-page">                          css/desk.css gives it its height, a wall and a desk
//     <div class="desk-slot"><img src="cover.jpg" alt="…"></div>   where the monitor goes. The camera moves until the real
//     <div class="desk-words"> title, line, buttons </div>         monitor sits exactly on this box, at any size
//   </section>
//   Leave .desk-slot out and the monitor takes its place from `lean`, to the right of the words.
//   The project pages use the same thing as <div class="room" data-desk="{...}"> with .room-still and .room-mon inside.
//
// d.show(screen)  put something else on the monitor        d.light('#hex')  set the light by hand (null: read the screen again)
// d.see(bool)     tell it whether it can be seen            d.destroy()      give everything back
// It watches itself, too: off the page it stops drawing, and soon after it hands its graphics contexts back.
import { reduce } from '../../live/stage.js?v=235';
import { Room, LAYOUT, SCREEN_Z as Z } from './room.js';
import { Screen } from './screen.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const root = document.documentElement, make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
const LUM = [.2126, .7152, .0722];
export { reduce };
const page0 = (d) => d.mode === 'page' && reduce; // no zoom for people who asked for less motion

export async function desk(el, opt = {}) { const d = new NightDesk(el, opt); await d.begin(); return d; }

class NightDesk {
  constructor(el, opt) {
    Object.assign(this, { el, opt, mode: opt.mode || 'page', p: 0, lay: null, k: 1, end: { d: .7 }, seen: true, dirty: true, lampOn: 1, lampNow: 1, hot: [0, 0, 0], hotTo: 0, aim: [0, 0], sway: [0, 0], was: 0, looked: 0, slow: [], level: 0 });
    this.pin = el.querySelector('.desk-pin') || el; this.slot = opt.slot || el.querySelector('.desk-slot, .room-mon');
    this.mon = this.pin.querySelector('.desk-mon') || this.pin.insertBefore(make('div', 'desk-mon'), this.pin.firstChild);
    this.cv = this.pin.querySelector('.desk-room') || make('canvas', 'desk-room'); this.cv.setAttribute('aria-hidden', 'true'); this.mon.after(this.cv);
    this.cam = { x: 0, y: 0, z: 0, vx: 0, vy: 0, k: 1 }; this.now = Array.from({ length: 6 }, () => [.3, .3, .4]); this.to = this.now.map((c) => c.slice());
    this.tiny = document.createElement('canvas'); this.tiny.width = 12; this.tiny.height = 8; this.tc = this.tiny.getContext('2d', { willReadFrequently: true });
    this.screen = new Screen(this.mon); this.offs = []; this.steps = 76; this.fade = [0, 0]; this.ratio = 1.5;
  }
  on(t, e, f, o) { t.addEventListener(e, f, o); this.offs.push(() => t.removeEventListener(e, f, o)); }
  watch(o) { this.offs.push(() => o.disconnect()); return o; }

  async begin() {
    const { opt, screen } = this; if (opt.glow) this.light(opt.glow, true);
    screen.ontick = (cv) => { const t = performance.now(); if (this.p < .999 && t - this.looked > 220) { this.looked = t; this.look(cv); } };
    if (!opt.still) try { this.room = new Room(this.cv); } catch (e) { this.room = null; }
    if (this.dead) return; this.flat = !this.room; this.el.classList.toggle('flat', this.flat);
    if (this.room) { this.room.onready = () => { this.dirty = true; this.show1(); }; this.room.onfail = () => { this.pin.classList.remove('lit'); this.flat = true; }; this.on(this.cv, 'webglcontextlost', (e) => { e.preventDefault(); if (!this.room.gone) { this.room.ready = false; this.pin.classList.remove('lit'); setTimeout(() => { if (!this.dead && !this.room.gone) { this.room.gone = true; this.room.wake(); } }, 1200); } }); }
    if (this.flat && this.slot) { this.mon.classList.add('in-slot'); this.slot.append(this.mon); }
    if (opt.screen) this.show(opt.screen);
    if (!this.flat || this.mode === 'home') {
      this.size(); this.watch(new ResizeObserver(() => this.size())).observe(this.pin); if (this.slot) this.watch(new ResizeObserver(() => this.size())).observe(this.slot); document.fonts.ready.then(() => !this.dead && this.size());
    }
    if (!this.flat) {
      this.on(window, 'scroll', () => this.scrolled(), { passive: true });
      if (!reduce) { this.on(this.pin, 'pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) this.aim = [(e.clientX / innerWidth - .5) * 2, (.5 - e.clientY / innerHeight) * 2]; }); this.on(this.pin, 'pointerleave', () => { this.aim = [0, 0]; }); }
      this.tick = this.tick.bind(this); this.raf = requestAnimationFrame(this.tick);
    }
    this.watch(new IntersectionObserver((es) => this.see(es[es.length - 1].isIntersecting))).observe(this.pin);
  }
  show1() { // the still room stays until the monitor has something on it, so nobody sees a dark screen
    if (this.dead || this.room.gone || !this.room.ready) return; const s = this.screen; if (!this.lit && !s.pic.naturalWidth && !(s.L && +s.L.cv.style.opacity) && performance.now() < (this.limit ||= performance.now() + 8000)) { clearTimeout(this.st); this.st = setTimeout(() => this.show1(), 40); return; }
    if (!this.lit && !this.held && s.pic.naturalWidth) this.look(s.pic); // start in the right colours
    if (!this.lit) { this.now = this.to.map((c) => c.slice()); this.lit = true; } this.pin.classList.add('lit'); }

  /* ---------- the monitor ---------- */
  show(s) { this.held = false; this.screen.show(s); return this; }

  /* ---------- light: twelve by eight dots of the picture, boiled down to six lamps ---------- */
  look(src) {
    if (this.held) return; const c = this.tc, sw = src.naturalWidth || src.videoWidth || src.width, sh = src.naturalHeight || src.videoHeight || src.height, bw = this.mon.offsetWidth, bh = this.mon.offsetHeight; if (!sw || !bw) return;
    try { const s = Math.max(bw / sw, bh / sh), w = bw / s, h = bh / s; c.clearRect(0, 0, 12, 8); c.imageSmoothingQuality = 'high'; c.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, 12, 8); } catch (e) { return false; }
    const d = c.getImageData(0, 0, 12, 8).data, z = this.to.map(() => [0, 0, 0]); let all = 0, solid = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) { const i = (y * 12 + x) * 4, q = z[(y > 3 ? 3 : 0) + (x >> 2)]; solid += d[i + 3]; for (let n = 0; n < 3; n++) { const v = Math.pow(d[i + n] / 255, 2.2) / 16; q[n] += v; all += v * LUM[n] / 6; } }
    if (solid < 9000 || !all) return false; const g = .30 / (all + .035), sum = [0, 0, 0], rich = this.screen.L && this.screen.L.kind === 'reef' ? 1.25 : 1.8; // a dim picture still lights a room: eyes get used to it
    z.forEach((q, i) => { const l = q[0] * LUM[0] + q[1] * LUM[1] + q[2] * LUM[2]; const o = this.to[i]; for (let n = 0; n < 3; n++) o[n] = Math.max(.004, l + (q[n] - l) * rich) * g;
      const lime = Math.max(0, o[1] - Math.max(o[0], o[2])); o[0] += lime * .34; o[1] -= lime * .3; o[2] += lime * .1; for (let n = 0; n < 3; n++) sum[n] += o[n]; }); // a forest on the screen is not a green lamp
    this.glow(sum); return true;
  }
  glow(sum) { // the whole page takes its colour from --glow
    const mx = Math.max(...sum, .01), c = sum.map((v) => Math.round(255 * Math.pow(Math.max(0, v) / mx, 1 / 2.2) * .92 + 18)), o = this.shown || [0, 0, 0]; if (Math.abs(c[0] - o[0]) + Math.abs(c[1] - o[1]) + Math.abs(c[2] - o[2]) < 9) return;
    this.shown = c; root.style.setProperty('--glow', `rgb(${c})`); this.onglow && this.onglow(c);
  }
  light(hex, soft) {
    if (!hex) { this.held = false; this.screen.fresh = true; return; } const n = parseInt(hex.replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)), l = c[0] * LUM[0] + c[1] * LUM[1] + c[2] * LUM[2] + .02;
    this.held = !soft; this.to = this.to.map((o, i) => c.map((v) => Math.max(.004, v / l * .3 * [.9, 1.15, .9, .95, 1.1, .95][i]))); this.glow(this.to.reduce((a, q) => a.map((v, i) => v + q[i]), [0, 0, 0])); this.dirty = true;
  }

  /* ---------- the camera ---------- */
  size() {
    const W = this.W = this.pin.clientWidth, H = this.H = this.pin.clientHeight; if (!W || !H) return; const page = this.mode === 'page', n = !page && W / H < 1.1 ? 'tall' : 'wide', C = LAYOUT[n];
    if (C !== this.lay) { this.lay = C; this.name = n; this.el.dataset.view = n; if (this.room) this.room.use(n).catch((e) => { console.warn('desk: ' + e.message); this.onflat && this.onflat(); }); }
    let k = Math.min(C.V / H, C.V * C.asp / W); // the picture covers the page
    if (page && this.slot) {
      const a = this.pin.getBoundingClientRect(), b = this.slot.getBoundingClientRect(); this.box = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height }; k = Math.max(k, C.sw / b.width / Z / .98);
      const words = this.el.querySelector('.desk-words'), end = b.bottom - a.top; this.fade = words && words.getBoundingClientRect().top > b.bottom - 8 ? [end + 24, end + 170] : [H * .72, H]; // words under the monitor lie on plain dark
      this.end = { d: C.sw / (b.width * k) }; this.mon.style.width = b.width + 'px'; this.mon.style.height = b.width * C.sh / C.sw + 'px';
    } else {
      const slack = (C.V * C.asp - W * k) / 2; this.vx = C.cx; if (n === 'wide' && W * k < 1) this.vx = clamp(C.sw / 2 / Z + .03 - W * k / 2, C.cx - slack, C.cx + slack);
      const R = this.end.R = !this.flat && this.opt.fill ? this.opt.fill(W, H, n) : { w: W, h: H, y: 0 }; this.end.d = Math.min(C.sw / (R.w * k), C.sh / (R.h * k)) * .985;
      if (this.flat) { Object.assign(this, { k, vy: C.top - C.V / 2 }); Object.assign(this.cam, { x: 0, y: 0, z: 0, vx: this.vx, vy: this.vy }); this.crop = slack > .001 ? 50 + (this.vx - C.cx) / slack * 50 : 50; this.screen.size(); this.onmove && this.onmove(this); this.onsize && this.onsize(); return; }
      if (page) this.fade = [H * .72, H]; const at = page ? mix(Z, this.end.d, ease(0, 1, clamp(this.opt.lean ?? .3))) : this.end.d; this.mon.style.width = Math.round(C.sw / at / k) + 'px'; this.mon.style.height = Math.round(C.sh / at / k) + 'px'; this.at = at;
    }
    this.vy = C.top - C.V / 2; this.k = k; this.room.size(W, H, Math.min(devicePixelRatio || 1, this.ratio)); this.dirty = true; this.screen.size(); this.scrolled(true); this.place(); this.onsize && this.onsize();
  }
  scrolled(force) {
    const top = this.el.getBoundingClientRect().top, was = this.p; this.p = this.flat || page0(this) ? 0 : this.mode === 'home' ? (this.opt.full && this.opt.full() ? 1 : clamp(-top / (this.H * .95))) : clamp(-top / this.H);
    if (this.p !== was || force) { this.dirty = true; if (this.mode === 'home') this.rest(); }
  }
  rest() { // leaned right in, nobody sees the room: give its context back until the camera moves
    const r = this.room; if (!r) return; if (this.p > .995) { clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.p > .995) r.sleep(); }, 900); } else if (r.gone && this.seen) r.wake();
  }
  proj(X, h, y) { const c = this.cam, d = y - c.z; return [this.W / 2 + ((X - c.x) / d - c.vx) / this.k, this.H / 2 - ((h - this.lay.eye - c.y) / d - c.vy) / this.k, 1 / d / this.k]; } // metres in the room to pixels on the page
  place() {
    const { p, cam, W, H, lay, k, sway } = this; if (!lay) return; const up = lay.zc - lay.eye; let d, f;
    if (this.mode === 'home') {
      const e = p * p * (3 - 2 * p), R = this.end.R; d = Z * Math.pow(this.end.d / Z, e); f = (1 - d / Z) / (1 - this.end.d / Z);
      cam.vx = mix(this.vx, (W / 2 - R.w / 2) * k, f); cam.vy = mix(this.vy, (R.y + R.h / 2 - H / 2) * k, f);
    } else if (this.box) {
      const b = this.box; d = this.end.d * (1 - .07 * p); f = clamp((Z - d) / .7); cam.vx = (W / 2 - b.x) * k; cam.vy = up * (1 - f) / this.end.d - (H / 2 - b.y) * k;
    } else {
      d = this.at * (1 - .07 * p); f = clamp((1 - d / Z) / (1 - this.end.d / Z)); const right = Math.min(W * .97, W * .97) - lay.sw / d / k / 2; cam.vx = mix((W / 2 - right) * k, 0, f * f); cam.vy = mix(this.vy, 0, f);
    }
    cam.z = Z - d; cam.x = sway[0] * .014 * (1 - f); cam.y = mix(sway[1] * .008, up, f); this.f = f; this.d = d;
    const c = this.proj(0, lay.zc, Z), w = this.mon.offsetWidth, s = lay.sw / d / k / w; this.mon.style.transform = `translate(${(c[0] - w * s / 2).toFixed(2)}px,${(c[1] - this.mon.offsetHeight * s / 2).toFixed(2)}px) scale(${s.toFixed(5)})`; this.scale = s;
    this.onmove && this.onmove(this);
  }

  /* ---------- each frame ---------- */
  tick(t) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.tick); if (!this.seen) { this.was = t; return; }
    const gap = t - this.was, dt = Math.min(.1, gap / 1000 || 0), s = this.screen; this.was = t; let moving = 0; this.pace(gap);
    if (this.p < .999 && !this.held) { // the lagoon, a video and a picture are read here. The letter wallpapers tell us when they have painted
      if (s.fresh && !s.L && !s.vid && s.pic.complete && s.pic.naturalWidth) { s.fresh = false; this.look(s.pic); } else if (s.vid && s.vid.readyState > 1 && t - this.looked > 260) { if (this.look(s.vid)) { this.looked = t; s.fresh = false; } }
      else if (s.L && s.L.kind === 'reef' && +s.L.cv.style.opacity && t - this.looked > 260 && !this.peek) { // its canvas is empty between frames, so stand in line behind it and look in the same frame it paints
        this.peek = true; setTimeout(() => requestAnimationFrame(() => { this.peek = false; const src = this.screen.L && this.screen.L.kind === 'reef' && this.screen.L.cv.querySelector('canvas'); if (!this.dead && src && this.look(src)) { this.looked = performance.now(); this.screen.fresh = false; } }), 0);
      }
    }
    for (let i = 0; i < 6; i++) for (let c = 0; c < 3; c++) { const d = this.to[i][c] - this.now[i][c]; if (Math.abs(d) > .0015) { this.now[i][c] += d * (1 - Math.exp(-dt * 5)); moving = 1; } }
    for (let c = 0; c < 2; c++) { const d = this.aim[c] - this.sway[c]; if (Math.abs(d) > .002) { this.sway[c] += d * (1 - Math.exp(-dt * 4)); this.dirty = true; } }
    if (Math.abs(this.lampOn - this.lampNow) > .004) { this.lampNow += (this.lampOn - this.lampNow) * (1 - Math.exp(-dt * 9)); moving = 1; } if (Math.abs(this.hotTo - this.hot[2]) > .01) { this.hot[2] += (this.hotTo - this.hot[2]) * (1 - Math.exp(-dt * 10)); moving = 1; }
    if (!this.dirty && !moving) return; if (this.dirty) this.place(); this.dirty = false; const home = this.mode === 'home', hide = home && this.p > .998; this.cv.style.visibility = hide ? 'hidden' : ''; if (hide) return;
    this.cv.style.opacity = home ? 1 - ease(.93, .99, this.p) : 1; const c = this.cam;
    this.room.draw({ ...c, k: this.k, lay: this.lay, light: this.now, lamp: this.lampNow, hot: this.hot, steps: this.steps, fade: home ? null : this.fade });
  }
  pace(gap) { // too slow for too long: fewer dots, then fewer letters, then fewer frames
    if (gap > 1500 || document.hidden) { this.slow.length = 0; return; } const now = performance.now(); if (now < (this.hush || 0)) return; const q = this.slow; q.push(gap); if (q.length < 45) return;
    const m = q.slice().sort((a, b) => a - b)[22]; q.length = 0; if (m > 38 && this.level < 3) this.step(this.level + 1);
  }
  step(n) { this.level = n; this.hush = performance.now() + 2500; this.ratio = [1.5, 1, .8, .6][n]; this.steps = [76, 54, 38, 28][n]; this.screen.quality(n); if (this.W) this.room.size(this.W, this.H, Math.min(devicePixelRatio || 1, this.ratio)); this.dirty = true; }

  /* ---------- coming and going ---------- */
  see(v) {
    if (this.dead) return; this.seen = v; this.screen.see(v); clearTimeout(this.gt); this.hush = performance.now() + 2000; this.slow.length = 0;
    if (v) { this.dirty = true; this.screen.wake(); if (this.room && this.room.gone && !(this.mode === 'home' && this.p > .995)) this.room.wake(); } else this.gt = setTimeout(() => { this.screen.sleep(); if (this.room) this.room.sleep(); }, 700);
    this.onsee && this.onsee(v);
  }
  lamp(on) { this.lampOn = on ? 1 : 0; this.dirty = true; }
  spot(name) { const o = name && this.lay && this.lay.obj[name], C = this.lay; if (!o) { this.hotTo = 0; return; } this.hot[0] = (o[0] / o[2] - C.cx) / (C.V * C.asp) + .5; this.hot[1] = (C.top - (o[1] - C.eye) / o[2]) / C.V; this.hotTo = name === 'lamp' ? .25 : 1; }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.gt); clearTimeout(this.rt); clearTimeout(this.st); this.offs.forEach((f) => f()); this.screen.destroy(); if (this.room) this.room.sleep(); this.pin.classList.remove('lit'); }
}
