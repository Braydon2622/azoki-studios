// What the pages share: the demo loader, a mock desktop with icons you can drag, the download buttons and a framed demo.
const here = import.meta.url, V = new URL(here).search;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ua = navigator.userAgent, touch = matchMedia('(hover: none)').matches;
export const OS = /iPhone|iPad|Android/i.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'phone' : /Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : 'other';
export const TOUCH = touch;
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

/* ---------- the demo ---------- */
export async function open(kind, canvas, opt = {}) { // kind: 'realm' or 'sea'. Resolves to a running demo, or null where the browser can't draw it
  let L = null;
  try { if (!document.createElement('canvas').getContext('webgl2')) return null; const m = await import(new URL(`./${kind}.js${V}`, here).href); L = new m.Live(canvas, { still: reduce, ...opt }); L.scenes = m.SCENES; await L.start(); return L; }
  catch (e) { console.warn('live demo: ' + e.message); if (L && L.cv) L.cv.remove(); return null; }
}
export function follow(L, box) { // keeps a demo the right size and asleep when nobody can see it
  let w = box.clientWidth, h = box.clientHeight, t = 0;
  new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { const W = box.clientWidth, H = box.clientHeight; if (W && (W !== w || Math.abs(H - h) > 4)) { w = W; h = H; L.size(); L.onsize && L.onsize(); } }, 160); }).observe(box);
  document.addEventListener('visibilitychange', () => L.wake());
}

