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
  $('.gal-now').textContent = `${NAME[kind]}, ${s.title}`; press($$('.gal-names button'), (b) => b.dataset.kind === kind); $$('[data-for]', gal).forEach((n) => { n.hidden = n.dataset.for !== kind; });
  $$('.pic', gal).forEach((a) => { const on = a.dataset.scene === s.id && a.closest('[data-for]').dataset.for === kind; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on && !band.contains(document.activeElement)) { const u = a.closest('ul'); if (u.scrollWidth > u.clientWidth) u.scrollLeft = a.parentElement.offsetLeft - u.clientWidth / 2 + a.offsetWidth / 2; } });
  $('.obj-screen span').textContent = small() ? (root.classList.contains('running') && !reduce ? 'I made this wallpaper, and it is running right now.' : 'I made this wallpaper.') : kind === 'reef' ? 'Lean in. The islands follow your icons.' : kind === 'sea' ? 'From the chair it is an ocean. Lean in, it is all letters.' : 'From the chair it is a painting. Lean in, it is all letters.';
  range.value = at[kind].hour; clock.textContent = hhmm(at[kind].hour); range.setAttribute('aria-valuetext', clock.textContent); press($$('[data-sky]'), (b) => b.dataset.sky === at[kind].weather);
  tool('lens').hidden = kind !== 'realm' || !!d && !!d.screen.failed; skyReady();
}
function show(k, id) { // k: realm, sea or reef. id: a scene, or nothing for the one you left
  const same = k === kind; kind = k; if (id) { const s = SCENES[k].find((x) => x.id === id); now[k] = s.id; at[k] = { hour: s.hour, weather: s.weather || 'clear' }; }
  const s = scene(); words(); if (!same) { lensOn(false); if (icons) icons.kind = k; if (icons && !icons.asked) iconsOn(wantIcons()); }
  if (d && leaned() && show.told) address('#' + s.id);
  if (d) d.show({ live: { engine: k, scene: s.id, hour: at[k].hour, weather: at[k].weather }, still: s.still }); wake();
}
const address = (h) => { if (location.hash !== h) history.replaceState(history.state, '', h); };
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
  if (F) { box.y += 14; box.h -= 14; } else if (lean) { const top = small() ? 14 : 22, low = tallBand() ? 6 : (gal.classList.contains('rest') ? field.band || 0 : band.offsetHeight) + 8; box.y += top; box.h -= top + low; } else { box.y += 14; box.h -= 20; } return box;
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

/* ---------- the controls ----------
   They stay where they are until you have used one. After that, when you rest, they shrink to one line that keeps the name,
   the download and a way back. They leave the screen only when you ask for the whole of it. */
const tallBand = () => !lean || d && d.name === 'tall'; let rest = 0, used = false;
function wake() {
  gal.classList.remove('rest'); clearTimeout(rest); if (tallBand() || !used) return;
  rest = setTimeout(() => {
    const f = document.activeElement; if (body.classList.contains('full') || !leaned()) return;
    if (band.matches(':hover') || band.contains(f) && f.matches(':focus-visible') || !$('.gal-sky').hidden || talk.open || icons && icons.busy) return wake();
    field.band = band.offsetHeight; gal.classList.add('rest');
  }, 6000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel']) pin.addEventListener(e, (v) => { if (gal.classList.contains('rest') && (e.startsWith('pointer') || v.target.matches('.gal-more'))) return; wake(); }, { passive: true });   // a moving pointer keeps them open, but never brings them back: a button should not move while you reach for it
addEventListener('scroll', () => gal.classList.contains('rest') && wake(), { passive: true });
for (const e of ['click', 'input']) band.addEventListener(e, (v) => { if (v.target.closest('button, input, .strip a')) { used = true; wake(); } });

/* ---------- the whole screen ---------- */
let back = 0;
const others = () => [$('.nav'), $('.home-table'), $('.foot'), $('.skip'), ...(lean ? [] : [el])];
function full(on) {
  if (on === body.classList.contains('full')) return; if (on) back = scrollY; body.classList.toggle('full', on); $('.gal-back').hidden = !on; icons.bar(on); lensOn(false);
  others().forEach((n) => { if (n) n.inert = on; });                  // nothing behind the wallpaper can be reached while it has the screen
  if (on) icons.want0 = icons.want; d.size(); iconsOn(on || icons.want0);
  if (on) { history.pushState({ full: 1 }, ''); $('.gal-back').focus({ preventScroll: true }); if (root.requestFullscreen) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
  else { if (history.state && history.state.full) history.back(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); scrollTo({ top: back, behavior: 'instant' }); wake(); tool('full').focus({ preventScroll: true }); }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) full(false); });
addEventListener('popstate', () => { if (body.classList.contains('full') && !(history.state && history.state.full)) full(false); });   // the Back button closes it too
/* Tab goes round inside the open window, or inside the full screen */
addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return; const box = icons && icons.busy ? icons.win : body.classList.contains('full') ? (lean ? pin : gal) : null; if (!box) return;
  const all = $$('a[href], button, input', box).filter((n) => n.getClientRects().length && !n.closest('[inert]')), first = all[0], last = all[all.length - 1], at = document.activeElement;
  if (!all.length) return; if (!box.contains(at) || e.shiftKey && (at === first || at === box) || !e.shiftKey && at === last) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); }
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (talk.open) return talk.show(false); if (icons && icons.busy) return icons.close(); if (!$('.gal-sky').hidden) { skyForm(false); return tool('sky').focus({ preventScroll: true }); } full(false); });

