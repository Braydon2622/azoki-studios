/* Shared by the two letter figures (letter-match.js and letter-shadows.js).
   The alphabet, its measurements and a sheet that prints a grid of coloured letters on a 2D canvas.
   The type is the wallpapers' own, the same small font that live/realm.js and live/sea.js carry. */
const FONT = 'data:font/woff2;base64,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';

export const FACE = '"Azoki letters", RecM, ui-monospace, Menlo, Consolas, monospace';
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const fract = (x) => x - Math.floor(x);

let ready;
export function loadType() {
  return ready ||= new FontFace('Azoki letters', `url(${FONT})`, { weight: '600' }).load().then((f) => document.fonts.add(f)).catch(() => {});
}

/* one letter in one box, placed the way the wallpaper places it */
export function drawLetter(c, s, x, y, w, h) {
  c.save();
  c.font = `600 ${h * .84}px ${FACE}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.translate(x + w / 2, y + h * .77);
  c.scale(w / (h * .84 * .6), 1);
  c.fillText(s, 0, 0);
  c.restore();
}

/* Measure every letter once: how much ink falls in each of six zones, and in the whole box.
   As in the wallpaper, the zones are scaled so the heaviest ones reach 1. */
export function measure(letters, aspect = .6) {
  const h = 42, w = Math.round(h * aspect / 2) * 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true }), n = letters.length, zones = new Float32Array(n * 6), all = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; drawLetter(c, letters[k], 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h).data; let sum = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = d[(y * w + x) * 4] / 255; sum += v;
      zones[k * 6 + (y * 3 / h | 0) * 2 + (x * 2 / w | 0)] += v;
    }
    all[k] = sum / (w * h);
  }
  for (let i = 0; i < zones.length; i++) zones[i] /= w * h / 6;
  const top = [...zones].sort((a, b) => a - b)[Math.floor(zones.length * .985)] || 1;
  for (let i = 0; i < zones.length; i++) zones[i] = Math.min(1, zones[i] / top);
  return { letters, zones, all, n };
}

/* A sheet of letters. Give every box a letter, an ink colour and a paper colour, then print.
   Only the letters that changed are drawn again, so it stays light on a phone. */
export class Sheet {
  constructor(cv, letters, aspect = .6) {
    this.cv = cv; this.c = cv.getContext('2d'); this.letters = letters; this.aspect = aspect;
    this.mask = document.createElement('canvas'); this.m = this.mask.getContext('2d');
    this.atlas = document.createElement('canvas');
    this.inkCv = document.createElement('canvas'); this.papCv = document.createElement('canvas');
  }
  size(cols, rows, width) {
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.max(5, Math.round(width * dpr / cols)), ch = Math.round(cw / this.aspect);
    if (this.cols === cols && this.rows === rows && this.cw === cw) return false;
    Object.assign(this, { cols, rows, cw, ch, W: cols * cw, H: rows * ch });
    for (const v of [this.cv, this.mask]) { v.width = this.W; v.height = this.H; }
    for (const v of [this.inkCv, this.papCv]) { v.width = cols; v.height = rows; }
    this.inkD = this.inkCv.getContext('2d').createImageData(cols, rows); this.papD = this.papCv.getContext('2d').createImageData(cols, rows);
    this.ink = this.inkD.data; this.paper = this.papD.data; this.ink.fill(255); this.paper.fill(255);
    this.code = new Uint8Array(cols * rows); this.shown = new Uint8Array(cols * rows);
    const a = this.atlas, n = this.letters.length; a.width = cw * n; a.height = ch;
    const x = a.getContext('2d'); x.fillStyle = '#fff';
    for (let k = 0; k < n; k++) { x.save(); x.beginPath(); x.rect(k * cw, 0, cw, ch); x.clip(); drawLetter(x, this.letters[k], k * cw, 0, cw, ch); x.restore(); }
    return true;
  }
  /* puts the letters, in their ink, on the sheet. under: draws what lies below them (default: the paper) */
  print(under) {
    const { c, m, cw, ch, cols, W, H, code, shown } = this;
    for (let i = 0; i < code.length; i++) if (code[i] !== shown[i]) {
      const x = i % cols * cw, y = (i / cols | 0) * ch; shown[i] = code[i];
      m.clearRect(x, y, cw, ch); if (code[i]) m.drawImage(this.atlas, code[i] * cw, 0, cw, ch, x, y, cw, ch);
    }
    this.inkCv.getContext('2d').putImageData(this.inkD, 0, 0);
    c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = false; c.drawImage(this.inkCv, 0, 0, W, H);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(this.mask, 0, 0);
    c.globalCompositeOperation = 'destination-over';
    if (under) under(c); else { this.papCv.getContext('2d').putImageData(this.papD, 0, 0); c.drawImage(this.papCv, 0, 0, W, H); }
    c.globalCompositeOperation = 'source-over';
  }
}
