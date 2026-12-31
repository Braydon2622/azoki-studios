/* Letters that block the light. Code Sea's own shadow rule, written small.
   The real one is a shader (live/sea.js): every box of the grid walks up its ray of sun, looks at
   twelve boxes on the way, and loses 17% of its light for each one that is full of animal.
   The whale is the wallpaper's whale and the reef is one the wallpaper grew. */
import { loadType, measure, Sheet, clamp, mix, smooth } from './letters.js';

/* a reef copied from the running wallpaper: the letters, and which of 48 colours each one has */
const REEF_INK = 'bbbbbba39b50958d46867e3c8577a385732a617433467b76875c7a695a8f74622f52662a455a222d5d589446737e559b9a505f77488c00000069405b664e2e64571a5b4225433d554c3f0a2046489d472c88406a734c677434585b3d78682b1e6f30424e2c676222325928465016253549191b32260f3035391e54051d1e481a341c1602161a213b0e2019050a11141c';
const REEF = [
  "                                                                                                           \\x|x||\\|x\\ |x|\\/x/\\|",
  "                                                              \\| \\/ |\\|x| |                                 \\\\ \\||x| \\x|\\x/|//",
  "                                                     \\||x || \\\\\\|xx|/|||/               o  o* o  *           x  x||\\ /x| xxx/",
  "                                                      xx|  x  \\\\\\x\\\\//xx                *  /\\ / // *          \\  \\\\ \\ |x |x/",
  "                                                  * oo ** oo *|\\\\||xx|x               * |\\| // |/  | o         \\  \\\\|\\/|/|/",
  "                                    (O)    (O)    o \\|//\\\\|/ || *|x/|x| (O)    (O)    __\\\\||/   | ////          \\  \\x| //x",
  "                                    (:)    (:)    \\\\  |/ \\\\|/ |__xxx/|  (:)    (:)        \\\\    ///              \\  x|///|",
  "                     oooo           (.)    (.)     \\\\\\|   \\|///\\ |x//(°>(.)    (.)         \\\\. //.                \\ || x |",
  "                  ooo))((ooo o      (:)    (:)        \\\\  //    \\|// ^) (:)    (:)(O)       (\\//~~~~)             \\x|/  |",
  ".~~~~~~~~~.       \\)))((((((/       (.)(O) (.)         \\|// \\   x|/  (: (.)(O) (.)(.)       .||____ .         .~~~~~~~. |     o ooo",
  "~~zz~ssssSS~)     \\\\\\((((((//       (:)(:) (:)(O)       | **|°o |x  o ) (:)(:) (:)(:)     (~~~|~~~~~~~)      (ss~~sSSzz)| o oo))//oo",
  "zzsSSSs~~zzsS)     \\\\\\((((//       *(.)(.)o(.)(.)      /|---|~~//----@-\\(.)(.) (.)(.)       __|______        (SSzzz~~zz)   \\\\))))///",
  "~~ss~~zzzzz~Ss)     \\(\\/)(°,,°)(\\/)/(:)(:)-(:)(:)   /%%%|%:;.\\//%..:;.::(:)(:) (:)(:)         | |           (zzzzzzzzsSS)   \\))))//",
  "sss~sss~~ssss~)     \\__////\\\\\\\\ -@-%(.)(.):(.)(.)  /:...|..;%%x;;::::%%%(.)(.) (.)(.)         | |       .^. (zzzzzz~~ss~)   \\_____/",
  "                                                                                                        <*>"
];
const REEF_COLOUR = [
  "                                                                                                           PPPPPPPPPP PPPPPPPPP",
  "                                                              OO OO OOOOO O                                 RR RRRRR RRRRRRRRR",
  "                                                     OOOO OO ObOOOOOOOOOO               W  KC W  D           R  RRRR RRR RRRR",
  "                                                      bbb  b  bbbbbbbbbb                D  BB B BB C          R  RR e ee RRR",
  "                                                  E eX JJ XX Jddddbbbbb               C BBB BB BB  B U         R  eeeeeeeee",
  "                                    QQQ    QQQ    e EEEEEEEE Ed Jdddddb CKC    CDC    CCCCCCC   C CCCC          e  ehh hhe",
  "                                    gug    gug    PP  PP dPPj PPPgdddd  FrF    FrF        DD    DDD              h  hhhhhh",
  "                     IcTc           gug    gug     JJJJ   jJJJJj jjjgFAFKrK    KrK         FFm FFN                h oo o h",
  "                  TIEIIIIIEI c      iui    iui        ee  ee    jjjj VF VrV    VrVCDC       HKKKNHHHH             oooo  o",
  "UUUKKKKKKKK       IIIccccIIII       iuiQgQ iui         eeee q   qqq  FV VrVCCC VrVKrK       ZVVpppp s         MMLLLLGGG o     H HEH",
  "WWUUUUUUKKKKK     TTTTTTTTTTT       kukgug kukQgQ       h mqqtN qq  e F VrVKrK VrVVrV     NNNNVNZNNNNNN      MMMMLLLLGGGo H HNHHHHHN",
  "WWWWWWUUUUUUUU     jjjjjjjjj       ekukiuitkukiui      mommmtmmttmmmmKmmYrYVrV YrYVrV       ppVpppppp        MMMMLLLLLLL   HHHNNNHHH",
  "WWWWWWWWWUUUUUU     qaaaaaAaaAaaaaamtutkukmtutkuk   msssosssstttssssssssYrYYrY YrYYrY         Y p           MMMMMMMMMMMMM   ZZZZZZZ",
  "UUWWWWWWWWWWWWW     tttffffffff hRhvtuttutvtuttut  svvvvovvvvvtvvvvvvvvvYrYYrY YrYYrY         Y p       aaa LLLLMllllllll   nnnnnnn",
  "                                                                                                        aaa"
];

