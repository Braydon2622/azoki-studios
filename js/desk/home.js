// The home page: the desk you scroll into, and the three wallpapers you play with once you are there.
import { desk, reduce, clamp, mix, ease } from './desk.js';
import { OS } from '../../live/stage.js?v=235';
import { Desktop } from './desktop.js';
import { prompt } from './prompt.js';

const root = document.documentElement, body = document.body, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = $('.desk'), pin = $('.desk-pin'), gal = $('.gal'), band = $('.gal-band', gal), say = $('.say'), plate = $('.desk-plate img');
const plain = (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };       // the build made the words safe for HTML
const data = JSON.parse($('#desk-data').textContent, (k, v) => (typeof v === 'string' && v.includes('&') ? plain(v) : v));
let lean = root.classList.contains('lean');
const NAME = { realm: 'Code Realm', sea: 'Code Sea', reef: 'Desktop Reef' }, HOUR = { day: 12, gold: 17.9, night: 23, storm: 15 };
const SCENES = Object.fromEntries(Object.keys(NAME).map((k) => [k, data[k].scenes.map((s) => ({ ...s, kind: k, hour: s.hour ?? HOUR[s.id] ?? 12, still: k === 'reef' ? `/assets/desk/lagoon-${s.id}.webp` : s.id === 'high-pass' ? (lean && innerWidth / innerHeight < 1.1 ? '/assets/desk/first-tall.jpg' : '/assets/desk/first.jpg') : '/' + s.still.replace(/^\//, '') }))]));
const now = { realm: data.realm.first, sea: data.sea.first, reef: data.reef.first }, at = {};
for (const k in now) { const s = SCENES[k].find((x) => x.id === now[k]); at[k] = { hour: s.hour, weather: s.weather || 'clear' }; }
let kind = 'realm', d = null, icons = null, lens = null, sky = null, calls = null;

/* ---------- words and buttons ---------- */
const scene = () => SCENES[kind].find((s) => s.id === now[kind]), hhmm = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(on(b)))), range = $('.hour input'), clock = $('.hour output');
const tool = (n) => $(`[data-do="${n}"]`, gal);
function words() {
  const s = scene(); gal.dataset.kind = kind; $('.gal-cap h3').textContent = s.title; $('.gal-cap p').textContent = s.line;
  press($$('.gal-names button'), (b) => b.dataset.kind === kind); $$('[data-for]', gal).forEach((n) => { n.hidden = n.dataset.for !== kind; });
  $$('.pic', gal).forEach((a) => { const on = a.dataset.scene === s.id && a.closest('[data-for]').dataset.for === kind; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on && !band.contains(document.activeElement)) { const u = a.closest('ul'); if (u.scrollWidth > u.clientWidth) u.scrollLeft = a.parentElement.offsetLeft - u.clientWidth / 2 + a.offsetWidth / 2; } });
  $('.obj-screen span').textContent = small() ? (root.classList.contains('running') && !reduce ? 'I made this wallpaper, and it is running right now.' : 'I made this wallpaper.') : kind === 'reef' ? 'Lean in. The islands follow your icons.' : kind === 'sea' ? 'From the chair it is an ocean. Lean in, it is all letters.' : 'From the chair it is a painting. Lean in, it is all letters.';
  range.value = at[kind].hour; clock.textContent = hhmm(at[kind].hour); range.setAttribute('aria-valuetext', clock.textContent); press($$('[data-sky]'), (b) => b.dataset.sky === at[kind].weather);
  tool('lens').hidden = kind !== 'realm' || !!d && !!d.screen.failed; skyReady();
}
function show(k, id) { // k: realm, sea or reef. id: a scene, or nothing for the one you left
  const same = k === kind; kind = k; if (id) { const s = SCENES[k].find((x) => x.id === id); now[k] = s.id; at[k] = { hour: s.hour, weather: s.weather || 'clear' }; }
  const s = scene(); words(); if (!same) { lensOn(false); if (icons) icons.kind = k; if (icons && !icons.asked) iconsOn(wantIcons()); }
  if (d) d.show({ live: { engine: k, scene: s.id, hour: at[k].hour, weather: at[k].weather }, still: s.still }); wake();
}
function hour(h) { at[kind].hour = h; if (d) d.screen.hour(h); words(); }
function weather(w) { if (kind === 'reef') return show('reef', w === 'clear' ? 'day' : 'storm'); at[kind].weather = w; if (d) d.screen.weather(w); words(); }
function call(w) { // feed, an animal, a boat
  const L = d && d.screen.L; if (!L || L.kind === 'reef' && !L.r) return false;
  if (w === 'feed') L.kind === 'sea' ? L.S.feed() : L.kind === 'reef' ? L.call('feed') : L.poke(d.mon.offsetWidth * .5, d.mon.offsetHeight * .5); else if (w === 'shark' && L.kind === 'sea') show('sea', 'school'), L.scene('school', 26); else L.call(w);
  return true;
}

/* ---------- the project icons ---------- */
const small = () => innerWidth < 760 || innerHeight < 500, leaned = () => !lean || d && d.p > .9, wantIcons = () => !small() || kind === 'reef';
function iconsOn(on) { if (!icons) return; icons.show(on && leaned()); icons.want = on; tool('icons').setAttribute('aria-pressed', String(on)); }
function field() { // the part of the monitor you can see, less the controls: where icons may lie
  const m = d.mon.offsetWidth, h = d.mon.offsetHeight, F = body.classList.contains('full'), box = !lean ? { x: 0, y: 0, w: m, h } : { x: Math.max(0, (m - innerWidth) / 2), y: Math.max(0, (h - (d.end.R ? d.end.R.h : pin.clientHeight)) / 2), w: Math.min(m, pin.clientWidth), h: d.end.R ? d.end.R.h : pin.clientHeight };
  if (F) { box.y += 14; box.h -= 14; } else if (lean) { const top = small() ? 14 : 22, low = tallBand() ? 6 : band.offsetHeight + 8; box.y += top; box.h -= top + low; } else { box.y += 14; box.h -= 20; } return box;
}

/* ---------- write in the sky, and the lens. Both are fetched the first time ---------- */
let skyMod = null, wordAtPass = false;
function aim(L) { // which part of a wide painting a tall screen shows. The High Pass turns from the dragon to the open sky while a word is in it
  if (!L || L.kind !== 'realm' || !window.CR) return; const tall = d.name === 'tall', LOOK = { pass: tall ? .3 : .26, stag: .4, broadside: .36, knight: .5 }; for (const id in LOOK) if (window.CR.scenes[id]) window.CR.scenes[id].focus[1] = LOOK[id]; if (tall && L.R.w && L.id === 'high-pass') L.R.w.tall = wordAtPass ? .7 : .34;
}
const OPEN = ['caravan-road', 'last-watch', 'vigil', 'wanderer', 'last-stand', 'high-pass'];
function skyReady() { const ok = kind === 'realm' && OPEN.includes(now.realm) && !!(d && d.screen.L && d.screen.L.kind === 'realm'); tool('sky').hidden = !ok; if (!ok) skyForm(false); }
function skyForm(on) { const f = $('.gal-sky'); if (f.hidden === !on) return; f.hidden = !on; gal.classList.toggle('writing', on); tool('sky').setAttribute('aria-expanded', String(on)); if (on) { arrive.done = true; lensOn(false); $('#skyWord').focus({ preventScroll: true }); $('#skyWord').select(); } if (lean) d.size(); }
async function write(text) {
  const L = d && d.screen.L; if (!L || L.kind !== 'realm') return; skyMod ||= await import('./sky.js'); if (!sky || sky.L !== L) sky = new skyMod.Sky(L); if (now.realm === 'high-pass') { wordAtPass = !!text; aim(L); } const f = field(), m = d.mon, side = icons.on && f.w > 900 ? 230 : 0; f.w -= side; if (icons.os !== 'mac') f.x += side; // beside the icons, not under them
  await sky.write(now.realm, text, { x: f.x / m.offsetWidth, y: Math.max(0, f.y - 10) / m.offsetHeight, w: f.w / m.offsetWidth, h: f.h / m.offsetHeight });
}
async function savePicture() {
  const c = d.screen.grab(4096), b = tool('save'); if (!c) return; const x = c.getContext('2d'), z = Math.max(15, c.width * .0125); x.font = `600 ${z}px Rec, sans-serif`; x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = z * .5; x.fillStyle = '#fff3e6'; x.fillText('Code Realm, azokistudios.com', c.width - z * 1.4, c.height - z * 1.3);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .93)), name = `${($('#skyWord').value.trim() || now.realm).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'sky'}.jpg`, f = new File([blob], name, { type: 'image/jpeg' });
  if (OS === 'phone' && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { /* closed again */ } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); b.textContent = 'Saved'; setTimeout(() => { b.textContent = 'Save picture'; }, 1800);
}
async function lensOn(on, park) {
  if (on && !lens) { const m = await import('./lens.js'); lens = new m.Lens(d.mon); } if (!lens) return; const L = d.screen.L; on = on && L && L.kind === 'realm' && leaned();
  lens.show(on ? L : null, park && field()); tool('lens').setAttribute('aria-pressed', String(!!on)); gal.classList.toggle('lensing', !!on);
}

/* ---------- the controls step aside when the pointer rests ---------- */
const tallBand = () => !lean || d && d.name === 'tall'; let rest = 0;
function wake() { gal.classList.remove('rest'); clearTimeout(rest); if (tallBand()) return; rest = setTimeout(() => { const f = document.activeElement; if (body.classList.contains('full') || !leaned()) return; if (band.matches(':hover') || band.contains(f) && f.matches(':focus-visible') || !$('.gal-sky').hidden || talk.open || icons && icons.busy) return wake(); gal.classList.add('rest'); }, 4200); }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) pin.addEventListener(e, (v) => { if (e !== 'pointermove' || v.movementX || v.movementY || v.pointerType !== 'mouse') wake(); }, { passive: true });

/* ---------- the whole screen ---------- */
let back = 0;
function full(on) {
  if (on === body.classList.contains('full')) return; if (on) back = scrollY; body.classList.toggle('full', on); $('.gal-back').hidden = !on; icons.bar(on); lensOn(false);
  if (on) icons.want0 = icons.want; d.size(); iconsOn(on || icons.want0); if (on) { $('.gal-back').focus({ preventScroll: true }); if (root.requestFullscreen) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); scrollTo({ top: back, behavior: 'instant' }); tool('full').focus({ preventScroll: true }); }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) full(false); });
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (talk.open) return talk.show(false); if (icons && icons.busy) return icons.close(); if (!$('.gal-sky').hidden) { skyForm(false); return tool('sky').focus({ preventScroll: true }); } full(false); });

