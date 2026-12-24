const { chromium } = require('playwright'); const path = require('path');
const [,, name, t, out] = process.argv;
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  await pg.goto('file://' + path.resolve(__dirname, name + '.html')); await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate((t) => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000; }), parseFloat(t));
  await pg.screenshot({ path: out }); await b.close(); })();
