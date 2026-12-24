// node scripts/sheet.cjs <page> <out.png> <columns> <query> <query> … — one page, many looks, on one sheet.
const { chromium } = require('playwright'), fs = require('node:fs');
(async () => {
  const [page0, out, columns, ...queries] = process.argv.slice(2), t0 = Date.now();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  let fail; const broken = new Promise((_, no) => (fail = no)); broken.catch(() => {});
  page.on('console', (m) => { if (m.type() === 'error' || process.env.V) console.log(m.text().slice(0, 1200)); }); page.on('pageerror', (e) => { console.log('PAGEERROR', String(e.stack).slice(0, 2500)); fail(new Error('page error')); });
  try {
    await page.goto((process.env.BASE ?? 'http://localhost:5199/') + page0, { waitUntil: 'commit' }); await Promise.race([page.waitForFunction('window.done', null, { timeout: 40000 }), broken]); console.log('loaded', Date.now() - t0, 'ms');
    const data = await Promise.race([page.evaluate(([q, c]) => (window.film ?? window.sheet)(q, c), [queries, +columns]), broken]); fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); console.log('sheet', Date.now() - t0, 'ms');
  } catch (e) { console.log('FAILED', String(e).slice(0, 600)); }
  await browser.close();
})();
