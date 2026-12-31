/* Writes the whole site from js/works.js and the files in templates/. Plain Node, nothing to install.

     node tools/build.js                          write every page here
     node tools/build.js --private --out DIR      a complete private copy in DIR, with js/works.private.js added
     node tools/build.js --out DIR                the public site in DIR
     add --copy to copy the pictures and downloads into DIR instead of linking to them

   Templates are ordinary HTML with a few marks:
     {{name}}                 a value, made safe for HTML. Dots reach inside: {{realm.title}}
     {{{name}}}               HTML the build made, put in as it is
     {{> home/hero.html}}     another file from templates/
     {{#name}} ... {{/name}}  keep this part only if name has something in it. A list repeats it, once per item
     {{^name}} ... {{/name}}  keep this part only if name is empty
   Inside a list {{.}} is the item itself, {{0}} its first part, {{_i}} its place (0, 1, 2),
   and {{#_first}} and {{#_last}} mark the ends. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), T = path.join(root, 'templates');
const SITE = 'https://azokistudios.com';
const NOTE = '<!-- Made by tools/build.js from js/works.js and templates/. Edit those, then run: node tools/build.js -->';

/* ---------- options ---------- */
const args = process.argv.slice(2), has = (f) => args.includes(f);
const secret = has('--private'), copy = has('--copy');
const out = has('--out') ? path.resolve(args[args.indexOf('--out') + 1] || '') : root;
const inside = !path.relative(root, out).startsWith('..');
if (secret && inside && path.relative(root, out).split(path.sep)[0] !== '_private') {
  console.error('A private build needs its own folder outside this repo, or /_private:\n  node tools/build.js --private --out _private');
  process.exit(1);
}

/* ---------- the words ---------- */
function load(file) {
  const box = { window: {}, String };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), box, { filename: file });
  return box.window;
}
const A = load('js/works.js').AZOKI;
if (secret) {
  const f = 'js/works.private.js';
  if (!fs.existsSync(path.join(root, f))) { console.error(`${f} is not on this computer.`); process.exit(1); }
  const w = load(f), more = w.AZOKI_PRIVATE || w.AZOKI || [];
  A.works.push(...(Array.isArray(more) ? more : more.works || []));
}
/* a link on hold stays off the site until somebody deletes the hold in js/works.js */
for (const [who, l] of [['person', A.person.links], ...A.works.map((p) => [p.id, p.links])]) for (const k in l || {}) if (l[k] && l[k].hold) { console.log(`On hold: ${who}.links.${k}, because ${l[k].hold}.`); delete l[k]; }
const drawings = require('../templates/drawings.js');

