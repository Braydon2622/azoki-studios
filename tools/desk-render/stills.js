// The still pictures everyone sees first: the lit room (plate) and the painting on its monitor (first), each wide and tall.
//   node tools/build.js --out /tmp/site && node tools/desk-render/stills.js /tmp/site   (needs npm i playwright)
// Run it after any change to the room, or to where the camera stands. It writes four files in assets/desk/.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2]), out = path.join(__dirname, '../../assets/desk');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); try { if (fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); } catch (e) { r.writeHead(404); r.end(); } });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const [name, w, h, leaned, quality] of [['plate-wide', 1600, 900, 0, 74], ['plate-tall', 900, 1200, 0, 72], ['first', 1600, 900, 1, 58], ['first-tall', 720, 810, 1, 64]]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.goto(`http://localhost:${srv.address().port}/`);
    await p.addStyleTag({ content: '.nav, .say, .objs, .gal-band, .dk, .desk-lens, .talk, .skip { display: none !important; }' }); await p.waitForTimeout(7000);
    if (leaned) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), h * 1.1); await p.waitForTimeout(4000); }
    await p.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality, timeout: 60000 }); await c.close(); console.log(name);
  }
  await b.close(); srv.close();
});
