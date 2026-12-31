/* Working figure for Winterville: who gets the click?
   A small model made for this page, not the game's own code. The list is a real list behind a sheet that covers all of it.
   See through: only the villagers and buildings can be clicked, everything else falls through to the list.
   One solid sheet: the sheet takes every click, which is what an ordinary window on top would do. */
const ART = '/assets/figures/click-through/';
const TOWN = [ // name, x, y, width, height in the picture, what happens
  ['cabin', 4, 70, 62, 51, 'The cabin kept that one. Somebody is home.'],
  ['gingerbread man', 98, 83, 28, 38, 'The gingerbread man kept that one. He waves.'],
  ['tree', 132, 69, 31, 52, 'The tree kept that one.'],
  ['villager in the yellow hat', 176, 106, 23, 32, 'The villager kept that one, and says hello.'],
  ['snowman', 214, 65, 45, 56, 'The snowman kept that one.'],
  ['camper by the fire', 322, 83, 47, 59, 'The camper kept that one. The fire is warm.'],
  ['calendar house', 366, 4, 166, 117, 'The calendar house kept that one. It is counting days.'],
  ['market stall', 548, 83, 34, 38, 'The stall kept that one.'],
];
const STILL = [[70, 60, 24, 61], [262, 88, 57, 33], [586, 87, 32, 34]];   // lamp, bench, candy canes: only there to look at
const LIST = ['Answer that email', 'Rename final_final_2', 'Water the plant', 'Drink some water'];
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const place = (b) => `--x:${b[0]};--y:${b[1]};--w:${b[2]};--h:${b[3]}`;

export default function mount(el, { reduced } = {}) {
  const stage = el.querySelector('.fig-stage') || el;
  const desk = node(`<div class="ct-desk"><div class="ct-win" role="group" aria-label="A window behind the town"><p class="ct-bar">Before lunch</p>${LIST.map((t) => `<label><input type="checkbox"><span>${t}</span></label>`).join('')}</div></div>`);
  const sheet = node(`<div class="ct-sheet"><canvas aria-hidden="true"></canvas><div class="ct-town"><i class="ct-ground"></i>${STILL.map((b) => `<i class="ct-thing" style="${place(b)}"></i>`).join('')}${TOWN.map((t, i) => `<button type="button" class="ct-thing" data-i="${i}" style="${place(t.slice(1))}" aria-label="Click the ${t[0]}"></button>`).join('')}</div></div>`);
  const panel = node(`<div class="fx"><div class="fx-row"><div class="fx-seg" role="group" aria-label="What sits over the window"><button type="button" aria-pressed="true" data-v="0">See through</button><button type="button" aria-pressed="false" data-v="1">One solid sheet</button></div>
    <p class="ct-count"><span>List <b>0</b></span><span>Town <b>0</b></span></p></div><p class="ct-say" role="status">Tick off the list. It is behind the snow.</p></div>`);
  stage.append(desk, sheet); stage.after(panel); el.classList.add('ct-on');
  const cv = sheet.querySelector('canvas'), g = cv.getContext('2d'), say = panel.querySelector('.ct-say'), segs = [...panel.querySelectorAll('[data-v]')], counts = panel.querySelectorAll('b'), boxes = [...desk.querySelectorAll('input')];
  let raf = 0, last = 0, seen = false, W = 0, H = 0, solid = false, stolen = 0; const n = [0, 0], flakes = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), v: .05 + Math.random() * .08, s: Math.random() < .3 ? 2 : 1, p: Math.random() * 6 }));
  const tell = (who, text) => { n[who]++; counts[who].textContent = n[who]; say.textContent = text; };
  const ring = (e, kept) => { if (!e.clientX) return; const r = stage.getBoundingClientRect(), m = node(`<i class="ct-ring${kept ? ' kept' : ''}" style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px"></i>`); stage.append(m); setTimeout(() => m.remove(), reduced ? 900 : 600); };
  boxes.forEach((b) => b.addEventListener('change', () => { const left = boxes.filter((x) => !x.checked).length; tell(0, left ? `The list got that one. ${left === 1 ? 'One thing' : `${left} things`} left.` : 'All done, and the town never got in the way.'); }));
  desk.addEventListener('click', (e) => ring(e, false));
  sheet.querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); ring(e, true); tell(1, TOWN[b.dataset.i][5]); if (!reduced) b.animate([{ translate: '0 0' }, { translate: '0 -12%' }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' }); }));
  sheet.addEventListener('click', (e) => { ring(e, true); stolen++; tell(1, stolen < 3 ? 'The town kept that click. The list never heard it.' : `That is ${stolen} clicks the list never heard. This is when people delete the game.`); });
  segs.forEach((b) => b.addEventListener('click', () => { solid = b.dataset.v === '1'; stolen = 0; segs.forEach((x) => x.setAttribute('aria-pressed', x === b)); el.classList.toggle('ct-solid', solid); if (solid || boxes.every((x) => x.checked)) boxes.forEach((x) => { x.checked = false; }); say.textContent = solid ? 'It looks the same. Now try the list.' : 'Tick off the list. It is behind the snow.'; }));

  function paint(dt) { // whole pixels only, like the game's art
    const p = Math.max(2, Math.round(W / 420)); g.clearRect(0, 0, W, H); g.fillStyle = '#eef3ff';
    for (const f of flakes) { f.y += f.v * dt; f.p += dt; if (f.y > 1) { f.y = -.02; f.x = Math.random(); } const s = f.s * p; g.fillRect(Math.round((f.x * W + Math.sin(f.p) * 9) / p) * p, Math.round(f.y * H / p) * p, s, s); }
  }
  function loop(t) { raf = requestAnimationFrame(loop); if (t - last < 40) return; const dt = Math.min(.1, (t - last) / 1000); last = t; paint(dt); }
  const wake = () => { cancelAnimationFrame(raf); if (seen && !reduced && !document.hidden) raf = requestAnimationFrame(loop); };
  const ro = new ResizeObserver(() => { W = cv.width = stage.clientWidth; H = cv.height = stage.clientHeight; if (W) paint(0); }); ro.observe(stage);
  document.addEventListener('visibilitychange', wake);
  return { see(v) { seen = v; wake(); }, destroy() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', wake); for (const x of [desk, sheet, panel]) x.remove(); el.classList.remove('ct-on', 'ct-solid'); } };
}