/* ---------- small helpers ---------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const list = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);
const paras = (v) => list(v).map((t) => `<p>${esc(t)}</p>`).join('\n');
/* whole sentences only, as many as fit. One very long sentence is cut at a word */
const clip = (s, n) => { if (s.length <= n) return s; const e = Math.max(...['. ', '? ', '! '].map((x) => s.lastIndexOf(x, n - 1))); return e > 40 ? s.slice(0, e + 1) : s.slice(0, s.lastIndexOf(' ', n - 3)).replace(/[,.;:]$/, '') + '...'; };
const abs = (u) => (/^(https?:|mailto:|\/|#)/.test(u) ? u : '/' + u);
const off = (u) => /^https?:/.test(u);
const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const count = (n) => words[n] || String(n);
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (d) => { const m = /^(\d{4})-(\d\d)/.exec(d || ''); return m ? `${months[m[2] - 1]} ${m[1]}` : ''; };
const link = (v, label) => (!v ? null : typeof v === 'string' ? { label, url: v } : { label, ...v });

/* the real size of a jpg, png or webp, so nobody has to type it */
const sizes = {};
function size(src) {
  if (sizes[src]) return sizes[src];
  const f = path.join(root, src.replace(/^\//, ''));
  if (!fs.existsSync(f)) return (sizes[src] = null);
  const b = fs.readFileSync(f); let r = null;
  if (b.readUInt32BE(0) === 0x89504e47) r = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  else if (b.readUInt16BE(0) === 0xffd8) {
    for (let i = 2; i < b.length;) {
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { r = { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }; break; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  } else if (b.toString('latin1', 0, 4) === 'RIFF') {
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') r = { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    else if (k === 'VP8 ') r = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    else if (k === 'VP8L') { const n = b.readUInt32LE(21); r = { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  }
  return (sizes[src] = r);
}

/* a lighter copy of a clip for phones: the same name with -small on the end */
const lite = (src) => { const s = src && src.replace(/\.mp4$/, '-small.mp4'); return s !== src && exists(s) ? abs(s) : ''; };
/* An <img> with its real size. If assets/small/ holds a smaller copy, phones get that one:
   60vw is told on purpose, so a sharp phone screen settles for the 880 pixel copy and does not fetch the full one. */
const exists = (src) => fs.existsSync(path.join(root, src.replace(/^\//, '')));
const small = (src) => { const s = 'assets/small/' + src.replace(/^\/?(assets\/)?/, '').replace(/\//g, '-').replace(/\.\w+$/, '.webp'); return exists(s) && size(s) ? s : null; };
function img(p, o = {}) {
  if (!p || !p.src) return '';
  const s = size(p.src) || { w: p.w, h: p.h }, sm = !p.pixel && small(p.src);
  return `<img src="${esc(abs(p.src))}"` +
    (sm ? ` srcset="/${esc(sm)} ${size(sm).w}w, ${esc(abs(p.src))} ${s.w}w" sizes="(max-width: 700px) 60vw, ${o.sizes || '100vw'}"` : '') +
    ` alt="${esc(o.alt != null ? o.alt : p.alt || '')}"` + (s.w ? ` width="${s.w}" height="${s.h}"` : '') +
    ` class="${[o.cls, p.pixel ? 'pixel' : ''].filter(Boolean).join(' ')}"`.replace(' class=""', '') +
    (o.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"') + '>';
}

/* ---------- templates ---------- */
const files = {};
const read = (n) => files[n] != null ? files[n] : !fs.existsSync(path.join(T, n)) ? (console.warn(`templates/${n} is missing`), files[n] = '') : (files[n] = fs.readFileSync(path.join(T, n), 'utf8').replace(/\{\{>\s*([\w./-]+)\s*\}\}/g, (_, f) => read(f).trimEnd()));
const get = (ctx, k) => {
  if (k === '.') return ctx[ctx.length - 1];
  const [a, ...rest] = k.split('.');
  for (let i = ctx.length - 1; i >= 0; i--) if (ctx[i] != null && typeof ctx[i] === 'object' && a in ctx[i]) return rest.reduce((o, p) => (o == null ? o : o[p]), ctx[i][a]);
  return undefined;
};
const empty = (v) => v == null || v === false || v === '' || (Array.isArray(v) && !v.length);
function fill(tpl, ctx, name) {
  return tpl.replace(/[ \t]*\{\{([#^])([\w.]+)\}\}\n?([\s\S]*?)\{\{\/\2\}\}(?:[ \t]*\n)?/g, (_, kind, k, body) => {
    const v = get(ctx, k);
    if (kind === '^') return empty(v) ? fill(body, ctx, name) : '';
    if (empty(v)) return '';
    if (Array.isArray(v)) return v.map((x, i) => fill(body, [...ctx, { _i: i, _first: i === 0, _last: i === v.length - 1 }, x], name)).join('');
    return fill(body, typeof v === 'object' ? [...ctx, v] : ctx, name);
  }).replace(/\{\{\{\s*([\w.]+)\s*\}\}\}|\{\{\s*([\w.]+)\s*\}\}/g, (all, raw, safe) => {
    const v = get(ctx, raw || safe);
    if (v === undefined) throw new Error(`templates/${name} asks for ${all}, and there is nothing by that name`);
    return raw ? (v == null ? '' : String(v)) : esc(v);
  });
}
const render = (name, ...ctx) => fill(read(name), ctx, name);

/* ---------- the projects, with the parts worked out from the parts given ---------- */
const all = A.works;
for (const p of all) {
  for (const k of ['id', 'title', 'kind', 'line', 'stage']) if (!p[k]) throw new Error(`js/works.js: "${p.id || p.title || '?'}" has no ${k}`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(p.id)) throw new Error(`js/works.js: the id "${p.id}" needs small letters, numbers and hyphens only`);
}
if (new Set(all.map((p) => p.id)).size !== all.length) throw new Error('js/works.js: two projects have the same id');
const order = [...all].sort((a, b) => (a.stage === 'bench') - (b.stage === 'bench') || (a.feature || 99) - (b.feature || 99));

/* a project without a colour gets one from its name, so it is always the same */
const hue = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function hsl(h, s, l) { const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }

for (const p of all) {
  const L = p.links || {}, D = list(p.downloads);
  p.out = p.stage !== 'bench';
  p.accent = p.accent || hsl(hue(p.id), .45, .72);
  p.url = `/${p.id}/`;
  p.hasPage = !!(p.out || p.landing || p.case || p.cover || list(p.lead).length || L.demo || p.embed);   // on the bench with nothing to show yet: a line on the home page, no page of its own
  p.madeUrl = p.case ? (p.landing ? `/${p.id}/making/` : `/${p.id}/#made`) : '';
  p.live = p.live || null;
  p.media = list(p.media); p.stills = list(p.stills); p.stats = list(p.stats); p.groups = list(p.groups); p.notes = list(p.notes);
  p.platform = list(p.platform);
  p.made = !p.cover;                                                       // no picture yet: the build letters one
  if (p.made) p.cover = { src: `${p.id}/cover.svg`, w: 1600, h: 900, alt: `${p.title}, in letters made of letters` };
  const embed = p.embed && p.embed.url, demo = link(L.demo, 'Play with the demo'), product = link(L.product, 'See it');
  p.runLink = p.landing && p.live ? { label: 'Run it', url: p.url } : embed ? { label: 'Run it', url: product && off(product.url) ? product.url : `${p.url}#run` } : demo ? { label: 'Run it', url: demo.url } : product && product.url !== p.url && off(product.url) ? { label: 'Run it', url: product.url } : null;
  p.seeLink = p.runLink ? null : { label: p.landing ? 'See it running' : 'See it', url: p.url };
  const g = link(L.get, 'Get it');
  p.getLink = D.length || (g && p.landing) ? { label: 'Get it', url: g ? abs(g.url) : `${p.url}#get` } : g ? { label: 'Get it', url: abs(g.url) } : null;
  p.statusLine = p.status || (p.out ? 'Out now' : 'On the bench');
  p.leads = list(p.lead);
}
const outs = order.filter((p) => p.out), benches = [...order.filter((p) => !p.out), ...outs.filter((p) => p.bench)];
const by = (id) => all.find((p) => p.id === id);

/* ---------- lettering for a project that has no picture yet: big letters built from small ones ---------- */
const FONT = { a: '01110 10001 10001 11111 10001 10001 10001', b: '11110 10001 10001 11110 10001 10001 11110', c: '01111 10000 10000 10000 10000 10000 01111', d: '11110 10001 10001 10001 10001 10001 11110', e: '11111 10000 10000 11110 10000 10000 11111', f: '11111 10000 10000 11110 10000 10000 10000', g: '01111 10000 10000 10011 10001 10001 01111', h: '10001 10001 10001 11111 10001 10001 10001', i: '11111 00100 00100 00100 00100 00100 11111', j: '00111 00010 00010 00010 00010 10010 01100', k: '10001 10010 10100 11000 10100 10010 10001', l: '10000 10000 10000 10000 10000 10000 11111', m: '10001 11011 10101 10101 10001 10001 10001', n: '10001 11001 10101 10101 10011 10001 10001', o: '01110 10001 10001 10001 10001 10001 01110', p: '11110 10001 10001 11110 10000 10000 10000', q: '01110 10001 10001 10001 10101 10010 01101', r: '11110 10001 10001 11110 10100 10010 10001', s: '01111 10000 10000 01110 00001 00001 11110', t: '11111 00100 00100 00100 00100 00100 00100', u: '10001 10001 10001 10001 10001 10001 01110', v: '10001 10001 10001 10001 10001 01010 00100', w: '10001 10001 10001 10101 10101 11011 10001', x: '10001 10001 01010 00100 01010 10001 10001', y: '10001 10001 01010 00100 00100 00100 00100', z: '11111 00001 00010 00100 01000 10000 11111', 0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '10010 10010 10010 11111 00010 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110' };
const MARKS = ['M-6-8L6 0L-6 8', 'M6-8L-6 0L6 8', 'M-3-9L-5 9M5-9L3 9M-8-3H8M-8 4H8', 'M-6 8L6-8', 'M-7-3H7M-7 4H7', 'M0-8V8M-7 0H7', 'M-6-7L6 7M6-7L-6 7', 'M-6-8V8H6'];
function lettering(p) {
  const ws = p.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean), rows = [];
  for (const w of ws) { const l = rows[rows.length - 1]; if (l && (l + ' ' + w).length <= 9) rows[rows.length - 1] = l + ' ' + w; else rows.push(w); }
  const cols = Math.max(...rows.map((r) => r.length * 6 - 1), 11), lines = rows.length * 9 - 2;
  const u = Math.min(1240 / cols, 560 / (lines * 1.3), 40), x0 = (1600 - cols * u) / 2, y0 = (900 - lines * u * 1.3) / 2;
  let seed = hue(p.id) + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let dust = '', ink = '';
  for (let i = 0; i < 210; i++) { const k = MARKS[(rnd() * MARKS.length) | 0]; dust += `<path transform="translate(${(rnd() * 1600).toFixed(0)} ${(rnd() * 900).toFixed(0)}) scale(.62)" d="${k}" opacity="${(.1 + rnd() * .22).toFixed(2)}"/>`; }
  rows.forEach((r, j) => [...r].forEach((c, i) => (FONT[c] || '').split(' ').forEach((bits, y) => [...bits].forEach((b, x) => {
    if (b !== '1') return;
    const k = MARKS[(rnd() * MARKS.length) | 0];
    ink += `<path transform="translate(${(x0 + (i * 6 + x + .5) * u).toFixed(1)} ${(y0 + (j * 9 + y + .5) * u * 1.3).toFixed(1)}) scale(${(u / 21).toFixed(2)})" d="${k}" opacity="${(.72 + rnd() * .28).toFixed(2)}"/>`;
  }))));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs><radialGradient id="g" cx=".5" cy=".46" r=".72"><stop offset="0" stop-color="${p.accent}" stop-opacity=".34"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient></defs><path fill="#0a0809" d="M0 0h1600v900H0z"/><path fill="url(#g)" d="M0 0h1600v900H0z"/><g fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${dust}</g><g fill="none" stroke="#fff3e6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${ink}</g></svg>\n`;
}

/* ---------- moving pictures ----------
   One picture in the page, the clip itself only when it is near. Several clips get small buttons under them. */
function clips(items, o = {}) {
  items = items.filter(Boolean);
  if (!items.length) return '';
  const a = items[0], still = (m) => ({ src: m.poster || m.src, w: m.w, h: m.h, alt: m.alt, pixel: m.pixel });
  const s = size(still(a).src) || a;
  const pick = items.length < 2 ? '' : `<div class="clip-pick" role="group" aria-label="${esc(o.label || 'Choose a clip')}">` +
    items.map((m, i) => `<button type="button" aria-pressed="${i === 0}" data-still="${esc(abs(still(m).src))}" data-alt="${esc(m.alt)}"${m.poster ? ` data-clip="${esc(abs(m.src))}"${lite(m.src) ? ` data-lite="${esc(lite(m.src))}"` : ''}` : ''}>${esc(m.caption || `Clip ${i + 1}`)}</button>`).join('') + '</div>';
  return `<div class="clip${a.pixel ? ' is-pixel' : ''}" data-clip="${a.poster ? esc(abs(a.src)) : ''}"${a.poster && lite(a.src) ? ` data-lite="${esc(lite(a.src))}"` : ''}${items.length > 1 && !a.poster ? ' data-turn' : ''}>` +
    `<div class="clip-screen" style="aspect-ratio:${s.w}/${s.h}">${img(still(a), { sizes: o.sizes, eager: o.eager })}</div>${pick}</div>`;
}
/* what stands for a project on the home page: the clip its hero does not already show, or its hours of the day */
function moving(p) {
  if (p.media.length) return p.live && p.media.length > 1 ? [...p.media.slice(1), p.media[0]] : p.media;
  if (p.live) return p.live.scenes.filter((s) => s.still).map((s) => ({ src: s.still, alt: s.line, caption: s.title }));
  return [];
}

/* ---------- code, as printed in the book ---------- */
const KEY = { glsl: /^(void|float|int|vec[234]|ivec[234]|bool|for|if|else|return|break|continue|const|in|out|uniform|precision|highp)$/, js: /^(let|const|var|function|return|if|else|for|while|new|async|await|import|export|this)$/, swift: /^(public|static|func|let|var|guard|else|return|nil|for|in|where|if|break|struct|self)$/ };
function code(c) {
  const key = KEY[c.lang] || KEY.js, first = +(/lines? (\d+)/.exec(c.file || '') || [])[1] || 1;
  const rows = c.text.replace(/\s+$/, '').split('\n');
  return rows.map((r, i) => `<span class="ln"><i aria-hidden="true">${first + i}</i>${r.replace(/(\/\/.*$)|("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)|(\d+\.?\d*|\.\d+)|([^\w"/]+|\/)/g, (m, com, str, word, num) => (com ? `<em>${esc(com)}</em>` : str ? `<q>${esc(str)}</q>` : word ? (key.test(word) ? `<b>${word}</b>` : word) : num ? `<u>${num}</u>` : esc(m)))}\n</span>`).join('');
}

/* ---------- a case study ---------- */
function story(p) {
  const c = p.case || {}, hd = c.hard || {}, f = c.figure, also = c.also;
  const facts = [
    ['Role', c.role], ['Made with', list(c.tools).join(', ')], ['Status', c.status || p.statusLine],
    ['Runs on', p.platform.join('. ')], ['First out', month(p.date)], ['Version', p.version], ['Price', p.price]
  ].filter((x) => x[1]).map(([k, v]) => ({ k, v }));
  const still = f && (typeof f.still === 'string' ? { src: f.still, alt: '' } : f.still);
  const own = f && exists(`assets/figures/${f.id}.jpg`) ? { src: `assets/figures/${f.id}.jpg`, alt: `A still of the working figure for ${p.title}` } : still && { ...still, alt: p.cover.src === still.src ? p.cover.alt : `A still from ${p.title}` };
  return {
    ...p, c, facts, h: p.landing ? 2 : 3, h2: p.landing ? 3 : 4, storyHead: c.title || p.title, storyTitle: p.landing ? '' : c.title || `How I made ${p.title}`, storyId: p.landing ? 'title' : 'story',
    hasAbout: !!(p.leads.length || p.stats.length), hasLead: !!p.leads.length, hasStats: !!p.stats.length, proofs: !!list(c.proof).length,
    result: c.result || '', problem: paras(c.problem), broke: paras(hd.broke), fix: paras(hd.fix), hardTitle: hd.title || '', hardProof: hd.proof || '',
    hard: !!(hd.title || hd.broke || hd.fix), brokeName: list(hd.labels)[0] || 'What broke', fixName: list(hd.labels)[1] || 'What fixed it',
    figure: f && f.id ? { id: f.id, act: f.do || '', still: img(own, { sizes: '(min-width: 1300px) 1160px, 92vw' }) } : null,
    compare: c.compare ? { ...c.compare, a: img({ ...c.compare.before, alt: `${c.compare.before.label}. ${c.compare.alt}` }, { sizes: '(min-width: 1300px) 1160px, 92vw' }), b: img({ ...c.compare.after, alt: `${c.compare.after.label}. ${c.compare.alt}` }, { sizes: '(min-width: 1300px) 1160px, 92vw' }), la: c.compare.before.label, lb: c.compare.after.label } : null,
    steps: list(c.steps).map(([label, text], i, l) => ({ label, text, art: drawings(label, i, text), last: i === l.length - 1 })), stepCount: list(c.steps).length,
    code: c.code ? { ...c.code, html: code(c.code), src: c.code.url ? abs(c.code.url) : '', note: c.code.note || '', title: c.code.title || 'The code', file: c.code.file || '' } : null,
    also: also ? { title: also.title, text: paras(also.text) } : null, cut: paras(c.cut), proof: list(c.proof), ai: c.ai || '', next: c.next || '',
    aside: !!(also || c.cut), end: !!(c.ai || c.next || list(c.proof).length)
  };
}

/* ---------- shared bits of every page ---------- */
const P = A.person, links = P.links, person = {
  '@type': 'Person', '@id': SITE + '/#braydon', name: P.name, jobTitle: P.role, url: SITE + '/hire/', image: SITE + '/' + P.photo.src, email: 'mailto:' + P.email,
  address: { '@type': 'PostalAddress', addressLocality: P.place, addressRegion: 'MI', addressCountry: 'US' },
  sameAs: [links.linkedin, links.github, links.portfolio, links.itch].filter(Boolean).map((l) => l.url)
};
const studio = { '@type': 'Organization', '@id': SITE + '/#studio', name: A.studio.name, url: SITE + '/', logo: SITE + '/assets/touch-icon.png', founder: { '@id': person['@id'] } };
const graph = (...g) => `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': g })}</script>`;
const crumbs = (...c) => ({ '@type': 'BreadcrumbList', itemListElement: [['Azoki Studios', '/'], ...c].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });
const share = (id) => (exists(`assets/share-${id}.jpg`) ? `/assets/share-${id}.jpg` : '/assets/share-home.jpg');
const base = { site: SITE, person: P, studio: A.studio, hire: A.hire, shop: A.shop, signupTo: A.signupTo, year: new Date(Math.max(...all.map((p) => Date.parse(p.updated || p.date || '2026-01-01')))).getUTCFullYear() };

const pages = [];
function page(url, o) {
  const main = render(o.template, base, o);
  const head = { ...base, robots: secret ? 'noindex, nofollow' : '', head: '', ld: '', cls: '', accent: '#a9b6ea', type: 'website', ogTitle: o.title, image: SITE + (o.share || '/assets/share-home.jpg'), url: SITE + url, here: '', atHire: o.here === '/hire/', scripts: '', ...o, main };
  pages.push({ url, html: render('base.html', head).replace('<!doctype html>', '<!doctype html>\n' + NOTE), list: !o.robots });
}
/* the same project as a door to walk through next */
const after = (p) => { const l = order.filter((x) => x.hasPage && (x.out || !p.out)), i = l.indexOf(p); return l[(i + 1) % l.length]; };
const nextUp = (p) => { const n = after(p); return { title: n.title, made: n.made, line: n.line, url: n.landing && p.case && n.case ? n.madeUrl : n.url, accent: n.accent, pic: img(n.media[0] ? { src: n.media[0].poster, alt: '' } : { ...n.cover, alt: '' }, { sizes: '100vw' }) }; };

/* what js/desk puts on the monitor of a project page */
const room = (p) => {
  const m = p.media.find((x) => x.poster), sc = p.live && (p.live.scenes.find((s) => s.id === p.live.first) || p.live.scenes[0]);
  const pic = sc && sc.still ? { ...p.cover, src: sc.still } : m ? { ...m, src: m.poster } : p.cover;
  const odd = !p.live && pic.w / pic.h > 1.9 ? { fit: 'contain' } : {}, pixel = pic.pixel ? { pixel: true } : {};
  const screen = p.live ? { live: { engine: p.live.engine, scene: p.live.first, ...(sc && sc.hour != null ? { hour: sc.hour } : {}), ...(sc && sc.weather ? { weather: sc.weather } : {}) }, still: abs(pic.src) }
    : m ? { video: abs(m.src), poster: abs(m.poster), ...pixel } : { image: abs(pic.src), ...pixel, ...odd };
  const tiny = !pixel.pixel && small(pic.src), slim = tiny || (m && !p.live && lite(m.src)) ? { ...(tiny ? { still: abs(tiny) } : {}), ...(m && !p.live && lite(m.src) ? { video: lite(m.src) } : {}) } : null;
  return { opts: esc(json({ mode: 'page', screen, ...(slim ? { slim } : {}), glow: p.light || p.accent })), light: p.light || '', still: img(pic, { eager: true, cls: odd.fit ? 'odd' : '', sizes: '(min-width: 1000px) 60vw, 100vw' }), contain: !!odd.fit };
};

const app = (p) => {
  const o = {
    '@type': 'SoftwareApplication', '@id': SITE + p.url + '#app', name: p.title, description: p.line, url: SITE + p.url, image: SITE + share(p.id),
    applicationCategory: /game/i.test(p.kind) ? 'GameApplication' : /tool/i.test(p.kind) ? 'MultimediaApplication' : /extension/i.test(p.kind) ? 'BrowserApplication' : 'DesktopEnhancementApplication',
    author: { '@id': person['@id'] }, publisher: { '@id': studio['@id'] }
  };
  if (p.platform.length) o.operatingSystem = p.platform.join(', ');
  if (p.version) o.softwareVersion = p.version;
  if (p.date) o.datePublished = p.date;
  if (p.updated) o.dateModified = p.updated;
  if (/^free/i.test(p.price || '')) o.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
  return o;
};

/* ---------- home ----------
   Three kinds of place. A wallpaper that runs in the gallery at the top gets a short card under it (cards).
   Everything with a feature number gets a full section (work). The rest share one row of two uneven columns (row). */
const mover = (p, sizes) => { const mv = moving(p); return clips(mv.length ? mv : [p.cover], { sizes, label: `${p.title}: choose a clip` }); };
const frame = (p) => (p.embed ? { url: p.embed.url, title: p.embed.title || p.title, w: p.embed.w || 1180, h: p.embed.h || 664, note: p.embed.note || '', p: p.title, page: p.url } : null);
const still = (f) => (exists(`assets/figures/${f.id}.jpg`) ? { src: `assets/figures/${f.id}.jpg` } : { src: f.still });
const figureOf = (p, sizes) => { const f = p.case && p.case.figure; return f && f.id ? { id: f.id, act: f.do || '', still: img({ ...still(f), alt: `A still of the working figure for ${p.title}` }, { sizes }) } : null; };
const homely = (p) => ({ ...p, solved: p.solved || '', embedded: frame(p) });
const inGallery = (p) => p.live && !p.live.inline && p.feature;
const cards = outs.filter(inGallery).map((p) => ({ ...homely(p), pic: img({ ...(p.case && p.case.figure ? still(p.case.figure) : p.cover), alt: '' }, { sizes: '(min-width: 1000px) 26vw, 100vw' }) }));
const LOOKS = ['right', 'left', 'full'];
let turn = 0;
const work = outs.filter((p) => p.feature && !inGallery(p)).map((p) => {
  const fig = p.case && p.case.figure && p.case.figure.home ? figureOf(p, '(min-width: 1000px) 62vw, 100vw') : null;
  const look = p.live && p.live.inline ? 'lagoon' : p.walkers ? 'walk' : fig ? 'fig' : LOOKS[turn++ % LOOKS.length];
  return {
    ...homely(p), look, fig, walk: look === 'walk' ? list(p.walkers).map((name) => ({ name, file: name.toLowerCase() })) : null,
    lagoon: look === 'lagoon' ? { pic: img(p.cover, { sizes: '100vw' }), scenes: p.live.scenes, say: p.live.inline, wade: link((p.links || {}).product, 'See it') } : null,
    clip: ['lagoon', 'walk', 'fig'].includes(look) ? '' : mover(p, look === 'full' ? '100vw' : '(min-width: 1000px) 62vw, 100vw')
  };
});
/* the row: a tall picture goes in the narrow column, the others in whichever column is shorter so far */
const row = (() => {
  const cols = [{ side: 'broad', w: 7, h: 0, items: [] }, { side: 'slim', w: 5, h: 0, items: [] }], put = (c, p, pic, ratio) => { c.h += c.w / ratio + 1.7; c.items.push({ ...homely(p), pic }); };
  const rest = outs.filter((p) => !p.feature), tall = (p) => (!moving(p).length ? [p.cover, ...p.stills].find((x) => x.h > x.w) : null);
  for (const p of rest) { const t = tall(p); if (t) put(cols[1], p, `<div class="clip"><div class="clip-screen" style="aspect-ratio:4/5">${img(t, { sizes: '(min-width: 1000px) 38vw, 100vw' })}</div></div>`, 4 / 5); }
  for (const p of rest) if (!tall(p)) { const c = cols[0].h <= cols[1].h ? cols[0] : cols[1], m = moving(p)[0] || p.cover; put(c, p, clips([m], { sizes: c.w > 5 ? '(min-width: 1000px) 54vw, 100vw' : '(min-width: 1000px) 38vw, 100vw' }), (m.w || 16) / (m.h || 9)); }
  return cols.filter((c) => c.items.length);
})();
const names = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const homeHire = {
  offers: A.hire.offers.filter((o, i, l) => i === 0 || i === l.length - 1), shipped: `${count(outs.length)} things are out and you can use them today: ${names(outs.map((p) => p.title))}.`,
  photo: img(P.photo, { cls: 'face' })
};
const evidence = (e) => (typeof e === 'string' ? (by(e) ? { label: by(e).title, url: by(e).madeUrl || by(e).url } : null) : e);

page('/', {
  template: 'home.html', cls: 'home', here: '/',
  title: `${P.name}, creative technologist. ${A.studio.name}`, ogTitle: `${P.name}, creative technologist: worlds that live behind your icons`,
  description: `I'm ${P.name}, a creative technologist in ${P.place}. I make live wallpapers, small games and other things for the screen you look at all day. The wallpapers run live on this page.`,
  accent: '#a9b6ea',
  ld: graph({ '@type': 'WebSite', '@id': SITE + '/#site', name: A.studio.name, url: SITE + '/', description: A.studio.about, publisher: { '@id': studio['@id'] } }, person, studio,
    { '@type': 'ItemList', name: 'Projects', itemListElement: outs.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: SITE + p.url })) }),
  realm: by('coderealm'), sea: by('codesea'), reef: by('desktop-reef'), projects: outs, json: { realm: json(by('coderealm').live), sea: json(by('codesea').live), reef: json(by('desktop-reef').live) },
  cards, work, row, hasRow: !!row.length, outCount: count(outs.length), workSay: (A.home || {}).work || '', resumeUrl: links.resume ? links.resume.url : '/hire/',
  bench: benches.map((p) => ({ ...p, says: p.bench || p.line })),
  home: homeHire, dayJob: list(P.about)[0] || '',
  shopItems: A.shop.items.map((i) => ({ ...i, link: i.url || A.shop.url, pic: img(i.image, { sizes: '(min-width: 800px) 36vw, 80vw' }) }))
});

/* ---------- one page per project, and a making page for those that have a product page already ---------- */
for (const p of order.filter((x) => x.hasPage)) {
  const s = story(p), next = nextUp(p), D = list(p.downloads), L = p.links || {};
  const wrap = { person: P, p: s, room: room(p), nextUp: next, openLabel: p.live ? 'Run it live' : 'See it running', hasPrints: !!p.stills.length, even: p.stills.length > 3 && p.stills.every((x) => Math.abs(x.w / x.h - p.stills[0].w / p.stills[0].h) < .02) ? ' even' : '', prints: p.stills.map((x) => ({ ...x, caption: x.caption || '', pic: img(x, { sizes: '(min-width: 900px) 60vw, 100vw' }), shape: x.w / x.h > 2.6 ? 'wide' : x.h > x.w ? 'tall' : '' })) };
  if (p.landing) {
    if (!p.case) continue;
    page(p.madeUrl, {
      ...wrap, template: 'making.html', here: '/#work', cls: 'case making', head: '<link rel="stylesheet" href="/css/desk.css">', accent: p.accent, share: share(p.id), type: 'article', prints: [],
      title: `${p.case.title || p.title}: how I made ${p.title} | ${P.name}`, ogTitle: `How I made ${p.title}: ${p.case.title || p.line}`,
      description: clip(`${p.case.result || p.line} ${list(p.case.problem)[0] || ''}`.trim(), 200),
      ld: graph({ '@type': 'TechArticle', headline: p.case.title || p.title, about: { '@id': SITE + p.url + '#app' }, url: SITE + p.madeUrl, image: SITE + share(p.id), author: person, publisher: studio, ...(p.date ? { datePublished: p.date } : {}), ...(p.updated ? { dateModified: p.updated } : {}) }, app(p), crumbs([p.title, p.url], ['How it was made', p.madeUrl]))
    });
    continue;
  }
  const g = link(L.get, 'Get it'), src = link(L.source, 'Read the code'), demo = link(L.demo, 'Play with the demo'), product = link(L.product, 'Open it');
  const doors = [
    p.embed ? { ...(product || demo || { label: 'Run it', url: '#run' }), cls: '' } : demo ? { ...demo, cls: '' } : null,
    g ? { ...g, cls: p.embed || demo ? 'quiet' : '' } : null, src ? { ...src, cls: 'quiet' } : null
  ].filter(Boolean).map((d) => ({ ...d, url: abs(d.url) }));
  page(p.url, {
    ...wrap, template: 'project.html', here: '/#work', cls: 'project', accent: p.accent, share: share(p.id), doors,
    title: `${p.title}: ${p.line.replace(/\.$/, '')} | ${A.studio.name}`, ogTitle: `${p.title}: ${p.line}`, description: clip(`${p.line} ${p.leads.join(' ')}`.trim(), 200),
    head: '<link rel="stylesheet" href="/css/desk.css">', clip: p.media.length > 1 && !p.embed ? clips([...p.media.slice(1), p.media[0]], { sizes: '(min-width: 1300px) 1200px, 100vw', label: 'Choose a clip' }) : '',
    embed: p.embed ? { ...p.embed, note: p.embed.note || '', pic: img(p.embed.still ? { src: p.embed.still, pixel: p.embed.pixel, alt: '' } : { ...p.cover, alt: '' }, { sizes: '(min-width: 1300px) 1200px, 100vw' }) } : null,
    getting: !!(g || D.length || p.notes.length || product), downloads: D, getDoors: [g && !D.length ? { ...g, cls: '' } : null, src ? { ...src, cls: 'quiet' } : null, !g && product ? { ...product, cls: '' } : null].filter(Boolean).map((d) => ({ ...d, url: abs(d.url) })),
    getFacts: [p.price, p.version && `Version ${p.version}`, p.platform.join('. ')].filter(Boolean).join('. ') + '.',
    long: p.title.length > 15, soonMail: p.out ? 'Hear about the next one' : 'Email me when it is out',
    soonTitle: p.out ? 'The story comes later.' : 'Still on the bench.', soonText: p.out ? `I have not written down how I made ${p.title} yet. Ask, and I will tell you.` : `${p.title} is not finished, so there is nothing to download yet. When there is a story worth telling, it goes here.`, stage: p.out ? '' : 'bench',
    quietEnd: !p.case, ld: graph(p.out ? app(p) : { '@type': 'CreativeWork', name: p.title, description: p.line, url: SITE + p.url, author: { '@id': person['@id'] } }, person, studio, crumbs([p.title, p.url]))
  });
}

/* ---------- hire ---------- */
page('/hire/', {
  template: 'hire.html', here: '/hire/', cls: 'hirepage', accent: '#ffb46b',
  title: `Hire ${P.name}, creative technologist in ${P.place}`, description: clip(`${P.availability} ${A.hire.line}`, 200),
  ld: graph({ '@type': 'ProfilePage', url: SITE + '/hire/', mainEntity: { '@id': person['@id'] } }, person, studio, crumbs(['Hire me', '/hire/'])),
  photo: img(P.photo, { cls: 'face', eager: true }),
  offers: A.hire.offers.map((o) => ({ ...o, proof: list(o.evidence).map(evidence).filter(Boolean) })),
  cases: A.hire.cases.map(by).filter(Boolean).map((p, i) => ({ ...p, role: (p.case || {}).role || '', result: (p.case || {}).result || p.line, headline: (p.case || {}).title || p.title, url: p.madeUrl || p.url, pic: img(p.media[0] && !p.pixelCover ? { src: p.media[0].poster, alt: p.media[0].alt } : p.cover, { sizes: '(min-width: 900px) 40vw, 100vw' }) })),
  casesCount: count(A.hire.cases.length), tools: A.hire.tools.map(([k, v]) => ({ k, v: v.join(', ') })),
  shipped: homeHire.shipped, links: [links.linkedin, links.github, links.portfolio].filter(Boolean), resume: links.resume
});

/* ---------- the old "all work" address, and the page for addresses that do not exist ---------- */
page('/work.html', {
  template: 'all.html', here: '/#work', cls: 'all', robots: 'noindex', title: `Every ${A.studio.name} release`, description: 'Every app, wallpaper and tool, in a plain list.',
  outRows: outs.map((p) => ({ ...p, pic: img({ ...p.cover, alt: '' }, { sizes: '(min-width: 900px) 24vw, 40vw' }), facts: [p.platform.join('. '), p.price].filter(Boolean).join('. ') + '.' })),
  benchRows: order.filter((p) => !p.out).map((p) => ({ ...p, says: p.bench || p.line }))
});
page('/404.html', { template: '404.html', cls: 'lost', robots: 'noindex', title: `Nothing down here | ${A.studio.name}`, description: 'This page does not exist.', accent: '#6fb7c9' });

/* ---------- write it all down ---------- */
const put = (f, s) => { f = path.join(out, f); fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s) fs.writeFileSync(f, s); };
const place = (from, to) => {                       // link or copy something that is not generated
  if (/\.private\.js$/.test(from) || fs.existsSync(to)) return;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (copy) fs.cpSync(from, to, { recursive: true, filter: (f) => !/\.private\.js$/.test(f) }); else fs.symlinkSync(from, to);
};
if (out !== root) {
  for (const n of ['assets', 'live', 'download', 'fonts', 'css', '.nojekyll', 'CNAME', 'robots.txt']) if (exists(n)) place(path.join(root, n), path.join(out, n));
  for (const n of fs.readdirSync(path.join(root, 'js'))) place(path.join(root, 'js', n), path.join(out, 'js', n));
  for (const p of all.filter((x) => x.landing)) for (const n of fs.readdirSync(path.join(root, p.id))) if (n !== 'making') place(path.join(root, p.id, n), path.join(out, p.id, n));
}
for (const p of pages) put(p.url.endsWith('/') ? p.url + 'index.html' : p.url, p.html);
for (const p of all.filter((x) => x.made && x.hasPage)) put(`${p.id}/cover.svg`, lettering(p));
const urls = pages.filter((p) => p.list).map((p) => p.url).concat(all.filter((p) => p.landing).map((p) => p.url));
put('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...new Set(urls)].sort((a, b) => (a.length - b.length) || (a < b ? -1 : 1)).map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
console.log(`Wrote ${pages.length} pages for ${all.length} projects (${outs.length} out, ${all.length - outs.length} on the bench)${secret ? ', private ones included,' : ''} to ${path.relative(process.cwd(), out) || '.'}`);