const LETTERS = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), '°', '·'], CODE = new Map(LETTERS.map((s, i) => [s, i])), G = (s) => CODE.get(s);
const CW = 8, CH = 14;                              // one box, in the wallpaper's own pixels
const WATER = 0, REEFS = 1, FISH = 2, BODY = 3;     // what a box can hold. Only a body blocks the light
const SLANT = .4, TAKES = .17, TICK = 1000 / 20;

const LIGHT = new Uint8ClampedArray(2048).map((_, i) => 255 * (i / 2047) ** .4545), glowing = (v) => LIGHT[v <= 0 ? 0 : v >= 1 ? 2047 : v * 2047 | 0];   // from amounts of light to screen colours

/* ---------- the whale: Code Sea's own shape, a few curves along its length ---------- */
const BACK = [.46, .56, .74], BELLY = [.8, .84, .92], GROOVE = [.62, .68, .82], LIP = [.2, .22, .3], KNOB = [.86, .88, .95], FIN = [.88, .9, .95], SCAR = [.86, .88, .94], EYE = [.95, .95, 1];
const RAMP = ['.', ":;'", '~-:;=', '=+cvxz', 'oaeuns', 'dbqpOQ', '0QDO%8'].map((s) => [...s].map(G));
const EDGE = [...new Set('/\\|-_()\'`.,:;^"~<>[]{}LJ7TrVvYyPbdqpF4AcCDoOnumhk#%8&0')].map(G);
const GIRTH = new Float32Array(1026).map((_, i) => { const x = i / 1024; return x > 1 ? 0 : x < .2 ? .108 * Math.sin(x / .2 * Math.PI / 2) ** .62 + .006 : .108 * Math.max(0, 1 - ((x - .2) / .8) ** 1.7) ** .95 + .008; });
const girth = (x) => (x < 0 || x > 1 ? 0 : GIRTH[x * 1024 | 0]), JAW = .29, mouth = (x) => -.012 - .03 * (x / JAW) - .012 * Math.sin(Math.PI * x / JAW), JAWY = mouth(JAW);
const EYEX = .265, EYEY = mouth(EYEX) + .024, EYER = .0085;
const imul = Math.imul, hashi = (a, b) => { let h = imul(a | 0, 374761393) + imul(b | 0, 668265263); h = imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; }, hash = (a, b) => hashi(a, b) / 4294967296;
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = hash(X, Y), r = hash(X + 1, Y), s = hash(X, Y + 1), w = hash(X + 1, Y + 1); return q + (r - q) * u + (s - q) * v + (q - r - s + w) * u * v; };

/* Which way does an outline run through a box? Every direction was doubled before it was added,
   so left and right agree. Halve it again and pick a dash, a bar or a slash. */
const [DASH, BAR, SLASH, BACKSLASH] = [...'-|/\\'].map(G);
function along(c, s) { let a = Math.atan2(s, c) / 2; if (a < 0) a += Math.PI; return a < .42 || a > 2.72 ? DASH : a < 1.17 ? BACKSLASH : a < 1.97 ? BAR : SLASH; }

