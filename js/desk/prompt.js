// The keyboard on the desk. Press it and a small prompt opens. ><> is the fish that carries the message.
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const SAY = { reef: 'Pick up an icon. Its island comes along.', sea: 'Sweep through the fish. Click the water to feed them.', realm: 'Your cursor is a lantern. Click for a gust of wind.' };
const HOURS = { noon: 12, midnight: 0, night: 23, day: 12, morning: 7, dawn: 6, sunset: 18.2, dusk: 19 };

export function prompt(o) {
  const box = make('form', 'talk'), row = make('div', 'talk-row'), fish = make('b', 'talk-fish', '><>'), input = make('input'), out = make('div', 'talk-out'), shut = make('button', 'talk-x', 'Close'); box.hidden = true; let from = null; const past = []; let pi = 0;
  fish.setAttribute('aria-hidden', 'true'); Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: 'help', maxLength: 60, enterKeyHint: 'go' }); input.setAttribute('aria-label', 'Type a command, for example help'); input.setAttribute('autocapitalize', 'off'); out.setAttribute('role', 'status'); shut.type = 'button';
  row.append(fish, input, shut); box.append(out, row); o.host.append(box);
  const tell = (text, list) => { out.replaceChildren(); if (text) out.append(make('p', '', text)); if (list) { const d = make('div', 'talk-list'); for (const c of list) { const b = make('button', '', c); b.type = 'button'; b.addEventListener('click', () => run(c)); d.append(b); } out.append(d); } };
  const t = { get open() { return !box.hidden; }, show(on, by) { if (on === !box.hidden) return; box.hidden = !on; document.querySelectorAll('[data-do="prompt"]').forEach((b) => b.setAttribute('aria-expanded', String(on))); if (on) { from = by || null; help(); input.focus({ preventScroll: true }); } else if (from) from.focus({ preventScroll: true }); } };
  const help = () => tell('Try one of these.', ['reef', 'sea', 'realm', 'feed', 'storm', 'hour 6', 'write hello', 'lamp', 'work', 'hire', 'shop']);
  const go = (url, say) => { tell(say); setTimeout(() => { location.href = url; }, 350); };
  function run(line) {
    const q = line.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^\//, ''), [c, ...rest] = q.split(' '), a = rest.join(' '); input.value = ''; if (!q) return; past.push(line); pi = past.length; fish.classList.remove('dart'); void fish.offsetWidth; fish.classList.add('dart');
    const scene = (w) => w && Object.values(o.scenes).flat().find((s) => s.id === w.replace(/ /g, '-') || s.title.toLowerCase() === w || s.title.toLowerCase().replace(/^the /, '') === w || s.id.split('-').includes(w)), wall = (k, id, say) => { o.show(k, id); o.go(); tell(say || SAY[k]); };
    if (['help', '?', 'man', 'ls'].includes(c)) return help();
    if (['reef', 'sea', 'realm'].includes(c)) { const s = a && scene(a); return wall(c, s && s.kind === c ? s.id : undefined); }
    if (['feed', 'fish'].includes(c)) { o.go(); if (o.kind === 'realm') { o.call('feed'); return tell('Nothing up here eats. Have some wind.'); } return tell(o.call('feed') ? 'Fed.' : 'They are still waking up. Try again in a moment.'); }
    if (['gust', 'wind'].includes(c)) { if (o.kind !== 'realm') return tell('No wind down here. Try realm first.'); o.go(); o.call('feed'); return tell('Whoosh.'); }
    if (['storm', 'rain', 'clear'].includes(c)) { o.go(); if (o.kind === 'sea') return tell('You are already under water. Try reef or realm.'); o.weather(c); return tell(c === 'clear' ? 'The sky opens.' : o.kind === 'reef' ? 'Hold on to your icons.' : c === 'rain' ? 'There it is.' : 'Wait for the lightning.'); }
    if (['shark', 'whale', 'dolphin', 'dolphins', 'manta', 'turtle', 'boat', 'cargo', 'gull'].includes(c)) { if (o.kind === 'realm' || c === 'whale' && o.kind === 'sea') return c === 'whale' || c === 'shark' ? wall('sea', c === 'whale' ? 'whale' : 'school', 'Here it comes.') : wall('reef', undefined, 'Wrong world for that. Here is the lagoon, ask again.'); o.go(); const n = o.kind === 'reef' ? { shark: 'hammer', dolphins: 'dolphin', boat: 'cargo' }[c] || c : { dolphin: 'dolphins' }[c] || c; if (o.kind === 'sea' && !['shark', 'dolphins'].includes(n)) return tell('Not in this sea. Try shark or dolphins.'); return tell(o.call(n) ? 'On its way.' : 'Still waking up. Try again in a moment.'); }
    const h = c === 'hour' || c === 'time' ? HOURS[a] ?? parseFloat(a) : c in HOURS && !a ? HOURS[c] : undefined; if (h !== undefined) { if (isNaN(h)) return tell('A number from 0 to 24, like hour 6.'); const v = Math.max(0, Math.min(23.9, h)); o.go(); o.hour(v); return tell(`It is ${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round(v % 1 * 60)).padStart(2, '0')} in there now.`); }
    if (c === 'write' || c === 'sky') { if (!a) return tell('Write what? Try write hello.'); o.write(line.trim().replace(/^\S+\s+/, '').slice(0, 12)); return tell('Look up.'); }
    if (c === 'lamp' || c === 'light') { o.lamp(); return tell('Click.'); } if (c === 'lens') { if (o.kind !== 'realm') return tell('The lens reads Code Realm. Try realm first.'); o.go(); setTimeout(o.lens, 900); return tell('Every colour is a letter.'); }
    if (['work', 'projects', 'bench'].includes(c)) { if (!o.section(c === 'projects' ? 'work' : c)) return go('/#work', 'This way.'); return tell('This way.'); }
    if (['hire', 'contact', 'email'].includes(c)) return go('/hire/', 'Thank you. This way.'); if (['resume', 'cv'].includes(c)) return go(o.resume, /\.pdf$/.test(o.resume) ? 'Fetching the PDF.' : 'It is this page. You can print it, too.');
    if (['shop', 'market', 'figure', 'poster'].includes(c)) return go({ figure: 'https://azokimarket.com/product.html?id=tangerine-figure', poster: 'https://azokimarket.com/product.html?id=scream-print' }[c] || 'https://azokimarket.com/', 'Off to the market.');
    if (['exit', 'quit', 'close', 'q'].includes(c)) return t.show(false); if (c === 'sudo') return tell('You are already in charge here.'); if (['hi', 'hello', 'hey'].includes(c)) return tell('Hello.');
    const w = (c === 'open' ? a : q), p = w && o.projects.find((x) => x.id === w || x.title.toLowerCase() === w || x.id.replace(/-/g, '') === w.replace(/[ -]/g, '')); if (p) { o.open(p.id); return tell(p.line); } const s = scene(q); if (s) return wall(s.kind, s.id, s.line);
    tell(`I do not know "${q.slice(0, 24)}".`, ['help']);
  }
  box.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); }); shut.addEventListener('click', () => t.show(false));
  input.addEventListener('keydown', (e) => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); pi = Math.max(0, Math.min(past.length, pi + (e.key === 'ArrowUp' ? -1 : 1))); input.value = past[pi] || ''; });
  return t;
}