/* ---------- getting there ---------- */
const go = (smooth = true) => { const behavior = smooth && !reduce ? 'smooth' : 'instant'; if (lean) scrollTo({ top: el.offsetTop + pin.clientHeight * 1.08, behavior }); else gal.scrollIntoView({ behavior }); };
function land(h, smooth) { // old addresses: #live, #scenes, #duo, #codesea, #white-stag
  const s = Object.values(SCENES).flat().find((x) => x.id === h), k = { codesea: 'sea', coderealm: 'realm', 'desktop-reef': 'reef' }[h]; if (!s && !k && !['live', 'scenes', 'duo', 'gallery'].includes(h)) return false;
  const other = h !== 'live' && document.getElementById(h); if (other && !gal.contains(other) && other !== gal) return false; if (k) show(k); else if (s) show(s.kind, s.id); go(smooth); return true;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href*="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.closest('.strip') || a.pathname !== location.pathname || a.host !== location.host) return; if (land(a.hash.slice(1), true)) { e.preventDefault(); if (!e.detail) setTimeout(() => leaned() && $('.gal-names [aria-pressed="true"]').focus({ preventScroll: true }), reduce ? 60 : 1300); // came by keyboard: go on from the controls
    history.replaceState(null, '', a.hash); } });
addEventListener('hashchange', () => land(location.hash.slice(1), true));

