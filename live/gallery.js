// The wallpaper gallery on the home page. One stage, two wallpapers, a picture for every scene.
// Links: #codesea opens the sea, #white-stag (or any scene name) opens that scene.
import { open, follow, Desk, OS, TOUCH, reduce } from './stage.js?v=235';
const G = document.querySelector('.gal'), $ = (s) => G.querySelector(s), $$ = (s) => [...G.querySelectorAll(s)];
const stage = $('#galStage'), still = $('#galStill'), hour = $('#galHour'), play = $('#galPlay'), small = innerWidth < 700;
const L = {}, now = { realm: 'high-pass', sea: 'school' }, time = { realm: 23.6, sea: 12 };
// a wide stage trims the top and bottom of a painting. These keep the dragon's head, the antlers and the hat in the picture
const LOOK = { pass: .3, stag: .4, broadside: .36, knight: .5 };
// seconds into a wave to drop in at: the shark as it swims into view, the whale just before it rises
const AT = { school: small ? 24.5 : 26, whale: 29 };
let failed = false, kind = 'realm', near = false, seen = false, desk = null, icons = false;
const pic = () => $(`.gal-strip[data-for="${kind}"] [data-scene="${now[kind]}"]`), press = (list, one) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === one)));
const kindOf = (id) => { const b = $$('.gal-pic').find((n) => n.dataset.scene === id); return b && b.closest('[data-for]').dataset.for; };

function clock(h) { hour.value = h; const m = Math.round(h * 60) % 1440, t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); $('#galClock').textContent = t; hour.setAttribute('aria-valuetext', t); }
function setHour(h) { time[kind] = h; clock(h); if (L[kind]) L[kind].hour(h); }
function sky(w) { if (L.realm) L.realm.weather(w); press($$('[data-sky]'), $(`[data-sky="${w}"]`)); }
function words() { const b = pic(); press($$(`.gal-strip[data-for="${kind}"] .gal-pic`), b); $('#galTitle').textContent = b.textContent; $('#galLine').textContent = b.dataset.line; still.src = b.dataset.still; }

// the sea changes scene behind a short fade, the paintings melt into each other
function swim(id) { const o = L.sea; o.cv.style.opacity = 0; setTimeout(() => { o.scene(id, AT[id]); if (icons) desk.tell(); o.cv.style.opacity = kind === 'sea' ? 1 : 0; }, reduce ? 0 : 280); }
function show(id) {
  now[kind] = id; words(); const b = pic(), o = L[kind];
  if (kind === 'realm') { setHour(+b.dataset.hour); sky(b.dataset.weather); if (o) o.scene(id); } else if (o && o.id !== id) swim(id);
}
function choose(k) {
  kind = k; G.dataset.kind = k; press($$('.gal-names button'), $(`.gal-names [data-kind="${k}"]`)); $$('[data-for]').forEach((n) => { n.hidden = n.dataset.for !== k; });
  words(); clock(time[k]); $('#galTip').textContent = TOUCH ? '' : k === 'realm' ? 'Move to carry a lantern. Click for a gust of wind.' : 'Sweep through the fish. Click to feed them.'; wake();
}
async function wake() {
  for (const k in L) if (L[k]) { L[k].see(seen && k === kind); L[k].cv.style.opacity = k === kind ? 1 : 0; }
  if (icons && desk && L[kind] && desk.L !== L[kind]) { if (desk.L) desk.L.icons([]); desk.L = L[kind]; desk.tell(); }
  play.hidden = failed; $('#galTip').hidden = !L[kind];
  if (!near || L[kind] !== undefined) return;
  const k = kind, c = document.createElement('canvas'); c.className = 'demo-cv'; c.setAttribute('aria-hidden', 'true'); c.style.opacity = 0; stage.append(c); L[k] = null;
  const o = await open(k, c, { box: stage, letters: k === 'sea' ? (small ? 8 : 11) : (small ? 6 : 8), scene: now[k], at: k === 'sea' ? AT[now[k]] : undefined, hour: time[k], weather: pic().dataset.weather || 'clear' });
  if (!o) { failed = true; c.remove(); wake(); return; } // no WebGL: the picture and the thumbnails still work
  if (k === 'realm' && window.CR) for (const id in LOOK) if (window.CR.scenes[id]) window.CR.scenes[id].focus[1] = LOOK[id];
  L[k] = o; follow(o, stage); o.onlost = () => { L[k] = null; failed = true; c.remove(); wake(); };
  if (o.id !== now[k]) o.scene(now[k], AT[now[k]]);
  o.hour(time[k]); wake();
}

