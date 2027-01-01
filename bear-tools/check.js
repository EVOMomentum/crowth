// node check.js <beartrap.html>: the page must run without errors and show its status line
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  const err = []; p.on('pageerror', e => err.push(e.message));
  p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 150)));
  await p.route(/^https?:/, r => r.abort());
  await p.goto('file://' + path.resolve(process.argv[2])); await p.waitForTimeout(2500);
  const n = await p.evaluate(() => window.__DATA__.hunts.length);
  const stand = await p.locator('.bt-stand').innerText().catch(() => '');
  console.log(JSON.stringify({ ok: !err.length && !!stand, jagden: n, stand, fehler: err.slice(0, 3) }));
  await b.close(); process.exit(err.length || !stand ? 1 : 0);
})();
