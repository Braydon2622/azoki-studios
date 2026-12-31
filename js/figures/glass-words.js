/* Working figure for Hyaline: glass that bends the words behind it.
   A small model made for this page, not the extension's own code. The text on the page is ordinary text. Each word is
   measured where it stands and drawn once into a hidden picture, and the body, a chain of glass beads, looks that
   picture up a little to the side of where it should. Eaten words are only marked, so healing is taking the marks away. */
const PAGE = `<h4>Keeping a glass animal</h4>
<p>A glass animal needs very little. It does not drink, it does not shed, and it has never once asked to go out. What it does need is something to read. A long page will do. It starts in a corner, reads a few words, and eats the ones it likes.</p>
<h4>What it eats</h4>
<p>Nouns, mostly. It is careful with verbs, because a sentence can stand up without a noun but it falls over without a verb. It leaves commas where it finds them. Do not be alarmed if a word goes missing while you are looking straight at it.</p>
<h4 class="gw-more">When you are finished</h4>
<p class="gw-more">Nothing is really gone. Press the button and every word goes back to the place it came from, in the order it was written, with the spelling it had before.</p>`;
const BG = [16, 17, 22], INKS = ['#5fd3c4', '#ff8a5c', '#ff5fa8', '#8f9dff'], N = 11;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage') || el;
  const page = node(`<div class="gw-page">${PAGE}</div>`), cv = node('<canvas class="gw-cv" aria-hidden="true"></canvas>');
  const grip = node('<button type="button" class="gw-grip" aria-label="The glass creature. Arrow keys move it, Enter eats the word under its head."></button>');
  const panel = node(`<div class="fx"><div class="fx-row"><div class="fx-seg" role="group" aria-label="What the body is made of"><button type="button" aria-pressed="true" data-v="1">Real glass</button><button type="button" aria-pressed="false" data-v="0">A picture of glass</button></div>
    <button type="button" class="btn quiet gw-heal">Heal page</button></div><p class="gw-say" role="status"></p></div>`);
  stage.append(page, cv, grip); stage.after(panel);
  const g = cv.getContext('2d'), src = document.createElement('canvas'), sg = src.getContext('2d', { willReadFrequently: true });
  const segs = [...panel.querySelectorAll('[data-v]')], say = panel.querySelector('.gw-say'), heal = panel.querySelector('.gw-heal');
  let W = 0, H = 0, z = 1, R = 30, words = [], page0 = null, raf = 0, last = 0, seen = false, dead = false, glass = 1, touched = false, drag = null, goal = null, wait = .6, eaten = 0, clock = 0;
  const body = Array.from({ length: N }, () => ({ x: 0, y: 0, r: 0 })), legs = Array.from({ length: 8 }, (_, i) => ({ at: 2 + (i >> 1) * 2, side: i % 2 ? 1 : -1, x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, w: null, ink: INKS[i % 4] })), belly = [];
  const marks = window.CSS && CSS.highlights && window.Highlight ? new Highlight() : null; if (marks) CSS.highlights.set('gw-eaten', marks);

  /* ---------- the page, word by word ---------- */
  function measure() {
    words = []; const o = stage.getBoundingClientRect(), walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const c = getComputedStyle(n.parentElement); if (!n.parentElement.offsetParent) continue; const font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; sg.font = font; const up = sg.measureText('x').fontBoundingBoxAscent;
      for (const m of n.data.matchAll(/[^\s.,]+/g)) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (!b.width || b.bottom > o.bottom - 4) continue;
        words.push({ r, text: m[0], tail: /^[.,]/.test(n.data.slice(m.index + m[0].length)) ? n.data[m.index + m[0].length] : '', font, ink: c.color, x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height, base: b.top - o.top + up, gone: false });
      }
    }
  }
  function ink() { // the hidden picture of the page as it is now
    sg.setTransform(z, 0, 0, z, 0, 0); sg.fillStyle = `rgb(${BG})`; sg.fillRect(0, 0, W, H);
    for (const w of words) { sg.font = w.font; sg.fillStyle = w.ink; if (!w.gone) sg.fillText(w.text, w.x, w.base); if (w.tail) sg.fillText(w.tail, w.x + w.w, w.base); }
    page0 = sg.getImageData(0, 0, src.width, src.height);
  }
  const under = (x, y) => words.find((w) => !w.gone && x > w.x - 4 && x < w.x + w.w + 4 && y > w.y - 6 && y < w.y + w.h + 6);
  function eat(w) {
    if (!w || w.gone) return; w.gone = true; eaten++; if (marks) marks.add(w.r); belly.push({ text: w.text, t: 0, ink: INKS[eaten % 4] }); ink(); tell(w.text);
  }
  const tell = (word) => { say.textContent = word ? `It ate "${word}". ${eaten === 1 ? 'One word is' : `${eaten} words are`} missing.` : 'Every word is where it was.'; heal.disabled = !eaten; };
  heal.addEventListener('click', () => { for (const w of words) w.gone = false; if (marks) marks.clear(); belly.length = 0; eaten = 0; ink(); tell(); wait = 2.5; if (reduced) paint(0); });
  segs.forEach((b) => b.addEventListener('click', () => { glass = +b.dataset.v; segs.forEach((x) => x.setAttribute('aria-pressed', x === b)); if (reduced) paint(0); }));

  /* ---------- the body ---------- */
  const shape = () => body.forEach((b, i) => { b.r = R * [1, .9, .8, .84, .92, .98, .96, .86, .7, .52, .34][i]; });
  function follow() { for (let i = 1; i < N; i++) { const a = body[i - 1], b = body[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = (a.r + b.r) * .47; if (d > k) { b.x = a.x + (b.x - a.x) / d * k; b.y = a.y + (b.y - a.y) / d * k; } } }
  function step(l, dt, now) { // a foot stays on its word until the body has left it behind, then it steps to another one
    const b = body[l.at], p = body[l.at - 1], a = Math.atan2(p.y - b.y, p.x - b.x), hx = b.x + Math.cos(a + l.side * 1.35) * R * 2.5 + Math.cos(a) * R * .9, hy = b.y + Math.sin(a + l.side * 1.35) * R * 2.5 + Math.sin(a) * R * .9;
    if (l.t >= 1 && Math.hypot(l.x - hx, l.y - hy) > R * (now ? 0 : 1.7)) { let best = null, d0 = R * 1.5; for (const w of words) { const d = Math.hypot(w.x + w.w / 2 - hx, w.y + w.h / 2 - hy); if (d < d0) { d0 = d; best = w; } } l.w = best; l.fx = l.x; l.fy = l.y; l.tx = best ? best.x + best.w / 2 : hx; l.ty = best ? best.y + best.h - 1 : hy; l.t = 0; }
    if (l.t < 1) { l.t = now ? 1 : Math.min(1, l.t + dt * 5.5); const e = l.t * l.t * (3 - 2 * l.t); l.x = l.fx + (l.tx - l.fx) * e; l.y = l.fy + (l.ty - l.fy) * e - Math.sin(e * Math.PI) * R * .5; }
  }
  function think(dt) { // left alone it picks a word, walks there and eats it. After a few it only reads
    if (drag) { goal = null; return; } if ((wait -= dt) > 0) return; const h = body[0];
    if (!goal) { const near = words.filter((w) => !w.gone && w.text.length > 3 && w.x > R && w.x + w.w < W - R && Math.hypot(w.x + w.w / 2 - h.x, w.y - h.y) > R * 4); goal = near[(Math.random() * near.length) | 0]; if (!goal) { wait = 2; return; } }
    const tx = goal.x + goal.w / 2, ty = goal.y + goal.h / 2, a = Math.atan2(ty - h.y, tx - h.x), d = Math.hypot(tx - h.x, ty - h.y); h.a = h.a ?? a; h.a += Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a)) * Math.min(1, dt * (d < R * 3 ? 6 : 2.2)); const v = R * 3.1 * Math.min(1, .3 + d / (R * 3));
    h.x += Math.cos(h.a) * v * dt; h.y += Math.sin(h.a) * v * dt; if (d < R * .5) { if (eaten < 14) eat(goal); goal = null; wait = .9 + Math.random() * 1.4; }
  }

  /* ---------- glass: a height for every pixel, and its slope says how far to the side to look ---------- */
  let field = new Float32Array(0), sx = field, sy = field, out = null;
  function bend() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const b of body) { x0 = Math.min(x0, b.x - b.r * 1.3); y0 = Math.min(y0, b.y - b.r * 1.3); x1 = Math.max(x1, b.x + b.r * 1.3); y1 = Math.max(y1, b.y + b.r * 1.3); }
    x0 = Math.max(0, Math.floor(x0 * z)); y0 = Math.max(0, Math.floor(y0 * z)); x1 = Math.min(cv.width, Math.ceil(x1 * z)); y1 = Math.min(cv.height, Math.ceil(y1 * z)); const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return;
    if (field.length < w * h) { field = new Float32Array(w * h); sx = new Float32Array(w * h); sy = new Float32Array(w * h); } field.fill(0, 0, w * h); sx.fill(0, 0, w * h); sy.fill(0, 0, w * h);
    for (const b of body) { const r = b.r * 1.3 * z, rr = r * r, bx = b.x * z - x0, by = b.y * z - y0, u0 = Math.max(0, Math.ceil(bx - r)), u1 = Math.min(w, Math.floor(bx + r)), v0 = Math.max(0, Math.ceil(by - r)), v1 = Math.min(h, Math.floor(by + r)); for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) { const dx = u - bx, dy = v - by, q = 1 - (dx * dx + dy * dy) / rr; if (q <= 0) continue; const i = v * w + u; field[i] += q * q; sx[i] += -4 * q * dx / r; sy[i] += -4 * q * dy / r; } }
    const S = page0.data, SW = page0.width, SH = page0.height, img = g.createImageData(w, h), D = img.data, pull = R * z * .4, T = .17;
    for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i++) {
      const f = field[i]; if (f < T) continue; const edge = Math.min(1, (f - T) * 9), up = Math.min(1, (f - T) * 1.5), k = i * 4, gx = sx[i], gy = sy[i], steep = Math.min(1.6, Math.hypot(gx, gy)), rim = (1 - up) * (1 - up), X = x0 + u, Y = y0 + v; let r, gg, b;
      if (glass) { // red bends a little less than blue, as it does in a real lens
        const at = (m, n) => { const a = clamp(X + gx * pull * m, 0, SW - 1.01), c = clamp(Y + gy * pull * m, 0, SH - 1.01), A = a | 0, C = c | 0, p = a - A, q = c - C, j = (C * SW + A) * 4 + n, e = j + SW * 4; return (S[j] * (1 - p) + S[j + 4] * p) * (1 - q) + (S[e] * (1 - p) + S[e + 4] * p) * q; };
        r = at(.95, 0); gg = at(1, 1); b = at(1.05, 2); const lift = 9 + rim * 34; r = r * .94 + lift * .82; gg = gg * .97 + lift * .95; b = b + lift * 1.12;
      } else { const t = .5 + (gx * .3 - gy * .5) * .5; r = 70 + t * 74; gg = 84 + t * 78; b = 104 + t * 84; }
      const lx = -gx * .5 - gy * .84, shine = lx > 0 ? 0 : Math.pow(Math.min(1, -lx * 1.05), 16) * 250 * up, back = lx > 0 ? lx * rim * 74 : 0; const hot = Math.pow(Math.max(0, 1 - Math.abs(steep - .42) * 7), 2) * (gy > 0 && gx > -.1 ? 70 : 0);
      D[k] = Math.min(255, r + shine * .5 + back + hot); D[k + 1] = Math.min(255, gg + shine * .56 + back + hot); D[k + 2] = Math.min(255, b + shine * .62 + back * 1.1 + hot); D[k + 3] = glass ? 255 * edge : 236 * edge;
    }
    if (!out || out.width < w || out.height < h) { out = document.createElement('canvas'); out.width = Math.max(w, out ? out.width : 0); out.height = Math.max(h, out ? out.height : 0); }
    const og = out.getContext('2d'); og.clearRect(0, 0, out.width, out.height); og.putImageData(img, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(out, 0, 0, w, h, x0, y0, w, h); g.setTransform(z, 0, 0, z, 0, 0);
  }
  function paint(dt) {
    if (!page0) return; clock += dt; g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H);
    if (!marks) { g.fillStyle = `rgb(${BG})`; for (const w of words) if (w.gone) g.fillRect(w.x - 1, w.y, w.w + 1.5, w.h); }   // a browser without highlights: the gap is painted over the word
    g.lineWidth = 1.5; for (const w of words) if (w.gone) { g.strokeStyle = 'rgba(255,255,255,.17)'; g.strokeRect(w.x - 1.5, w.y + 1.5, w.w + 3, w.h - 2); }
    for (const l of legs) if (l.w && !l.w.gone && l.t >= 1) { g.strokeStyle = l.ink; g.strokeRect(l.w.x - 3, l.w.y + .5, l.w.w + 6, l.w.h); }
    for (const l of legs) { const b = body[l.at], dx = l.x - b.x, dy = l.y - b.y, d = Math.hypot(dx, dy) || 1, lift = R * .95, kx = b.x + dx * .55 + dy / d * lift * l.side * .8, ky = b.y + dy * .55 - dx / d * lift * l.side * .8 - R * .3; g.strokeStyle = 'rgba(232,240,250,.92)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(b.x + dx / d * b.r * .8, b.y + dy / d * b.r * .8); g.lineTo(kx, ky); g.lineTo(l.x, l.y); g.stroke(); g.fillStyle = '#f2f6fb'; g.fillRect(kx - 2.5, ky - 2.5, 5, 5); g.fillStyle = l.ink; g.fillRect(l.x - 3.5, l.y - 3.5, 7, 7); }
    bend();
    for (const b of belly) { b.t += dt * .55; const i = clamp(b.t * (N - 3), 0, N - 2), a = body[i | 0], c = body[(i | 0) + 1], k = i % 1, s = Math.max(9, R * .42) * (1 - i / N * .6); g.globalAlpha = clamp((N - 2 - i) * .8, 0, 1); g.font = `600 ${s}px Rec, sans-serif`; g.textAlign = 'center'; g.fillStyle = b.ink; g.fillText(b.text.length > 9 ? b.text.slice(0, 8) : b.text, a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k + s * .33); g.textAlign = 'start'; g.globalAlpha = 1; }
    for (let i = belly.length - 1; i >= 0; i--) if (belly[i].t > 1) belly.splice(i, 1);
    grip.style.transform = `translate(${(body[0].x - 30).toFixed(1)}px,${(body[0].y - 30).toFixed(1)}px)`;
  }

  /* ---------- running ---------- */
  function move(dt) { if (!reduced && !touched) think(dt); else if (!drag && !reduced) { idle += dt; if (idle > 7) { touched = false; } } const h = body[0]; h.x = clamp(h.x, R, W - R); h.y = clamp(h.y, R, H - R); follow(); for (const l of legs) step(l, dt, reduced); }
  let idle = 0; const hands = () => { touched = true; idle = 0; };
  function loop(now) { raf = requestAnimationFrame(loop); if (now - last < 24) return; const dt = Math.min(.05, (now - last) / 1000); last = now; move(dt); paint(dt); }
  const wake = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !dead && !reduced) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (dead || !w || !h) return; const first = !W, kx = W ? w / W : 1, ky = H ? h / H : 1, had = new Set(words.filter((x) => x.gone).map((x) => words.indexOf(x)));
    W = w; H = h; z = Math.min(devicePixelRatio || 1, 1.5); R = clamp(W / 34, 19, 33); shape(); for (const c of [cv, src]) { c.width = Math.round(W * z); c.height = Math.round(H * z); } measure();
    if (marks) marks.clear(); words.forEach((x, i) => { if (had.has(i)) { x.gone = true; if (marks) marks.add(x.r); } }); ink();
    if (first) { body.forEach((b, i) => { b.x = W * .60 - i * R * .84; b.y = H * .56 + Math.sin(i * .62) * R * 1.05; }); body[0].a = 0; follow(); } else for (const b of body) { b.x *= kx; b.y *= ky; }
    goal = null; for (const l of legs) { l.t = 1; l.x = -999; step(l, 0, true); } paint(0);
  }
  const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  grip.addEventListener('pointerdown', (e) => { if (e.button) return; hands(); const [x, y] = at(e); drag = [body[0].x - x, body[0].y - y]; grip.setPointerCapture(e.pointerId); el.classList.add('gw-held'); });
  grip.addEventListener('pointermove', (e) => { if (!drag) return; hands(); const [x, y] = at(e); body[0].x = clamp(x + drag[0], R, W - R); body[0].y = clamp(y + drag[1], R, H - R); if (reduced) { move(0); paint(0); } });
  const drop = () => { if (!drag) return; drag = null; el.classList.remove('gw-held'); eat(under(body[0].x, body[0].y)); body[0].a = undefined; if (reduced) paint(0); }; grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);
  grip.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hands(); eat(under(body[0].x, body[0].y)); if (reduced) paint(0); return; } if (!d) return; e.preventDefault(); hands(); body[0].x += d[0] * R * .7; body[0].y += d[1] * R * .7; if (reduced) { move(0); paint(0); } });
  const ro = new ResizeObserver(() => size()); document.fonts.ready.then(() => { if (dead) return; ro.observe(stage); size(); el.classList.add('gw-on'); say.textContent = 'Drag it by the head. It eats the word you leave it on.'; heal.disabled = true; });
  document.addEventListener('visibilitychange', wake);
  return { see(v) { seen = v; wake(); }, destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', wake); if (marks) CSS.highlights.delete('gw-eaten'); for (const n of [page, cv, grip, panel]) n.remove(); el.classList.remove('gw-on'); } };
}
