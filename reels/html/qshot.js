const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});
await pg.goto('file://'+path.resolve(process.env.H||'qissa-ibrohim.html'));await pg.evaluate(()=>document.fonts.ready);
for(const t of process.argv.slice(2)){await pg.evaluate(t=>{document.getAnimations().forEach(a=>{a.pause();a.currentTime=t*1000})},parseFloat(t));await pg.screenshot({path:'/tmp/claude-0/s/763613717513/scratchpad/q_'+t+'.png'});}
await b.close()})();
