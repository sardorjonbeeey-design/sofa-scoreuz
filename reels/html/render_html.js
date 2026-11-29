const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const [,, id, audio, durS, outFile] = process.argv;
const dur = parseFloat(durS), FPS = 30, N = Math.round(dur * FPS);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  await pg.goto('file://' + path.resolve(__dirname, id + '.html'));
  await pg.evaluate(() => document.fonts.ready);
  const args = ['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-i','-'];
  if (audio !== '-') args.push('-i', audio, '-filter_complex', `[1:a]apad,atrim=0:${dur},afade=t=out:st=${dur-0.45}:d=0.45[a]`, '-map','0:v','-map','[a]');
  args.push('-c:v','libx264','-profile:v','high','-preset','slow','-crf','16','-pix_fmt','yuv420p','-r',String(FPS));
  if (audio !== '-') args.push('-c:a','aac','-b:a','192k','-ar','44100','-shortest');
  args.push('-movflags','+faststart', outFile);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe','inherit','inherit'] });
  for (let i = 0; i < N; i++) {
    const t = (i / FPS) * 1000;
    await pg.evaluate(t => { document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }); }, t);
    const buf = await pg.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
