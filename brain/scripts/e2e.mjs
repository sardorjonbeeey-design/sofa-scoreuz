// Walks the adventure path in a real browser. FULL=1 plays all 240 steps.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = new URL('../artifacts/screens/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: 'dist-test' }, preview: { port: 4330, strictPort: true } });
const browser = await chromium.launch();
const problems = [];
const check = (ok, m) => { if (!ok) problems.push(m); };
const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true, reducedMotion: process.env.FULL ? 'reduce' : 'no-preference' });
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
await page.goto('http://localhost:4330/');
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('brainmix.save')));
const seed = async (data) => {
  await page.evaluate((s) => localStorage.setItem('brainmix.save', s), JSON.stringify({ sound: false, ...data }));
  await page.reload();
};

async function solve(name) {
  const moves = await page.evaluate(() => window.__solve());
  for (const move of moves) {
    if (await page.locator('.sheet').count()) break;
    if (move.startsWith('drag:')) {
      const [, id, x, y] = move.split(':');
      const from = await page.getByTestId(id).boundingBox();
      const to = await page.evaluate(([px, py]) => {
        const p = new DOMPoint(px, py).matrixTransform(document.querySelector('.lantern').getScreenCTM());
        return [p.x, p.y];
      }, [Number(x), Number(y)]);
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(to[0], to[1], { steps: 4 });
      await page.mouse.up();
    } else {
      const box = await page.getByTestId(move).boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
  }
  await page.locator('[data-testid="next"]').waitFor({ timeout: 8000 }).catch(() => problems.push(`${name} not solved`));
}

await seed({});
await page.waitForTimeout(400);
await page.screenshot({ path: `${shots}map.png` });
await page.getByTestId('play').click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${shots}shadow.png` });
const total = process.env.FULL ? 240 : 12;
for (let step = 0; step < total; step++) {
  if (step === 1 || step === 3) await page.screenshot({ path: `${shots}step${step + 1}.png` });
  await solve(`step ${step + 1}`);
  if (problems.length) break;
  if (step === 0) {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${shots}win.png` });
  }
  const chest = (await page.getByTestId('next').textContent()).includes('chest');
  await page.getByTestId('next').click();
  if (chest) {
    if (step === 4) await page.screenshot({ path: `${shots}chest.png` });
    await page.getByTestId(step < 5 ? 'golden' : 'small').click();
    await page.getByTestId('ok').click();
    await page.getByTestId('play').click();
  }
}
let save = await read();
check(save.stars.journey.length === total, `solved ${save.stars.journey.length}`);

// Wheel: one free spin, then a video.
await seed({ stars: { journey: Array(12).fill(3) }, chests: 2, coins: 100 });
await page.getByTestId('wheel').click();
await page.getByTestId('spin').click();
await page.waitForTimeout(2800);
await page.screenshot({ path: `${shots}wheel.png` });
await page.getByTestId('spin').click();
await page.waitForTimeout(2800);
check((await page.evaluate(() => window.__ads)).includes('rewarded:wheel'), 'wheel ad');
await page.getByTestId('close').click();

// Hearts run out, a video refills them.
await seed({ hearts: 0, heartAt: Date.now(), stars: { journey: [3] } });
await page.getByTestId('play').click();
await page.screenshot({ path: `${shots}hearts.png` });
await page.getByTestId('refill').click();
await page.waitForTimeout(300);
check((await read()).hearts === 5 && (await page.locator('.play').count()) === 1, 'refill');

// Failing costs a heart and offers to keep it.
await seed({});
await page.getByTestId('play').click();
for (let i = 0; i < 3; i++) {
  await page.getByTestId('go').click();
  await page.waitForTimeout(2600);
}
await page.getByTestId('revive').waitFor({ timeout: 5000 });
check((await read()).hearts === 4, 'heart not taken');
await page.screenshot({ path: `${shots}fail.png` });
await page.getByTestId('revive').click();
await page.waitForTimeout(200);
check((await read()).hearts === 5, 'revive');

// The video-only pet.
await seed({ videos: 5 });
await page.getByTestId('den').click();
await page.getByTestId('item-dragon').click();
check((await read()).den.includes('dragon'), 'dragon');
await page.screenshot({ path: `${shots}den.png` });

await browser.close();
await server.close();
console.log(problems.length ? `FAIL\n${problems.join('\n')}` : 'PASS');
process.exit(problems.length ? 1 : 0);
