const { chromium } = require('playwright'); const path = require('path');
const jobs = JSON.parse(process.argv[2]);
(async () => {
  const b = await chromium.launch();
  for (const [id, t, out] of jobs) {
    const pg = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 3 });
    await pg.goto('file://' + path.resolve(__dirname, id + '.html'));
    await pg.evaluate(() => document.fonts.ready);
    await pg.addStyleTag({ content: 'html,body,#page{background:transparent!important}.glow,#head,#caps,.end{display:none!important}#page::after{display:none!important}' });
    await pg.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
    const r = await pg.evaluate(() => { const e = document.querySelector('rect.draw').getBoundingClientRect(); return {x:e.x,y:e.y,width:e.width,height:e.height}; });
    const m = 3;
    await pg.screenshot({ path: out, omitBackground: true, clip: { x: r.x - m, y: r.y - m, width: r.width + 2*m, height: r.height + 2*m } });
    await pg.close();
  }
  await b.close();
})();
