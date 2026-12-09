/* Code Realm, live in the browser.
   An original preview written for this page (it shares no code with the app). A painting is sampled
   six times for every letter cell, each cell picks the character whose shape best matches those six
   samples, and the cells are drawn through a font atlas. Wind, drifting sky, falling snow or embers,
   the hour of the day, lightning and a lantern that follows your cursor all change the samples, so the
   letters themselves move.

   new Realm(canvas, { scenes, onReady }) then .scene(id), .hour(h), .storm(on), .size(px), .gust(x, y) */
(function () {
  const GLYPHS = ' .,:;\'`-_~^=+*!/\\|(){}<>?iltcxvunoaezJLTYCUVXOQ0#%&8B@MWPE2Z34mkhdbqpgyf17';
  const N = 64; // atlas slots (padded)

  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';

  /* pass 1: one fragment per letter cell. rgb = colour of the cell, a = glyph index / 255 */
  const FS_CELLS = `
precision highp float;
uniform sampler2D uA, uB, uSig;
uniform vec2 uGrid, uMouse, uGust, uPan;
uniform float uT, uMix, uSky, uWind, uHour, uFlash, uLamp, uGustT, uZoom, uFx, uFxCol, uAspect;
uniform vec3 uFxRGB;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
vec2 warp(vec2 uv){
  float sky = 1. - smoothstep(uSky - .08, uSky + .06, uv.y);
  float ground = smoothstep(uSky + .15, 1., uv.y);
  vec2 o = vec2(0.);
  o.x += (n2(uv * vec2(3., 6.) + vec2(uT * .035, 0.)) - .5) * .022 * sky;                 // clouds roll
  o.y += (n2(uv * vec2(4., 3.) + vec2(0., uT * .03)) - .5) * .006 * sky;
  float sway = sin(uT * 1.7 + uv.x * 22. + uv.y * 9. + n2(uv * 5. + uT * .2) * 3.);
  o.x += sway * .0032 * uWind * (.25 + ground);                                            // grass, cloth, banners
  o += (vec2(n2(uv * 14. + uT * .6), n2(uv * 14. - uT * .5)) - .5) * .0026 * uWind;        // flutter everywhere
  // a gust from a click travels out as a ring
  vec2 d = (uv - uGust) * vec2(uAspect, 1.); float r = length(d), ring = uGustT * .55;
  float g = exp(-pow((r - ring) * 9., 2.)) * exp(-uGustT * 1.4);
  o += normalize(d + 1e-4) * g * .03 * vec2(1. / uAspect, 1.);
  return uv + o;
}
vec3 paint(vec2 uv){
  uv = (uv - .5) / uZoom + .5 + uPan;
  vec2 w = warp(uv);
  vec3 a = texture2D(uA, w).rgb, b = texture2D(uB, w).rgb;
  // scene change: each cell flips at its own moment, so the new painting re-forms letter by letter
  float k = smoothstep(0., 1., clamp(uMix * 1.6 - h21(floor(uv * uGrid)) * .6, 0., 1.));
  return mix(a, b, k);
}
vec3 grade(vec3 c, vec2 uv){
  float l = dot(c, vec3(.299, .587, .114));
  float glow = smoothstep(.55, .9, l) * smoothstep(.02, .2, c.r - c.b);   // lamps and fire stay lit at night
  float hr = uHour;
  float night = smoothstep(19.5, 21.5, hr) + 1. - smoothstep(4.5, 6.5, hr);
  float dusk = smoothstep(16., 18.5, hr) * (1. - smoothstep(19.5, 21.5, hr));
  float dawn = smoothstep(4.5, 6., hr) * (1. - smoothstep(7., 9.5, hr));
  vec3 o = c;
  o = mix(o, o * vec3(1.18, .9, .7) + vec3(.06, .02, 0.), dusk * .8);
  o = mix(o, o * vec3(1.05, .88, .95) + vec3(.05, .02, .05), dawn * .8);
  vec3 moon = vec3(l * .32, l * .42, l * .72) + vec3(0., .01, .03);
  o = mix(o, max(moon, c * glow * 1.15), clamp(night, 0., 1.));
  return o;
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy); // texel row r holds picture row r, top down
  vec2 c0 = cell / uGrid, cs = 1. / uGrid;
  vec3 col = vec3(0.); float L[6];
  for (int j = 0; j < 3; j++) for (int i = 0; i < 2; i++) {
    vec2 uv = c0 + cs * vec2((float(i) + .5) / 2., (float(j) + .5) / 3.);
    vec3 s = grade(paint(uv), uv);
    // lantern: a warm pool of light round the cursor
    vec2 dm = (uv - uMouse) * vec2(uAspect, 1.);
    float lamp = exp(-dot(dm, dm) * 70.) * uLamp;
    s += vec3(1., .72, .38) * lamp * (.35 + .6 * (1. - dot(s, vec3(.33))));
    // weather in the cells: snow, embers, rain, fireflies, petals, dust
    vec2 q = uv * vec2(uAspect, 1.) * 26.;
    float fx = 0.;
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      vec2 dir = uFx < 1.5 ? vec2(.25, 1.) : uFx < 2.5 ? vec2(.08, -.7) : uFx < 3.5 ? vec2(.18, 2.4) : uFx < 4.5 ? vec2(.0, .0) : vec2(.6, .5);
      vec2 g = q * (1. + fk * .7) - dir * uT * (1.6 + fk) * 2.2 + vec2(sin(uT * .7 + fk + q.y * .2) * .6, 0.);
      if (uFx > 3.5 && uFx < 4.5) g = q * (1. + fk * .5) + vec2(sin(uT * .5 + fk * 3.), cos(uT * .4 + fk)) * 2.;
      vec2 id = floor(g), f = fract(g) - .5;
      float on = step(.86 - fk * .04, h21(id + fk * 7.1));
      vec2 jit = vec2(h21(id + 3.1), h21(id + 9.7)) - .5;
      float dd = length((f - jit * .6) * (uFx > 2.5 && uFx < 3.5 ? vec2(3., .5) : vec2(1.)));
      float tw = uFx > 3.5 && uFx < 4.5 ? .5 + .5 * sin(uT * 3. + h21(id) * 30.) : 1.;
      fx += on * smoothstep(.16, .02, dd) * tw;
    }
    float zone = uFx > 1.5 && uFx < 2.5 ? smoothstep(.2, .9, uv.y) : uFx > 3.5 && uFx < 4.5 ? smoothstep(.3, .8, uv.y) : 1.;
    s = mix(s, uFxRGB * (1.1 + .4 * step(19.5, uHour)), clamp(fx * zone * uFxCol, 0., 1.));
    // lightning
    float sky = 1. - smoothstep(uSky - .1, uSky + .2, uv.y);
    s += vec3(.75, .8, 1.) * uFlash * (.35 + .65 * sky);
    col += s;
    L[j * 2 + i] = clamp(pow(clamp(dot(s, vec3(.299, .587, .114)), 0., 1.), 1.15) * .92 + (h21(cell * 1.7 + float(j * 2 + i)) - .5) * .06, 0., 1.);
  }
  col /= 6.;
  // the letter whose six-point shape is closest to these six samples
  float best = 1e9, bi = 0.;
  for (int g = 0; g < ${N}; g++) {
    vec3 a = texture2D(uSig, vec2((float(g) + .5) / ${N}., .25)).rgb;
    vec3 b = texture2D(uSig, vec2((float(g) + .5) / ${N}., .75)).rgb;
    float e = (L[0]-a.x)*(L[0]-a.x) + (L[1]-a.y)*(L[1]-a.y) + (L[2]-a.z)*(L[2]-a.z)
            + (L[3]-b.x)*(L[3]-b.x) + (L[4]-b.y)*(L[4]-b.y) + (L[5]-b.z)*(L[5]-b.z);
    if (e < best) { best = e; bi = float(g); }
  }
  gl_FragColor = vec4(col, bi / 255.);
}`;

  /* pass 2: draw every screen pixel from its cell's letter in the atlas */
  const FS_DRAW = `
precision highp float;
uniform sampler2D uCells, uAtlas;
uniform vec2 uGrid, uCell, uRes;
uniform float uBoost;
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(px / uCell), inC = (px - cell * uCell) / uCell;
  vec4 c = texture2D(uCells, (cell + .5) / uGrid);
  float idx = floor(c.a * 255. + .5);
  float cov = texture2D(uAtlas, vec2((idx + inC.x) / ${N}., inC.y)).r;
  vec3 col = c.rgb * uBoost;
  float l = dot(col, vec3(.299, .587, .114)); col = mix(vec3(l), col, 1.25);
  vec3 bg = c.rgb * .1 + vec3(.008, .007, .006);
  gl_FragColor = vec4(bg + col * cov * 2.1, 1.);
}`;

  function compile(gl, type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(gl, fs) {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function tex(gl, src, filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return t;
  }

  const FX = { snow: 1, embers: 2, rain: 3, fireflies: 4, petals: 5, dust: 5 };

  class Realm {
    constructor(canvas, opt) {
      this.cv = canvas; this.opt = opt || {}; this.scenes = opt.scenes;
      const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!opt.capture, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl');
      this.gl = gl;
      this.pc = program(gl, FS_CELLS); this.pd = program(gl, FS_DRAW);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.cache = {}; this.texA = this.texB = null; this.mix = 1; this.cur = null;
      this.state = { hour: 12, storm: false, cell: opt.cell || 9, lamp: 0, mouse: [.5, .5], gust: [-9, -9], gustT: 9, flash: 0, zoom: 1, pan: [0, 0], boost: 1 };
      this.cellsTex = tex(gl, null, gl.NEAREST); this.fb = gl.createFramebuffer();
      this.t0 = performance.now(); this.tFixed = null;
      this.resize();
    }
    load(id) {
      if (this.cache[id]) return this.cache[id];
      const s = this.scenes[id];
      return (this.cache[id] = new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(tex(this.gl, im, this.gl.LINEAR)); im.onerror = rej; im.src = s.src; }));
    }
    async scene(id, instant) {
      const t = await this.load(id);
      if (!this.texA || instant) { this.texA = this.texB = t; this.mix = 1; }
      else { this.texA = this.texB; this.texB = t; this.mix = 0; }
      this.cur = id; this.s = this.scenes[id];
      // the next one is fetched ahead
      const ids = Object.keys(this.scenes); this.load(ids[(ids.indexOf(id) + 1) % ids.length]);
    }
    atlas() {
      const gl = this.gl, cw = this.cw, ch = this.ch;
      const c = document.createElement('canvas'); c.width = cw * N; c.height = ch;
      const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `500 ${Math.round(ch * .86)}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
      const chars = GLYPHS.slice(0, N).padEnd(N, ' ');
      for (let i = 0; i < N; i++) x.fillText(chars[i], i * cw + cw / 2, ch * .54);
      // six-point signature of each glyph: coverage of a 2 x 3 grid of its cell
      const d = x.getImageData(0, 0, c.width, ch).data, sig = new Uint8Array(N * 2 * 4), cov = [];
      for (let i = 0; i < N; i++) {
        const v = [];
        for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
          let s = 0, n = 0;
          for (let yy = Math.floor(j * ch / 3); yy < Math.floor((j + 1) * ch / 3); yy++) for (let xx = Math.floor(k * cw / 2); xx < Math.floor((k + 1) * cw / 2); xx++) { s += d[(yy * c.width + i * cw + xx) * 4]; n++; }
          v.push(s / n / 255);
        }
        cov.push(v);
      }
      // stretch so the densest glyph reads as full brightness
      const mx = Math.max(...cov.flat());
      for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const v = Math.min(1, cov[i][k] / mx); const row = k < 3 ? 0 : 1; sig[(row * N + i) * 4 + (k % 3)] = Math.round(v * 255); sig[(row * N + i) * 4 + 3] = 255; }
      this.atlasTex = tex(gl, c, gl.LINEAR);
      this.sigTex = tex(gl, null, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, this.sigTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, sig);
    }
    resize(w, h) {
      const dpr = this.opt.dpr || Math.min(2, window.devicePixelRatio || 1);
      w = w || this.cv.clientWidth; h = h || this.cv.clientHeight;
      this.W = Math.round(w * dpr); this.H = Math.round(h * dpr);
      this.cv.width = this.W; this.cv.height = this.H;
      this.cw = Math.max(4, Math.round(this.state.cell * dpr * .62)); this.ch = Math.max(7, Math.round(this.state.cell * dpr));
      this.cols = Math.ceil(this.W / this.cw); this.rows = Math.ceil(this.H / this.ch);
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.cellsTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.cellsTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.atlas();
    }
    size(px) { this.state.cell = px; this.resize(); }
    hour(h) { this.state.hour = h; }
    storm(on) { this.state.storm = on; }
    gust(x, y) { this.state.gust = [x, y]; this.state.gustT = 0; }
    pointer(x, y, on) { this.state.mouse = [x, y]; this.state.lampTarget = on ? 1 : 0; }
    time() { return this.tFixed != null ? this.tFixed : (performance.now() - this.t0) / 1000; }
    frame(dt) {
      const gl = this.gl, s = this.state, sc = this.s || {}, t = this.time();
      if (!this.texA) return;
      dt = dt == null ? 1 / 60 : dt;
      this.mix = Math.min(1, this.mix + dt / 1.6);
      s.lamp += ((s.lampTarget || 0) - s.lamp) * Math.min(1, dt * 4);
      s.gustT += dt;
      // lightning: rare double flashes in a storm, or in a scene that always has one
      const stormy = s.storm || sc.storm;
      if (stormy && s.flash <= 0.01 && Math.random() < dt * (s.storm ? .35 : .12)) { this.bolt = [1, .25, .85]; this.boltT = 0; }
      if (this.bolt) { this.boltT += dt; const k = this.boltT; s.flash = k < .08 ? .9 : k < .16 ? .1 : k < .26 ? .6 : Math.max(0, .6 - (k - .26) * 2.4); if (k > .6) this.bolt = null; } else s.flash = 0;
      const fx = FX[sc.fx] || 0, rgb = sc.fxColor || [1, 1, 1];
      // cells
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.cols, this.rows);
      const P = this.pc; gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texA); gl.uniform1i(P.u.uA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.texB); gl.uniform1i(P.u.uB, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sigTex); gl.uniform1i(P.u.uSig, 2);
      gl.uniform2f(P.u.uGrid, this.cols, this.rows); gl.uniform2f(P.u.uMouse, s.mouse[0], s.mouse[1]);
      gl.uniform2f(P.u.uGust, s.gust[0], s.gust[1]); gl.uniform1f(P.u.uGustT, s.gustT);
      gl.uniform1f(P.u.uT, t); gl.uniform1f(P.u.uMix, this.mix); gl.uniform1f(P.u.uSky, sc.sky || .4);
      gl.uniform1f(P.u.uWind, (sc.wind || .6) * (s.storm ? 1.8 : 1)); gl.uniform1f(P.u.uHour, s.hour); gl.uniform1f(P.u.uFlash, s.flash);
      gl.uniform1f(P.u.uLamp, s.lamp * (s.hour > 19 || s.hour < 6 ? 1.2 : .55)); gl.uniform1f(P.u.uZoom, s.zoom); gl.uniform2f(P.u.uPan, s.pan[0], s.pan[1]);
      gl.uniform1f(P.u.uFx, fx); gl.uniform1f(P.u.uFxCol, sc.fxAmt == null ? .9 : sc.fxAmt); gl.uniform3f(P.u.uFxRGB, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(P.u.uAspect, this.W / this.H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H);
      const D = this.pd; gl.useProgram(D.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cellsTex); gl.uniform1i(D.u.uCells, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlasTex); gl.uniform1i(D.u.uAtlas, 1);
      gl.uniform2f(D.u.uGrid, this.cols, this.rows); gl.uniform2f(D.u.uCell, this.cw, this.ch); gl.uniform2f(D.u.uRes, this.W, this.H);
      gl.uniform1f(D.u.uBoost, s.boost);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  window.Realm = Realm;
})();
