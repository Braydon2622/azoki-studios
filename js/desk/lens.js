// A reading glass for Code Realm. It asks the graphics card which letter each cell holds and sets it bigger.
import { reduce } from '../../live/stage.js?v=235';
const ZOOM = 5.4;
export class Lens {
  constructor(mon) {
    this.mon = mon; this.on = this.parked = false; this.cv = document.createElement('canvas'); this.cv.className = 'desk-lens'; this.cv.hidden = true; this.cv.setAttribute('aria-hidden', 'true'); mon.append(this.cv); this.x = this.y = this.tx = this.ty = 0;
    mon.closest('section').addEventListener('pointermove', (e) => { if (!this.on || e.target.closest && e.target.closest('.gal-band, .talk, .win')) return; if (e.pointerType === 'mouse' && !e.movementX && !e.movementY) return; const r = mon.getBoundingClientRect(), k = r.width / mon.offsetWidth; this.parked = false; this.tx = (e.clientX - r.left) / k; this.ty = (e.clientY - r.top) / k; if (reduce) requestAnimationFrame(() => this.draw(1e9)); });
  }
  show(L, area) {
    this.L = L; const was = this.on; this.on = !!L; this.cv.hidden = !L; this.parked = !!area; cancelAnimationFrame(this.raf); if (!L) return; this.size();
    if (area) { this.tx = area.x + area.w * .60; this.ty = area.y + area.h * .52; } if (!was) { if (!area && !this.tx) { this.tx = this.mon.offsetWidth * .5; this.ty = this.mon.offsetHeight * .42; } this.x = this.tx; this.y = this.ty; }
    let t0 = 0; const tick = (t) => { if (!this.on) return; const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; this.move(dt); this.draw(t); if (!reduce) this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick);
  }
  size() { this.S = this.cv.offsetWidth || 240; }
  move(dt) { const k = reduce ? 1 : 1 - Math.exp(-dt * 13); this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; this.cv.style.transform = `translate(${(this.x - this.S / 2).toFixed(1)}px,${(this.y - this.S / 2).toFixed(1)}px)`; }
  draw(now) {
    const A = this.L && this.L.R && this.L.R.L; if (!A || !A.cols || !A.F['cell' + A.flip] || A.gl.isContextLost()) return; if (reduce) this.move(1); if (now - (this.last || 0) < 40 && now < 1e8) return; this.last = now;
    const S = this.S, d = Math.min(devicePixelRatio || 1, 2), px = Math.round(S * d); if (this.cv.width !== px || this.cv.height !== px) this.cv.width = this.cv.height = px;
    const cw = A.cw / A.dpr, ch = A.ch / A.dpr, cx = this.x / cw, cy = this.y / ch, nx = Math.ceil(S / ZOOM / cw / 2) + 1, ny = Math.ceil(S / ZOOM / ch / 2) + 1, c0 = Math.floor(cx) - nx, r0 = Math.floor(cy) - ny, n = nx * 2 + 1, m = ny * 2 + 1, gl = A.gl, ink = new Uint8Array(n * m * 4), pap = new Uint8Array(n * m * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, A.F['cell' + A.flip]); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(c0, r0, n, m, gl.RGBA, gl.UNSIGNED_BYTE, ink); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(c0, r0, n, m, gl.RGBA, gl.UNSIGNED_BYTE, pap); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = this.cv.getContext('2d'), w = cw * ZOOM, h = ch * ZOOM; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, 7); c.clip(); c.fillStyle = '#05030a'; c.fillRect(0, 0, S, S); c.textAlign = 'center';
    for (let r = 0; r < m; r++) for (let q = 0; q < n; q++) {
      const i = (r * n + q) * 4, x = S / 2 + (c0 + q - cx) * w, y = S / 2 + (r0 + r - cy) * h; if (x > S || y > S || x + w < 0 || y + h < 0) continue;
      c.fillStyle = `rgb(${pap[i]},${pap[i + 1]},${pap[i + 2]})`; c.fillRect(x, y, w + 1, h + 1); const g = A.chars[ink[i + 3]]; if (!g || g === ' ') continue; const u = g.codePointAt(0);
      c.fillStyle = `rgb(${ink[i]},${ink[i + 1]},${ink[i + 2]})`; c.font = u > 12288 ? `500 ${h * .6}px "Letters kana"` : u > 5632 ? `500 ${h * .9}px "Letters rune"` : `600 ${h * .84}px "Letters mono"`; c.fillText(g, x + w / 2, y + h * .77);
    }
    c.restore(); c.lineWidth = 5; c.strokeStyle = '#1b1411'; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#ffd6a6'; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1.5, 0, 7); c.stroke();
  }
}
