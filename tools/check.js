/* Looks for the mistakes that are easy to make and hard to see. Changes nothing. Plain Node, nothing to install.

     node tools/check.js            check this folder
     node tools/check.js --dir DIR  check the pages of another build (a private preview, for example)

   Errors stop the show. Notes are worth a look. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const root = path.join(__dirname, '..'), at = process.argv.indexOf('--dir');
const dir = at > 0 ? path.resolve(process.argv[at + 1] || '') : root, here = dir === root;
const SITE = 'https://azokistudios.com', errors = [], notes = [];
const bad = (where, what) => errors.push(`${where}: ${what}`), note = (where, what) => notes.push(`${where}: ${what}`);
const read = (f) => fs.readFileSync(f, 'utf8'), rel = (f) => path.relative(dir, f);

/* ---------- pages ---------- */
const SKIP = new Set(['node_modules', '.git', '.netlify', '_private', 'templates', 'docs', 'tools']);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(d, e.name);
  if (SKIP.has(e.name)) return [];
  return fs.statSync(f).isDirectory() ? walk(f) : f.endsWith('.html') ? [f] : [];
});
const files = walk(dir), pages = new Map(files.map((f) => [rel(f).split(path.sep).join('/'), read(f)]));
const plain = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&mdash;/g, '\u2014').replace(/&ndash;/g, '\u2013').replace(/&nbsp;/g, ' ');
const attrs = (tag) => { const o = {}; for (const m of tag.matchAll(/\s([a-zA-Z_:][-\w:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) o[m[1].toLowerCase()] = plain(m[2] ?? m[3] ?? m[4] ?? ''); return o; };
const DASH = /[\u2013\u2014\u2015]|\s-{1,2}\s/;
const FILLER = /lorem ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|coming soon!|undefined|\[object Object\]|\{\{/i;

/* width and height of a picture, read from the file itself */
const size = (f) => {
  const b = fs.readFileSync(f);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  return null;
};

const ids = new Map([...pages].map(([p, s]) => [p, new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const seen = { title: new Map(), description: new Map() };
let links = 0, pictures = 0;

/* where an address on the site leads: the file, and the page if it is one */
const find = (page, url) => {
  let u = url.startsWith(SITE) ? url.slice(SITE.length) || '/' : url;
  if (/^(https?:|mailto:|tel:|data:|blob:|javascript:|\/\/)/.test(u)) return null;
  const [, p, h] = /^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/.exec(u);
  let f = p ? path.join(p.startsWith('/') ? dir : path.join(dir, path.dirname(page)), decodeURIComponent(p)) : path.join(dir, page);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  return { f, h, name: rel(f).split(path.sep).join('/') };
};

for (const [page, html] of pages) {
  const body = html.replace(/<!--[\s\S]*?-->/g, ''), noCode = body.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/g, ' ');
  /* what people read, and what screen readers and search engines read */
  const text = plain(noCode.replace(/<pre\b[\s\S]*?<\/pre>/g, ' ').replace(/<svg\b[\s\S]*?<\/svg>/g, ' ').replace(/<\/?(a|b|i|em|strong|span|small|u|q|br|wbr|code|time)\b[^>]*>/g, '\u0001').replace(/<[^>]+>/g, '\n')).replace(/\u0001/g, '');
  const spoken = [...noCode.matchAll(/<[a-z][^>]*>/gi)].flatMap((m) => { const a = attrs(m[0]); return [a.alt, a['aria-label'], a.title, a.placeholder, a['data-alt'], /^<meta/i.test(m[0]) && /description|title/.test(a.name || a.property || '') ? a.content : '']; }).filter(Boolean);
  for (const t of [...text.split('\n'), ...spoken]) {
    if (DASH.test(t)) bad(page, `a dash used as a pause: "${t.trim().slice(0, 90)}"`);
    if (FILLER.test(t)) bad(page, `unfinished text: "${t.trim().slice(0, 90)}"`);
  }
  const h1 = (noCode.match(/<h1\b/g) || []).length;
  if (h1 !== 1) bad(page, `${h1} h1 headings, there should be one`);
  const levels = [...noCode.matchAll(/<h([1-6])\b/g)].map((m) => +m[1]);
  levels.forEach((n, i) => { if (i && n > levels[i - 1] + 1) note(page, `a heading jumps from h${levels[i - 1]} to h${n}`); });
  if (!/<html[^>]*\slang=/.test(html)) bad(page, 'no lang on <html>');
  if (!/<main\b/.test(html)) bad(page, 'no <main>');
  const title = plain((/<title>([^<]*)/.exec(html) || [])[1] || ''), desc = attrs((/<meta name="description"[^>]*>/.exec(html) || [' '])[0]).content || '';
  if (!title) bad(page, 'no title');
  if (!desc) bad(page, 'no description');
  if (desc.length > 220) note(page, `the description is ${desc.length} characters, search results cut it near 160`);
  for (const [k, v] of Object.entries({ title, description: desc })) { if (v && seen[k].has(v)) bad(page, `same ${k} as ${seen[k].get(v)}`); seen[k].set(v, page); }
  if (page !== '404.html' && !/rel="canonical"|name="robots"/.test(html)) bad(page, 'no canonical address');
  for (const m of html.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { bad(page, 'a block of JSON does not parse: ' + e.message); } }
  const dup = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((v, i, l) => l.indexOf(v) !== i);
  if (dup.length) bad(page, `id used twice: ${[...new Set(dup)].join(', ')}`);

  for (const m of noCode.matchAll(/<([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    const tag = m[1].toLowerCase(), a = attrs(m[0]);
    const urls = [a.href, a.src, a.poster, a.action, a['data-src'], a['data-clip'], a['data-still'], tag === 'meta' && /image$/.test(a.property || a.name || '') ? a.content : '', ...(a.srcset ? a.srcset.split(',').map((s) => s.trim().split(/\s+/)[0]) : [])].filter(Boolean);
    for (const u of urls) {
      const t = find(page, u); if (!t) continue; links++;
      if (!fs.existsSync(t.f)) { bad(page, `leads to nothing: ${u}`); continue; }
      if (t.h && tag === 'a' && ids.has(t.name) && !ids.get(t.name).has(t.h) && !/^:~/.test(t.h)) bad(page, `${u} has no place called #${t.h}`);
    }
    if (tag === 'img') {
      pictures++;
      if (!('alt' in a)) bad(page, `a picture without alt text: ${a.src}`);
      if (!a.src) continue;
      const t = find(page, a.src); if (!t || !fs.existsSync(t.f)) continue;
      const s = /\.svg$/.test(t.f) ? null : size(t.f), kb = Math.round(fs.statSync(t.f).size / 1024);
      if (!a.width || !a.height) note(page, `no width and height on ${a.src}, so the page can jump while it loads`);
      else if (s && Math.abs(a.width / a.height / (s[0] / s[1]) - 1) > .02) bad(page, `${a.src} is ${s.join(' by ')}, the page says ${a.width} by ${a.height}`);
      if (kb > 700) note(page, `${a.src} is ${kb} KB`);
    }
    if (tag === 'button' && !a.type) note(page, 'a button without a type');
    if (tag === 'a' && a.target === '_blank' && !/noopener/.test(a.rel || '')) note(page, `a new tab without noopener: ${a.href}`);
  }
  for (const m of noCode.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const a = attrs(m[0].slice(0, m[0].indexOf('>') + 1));
    if (!a['aria-label'] && a['aria-hidden'] !== 'true' && !a.title && !m[2].replace(/<[^>]+>/g, '').trim() && !/alt="[^"]+"/.test(m[2])) bad(page, `a ${m[1]} with no name: ${m[0].slice(0, 80)}`);
  }
}

/* ---------- what every stylesheet asks for ---------- */
const css = (d) => (fs.existsSync(d) ? fs.readdirSync(d).flatMap((n) => { const f = path.join(d, n); return fs.statSync(f).isDirectory() ? css(f) : n.endsWith('.css') ? [f] : []; }) : []);
for (const f of css(path.join(dir, 'css'))) for (const m of read(f).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
  if (/^(data:|https?:|#)/.test(m[1])) continue;
  const t = m[1].split(/[?#]/)[0], p = t.startsWith('/') ? path.join(dir, t) : path.join(path.dirname(f), t);
  if (!fs.existsSync(p)) bad(rel(f), `asks for a file that is not there: ${m[1]}`);
}

/* ---------- the words file ---------- */
const load = (f) => { const box = { window: {}, String }; vm.runInNewContext(read(path.join(root, f)), box); return box.window; };
const A = load('js/works.js').AZOKI, known = new Set();
for (const w of A.works) {
  const who = `js/works.js, ${w.id || w.title || 'a project'}`;
  for (const k of ['id', 'title', 'kind', 'line', 'stage']) if (!w[k]) bad(who, `needs "${k}"`);
  if (!/^[a-z0-9-]+$/.test(w.id || '')) bad(who, 'the id becomes the address, so use small letters, numbers and hyphens');
  if (known.has(w.id)) bad(who, 'this id is used twice'); known.add(w.id);
  if (!['out', 'bench'].includes(w.stage)) bad(who, `stage is "${w.stage}", it should be "out" or "bench"`);
  if (w.accent && !/^#[0-9a-f]{6}$/i.test(w.accent)) bad(who, 'accent should be a colour like #3a6bb0');
  for (const p of [w.cover, ...(w.stills || []), ...(w.media || []), ...(w.compare ? [w.compare] : [])].filter(Boolean)) {
    for (const s of [p.src, p.poster]) if (s && !/^https?:/.test(s) && !fs.existsSync(path.join(root, s))) bad(who, `${s} is not there`);
    if (p.src && !p.alt && !p.a) bad(who, `${p.src} needs an alt, a sentence for people who cannot see it`);
  }
}

/* ---------- code shown on the pages has to match the real file ---------- */
const squash = (s) => s.replace(/\s+/g, ''), beside = [path.join(root, '..'), path.join(root, '..', 'braydon2622')];
let excerpts = 0;
for (const w of A.works) {
  const c = w.case && w.case.code; if (!c || !c.text) continue;
  const who = `js/works.js, ${w.id}, the code`, name = (c.file || '').split(',')[0].trim(), span = /lines? (\d+)(?: to (\d+))?/.exec(c.file || '');
  let f = path.join(root, name);
  const repo = /github\.com\/[^/]+\/([^/]+)\/blob\//.exec(c.url || '');
  if (repo) { const d = beside.map((b) => path.join(b, repo[1])).find((b) => fs.existsSync(b)); if (!d) { note(who, `could not compare, ${repo[1]} is not next to this repo`); continue; } f = path.join(d, name); }
  if (!fs.existsSync(f)) { bad(who, `${name} is not there`); continue; }
  const src = read(f); excerpts++;
  if (span) {
    const real = src.split('\n').slice(span[1] - 1, +(span[2] || span[1])).map((l) => l.trimEnd()).join('\n');
    if (squash(real) !== squash(c.text)) bad(who, `is not what ${name} says at ${span[0]}`);
  } else {                                                                 // squeezed by a tool: compare piece by piece, without spaces and semicolons
    const bare = (t) => squash(t).replace(/;/g, ''), whole = bare(src);
    if (c.text.split(/\n\s*\n/).some((t) => !whole.includes(bare(t)))) bad(who, `is not in ${name}`);
  }
}

/* ---------- names that are not public yet ---------- */
if (here) {
  const list = cp.spawnSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' });
  const tracked = (list.stdout || '').split('\0').filter(Boolean);
  if (tracked.some((f) => /\.private\.js$/.test(f))) bad('git', 'a private file is not ignored');
  if (fs.existsSync(path.join(root, 'js/works.private.js'))) {
    const w = load('js/works.private.js'), all = [].concat((w.AZOKI_PRIVATE && w.AZOKI_PRIVATE.works) || w.AZOKI_PRIVATE || []);
    const names = all.flatMap((p) => [p.title, p.id]).filter((n) => n && n.length > 5).map((n) => new RegExp(`(?<![\\w-])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`));
    for (const f of tracked) {
      const full = path.join(root, f);
      names.forEach((n) => { if (n.test(f)) bad('git', 'a file is named after a private project'); });
      if (!fs.existsSync(full) || !/\.(html|js|mjs|css|md|json|xml|svg|txt|toml|yml)$|^[^.]+$/.test(f)) continue;
      const s = read(full);
      names.forEach((n) => { const m = n.exec(s); if (m) bad(`${f}:${s.slice(0, m.index).split('\n').length}`, 'a private project is named here'); });
    }
  } else notes.push('js/works.private.js is not on this computer, so private names were not looked for');

  /* ---------- are the pages newer than the words? ---------- */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'azoki-check-'));
  const b = cp.spawnSync(process.execPath, [path.join(__dirname, 'build.js'), '--out', tmp], { encoding: 'utf8' });
  if (b.status) bad('tools/build.js', (b.stderr || 'failed').trim().split('\n')[0]);
  else {
    if (b.stderr.trim()) note('tools/build.js', b.stderr.trim());
    const made = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isSymbolicLink() ? [] : e.isDirectory() ? made(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of made(tmp)) { const r = path.relative(tmp, f), mine = path.join(root, r); if (!fs.existsSync(mine)) bad(r, 'has not been built. Run: node tools/build.js'); else if (!read(mine) || read(mine) !== read(f)) bad(r, 'is out of date. Run: node tools/build.js'); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

for (const n of notes) console.log('note   ' + n);
for (const e of errors) console.log('ERROR  ' + e);
console.log(`${pages.size} pages, ${links} links and files, ${pictures} pictures, ${excerpts} code excerpts. ${errors.length ? errors.length + ' to fix.' : 'All good.'}`);
process.exitCode = errors.length ? 1 : 0;