/* ---------- things on the desk ---------- */
const objs = $$('.obj'), fine = matchMedia('(hover: hover)');
function place(d) {
  const { p, f, W, H, lay } = d;
  for (const o of objs) {
    const n = o.dataset.obj, q = n === 'screen' ? [0, lay.zc, 1.35, lay.sw, lay.sh] : lay.obj[n], c = q && d.proj(q[0], q[1], q[2]); let w = q && q[3] * c[2], h = q && q[4] * c[2]; if (q && n !== 'screen') { const x0 = Math.max(0, c[0] - w / 2), x1 = Math.min(W, c[0] + w / 2), y0 = c[1] - h / 2, y1 = Math.min(H, c[1] + h / 2); w = x1 - x0; h = y1 - y0; c[0] = x0 + w / 2; c[1] = y0 + h / 2; } // only the part you can see
    if (!q || p > .5 || w < 44 || h < 36) { o.style.display = 'none'; continue; }
    o.style.display = ''; o.style.width = w + 'px'; o.style.height = h + 'px'; o.style.transform = `translate(${c[0] - w / 2}px,${c[1] - h / 2}px)`; o.classList.toggle('left', c[0] < W * .2); o.classList.toggle('right', c[0] > W * .8);
  }
  if (!lean) { plate.style.objectPosition = `${d.crop}% 50%`; return; }
  $('.objs').classList.toggle('gone', p > .12); const w = 1.62 / (1.62 - d.cam.z), a = 1 - ease(.1, .42, p); say.style.transform = p ? `translate(${-f * W * .16}px,${-f * H * .05}px) scale(${mix(1, w, .8)})` : ''; say.style.opacity = a; say.style.visibility = a < .02 ? 'hidden' : '';
  const g = ease(.86, 1, p), on = p > .9; gal.style.setProperty('--in', g); gal.classList.toggle('on', g > .01); root.classList.toggle('at-desk', p < .7);
  if (on !== place.was) { place.was = on; gal.inert = !on; if (icons) icons.show(on && icons.want); if (on) { wake(); arrive(); } else { lensOn(false); skyForm(false); clearTimeout(arrive.t); } }
}
function arrive() { if (arrive.done || reduce) return; clearTimeout(arrive.t); arrive.t = setTimeout(() => { if (!leaned() || kind !== 'realm' || arrive.done || !d.screen.L) return; arrive.done = true; lensOn(true, true); arrive.t = setTimeout(() => { if (lens && lens.parked) lensOn(false); }, 7500); }, 900); }
objs.forEach((o) => {
  const n = o.dataset.obj; o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') d && d.spot(n); }); o.addEventListener('pointerleave', () => d && d.spot()); o.addEventListener('focus', () => d && d.spot(n)); o.addEventListener('blur', () => d && d.spot());
  let how = ''; o.addEventListener('pointerdown', (e) => { how = e.pointerType; });
  o.addEventListener('click', (e) => { // with a finger, the first tap says what it is and the second goes there
    if (how && how !== 'mouse' && o.tagName === 'A' && n !== 'screen' && !o.classList.contains('open')) { e.preventDefault(); objs.forEach((x) => x.classList.toggle('open', x === o)); d && d.spot(n); clearTimeout(objs.t); objs.t = setTimeout(() => { o.classList.remove('open'); d && d.spot(); }, 6000); return; }
    objs.forEach((x) => x !== o && x.classList.remove('open')); if (n === 'lamp') { const on = o.getAttribute('aria-pressed') !== 'true'; o.setAttribute('aria-pressed', String(on)); d.lamp(on); } if (n === 'keys') talk.show(true, o); if (n === 'bowl') feedBowl(o);
  });
});
let fed = 0;
function feedBowl(o) { fed++; const s = $('span', o); s.textContent = ['One flake eaten.', 'Two flakes eaten.', 'Three. They would eat all day.', 'They are full. They are pretending not to be.'][Math.min(3, fed - 1)]; o.classList.add('fed', 'open'); if (!reduce) for (let i = 0; i < 4; i++) { const f = document.createElement('em'); f.textContent = '*'; f.style.cssText = `left:${34 + i * 10}%;animation-delay:${i * .12}s`; o.append(f); f.addEventListener('animationend', () => f.remove()); } clearTimeout(feedBowl.t); feedBowl.t = setTimeout(() => { o.classList.remove('fed', 'open'); s.textContent = 'Feed the fish'; }, 3600); }

