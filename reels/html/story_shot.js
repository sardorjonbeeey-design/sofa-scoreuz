const { chromium } = require('playwright'); const path = require('path');
const [,, outDir, ...names] = process.argv;
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  for (const n of names) {
    await pg.goto('file://' + path.resolve(outDir, n + '.html'));
    await pg.evaluate(() => document.fonts.ready);
    await pg.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 7000; }));
    await pg.screenshot({ path: path.resolve(outDir, n + '.jpg'), type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