/* points fall into boxes, then every box picks a letter: a mark, an outline, an edge or an inside */
class Points {
  constructor(cols, rows, sig) { const n = cols * rows; Object.assign(this, { cols, rows, sig, n: new Uint8Array(n), l: new Float32Array(n), r: new Float32Array(n), g: new Float32Array(n), b: new Float32Array(n), lw: new Float32Array(n), c2: new Float32Array(n), s2: new Float32Array(n), seed: new Uint32Array(n), mark: new Uint8Array(n), pri: new Uint8Array(n), zone: new Uint8Array(n * 6) }); }
  clear() { for (const k of ['n', 'l', 'r', 'g', 'b', 'lw', 'c2', 's2', 'mark', 'pri', 'zone']) this[k].fill(0); }
  fill(i, z, l, c, seed) { if (!this.n[i]) this.seed[i] = seed; this.n[i]++; this.zone[i * 6 + z] = 1; this.l[i] += l; this.r[i] += c[0]; this.g[i] += c[1]; this.b[i] += c[2]; }
  line(i, l, c, dx, dy, w = 2.6) { const d = Math.hypot(dx, dy) || 1, u = dx / d, v = dy / d; this.lw[i] += w; this.l[i] += w * l; this.r[i] += w * c[0]; this.g[i] += w * c[1]; this.b[i] += w * c[2]; this.c2[i] += w * (u * u - v * v); this.s2[i] += w * 2 * u * v; }
  put(i, code, pri, l, c) { if (pri < this.pri[i]) return; this.pri[i] = pri; this.mark[i] = code; this.l[i] += l; this.r[i] += c[0]; this.g[i] += c[1]; this.b[i] += c[2]; }
  print(scene, light) {
    for (let i = 0; i < this.n.length; i++) {
      const n = this.n[i], lw = this.lw[i], m = n + lw; if (!m && !this.pri[i]) continue;
      const k = 1 / Math.max(m, this.pri[i] ? 1 : .001); let F = this.l[i] * k, code;
      if (this.pri[i]) { code = this.mark[i]; F = clamp(F, .85, 1.2); }
      else if (lw > n * .7) { code = along(this.c2[i], this.s2[i]); F *= Math.min(1, .45 + lw / 6); }
      else if (n < 6) {                                 // the rim: the letter whose ink falls where the body is
        let best = 1e9; for (const e of EDGE) { let d = 0; for (let z = 0; z < 6; z++) { const v = this.sig[e * 6 + z] - this.zone[i * 6 + z] * .92; d += v * v; } if (d < best) { best = d; code = e; } }
        F = Math.min(1.25, F * 1.12 + .06) * (.7 + .3 * n / 6);
      } else { const o = Math.min(.999, .25 + .85 * F), p = RAMP[Math.floor(o * 7)]; code = p[this.seed[i] % p.length]; F *= .42 + .8 * F; }   // inside: tied to the skin, so it swims along
      const f = F * light * k; if (F * light > .03) scene.set(i, code, this.r[i] * f, this.g[i] * f, this.b[i] * f, BODY);
    }
  }
}
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function drawWhale(P, w, t) {
  const { cols, rows } = P, L = w.L, hd = w.pitch * w.face, M = Math.cos(hd), J = Math.sin(hd), turn = Math.sign(w.turn) * Math.max(.16, Math.abs(w.turn)), Q = w.beat, fluke = .09 * Math.sin(Q - 4.5);
  const fa = -.72 + .12 * Math.sin(Q * .8), fc = Math.cos(fa), fs = Math.sin(fa), reach = L * .72, high = L * .42;
  const x0 = Math.max(0, (w.x - reach) / CW | 0), x1 = Math.min(cols - 1, (w.x + reach) / CW | 0), y0 = Math.max(0, (w.y - high) / CH | 0), y1 = Math.min(rows - 1, (w.y + high) / CH | 0);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let z = 0; z < 6; z++) {
    const i = cy * cols + cx, px = (cx * 2 + (z & 1) + .5) * CW / 2, py = (cy * 3 + (z >> 1) + .5) * CH / 3, dx = (px - w.x) / turn, dy = py - w.y;
    const c0 = Math.cos(w.pitch), s0 = Math.sin(w.pitch), a = .5 - (dx * c0 + dy * s0) / L, up = (dx * s0 - dy * c0) / L, b = up - .035 * a * a * Math.sin(Q - 3.6 * a);   // a: nose 0 to tail 1. b: belly to back
    { // the long front fin
      const u = a - .3, v = b + .07, q = u * fc + v * fs, k = -u * fs + v * fc - .06 * Math.max(0, q / .27) ** 2;
      if (q > 0 && q < .27) { const h = .034 * Math.sin(Math.PI * Math.min(1, .25 + .75 * q / .27)) + .006; if (Math.abs(k) < h) { if (k > h * .5 && q * 70 % 1 < .3) P.put(i, G('o'), 1, .9, KNOB); P.fill(i, z, .5 + .35 * k / h, FIN, hashi(Math.round(q * 140), Math.round(k * 300))); continue; } }
    }
    if (a > .9 && a < 1.17) { // the tail
      const q = (a - .92) / .22; if (q > -.1) { const u = clamp(q), v = b - fluke * u, h = .012 + .07 * Math.sin(Math.PI * .5 * Math.min(1, u * 1.3)), d = Math.abs(v) / h; if (d < 1 && q < .78 + .22 * Math.min(1, d) ** 1.6 - .035 * Math.abs(Math.sin(d * 14)) && !(q > .78 && d < .12)) { const f = noise(a * 30 + 1, v * 30 + 2), n = smooth(0, .08, -fluke) * (f > .5 ? 1 : .25); P.fill(i, z, (.45 + .35 * (v > 0 ? 1 : .5)) * (.8 + .3 * f) + n * .25, lerp3(BACK, BELLY, n), hashi(Math.round(q * 40), Math.round(v * 200))); continue; } }
    }
    if (a < 0 || a > 1) continue; const g = girth(a);
    if (a < .62) { // the pale throat with its grooves
      const top = a < JAW ? mouth(a) : JAWY + (-g * .25 - JAWY) * smooth(JAW, JAW + .08, a), low = -g * 1.04;
      if (b < top && b > low) { const o = (b - low) / Math.max(1e-4, top - low); if ((b - low) / .0115 % 1 < .3 && a > .02 && o < .85) { P.fill(i, z, .5, BELLY, 7); P.line(i, .55 * (.6 + .4 * o), GROOVE, M, J); } else P.fill(i, z, .45 + .4 * o, BELLY, hashi(Math.round(a * 160), Math.round(b * 160))); continue; }
    }
    const lo = a < JAW ? mouth(a) : -g * 1.04, hi = g * .96 + .02 * Math.exp(-(((a - .68) / .022) ** 2)); if (b <= lo || b >= hi) continue;
    const e = b / (b >= 0 ? hi : -lo), n = noise(a * 38 + 3, b * 38 + 7); let l = (.3 + .7 * Math.max(0, Math.sqrt(Math.max(0, 1 - e * e)) * .55 + e * .55)) * (.72 + .45 * n);
    if (e > .15) l += Math.max(0, 1 - Math.abs(noise(a * 16 + t * .22, b * 16 - t * .15) + noise(a * 9 - t * .17 + 5, b * 9 + t * .12) - 1) * 9) * smooth(.15, .6, e) * .5;   // ripples of light on the back
    const c = lerp3(BACK, BELLY, smooth(-.1, .6, -e) + (n > .72 ? .3 : 0)), ex = a - EYEX, ey = b - EYEY, er = Math.hypot(ex, ey);
    if (er < EYER * 1.9) { P.put(i, er < EYER * .9 ? G('@') : ex * w.face < 0 ? G(')') : G('('), er < EYER * .9 ? 3 : 2, er < EYER * .9 ? 1 : .8, EYE); P.fill(i, z, l, c, 1); continue; }
    if (a < JAW && b - lo < .006 && a > .004) { P.fill(i, z, l, c, 3); P.line(i, .5, LIP, M, J - .15 * w.face, 2.8); continue; }
    if (a > .205 && a < .225 && e > .8) { P.fill(i, z, l * .6, c, 5); P.line(i, .5, LIP, M, J); continue; }
    if (a < .24 && a > .02 && e > .25 && a * 85 % 1 < .3 && (b * 85 + (Math.floor(a * 85) & 1) * .5) % 1 < .35) P.put(i, G('o'), 1, .8, KNOB);
    if (e > 0 && (a * 31 + b * 9 + n * .6) % 1 < .025 && n > .4) { P.fill(i, z, l, c, 4); P.line(i, .6, SCAR, M * .9, J * .9 - .3); continue; }
    P.fill(i, z, l, c, hashi(Math.round(a * 140), Math.round(b * 140)));
  }
}

