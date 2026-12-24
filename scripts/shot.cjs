// node scripts/shot.cjs <url path?query> <out.png> [more pairs] — looks at the dev pages, all at once.
const { chromium } = require('playwright');
(async () => {
  const jobs = process.argv.slice(2), pairs = []; for (let i = 0; i < jobs.length; i += 2) pairs.push([jobs[i], jobs[i + 1]]);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const one = async ([path, out]) => {
    const q = new URL('http://x/' + path).searchParams, page = await browser.newPage({ viewport: { width: +(q.get('w') ?? 900), height: +(q.get('h') ?? 560) } }), t0 = Date.now(); let bad = 0;
    page.on('console', (m) => { if (m.type() === 'error' ? bad++ < 6 : process.env.V) console.log(`[${out.split('/').pop()}]`, m.text().slice(0, 1500)); }); let fail; const broken = new Promise((_, no) => (fail = no)); broken.catch(() => {}); page.on('pageerror', (e) => { console.log('PAGEERROR', String(e.stack).slice(0, 2500)); fail(new Error('page error')); });
    await page.goto((process.env.BASE ?? 'http://localhost:5199/') + path, { waitUntil: 'commit' });
    try { await Promise.race([page.waitForFunction('window.done', null, { timeout: +(process.env.T ?? 45000) }), broken]); await page.screenshot({ path: out, timeout: 60000 }); console.log('shot', out.split('/').pop(), Date.now() - t0, 'ms'); } catch (e) { console.log('FAILED', out, String(e).slice(0, 200)); }
    await page.close();
  };
  // (A few at a time: POOL of them.)
  const line = pairs.slice(); await Promise.all(Array.from({ length: +(process.env.POOL ?? 4) }, async () => { while (line.length) await one(line.shift()); }));
  await browser.close();
})();