/* ---------- getting there ---------- */
const go = (smooth = true) => { const behavior = smooth && !reduce ? 'smooth' : 'instant'; if (lean) scrollTo({ top: el.offsetTop + pin.clientHeight * 1.08, behavior }); else gal.scrollIntoView({ behavior }); };
function land(h, smooth) { // old addresses: #live, #scenes, #duo, #codesea, #white-stag
  const s = Object.values(SCENES).flat().find((x) => x.id === h), k = { codesea: 'sea', coderealm: 'realm', 'desktop-reef': 'reef' }[h]; if (!s && !k && !['live', 'scenes', 'duo', 'gallery'].includes(h)) return false;
  const other = h !== 'live' && document.getElementById(h); if (other && !gal.contains(other) && other !== gal) return false; if (k) show(k); else if (s) show(s.kind, s.id); go(smooth); return true;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href*="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.closest('.strip') || a.pathname !== location.pathname || a.host !== location.host) return; if (land(a.hash.slice(1), true)) { e.preventDefault(); if (!e.detail) setTimeout(() => leaned() && $('.gal-names [aria-pressed="true"]').focus({ preventScroll: true }), reduce ? 60 : 1300); // came by keyboard: go on from the controls
    if (location.hash !== a.hash) history.pushState(null, '', a.hash); } });   // so the Back button leans out again
addEventListener('hashchange', () => land(location.hash.slice(1), true));
/* turning the phone keeps you where you were: leaned in */
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (!lean || !place.was || body.classList.contains('full') || scrollY > el.offsetTop + el.offsetHeight - pin.clientHeight + 4) return; for (const t of [60, 400]) setTimeout(() => go(false), t); });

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
  const g = d.name === 'tall' ? ease(.5, .8, p) : ease(.86, 1, p), on = p > .9; gal.style.setProperty('--in', g); gal.classList.toggle('on', g > .01); root.classList.toggle('at-desk', p < .7);
  if (on !== place.was) { place.was = on; gal.inert = !on; if (icons) icons.show(on && icons.want); if (on) { wake(); arrive(); } else { lensOn(false); skyForm(false); clearTimeout(arrive.t); } }
}
/* The desk shows what can be pressed. The light goes to one thing after another and its name comes up, once, and again
   after a while if nobody has touched anything yet. */
