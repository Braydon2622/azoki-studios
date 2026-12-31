/* Hearthside's own engine, joined into one file for the land field figure (js/figures/land-field.js).
   From github.com/braydon2622/hearthside, folder web/js: util, field, ground, filler, sprites, world, render, villagers,
   icons and main. MIT License, Copyright (c) 2026 Braydon.
   Changed for this page: the pictures come from one sheet, the world is painted at the screen's pixel density, one field
   channel keeps the sum of the hills so that it can be drawn, chart() draws the maps, and districts are left out. */
export default function hearthside(base) {
const HS = { ART: base, CS: 24, ICON_W: 76, ICON_H: 88, TASKBAR: 0 };
(function (HS) {
  // Small seeded random generator, so the same screen size always gives the same village.
  HS.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  HS.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  HS.lerp = (a, b, t) => a + (b - a) * t;
  HS.smooth = (a, b, v) => { const t = HS.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // Cheap 2D value noise (0..1), used for the shape of the village and wobbly paths.
  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  HS.hash2 = hash;
  HS.noise = function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  // Distance from a point to a rectangle (0 when inside).
  HS.rectDist = function (px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  };

  HS.rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
})(HS);

// The land field. Every desktop icon (its whole cell: picture plus label) adds a soft Gaussian
// "hill" of open ground, and so does every path. The hills are summed, the sum is bent a little
// with noise so edges look hand-made, and everything above one level becomes a clearing.
// That outline is then turned into a signed distance (pixels to the edge, negative inside),
// which the ground shader uses for the clearing edge, its rim and its shadow alike.
//
// The field is recomputed only when the icons change. It is kept on a coarse grid (one value
// per 4x4 pixels) and handed to the graphics card as a small texture. The card keeps the
// previous field as well and morphs from old to new itself, rippling out from where an icon
// was dropped, so the processor does nothing while the ground animates.
//
// Channels of each texel:
//   0  clearing distance (px, negative inside the clearing, clamped to +-CLAMP)
//   1  distance to the nearest icon rectangle (px, 0 on an icon, clamped to ICON_CLAMP)
//   2  the sum of the hills (the outline is where it crosses LEVEL); the app keeps districts here
//   3  village amount (0 = forest, 1 = middle of the village), fixed for a given screen size
(function (HS) {
  const R = 4;              // pixels per texel
  const SIGMA = 14;         // how far an icon's open ground spreads past its rectangle
  const PATH_SIGMA = 11;    // the same for paths (half width where the level is crossed ~ 13 px)
  const LEVEL = 0.5;        // the sum must reach this to count as clearing
  const CLAMP = 48, ICON_CLAMP = 96;
  const MORPH = 0.9;        // seconds each spot takes to change once the ripple reaches it
  const INF = 1e20;
  HS.FIELD_RES = R;
  HS.MORPH = MORPH;

  // How long after a drop the change reaches a given point (shared with the objects that
  // shrink and grow, so ground and scenery move together).
  HS.rippleDelay = (drop, x, y) => (drop ? Math.min(0.9, Math.hypot(x - drop.x, y - drop.y) / 900) : 0);

  // --- exact Euclidean distance transform (Felzenszwalb & Huttenlocher) --------------------
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const t = q - v[k]; d[q] = t * t + f[v[k]]; }
  }
  // grid: 0 at feature texels, INF elsewhere. Overwritten with squared distances in texels.
  function edt(grid, w, h, tmp) {
    const m = Math.max(w, h);
    const f = tmp.f || (tmp.f = new Float64Array(m)), d = tmp.d || (tmp.d = new Float64Array(m));
    const v = tmp.v || (tmp.v = new Int32Array(m)), z = tmp.z || (tmp.z = new Float64Array(m + 1));
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
      edt1d(f, h, d, v, z);
      for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) f[x] = grid[o + x];
      edt1d(f, w, d, v, z);
      for (let x = 0; x < w; x++) grid[o + x] = d[x];
    }
  }

  HS.Field = function (width, height) {
    const w = this.w = Math.ceil(width / R) + 1, h = this.h = Math.ceil(height / R) + 1, n = w * h;
    this.width = width; this.height = height; this.res = R;
    this.old = new Float32Array(n * 4);
    this.next = new Float32Array(n * 4);
    this.sum = new Float32Array(n);
    this.a = new Float32Array(n); this.b = new Float32Array(n); this.tmp = {};
    this.drop = null;
    this.t = 1e9;            // seconds since the last change
    this.version = 0;
    // Fixed noise that bends every outline, so clearings never look like blurred rectangles.
    this.wx = new Float32Array(n); this.wy = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = (x + 0.5) * R, py = (y + 0.5) * R, i = y * w + x;
      this.wx[i] = (HS.noise(px / 46 + 7.3, py / 46 + 1.1) - 0.5) * 18 + (HS.noise(px / 15 + 2.2, py / 15 + 9.4) - 0.5) * 6;
      this.wy[i] = (HS.noise(px / 46 + 3.9, py / 46 + 5.7) - 0.5) * 18 + (HS.noise(px / 15 + 6.1, py / 15 + 4.8) - 0.5) * 6;
    }
    for (let i = 0; i < n; i++) { this.next[i * 4] = CLAMP; this.next[i * 4 + 1] = ICON_CLAMP; this.next[i * 4 + 2] = 0; }
    this.old.set(this.next);
  };
  const P = HS.Field.prototype;

  P.setVillage = function (fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = (y * this.w + x) * 4, v = fn((x + 0.5) * R, (y + 0.5) * R);
      this.old[i + 3] = v; this.next[i + 3] = v;
    }
  };

  // Morph progress (0..1) of the texel at (x, y) right now; matches the shader.
  P.progress = function (px, py) {
    const t = HS.clamp((this.t - HS.rippleDelay(this.drop, px, py)) / MORPH, 0, 1);
    return t * t * (3 - 2 * t);
  };
  Object.defineProperty(P, 'morphing', { get() { return this.t < MORPH + 0.95; } });

  // Add Gaussian hills for rectangles to the running sum.
  function addRects(F, rects, field, sigma) {
    const { w, h, wx, wy } = field, reach = sigma * 3.2, k = -1 / (2 * sigma * sigma);
    for (const r of rects) {
      const x0 = Math.max(0, Math.floor((r.x - reach) / R)), x1 = Math.min(w - 1, Math.ceil((r.x + r.w + reach) / R));
      const y0 = Math.max(0, Math.floor((r.y - reach) / R)), y1 = Math.min(h - 1, Math.ceil((r.y + r.h + reach) / R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x, px = (x + 0.5) * R + wx[i], py = (y + 0.5) * R + wy[i];
        const dx = Math.max(r.x - px, 0, px - r.x - r.w), dy = Math.max(r.y - py, 0, py - r.y - r.h);
        F[i] += Math.exp((dx * dx + dy * dy) * k);
      }
    }
  }
  // Paths: the strongest of the segment hills (not the sum, so joints do not bulge).
  function addPaths(F, lines, field) {
    const { w, h, wx, wy } = field, reach = PATH_SIGMA * 3.2, k = -1 / (2 * PATH_SIGMA * PATH_SIGMA);
    const best = field.b; best.fill(0);
    for (const pts of lines) for (let s = 0; s + 1 < pts.length; s++) {
      const ax = pts[s].x, ay = pts[s].y, bx = pts[s + 1].x, by = pts[s + 1].y, ex = bx - ax, ey = by - ay, ll = ex * ex + ey * ey || 1;
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / R)), x1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + reach) / R));
      const y0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) / R)), y1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + reach) / R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x, px = (x + 0.5) * R + wx[i] * 0.6, py = (y + 0.5) * R + wy[i] * 0.6;
        const t = HS.clamp(((px - ax) * ex + (py - ay) * ey) / ll, 0, 1), dx = px - ax - ex * t, dy = py - ay - ey * t;
        const v = Math.exp((dx * dx + dy * dy) * k);
        if (v > best[i]) best[i] = v;
      }
    }
    for (let i = 0; i < F.length; i++) F[i] += best[i];
  }

  // Signed distance (px) to the LEVEL outline of F, written into channel ch of out.
  P.signed = function (F, out, ch) {
    const { w, h, a, b, tmp } = this, n = w * h;
    for (let i = 0; i < n; i++) { const inside = F[i] >= LEVEL; a[i] = inside ? 0 : INF; b[i] = inside ? INF : 0; }
    edt(a, w, h, tmp); edt(b, w, h, tmp);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, inside = F[i] >= LEVEL;
      let s = inside ? -(Math.sqrt(b[i]) - 0.5) : Math.sqrt(a[i]) - 0.5;
      // close to the outline, the slope of the field gives a smoother, sub-texel answer
      if (s > -1.6 && s < 1.6 && x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const gx = (F[i + 1] - F[i - 1]) * 0.5, gy = (F[i + w] - F[i - w]) * 0.5, g = Math.hypot(gx, gy);
        if (g > 1e-4) s = HS.clamp((LEVEL - F[i]) / g, -1.6, 1.6);
      }
      out[i * 4 + ch] = HS.clamp(s * R, -CLAMP, CLAMP);
    }
  };

  // Build a new field. icons: icon rectangles; open: extra open rectangles (empty district
  // slots); paths: polylines [{x, y}, ...]; district: rectangles of district blocks (or null).
  // drop: where the user let go, or null to change instantly.
  P.update = function (icons, open, paths, district, drop) {
    const { w, h } = this, n = w * h, next = this.next, old = this.old;
    // whatever is on screen right now becomes the starting point of the new morph
    if (drop && this.morphing) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = this.progress((x + 0.5) * R, (y + 0.5) * R), i = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) old[i + c] += (next[i + c] - old[i + c]) * p;
      }
    } else old.set(next);

    const F = this.sum;
    // 0: clearing = icons + open slots + paths
    F.fill(0);
    addRects(F, icons, this, SIGMA);
    addRects(F, open, this, SIGMA);
    addPaths(F, paths, this);
    this.signed(F, next, 0);
    for (let i = 0; i < n; i++) next[i * 4 + 2] = Math.min(3, F[i]);
    // 1: distance to the nearest icon (unbent, so detail keeps a steady distance from icons)
    const a = this.a;
    a.fill(INF);
    for (const r of icons) {
      const x0 = Math.max(0, Math.ceil(r.x / R - 0.5)), x1 = Math.min(w - 1, Math.floor((r.x + r.w) / R - 0.5));
      const y0 = Math.max(0, Math.ceil(r.y / R - 0.5)), y1 = Math.min(h - 1, Math.floor((r.y + r.h) / R - 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a[y * w + x] = 0;
    }
    edt(a, w, h, this.tmp);
    for (let i = 0; i < n; i++) next[i * 4 + 1] = Math.min(ICON_CLAMP, Math.sqrt(a[i]) * R);
    this.drop = drop;
    this.t = drop ? 0 : 1e9;
    if (!drop) old.set(next);
    this.version++;
  };

  P.step = function (dt) { if (this.t < 1e8) this.t += dt; };

  // Value of channel ch of the new field at a pixel (nearest texel).
  P.at = function (px, py, ch) {
    const x = HS.clamp(Math.floor(px / R), 0, this.w - 1), y = HS.clamp(Math.floor(py / R), 0, this.h - 1);
    return this.next[(y * this.w + x) * 4 + ch];
  };
})(HS);