const HTML = `
<div class="ls">
  <div class="ls-screen">
    <canvas class="ls-cv" role="img" aria-label="A whale made of letters swims through shafts of sunlight above a coral reef, also made of letters. Its shadow falls on the reef."></canvas>
    <button type="button" class="ls-whale" aria-label="The whale. Arrow keys move it."></button>
    <button type="button" class="ls-box" aria-label="The picked box. Arrow keys move it."></button>
    <p class="ls-hint">Drag the whale</p>
  </div>
  <div class="ls-side">
    <button type="button" class="ls-switch" role="switch" aria-checked="true"><i></i><span>Shadows</span></button>
    <div class="ls-walk">
      <p class="ls-ask">${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} any box. It walks up its own ray of sun.</p>
      <p class="ls-sum"><b>100%</b><span>of the sun gets to this box</span></p>
      <ol aria-hidden="true">${'<li><s></s><b></b></li>'.repeat(12)}</ol>
      <p class="ls-say"></p>
    </div>
  </div>
</div>`;

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage'), cap = el.querySelector('figcaption'), before = [...stage.childNodes];
  const box = document.createElement('div'); box.innerHTML = HTML; const root = box.firstElementChild, $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const note = document.createElement('p'); note.className = 'fig-note';
  note.textContent = 'This is the wallpaper\'s own rule, rewritten small in JavaScript: twelve boxes, 17% each. I turned the sun up a little here, so the shadow is easy to see. The reef is one the wallpaper grew.';
  const off = new AbortController(), on = (t, k, f, o) => t.addEventListener(k, f, { signal: off.signal, ...o });

  let sheet, sig, pts, C = 0, R = 0, from = 0, W = 0, H = 0, seen = false, dead = false, raf = 0, last = 0, t = 3, ticks = 0, shade = true, touched = false;
  let code, red, grn, blu, kind, sun, fresh = true, dust = [], school = [], rays = [], sel = [0, 0], goal = [0, 0], water, spill, look = [];
  const whale = { x: 0, y: 0, L: 480, pitch: 0, face: 1, turn: 1, beat: 0 };
  const scene = { set(i, c, r, g, b, k) { code[i] = c; red[i] = r; grn[i] = g; blu[i] = b; kind[i] = k; } };
  const INK = REEF_INK.match(/../g).map((h) => parseInt(h, 16) / 255), at = (s) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.indexOf(s);
  const DUST = [[.55, .75, 1], [.78, .56, 1], [.4, .95, .95], [.95, .62, .92], [.72, .78, .95]], SUN = [.5, .85, 1];

  /* ---------- the sea, once per size ---------- */
  function build() {
    const n = C * R; code = new Uint8Array(n); red = new Float32Array(n); grn = new Float32Array(n); blu = new Float32Array(n); kind = new Uint8Array(n); sun = new Float32Array(n); fresh = true;
    pts = new Points(C, R, sig); W = C * CW; H = R * CH;
    dust = Array.from({ length: n / 26 | 0 }, (_, i) => { const a = hash(i, 1), b = hash(i, 2), c = hash(i, 3); return { x: a * C | 0, y: b * (R - 3) | 0, s: G(c < .62 ? '.' : c < .8 ? '+' : c < .88 ? '*' : c < .95 ? '-' : "'"), c: DUST[hash(i, 4) * 5 | 0], b: .19 + hash(i, 5) ** 2.2 * .75, f: .25 + hash(i, 6), p: hash(i, 7) * 6.28 }; });
    school = Array.from({ length: Math.round(C / 11) }, (_, i) => ({ x: hash(i, 11) * W, y: (.34 + .36 * hash(i, 12)) * H, v: (i % 3 ? 1 : -1) * (13 + hash(i, 13) * 16), p: hash(i, 14) * 6, c: [[1, .72, .3], [.95, .5, .45], [.6, .9, 1], [1, .9, .5]][i % 4] }));
    const m = Math.max(3, Math.round(W / 170)); rays = Array.from({ length: m }, (_, i) => ({ x: (i + .35 + .3 * hash(i, 21)) / m * W * 1.42, w: 34 + hash(i, 22) * 34, len: H * (.98 + .22 * hash(i, 23)), p: hash(i, 24) * 6.28, s: .05 + hash(i, 25) * .05 }));
    water = document.createElement('canvas'); spill = document.createElement('canvas'); for (const v of [water, spill]) { v.width = C; v.height = R; }
    whale.L = clamp(W * .68, 290, 580); whale.x = goal[0] = W * .5; whale.y = goal[1] = H * .3;
    home();
  }
  function shafts(x, y) {                       // five soft columns of sun, leaning together
    let b = 0; for (const r of rays) { const f = y / r.len; if (f > 1) continue; const c = x - (r.x + 40 * Math.sin(t * r.s + r.p) - y * SLANT), d = c / (r.w * (.55 + .75 * f) * 1.3), p = 1 - d * d; if (p <= 0) continue; b += p * p * (1 - f) ** .8 * (.60 + .26 * Math.sin(c * .115 + t * .42 + r.p) + .18 * Math.sin(c * .29 - t * .63 + r.p * 2)); } return b;
  }
  const isBody = (x, y) => kind[clamp(y, 0, R - 1) * C + clamp(x, 0, C - 1)] === BODY;
  const lean = (n) => Math.trunc(n * SLANT * CH / CW);
  /* how much of the sun still gets here: walk up the shaft and see what is in the way */
  function walk(x, y, path) { let sh = 1; for (let i = 2; i < 26; i += 2) { if (y - i < 0) break; const X = x + lean(i), Y = y - i, hit = isBody(X, Y); if (hit) sh *= 1 - TAKES; if (path) path.push([X, Y, hit, sh]); } return sh; }
  function ripple(x, y) { let a = x, b = y; const s = t * .55; for (let i = 1; i < 4; i++) { const u = a + Math.sin(b * 1.3 + s * (.7 + .2 * i) + i * 2) * .75; b += Math.cos(a * 1.1 - s * (.6 + .15 * i) + i) * .75; a = u; } const v = Math.abs(Math.sin(a) * Math.cos(b * .9) + .5 * Math.sin(a * .6 + b * .8 + s)); return clamp(1 - v * 1.15) ** 2.6; }

  function draw() {
    code.fill(0); kind.fill(0);
    for (const d of dust) { const i = d.y * C + d.x, l = d.b * (.35 + .65 * (.5 + .5 * Math.sin(t * d.f * 1.6 + d.p))) * .8; scene.set(i, d.s, d.c[0] * l, d.c[1] * l, d.c[2] * l, WATER); }
    for (let y = 0; y < 5; y++) for (let x = 0; x < C; x++) { const p = Math.abs(noise(x * .11 + t * .22, y * .55 - t * .12) - .5); if (p < .06) { const l = (1 - p / .06) * (1 - y / 5) ** 2 * .7; scene.set(y * C + x, y < 2 ? G('~') : G('-'), .55 * l, .92 * l, l, WATER); } }
    for (const f of school) { const s = f.v > 0 ? '><>' : '<><', y = (f.y + Math.sin(t * .7 + f.p) * 8) / CH | 0, x = f.x / CW | 0; for (let k = 0; k < 3; k++) if (x + k >= 0 && x + k < C) scene.set(y * C + x + k, G(s[k]), f.c[0] * .8, f.c[1] * .8, f.c[2] * .8, FISH); }
    const top = R - 1 - REEF.length;
    REEF.forEach((row, y) => { for (let x = 0; x < C; x++) { const s = row[x + from]; if (s && s !== ' ') { const c = at(REEF_COLOUR[y][x + from]) * 3; scene.set((top + y) * C + x, G(s), INK[c], INK[c + 1], INK[c + 2], REEFS); } } });
    for (let x = 0; x < C; x++) { const h = hash(x + from, 77), l = .34 + .2 * h; scene.set((R - 1) * C + x, G(h < .3 ? '.' : h < .5 ? ',' : h < .75 ? '_' : h < .9 ? '-' : 'o'), .95 * l, .82 * l, .62 * l, REEFS); }
    pts.clear(); drawWhale(pts, whale, t); pts.print(scene, 1);

    // light, box by box
    const w = water.getContext('2d'), wd = w.createImageData(C, R), pixels = wd.data, sp = spill.getContext('2d'), spd = sp.createImageData(C, R), all = ticks % 3, { ink } = sheet;
    for (let y = 0, i = 0; y < R; y++) for (let x = 0; x < C; x++, i++) {
      const px = (x + .5) * CW, py = (y + .5) * CH, v = py / H, solid = kind[i] === BODY, sh = shade ? walk(x, y) : 1, op = mix(1, sh, .9), b = !fresh && y % 3 !== all ? sun[i] : (sun[i] = shafts(px, py) * 1.4);
      let r = red[i], g = grn[i], u = blu[i];
      if (code[i] && kind[i] !== WATER) {
        const above = 1 - .5 * ((isBody(x, y - 1) && y > 0 ? 1 : 0) + (isBody(x, y - 2) && y > 1 ? 1 : 0)), deep = Math.exp(-v * 1.5), ca = ripple(px * .018, py * .026) * deep, l = r * .3 + g * .55 + u * .15;
        if (kind[i] === REEFS) { r *= 1.42; g *= 1.42; u *= 1.42; }
        const k = solid ? 1 + above * .34 * deep * 1.35 + ca * .85 * (.35 + .65 * above) + b * .95 * op : 1 + b * 1.15 * op + ca * .45, d = solid ? 1 : mix(1, .3 + .7 * op, kind[i] === REEFS ? 1 : .5);
        const a = solid ? (above * .05 + ca * .1) * l : 0; r = (r * k + SUN[0] * a) * d; g = (g * k + SUN[1] * a) * d; u = (u * k + SUN[2] * a) * d;
      }
      // the water behind: near black, blue near the surface, with the shafts showing where nothing has blocked them
      const m = smooth(0, .72, v), bk = solid ? .55 : 1, f = b * op * .24 * (solid ? .15 : 1) + .05 * (1 - smooth(0, .14, v)) + .02 * op * (1 - v * .7), bg = [(mix(.0034, .0008, m) + SUN[0] ** 2 * f) * bk, (mix(.0125, .0017, m) + SUN[1] ** 2 * f) * bk, (mix(.032, .006, m) + f) * bk], fg = [r, g, u], o = i * 4;
      for (let c = 0; c < 3; c++) { const q = fg[c] * fg[c] * (1 + fg[c] * .15) * 1.5; let z = bg[c] + q; if (z > .7) z = .7 + .3 * (1 - Math.exp(-(z - .7) * 2.2)); ink[o + c] = glowing(z); pixels[o + c] = glowing(bg[c] + (solid ? q * .05 : 0)); }
      pixels[o + 3] = spd.data[o + 3] = 255; for (let c = 0; c < 3; c++) spd.data[o + c] = code[i] ? (ink[o + c] + pixels[o + c]) * .45 : pixels[o + c];
    }
    sheet.code.set(code); w.putImageData(wd, 0, 0); sp.putImageData(spd, 0, 0);
    sheet.print((c) => { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; c.drawImage(water, 0, 0, sheet.W, sheet.H); });
    fresh = false; glow(); trail();
  }
  function glow() { // a little light spills from the letters
    const { c, W: w, H: h } = sheet; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .2; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; const s = small.getContext('2d'); small.width = C >> 1; small.height = R >> 1; s.imageSmoothingQuality = 'high'; s.drawImage(spill, 0, 0, small.width, small.height); c.drawImage(small, 0, 0, w, h); c.restore();
  }
  const small = document.createElement('canvas');
  function trail() {
    const { c, cw, ch, W: w } = sheet, d = w / (sheet.cv.clientWidth || w), mid = (x, y) => [(x + .5) * cw, (y + .5) * ch]; look = []; walk(...sel, look);
    const pos = shade ? look : [], end = pos.length ? pos[pos.length - 1] : sel; c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(...mid(...sel)); if (shade) c.lineTo(...mid(end[0], end[1])); c.lineWidth = 5 * d; c.strokeStyle = 'rgba(5,6,12,.6)'; c.stroke(); c.lineWidth = 1.6 * d; c.strokeStyle = 'rgba(255,214,166,.75)'; c.stroke();
    for (const [x, y, hit] of pos) {
      if (x >= C) continue; const X = x * cw, Y = y * ch; c.fillStyle = hit ? '#ffb46b' : 'rgba(5,6,12,.72)'; c.fillRect(X, Y, cw, ch); c.lineWidth = 1.6 * d; c.strokeStyle = hit ? '#1c0f06' : '#ffd6a6'; c.strokeRect(X, Y, cw, ch);
      const s = code[y * C + x]; if (hit && s) { c.save(); c.globalCompositeOperation = 'source-atop'; c.drawImage(dark, s * cw, 0, cw, ch, X, Y, cw, ch); c.restore(); }
    }
    const [x, y] = sel, g = 3 * d; c.lineWidth = 7 * d; c.strokeStyle = '#05060c'; c.strokeRect(x * cw - g, y * ch - g, cw + 2 * g, ch + 2 * g); c.lineWidth = 3 * d; c.strokeStyle = '#fff3e6'; c.strokeRect(x * cw - g, y * ch - g, cw + 2 * g, ch + 2 * g); c.restore();
  }
  let dark;
  function inkAtlas() { dark = document.createElement('canvas'); dark.width = sheet.atlas.width; dark.height = sheet.atlas.height; const c = dark.getContext('2d'); c.drawImage(sheet.atlas, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1c0f06'; c.fillRect(0, 0, dark.width, dark.height); }

  /* ---------- the walk, in numbers ---------- */
  const bars = $$('.ls-walk li').map((li) => ({ li, s: li.querySelector('s'), b: li.querySelector('b') })), sum = $('.ls-sum b'), say = $('.ls-say');
  function tell() {
    const n = look.length, hits = look.filter((p) => p[2]).length, left = shade && n ? look[n - 1][3] : 1;
    bars.forEach((o, i) => { const p = look[i], hit = shade && p && p[2], s = p && p[0] < C ? LETTERS[code[p[1] * C + p[0]]] : ' '; o.li.className = !p ? 'none' : hit ? 'hit' : ''; o.s.style.transform = `scaleY(${shade ? (p ? p[3] : left) : 1})`; o.b.textContent = hit ? s : ''; });
    sum.textContent = Math.round(left * 100) + '%';
    say.textContent = !shade ? 'Nobody asks what is in the way. The sun shines straight through the whale, and it goes back to being a sticker.'
      : !n ? 'This box is at the surface. There is nothing above it.'
      : !hits ? `It looks at ${n} boxes on the way up and finds only water, so it keeps all of its light.`
      : `${hits} of the ${n} boxes it looks at ${hits === 1 ? 'is' : 'are'} full of whale. Each one takes 17% of the light that is left.`;
  }
  function home() { // start on a piece of reef in the whale's shadow
    let top = 1e9; const cx = C / 2; sel = [cx | 0, R - 6];
    for (let y = R - 14; y < R - 3; y++) for (let x = 4; x < C - 4; x++) { const s = REEF[y - (R - 1 - REEF.length)]?.[x + from]; if (!s || s === ' ') continue; const reach = Math.abs(x + lean(14) - cx - C * .04) + Math.abs(y - (R - 9)) * 1.2 + ('O:zsS)('.includes(s) ? 0 : 5); if (reach < top) { top = reach; sel = [x, y]; } }
  }
  function place() {
    const b = $('.ls-box').style, w = $('.ls-whale').style; b.left = sel[0] / C * 100 + '%'; b.top = sel[1] / R * 100 + '%'; b.width = 100 / C + '%'; b.height = 100 / R + '%';
    w.left = (whale.x - whale.L * .5) / W * 100 + '%'; w.top = (whale.y - whale.L * .13) / H * 100 + '%'; w.width = whale.L / W * 100 + '%'; w.height = whale.L * .26 / H * 100 + '%';
  }
  function keep() { goal[0] = clamp(goal[0], W * .06, W * .94); goal[1] = clamp(goal[1], H * .08, H * .72); }

  /* ---------- swimming ---------- */
  function swim(dt) {
    t += dt; const w = whale;
    if (!touched) { goal[0] = W * .5 + W * .17 * Math.sin((t - 3) * .32); goal[1] = H * (.3 + .035 * Math.sin((t - 3) * .5)); }
    const dx = goal[0] - w.x, dy = goal[1] + (touched ? Math.sin(t * .8) * 5 : 0) - w.y, k = grab ? .3 : .12, vx = dx * k, vy = dy * k; w.x += vx; w.y += vy;
    if (Math.abs(vx) > .35) w.face = Math.sign(vx); w.turn += (w.face - w.turn) * .16; if (Math.abs(w.turn) < .02) w.turn = .02 * w.face;
    w.pitch += (clamp(vy / (Math.abs(vx) + 5) * .5, -.32, .32) - w.pitch) * .12; w.beat += dt * (1.3 + Math.min(4, Math.hypot(vx, vy) * .35));
    for (const f of school) { f.x += f.v * dt; if (f.x > W + 30) f.x = -30; if (f.x < -30) f.x = W + 30; }
  }
  function paint() { draw(); tell(); place(); }
  function tick(now) { if (!seen || dead) return; raf = requestAnimationFrame(tick); if (now - last < TICK - 4) return; last = now; swim(TICK / 1000); draw(); place(); if (ticks++ % 3 === 0 || grab) tell(); }
  function see(v) { if (v === seen) return; seen = v; if (v && sheet && !reduced) { last = 0; raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); }
  function now() { if (!sheet) return; if (reduced) { const f = goal[0] - whale.x; whale.x = goal[0]; whale.y = goal[1]; if (Math.abs(f) > 2) { whale.face = whale.turn = Math.sign(f); } } if (reduced || !seen) paint(); }

  /* ---------- hands ---------- */
  const scr = $('.ls-screen'), cv = $('.ls-cv'), hint = $('.ls-hint'), wb = $('.ls-whale'), bb = $('.ls-box'); let grab = null, from0 = null;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const cell = ([x, y]) => [clamp(x / CW | 0, 0, C - 1), clamp(y / CH | 0, 0, R - 1)];
  const onWhale = (p) => { const [x, y] = cell(p), s = C < 60 ? 2 : 1; for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (kind[clamp(y + a, 0, R - 1) * C + clamp(x + b, 0, C - 1)] === BODY) return true; return false; };
  const choose = (c) => { sel = c; if (sheet) paint(); };
  const start = () => { if (!touched) { touched = true; goal = [whale.x, whale.y]; } hint.classList.add('gone'); };
  on(cv, 'pointerdown', (e) => {
    if (e.button || !sheet) return; const p = pos(e); from0 = [e.clientX, e.clientY];
    if (onWhale(p)) { start(); grab = [p[0] - whale.x, p[1] - whale.y]; cv.setPointerCapture(e.pointerId); scr.classList.add('held'); }
    else { choose(cell(p)); if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); }
  });
  on(cv, 'pointermove', (e) => {
    if (!sheet) return; const p = pos(e);
    if (grab) { goal = [p[0] - grab[0], p[1] - grab[1]]; keep(); now(); } else if (e.buttons && from0) choose(cell(p)); else if (e.pointerType === 'mouse') cv.style.cursor = onWhale(p) ? 'grab' : 'crosshair';
  });
  on(cv, 'pointerup', (e) => { if (grab && from0 && Math.hypot(e.clientX - from0[0], e.clientY - from0[1]) < 5) choose(cell(pos(e))); });   // a tap on the whale picks a box of whale
  for (const n of ['pointerup', 'pointercancel']) on(cv, n, () => { grab = from0 = null; scr.classList.remove('held'); });
  on(cv, 'touchstart', (e) => { const f = e.touches[0]; if (sheet && f && onWhale(pos(f))) e.preventDefault(); }, { passive: false });   // a finger on the whale moves the whale, a finger on the water scrolls the page
  const arrows = (e) => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] })[e.key];
  on(wb, 'keydown', (e) => { const k = arrows(e); if (!k) return; e.preventDefault(); start(); goal = [goal[0] + k[0] * CW * 5, goal[1] + k[1] * CH * 2]; keep(); now(); });
  on(bb, 'keydown', (e) => { const k = arrows(e); if (!k) return; e.preventDefault(); choose([clamp(sel[0] + k[0], 0, C - 1), clamp(sel[1] + k[1], 0, R - 1)]); });
  on($('.ls-switch'), 'click', (e) => { shade = !shade; e.currentTarget.setAttribute('aria-checked', String(shade)); root.dataset.shade = shade ? 'on' : 'off'; if (sheet) paint(); });

  function resize() {
    if (!sheet) return; const w = scr.clientWidth; if (!w) return; const c = w < 520 ? 48 : w < 780 ? 80 : 104, r = w < 520 ? 38 : 40, fresh = c !== C;
    if (fresh) { C = c; R = r; from = C < 60 ? 38 : C < 90 ? 24 : 12; scr.style.aspectRatio = `${C * CW} / ${R * CH}`; }
    const sized = sheet.size(C, R, w); if (sized) inkAtlas(); if (fresh) { build(); for (let i = 0; i < 30; i++) swim(.001); }
    if (fresh || sized) paint();
  }
  const ro = new ResizeObserver(() => resize());
  (async () => {
    await loadType(); if (dead) return; sig = measure(LETTERS, CW / CH).zones; sheet = new Sheet(cv, LETTERS, CW / CH);
    stage.replaceChildren(root); if (cap) cap.append(note); root.dataset.shade = 'on'; resize(); ro.observe(root); root.classList.add('in');
    if (seen && !reduced) { last = 0; raf = requestAnimationFrame(tick); }
  })().catch((e) => { console.warn('letter-shadows', e); stage.replaceChildren(...before); });
  return { see, destroy() { dead = true; seen = false; cancelAnimationFrame(raf); off.abort(); ro.disconnect(); note.remove(); stage.replaceChildren(...before); } };
}