const tour = { i: 0, t: 0, stop() { tour.off = true; clearTimeout(tour.t); objs.forEach((o) => o.classList.remove('hint')); if (d) d.spot(); } };
function hint() {
  clearTimeout(tour.t); if (tour.off || reduce || !lean) return; objs.forEach((o) => o.classList.remove('hint')); if (d) d.spot();
  const list = objs.filter((o) => o.dataset.obj !== 'screen' && o.style.display !== 'none' && o.style.width); if (document.hidden || !d || d.p > .05 || talk.open || !list.length) { tour.t = setTimeout(hint, 2500); return; }
  if (tour.i >= list.length) { tour.i = 0; tour.t = setTimeout(hint, 16000); return; }
  const o = list[tour.i++]; o.classList.add('hint'); d.spot(o.dataset.obj); tour.t = setTimeout(hint, 1500);
}
function arrive() { if (arrive.done || reduce) return; clearTimeout(arrive.t); arrive.t = setTimeout(() => { if (!leaned() || kind !== 'realm' || arrive.done || !d.screen.L) return; arrive.done = true; lensOn(true, true); arrive.t = setTimeout(() => { if (lens && lens.parked) lensOn(false); }, 7500); }, 900); }
objs.forEach((o) => {
  const n = o.dataset.obj; if (n !== 'screen') for (const e of ['pointerenter', 'pointerdown', 'focus']) o.addEventListener(e, tour.stop);
  o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') d && d.spot(n); }); o.addEventListener('pointerleave', () => d && d.spot()); o.addEventListener('focus', () => d && d.spot(n)); o.addEventListener('blur', () => d && d.spot());
  let how = ''; o.addEventListener('pointerdown', (e) => { how = e.pointerType; });
  o.addEventListener('click', (e) => { // with a finger, the first tap says what it is and the second goes there
    if (how && how !== 'mouse' && o.tagName === 'A' && n !== 'screen' && !o.classList.contains('open')) { e.preventDefault(); objs.forEach((x) => x.classList.toggle('open', x === o)); d && d.spot(n); clearTimeout(objs.t); objs.t = setTimeout(() => { o.classList.remove('open'); d && d.spot(); }, 6000); return; }
    objs.forEach((x) => x !== o && x.classList.remove('open')); if (n === 'lamp') { const on = o.getAttribute('aria-pressed') !== 'true'; o.setAttribute('aria-pressed', String(on)); d.lamp(on); } if (n === 'keys') talk.show(true, o); if (n === 'bowl') feedBowl(o);
  });
});
/* Tab past the last thing on the desk leans in and goes on with the controls */
$('.objs').addEventListener('keydown', (e) => { if (e.key !== 'Tab' || e.shiftKey || !lean) return; const seen = objs.filter((o) => o.getClientRects().length); if (document.activeElement !== seen[seen.length - 1]) return; e.preventDefault(); go(); setTimeout(() => leaned() && $('.gal-names [aria-pressed="true"]').focus({ preventScroll: true }), reduce ? 60 : 1300); });
let fed = 0;
function feedBowl(o) { fed++; const s = $('span', o); s.textContent = ['One flake eaten.', 'Two flakes eaten.', 'Three. They would eat all day.', 'They are full. They are pretending not to be.'][Math.min(3, fed - 1)]; o.classList.add('fed', 'open'); if (!reduce) for (let i = 0; i < 4; i++) { const f = document.createElement('em'); f.textContent = '*'; f.style.cssText = `left:${34 + i * 10}%;animation-delay:${i * .12}s`; o.append(f); f.addEventListener('animationend', () => f.remove()); } clearTimeout(feedBowl.t); feedBowl.t = setTimeout(() => { o.classList.remove('fed', 'open'); s.textContent = 'Feed the fish'; }, 3600); }

