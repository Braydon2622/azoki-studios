/* Which letter goes in this box? Code Realm's own test, written small.
   The real one is a shader (live/realm.js) that asks this question 34,560 times a frame.
   Here a corner of one painting is matched on the CPU, so every step can be shown. */
import { loadType, measure, Sheet, FACE, clamp, mix, smooth, fract } from './letters.js';

const PAINTING = '/assets/figures/letter-match-painting.webp', PW = 1376, PH = 768;
const STEP = [6.4, 6.4 / .6];                        // how much of the painting one box covers
/* the settings the wallpaper ships with */
const HOLD = .1, PAPER = .3, GAMMA = .72, FULL = .84, VARY = 1.15;
const EXPOSURE = 1.12, TICK = 1000 / 15;
const LETTERS = [' ', ...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((s) => s !== '2')];
/* on flat paint the wallpaper keeps to a calmer alphabet, on an edge it may use every key */
const CALM = new Set(` .,:;-~^"'=+<>coesaznuvxwmrtCOSZGDQ@&$%#gq9853604pdbBRPEKXHAUkhy{}[]`);
const calm = LETTERS.map((s) => CALM.has(s));
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
const h31 = (x, y, z) => { x = fract(x * .1031); y = fract(y * .103); z = fract(z * .0973); const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33); x += d; y += d; z += d; return fract((x + y) * z); };
const show = (s) => (s === ' ' ? 'a space' : `“${s}”`);