/* ---------- buttons ---------- */
$$('.gal-names button').forEach((b) => b.addEventListener('click', () => show(b.dataset.kind)));
$$('.pic', gal).forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.closest('[data-for]').dataset.for, a.dataset.scene); }));
range.addEventListener('input', () => hour(+range.value)); $$('[data-sky]').forEach((b) => b.addEventListener('click', () => weather(b.dataset.sky))); $$('[data-call]').forEach((b) => b.addEventListener('click', () => call(b.dataset.call)));
const DO = { icons: () => { icons.asked = true; iconsOn(!icons.want); }, lens: () => { arrive.done = true; lensOn(!(lens && lens.on)); }, full: () => full(true), prompt: () => talk.show(!talk.open, tool('prompt')), sky: () => { const on = $('.gal-sky').hidden; skyForm(on); if (on && !$('#skyWord').value) { $('#skyWord').value = 'Hello'; write('Hello'); $('#skyWord').select(); } }, save: savePicture, unsky: () => { skyForm(false); tool('sky').focus({ preventScroll: true }); } };
gal.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); }); $('.gal-back').addEventListener('click', () => full(false));
let typing = 0; $('#skyWord').addEventListener('input', (e) => { clearTimeout(typing); typing = setTimeout(() => write(e.target.value.trim()), 220); }); $('.gal-sky').addEventListener('submit', (e) => { e.preventDefault(); $('#skyWord').blur(); });
$$('.dl').forEach((n) => { // the right download first
  const { app, page } = n.dataset, a = $$('a', n), mine = a.find((x) => x.dataset.os === { mac: 'Mac', win: 'Windows' }[OS]), other = a.find((x) => x !== mine);
  if (mine) { mine.textContent = `Download free for ${mine.dataset.os}`; const s = document.createElement('span'); s.append('Also for ', other); other.className = ''; other.textContent = other.dataset.os; n.replaceChildren(mine, s); }
  else if (OS === 'phone') { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Send it to my computer'; s.setAttribute('role', 'status'); s.textContent = 'Free, for Mac and Windows'; n.replaceChildren(b, s); b.addEventListener('click', async () => { const url = new URL(page, location.href).href; try { if (navigator.share) await navigator.share({ title: `${app}, a free live wallpaper`, url }); else { await navigator.clipboard.writeText(url); s.textContent = 'Link copied. Open it on your computer.'; } } catch (e) { if (e.name !== 'AbortError') s.textContent = url.replace('https://', ''); } }); }
  else a.forEach((x, i) => { x.textContent = i ? x.dataset.os : `Download for ${x.dataset.os}`; x.classList.toggle('quiet', !!i); n.classList.add('two'); });
});

/* ---------- the pointer on the art ---------- */
const spot = (e) => { const r = d.mon.getBoundingClientRect(); return [(e.clientX - r.left) * d.mon.offsetWidth / r.width, (e.clientY - r.top) * d.mon.offsetHeight / r.height]; };
function touchArt(m) {
  pin.addEventListener('pointermove', (e) => { const L = d.screen.L; if (L && !e.target.closest('.gal-band, .win, .talk')) L.point(...spot(e)); }); pin.addEventListener('pointerleave', () => d.screen.L && d.screen.L.leave());
  let held = null; m.addEventListener('pointerdown', (e) => { const L = d.screen.L; if (!L || !leaned() || e.target.closest('button, .win')) return; if (L.kind === 'reef' && e.pointerType === 'mouse') { held = L; L.press(...spot(e)); } });
  addEventListener('pointerup', (e) => { if (held && held === d.screen.L) held.release(...spot(e)); held = null; });
  m.addEventListener('click', (e) => { const L = d.screen.L; if (!L || e.target.closest('button, .win')) return; if (!leaned()) return go(); if (L.kind !== 'reef' || e.pointerType === 'touch') { L.point(...spot(e)); L.poke(...spot(e)); } });
}

/* ---------- start ---------- */
const talk = prompt({ host: pin, kinds: NAME, scenes: SCENES, projects: data.projects, get kind() { return kind; }, leaned, go, show, hour, weather, call, write: async (t) => { if (kind !== 'realm' || !OPEN.includes(now.realm)) show('realm', 'caravan-road'); go(); $('#skyWord').value = t; for (let i = 0; i < 80 && !(d.screen.L && d.screen.L.kind === 'realm' && d.screen.L.id === now.realm); i++) await new Promise((r) => setTimeout(r, 100)); write(t); }, lamp: () => $('[data-obj="lamp"]').click(), lens: () => DO.lens(), open: (id) => { go(); icons.asked = true; iconsOn(true); icons.open(id); }, section: (id) => { const n = document.getElementById(id); if (n) n.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' }); return !!n; } });
function calm() { // less motion wanted, or no WebGL: a finished picture of the desk, and the gallery under it
  root.classList.remove('lean', 'at-desk'); root.classList.add('calm'); lean = false; el.after(gal); gal.inert = false; gal.classList.remove('on', 'rest'); gal.style.removeProperty('--in');
}
async function begin() {
  if (lean) pin.append(gal); else calm();
  const fill = (W, H, n) => (n === 'tall' && !body.classList.contains('full') ? { w: W, h: Math.max(250, H - band.offsetHeight), y: 0 } : { w: W, h: H, y: 0 }), first = scene();
  const make = () => desk(el, { mode: 'home', still: !lean, slot: lean ? null : $('.gal-slot'), full: () => body.classList.contains('full'), fill, screen: null, glow: '#a9b6ea' });
  words(); d = await make(); if (lean && d.flat) { d.destroy(); $$('.desk-mon', el).forEach((n, i) => i && n.remove()); calm(); d = await make(); }
  d.onmove = place; d.screen.onopen = aim;
  d.screen.onlive = () => { root.classList.add('running'); words(); if (icons.on) icons.tell(true); }; d.screen.onfail = () => { gal.classList.add('stopped'); words(); };
  icons = new Desktop(d.mon, { projects: data.projects, host: lean ? pin : $('.gal-slot'), field, send: (r) => d.screen.icons(r), kind });
  d.onsize = () => { aim(d.screen.L); icons.place(true); if (lens) lens.size(); }; if (!lean) root.classList.toggle('still', reduce);
  d.size(); iconsOn(wantIcons()); touchArt(d.mon); show('realm', first.id); if (lean) { gal.inert = true; place.was = false; d.scrolled(true); d.place(); }
  if (lean) new ResizeObserver(() => { pin.style.setProperty('--band', band.offsetHeight + 'px'); if (tallBand()) d.size(); icons.place(true); }).observe(band);
  if (location.hash.length > 1) { // the browser makes its own jump once the page has loaded, and #live is a real address: go again after it
    const h = location.hash.slice(1); land(h, false); if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(() => scrollY < innerHeight * .5 && land(h, false), 60), { once: true }); else setTimeout(() => scrollY < innerHeight * .5 && land(h, false), 60);
  } if (lean) window.addEventListener('pagehide', () => { full(false); });
}
begin();