/* ---------- buttons ---------- */
$$('.gal-names button').forEach((b) => b.addEventListener('click', () => show(b.dataset.kind)));
$$('.pic', gal).forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.closest('[data-for]').dataset.for, a.dataset.scene); }));
range.addEventListener('input', () => hour(+range.value)); $$('[data-sky]').forEach((b) => b.addEventListener('click', () => weather(b.dataset.sky))); $$('[data-call]').forEach((b) => b.addEventListener('click', () => call(b.dataset.call)));
const DO = { more: () => { wake(); $('.gal-names [aria-pressed="true"]').focus({ preventScroll: true }); }, icons: () => { icons.asked = true; iconsOn(!icons.want); }, lens: () => { arrive.done = true; lensOn(!(lens && lens.on)); }, full: () => full(true), prompt: () => talk.show(!talk.open, tool('prompt')), sky: () => { const on = $('.gal-sky').hidden; skyForm(on); if (on && !$('#skyWord').value) { $('#skyWord').value = 'Hello'; write('Hello'); $('#skyWord').select(); } }, save: savePicture, unsky: () => { skyForm(false); tool('sky').focus({ preventScroll: true }); } };
gal.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); }); $('.gal-back').addEventListener('click', () => full(false));
let typing = 0; $('#skyWord').addEventListener('input', (e) => { clearTimeout(typing); typing = setTimeout(() => write(e.target.value.trim()), 220); }); $('.gal-sky').addEventListener('submit', (e) => { e.preventDefault(); $('#skyWord').blur(); });
$$('.dl').forEach((n) => { // the right download first
  const { app, page } = n.dataset, a = $$('a', n), mine = a.find((x) => x.dataset.os === { mac: 'Mac', win: 'Windows' }[OS]), other = a.find((x) => x !== mine);
  if (mine) { mine.textContent = `Download free for ${mine.dataset.os}`; const s = document.createElement('span'); s.append('Also for ', other); other.className = ''; other.textContent = other.dataset.os; n.replaceChildren(mine, s); }
  else if (OS === 'phone' || matchMedia('(pointer: coarse) and (max-width: 759px)').matches) { // it runs on a computer: send it there first
    const b = document.createElement('button'), mail = document.createElement('a'), say = document.createElement('span'), row = document.createElement('p'), url = new URL(page, location.href).href;
    b.type = 'button'; b.className = 'btn'; b.textContent = 'Send it to my computer'; mail.className = 'btn quiet'; mail.textContent = 'Email it to me'; mail.href = `mailto:?subject=${encodeURIComponent(`${app}, a free live wallpaper`)}&body=${encodeURIComponent(`Open this on your computer:\n${url}`)}`;
    say.setAttribute('role', 'status'); say.textContent = 'Or get the file here:'; row.className = 'dl-row'; a.forEach((x) => { x.className = ''; x.textContent = x.dataset.os; }); row.append(say, ...a); n.classList.add('send'); n.replaceChildren(b, mail, row);
    b.addEventListener('click', async () => { try { if (navigator.share) await navigator.share({ title: `${app}, a free live wallpaper`, url }); else { await navigator.clipboard.writeText(url); say.textContent = 'Link copied. Or here:'; } } catch (e) { if (e.name !== 'AbortError') say.textContent = url.replace('https://', ''); } });
  }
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
const talk = prompt({ host: pin, resume: data.resume, kinds: NAME, scenes: SCENES, projects: data.projects, get kind() { return kind; }, leaned, go, show, hour, weather, call, write: async (t) => { if (kind !== 'realm' || !OPEN.includes(now.realm)) show('realm', 'caravan-road'); go(); $('#skyWord').value = t; for (let i = 0; i < 80 && !(d.screen.L && d.screen.L.kind === 'realm' && d.screen.L.id === now.realm); i++) await new Promise((r) => setTimeout(r, 100)); write(t); }, lamp: () => $('[data-obj="lamp"]').click(), lens: () => DO.lens(), open: (id) => { go(); icons.asked = true; iconsOn(true); icons.open(id); }, section: (id) => { const n = document.getElementById(id); if (n) n.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' }); return !!n; } });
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
  show.told = true; tour.t = setTimeout(hint, 3200);
  if (lean) new ResizeObserver(() => { if (gal.classList.contains('rest')) return; pin.style.setProperty('--band', band.offsetHeight + 'px'); if (tallBand()) d.size(); icons.place(true); }).observe(band);
  if (location.hash.length > 1) { // the browser makes its own jump once the page has loaded, and #live is a real address: go again after it
    const h = location.hash.slice(1); land(h, false); if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(() => scrollY < innerHeight * .5 && land(h, false), 60), { once: true }); else setTimeout(() => scrollY < innerHeight * .5 && land(h, false), 60);
  } if (lean) window.addEventListener('pagehide', () => { full(false); });
}
begin();
