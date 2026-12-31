// The projects as icons on the monitor's desktop. Pick one up and move it: the island goes with it.
// One click opens a small window with the picture, the line, Open and Download.
import { OS } from '../../live/stage.js?v=236';
const here = import.meta.url, make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const PICS = ['codesea', 'coderealm', 'desktop-reef', 'hearthside', 'gremlets', 'codedlens', 'winterville', 'hyaline'], abs = (u) => (/^(https?:|\/)/.test(u) ? u : '/' + u);

export class Desktop {
  constructor(mon, o) {
    Object.assign(this, o, { mon, on: false, want: false, list: [] }); this.os = OS === 'win' || OS === 'other' ? 'win' : 'mac';
    this.box = make('div', 'dk'); this.box.hidden = true; mon.append(this.box);
    for (const p of o.projects) {
      const b = make('button', 'dk-i'), i = new Image(); b.type = 'button'; b.p = p; i.alt = ''; i.width = i.height = 56; i.decoding = 'async'; i.draggable = false; i.dataset.src = PICS.includes(p.id) ? new URL(`../../assets/desk/icons/${p.id}.webp`, here).href : abs(p.pic); i.className = p.pixel ? 'pixel' : ''; b.append(i, make('span', '', p.title)); b.setAttribute('aria-haspopup', 'dialog'); this.box.append(b); this.list.push(b); this.drag(b);
    }
    this.win = make('div', 'win'); this.win.hidden = true; this.win.setAttribute('role', 'dialog'); this.win.tabIndex = -1; o.host.append(this.win);
  }
  get busy() { return !this.win.hidden; }
  show(on) { if (on === this.on) { if (on) this.tell(); return; } this.on = on; this.box.hidden = !on; if (on) { this.list.forEach((b) => { const i = b.firstChild; if (!i.src) i.src = i.dataset.src; }); this.place(true); } else { this.close(true); this.send([]); } }
  place(keep) { // columns from the top right like a Mac, or the top left like Windows. A phone gets rows of four
    if (!this.on) return; const f = this.field(); if (f.w < 50) return; this.f = f; const phone = f.w < 700, cw = phone ? Math.min(92, (f.w - 12) / 4) : 104, ch = phone ? 88 : 104, per = phone ? 4 : Math.max(1, Math.min(4, Math.floor(f.h / ch))), top = this.mock ? (this.os === 'mac' ? 30 : 0) : 0;
    this.box.classList.toggle('phone', phone); if (this.top) { const t = this.top.style; t.left = f.x + 'px'; t.right = 'auto'; t.width = f.w + 'px'; t.top = this.os === 'mac' ? f.y - 14 + 'px' : 'auto'; t.bottom = this.os === 'mac' ? 'auto' : this.mon.offsetHeight - f.y - f.h + 'px'; }
    this.list.forEach((b, n) => {
      if (keep && b.moved) return this.put(b, b.x, b.y); b.moved = false; const a = Math.floor(n / per), c = n % per;
      if (phone) this.put(b, f.x + (f.w - cw * 4) / 2 + c * cw + (cw - 84) / 2, f.y + top + a * ch); else { const x = 26 + a * cw; this.put(b, this.os === 'mac' ? f.x + f.w - x - 88 : f.x + x, f.y + top + 8 + c * ch); }
    }); this.tell();
  }
  put(b, x, y) { const f = this.f; b.x = Math.max(f.x + 2, Math.min(f.x + f.w - 90, x)); b.y = Math.max(f.y, Math.min(f.y + f.h - 88, y)); b.style.transform = `translate(${b.x}px,${b.y}px)`; }
  rects() { return this.list.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), w: b.offsetWidth || 88, h: b.offsetHeight || 86 })); }
  tell() { if (this.on) this.send(this.rects()); }
  drag(b) {
    let s = null, last = 0; const end = () => { if (!s) return; s = null; b.classList.remove('held'); if (b.lifted) this.tell(); };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; const k = this.mon.getBoundingClientRect().width / this.mon.offsetWidth || 1; s = { x: e.clientX / k - b.x, y: e.clientY / k - b.y, X: e.clientX, Y: e.clientY, k }; b.lifted = false; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => { if (!s) return; if (!b.lifted && Math.hypot(e.clientX - s.X, e.clientY - s.Y) < 6) return; b.lifted = b.moved = true; b.classList.add('held'); this.put(b, e.clientX / s.k - s.x, e.clientY / s.k - s.y); const t = performance.now(); if (t - last > 120) { last = t; this.tell(); } });
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('click', () => { if (b.lifted) { b.lifted = false; return; } this.open(b.p.id, b); });
    b.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d) return; e.preventDefault(); b.moved = true; this.put(b, b.x + d[0], b.y + d[1]); this.tell(); });
  }
  tidy() { this.list.forEach((b) => { b.moved = false; }); this.place(); }
  open(id, from) {
    const b = this.list.find((x) => x.p.id === id), p = b && b.p, w = this.win; if (!p) return; this.from = from || b; this.list.forEach((x) => x.classList.toggle('open', x === b));
    const bar = make('div', 'win-bar'), shut = make('button', 'win-x'), pic = new Image(), say = make('div', 'win-say'), cta = make('p', 'cta'), dl = p.downloads.find((x) => x.os === { mac: 'Mac', win: 'Windows' }[OS]) || (OS === 'other' ? p.downloads[0] : null);
    shut.type = 'button'; shut.setAttribute('aria-label', 'Close'); shut.addEventListener('click', () => this.close()); const h = make('h3', '', p.title); h.id = 'winTitle'; bar.append(shut, h); w.setAttribute('aria-labelledby', 'winTitle');
    pic.src = abs(p.pic); pic.alt = p.alt; pic.className = p.pixel ? 'win-pic pixel' : 'win-pic'; say.append(make('p', 'win-kind', p.kind), make('p', 'win-line', p.line)); const link = (cls, url, text) => { const a = make('a', cls, text); a.href = url; return a; };
    cta.append(link('btn', p.url, 'Open')); if (dl) { const a = link('btn quiet', dl.url, `Download for ${dl.os}`); a.download = ''; cta.append(a); } else if (p.get) cta.append(link('btn quiet', p.get, /^Get it$/.test(p.getLabel) ? 'Download' : p.getLabel)); say.append(cta);
    w.replaceChildren(bar, pic, say); w.hidden = false; w.classList.remove('in'); void w.offsetWidth; w.classList.add('in'); w.focus({ preventScroll: true });
  }
  close(quiet) { if (this.win.hidden) return; this.win.hidden = true; this.list.forEach((x) => x.classList.remove('open')); if (!quiet && this.from) this.from.focus({ preventScroll: true }); }
  bar(on) { // a pretend menu bar or task bar, so you see it as it would be on your own computer
    this.mock = on; if (this.top) { this.top.remove(); clearInterval(this.ct); this.top = null; } this.list.forEach((b) => { b.moved = false; }); if (!on) return;
    const t = this.top = make('div', 'dk-bar'), swap = make('button', 'dk-os'), time = make('time'), left = make('span', 'dk-l'); swap.type = 'button'; t.append(left, swap, time); this.box.append(t);
    const draw = () => { t.dataset.os = this.os; swap.textContent = this.os === 'mac' ? 'Show me Windows' : 'Show me a Mac'; left.replaceChildren(...(this.os === 'mac' ? ['Desktop', 'File', 'Edit', 'View'].map((x) => make('i', '', x)) : [make('b'), make('b'), make('b')])); tick(); this.place(true); }, tick = () => { time.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
    swap.addEventListener('click', () => { this.os = this.os === 'mac' ? 'win' : 'mac'; draw(); this.tidy(); }); draw(); this.ct = setInterval(tick, 5000);
  }
}