$$('.gal-names button').forEach((b) => b.addEventListener('click', () => choose(b.dataset.kind)));
$$('.gal-pic').forEach((b) => b.addEventListener('click', () => show(b.dataset.scene)));
hour.addEventListener('input', () => setHour(+hour.value));
$$('[data-sky]').forEach((b) => b.addEventListener('click', () => sky(b.dataset.sky)));
$$('[data-call]').forEach((b) => b.addEventListener('click', () => { const o = L.sea, w = b.dataset.call; if (!o) return; if (w === 'feed') o.S.feed(); else if (w === 'shark') { now.sea = 'school'; words(); swim('school'); } else o.call(w); }));
if (reduce) $$('[data-call], [data-sky]').forEach((b) => { b.parentElement.style.display = 'none'; });

/* pretend desktop icons, and the whole screen */
function deskOn(on) {
  icons = on; if (on && !desk) desk = new Desk(stage, L[kind]);
  if (desk) { desk.box.hidden = !on; desk.on = on; if (on) { desk.L = L[kind]; desk.place(true); } else for (const k in L) if (L[k]) L[k].icons([]); }
  stage.classList.toggle('desk', on); $('#galDesk').setAttribute('aria-pressed', String(on));
}
$('#galDesk').addEventListener('click', () => deskOn(!icons));
let was = false, back = 0;
function full(on) {
  if (on === document.body.classList.contains('galfull')) return;
  if (on) { was = icons; back = scrollY; }
  document.body.classList.toggle('galfull', on); $('#galBack').hidden = !on; deskOn(on || was);
  if (on) $('#galBack').focus({ preventScroll: true });
  else { scrollTo({ top: back, behavior: 'instant' }); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('#galFull').focus({ preventScroll: true }); }
}
$('#galFull').addEventListener('click', () => { full(true); const d = document.documentElement; if (d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); });
$('#galBack').addEventListener('click', () => full(false));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) full(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') full(false); });

/* the lantern, the wind and the fish */
const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointermove', (e) => { if (L[kind]) L[kind].point(...at(e)); });
stage.addEventListener('pointerleave', () => { if (L[kind]) L[kind].leave(); });
stage.addEventListener('click', (e) => { if (e.target.closest('button') || !L[kind]) return; stage.classList.add('touched'); L[kind].point(...at(e)); L[kind].poke(...at(e)); });

/* downloads: the visitor's own system first. On a phone, a way to get it to a computer */
$$('.gal-dl').forEach((d) => {
  const { app, page, mb } = d.dataset, url = new URL('../' + page, import.meta.url).href, name = app.replace('-', ' '), file = (os) => new URL(`../download/${app}-${os}.zip`, import.meta.url).href;
  if (OS === 'mac' || OS === 'win') {
    const [a, z] = OS === 'mac' ? ['Mac', 'Windows'] : ['Windows', 'Mac'];
    d.innerHTML = `<a class="go" href="${file(a)}" download>Download free for ${a}</a><span class="also">${mb} MB. Also for <a href="${file(z)}" download>${z}</a></span>`;
  } else if (OS === 'phone') {
    d.innerHTML = `<button type="button" class="go">Send the link to my computer</button><span class="also" role="status">${name} is free and runs on Mac and Windows.</span>`;
    d.querySelector('button').addEventListener('click', async () => {
      const say = d.querySelector('.also');
      try { if (navigator.share) await navigator.share({ title: `${name}, a free live wallpaper`, url }); else { await navigator.clipboard.writeText(url); say.textContent = 'Link copied. Paste it into a message to yourself.'; } }
      catch (x) { if (x.name !== 'AbortError') say.textContent = 'Open this on your computer: ' + url.replace(/^https?:\/\//, ''); }
    });
  }
});

/* arriving with a link to one wallpaper or one scene */
function arrive() {
  const h = location.hash.slice(1), k = h === 'codesea' ? 'sea' : h === 'coderealm' ? 'realm' : h && kindOf(h); if (!k) return false;
  choose(k); if (kindOf(h)) show(h); G.scrollIntoView({ behavior: 'instant' }); return true;
}
addEventListener('hashchange', arrive);
if (!arrive()) choose('realm');
new IntersectionObserver(([e]) => { if (e.isIntersecting) near = true; seen = e.isIntersecting; wake(); }, { rootMargin: '200px 0px' }).observe(stage);
