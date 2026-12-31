// Desktop Reef, running in the page itself: the words stand on an island of sand and the pretend desktop icons beside
// them can be dragged. It is the same wallpaper as /desktop-reef/ (live/reef.js). It starts when it is close and gives
// its graphics context back when it is far away, so the page never holds more than two.
import { reduce } from '../live/stage.js?v=235';
const $$ = (s, r) => [...r.querySelectorAll(s)];

export default function lagoon(el) {
  const box = el.querySelector('.lagoon-water'), words = el.querySelector('.lagoon-words'), pic = box.querySelector('img'), tabs = $$('[data-to]', el);
  const icons = box.appendChild(Object.assign(document.createElement('div'), { className: 'lagoon-icons' }));
  let L = null, near = false, seen = false, busy = false, failed = false, scene = 'day', w = 0, h = 0, timer = 0, hold = 0;   // hold: the desk needs a moment to put its own pictures away

  const many = () => (w < 1100 ? 4 : 10);                         // as many icons as fit beside the words
  const mark = () => { el.dataset.at = scene; tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === scene))); };
  const at = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /* the wallpaper draws the icons. These buttons lie over them, for a finger and for the keyboard */
  const place = () => {
    if (L) for (const b of $$('button', icons)) {
      const i = L.items.find((x) => x.n === b.dataset.n);
      b.hidden = !i;                                              // it went into the whirlpool
      if (i) Object.assign(b.style, { left: i.x + 'px', top: i.y + 'px', width: i.w + 'px', height: i.h + 'px' });
    }
  };
  const label = () => {
    icons.replaceChildren(...L.items.map((i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.n = i.n; b.setAttribute('aria-label', `${i.n}, a pretend icon. Move it with the arrow keys`);
      return b;
    }));
    place();
  };

  async function start() {
    if (busy || L || failed || !near) return;
    busy = true;
    const c = document.createElement('canvas');
    c.className = 'lagoon-cv'; c.style.opacity = 0; pic.after(c);
    let n = null;
    try {
      const m = await import('../live/reef.js?v=235');
      w = box.clientWidth; h = box.clientHeight;
      n = new m.Live(c, { box, still: reduce, scene, icons: many(), words });
      await n.start();
    } catch (e) {
      console.warn('lagoon: ' + e.message);
      failed = true; busy = false; (n && n.cv ? n.cv : c).remove();
      return;
    }
    busy = false; L = n;
    if (!near) return stop();
    if (n.id !== scene) n.scene(scene);
    n.onlost = () => { if (L === n) { stop(); failed = true; } };
    n.onmove = n.onbin = place;
    const show = () => n.settled(() => { if (L === n) { n.cv.style.opacity = 1; el.classList.add('live'); } });
    const size = n.size;                                          // it starts over for a new size or a slower computer: the still picture stands in
    n.size = () => { n.cv.style.opacity = 0; el.classList.remove('live'); size.call(n); };
    n.onsize2 = () => { n.scene(scene); label(); show(); };
    label(); n.see(seen); show();
  }
  function stop() {
    if (!L) return;
    const n = L; L = null;
    clearInterval(n.wait); n.onlost = n.onmove = n.onbin = n.onsize2 = null; n.see(false);
    if (n.r) { n.r.destroy(); n.r = null; } else n.r = {};        // in the middle of a rebuild: it sees this and throws the new one away
    n.cv.remove(); icons.replaceChildren(); el.classList.remove('live');
  }

  tabs.forEach((b) => b.addEventListener('click', () => {
    scene = b.dataset.to; mark();
    pic.removeAttribute('srcset'); pic.src = b.dataset.still;
    if (L && L.r) L.scene(scene);
  }));
  box.addEventListener('pointermove', (e) => L && L.point(...at(e)));
  box.addEventListener('pointerleave', () => L && L.leave());
  box.addEventListener('pointerdown', (e) => {
    if (!L || e.button) return;
    L.point(...at(e));
    if (e.pointerType === 'touch' && !e.target.closest('button')) return L.poke(...at(e));     // a finger on the water: the page still scrolls
    box.setPointerCapture(e.pointerId); L.press(...at(e)); box.classList.add('held');
  });
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, (e) => {
    if (!box.classList.contains('held')) return;
    box.classList.remove('held');
    if (L) L.release(...at(e));
  });
  icons.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], b = e.target.closest('button');
    if (!d || !b || !L) return;
    e.preventDefault(); L.heard({ t: 'move', name: b.dataset.n, dx: d[0] * 44, dy: d[1] * 44 }); place();
  });
  document.addEventListener('visibilitychange', () => L && L.wake());
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!L || !L.r || (box.clientWidth === w && Math.abs(box.clientHeight - h) < 5)) return;
      w = box.clientWidth; h = box.clientHeight; L.opt.icons = many(); L.size();
    }, 200);
  }).observe(box);
  new IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; clearTimeout(hold); if (near) hold = setTimeout(start, 900); else stop(); }, { rootMargin: '500px 0px' }).observe(box);
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (L) L.see(seen); }).observe(box);
  mark();
}