// The ground (grass, cobblestone plazas, dirt tracks, district lawns) is painted by the graphics
// card from the land field (see field.js), into an off-screen picture that is only redrawn while
// the field morphs. The field arrives as two small float textures, the previous one and the new
// one, and the shader morphs between them itself, rippling out from where an icon was dropped.
//
// The look is gouache: painted texture tiles, broken up by brush-stroke noise whose direction
// wanders across the screen, and clearings that read as shallow sunken plazas seen from above:
// a crisp edge, a darker grass lip around it, a soft shadow inside under the lip on the side the
// light comes from (top-left), and a faintly lit inner wall on the opposite side.
(function (HS) {
  const VERT = `#version 300 es
    layout(location = 0) in vec2 p;
    void main() { gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const FRAG = `#version 300 es
    precision highp float;
    uniform vec2 uRes;       // screen size in pixels
    uniform vec2 uFieldPx;   // field size in pixels (texels * 4)
    uniform sampler2D uOld, uNew;
    uniform vec3 uDrop;      // where the change started (x, y), and 1 if it ripples from there
    uniform float uT;        // seconds since the change
    uniform float uMorph;    // seconds each spot takes to change
    uniform vec4 uGrid;      // desktop icon grid: origin x, origin y, cell width, cell height
    uniform sampler2D uGrass, uCobble, uDirt, uLawn;   // painted ground textures
    uniform float uUseTex;   // 1 once those textures have loaded
    uniform float uK;        // device pixels per pixel of the world
    uniform vec2 uMap;       // which map (1 hills, 2 outline, 3 distance) and how much of it shows
    out vec4 outColor;

    const vec2 LIGHT = vec2(0.7071, 0.7071);   // direction the light travels (from top-left)

    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.7) * 0.3 + noise(p * 4.3 + 9.1) * 0.15; }

    // Brush strokes: stretched noise whose direction drifts slowly across the screen.
    float strokes(vec2 px, float len, float wid, float seed) {
      float a = (fbm(px / 520.0 + seed) - 0.5) * 5.0 + seed;
      vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * px;
      return noise(vec2(q.x / len, q.y / wid) + seed * 13.0);
    }

    // Cobblestones: x = distance to the nearest stone edge, y = a random value per stone,
    // zw = direction from this point to the middle of its stone.
    vec4 stones(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      float d1 = 9.0, d2 = 9.0, id = 0.0;
      vec2 toC = vec2(0.0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = vec2(hash(i + g), hash(i + g + 17.3)) * 0.8 + 0.1;
        vec2 r = g + o - f;
        float d = length(r);
        if (d < d1) { d2 = d1; d1 = d; id = hash(i + g + 5.1); toC = r; } else if (d < d2) { d2 = d; }
      }
      return vec4(d2 - d1, id, toC);
    }

    // The land field here, part way between the old and the new one.
    vec4 field(vec2 px) {
      vec2 uv = px / uFieldPx;
      vec4 a = texture(uOld, uv), b = texture(uNew, uv);
      float delay = uDrop.z > 0.5 ? min(0.9, length(px - uDrop.xy) / 900.0) : 0.0;
      float t = smoothstep(0.0, 1.0, clamp((uT - delay) / uMorph, 0.0, 1.0));
      return mix(a, b, t);
    }
    // Clearing distance with its brushy wobble (the same everywhere it is asked for).
    float edge(vec2 px, float raw) {
      return raw + (fbm(px / 13.0) - 0.5) * 4.5 + (fbm(px / 47.0 + 6.0) - 0.5) * 7.0;
    }

    // The field itself, drawn like a hand coloured survey map. Not in the app: made for this figure.
    float hill(vec2 p) { return field(p).b; }
    float line(float v, float w) { return 1.0 - smoothstep(w - 0.6, w + 0.6, abs(v)); }
    vec3 chart(vec2 px) {
      vec4 f = field(px);
      float paper = 0.965 + 0.05 * fbm(px / 7.0) + 0.05 * (fbm(px / 90.0) - 0.5);
      float cross = max(line(mod(px.x + 48.0, 96.0) - 48.0, 0.5), line(mod(px.y + 48.0, 96.0) - 48.0, 0.5));
      vec3 c;
      if (uMap.x < 1.5) {                                   // the hills, added up
        float h = f.b, e = 3.0;
        vec2 g = vec2(hill(px + vec2(e, 0.0)) - hill(px - vec2(e, 0.0)), hill(px + vec2(0.0, e)) - hill(px - vec2(0.0, e))) / (2.0 * e);
        c = mix(vec3(0.23, 0.42, 0.37), vec3(0.47, 0.60, 0.36), smoothstep(0.02, 0.30, h));
        c = mix(c, vec3(0.87, 0.74, 0.45), smoothstep(0.25, 0.75, h));
        c = mix(c, vec3(0.93, 0.56, 0.34), smoothstep(0.75, 1.7, h));
        c = mix(c, vec3(0.98, 0.93, 0.83), smoothstep(1.7, 2.6, h));
        float sh = dot(g, -LIGHT) * 26.0;                   // lit from the top left, like everything else here
        c *= clamp(1.0 - sh * 0.55, 0.50, 1.42);
        float w = max(length(g), 0.002), k = 0.125, near = abs(fract(h / k) - 0.5) * k / w;
        c = mix(c, c * 0.62, (1.0 - smoothstep(0.35, 1.15, near)) * smoothstep(0.03, 0.10, h) * 0.75);
        c = mix(c, vec3(1.0, 0.97, 0.88), line((h - 0.5) / w, 1.5));
      } else if (uMap.x < 2.5) {                            // everything above one level
        float d = f.r;
        c = mix(vec3(0.95, 0.80, 0.52), vec3(0.19, 0.31, 0.29), smoothstep(-0.7, 0.7, d));
        c *= 1.0 - 0.30 * smoothstep(-10.0, 0.0, d) * step(d, 0.0) - 0.18 * smoothstep(12.0, 0.0, d) * step(0.0, d);
        c = mix(c, vec3(1.0, 0.98, 0.92), line(d, 1.6));
      } else {                                              // how far every spot is from that line
        float d = f.r, a = clamp(abs(d) / 48.0, 0.0, 1.0);
        c = d < 0.0 ? mix(vec3(0.98, 0.86, 0.60), vec3(0.80, 0.33, 0.16), a) : mix(vec3(0.62, 0.80, 0.72), vec3(0.09, 0.19, 0.26), pow(a, 0.8));
        float ring = abs(mod(d + 4.0, 8.0) - 4.0);
        c *= 1.0 - 0.34 * (1.0 - smoothstep(0.3, 1.2, ring)) * step(abs(d), 46.0) * step(4.0, abs(d));
        c = mix(c, vec3(1.0, 0.98, 0.92), line(d, 1.6));
      }
      return c * paper * (1.0 - cross * 0.10);
    }
    void main() {
      vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uK;
      if (uMap.y > 0.995) { outColor = vec4(chart(px), 1.0); return; }
      vec4 f = field(px);
      float village = f.a;
      float big = fbm(px / 260.0);
      float fine = noise(px / 5.0);
      float sBig = strokes(px, 34.0, 9.0, 1.0), sFine = strokes(px, 14.0, 3.5, 2.7);

      // --- grass: painted tile, two hues drifting across the meadow, brush strokes on top ---
      vec3 grass = mix(vec3(0.33, 0.52, 0.25), vec3(0.50, 0.66, 0.30), big);
      if (uUseTex > 0.5) grass = texture(uGrass, px / 200.0).rgb * mix(vec3(0.86, 0.92, 0.84), vec3(1.06, 1.04, 0.90), big);
      grass *= vec3(0.86, 0.93, 0.90);                                              // deeper, cooler green
      grass = mix(grass, grass * vec3(1.06, 1.03, 0.86), village * 0.35);         // sunnier in the village
      grass *= 0.88 + sBig * 0.20;
      grass = mix(grass, grass * vec3(0.86, 1.02, 1.04), smoothstep(0.55, 0.85, sFine) * 0.5);   // cool strokes
      grass = mix(grass, grass * vec3(1.10, 1.06, 0.84), smoothstep(0.62, 0.9, strokes(px, 20.0, 5.0, 4.1)) * 0.45); // warm strokes

      // --- clearing outline ---
      float sdf = edge(px, f.r);
      float inside = smoothstep(0.9, -0.9, sdf);                  // crisp, painted edge
      // a darker, richer lip of grass right around the edge
      float lip = smoothstep(8.0, 0.5, sdf) * (1.0 - inside);
      grass = mix(grass, grass * vec3(0.52, 0.62, 0.50), lip * (0.65 + sFine * 0.35));
      grass *= 1.0 - smoothstep(22.0, 6.0, sdf) * (1.0 - inside) * 0.08;   // the lawn dips toward it

      // --- the floor of the clearing ---
      // near icons it is a plaza, further out (along paths) it is a dirt track
      float plazaness = 1.0 - smoothstep(30.0, 46.0, f.g + (fbm(px / 16.0) - 0.5) * 14.0);
      vec3 dirt = mix(vec3(0.74, 0.62, 0.43), vec3(0.82, 0.72, 0.52), fbm(px / 22.0 + 5.0));
      // painted cobbles: warm pale stones lit from the top-left, soft blue-grey gaps; quieter
      // right under the icons so their labels stay easy to read
      float quiet = mix(0.35, 1.0, smoothstep(0.0, 22.0, f.g));
      vec4 st = stones((px + vec2(fbm(px / 9.0), fbm(px / 9.0 + 3.0)) * 4.0) / 15.0);
      vec3 stone = mix(vec3(0.71, 0.64, 0.53), vec3(0.63, 0.59, 0.54), st.y);
      stone = mix(stone, vec3(0.66, 0.63, 0.60), step(0.78, st.y) * 0.6);
      stone *= 1.0 + clamp(dot(st.zw, LIGHT) * 2.2, -1.0, 1.0) * 0.08 * quiet;
      stone = mix(stone, vec3(0.45, 0.45, 0.48), (1.0 - smoothstep(0.03, 0.13, st.x)) * 0.7 * quiet);
      vec3 meadow = mix(vec3(0.62, 0.76, 0.40), vec3(0.72, 0.82, 0.46), fbm(px / 40.0 + 2.0));
      vec3 tLawn = texture(uLawn, px / 240.0).rgb;
      if (uUseTex > 0.5) {
        dirt = texture(uDirt, px / 300.0).rgb;
        // the painted cobble tile only lends its brushwork, so its mirrored repeats do not show
        float brush = dot(texture(uCobble, px / 150.0 + 0.37).rgb, vec3(0.33));
        stone *= 0.9 + brush * 0.22;
        meadow = tLawn * vec3(0.84, 0.94, 0.74);
      }
      meadow *= 0.86 + sBig * 0.2;
      meadow = mix(meadow, meadow * vec3(0.88, 1.02, 1.0), smoothstep(0.55, 0.85, sFine) * 0.5);
      dirt *= 0.92 + sBig * 0.14;
      stone *= 0.95 + sBig * 0.08;
      vec3 floorCol = mix(meadow, stone, smoothstep(0.40, 0.60, village + (fbm(px / 16.0) - 0.5) * 0.3));
      floorCol = mix(dirt, floorCol, plazaness);

      // the plaza floor is a step below the grass: shadow under the lip on the light side,
      // a lit inner wall on the far side, and a faint darkening all around the edge
      float s1 = edge(px - LIGHT * 5.0, field(px - LIGHT * 5.0).r);
      float s2 = edge(px - LIGHT * 11.0, field(px - LIGHT * 11.0).r);
      float shade = smoothstep(-2.0, 3.0, s1) * 0.6 + smoothstep(-2.0, 3.0, s2) * 0.4;
      float sl = edge(px + LIGHT * 4.0, field(px + LIGHT * 4.0).r);
      float lit = smoothstep(-2.5, 1.5, sl) * smoothstep(-6.0, -1.0, sdf) * (1.0 - shade);
      floorCol *= 1.0 - smoothstep(-7.0, 0.0, sdf) * 0.12;
      floorCol = mix(floorCol, floorCol * vec3(0.58, 0.62, 0.78), shade * 0.7);
      floorCol = mix(floorCol, floorCol * vec3(1.10, 1.06, 0.94) + 0.03, lit * 0.7);

      vec3 col = mix(grass, floorCol, inside);
      col *= 0.97 + fine * 0.05;
      if (uMap.y > 0.0) col = mix(col, chart(px), uMap.y);
      outColor = vec4(col, 1.0);
    }
  `;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  HS.glProgram = function (gl, vs, fs) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(prog));
    return prog;
  };

  // gl: the shared WebGL2 context. Texture units 1-4 hold the ground tiles, 5-6 the field.
  HS.Ground = function (gl, quadVao) {
    const prog = HS.glProgram(gl, VERT, FRAG);
    gl.useProgram(prog);

    function fieldTex(unit) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    const texOld = fieldTex(5), texNew = fieldTex(6);
    gl.uniform1i(gl.getUniformLocation(prog, 'uOld'), 5);
    gl.uniform1i(gl.getUniformLocation(prog, 'uNew'), 6);
    ['uGrass', 'uCobble', 'uDirt', 'uLawn'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), 1 + i));

    const U = {};
    for (const n of ['uRes', 'uFieldPx', 'uDrop', 'uT', 'uMorph', 'uGrid', 'uUseTex', 'uK', 'uMap']) U[n] = gl.getUniformLocation(prog, n);
    let uploaded = -1, uploadedField = null, useTex = 0;

    // Load the four painted ground textures; calls done() when they are all in use.
    this.loadTextures = function (done) {
      const names = ['grass', 'cobble', 'dirt', 'lawn'];
      let left = names.length, failed = false;
      names.forEach((name, i) => {
        const img = new Image();
        img.onerror = () => { failed = true; if (--left === 0) done(false); };
        img.onload = () => {
          const t = gl.createTexture();
          gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
          if (--left === 0) { useTex = failed ? 0 : 1; done(!failed); }
        };
        img.src = HS.ART + name + '.webp';
      });
    };

    // Paint the ground into the currently bound framebuffer (w x h pixels).
    this.draw = function (world, w, h) {
      const f = world.field;
      if (f.version !== uploaded || f !== uploadedField) {
        uploaded = f.version; uploadedField = f;
        for (const [unit, tex, data] of [[5, texOld, f.old], [6, texNew, f.next]]) {
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, f.w, f.h, 0, gl.RGBA, gl.FLOAT, data);
        }
      }
      gl.useProgram(prog);
      gl.bindVertexArray(quadVao);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform2f(U.uFieldPx, f.w * f.res, f.h * f.res);
      gl.uniform3f(U.uDrop, f.drop ? f.drop.x : 0, f.drop ? f.drop.y : 0, f.drop ? 1 : 0);
      gl.uniform1f(U.uT, Math.min(f.t, 1e4));
      gl.uniform1f(U.uMorph, HS.MORPH);
      gl.uniform4f(U.uGrid, world.grid.ox, world.grid.oy, world.grid.cw, world.grid.ch);
      gl.uniform1f(U.uUseTex, useTex);
      gl.uniform1f(U.uK, this.k || 1);
      gl.uniform2f(U.uMap, this.map || 1, this.mapMix || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  };
})(HS);

// Small things drawn by code, in large numbers: bushes, little tree crowns, dabs of flowers, grass
// tufts, fences round some gardens, rows of crops and stepping stones up to the doors. They are what
// makes the village feel rich without adding more houses.
//
// A handful of shape templates are painted once (in the shared palette, lit from the top-left) and
// packed into the sprite sheet with everything else. Where each piece goes is worked out only when
// the icons change, from the land field: nothing inside a clearing, quieter detail close to icons
// (fading to nothing within about 20 px), and denser decoration along the edges of clearings.
// The pieces live in their own buffer on the graphics card, uploaded only when they change; growing
// in and shrinking away is animated by the card, so they cost almost nothing per frame.
(function (HS) {
  const S = 2;   // drawn at double size, like the other sprites
  // the shared palette written by tools/cut-sprites.ps1 (web/art/palette.json); these are its colours
  const C = {
    deep: '#244b33', green: '#446638', leaf: '#61803b', light: '#869851', lime: '#acc251',
    bark: '#4e2922', wood: '#6b4636', plank: '#8c5d47', tan: '#ba714c',
    stoneDk: '#636d82', stone: '#c8af97', stoneLt: '#ede1cd', slate: '#485669',
    red: '#b64e51', pink: '#f4ac88', yellow: '#efd16f', cream: '#ede1cd', blue: '#8fa4b3', orange: '#e37929',
    soil: '#6b4636', soilDk: '#4e2922',
  };

  function make(w, h, ax, ay, paint) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
    const g = c.getContext('2d');
    g.scale(S, S); g.lineCap = 'round'; g.lineJoin = 'round';
    paint(g, HS.rng(Math.round(w * 131 + h * 17 + ax * 7)));
    return { canvas: c, w, h, ax, ay };
  }
  const dab = (g, x, y, r, col, a) => { g.globalAlpha = a == null ? 1 : a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };

  // A leafy mass from overlapping dabs: dark base, mid tones, sunlit dabs to the upper left,
  // shade to the lower right, and a darker painted edge.
  function foliage(g, rand, cx, cy, r, n, base, mid, lit, edge) {
    const blobs = [];
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.28, d = rand() * r * 0.55;
      blobs.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, r * (0.42 + rand() * 0.22)]);
    }
    for (const [x, y, br] of blobs) dab(g, x + 0.8, y + 0.8, br + 0.9, edge, 0.85);
    for (const [x, y, br] of blobs) dab(g, x, y, br, base);
    for (const [x, y, br] of blobs) dab(g, x - br * 0.18, y - br * 0.2, br * 0.72, mid);
    for (const [x, y, br] of blobs) if (rand() < 0.8) dab(g, x - br * 0.38, y - br * 0.4, br * 0.36, lit, 0.9);
  }

  HS.buildFillerSprites = function () {
    const f = {};
    f.bush = [
      make(30, 26, 15, 22, (g, r) => foliage(g, r, 15, 13, 11, 6, C.green, C.leaf, C.light, C.deep)),
      make(26, 22, 13, 19, (g, r) => foliage(g, r, 13, 11, 9, 5, C.deep, C.green, C.leaf, '#1d3526')),
      make(30, 26, 15, 22, (g, r) => { foliage(g, r, 15, 13, 11, 6, C.green, C.leaf, C.lime, C.deep); for (let i = 0; i < 6; i++) dab(g, 7 + r() * 16, 6 + r() * 12, 1.4, i % 2 ? C.pink : C.cream); }),
      make(24, 20, 12, 17, (g, r) => foliage(g, r, 12, 10, 8, 5, C.leaf, C.light, C.lime, C.green)),
    ];
    f.crown = [
      make(44, 42, 22, 38, (g, r) => { dab(g, 22, 36, 2.4, C.bark); foliage(g, r, 22, 19, 17, 8, C.deep, C.green, C.leaf, '#1d3526'); }),
      make(40, 38, 20, 34, (g, r) => { dab(g, 20, 32, 2.2, C.bark); foliage(g, r, 20, 17, 15, 7, C.green, C.leaf, C.lime, C.deep); }),
      make(42, 40, 21, 36, (g, r) => { dab(g, 21, 34, 2.2, C.bark); foliage(g, r, 21, 18, 16, 8, '#2f5a3c', C.green, C.light, '#1d3526'); }),
    ];
    f.flowers = [C.red, C.pink, C.yellow, C.cream, C.blue, C.orange].map((col) => make(14, 12, 7, 10, (g, r) => {
      for (let i = 0; i < 3; i++) dab(g, 3 + r() * 8, 4 + r() * 6, 1.6, C.green);
      for (let i = 0; i < 6; i++) { const x = 2.5 + r() * 9, y = 2.5 + r() * 7; dab(g, x + 0.4, y + 0.4, 1.5, C.deep, 0.5); dab(g, x, y, 1.35, col); }
    }));
    f.tuft = [0, 1, 2].map(() => make(12, 10, 6, 9, (g, r) => {
      g.lineWidth = 1.1;
      for (let i = 0; i < 5; i++) {
        const x = 2 + r() * 8; g.strokeStyle = i % 2 ? C.deep : C.green;
        g.beginPath(); g.moveTo(x, 9); g.quadraticCurveTo(x + (r() - 0.5) * 3, 5, x + (r() - 0.5) * 5, 1 + r() * 3); g.stroke();
      }
    }));
    f.stone = [0, 1, 2].map((i) => make(13, 9, 6.5, 7, (g, r) => {
      g.fillStyle = C.stoneDk; g.beginPath(); g.ellipse(7, 5, 5.6, 3.6, r() - 0.5, 0, 7); g.fill();
      g.fillStyle = i === 2 ? C.stoneLt : C.stone; g.beginPath(); g.ellipse(6.6, 4.5, 4.8, 3.0, r() - 0.5, 0, 7); g.fill();
      dab(g, 5, 3.4, 1.4, C.stoneLt, 0.8);
    }));
    f.fenceH = make(26, 12, 13, 10, (g) => {
      g.strokeStyle = C.wood; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(1, 5); g.lineTo(25, 5); g.moveTo(1, 8); g.lineTo(25, 8); g.stroke();
      g.strokeStyle = C.tan; g.lineWidth = 0.8; g.beginPath(); g.moveTo(1, 4.4); g.lineTo(25, 4.4); g.stroke();
      for (const x of [2, 13, 24]) { g.fillStyle = C.bark; g.fillRect(x - 1.4, 2, 2.8, 8.5); g.fillStyle = C.plank; g.fillRect(x - 1.4, 2, 2.8, 2.2); }
    });
    f.fenceV = make(8, 28, 4, 26, (g) => {
      g.strokeStyle = C.wood; g.lineWidth = 1.6; g.beginPath(); g.moveTo(4, 2); g.lineTo(4, 26); g.stroke();
      g.strokeStyle = C.tan; g.lineWidth = 0.7; g.beginPath(); g.moveTo(3.3, 2); g.lineTo(3.3, 26); g.stroke();
      for (const y of [3, 14, 25]) { g.fillStyle = C.bark; g.fillRect(2.4, y - 2, 3.2, 3.6); g.fillStyle = C.plank; g.fillRect(2.4, y - 2, 3.2, 1.4); }
    });
    f.crops = [[C.leaf, C.light], [C.green, C.orange], [C.leaf, C.red]].map(([leaf, fruit], k) => make(50, 38, 25, 35, (g, r) => {
      g.fillStyle = C.soilDk; g.beginPath(); g.roundRect(2, 3, 46, 32, 5); g.fill();
      g.fillStyle = C.soil; g.beginPath(); g.roundRect(1.5, 2, 46, 31, 5); g.fill();
      for (let row = 0; row < 4; row++) {
        const y = 7 + row * 7.5;
        g.strokeStyle = C.soilDk; g.lineWidth = 1.2; g.beginPath(); g.moveTo(5, y + 2.8); g.lineTo(45, y + 2.8); g.stroke();
        for (let x = 6; x < 45; x += 4.6) {
          dab(g, x + 0.5, y + 0.6, 2.1, C.deep, 0.7); dab(g, x, y, 2.0, leaf); dab(g, x - 0.6, y - 0.7, 0.9, C.lime, 0.8);
          if (k && r() < 0.35) dab(g, x + 1, y + 1.2, 1.3, fruit);
        }
      }
    }));
    return f;
  };

  // What makes the filler for a world. pieces: key -> piece, so a piece that is still wanted after
  // the icons move keeps its place instead of popping.
  HS.Filler = function (world, sprites) {
    this.world = world; this.f = sprites.filler; this.pieces = new Map();
    this.dirty = true; this.cleanAt = Infinity;
  };
  const P = HS.Filler.prototype;

  P.wanted = function () {
    const w = this.world, field = w.field, f = this.f, out = new Map(), H = HS.hash2;
    const bottom = w.height - HS.TASKBAR - 4;
    const free = (x, y) => {   // not under a standing house or tree trunk
      const o = w.objAt[w.cellOf(x, y)];
      return o < 0 || w.objects[o].target === 0 || w.objects[o].kind === 'flowerbed';
    };
    const quiet = (x, y) => HS.smooth(4, 24, field.at(x, y, 1));   // 0 on and right next to icons
    const put = (key, sp, x, y, scale, cast, sway) => out.set(key, { sp, x, y, scale, cast, sway });

    // a jittered 14 px grid over the whole picture
    const STEP = 14;
    for (let gy = 0; gy * STEP < bottom; gy++) for (let gx = 0; gx * STEP < w.width; gx++) {
      const h1 = H(gx * 7 + 1, gy * 13 + 5), h2 = H(gx * 11 + 3, gy * 5 + 9), h3 = H(gx + 71, gy + 37);
      const x = (gx + 0.15 + h1 * 0.7) * STEP, y = (gy + 0.15 + h2 * 0.7) * STEP;
      const sdf = field.at(x, y, 0);
      if (sdf < 3 || y > bottom) continue;
      const q = quiet(x, y);
      if (q < 0.12) continue;
      if (!free(x, y)) continue;
      const v = w.village[w.cellOf(x, y)];
      const meadow = HS.noise(x / 95 + 3, y / 95 + 7), shrubs = HS.noise(x / 150 + 11, y / 150 + 2), key = gx + ',' + gy;
      const s = (0.7 + h3 * 0.45) * (0.45 + q * 0.55);
      if (sdf < 18) {                                     // the rim of a clearing: dense, small things
        if (h3 < 0.32) put(key, f.bush[Math.floor(h1 * 4)], x, y, s * 0.85, 5, 0.5);
        else if (h3 < 0.62) put(key, f.flowers[Math.floor(h2 * 6)], x, y, s, 1, 0);
        else if (h3 < 0.8) put(key, f.tuft[Math.floor(h1 * 3)], x, y, s, 0, 0);
      } else if (v < 0.45) {                               // forest floor, between the big trees
        if (h3 < 0.16) put(key, f.crown[Math.floor(h1 * 3)], x, y, s, 11, 1.4);
        else if (h3 < 0.34) put(key, f.bush[Math.floor(h1 * 4)], x, y, s, 5, 0.5);
        else if (h3 < 0.45) put(key, f.tuft[Math.floor(h1 * 3)], x, y, s, 0, 0);
      } else {                                            // village grass
        // flowers grow in drifts of one or two colours, not sprinkled everywhere
        if (meadow > 0.64 && h3 < 0.5) put(key, f.flowers[Math.floor((meadow * 13 + h1 * 1.5) % 6)], x, y, s, 1, 0);
        else if (shrubs > 0.64 && h3 < 0.4) put(key, f.bush[Math.floor(h1 * 4)], x, y, s, 5, 0.5);
        else if (h3 < 0.06) put(key, f.crown[Math.floor(h1 * 3)], x, y, s, 11, 1.4);
        else if (h3 < 0.24) put(key, f.tuft[Math.floor(h1 * 3)], x, y, s, 0, 0);
        else if (h3 > 0.985) put(key, f.flowers[Math.floor(h2 * 6)], x, y, s, 1, 0);
      }
    }

    // small fields of crops (four beds in a square) on the outskirts of the village, where there is room
    for (let gy = 1; gy * 130 < bottom - 60; gy++) for (let gx = 1; gx * 150 < w.width - 60; gx++) {
      const x = gx * 150 + (H(gx, gy + 300) - 0.5) * 40, y = gy * 130 + (H(gx + 300, gy) - 0.5) * 30;
      const v = w.village[w.cellOf(x, y)];
      if (v < 0.5 || v > 0.88 || HS.noise(x / 200 + 21, y / 200 + 4) < 0.5) continue;
      let ok = true;
      for (let dy = -80; dy <= 4 && ok; dy += 21) for (let dx = -56; dx <= 56; dx += 28) {
        if (field.at(x + dx, y + dy, 0) < 10 || quiet(x + dx, y + dy) < 0.9 || !free(x + dx, y + dy)) { ok = false; break; }
      }
      if (!ok) continue;
      const kind = Math.floor(H(gx + 9, gy + 9) * 3);
      for (const [k, p] of out) if (p.x > x - 58 && p.x < x + 58 && p.y > y - 78 && p.y < y + 8) out.delete(k);   // clear the ground first
      for (const [dx, dy, i] of [[-26, -40, 0], [26, -40, 1], [-26, 0, 2], [26, 0, 3]]) {
        put('c' + gx + ',' + gy + ',' + i, f.crops[(kind + (i === 3 ? 1 : 0)) % 3], x + dx, y + dy, 1, 0, 0);
      }
    }

    // round each standing house: stepping stones to the door, and a fence along some gardens
    for (const hs of w.allHouses()) {
      if (hs.target !== 1) continue;
      const id = Math.round(hs.x) + ',' + Math.round(hs.y), hh = H(Math.round(hs.x), Math.round(hs.y));
      for (let i = 0; i < 3; i++) {
        const x = hs.x + (H(i, Math.round(hs.x)) - 0.5) * 6, y = hs.y + 10 + i * 11;
        if (field.at(x, y, 0) > 2 && quiet(x, y) > 0.5 && free(x, y + 4)) put('s' + id + i, f.stone[i], x, y, 1, 0, 0);
      }
      if (hh < 0.55) {
        const half = hs.sp.w * 0.56, fy = hs.y + 12;
        for (let x = hs.x - half; x <= hs.x + half; x += 24) {
          if (Math.abs(x - hs.x) < 16) continue;   // the gate
          if (field.at(x, fy, 0) > 6 && quiet(x, fy) > 0.8) put('f' + id + x.toFixed(0), f.fenceH, x, fy, 1, 4, 0);
        }
        for (const sx of [-1, 1]) for (let y = fy - 24; y > hs.y - hs.sp.h * 0.6; y -= 24) {
          const x = hs.x + sx * (half + 1);
          if (field.at(x, y, 0) > 6 && quiet(x, y) > 0.8) put('v' + id + sx + y.toFixed(0), f.fenceV, x, y, 1, 4, 0);
        }
      }
    }
    return out;
  };

  // Work out the filler again (the icons changed). Pieces that stay keep their place; new ones grow
  // in and gone ones shrink away, both following the ripple from the drop point.
  P.update = function (drop, now) {
    const want = this.wanted(), pieces = this.pieces;
    for (const [k, p] of pieces) {
      if (want.has(k) || p.dir < 0) continue;
      p.dir = -1; p.start = now + HS.rippleDelay(drop, p.x, p.y) * (drop ? 1 : 0);
      if (!drop) pieces.delete(k);
    }
    for (const [k, n] of want) {
      const p = pieces.get(k);
      if (p && p.dir >= 0 && p.sp === n.sp) continue;
      n.dir = drop ? 1 : 0;
      n.start = now + (drop ? HS.rippleDelay(drop, n.x, n.y) + 0.35 + HS.hash2(Math.round(n.x), Math.round(n.y)) * 0.5 : 0);
      n.phase = n.x * 0.011 + n.y * 0.005;   // the same rolling gust as the big trees
      pieces.set(k, n);
    }
    this.cleanAt = drop ? now + 2.6 : Infinity;
    this.dirty = true;
  };

  // Drop pieces that have finished shrinking away (once the change is over).
  P.step = function (now) {
    if (now < this.cleanAt) return;
    this.cleanAt = Infinity;
    for (const [k, p] of this.pieces) {
      if (p.dir < 0) this.pieces.delete(k);
      else if (p.dir > 0 && now > p.start + 1) p.dir = 0;
    }
    this.dirty = true;
  };

  // Write the pieces into a sprite batch (only when they changed).
  P.fill = function (batch) {
    batch.reset();
    for (const p of this.pieces.values()) {
      batch.add(p.sp, p.x, p.y, p.scale, p.scale, false, 1, 1, 1, 1, 0, p.sway, p.phase, p.cast, p.dir);
      batch.data[(batch.n - 1) * 20 + 19] = p.start;
    }
    this.dirty = false;
  };
})(HS);

(function (HS) {
  const S = 2; // code-drawn sprites are drawn at double size so they stay crisp

  function make(w, h, ax, ay, paint, s) {
    s = s || S;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
    const g = c.getContext('2d');
    g.scale(s, s);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const extra = paint(g) || {};
    return Object.assign({ canvas: c, w, h, ax, ay }, extra);
  }

  function glowSprite() {
    return make(64, 64, 32, 32, (g) => {
      const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,214,140,.85)');
      gr.addColorStop(0.35, 'rgba(255,170,80,.28)');
      gr.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
  }

  function whiteSprite() { return make(4, 4, 0, 0, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); }); }
  function puffSprite() {
    return make(16, 16, 8, 8, (g) => {
      const gr = g.createRadialGradient(8, 8, 0.5, 8, 8, 8);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 16, 16);
    });
  }

  function puffSprite() {
    return make(16, 16, 8, 8, (g) => {
      const gr = g.createRadialGradient(8, 8, 0.5, 8, 8, 8);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 16, 16);
    });
  }

  function birdSprite() {
    return make(18, 8, 9, 6, (g) => {
      g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(2, 2); g.quadraticCurveTo(6, 2, 9, 6); g.quadraticCurveTo(12, 2, 16, 2); g.stroke();
    });
  }

  HS.buildSprites = function () {
    const s = { house: [], tree: [], blossom: [], pine: [], bush: [], flowerbed: [], decor: [], cypress: [], tub: [], villager: [], cat: [], dog: [], lantern: null,
      glow: glowSprite(), white: whiteSprite(), puff: puffSprite(), bird: birdSprite(), filler: HS.buildFillerSprites() };
    HS.sprites = s;
    return s;
  };

  // Every sprite in the set, for packing into the renderer's sprite sheet.
  HS.allSprites = function (s) {
    const out = [];
    const walk = (o) => {
      for (const k of Object.keys(o)) {
        if (Array.isArray(o[k])) out.push(...o[k]);
        else if (o[k] && o[k].canvas) out.push(o[k]);
        else if (o[k] && typeof o[k] === 'object') walk(o[k]);
      }
    };
    walk(s);
    return out;
  };
  // --- painted art ---------------------------------------------------------------
  // The real art: individual transparent PNGs in web/art (cut from the generated sheets by
  // tools/cut-sprites.ps1). Each entry says which picture to use and how wide to draw it.
  // If a picture fails to load, the code-drawn placeholder for that kind simply stays.
  // Sizes follow the high eagle-eye camera at 1920x1080: a cottage roof is about two icon cells
  // (140-150 px) wide, a big tree crown 80-105 px, a villager about 30 px tall.
  // Houses: [picture, width, chimney position across the roof (-0.5 left edge .. 0.5 right edge)].
  const ART = {
    house:     { dir: 'houses', items: [[0, 150, 0.25], [1, 146, -0.26], [2, 148, -0.39], [3, 150, -0.27], [4, 146, 0.19], [5, 152, 0.2], [6, 148, 0.32], [7, 150, 0.32]] },
    tree:      { dir: 'trees', items: [[0, 104], [1, 94], [5, 92], [3, 82], [0, 90], [1, 84], [7, 96]] },
    pine:      { dir: 'trees', items: [[4, 86], [4, 76]] },
    cypress:   { dir: 'trees', items: [[4, 28], [4, 24]] },
    bush:      { dir: 'trees', items: [[6, 46], [1, 44], [3, 42]] },
    blossom:   { dir: 'trees', items: [[2, 86], [6, 82]] },
    flowerbed: { dir: 'props', items: [[6, 58]] },
    tub:       { dir: 'props', items: [[7, 30]] },
    lantern:   { dir: 'props', items: [[9, 26]] },
    decor:     { dir: 'props', items: [[0, 72], [1, 52], [2, 66], [3, 46], [4, 46], [5, 40], [8, 46]] },
    // people and cats are all shrunk by the same amount, so children stay shorter than adults
    villager:  { dir: 'villagers', scale: 0.1, items: [[0], [1], [2], [3], [4], [5], [6], [7], [8], [9]] },
    cat:       { dir: 'animals', scale: 0.06, items: [[0], [1], [2], [3]] },
    dog:       { dir: 'animals', scale: 0.066, items: [[4], [5], [6], [7]] },
  };

  function fromImage(img, drawW, kind, chimneyX) {
    const iw = drawW, ih = drawW * img[3] / img[2], pad = 4;
    const w = iw + pad * 2, h = ih + 5;
    const sp = make(w, h, w / 2, ih * 0.97, (g) => {
      g.imageSmoothingQuality = 'high';
      g.drawImage(HS.sheet, img[0], img[1], img[2], img[3], pad, 0, iw, ih);
    }, 1.4);   // painted art is kept at 1.4x its size on screen: crisp enough, and half the memory of 2x
    if (kind === 'house') {
      sp.windows = [];                                           // window positions are not known for painted houses...
      sp.glowAt = { x: 0, y: -ih * 0.07, size: iw * 0.95 };      // ...so at night the thin front wall glows as a whole
      sp.chimney = { x: iw * (chimneyX || 0), y: -ih * 0.9 };
    }
    return sp;
  }

  // All the pictures are on one sheet: [x, y, width, height, width of the original].
  const SHEET = {'animals/00':[339,792,23,22,259],'animals/01':[366,792,23,22,261],'animals/02':[393,792,23,22,256],'animals/03':[420,792,23,22,258],'animals/04':[311,792,24,24,244],'animals/05':[221,792,25,26,253],'animals/06':[250,792,27,25,276],'animals/07':[281,792,26,25,266],'houses/00':[4,4,225,252,307],'houses/01':[233,4,219,252,306],'houses/02':[4,260,222,237,306],'houses/03':[230,260,225,236,311],'houses/04':[459,260,219,234,314],'houses/05':[682,4,228,246,315],'houses/06':[456,4,222,247,313],'houses/07':[682,260,225,234,313],'props/00':[131,661,108,102,259],'props/01':[243,661,78,96,196],'props/02':[325,661,99,95,219],'props/03':[821,661,69,49,228],'props/04':[519,661,69,73,215],'props/05':[665,661,60,64,213],'props/06':[428,661,87,81,214],'props/07':[772,661,45,55,192],'props/08':[592,661,69,70,233],'props/09':[729,661,39,61,139],'trees/00':[4,501,156,156,322],'trees/01':[312,501,141,143,313],'trees/02':[859,501,129,132,308],'trees/03':[732,501,123,134,296],'trees/04':[599,501,129,135,303],'trees/05':[457,501,138,138,315],'trees/06':[4,661,123,127,308],'trees/07':[164,501,144,144,317],'villagers/00':[928,661,30,46,201],'villagers/01':[67,792,32,44,214],'villagers/02':[163,792,27,41,179],'villagers/03':[962,661,30,46,197],'villagers/04':[894,661,30,47,202],'villagers/05':[136,792,23,42,154],'villagers/06':[194,792,23,40,156],'villagers/07':[103,792,29,44,195],'villagers/08':[4,792,30,45,203],'villagers/09':[38,792,25,45,167]};
  HS.loadArt = function (s) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('no art')); im.src = HS.ART + 'sheet.webp'; }).then((im) => {
      HS.sheet = im;
      for (const kind of Object.keys(ART)) {
        const a = ART[kind];
        const list = a.items.map((it) => { const at = SHEET[a.dir + '/' + String(it[0]).padStart(2, '0')]; return fromImage(at, a.scale ? at[4] * a.scale : it[1], kind, it[2]); });
        if (kind === 'lantern') s.lantern = list[0]; else s[kind] = list;
      }
      return s;
    });
  };
})(HS);

// The world: a grid of cells covering the screen, the village laid out on it,
// and the rules for how it rearranges around the desktop icons.
(function (HS) {
  const CS = HS.CS;
  const PLAZA_PAD = 16;   // how far open ground extends past an icon, in pixels
  const PATH_HALF = 13;   // half the width of a path, in pixels

  // --- a small priority queue for route finding -------------------------------
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  };
  Heap.prototype.pop = function () {
    const k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(), n = k.length;
    if (n) {
      let i = 0;
      for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = lk; v[i] = lv;
    }
    return top;
  };

  HS.World = function (width, height, sprites) {
    const W = this.W = Math.ceil(width / CS), H = this.H = Math.ceil(height / CS), N = W * H;
    this.width = width; this.height = height;
    this.village = new Float32Array(N);
    // Per-cell summaries of the land field, for walking and placing things (0..1, >0.5 = yes).
    this.plazaT = new Float32Array(N);   // open ground around icons
    this.pathT = new Float32Array(N);    // paths between icon groups
    this.distT = new Float32Array(N);    // district blocks
    this.field = new HS.Field(width, height);
    this.blocked = new Uint8Array(N);
    this.objAt = new Int32Array(N).fill(-1);
    this.wobble = new Float32Array(N);
    this.objects = [];
    this.houses = [];
    this.lanterns = new Map();
    this.clusters = [];
    // "Districts": big solid blocks of icons, which get lanes and lawns instead of one huge plaza.
    this.lane = new Uint8Array(N);     // 1 where a district lane runs (where villagers walk)
    this.props = new Map();            // houses in empty slots, small things in the gaps between icons
    this.grid = { ox: 0, oy: 0, cw: HS.ICON_W, ch: HS.ICON_H };   // the icon grid, for drawing lanes
    this.spots = [];                   // places a villager can go and stand
    this.sprites = sprites;
    this.dirty = true;
    this.version = 0;

    const rand = HS.rng(W * 1000 + H);
    const occ = new Uint8Array(N);
    const idx = (x, y) => y * W + x;
    const maxRow = Math.floor((height - HS.TASKBAR - 6) / CS);

    // Where the village is: a noisy blob in the middle of the screen, forest around it.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ex = (x + 0.5 - W * 0.5) / (W * 0.36), ey = (y + 0.5 - H * 0.5) / (H * 0.40);
      const e = 1 - Math.hypot(ex, ey) + (HS.noise(x / 9 + 40, y / 9 + 11) - 0.5) * 0.55;
      this.village[idx(x, y)] = HS.clamp(0.5 + e * 2.5, 0, 1);
      this.wobble[idx(x, y)] = HS.noise(x / 3.1 + 3, y / 3.1 + 8);
    }
    // the field carries the village amount too, smoothly interpolated, for the ground shader
    this.field.setVillage((px, py) => {
      const fx = HS.clamp(px / CS - 0.5, 0, W - 1), fy = HS.clamp(py / CS - 0.5, 0, H - 1);
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
      const v = this.village;
      return HS.lerp(HS.lerp(v[idx(x0, y0)], v[idx(x1, y0)], tx), HS.lerp(v[idx(x0, y1)], v[idx(x1, y1)], tx), ty);
    });

    const add = (o) => {
      o.target = 1; o.scale = 1; o.delay = 0; o.phase = rand() * 6.28; o.id = this.objects.length;
      for (const c of o.cells) { occ[c] = 1; this.objAt[c] = o.id; }
      this.objects.push(o);
      return o;
    };

    // Houses, on a roomy staggered grid. Seen from high above a cottage roof is about two icon
    // cells wide, so there are fewer, larger houses with lanes and gardens between them.
    const HW = 6, HD = 6;   // house footprint in cells (about 144 x 144 px)
    const pick = (list) => list[Math.floor(rand() * list.length)];
    // houses are dealt from a shuffled deck, so every roof colour turns up before any repeats
    let deck = [];
    const houseDeck = () => {
      if (!deck.length) { deck = sprites.house.slice(); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } }
      return deck.pop();
    };
    let row = 0;
    for (let gy = 1; gy + HD + 1 < maxRow; gy += HD + 2, row++) {
      for (let gx = 1 + (row % 2) * 4; gx + HW + 1 < W; gx += HW + 3) {
        const cx = gx + Math.floor(rand() * 2), cy = gy + Math.floor(rand() * 2);
        if (cx + HW >= W || cy + HD >= maxRow) continue;
        if (this.village[idx(cx + (HW >> 1), cy + (HD >> 1))] < 0.6 || rand() > 0.82) continue;
        const sp = houseDeck();
        const fp = [];
        for (let y = cy; y < cy + HD; y++) for (let x = cx; x < cx + HW; x++) fp.push(idx(x, y));
        const x = (cx + HW / 2) * CS, y = (cy + HD) * CS - 2;
        const h = add({ kind: 'house', sp, x, y, cells: fp, blocking: true,
          bbox: { x: x - sp.w / 2 + 8, y: y - sp.h + 10, w: sp.w - 16, h: sp.h - 12 },
          door: idx(cx + (HW >> 1), cy + HD), smoke: 0 });
        this.houses.push(h);
        for (let xx = cx; xx < cx + HW; xx++) occ[idx(xx, cy + HD)] = 2; // keep the doorstep clear
        for (let yy = cy - 1; yy <= cy + HD; yy++) for (let xx = cx - 1; xx <= cx + HW; xx++) {   // and a garden strip round it
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && !occ[idx(xx, yy)]) occ[idx(xx, yy)] = 3;
        }
      }
    }

    // Trees and garden things, on a staggered three-cell grid: a closed canopy of overlapping
    // crowns in the forest, sparse greenery inside the village.
    for (let gy = 0, r = 0; gy < H; gy += 3, r++) {
      for (let gx = r % 2 ? 1 : 0; gx < W; gx += 3) {
        const cx = Math.min(W - 1, gx + Math.floor(rand() * 2)), cy = Math.min(H - 1, gy + Math.floor(rand() * 2));
        const c = idx(cx, cy);
        if (occ[c]) continue;
        const v = this.village[c];
        let kind = null;
        if (v < 0.45) { if (rand() < 0.88) kind = rand() < 0.3 ? 'pine' : 'tree'; }
        else if (rand() < 0.3) {
          const k = rand();
          kind = k < 0.34 ? 'tree' : k < 0.5 ? 'blossom' : k < 0.66 ? 'bush' : k < 0.8 ? 'flowerbed' : 'decor';
          if (kind === 'decor' && !sprites.decor.length) kind = 'bush';
        }
        if (!kind) continue;
        let fp = [c];
        if (kind === 'flowerbed' || kind === 'decor') { if (cx + 1 >= W || occ[c + 1]) continue; fp = [c, c + 1]; }
        const sp = pick(sprites[kind]);
        const x = (cx + fp.length / 2) * CS + (rand() - 0.5) * 12, y = (cy + 1) * CS - 3 + (rand() - 0.5) * 8;
        add({ kind, sp, x, y, cells: fp, blocking: true, sway: kind === 'tree' || kind === 'blossom' || kind === 'pine',
          bbox: { x: x - sp.w / 2 + sp.w * 0.12, y: y - sp.h + sp.h * 0.12, w: sp.w * 0.76, h: sp.h * 0.8 } });
      }
    }
    this.objects.sort((a, b) => a.y - b.y);
    this.objects.forEach((o, i) => { o.id = i; for (const c of o.cells) this.objAt[c] = i; });
  };

  const P = HS.World.prototype;

  // Round off the corners of a route through grid cells, so paths curve instead of zig-zagging.
  function smoothLine(pts) {
    for (let it = 0; it < 3 && pts.length > 2; it++) {
      const out = [pts[0]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      out.push(pts[pts.length - 1]);
      pts = out;
    }
    return pts;
  }

  P.cellOf = function (px, py) {
    return HS.clamp(Math.floor(py / CS), 0, this.H - 1) * this.W + HS.clamp(Math.floor(px / CS), 0, this.W - 1);
  };
  P.cellCenter = function (c) { return { x: (c % this.W + 0.5) * CS, y: (Math.floor(c / this.W) + 0.5) * CS }; };

  // Cheapest route between two cells. cost(cell) returns how hard a cell is to cross
  // (Infinity = impossible). strict = don't squeeze diagonally between two obstacles.
  P.route = function (from, to, cost, strict) {
    const W = this.W, H = this.H, N = W * H;
    const g = this._g || (this._g = new Float32Array(N)), prev = this._prev || (this._prev = new Int32Array(N));
    g.fill(Infinity); prev.fill(-1);
    const heap = new Heap();
    const tx = to % W, ty = Math.floor(to / W);
    g[from] = 0; heap.push(0, from);
    while (heap.k.length) {
      const c = heap.pop();
      if (c === to) break;
      const x = c % W, y = Math.floor(c / W);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx, k = cost(n);
        if (k === Infinity) continue;
        if (strict && dx && dy && (cost(y * W + nx) === Infinity || cost(ny * W + x) === Infinity)) continue;
        const ng = g[c] + k * (dx && dy ? 1.414 : 1);
        if (ng < g[n]) { g[n] = ng; prev[n] = c; heap.push(ng + Math.hypot(nx - tx, ny - ty) * 0.9, n); }
      }
    }
    if (prev[to] === -1 && from !== to) return null;
    const out = [];
    for (let c = to; c !== -1; c = prev[c]) out.push(c);
    return out.reverse();
  };

  // Route for a villager on foot: around buildings and trees, preferring paths and plazas.
  P.walkRoute = function (from, to) {
    const b = this.blocked, pt = this.pathT, pl = this.plazaT, di = this.distT, ln = this.lane;
    return this.route(from, to, (c) => {
      if (b[c] && c !== from) return Infinity;
      if (di[c] > 0.5) return ln[c] ? 1 : 6;          // inside a district, stick to the lanes
      return (pt[c] > 0.5 || pl[c] > 0.5) ? 1 : 2.4;
    }, true);
  };

  // Where a villager actually puts their feet when crossing a cell. Inside a district this is
  // pulled onto the nearest lane, so they walk between the icons and not underneath them.
  P.walkPoint = function (c) {
    const p = this.cellCenter(c), g = this.grid;
    if (this.distT[c] > 0.5) {
      const lx = g.ox + Math.round((p.x - g.ox) / g.cw) * g.cw, ly = g.oy + Math.round((p.y - g.oy) / g.ch) * g.ch;
      if (Math.abs(lx - p.x) <= 13) p.x = lx;
      if (Math.abs(ly - p.y) <= 13) p.y = ly + 2;
    }
    return p;
  };

  P.allHouses = function () {
    const out = this.houses.slice();
    for (const p of this.props.values()) if (p.kind === 'house') out.push(p);
    return out;
  };

  // Rearrange the village for a new set of icon rectangles.
  // drop = where the user let go (so the change ripples outward from there), or null to apply instantly.
  P.update = function (icons, drop) {
    const W = this.W, H = this.H, N = W * H;
    const plazaT = this.plazaT, pathT = this.pathT, distT = this.distT;
    plazaT.fill(0); pathT.fill(0); distT.fill(0);

    // 0. big solid blocks of icons become districts; their empty slots count as open ground too
    const dz = null;   // the app also turns solid blocks of icons into districts; there are never enough icons here
    const solid = icons;

    // 1. rough open ground under and around every icon, cell by cell. This is only used to plan
    //    the paths; the real outline comes from the land field further down.
    const reach = PLAZA_PAD + CS * 1.6;
    const stamp = (field, rects) => {
      for (const r of rects) {
        const x0 = Math.max(0, Math.floor((r.x - reach) / CS)), x1 = Math.min(W - 1, Math.floor((r.x + r.w + reach) / CS));
        const y0 = Math.max(0, Math.floor((r.y - reach) / CS)), y1 = Math.min(H - 1, Math.floor((r.y + r.h + reach) / CS));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = HS.rectDist((x + 0.5) * CS, (y + 0.5) * CS, r);
          const v = HS.clamp(0.5 + (PLAZA_PAD - d) / (1.6 * CS), 0, 1);
          if (v > field[y * W + x]) field[y * W + x] = v;
        }
      }
    };
    stamp(plazaT, solid);

    // 2. anything that would stand on or in front of an icon tucks away
    const want = new Uint8Array(this.objects.length).fill(1);
    const padded = solid.map((r) => ({ x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 }));
    for (const o of this.objects) for (const r of padded) if (HS.rectsOverlap(o.bbox, r)) { want[o.id] = 0; break; }

    // 3. group icons that sit next to each other into clusters
    const parent = icons.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < icons.length; i++) for (let j = i + 1; j < icons.length; j++) {
      const a = icons[i], b = icons[j];
      const gx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), 0), gy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h), 0);
      if (Math.hypot(gx, gy) < 40) parent[find(i)] = find(j);
    }
    const groups = new Map();
    icons.forEach((r, i) => { const k = find(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    this.clusters = [...groups.values()].map((rs) => {
      let best = rs[0], bd = Infinity;
      const mx = rs.reduce((s, r) => s + r.x + r.w / 2, 0) / rs.length, my = rs.reduce((s, r) => s + r.y + r.h / 2, 0) / rs.length;
      for (const r of rs) { const d = Math.hypot(r.x + r.w / 2 - mx, r.y + r.h / 2 - my); if (d < bd) { bd = d; best = r; } }
      return { x: best.x + best.w / 2, y: best.y + best.h / 2, cell: this.cellOf(best.x + best.w / 2, best.y + best.h / 2), size: rs.length };
    });

    // 4. connect the clusters with paths (shortest set of links, plus one extra so there is a loop to stroll)
    const cl = this.clusters, edges = [];
    if (cl.length > 1) {
      const inTree = [0], used = new Set();
      while (inTree.length < cl.length) {
        let best = null;
        for (const a of inTree) for (let b = 0; b < cl.length; b++) {
          if (inTree.includes(b)) continue;
          const d = Math.hypot(cl[a].x - cl[b].x, cl[a].y - cl[b].y);
          if (!best || d < best.d) best = { a, b, d };
        }
        inTree.push(best.b); edges.push(best); used.add(Math.min(best.a, best.b) + ':' + Math.max(best.a, best.b));
      }
      if (cl.length > 3) {
        let best = null;
        for (let a = 0; a < cl.length; a++) for (let b = a + 1; b < cl.length; b++) {
          if (used.has(a + ':' + b)) continue;
          const d = Math.hypot(cl[a].x - cl[b].x, cl[a].y - cl[b].y);
          if (!best || d < best.d) best = { a, b, d };
        }
        if (best) edges.push(best);
      }
    }
    const onPath = new Uint8Array(N);
    const objAt = this.objAt, objects = this.objects, village = this.village, wobble = this.wobble;
    const pathCost = (c) => {
      if (onPath[c]) return 0.3;
      if (plazaT[c] > 0.5) return 0.4;
      let k = 1 + wobble[c] * 1.6;
      const o = objAt[c];
      if (o >= 0 && want[o]) k += objects[o].kind === 'house' ? 9 : village[c] < 0.45 ? 0.5 : 1.5;
      return k;
    };
    const lanternSpots = new Map(), lines = [];
    for (const e of edges) {
      const cells = this.route(cl[e.a].cell, cl[e.b].cell, pathCost, false);
      if (!cells) continue;
      lines.push(smoothLine(cells.map((c) => this.cellCenter(c))));
      let since = 3;
      for (const c of cells) {
        onPath[c] = 1;
        if (plazaT[c] < 0.4 && ++since >= 7 && c % W < W - 2) {
          since = 0;
          lanternSpots.set('p' + c, { x: (c % W + 0.5) * CS + 15, y: (Math.floor(c / W) + 0.5) * CS + 2 });
        }
      }
    }
    for (let c = 0; c < N; c++) {
      if (!onPath[c]) continue;
      const x = c % W, y = Math.floor(c / W);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const v = HS.clamp(0.5 + (PATH_HALF - Math.hypot(dx, dy) * CS) / (1.4 * CS), 0, 1);
        if (v > pathT[ny * W + nx]) pathT[ny * W + nx] = v;
      }
      // whatever stands on the path makes way; trees right beside it too
      const o = objAt[c]; if (o >= 0) want[o] = 0;
      for (const n of [c - 1, c + 1]) { const t = n >= 0 && n < N ? objAt[n] : -1; if (t >= 0 && objects[t].kind !== 'house') want[t] = 0; }
    }

    // 5. the land field: icons, empty district slots and paths, all as one outline
    const field = this.field;
    this.lines = lines;
    field.update(icons, [], lines, null, drop);
    for (let c = 0; c < N; c++) {
      const p = this.cellCenter(c);
      const s = field.at(p.x, p.y, 0), near = field.at(p.x, p.y, 1);
      plazaT[c] = near < 44 ? HS.clamp(0.5 - s / 24, 0, 1) : 0;
      distT[c] = 0;
    }
    // anything whose foot stands in the clearing makes way
    for (const o of this.objects) {
      if (!want[o.id]) continue;
      const hw = o.sp.w * 0.28;
      if (field.at(o.x - hw, o.y - 4, 0) < 5 || field.at(o.x, o.y - 4, 0) < 5 || field.at(o.x + hw, o.y - 4, 0) < 5) want[o.id] = 0;
    }

    // 6. apply, with the change rippling out from where the icon was dropped
    const wave = (px, py) => HS.rippleDelay(drop, px, py);
    this.blocked.fill(0);
    for (const o of objects) {
      const t = want[o.id];
      if (!drop) { o.target = o.scale = t; o.delay = 0; }
      else if (t !== o.target) { o.target = t; o.delay = wave(o.x, o.y) + (t ? 0.55 + HS.hash2(o.id, 7) * 0.9 : 0); }
      if (t && o.blocking) for (const c of o.cells) this.blocked[c] = 1;
    }

    // 7. district furnishings: a house where four empty slots make a square (a cottage is two
    //    slots wide), a tree or a prop in a single empty slot, and small things in the gaps between
    //    side-by-side icons (which are the only places nothing covers on a full desktop)
    const wanted = new Map(), freeGaps = [];
    for (const [k, p] of this.props) if (!wanted.has(k)) p.target = 0;
    for (const [k, d] of wanted) {
      let p = this.props.get(k);
      if (!p) {
        p = Object.assign(d, { scale: drop ? 0 : 1, delay: drop ? wave(d.x, d.y) + 0.5 : 0, phase: HS.hash2(d.x | 0, d.y | 0) * 6.28, smoke: 0 });
        if (p.kind === 'house') p.door = this.cellOf(p.x, p.y + 8);
        this.props.set(k, p);
      }
      p.target = 1;
      if (p.kind === 'house') {   // villagers go around the house, not through it
        for (let yy = p.y - p.sp.h * 0.9; yy <= p.y - 4; yy += CS / 2) for (let xx = p.x - p.sp.w * 0.42; xx <= p.x + p.sp.w * 0.42; xx += CS / 2) {
          const c = this.cellOf(xx, yy); if (c !== p.door) this.blocked[c] = 1;
        }
      }
    }

    // lanterns: along the paths, and in some district gaps
    for (const [k, l] of this.lanterns) if (!lanternSpots.has(k)) l.target = 0;
    for (const [k, pos] of lanternSpots) {
      const l = this.lanterns.get(k);
      if (l) l.target = 1;
      else this.lanterns.set(k, { x: pos.x, y: pos.y, scale: drop ? 0 : 1, target: 1, delay: drop ? 0.8 : 0 });
    }

    // places a villager can go and stand: anywhere on an ordinary plaza, and in a district
    // the free gaps between icons, where they can actually be seen
    const maxRow = Math.floor((this.height - HS.TASKBAR - 6) / CS);
    this.spots = [];
    for (let c = 0; c < N; c++) {
      if (plazaT[c] > 0.6 && distT[c] < 0.5 && !this.blocked[c] && Math.floor(c / W) < maxRow) {
        const p = this.cellCenter(c); this.spots.push({ cell: c, x: p.x, y: p.y, loose: true });
      }
    }
    for (const f of freeGaps) { const c = this.cellOf(f.x, f.y); if (!this.blocked[c]) this.spots.push({ cell: c, x: f.x, y: f.y, loose: false }); }
    this.dirty = true;
    this.version++;
  };

  // Advance the animations: ground morphing, things shrinking and growing back.
  P.step = function (dt) {
    // the ground morph itself runs on the graphics card; it only needs the clock
    this.field.step(dt);
    if (this.field.morphing) this.dirty = true;
    // "animating" tells the drawing code whether the still scenery needs repainting this frame
    let anim = false;
    for (const o of this.objects) if (o.scale !== o.target) { anim = true; break; }
    for (const p of this.props.values()) if (p.scale !== p.target) { anim = true; break; }
    for (const l of this.lanterns.values()) if (l.scale !== l.target) { anim = true; break; }
    this.animating = anim;
    for (const [key, p] of this.props) {
      if (p.scale === p.target) continue;
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.scale += (p.target - p.scale) * (1 - Math.exp(-dt * (p.target ? 5 : 12)));
      if (Math.abs(p.target - p.scale) < 0.01) { p.scale = p.target; if (!p.target) this.props.delete(key); }
    }
    for (const o of this.objects) {
      if (o.scale === o.target) continue;
      if (o.delay > 0) { o.delay -= dt; continue; }
      // things tuck away quickly; trees regrow slowly from a sapling, buildings rise a little faster
      if (o.target) o.scale = Math.min(1, o.scale + dt * (o.sway ? 0.55 : 1.4));
      else o.scale += (o.target - o.scale) * (1 - Math.exp(-dt * 12));
      if (Math.abs(o.target - o.scale) < 0.01) o.scale = o.target;
    }
    for (const [c, l] of this.lanterns) {
      if (l.delay > 0) { l.delay -= dt; continue; }
      l.scale += (l.target - l.scale) * (1 - Math.exp(-dt * 8));
      if (Math.abs(l.target - l.scale) < 0.02) l.scale = l.target;
      if (!l.target && l.scale < 0.02) this.lanterns.delete(c);
    }
  };
})(HS);

// One WebGL2 renderer for the whole picture.
//
// Every frame:
//   1. shadows: every standing thing's own silhouette, blurred and pushed away from the light
//      (which comes from the top-left) by its height, is gathered into a half-size shadow picture
//      with "keep the darkest", so overlapping shadows never double up (every second frame),
//   2. the frame starts as the ground (its own off-screen picture, repainted only while it morphs)
//      with the shadow picture laid over it, in one pass,
//   3. every standing thing (buildings, trees, props, villagers, smoke, birds) is drawn on top as
//      textured rectangles cut from one big sprite sheet ("atlas"), all in a single draw call,
//   4. a finishing pass over the whole frame: drifting cloud shadows, a soft bloom on the
//      highlights, the time-of-day colour grade, and a faint paper grain,
//   5. night lights are added last, so they stay warm however dark the night grade gets.
// Keeping it to one canvas and a handful of draw calls is what keeps the processor cost low.
(function (HS) {
  const FLOATS = 20;   // per sprite instance: rect(4) uv(4) colour(4) pivot+rotation+sway(4) misc(4)
  const SHADOW_DIR = [0.9, 0.62];   // shadow offset per pixel of height (light from the top-left)

  const SPRITE_VS = `#version 300 es
    layout(location = 0) in vec2 aCorner;
    layout(location = 1) in vec4 iRect;    // x, y, w, h in pixels (before rotation)
    layout(location = 2) in vec4 iUV;      // u0, v0, u1, v1 in the atlas
    layout(location = 3) in vec4 iColor;   // multiplies the sprite (rgb) and its opacity (a)
    layout(location = 4) in vec4 iPivot;   // foot x, y; rotation about it; sway at the top (px)
    layout(location = 5) in vec4 iMisc;    // sway phase; height it stands (0 = casts no shadow); height above the ground
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uShadow;                 // 1 when drawing shadows instead of the things themselves
    uniform float uFiller;                 // 1 for the code-drawn filler: misc.z = grow (1) / shrink (-1), misc.w = when
    uniform vec2 uShadowDir;
    uniform float uFade;
    out vec2 vUV;
    out vec4 vColor;
    void main() {
      vec2 p = iRect.xy + aCorner * iRect.zw;
      float h = 1.0 - aCorner.y;
      // wind: a slow gust rolls across the screen (the phase follows position), with a quicker flutter on top
      float gust = 0.6 + 0.4 * sin(uTime * 0.37 - iMisc.x * 0.6);
      vec2 sway = vec2(sin(uTime * 1.3 + iMisc.x) * 0.75 + sin(uTime * 2.7 + iMisc.x * 1.9) * 0.25,
                       sin(uTime * 1.1 + iMisc.x * 1.3) * 0.25) * iPivot.w * gust;
      p += sway * h * h;
      float c = cos(iPivot.z), s = sin(iPivot.z);
      vec2 d = p - iPivot.xy;
      p = iPivot.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
      float lift = iMisc.z, grow = 1.0;
      if (uFiller > 0.5) {
        float t = clamp((uTime - iMisc.w) / 0.7, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        grow = iMisc.z > 0.5 ? t : (iMisc.z < -0.5 ? 1.0 - t : 1.0);
        if (grow < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        p = iPivot.xy + (p - iPivot.xy) * grow;
        lift = 0.0;
      }
      if (uShadow > 0.5) {
        if (iMisc.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        p += uShadowDir * (iMisc.y + lift) * grow;
      }
      vUV = mix(iUV.xy, iUV.zw, aCorner);
      vColor = iColor; vColor.a *= uFade;
      gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
    }`;
  const SPRITE_FS = `#version 300 es
    precision mediump float;
    uniform sampler2D uAtlas;
    uniform highp float uShadow;
    in vec2 vUV;
    in vec4 vColor;
    out vec4 o;
    void main() {
      if (uShadow > 0.5) {
        // a lower-detail level of the sprite sheet is a cheap blur of the silhouette
        float a = texture(uAtlas, vUV, 2.5).a * vColor.a;
        o = vec4(a, a, a, a);
        return;
      }
      vec4 t = texture(uAtlas, vUV);
      o = vec4(t.rgb * vColor.rgb, t.a) * vColor.a;
    }`;

  const QUAD_VS = `#version 300 es
    layout(location = 0) in vec2 p;
    void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  // Starts the frame: the ground with the shadow picture laid over it in a cool shade.
  const SHADE_FS = `#version 300 es
    precision mediump float;
    uniform sampler2D uShadowTex, uGround;
    uniform vec2 uRes;
    out vec4 o;
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      float s = texture(uShadowTex, uv).r;
      o = vec4(texture(uGround, uv).rgb * mix(vec3(1.0), vec3(0.40, 0.47, 0.66), s * 0.72), 1.0);
    }`;
  // Bloom, step 1: keep only the bright parts of the frame, at a quarter of the size.
  const BRIGHT_FS = `#version 300 es
    precision mediump float;
    uniform sampler2D uScene;
    uniform vec2 uRes;       // size of the small picture
    uniform float uThreshold;
    out vec4 o;
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes, t = 0.5 / uRes;
      vec3 c = (texture(uScene, uv + vec2(-t.x, -t.y) * 0.5).rgb + texture(uScene, uv + vec2(t.x, -t.y) * 0.5).rgb +
                texture(uScene, uv + vec2(-t.x, t.y) * 0.5).rgb + texture(uScene, uv + vec2(t.x, t.y) * 0.5).rgb) * 0.25;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      o = vec4(c * smoothstep(uThreshold, uThreshold + 0.25, l), 1.0);
    }`;
  // Bloom, step 2: blur it, once across and once down.
  const BLUR_FS = `#version 300 es
    precision mediump float;
    uniform sampler2D uSrc;
    uniform vec2 uRes, uDir;
    out vec4 o;
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes, d = uDir / uRes;
      vec3 c = texture(uSrc, uv).rgb * 0.227;
      c += (texture(uSrc, uv + d * 1.385).rgb + texture(uSrc, uv - d * 1.385).rgb) * 0.316;
      c += (texture(uSrc, uv + d * 3.231).rgb + texture(uSrc, uv - d * 3.231).rgb) * 0.070;
      o = vec4(c, 1.0);
    }`;
  const POST_FS = `#version 300 es
    precision highp float;
    uniform sampler2D uScene, uCloud, uBloom;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec3 uGain, uLift;     // time-of-day grade: highlights are multiplied by gain, shadows lifted toward lift
    uniform float uK, uMapMix;
    uniform vec3 uGrade;           // saturation, contrast (S-curve amount), bloom strength
    out vec4 o;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      vec3 col = texture(uScene, uv).rgb;
      vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uK;
      vec3 plain = col;
      // cloud shadows: two layers of soft noise drifting with the wind
      vec2 wind = vec2(9.0, 3.5) * uTime;
      float c = texture(uCloud, (px + wind) / 1300.0).r * 0.68 + texture(uCloud, (px + wind * 1.25) / 520.0 + 0.31).r * 0.32;
      float cloud = smoothstep(0.46, 0.62, c);
      col = mix(col, col * vec3(0.68, 0.74, 0.90), cloud * 0.42);
      // grade
      col += texture(uBloom, uv).rgb * uGrade.z;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uGrade.x);
      col = clamp(col, 0.0, 1.0);
      col = mix(col, col * col * (3.0 - 2.0 * col), uGrade.y);
      col = col * uGain + uLift * (1.0 - col);
      // paper: a fixed fine grain plus faint large blotches, like pigment settling on rough paper
      float grain = hash(floor(px)) - 0.5;
      float paper = texture(uCloud, px / 340.0 + 0.71).r - 0.5;
      col *= 1.0 + grain * 0.035 + paper * 0.05;
      o = vec4(mix(col, plain, uMapMix), 1.0);   // the maps are shown as drawn, without the evening light
    }`;

  // A seamless 256x256 noise picture for the clouds (value noise that wraps at the edges).
  function cloudPixels() {
    const N = 256, out = new Uint8Array(N * N);
    const lattice = (p) => { const g = new Float32Array(p * p); const r = HS.rng(p * 7 + 3); for (let i = 0; i < g.length; i++) g[i] = r(); return g; };
    const octaves = [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]].map(([p, a]) => ({ p, a, g: lattice(p) }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0;
      for (const o of octaves) {
        const fx = x / N * o.p, fy = y / N * o.p, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), p = o.p, g = o.g;
        const a = g[(y0 % p) * p + x0 % p], b = g[(y0 % p) * p + (x0 + 1) % p], c = g[((y0 + 1) % p) * p + x0 % p], d = g[((y0 + 1) % p) * p + (x0 + 1) % p];
        v += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * o.a;
      }
      out[y * N + x] = Math.round(HS.clamp(v, 0, 1) * 255);
    }
    return out;
  }

  // A growable list of sprite instances.
  function Batch() { this.data = new Float32Array(FLOATS * 512); this.n = 0; }
  Batch.prototype.reset = function () { this.n = 0; };
  // Sprite sp with its foot at (x, y), scaled by sx, sy. flip mirrors it. Optional colour multiply,
  // rotation about the foot, sway (pixels the top swings in the wind) with its phase, the height
  // it stands (for its shadow; 0 = no shadow) and how high above the ground it is (birds).
  Batch.prototype.add = function (sp, x, y, sx, sy, flip, r, g, b, a, rot, sway, phase, cast, lift) {
    if (!sp || !sp.uv) return;
    if ((this.n + 1) * FLOATS > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const d = this.data, o = this.n * FLOATS, uv = sp.uv;
    const w = sp.w * sx, h = sp.h * sy;
    d[o] = flip ? x - (sp.w - sp.ax) * sx : x - sp.ax * sx; d[o + 1] = y - sp.ay * sy; d[o + 2] = w; d[o + 3] = h;
    d[o + 4] = flip ? uv[2] : uv[0]; d[o + 5] = uv[1]; d[o + 6] = flip ? uv[0] : uv[2]; d[o + 7] = uv[3];
    d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = a;
    d[o + 12] = x; d[o + 13] = y; d[o + 14] = rot || 0; d[o + 15] = sway || 0;
    d[o + 16] = phase || 0; d[o + 17] = (cast || 0) * Math.abs(sy); d[o + 18] = lift || 0; d[o + 19] = 0;
    this.n++;
  };
  Batch.prototype.sprite = function (sp, x, y, scale, cast, sway, phase) {
    this.add(sp, x, y, scale, scale, false, 1, 1, 1, 1, 0, sway || 0, phase || 0, cast || 0, 0);
  };

  HS.Renderer = function (canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true,
      powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl; this.canvas = canvas; this.fade = 1;
    const self = this;
    const uniforms = (prog, names) => { const u = {}; for (const n of names) u[n] = gl.getUniformLocation(prog, n); return u; };

    // full-screen rectangle, shared by the ground and the full-screen passes
    const quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.ground = new HS.Ground(gl, quadVao);

    // sprites (and their shadows)
    const sprog = HS.glProgram(gl, SPRITE_VS, SPRITE_FS);
    const sU = uniforms(sprog, ['uRes', 'uTime', 'uShadow', 'uFiller', 'uShadowDir', 'uFade']);
    gl.useProgram(sprog);
    gl.uniform1i(gl.getUniformLocation(sprog, 'uAtlas'), 7);
    gl.uniform2f(sU.uShadowDir, SHADOW_DIR[0], SHADOW_DIR[1]);
    const cb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    // one instance buffer for the things redrawn every frame, one for the filler (changes rarely)
    function instanced() {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cb);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let i = 0; i < 5; i++) {
        gl.enableVertexAttribArray(1 + i);
        gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
        gl.vertexAttribDivisor(1 + i, 1);
      }
      gl.bindVertexArray(null);
      return { vao, buf, size: 0, n: 0 };
    }
    const sceneGpu = instanced(), fillerGpu = instanced(), lightsGpu = instanced();

    // full-screen passes
    const shadeProg = HS.glProgram(gl, QUAD_VS, SHADE_FS), shadeU = uniforms(shadeProg, ['uRes']);
    gl.useProgram(shadeProg); gl.uniform1i(gl.getUniformLocation(shadeProg, 'uShadowTex'), 11); gl.uniform1i(gl.getUniformLocation(shadeProg, 'uGround'), 10);
    const brightProg = HS.glProgram(gl, QUAD_VS, BRIGHT_FS), brightU = uniforms(brightProg, ['uRes', 'uThreshold']);
    gl.useProgram(brightProg); gl.uniform1i(gl.getUniformLocation(brightProg, 'uScene'), 8);
    const blurProg = HS.glProgram(gl, QUAD_VS, BLUR_FS), blurU = uniforms(blurProg, ['uRes', 'uDir', 'uSrc']);
    const pprog = HS.glProgram(gl, QUAD_VS, POST_FS), pU = uniforms(pprog, ['uRes', 'uTime', 'uGain', 'uLift', 'uGrade', 'uK', 'uMapMix']);
    gl.useProgram(pprog);
    gl.uniform1i(gl.getUniformLocation(pprog, 'uScene'), 8);
    gl.uniform1i(gl.getUniformLocation(pprog, 'uCloud'), 9);
    gl.uniform1i(gl.getUniformLocation(pprog, 'uBloom'), 12);
    const cloud = gl.createTexture();
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, cloud);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, cloudPixels());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

    // Off-screen pictures. Texture units: 8 frame, 10 ground, 11 shadows, 12 + 13 bloom.
    let W = 0, H = 0;
    const T = this.targets = {};
    function target(name, unit, w, h, filter, format) {
      if (T[name]) { gl.deleteTexture(T[name].tex); gl.deleteFramebuffer(T[name].fb); }
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format || gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      T[name] = { tex, fb, w, h, unit };
    }
    let WW = 0, WH = 0;   // size of the world
    this.resize = function (ww, wh, k) {
      const w = Math.round(ww * k), h = Math.round(wh * k);
      WW = ww; WH = wh; this.ground.k = k; this.k = k;
      if (w === W && h === H) return;
      W = canvas.width = w; H = canvas.height = h;
      target('scene', 8, W, H, gl.LINEAR);
      target('ground', 10, W, H, gl.NEAREST);
      target('shadow', 11, Math.ceil(W / 2), Math.ceil(H / 2), gl.LINEAR, gl.R8);
      target('bloomA', 12, Math.ceil(W / 4), Math.ceil(H / 4), gl.LINEAR);
      target('bloomB', 13, Math.ceil(W / 4), Math.ceil(H / 4), gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.groundDirty = true;
    };

    // --- the sprite sheet ---------------------------------------------------------------------
    // Every sprite's little canvas is packed into one big texture (rows of sprites, tallest first),
    // and each sprite remembers where it landed (sp.uv). The gaps are wide enough that the blurred
    // lower-detail levels used for shadows do not pick up the neighbours.
    const atlasTex = gl.createTexture();
    this.setSprites = function (list) {
      const uniq = [...new Set(list.filter((s) => s && s.canvas))];
      const AW = 2048, pad = 12;
      uniq.sort((a, b) => b.canvas.height - a.canvas.height);
      let x = pad, y = pad, rowH = 0;
      for (const sp of uniq) {
        const w = sp.canvas.width, h = sp.canvas.height;
        if (x + w + pad > AW) { x = pad; y += rowH + pad; rowH = 0; }
        sp._ax = x; sp._ay = y; x += w + pad; rowH = Math.max(rowH, h);
      }
      const AH = y + rowH + pad;
      const c = document.createElement('canvas'); c.width = AW; c.height = AH;
      const g = c.getContext('2d');
      for (const sp of uniq) {
        g.drawImage(sp.canvas, sp._ax, sp._ay);
        sp.uv = [sp._ax / AW, sp._ay / AH, (sp._ax + sp.canvas.width) / AW, (sp._ay + sp.canvas.height) / AH];
      }
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.atlasSize = [AW, AH];
      c.width = c.height = 0;
    };
    // Once the final sprite sheet is on the graphics card, the little canvases it was built from are
    // no longer needed; shrinking them to nothing hands their memory back.
    this.releaseSprites = function (list) {
      for (const sp of list) if (sp && sp.canvas && sp.uv) { sp.canvas.width = 0; sp.canvas.height = 0; }
    };

    this.scene = new Batch();   // everything standing, in depth order
    this.lights = new Batch();  // night lights, added on top of the finished frame
    this.filler = new Batch();  // code-drawn filler; set fillerDirty after changing it

    function upload(gpu, batch, usage) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.buf);
      const bytes = batch.n * FLOATS * 4;
      if (bytes > gpu.size) { gpu.size = batch.data.byteLength; gl.bufferData(gl.ARRAY_BUFFER, gpu.size, usage); }
      if (batch.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.n * FLOATS);
      gpu.n = batch.n;
    }
    function drawGpu(gpu, time, shadow, filler) {
      if (!gpu.n) return;
      gl.useProgram(sprog);
      gl.bindVertexArray(gpu.vao);
      gl.uniform2f(sU.uRes, WW, WH);
      gl.uniform1f(sU.uFade, filler ? self.fade : 1);
      gl.uniform1f(sU.uTime, time);
      gl.uniform1f(sU.uShadow, shadow ? 1 : 0);
      gl.uniform1f(sU.uFiller, filler ? 1 : 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gpu.n);
    }
    function fullscreen(prog, t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
      gl.viewport(0, 0, t ? t.w : W, t ? t.h : H);
      gl.useProgram(prog);
      gl.bindVertexArray(quadVao);
    }

    // The time-of-day grade, set by main.js: gain, lift, [saturation, contrast, bloom].
    this.grade = { gain: [1, 1, 1], lift: [0, 0, 0], look: [1, 0.15, 0.3], threshold: 0.72 };

    // Draw one frame. Fill this.scene and this.lights first.
    // Shadows and bloom change slowly, and both pictures are kept between frames, so they are
    // refreshed only every second and every fourth frame (always when asked to, with full = true).
    let frameNo = 0;
    this.render = function (world, time, full) {
      frameNo++;
      const doShadows = full || frameNo % 2 === 0 || this.fillerDirty, doBloom = full || frameNo % 4 === 1;
      if (this.groundDirty || world.dirty) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.ground.fb);
        gl.disable(gl.BLEND);
        this.ground.draw(world, W, H);
        this.groundDirty = false;
      }
      upload(sceneGpu, this.scene, gl.DYNAMIC_DRAW);
      if (this.fillerDirty) { upload(fillerGpu, this.filler, gl.STATIC_DRAW); this.fillerDirty = false; }
      // shadows: gathered with "keep the darkest" (refreshed every second frame)
      if (doShadows) {
        gl.enable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.shadow.fb);
        gl.viewport(0, 0, T.shadow.w, T.shadow.h);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.blendEquation(gl.MAX);
        drawGpu(fillerGpu, time, true, true);
        drawGpu(sceneGpu, time, true, false);
        gl.blendEquation(gl.FUNC_ADD);
        gl.disable(gl.BLEND);
      }
      // the frame starts as the ground with the shadows laid over it, in one pass
      fullscreen(shadeProg, T.scene);
      gl.uniform2f(shadeU.uRes, W, H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // the things themselves
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawGpu(fillerGpu, time, false, true);
      drawGpu(sceneGpu, time, false, false);
      gl.disable(gl.BLEND);

      // bloom: bright parts at a quarter size, blurred across then down
      const g = this.grade;
      if (doBloom) {
        fullscreen(brightProg, T.bloomA);
        gl.uniform2f(brightU.uRes, T.bloomA.w, T.bloomA.h);
        gl.uniform1f(brightU.uThreshold, g.threshold);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        fullscreen(blurProg, T.bloomB);
        gl.uniform2f(blurU.uRes, T.bloomB.w, T.bloomB.h); gl.uniform2f(blurU.uDir, 1.5, 0); gl.uniform1i(blurU.uSrc, 12);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        fullscreen(blurProg, T.bloomA);
        gl.uniform2f(blurU.uDir, 0, 1.5); gl.uniform1i(blurU.uSrc, 13);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // finishing pass onto the screen
      fullscreen(pprog, null);
      gl.uniform2f(pU.uRes, W, H);
      gl.uniform1f(pU.uTime, time);
      gl.uniform1f(pU.uK, this.k);
      gl.uniform1f(pU.uMapMix, this.ground.mapMix || 0);
      gl.uniform3fv(pU.uGain, g.gain);
      gl.uniform3fv(pU.uLift, g.lift);
      gl.uniform3fv(pU.uGrade, g.look);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (this.lights.n) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        upload(lightsGpu, this.lights, gl.DYNAMIC_DRAW);
        drawGpu(lightsGpu, time, false, false);
        gl.disable(gl.BLEND);
      }
    };
  };
})(HS);