const HTML = `
<div class="lm">
  <div class="lm-main">
    <div class="lm-views" role="group" aria-label="What to look at">
      <button type="button" data-v="paint"><i>The </i>painting</button><button type="button" data-v="tone"><i>By </i>brightness</button><button type="button" data-v="both"><i>Side by side</i><u>both</u></button><button type="button" data-v="shape"><i>By </i>shape</button>
    </div>
    <div class="lm-screen">
      <canvas class="lm-cv" role="img" aria-label="A dragon breathing fire, drawn in letters. On the left the letters are chosen by brightness, on the right by shape."></canvas>
      <b class="lm-tag" data-side="tone">By brightness</b><b class="lm-tag" data-side="shape">By shape</b>
      <button type="button" class="lm-cell" aria-label="The picked box. Arrow keys move it."></button>
      <div class="lm-div"><button type="button" role="slider" aria-label="Divider between brightness and shape" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></button></div>
    </div>
    <div class="lm-hold">
      <button type="button" class="lm-switch" role="switch" aria-checked="true"><i></i><span>Hold on to letters</span></button>
      <div class="lm-rates">
        <p>Letters that change every second</p>
        <dl><div data-r="on"><dt>Holding on</dt><dd><s></s><b>0</b></dd></div><div data-r="off"><dt>Not holding</dt><dd><s></s><b>0</b></dd></div></dl>
      </div>
    </div>
  </div>
  <div class="lm-side">
    <div class="lm-map">
      <p>Drag the frame</p>
      <div class="lm-paint"><canvas></canvas><button type="button" class="lm-frame" aria-label="The part of the painting that is matched. Arrow keys move it."></button></div>
    </div>
    <div class="lm-why">
      <p>${matchMedia('(hover: none)').matches ? 'Tap' : 'Point at'} a letter to see why it won</p>
      <ol class="lm-tiles"><li><canvas></canvas><span>Paint</span></li><li><canvas></canvas><span data-six>Samples</span></li><li><canvas></canvas><span>Letter</span></li></ol>
      <ol class="lm-near" aria-label="The closest letters. Smaller is closer."></ol>
      <p class="lm-say"></p>
    </div>
  </div>
</div>`;

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage'), cap = el.querySelector('figcaption'), before = [...stage.childNodes];
  const box = document.createElement('div'); box.innerHTML = HTML;
  const root = box.firstElementChild, $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const note = document.createElement('p'); note.className = 'fig-note';
  note.textContent = 'This is the wallpaper\'s own rule, rewritten small in JavaScript, with the letters on your keyboard. A box lights up when its letter changes. The wallpaper also swaps a few letters on purpose. I left that out here, so the count is only the itch.';
  const off = new AbortController(), on = (t, k, f, o) => t.addEventListener(k, f, { signal: off.signal, ...o });

  let G, noise, sheet, paint, buf, seen = false, dead = false, raf = 0, last = 0, t = 0, ticks = 0;
  let C = 0, R = 0, frame = [285, 34], pin = null, sel = [0, 0], view = 'both', hold = true, div = .5, divTo = .5, touched = false, sweep = 0;
  let tone, held, free, flash, hits = [], rate = { on: 0, off: 0 }, skip = 0;
  const T = new Float32Array(6), L = new Float32Array(6), S = new Float32Array(18), E = new Float32Array(LETTERS.length);
  const O = { edge: 0, dens: 0, avg: [0, 0, 0], dark: [0, 0, 0], lite: [0, 0, 0], lo: 0, k: 0 };

  /* ---------- the painting, in linear light, at half size ---------- */
  const BW = PW / 2, BH = PH / 2;
  function read(img) {
    const c = document.createElement('canvas'); c.width = BW; c.height = BH; const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, BW, BH); const d = x.getImageData(0, 0, BW, BH).data;
    const lut = new Float32Array(256).map((_, i) => (i / 255) ** 2.2 * EXPOSURE); buf = new Float32Array(BW * BH * 3);
    for (let i = 0, j = 0; i < d.length; i += 4) { buf[j++] = lut[d[i]]; buf[j++] = lut[d[i + 1]]; buf[j++] = lut[d[i + 2]]; }
  }
  /* wind in the cloth, a flicker in the light: enough for the best letter to keep changing its mind */
  function sample(px, py, o) {
    const w = .3 * Math.sin(t * 2.1 + px * .021 + py * .034) + .1 * Math.sin(t * 4.7 - px * .043 + py * .019), v = .15 * Math.sin(t * 2.9 + px * .031);
    const x = clamp((px + w) / 2 - .5, 0, BW - 1.01), y = clamp((py + v) / 2 - .5, 0, BH - 1.01), X = x | 0, Y = y | 0, a = x - X, b = y - Y, i = (Y * BW + X) * 3, j = i + BW * 3;
    const f = 1 + .04 * Math.sin(t * 6.3 + px * .013) + .02 * Math.sin(t * 11 - py * .021);
    for (let k = 0; k < 3; k++) S[o + k] = ((buf[i + k] * (1 - a) + buf[i + 3 + k] * a) * (1 - b) + (buf[j + k] * (1 - a) + buf[j + 3 + k] * a) * b) * f;
    const m = Math.max(S[o], S[o + 1], S[o + 2]); if (m > .8) { const e = (.8 + .2 * (1 - Math.exp(-(m - .8) * 3))) / m; S[o] *= e; S[o + 1] *= e; S[o + 2] *= e; }
  }
  /* six samples in, the shape we want out: the shader, line by line */
  function look(q, r) {
    let lo = 9, hi = -9; const a = O.avg; a[0] = a[1] = a[2] = 0;
    for (let i = 0; i < 6; i++) {
      sample(frame[0] + (q + ((i & 1) + .5) / 2) * STEP[0], frame[1] + (r + ((i >> 1) + .5) / 3) * STEP[1], i * 3);
      for (let k = 0; k < 3; k++) a[k] += S[i * 3 + k] / 6;
      L[i] = Math.pow(clamp(lum(S[i * 3], S[i * 3 + 1], S[i * 3 + 2])), .4545); lo = Math.min(lo, L[i]); hi = Math.max(hi, L[i]);
    }
    const k = hi - lo, edge = smooth(.07, .22, k), A = Math.pow(clamp(lum(...a)), .4545), dens = A < .035 ? 0 : mix(.14, FULL, Math.pow(A, GAMMA)), thr = (lo + hi) / 2;
    const { dark, lite } = O; dark.fill(0); lite.fill(0); let nd = 0, nl = 0;
    for (let i = 0; i < 6; i++) { const to = L[i] <= thr ? (nd++, dark) : (nl++, lite); for (let c = 0; c < 3; c++) to[c] += S[i * 3 + c]; }
    for (let c = 0; c < 3; c++) { dark[c] /= nd || 1; lite[c] = nl ? lite[c] / nl : a[c]; }
    for (let i = 0; i < 6; i++) T[i] = mix(dens, (L[i] - lo) / Math.max(k, .001) * mix(.72, .95, A), edge);
    O.edge = edge; O.dens = dens; O.lo = lo; O.k = k;
  }
  /* by shape: the letter whose six numbers sit closest */
  function nearest(i) {
    const z = G.zones, n = G.n, luck = mix(VARY, VARY * .07, O.edge), any = O.edge >= .5; let best = 1e9, b = 0;
    if (O.dens === 0 && O.edge < .3) { E.fill(9); E[0] = 0; return 0; }
    for (let k = 0, j = 0; k < n; k++, j += 6) {
      if (!any && !calm[k]) { E[k] = 9; continue; }
      const a0 = T[0] - z[j], a1 = T[1] - z[j + 1], a2 = T[2] - z[j + 2], a3 = T[3] - z[j + 3], a4 = T[4] - z[j + 4], a5 = T[5] - z[j + 5];
      const e = a0 * a0 + a1 * a1 + a2 * a2 + a3 * a3 + a4 * a4 + a5 * a5 + noise[i * n + k] * luck;
      E[k] = e; if (e < best) { best = e; b = k; }
    }
    return b;
  }
  /* by brightness: the usual way. One average, and the letter with that much ink */
  function byInk() { let best = 9, b = 0; for (let k = 0; k < G.n; k++) { const e = Math.abs(ink[k] - O.dens); if (e < best) { best = e; b = k; } } return O.dens === 0 ? 0 : b; }
  let ink;

  /* ink and paper: ink where the letter is, paper where it is not, and together the light that was there */
  function colour(i, k, edge, hot) {
    const { ink: I, paper: P } = sheet, bc = G.all[k], o = i * 4, { avg, dark, lite } = O;
    let li = 0, two = 1; const p = [0, 0, 0], n = [0, 0, 0];
    for (let c = 0; c < 3; c++) { p[c] = mix(mix(avg[c], dark[c], edge) * PAPER, dark[c] * mix(.5, 1, PAPER), edge); n[c] = (avg[c] - (1 - bc) * p[c]) / Math.max(bc, .06); }
    if (edge > 0) { li = lum(Math.max(n[0], 0), Math.max(n[1], 0), Math.max(n[2], 0)); const lb = lum(...lite); two = Math.max(li, lb) / Math.max(lb, .004); }
    for (let c = 0; c < 3; c++) {
      let a = mix(n[c], lite[c] * two, edge), b = p[c]; const over = Math.max(a - 1, 0); a = clamp(a); b = Math.min(1, b + over * bc / Math.max(1 - bc, .2) * .75);
      if (k === 0) a = b = avg[c];
      I[o + c] = 255 * mix(Math.pow(a, .4545), HOT[1][c], hot); P[o + c] = 255 * mix(Math.pow(b, .4545), HOT[0][c], hot * .8);
    }
  }
  const HOT = [[1, .62, .25], [.08, .04, .02]];

  function step(count) {                       // one round of choosing, for every box
    t += TICK / 1000; let a = 0, b = 0; const n = G.n;
    for (let r = 0, i = 0; r < R; r++) for (let q = 0; q < C; q++, i++) {
      look(q, r); tone[i] = byInk();
      const k = nearest(i), was = held[i];
      if (free[i] !== k) { if (free[i] >= 0) { b++; if (!hold) flash[i] = 1; } free[i] = k; }
      if (was < 0 || E[k] + HOLD <= E[was]) { if (was >= 0 && was !== k) { a++; if (hold) flash[i] = 1; } held[i] = k; }
      if (sheet.code.length) { const s = q < cut ? tone[i] : hold ? held[i] : free[i], f = q < cut || view === 'paint' ? 0 : flash[i]; sheet.code[i] = s; colour(i, s, q < cut ? 0 : O.edge, f > .12 ? f * .85 : 0); }
      flash[i] *= .62;
    }
    ticks++; if (count) { hits.push(a, b); if (hits.length > 90) hits.splice(0, 2); }
    return n;
  }
  let cut = 0;
  const restart = () => { tone.fill(0); held.fill(-1); free.fill(-1); flash.fill(0); skip = 2; };

  function draw() {
    const c = sheet.c, { W, H, cw, ch } = sheet;
    if (view === 'paint') { c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(paint, frame[0], frame[1], C * STEP[0], R * STEP[1], 0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
    else sheet.print();
    const x = sel[0] * cw, y = sel[1] * ch, d = W / sheet.cv.clientWidth || 1, g = 3 * d;
    c.lineWidth = 7 * d; c.strokeStyle = '#080504'; c.strokeRect(x - g, y - g, cw + 2 * g, ch + 2 * g);
    c.lineWidth = 3 * d; c.strokeStyle = '#ffb46b'; c.strokeRect(x - g, y - g, cw + 2 * g, ch + 2 * g);
  }

  /* ---------- why this letter ---------- */
  const tiles = $$('.lm-tiles canvas'), TW = 120, TH = 200;
  function why() {
    const [q, r] = sel, i = r * C + q, side = q < cut && view !== 'paint'; look(q, r);
    const best = side ? byInk() : nearest(i), k = side ? tone[i] : hold ? Math.max(0, held[i]) : Math.max(0, free[i]);
    const [a, b, d] = tiles.map((c) => c.getContext('2d')), num = (c, v, x, y, dark) => { c.fillStyle = dark ? '#140c07' : '#fff3e6'; c.font = '600 21px Rec, sans-serif'; c.textAlign = 'center'; c.fillText(v.toFixed(2).replace(/^0/, ''), x, y); };
    a.imageSmoothingEnabled = true; a.drawImage(paint, frame[0] + q * STEP[0], frame[1] + r * STEP[1], STEP[0], STEP[1], 0, 0, TW, TH);
    for (let j = 0; j < 6; j++) { const x = (j & 1) * 60 + 30, y = (j >> 1) * TH / 3 + TH / 6; a.beginPath(); a.arc(x, y, 7, 0, 7); a.fillStyle = `rgb(${[0, 1, 2].map((c) => 255 * Math.pow(clamp(S[j * 3 + c]), .4545) | 0)})`; a.fill(); a.lineWidth = 5; a.strokeStyle = '#080504'; a.stroke(); a.lineWidth = 2.5; a.strokeStyle = '#fff3e6'; a.stroke(); }
    for (let j = 0; j < 6; j++) { const x = (j & 1) * 60, y = (j >> 1) * TH / 3, v = side ? O.dens : T[j], g = 18 + 228 * v | 0; b.fillStyle = `rgb(${g},${g * .95 | 0},${g * .88 | 0})`; b.fillRect(x, y, 60.5, TH / 3 + .5); if (!side) num(b, v, x + 30, y + TH / 6 + 7, v > .5); }
    if (side) num(b, O.dens, TW / 2, TH / 2 + 8, O.dens > .5);
    d.fillStyle = '#17100c'; d.fillRect(0, 0, TW, TH);
    if (!side) for (let j = 0; j < 6; j++) { d.fillStyle = `rgba(255,180,107,${G.zones[k * 6 + j] * .42})`; d.fillRect((j & 1) * 60, (j >> 1) * TH / 3, 60.5, TH / 3 + .5); }
    else { d.fillStyle = `rgba(255,180,107,${ink[k] * .42})`; d.fillRect(0, 0, TW, TH); }
    d.save(); d.beginPath(); d.rect(0, 0, TW, TH); d.clip(); d.fillStyle = '#fff3e6'; d.shadowColor = 'rgba(8,5,4,.6)'; d.shadowBlur = 8; d.font = `600 10px ${FACE}`; letter(d, LETTERS[k]); d.restore();
    $('[data-six]').textContent = side ? 'Average' : 'Samples';

    const e = (n) => (side ? Math.abs(ink[n] - O.dens) : E[n]), list = LETTERS.map((_, n) => n).sort((x, y) => e(x) - e(y)).slice(0, 5); if (!list.includes(k)) list[4] = k;
    const top = Math.max(e(list[4]), .001); rows.forEach((o, n) => { const g = list[n]; o.li.classList.toggle('on', g === k); o.b.textContent = LETTERS[g] === ' ' ? '\u00a0' : LETTERS[g]; o.s.style.transform = `scaleX(${clamp(e(g) / top, .02)})`; o.em.textContent = e(g).toFixed(side ? 3 : 2); });
    const rival = list.find((n) => n !== k), gap = Math.abs(E[rival] - E[k]).toFixed(2);
    say.textContent = side ? `One number for the whole box, so ${show(LETTERS[k])} fits. It has the right amount of ink, in any old place.`
      : O.dens === 0 && O.edge < .3 ? 'Nearly black, so this box stays empty.'
      : O.edge < .35 ? `Flat paint, no edge here. Many letters have about enough ink, so a little luck picked ${show(LETTERS[k])}.`
      : hold && best !== k ? `Still ${show(LETTERS[k])}. ${show(LETTERS[best])} is closer by ${(E[k] - E[best]).toFixed(2)}, but it has to win by 0.10.`
      : !hold ? `${show(LETTERS[k])} for now. ${show(LETTERS[rival])} is only ${gap} behind, and nothing holds the place.`
      : `${show(LETTERS[k])} wins. Its ink falls where the light falls. ${show(LETTERS[rival])} is next, ${gap} behind.`;
    if (LETTERS[k] !== ' ') $('.lm-cell').setAttribute('aria-label', `The picked box, now showing ${LETTERS[k]}. Arrow keys move it.`);
  }
  const letter = (c, s) => { c.font = `600 ${TH * .84}px ${FACE}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.setTransform(TW / (TH * .84 * .6), 0, 0, 1, TW / 2, TH * .77); c.fillText(s, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); };
  const rows = Array.from({ length: 5 }, () => { const li = document.createElement('li'), [b, s, em] = ['b', 's', 'em'].map((n) => li.appendChild(document.createElement(n))); $('.lm-near').append(li); return { li, b, s, em }; }), say = $('.lm-say');

  /* ---------- the count: both answers, always, so there is something to compare with ---------- */
  function rates() {
    if (hits.length < 60) return; let a = 0, b = 0; for (let i = 0; i < hits.length; i += 2) { a += hits[i]; b += hits[i + 1]; }
    const s = hits.length / 2 * TICK / 1000, tidy = (n) => (n > 100 ? Math.round(n / 10) * 10 : Math.round(n)); rate = { on: tidy(a / s), off: tidy(b / s) };
    for (const k of ['on', 'off']) { const d = $(`[data-r="${k}"]`); d.querySelector('b').textContent = rate[k].toLocaleString('en-US'); d.querySelector('s').style.transform = `scaleX(${clamp(rate[k] / Math.max(rate.off, 1), .012)})`; }
  }
  function labels() {
    $$('.lm-views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === view)));
    $('.lm-switch').setAttribute('aria-checked', String(hold)); root.dataset.hold = hold ? 'on' : 'off'; root.dataset.view = view;
  }
  function divider() {
    cut = view === 'paint' ? 0 : Math.round(div * C); $('.lm-div').style.left = div * 100 + '%';
    const s = $('.lm-div button'), w = sheet.cv.clientWidth; s.setAttribute('aria-valuenow', Math.round(div * 100)); s.setAttribute('aria-valuetext', `${Math.round(div * 100)}% by brightness, the rest by shape`);
    $('[data-side="tone"]').hidden = view === 'paint' || div * w < 134; $('[data-side="shape"]').hidden = view === 'paint' || (1 - div) * w < 104;
  }
  function placeCell() { Object.assign($('.lm-cell').style, { left: sel[0] / C * 100 + '%', top: sel[1] / R * 100 + '%', width: 100 / C + '%', height: 100 / R + '%' }); }
  function placeFrame() {
    frame = [clamp(frame[0], 0, PW - C * STEP[0]), clamp(frame[1], 0, PH - R * STEP[1])];
    Object.assign($('.lm-frame').style, { left: frame[0] / PW * 100 + '%', top: frame[1] / PH * 100 + '%', width: C * STEP[0] / PW * 100 + '%', height: R * STEP[1] / PH * 100 + '%' });
  }
  /* start on a box that makes the case: a strong edge, on the shape side, answered by a letter you can read */
  function aim() {
    let top = -1; for (let r = 3; r < R - 3; r++) for (let q = Math.ceil(C * .64); q < C - 4; q++) {
      look(q, r); const k = nearest(r * C + q), s = O.k - E[k] * 1.6 - Math.abs(q - C * .74) / C * .5 - Math.abs(r - R * .42) / R * .3 + (/[\\\/|LJ7]/.test(LETTERS[k]) ? .25 : 0); if (O.edge > .9 && LETTERS[k] !== ' ' && s > top) { top = s; sel = [q, r]; }
    } pin = [...sel];
  }
  function refresh() { if (!G) return; if (!seen || reduced) { step(false); draw(); why(); } }

  function resize() {
    if (!G) return; const w = $('.lm-screen').clientWidth; if (!w) return;
    const c = w < 520 ? 48 : w < 760 ? 64 : 80, r = w < 520 ? 29 : 32, fresh = c !== C || r !== R;
    if (fresh) {
      const mid = C ? [frame[0] + C * STEP[0] / 2, frame[1] + R * STEP[1] / 2] : null; C = c; R = r;
      frame = mid ? [mid[0] - C * STEP[0] / 2, mid[1] - R * STEP[1] / 2] : C < 50 ? [387, 40] : C < 70 ? [336, 34] : [285, 34];
      const n = C * R; tone = new Int16Array(n); held = new Int16Array(n); free = new Int16Array(n); flash = new Float32Array(n); noise = new Float32Array(n * G.n);
      for (let y = 0, i = 0; y < R; y++) for (let x = 0; x < C; x++) for (let k = 0; k < G.n; k++) noise[i++] = h31(x, y, k);
      $('.lm-screen').style.aspectRatio = `${C * .6} / ${R}`; placeFrame();
    }
    const sized = sheet.size(C, R, w);
    if (fresh) { divider(); restart(); aim(); placeCell(); hits = []; for (let i = 0; i < 32; i++) step(i > 1); rates(); skip = 0; }
    if (fresh || sized) { divider(); for (let i = 0; i < 2; i++) step(false); draw(); why(); }
  }

  /* ---------- running ---------- */
  function tick(now) {
    if (!seen || dead) return; raf = requestAnimationFrame(tick); if (now - last < TICK - 4) return; last = now;
    if (!touched && sweep < 1) { sweep = Math.min(1, sweep + 1 / (15 * 7)); const g = Math.sin(sweep * Math.PI * 2); divTo = .5 - g * (g > 0 ? .3 : .1) * (view === 'both' ? 1 : 0); }
    if (Math.abs(divTo - div) > .001) { div += (divTo - div) * .3; if (Math.abs(divTo - div) <= .001) div = divTo; divider(); }
    step(skip-- <= 0); draw(); if (ticks % 4 === 0) why(); if (ticks % 12 === 0) rates();
  }
  function see(v) { if (v === seen) return; seen = v; if (v && G && !reduced) { last = 0; raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); }
  function setDiv(x, now) { divTo = clamp(x); if (now || reduced) div = divTo; divider(); refresh(); }
  function setView(v) { touched = true; view = v; if (v !== 'paint') setDiv(v === 'both' ? .5 : v === 'tone' ? 1 : 0); else divider(); labels(); refresh(); }

  /* ---------- hands ---------- */
  const cv = $('.lm-cv'), scr = $('.lm-screen'), at = (e, b) => { const r = b.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const pick = (x, y, keep) => { sel = [clamp(x * C | 0, 0, C - 1), clamp(y * R | 0, 0, R - 1)]; if (keep) pin = [...sel]; placeCell(); if (G) { draw(); why(); } };
  on(cv, 'pointerdown', (e) => { touched = true; divTo = div; pick(...at(e, cv), true); });
  on(cv, 'pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pick(...at(e, cv), e.pointerType !== 'mouse'); });
  on(cv, 'pointerleave', (e) => { if (e.pointerType === 'mouse' && pin) { sel = [...pin]; placeCell(); if (G) { draw(); why(); } } });
  const arrows = (e) => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })[e.key];
  on($('.lm-cell'), 'keydown', (e) => { const k = arrows(e); if (!k) return; e.preventDefault(); touched = true; pick((sel[0] + k[0] + .5) / C, (sel[1] + k[1] + .5) / R, true); });

  const knob = $('.lm-div button'); let grab = null;
  on(knob, 'pointerdown', (e) => { touched = true; knob.setPointerCapture(e.pointerId); grab = at(e, scr)[0] - div; });
  on(knob, 'pointermove', (e) => { if (grab === null) return; if (view !== 'both') { view = 'both'; labels(); } setDiv(at(e, scr)[0] - grab, true); });
  for (const n of ['pointerup', 'pointercancel']) on(knob, n, () => { grab = null; });
  on(knob, 'keydown', (e) => { const k = { ArrowLeft: -.04, ArrowDown: -.04, ArrowRight: .04, ArrowUp: .04, Home: -1, End: 1 }[e.key]; if (!k) return; e.preventDefault(); touched = true; if (view !== 'both') { view = 'both'; labels(); } setDiv(divTo + k); });

  const map = $('.lm-paint'), fr = $('.lm-frame'); let hand = null;
  const moved = () => { touched = true; divTo = div; placeFrame(); restart(); refresh(); };
  on(map, 'pointerdown', (e) => {
    if (e.button) return; const [x, y] = at(e, map), w = C * STEP[0], h = R * STEP[1], inside = e.target === fr;
    if (!inside) { frame = [x * PW - w / 2, y * PH - h / 2]; moved(); }
    hand = [x * PW - frame[0], y * PH - frame[1]]; if (inside || e.pointerType === 'mouse') map.setPointerCapture(e.pointerId);
  });
  on(map, 'pointermove', (e) => { if (!hand) return; const [x, y] = at(e, map); frame = [x * PW - hand[0], y * PH - hand[1]]; moved(); });
  for (const n of ['pointerup', 'pointercancel']) on(map, n, () => { hand = null; });
  on(fr, 'keydown', (e) => { const k = arrows(e); if (!k) return; e.preventDefault(); frame = [frame[0] + k[0] * STEP[0] * 2, frame[1] + k[1] * STEP[1]]; moved(); });

  $$('.lm-views button').forEach((b) => on(b, 'click', () => setView(b.dataset.v)));
  on($('.lm-switch'), 'click', () => {
    touched = true; hold = !hold; if (view === 'tone' || view === 'paint') setView('both'); labels();
    if (reduced && G) { for (let i = 0; i < 15; i++) step(false); flash.fill(0); const was = Int16Array.from(hold ? held : free); for (let i = 0; i < 8; i++) step(false); (hold ? held : free).forEach((k, i) => { flash[i] = k !== was[i] ? 1.6 : 0; }); step(false); draw(); why(); }
    else refresh();
  });

  /* ---------- on stage ---------- */
  const ro = new ResizeObserver(() => resize());
  (async () => {
    const img = new Image(); img.src = PAINTING; await Promise.all([img.decode(), loadType()]); if (dead) return;
    paint = img; read(img); G = measure(LETTERS); const top = [...G.all].sort((a, b) => b - a)[2]; ink = G.all.map((a) => a / top * FULL);
    sheet = new Sheet(cv, LETTERS);
    stage.replaceChildren(root); if (cap) cap.append(note);
    const m = $('.lm-paint canvas'); m.width = 688; m.height = 384; m.getContext('2d').drawImage(img, 0, 0, 688, 384);
    tiles.forEach((c) => { c.width = TW; c.height = TH; });
    labels(); resize(); ro.observe(root); root.classList.add('in');
    if (seen && !reduced) { last = 0; raf = requestAnimationFrame(tick); }
  })().catch((e) => { console.warn('letter-match', e); stage.replaceChildren(...before); });

  return {
    see,
    destroy() { dead = true; seen = false; cancelAnimationFrame(raf); off.abort(); ro.disconnect(); note.remove(); stage.replaceChildren(...before); }
  };
}
