// Write in the sky. The word is painted into the wallpaper's own picture, before the picture is turned into letters,
// and only where its sky is. So hills, riders and trees stand in front of it and the light treats it as part of the world.
import { reduce } from '../../live/stage.js?v=235';
const W = 1376, H = 768, wait = (ms) => new Promise((r) => setTimeout(r, ms)), art = (n) => new URL(`../../live/art/${n}.webp`, import.meta.url);
// from: where the open sky starts, on a wide screen. top: the gap over the word. room: how much of the height it may take. word and lit: its colour, and the light the scene throws on it
const WORLDS = {
  'caravan-road': { art: 'dune', top: .05, room: .34, word: '#f7f0ff', lit: '#ffdcae', far: 620 }, 'last-watch': { art: 'wall', top: .04, room: .3, word: '#e9e6ff', lit: '#ffd6dc', far: 700 }, vigil: { art: 'knight', top: .05, room: .36, word: '#f0fff8', lit: '#fff3c8', far: 620 },
  wanderer: { art: 'ronin', top: .04, room: .34, word: '#f2f6ff', lit: '#ffe6bd', far: 560 }, 'last-stand': { art: 'stand', top: .05, room: .34, word: '#efe9f4', lit: '#ffdf9f', far: 620 }, 'high-pass': { art: 'pass', top: .06, room: .22, from: .5, word: '#dfe9ff', lit: '#ffd9b0', far: 520 },
};
const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
export class Sky {
  constructor(L) { this.L = L; this.kept = {}; }
  async base(id) { // the untouched painting and its traced sky
    if (this.kept[id]) return this.kept[id]; const L = this.L, w = WORLDS[id]; await document.fonts.load('800 200px RecD'); L.R.program(id); while (!L.R.built(id)) await wait(40);
    const gl = L.R.gl, p = L.R.pic[id], mw = W / 4, mh = H / 4, px = new Uint8Array(mw * mh * 4), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p.T[3], 0); gl.readPixels(0, 0, mw, mh, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
    const im = await createImageBitmap(await (await fetch(art(w.art + '-bg'))).blob()), m = page(mw, mh), d = m.createImageData(mw, mh); for (let i = 0; i < mw * mh; i++) d.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (px[i * 4 + 3] / 255 - .35) / .4)); m.putImageData(d, 0, 0);
    return (this.kept[id] = { im, sky: m.canvas, px, mw, mh, sun: (window.CR.scenes[w.art] || {}).sun || [W * .7, H * .3] });
  }
  view(id) { const R = this.L.R, keep = R.w, was = R.s.drift; R.w = { ...R.w, sc: window.CR.scenes[WORLDS[id].art] }; R.s.drift = 0; const { v, f } = R.view(); R.w = keep; R.s.drift = was; return { x: (f[0] - v[0] / 2) * W, y: (f[1] - v[1] / 2) * H, w: v[0] * W, h: v[1] * H }; }
  /* seen: the part of the wallpaper that is on the page, as fractions. The word always fits inside it, on one line */
  hold(on) { // a tall screen drifts slowly across the painting. It stops while there is a word, so the word stays in the middle
    const s = this.L.R.s; if (on) Object.defineProperty(s, 'drift', { configurable: true, enumerable: true, get: () => 0, set() {} }); else if (Object.getOwnPropertyDescriptor(s, 'drift').get) Object.defineProperty(s, 'drift', { configurable: true, enumerable: true, writable: true, value: 0 });
  }
  async write(id, text, seen = { x: 0, y: 0, w: 1, h: 1 }) {
    const turn = this.turn = (this.turn || 0) + 1, w = WORLDS[id], b = await this.base(id); if (turn !== this.turn) return; this.hold(!!text); const a = this.view(id), v = { x: a.x + a.w * seen.x, y: a.y + a.h * seen.y, w: a.w * seen.w, h: a.h * seen.h }, t = page(W, H); if (w.from && v.w > v.h) { v.x += v.w * w.from; v.w *= 1 - w.from; }
    if (text) {
      t.font = '800 200px RecD, sans-serif'; t.letterSpacing = '-6px'; const m = t.measureText(text), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, up = m.actualBoundingBoxAscent, high = up + m.actualBoundingBoxDescent, k = v.w * (v.w > v.h ? .93 : .88) / wide, sy = Math.min(k * 1.15, v.h * w.room / high), sx = Math.min(k, sy * 1.12);
      t.fillStyle = '#fff'; t.save(); t.translate(v.x + (v.w - wide * sx) / 2 + m.actualBoundingBoxLeft * sx, v.y + v.h * w.top + up * sy); t.scale(sx, sy); t.fillText(text, 0, 0); t.restore();
      t.globalCompositeOperation = 'source-in'; t.fillStyle = w.word; t.fillRect(0, 0, W, H); t.globalCompositeOperation = 'source-atop'; const g = t.createRadialGradient(b.sun[0], b.sun[1], 40, b.sun[0], b.sun[1], w.far); g.addColorStop(0, w.lit); g.addColorStop(1, w.lit + '00'); t.fillStyle = g; t.fillRect(0, 0, W, H);
      t.globalAlpha = .07; t.drawImage(b.im, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'destination-in'; t.imageSmoothingQuality = 'high'; t.drawImage(b.sky, 0, 0, W, H);
    }
    const o = page(W, H); o.drawImage(b.im, 0, 0); o.drawImage(t.canvas, 0, 0); const s = page(b.mw, b.mh); s.drawImage(t.canvas, 0, 0, b.mw, b.mh); const sd = s.getImageData(0, 0, b.mw, b.mh).data, px = b.px.slice(); for (let i = 0; i < sd.length; i += 4) if (sd[i + 3] > 6) { px[i] = 0; px[i + 3] *= .3; } // clouds hold still where the word is
    const L = this.L, gl = L.R.gl, p = L.R.pic[id]; if (gl.isContextLost()) return; if (!reduce && L.id === id) L.R.L.change();
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.bindTexture(gl.TEXTURE_2D, p.T[0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, o.canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, p.T[3]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b.mw, b.mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D); if (reduce && L.id === id) L.paint();
  }
}