/* ---------- downloads ---------- */
// which of the new builds have passed their checks. Until then the button leads to the version that is out now
const READY = { win: true, mac: true }, OUT = { 'Desktop-Reef': 'https://braydon262.itch.io/desktop-reef', 'Code-Realm': 'https://braydon262.itch.io/code-realm', 'Code-Sea': 'https://braydon262.itch.io/code-sea' };
const file = (app, os) => (READY[os] ? new URL(`../download/${app}-${os === 'mac' ? 'Mac' : 'Windows'}.zip`, here).href : os === 'win' ? OUT[app] : new URL('../#bench', here).href);
const link = (app, os, cls, text) => `<a ${cls ? `class="${cls}"` : ''} href="${file(app, os)}"${READY[os] ? ' download' : os === 'win' ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
export function downloads(root = document) {
  root.querySelectorAll('[data-get]').forEach((b) => {
    const app = b.dataset.get, [win, mac] = (b.dataset.mb || '').split(','), small = b.dataset.small != null, a = OS === 'mac' ? 'mac' : 'win', z = a === 'mac' ? 'win' : 'mac', name = { mac: 'Mac', win: 'Windows' };
    const main = link(app, a, 'go', READY[a] || a === 'win' ? `Download for ${name[a]}` : small ? 'Mac: tell me when' : 'Tell me when the Mac version is out');
    if (OS === 'phone') {
      b.innerHTML = `<button class="go" type="button">${small ? 'Get it' : 'Send this page to my computer'}</button>${small ? '' : `<p class="alt">It runs on a computer: ${link(app, 'win', '', 'Windows')}${READY.mac ? ' or ' + link(app, 'mac', '', 'Mac') : ' now, Mac next'}.</p>`}`;
      b.querySelector('.go').addEventListener('click', async (e) => { const url = location.href.split('#')[0]; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied'; } } catch (x) { /* closed again */ } });
    } else if (small) b.innerHTML = main;
    else b.innerHTML = main + `<p class="alt">${READY[a] ? `Free, ${a === 'mac' ? mac : win} MB. ` : a === 'win' ? `Free. This gives you version 1. Version 2, the one running here, is ${READY.mac ? `out for ${link(app, 'mac', '', 'Mac')} and in final testing for Windows` : 'in final testing'}. ` : 'Free. It is in final testing. '}${a === 'win' && !READY.win && READY.mac ? '' : READY[z] ? `Also for ${link(app, z, '', name[z])}.` : z === 'win' ? `Out now for ${link(app, 'win', '', 'Windows')}.` : 'Mac is next.'}</p>`;
  });
}

/* ---------- a mock desktop ---------- */
const FOLDER = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 8a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#5d9ad6"/><path d="M3 15h42v17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#86bdf0"/></svg>',
  PAGE = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M12 2h17l8 8v28H12z" fill="#f4f1ea"/><path d="M29 2v8h8z" fill="#cfc9bb"/><path d="M17 17h15M17 22h15M17 27h10" stroke="#8d8778" stroke-width="1.6"/></svg>',
  PHOTO = '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="5" y="4" width="38" height="32" rx="2" fill="#f4f1ea"/><rect x="8" y="7" width="32" height="26" fill="#7fb4c9"/><path d="M8 33l10-13 8 9 5-5 9 9z" fill="#3f6b53"/><circle cx="32" cy="14" r="3" fill="#ffe08a"/></svg>',
  BIN = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M13 9h22l-2.500 28h-17z" fill="#dfe5e8"/><path d="M10 6h28v3H10zM20 3h8v3h-8z" fill="#b9c4c9"/><path d="M19 14l1 18M24 14v18M29 14l-1 18" stroke="#9aa7ad" stroke-width="1.500"/></svg>';
const ICONS = [['Projects', FOLDER], ['Photos', FOLDER], ['Recipes', FOLDER], ['Holiday.jpg', PHOTO], ['Notes', PAGE], ['Bin', BIN]];
export class Desk {
  constructor(root, L, opt = {}) {
    Object.assign(this, { root, L, opt }); this.os = opt.os || (OS === 'win' || OS === 'other' ? 'win' : 'mac'); this.on = false; this.list = [];
    this.box = el('<div class="dk"><div class="dk-bar"><span class="dk-l"></span><button type="button" class="dk-os"></button><time></time></div><div class="dk-field"></div></div>'); root.prepend(this.box); this.field = this.box.querySelector('.dk-field');
    ICONS.slice(0, innerWidth < 700 ? 4 : 6).forEach(([n, svg]) => { const i = el(`<button type="button" class="dk-i" aria-label="${n}, a sample icon you can drag">${svg}<span>${n}</span></button>`); this.field.append(i); this.list.push(i); this.drag(i); });
    this.box.querySelector('.dk-os').addEventListener('click', () => { this.os = this.os === 'mac' ? 'win' : 'mac'; this.place(); });
    const tick = () => { const d = new Date(), t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); this.box.querySelector('time').textContent = this.os === 'mac' ? d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + '  ' + t : t; }; this.tick = tick; tick(); setInterval(tick, 5000);
    this.place(); let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => this.place(true), 200); }).observe(this.field);
  }
  place(keep) {
    this.box.dataset.os = this.os; this.box.querySelector('.dk-os').textContent = this.os === 'mac' ? 'Show me Windows' : 'Show me a Mac'; this.box.querySelector('.dk-l').innerHTML = this.os === 'mac' ? '<b>Desktop</b><i>File</i><i>Edit</i><i>View</i>' : '<b class="sq"></b><i class="sq"></i><i class="sq"></i><i class="sq"></i>'; this.tick();
    const W = this.field.clientWidth, H = this.field.clientHeight, step = Math.min(104, (H - 20) / this.list.length), per = Math.max(1, Math.floor((H - 10) / Math.max(96, step)));
    this.list.forEach((i, k) => { if (keep && i.moved) { this.put(i, Math.min(i.x, W - 84), Math.min(i.y, H - 92)); return; } i.moved = false; const c = Math.floor(k / per), r = k % per, x = 14 + c * 92; this.put(i, this.os === 'mac' ? W - 84 - x : x, 12 + r * Math.max(96, step)); });
    this.tell();
  }
  put(i, x, y) { i.x = Math.max(4, x); i.y = Math.max(4, y); i.style.transform = `translate(${i.x}px,${i.y}px)`; }
  drag(i) {
    let s = null, t = 0; i.addEventListener('pointerdown', (e) => { s = { x: e.clientX - i.x, y: e.clientY - i.y }; i.setPointerCapture(e.pointerId); i.classList.add('held'); e.stopPropagation(); });
    i.addEventListener('pointermove', (e) => { if (!s) return; i.moved = true; this.put(i, Math.min(e.clientX - s.x, this.field.clientWidth - 84), Math.min(e.clientY - s.y, this.field.clientHeight - 92)); const n = performance.now(); if (n - t > 140) { t = n; this.tell(); } });
    const up = () => { if (!s) return; s = null; i.classList.remove('held'); this.tell(); this.ondrop && this.ondrop(); }; i.addEventListener('pointerup', up); i.addEventListener('pointercancel', up);
    i.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d) return; e.preventDefault(); i.moved = true; this.put(i, Math.min(i.x + d[0], this.field.clientWidth - 84), Math.min(i.y + d[1], this.field.clientHeight - 92)); this.tell(); });
  }
  rects() { const c = this.L.box.getBoundingClientRect(); return this.list.map((i) => { const r = i.getBoundingClientRect(); return { x: Math.round(r.left - c.left), y: Math.round(r.top - c.top), w: Math.round(r.width), h: Math.round(r.height) }; }); }
  tell() { if (this.on && this.L) this.L.icons(this.rects()); }
  show(on) { if (on === this.on) return; this.on = on; if (on) setTimeout(() => this.tell(), 60); else this.L.icons([]); }
}
// the wallpaper alone, over the visitor's whole screen, with the mock desktop on it
export function fullscreen(btns, onchange) {
  const B = document.body, set = (on) => { if (on === B.classList.contains('full')) return; const y = on ? scrollY : +B.dataset.y || 0; if (on) B.dataset.y = y; B.classList.toggle('full', on); onchange(on); if (!on) { scrollTo({ top: y, behavior: 'instant' }); document.fullscreenElement && document.exitFullscreen().catch(() => {}); } };
  btns.forEach((b) => b.addEventListener('click', () => { const on = !B.classList.contains('full'); set(on); const d = document.documentElement; if (on && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }));
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) set(false); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
}

/* ---------- a demo in a frame, for other pages ---------- */
// the reef also takes data-icons="9" (a pretend desktop) and data-words="selector" (sand rises under those words)
// <div data-azoki="sea realm" data-scene="school"><img poster></div>  buttons with [data-to="scene"] and [data-kind="realm"] inside data-with="selector" drive it
export function frames(root = document) {
  root.querySelectorAll('[data-azoki]').forEach((box) => {
    const kinds = box.dataset.azoki.split(' '), ctl = box.dataset.with ? root.querySelector(box.dataset.with) : box.parentElement, L = {}; let kind = kinds[0], want = box.dataset.scene, near = false, seen = false;
    const mark = () => { ctl.dataset.at = want || ''; ctl.querySelectorAll('[data-to]').forEach((b) => { b.setAttribute('aria-selected', String(b.dataset.to === want)); }); }, kinder = () => { ctl.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind))); ctl.querySelectorAll('[data-for]').forEach((n) => { n.hidden = n.dataset.for !== kind; }); box.dataset.now = kind; };
    const wake = async () => {
      for (const k in L) if (L[k] && L[k].see) { L[k].see(seen && k === kind); L[k].cv.style.opacity = k === kind ? 1 : 0; }
      if (!near || L[kind] !== undefined) return; const k = kind, c = document.createElement('canvas'); c.className = 'demo-cv'; c.setAttribute('aria-hidden', 'true'); c.style.opacity = 0; box.append(c); L[k] = null;
      const small = box.clientWidth < 620, o = await open(k, c, { box, letters: k === 'sea' ? (small ? 8 : 10) : (small ? 6 : 8), scene: want, hour: k === 'reef' ? null : k === 'sea' ? 12 : 17, icons: +box.dataset.icons || 0, words: box.dataset.words && root.querySelector(box.dataset.words) });
      if (!o) { c.remove(); box.classList.add('nolive'); return; } L[k] = o; follow(o, box); o.onscene = (s) => { if (k === kind) { want = s.id; mark(); } }; if (k === kind && want !== o.id && o.scenes.some((s) => s.id === want)) o.scene(want); o.cv.style.opacity = k === kind ? 1 : 0; o.see(seen && k === kind); box.classList.add('live');
    };
    const at = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) * box.clientWidth / r.width, (e.clientY - r.top) * box.clientHeight / r.height]; };
    box.addEventListener('pointermove', (e) => L[kind] && L[kind].point(...at(e))); box.addEventListener('pointerleave', () => L[kind] && L[kind].leave()); box.addEventListener('pointerdown', (e) => { const o = L[kind]; if (!o) return; o.point(...at(e)); if (o.kind !== 'reef' || e.pointerType === 'touch') return o.poke(...at(e)); e.preventDefault(); box.setPointerCapture(e.pointerId); o.press(...at(e)); });
    box.addEventListener('pointerup', (e) => { const o = L[kind]; if (o && o.kind === 'reef' && e.pointerType !== 'touch') o.release(...at(e)); });
    ctl.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => { want = b.dataset.to; mark(); const o = L[kind]; if (!o) { const im = box.querySelector('img'); if (im && b.dataset.still) im.src = b.dataset.still; return; } if (o.kind === 'sea') { o.cv.style.opacity = 0; setTimeout(() => { o.scene(want); o.cv.style.opacity = 1; }, 260); } else o.scene(want); }));
    ctl.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { if (kind === b.dataset.kind) return; kind = b.dataset.kind; want = b.dataset.first; kinder(); mark(); const im = box.querySelector('img'); if (im && b.dataset.still) im.src = b.dataset.still; wake(); }));
    kinder(); mark(); new IntersectionObserver(([e]) => { if (e.isIntersecting) near = true; seen = e.isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(box);
  });
}
