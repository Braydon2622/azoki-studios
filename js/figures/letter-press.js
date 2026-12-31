/* Working figure for Coded Lens: a picture goes in, letters come out, and a video if you want one.
   A small model made for this page, not the tool's own code. Nothing is uploaded: your file is opened by your own
   browser, drawn into a tiny canvas with one pixel per letter, and each pixel picks a letter by how light it is. */
const INK = ' .:-=+iocvxzsnuaekwmXUZOQ08%B#M@';
const PICTURES = [['A painting', '/assets/figures/letter-match-painting.webp'], ['A moving one', '/assets/site/gremlets-evening.mp4'], ['Me', '/assets/braydon.jpg']];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage') || el;
  const cv = node('<canvas class="lp-cv" role="img" aria-label="The picture, drawn in letters"></canvas>');
  const canRecord = 'MediaRecorder' in window && !!HTMLCanvasElement.prototype.captureStream;
  const panel = node(`<div class="fx"><div class="fx-row"><div class="fx-seg" role="group" aria-label="Picture">${PICTURES.map((p, i) => `<button type="button" aria-pressed="${!i}" data-p="${i}">${p[0]}</button>`).join('')}</div>
    <label class="btn quiet lp-own">Use your own<input type="file" accept="image/*,video/*"></label></div>
    <div class="fx-row"><label class="lp-size"><span>Letters across</span><input type="range" min="30" max="200" step="2" value="160"><output>160</output></label>
    <div class="fx-seg" role="group" aria-label="Colour"><button type="button" aria-pressed="true" data-c="1">Its colours</button><button type="button" aria-pressed="false" data-c="0">One colour</button></div>
    ${canRecord ? '<button type="button" class="btn lp-rec">Record it</button>' : ''}</div><p class="lp-say" role="status">Every letter here was picked by how light the picture is at that spot.</p></div>`);
  stage.append(cv); stage.after(panel);
  const g = cv.getContext('2d', { alpha: false }), tiny = document.createElement('canvas'), tg = tiny.getContext('2d', { willReadFrequently: true });
  const say = panel.querySelector('.lp-say'), slide = panel.querySelector('input[type=range]'), out = panel.querySelector('output'), rec = panel.querySelector('.lp-rec'), pics = [...panel.querySelectorAll('[data-p]')], cols = [...panel.querySelectorAll('[data-c]')], file = panel.querySelector('input[type=file]');
  let src = null, w = 0, h = 0, raf = 0, last = 0, seen = false, dead = false, colour = 1, across = innerWidth < 600 ? 84 : 160, own = '', recorder = null, turn = 0; slide.value = out.textContent = across;

  function draw(t = 0) { // one pixel of the tiny picture is one letter
    if (!src || !cv.width) return; const W = cv.width, H = cv.height, cw = W / across, ch = cw * 1.75, rows = Math.ceil(H / ch);
    if (tiny.width !== across || tiny.height !== rows) { tiny.width = across; tiny.height = rows; }
    const k = Math[w / h < W / H * .7 ? 'min' : 'max'](W / w, H / h), sw = W / k, sh = H / k; tg.fillStyle = '#000'; tg.fillRect(0, 0, across, rows); tg.drawImage(src, (w - sw) / 2, (h - sh) * .4, sw, sh, 0, 0, across, rows);
    const d = tg.getImageData(0, 0, across, rows).data; const seen = []; for (let i = 0; i < d.length; i += 16) seen.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); seen.sort((a, b) => a - b); const lo = seen[seen.length * .04 | 0], hi = seen[seen.length * .985 | 0], span = Math.max(40, hi - lo);
    g.fillStyle = '#0a0908'; g.fillRect(0, 0, W, H); g.font = `600 ${(cw * 1.72).toFixed(2)}px RecM, monospace`; g.textBaseline = 'middle'; g.textAlign = 'center'; if (!colour) g.fillStyle = '#ffb268';
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < across; x++, i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2], l = clamp((r * .3 + gg * .59 + b * .11 - lo) / span, 0, 1), sparkle = t && ((x * 7 + y * 13 + (t / 240 | 0)) % 97 === 0) ? 1 : 0, c = INK[clamp(Math.round(Math.pow(l, .8) * (INK.length - 1)) - sparkle * 2, 0, INK.length - 1)]; if (c === ' ') continue;
      if (colour) { const m = 1.12 + 26 / (l * 200 + 30); g.fillStyle = `rgb(${Math.min(255, r * m + 14) | 0},${Math.min(255, gg * m + 14) | 0},${Math.min(255, b * m + 14) | 0})`; } g.fillText(c, (x + .5) * cw, (y + .5) * ch);
    }
  }
  const drop = () => { if (src && src.pause) { src.pause(); src.removeAttribute('src'); src.load(); } src = null; };
  async function use(url, video, name) {
    const mine = ++turn; let s;
    try {
      if (video) { s = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: url }); await new Promise((y, n) => { s.onloadeddata = y; s.onerror = n; s.load(); }); }
      else { s = new Image(); s.src = url; await s.decode(); }
    } catch { if (mine === turn && !dead) say.textContent = name ? `This browser could not open ${name}. Try a JPG, a PNG or an MP4.` : 'That picture did not load.'; return; }
    if (mine !== turn || dead) return; drop(); src = s; w = s.videoWidth || s.naturalWidth; h = s.videoHeight || s.naturalHeight; if (video && seen && !reduced) s.play().catch(() => {}); draw(); el.classList.add('lp-on'); if (name) say.textContent = `${name} is open. It has not left this device.`;
  }
  const pick = (i) => { pics.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (i >= 0) return use(PICTURES[i][1], PICTURES[i][1].endsWith('.mp4')); };
  pics.forEach((b, i) => b.addEventListener('click', () => { pick(i); say.textContent = i === 2 ? 'That is me. Fewer letters is kinder.' : 'Every letter here was picked by how light the picture is at that spot.'; }));
  cols.forEach((b) => b.addEventListener('click', () => { colour = +b.dataset.c; cols.forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }));
  slide.addEventListener('input', () => { across = +slide.value; out.textContent = across; draw(); });
  file.addEventListener('change', () => { const f = file.files[0]; if (!f) return; if (own) URL.revokeObjectURL(own); own = URL.createObjectURL(f); pick(-1); use(own, f.type.startsWith('video'), f.name); file.value = ''; });

  if (rec) rec.addEventListener('click', () => { // plays in real time and saves what was drawn, five seconds of it
    if (recorder) { recorder.stop(); return; } if (!src) return; const type = ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '', bits = [];
    try { recorder = new MediaRecorder(cv.captureStream(24), { mimeType: type, videoBitsPerSecond: 9e6 }); } catch { say.textContent = 'This browser will not record a canvas.'; return; }
    recorder.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; const t0 = performance.now(), tick = setInterval(() => { const s = (performance.now() - t0) / 1000; if (s >= 5) { if (recorder) recorder.stop(); } else rec.textContent = `Stop, ${Math.ceil(5 - s)}`; }, 200);
    recorder.onstop = () => { clearInterval(tick); recorder = null; rec.textContent = 'Record it'; wake(); if (dead || !bits.length) return; const b = new Blob(bits, { type: type || 'video/webm' }), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: `letters.${type.includes('mp4') ? 'mp4' : 'webm'}` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say.textContent = `Saved ${a.download}, ${(b.size / 1048576).toFixed(1)} MB. Your browser made it. No server was involved.`; };
    recorder.start(500); rec.textContent = 'Stop, 5'; if (src.play) src.play().catch(() => {}); wake();
  });

  function loop(t) { raf = requestAnimationFrame(loop); if (t - last < 60) return; last = t; draw(t || 1); }
  function wake() { cancelAnimationFrame(raf); const run = (seen && !reduced && !document.hidden) || recorder; if (run) raf = requestAnimationFrame(loop); if (src && src.play) { if (run) src.play().catch(() => {}); else src.pause(); } }
  const ro = new ResizeObserver(() => { const z = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(stage.clientWidth * z / 2) * 2, H = Math.round(stage.clientHeight * z / 2) * 2; if (W && !recorder && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; draw(); } }); ro.observe(stage);
  document.addEventListener('visibilitychange', wake); document.fonts.load('600 12px RecM').catch(() => {}).then(() => { if (!dead) pick(0); });
  return { see(v) { seen = v; wake(); }, destroy() { dead = true; if (recorder) recorder.stop(); cancelAnimationFrame(raf); ro.disconnect(); drop(); if (own) URL.revokeObjectURL(own); document.removeEventListener('visibilitychange', wake); cv.remove(); panel.remove(); el.classList.remove('lp-on'); } };
}