// The residents. Each one has a home, wanders between plazas along the paths,
// stops to idle, goes home at night, and hops with curiosity when an icon lands nearby.
(function (HS) {
  const CS = HS.CS;
  const TUNICS = ['#c4553f', '#3f7f86', '#d9a441', '#6d6f9c', '#7a9a4a', '#b5657c', '#e6e0d0', '#4f6fa8'];
  const HAIR = ['#3a2a20', '#6b4a2b', '#1f1b1a', '#a9652f', '#d8d2c4'];
  const SKIN = ['#f1cfa8', '#e0b48a', '#c99772'];

  HS.Villagers = function (world) {
    this.world = world;
    this.list = [];
    this.rand = HS.rng(99);
    this.sync();
  };
  const P = HS.Villagers.prototype;

  P.activeHouses = function () { return this.world.allHouses().filter((h) => h.target === 1); };

  P.spawn = function (kind) {
    const r = this.rand, w = this.world, homes = this.activeHouses();
    const home = homes.length ? homes[Math.floor(r() * homes.length)] : null;
    const spot = !home && w.spots.length ? w.spots[Math.floor(r() * w.spots.length)] : null;
    const p = home ? w.cellCenter(home.door) : spot ? { x: spot.x, y: spot.y } : { x: w.width / 2, y: w.height / 2 };
    const v = {
      kind, home, x: p.x, y: p.y, ox: (r() - 0.5) * 10, oy: (r() - 0.5) * 8,
      spi: Math.floor(r() * 1000), state: 'idle', timer: r() * 4, act: 'look', actT: 0, route: null, ri: 0, goingHome: false, goal: null, dest: null,
      speed: kind !== 'person' ? 46 : 24 + r() * 12, phase: r() * 6, hop: 0, face: 1, look: r() * 6,
      owl: r() < 0.2, tunic: TUNICS[Math.floor(r() * TUNICS.length)], hair: HAIR[Math.floor(r() * HAIR.length)],
      skin: SKIN[Math.floor(r() * SKIN.length)], hat: r() < 0.3, fur: ['#3a3532', '#d98b3a', '#e9e4da'][Math.floor(r() * 3)],
    };
    this.list.push(v);
    return v;
  };

  // Keep the population in step with how many icon plazas there are.
  P.sync = function () {
    const want = HS.clamp(6 + this.world.clusters.length * 2, 8, 15);
    const people = this.list.filter((v) => v.kind === 'person').length;
    for (let i = people; i < want; i++) this.spawn('person');
    // two animals live in the village: a cat and a dog
    for (const pet of ['cat', 'dog']) if (!this.list.some((v) => v.kind === pet)) this.spawn(pet);
  };

  // The world just rearranged: everyone re-plans, and those near the drop get curious.
  P.worldChanged = function (drop) {
    const w = this.world, r = this.rand;
    this.sync();
    for (const v of this.list) {
      if (v.state === 'walk') { this.idle(v, 0.2 + r() * 0.8); v.act = 'look'; v.route = null; }
      if (drop && v.state !== 'inside' && Math.hypot(v.x - drop.x, v.y - drop.y) < 190) {
        v.hop = 0.75 + r() * 0.3;
        let best = null, bd = Infinity;
        for (const s of w.spots) {
          const d = Math.hypot(s.x - drop.x, s.y - drop.y) + r() * 30;
          if (d < bd) { bd = d; best = s; }
        }
        v.goal = best; v.timer = Math.min(v.timer, 0.3);
      }
    }
  };

  P.pickGoal = function (v, night) {
    const w = this.world, r = this.rand;
    v.goingHome = false;
    const at = (c) => { const p = w.cellCenter(c); return { cell: c, x: p.x, y: p.y, loose: true }; };
    if (v.goal) { const g = v.goal; v.goal = null; if (!w.blocked[g.cell]) return g; }
    if (v.kind === 'person' && night > 0.65 && !v.owl) {
      if (!v.home || v.home.target !== 1) { const hs = this.activeHouses(); v.home = hs.length ? hs[Math.floor(r() * hs.length)] : null; }
      if (v.home) { v.goingHome = true; const d = at(v.home.door); d.loose = false; return d; }
    }
    if (v.kind === 'person' && w.spots.length && r() < 0.7) return w.spots[Math.floor(r() * w.spots.length)];
    // otherwise a short wander nearby
    const cx = Math.floor(v.x / CS), cy = Math.floor(v.y / CS), maxRow = Math.floor((w.height - HS.TASKBAR - 6) / CS);
    for (let i = 0; i < 12; i++) {
      const x = cx + Math.floor((r() - 0.5) * 18), y = cy + Math.floor((r() - 0.5) * 14);
      if (x < 1 || y < 1 || x >= w.W - 1 || y >= maxRow) continue;
      const c = y * w.W + x;
      if (w.blocked[c]) continue;
      if (w.distT[c] > 0.5) { if (w.lane[c]) { const p = w.walkPoint(c); return { cell: c, x: p.x, y: p.y, loose: false }; } continue; }
      if (w.village[c] > 0.5 || w.pathT[c] > 0.5 || w.plazaT[c] > 0.5) return at(c);
    }
    return null;
  };

  P.step = function (dt, night) {
    const w = this.world, r = this.rand;
    for (const v of this.list) {
      v.look += dt;
      if (v.hop > 0) { v.hop -= dt; continue; }

      if (v.state === 'inside') {
        const evicted = !v.home || v.home.target !== 1;
        if (evicted || night < 0.35) { v.timer -= dt; if (evicted || v.timer <= 0) { v.state = 'idle'; v.timer = 0.5 + r(); } }
        continue;
      }

      if (v.state === 'idle') {
        v.timer -= dt; v.actT += dt;
        if (v.act === 'chat' && v.partner) v.face = v.partner.x > v.x ? 1 : -1;
        if (v.timer > 0) continue;
        const goal = this.pickGoal(v, night);
        const path = goal ? w.walkRoute(w.cellOf(v.x, v.y), goal.cell) : null;
        if (path && path.length > 1) this.startWalk(v, path, goal);
        else if (path && v.goingHome) { v.state = 'inside'; v.timer = 2 + r() * 20; }
        else this.idle(v, 1 + r() * 3);
        continue;
      }

      // walking: along a smoothed line through the route, easing in at the start and out at the end
      const rt = v.route;
      v.walkT += dt;
      const left = v.routeLen - v.done;
      let step = v.speed * dt * Math.min(1, 0.25 + v.walkT * 1.6) * Math.max(0.35, Math.min(1, left / 14));
      v.phase += step * (v.kind !== 'person' ? 0.45 : 0.36);    // footfalls follow the distance actually walked
      while (step > 0 && v.ri < rt.length) {
        const p = rt[v.ri], dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.6 * Math.max(1, d * 0.3)) v.face = dx > 0 ? 1 : -1;
        if (d <= step) { v.x = p.x; v.y = p.y; step -= d; v.done += d; v.ri++; }
        else { v.x += dx / d * step; v.y += dy / d * step; v.done += step; step = 0; }
      }
      if (v.ri >= rt.length) {
        if (v.goingHome && v.home && v.home.target === 1) { v.state = 'inside'; v.timer = 2 + r() * 25; }
        else this.idle(v, (v.kind !== 'person' ? 4 : 3) + r() * 7);
      }
    }
  };

  // Set off along a route of cells: the cells' walking points (on the lanes inside districts),
  // rounded off into a smooth line, with each villager keeping slightly to their own side.
  P.startWalk = function (v, path, goal) {
    const w = this.world, side = v.ox * 0.35, pts = [{ x: v.x, y: v.y }];
    for (let i = 1; i < path.length - 1; i++) { const p = w.walkPoint(path[i]); pts.push({ x: p.x + side, y: p.y + v.oy * 0.2 }); }
    pts.push({ x: goal.x + (goal.loose ? v.ox : 0), y: goal.y + (goal.loose ? v.oy : 0) });
    let route = pts;
    for (let it = 0; it < 2 && route.length > 2; it++) {
      const out = [route[0]];
      for (let i = 0; i + 1 < route.length; i++) {
        const a = route[i], b = route[i + 1];
        out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      out.push(route[route.length - 1]);
      route = out;
    }
    let len = 0;
    for (let i = 1; i < route.length; i++) len += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
    Object.assign(v, { route, ri: 1, routeLen: len, done: 0, walkT: 0, dest: goal, state: 'walk', act: null, partner: null });
  };

  // Stand about for a while, doing one of a few small things: looking around, chatting with
  // someone close by, crouching to tend the flowers, stretching, a happy little hop. Cats sit or groom.
  P.idle = function (v, time) {
    const r = this.rand, k = r();
    v.state = 'idle'; v.timer = time; v.actT = 0; v.partner = null;
    if (v.kind !== 'person') { v.act = k < 0.5 ? 'sit' : k < 0.8 ? 'groom' : 'look'; return; }   // pets sit, groom or scratch, or look about
    const near = this.list.find((o) => o !== v && o.kind === 'person' && o.state === 'idle' && Math.hypot(o.x - v.x, o.y - v.y) < 50);
    if (near && k < 0.6) { v.act = 'chat'; v.partner = near; v.timer = Math.max(time, 4 + r() * 4); if (!near.partner) { near.act = 'chat'; near.partner = v; near.actT = 0; near.timer = Math.max(near.timer, v.timer); } }
    else v.act = k < 0.4 ? 'look' : k < 0.62 ? 'crouch' : k < 0.8 ? 'stretch' : 'hop';
  };

  // Add a villager to a sprite batch. There is one picture per villager, so walking is shown by
  // bobbing and rocking it from side to side, and mirroring it to face the other way.
  HS.drawVillager = function (batch, v) {
    const walking = v.state === 'walk' && v.hop <= 0;
    let lift = v.hop > 0 ? Math.abs(Math.sin(v.hop * 10)) * 7 : 0;
    const s = HS.sprites, cat = v.kind !== 'person';
    const set = cat ? s[v.kind] : s.villager;
    if (!set || !set.length) return;
    const sp = set[v.spi % set.length];
    let bob = walking ? Math.abs(Math.sin(v.phase)) * 1.5 : 0;
    let tilt = walking ? Math.sin(v.phase) * 0.09 : Math.sin(v.look * 0.7) * 0.025, sy = 1;
    if (!walking && v.state === 'idle') {
      const t = v.actT || 0, ease = Math.min(1, t * 3);
      if (v.act === 'crouch') { sy = 1 - 0.14 * ease; tilt = 0.12 * ease + Math.sin(t * 2.2) * 0.04; }        // tending the flowers
      else if (v.act === 'stretch') { sy = 1 + 0.06 * Math.max(0, Math.sin(Math.min(t, 1.6) * 2)); }
      else if (v.act === 'hop') { lift += t < 1.2 ? Math.abs(Math.sin(t * 7.8)) * 3.5 : 0; }
      else if (v.act === 'chat') { bob = Math.max(0, Math.sin(t * 5.3 + v.spi)) * 0.9; tilt = Math.sin(t * 1.7 + v.spi) * 0.05; }
      else if (v.act === 'sit') { sy = 1 - 0.18 * ease; }
      else if (v.act === 'groom') { sy = 1 - 0.12 * ease; tilt = Math.sin(t * 6) * 0.08 * ease; }
    }
    // the shadow is cast by the renderer from the figure itself; a hop throws it a little further
    batch.add(sp, v.x, v.y - lift - bob, 1, sy, v.face < 0, 1, 1, 1, 1, tilt * (v.face < 0 ? -1 : 1), 0, 0, cat ? 4 : 8, lift + bob);
  };
})(HS);

(function (HS) {
  HS.GLYPHS = {
    folder: '<path d="M4 12a3 3 0 0 1 3-3h10l4 4h16a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e9b84a"/><path d="M4 17h36v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#f6d06a"/>',
    doc: '<path d="M10 4h17l8 8v25a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#f7f7f5"/><path d="M27 4v8h8z" fill="#cfd4dc"/><path d="M13 19h17M13 24h17M13 29h11" stroke="#8f98a8" stroke-width="2"/>',
    image: '<rect x="5" y="8" width="34" height="28" rx="3" fill="#f7f7f5"/><rect x="8" y="11" width="28" height="22" fill="#8fc6e8"/><circle cx="16" cy="18" r="3" fill="#f7dc6f"/><path d="M8 33l9-10 6 6 5-4 8 8z" fill="#5a9a5a"/>',
    music: '<rect x="6" y="6" width="32" height="32" rx="8" fill="#d8587a"/><path d="M19 29V15l11-2v13" stroke="#fff" stroke-width="2.5" fill="none"/><circle cx="16.5" cy="29" r="3.2" fill="#fff"/><circle cx="27.5" cy="26" r="3.2" fill="#fff"/>',
    app: '<rect x="6" y="6" width="32" height="32" rx="8" fill="#4a86c8"/><path d="M14 28l8-12 8 12z" fill="#fff"/>',
    bin: '<path d="M12 14h20l-2 22a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="#dfe6ee"/><rect x="10" y="10" width="24" height="4" rx="2" fill="#b9c4d2"/><path d="M19 19v14M25 19v14" stroke="#9aa7b8" stroke-width="2"/>',
  };
})(HS);
// One village on one canvas: what main.js does in the app, without the page around it.
HS.Stage = function (canvas, sprites) {
  const renderer = new HS.Renderer(canvas), view = { w: 1, h: 1 }, smoke = [], birds = [];
  let world, villagers, filler, time = 0;
  renderer.setSprites(HS.allSprites(sprites));
  const GRADE = [
    [0,    .30, .36, .64,  .008, .014, .036,  .66, .16, .55, .55],
    [4.5,  .30, .36, .64,  .008, .014, .036,  .66, .16, .55, .55],
    [6,    .96, .72, .66,  .060, .030, .060,  .95, .12, .45, .62],
    [7.5, 1.03, .97, .88,  .020, .012, .020, 1.05, .15, .32, .70],
    [9,   1.04, 1.01, .95, .010, .008, .012, 1.08, .18, .28, .74],
    [16.5,1.04, 1.01, .95, .010, .008, .012, 1.08, .18, .28, .74],
    [18.5,1.10, .82, .62,  .060, .020, .080, 1.14, .20, .55, .62],
    [20,   .62, .50, .72,  .040, .030, .080,  .82, .14, .55, .58],
    [21.5, .30, .36, .64,  .008, .014, .036,  .66, .16, .55, .55],
    [24,   .30, .36, .64,  .008, .014, .036,  .66, .16, .55, .55]];
  const NIGHT = [[0, 1], [5, 1], [6.5, 0], [18.3, 0], [20.5, 1], [24, 1]];
  // How tall each kind of thing stands, for the length of its shadow (pixels).
  const CAST = { house: 18, tree: 22, pine: 26, blossom: 20, bush: 7, cypress: 18, flowerbed: 3, tub: 5, decor: 8, lantern: 14 };
  function keyed(keys, h) {
    for (let i = 1; i < keys.length; i++) if (h <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = (h - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, j) => HS.lerp(v, b[j + 1], t));
    }
    return keys[keys.length - 1].slice(1);
  }
  function newBird(anywhere) {
    const dir = Math.random() < 0.5 ? 1 : -1, w = view.w, h = view.h;
    return { x: anywhere ? Math.random() * w : (dir > 0 ? -40 : w + 40), y: Math.random() * h * 0.8, vx: dir * (50 + Math.random() * 40),
      vy: (Math.random() - 0.5) * 16, phase: Math.random() * 6, wait: anywhere ? 0 : 3 + Math.random() * 14 };
  }

  // --- filling the frame --------------------------------------------------------
  // Everything standing, in depth order: lower on screen = drawn later = in front.
  // world.objects is already sorted by y; props, lanterns and villagers are sorted and merged in.
  const extra = [], byY = (a, c) => a.y - c.y;
  // tree crowns sway in the wind: about 3 % of their width at the top, the phase rolling across the screen
  const sway = (e) => (e.sway ? e.sp.w * 0.03 * (e.size || 1) : 0), phase = (e) => e.x * 0.011 + e.y * 0.005;
  // plain: 0 the full picture, 1 a map, where only the houses stay
  function fillScene(dt, plain) {
    const b = renderer.scene;
    b.reset();
    extra.length = 0;
    // (no new objects per frame: lanterns, props and villagers go into the list as they are)
    for (const l of world.lanterns.values()) if (l.scale > 0.02) { l.kind = 'lantern'; l.sp = sprites.lantern; extra.push(l); }
    for (const p of world.props.values()) if (p.scale > 0.02) extra.push(p);
    for (const v of villagers.list) if (v.state !== 'inside') extra.push(v);
    extra.sort(byY);
    let i = 0;
    const only = 1 - plain;
    const mist = () => { if (plain > 0) b.data[(b.n - 1) * 20 + 11] *= only; };
    const put = (e) => { if (e.kind === 'person' || e.kind === 'cat' || e.kind === 'dog') HS.drawVillager(b, e); else b.sprite(e.sp, e.x, e.y, e.scale * (e.size || 1), CAST[e.kind] || 6, sway(e), phase(e)); mist(); };
    for (const o of world.objects) {
      while (i < extra.length && extra[i].y <= o.y) put(extra[i++]);
      if (o.scale >= 0.02) b.sprite(o.sp, o.x, o.y, o.scale, CAST[o.kind] || 6, sway(o), phase(o)); if (o.scale >= 0.02 && o.kind !== 'house') mist();
    }
    while (i < extra.length) put(extra[i++]);

    // chimney smoke
    for (const hs of world.allHouses()) {
      if (hs.scale < 0.95 || plain > 0.5) continue;
      hs.smoke -= dt;
      if (hs.smoke <= 0) {
        hs.smoke = 0.7 + Math.random() * 0.9;
        smoke.push({ x: hs.x + hs.sp.chimney.x, y: hs.y + hs.sp.chimney.y, vx: 5 + Math.random() * 5, vy: -11 - Math.random() * 5, life: 0, max: 2.6 + Math.random() * 1.2 });
      }
    }
    for (let k = smoke.length - 1; k >= 0; k--) {
      const p = smoke[k];
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life >= p.max) { smoke.splice(k, 1); continue; }
      const t = p.life / p.max, s = (2.5 + t * 6) / 8 * 1.15;
      b.add(sprites.puff, p.x, p.y, s, s, false, 0.96, 0.95, 0.92, 0.5 * (1 - t) * only, 0, 0, 0);
    }

    // birds high above, with their shadows on the ground far below
    const w = view.w;
    for (let k = 0; k < birds.length; k++) {
      const d = birds[k];
      if (d.wait > 0) { d.wait -= dt; continue; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.phase += dt * 9;
      if (d.x < -60 || d.x > w + 60) { birds[k] = newBird(false); continue; }
      const flap = Math.sin(d.phase);
      // flying high: the shadow lands far from the bird
      b.add(sprites.bird, d.x, d.y, 0.9, flap * 0.9, false, 0.96, 0.95, 0.92, only, 0, 0, 0, 2, 44);
    }
  }

  // Night lights: a warm glow across the front of each house and around each lantern.
  function fillLights(night) {
    const b = renderer.lights;
    b.reset();
    if (night < 0.02) return;
    const glow = sprites.glow;
    for (const hs of world.allHouses()) {
      if (hs.scale < 0.9) continue;
      if (hs.sp.glowAt) {
        const a = hs.sp.glowAt, s = a.size / glow.w;
        b.add(glow, hs.x + a.x, hs.y + a.y, s, s, false, 1, 1, 1, night * 0.75, 0, 0, 0);
      }
      for (const win of hs.sp.windows) {
        const x = hs.x + win.x, y = hs.y + win.y;
        b.add(sprites.white, x, y, win.w / 4, win.h / 4, false, 1, 0.85, 0.54, night * 0.8, 0, 0, 0);
        b.add(glow, x + win.w / 2, y + win.h / 2 + 4, 52 / 64, 52 / 64, false, 1, 1, 1, night * 0.5, 0, 0, 0);
      }
    }
    for (const l of world.lanterns.values()) b.add(glow, l.x - 6, l.y - 22, 84 / 64, 84 / 64, false, 1, 1, 1, night * l.scale * 0.9, 0, 0, 0);
  }

  const stage = {
    renderer, view,
    get world() { return world; }, get time() { return time; },
    build(w, h, k, rects) {
      view.w = w; view.h = h; renderer.resize(w, h, k);
      world = new HS.World(w, h, sprites); world.update(rects, null);
      filler = new HS.Filler(world, sprites); filler.update(null, time);
      villagers = new HS.Villagers(world); smoke.length = 0; birds.length = 0;
      for (let i = 0; i < 3; i++) birds.push(newBird(true));
      renderer.groundDirty = true;
    },
    moved(rects, drop) { world.update(rects, drop); filler.update(drop, time); villagers.worldChanged(drop); },
    draw(dt, hour, still) {
      time += dt; const night = keyed(NIGHT, hour)[0], k = keyed(GRADE, hour), gr = renderer.grade, plain = renderer.ground.mapMix || 0;
      gr.gain = k.slice(0, 3); gr.lift = k.slice(3, 6); gr.look = k.slice(6, 9); gr.threshold = k[9];
      world.step(dt); filler.step(time);
      if (filler.dirty) { filler.fill(renderer.filler); renderer.fillerDirty = true; }
      villagers.step(dt, night); renderer.fade = 1 - plain; fillScene(dt, plain); fillLights(night * (1 - plain));
      renderer.render(world, time, still); world.dirty = false;
    },
    settle(s) { for (let i = 0; i < s * 20; i++) villagers.step(0.05, 0); },   // let the residents spread out first
  };
  return stage;
};
return HS;
}
