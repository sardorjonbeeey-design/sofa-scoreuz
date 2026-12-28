// Plays every level by drawing with the mouse in a real browser.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const LEVELS = JSON.parse(readFileSync(new URL('../src/levels.data.json', import.meta.url), 'utf8'));
const shots = new URL('../artifacts/screens/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: 'dist-test' }, preview: { port: 4321, strictPort: true } });
const browser = await chromium.launch();
const problems = [];
const check = (ok, m) => { if (!ok) problems.push(m); };
const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true });
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
await page.goto('http://localhost:4321/');
await page.waitForTimeout(600);
await page.screenshot({ path: `${shots}menu.png` });
const pip = () => page.evaluate(() => window.__pip());

async function draw(points) {
  await page.waitForTimeout(80);
  const { view } = await pip();
  const at = ([x, y]) => [view.x + x * view.scale, view.y + y * view.scale];
  await page.mouse.move(...at(points[0]));
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 6 });
  await page.mouse.up();
}
const settle = async () => {
  await page.locator('.card').waitFor({ timeout: 30000 });
  return pip();
};

check((await page.getByTestId('bonus').count()) === 1, 'no daily bonus');
// Failing offers a retry, and a skip after three tries.
await page.getByTestId('play').click();
await page.screenshot({ path: `${shots}level-1-empty.png` });
for (let i = 0; i < 3; i++) {
  await draw([[330, 120], [350, 120]]);
  check((await settle()).state === 'lost', 'scribble did not lose');
  if (i < 2) await page.getByTestId('again').click();
}
check((await page.getByTestId('skip').count()) === 1, 'no skip after three fails');
await page.getByTestId('again').click();
for (let i = 0; i < 3; i++) {
  await page.getByTestId('hint').click();
  await page.getByTestId('retry').click();
  await page.getByTestId('play').count();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByTestId('play').click();
}
await page.getByTestId('hint').click();
check((await page.evaluate(() => window.__ads)).includes('rewarded:hint'), 'fourth hint should ask for an ad');

for (const [i, level] of LEVELS.entries()) {
  await draw(level.solution);
  if ([0, 1, 2, 4, 5, 13, 14].includes(i)) {
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${shots}level-${i + 1}-run.png` });
  }
  const r = await settle();
  check(r.state === 'won', `level ${i + 1}: ${r.state} ${r.cause}`);
  if (i === 0) await page.screenshot({ path: `${shots}win.png` });
  if (r.state !== 'won') break;
  if (i === 0) {
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')).coins);
    await page.getByTestId('double').click();
    await page.waitForTimeout(100);
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')).coins)) > before, 'double coins');
  }
  await page.getByTestId('next').click();
  if (i === 59) await page.screenshot({ path: `${shots}level-${i + 1}-after.png` });
}
const ads = await page.evaluate(() => window.__ads);
check(ads.includes('interstitial') && ads.filter((a) => a === 'interstitial').length < 5, `interstitials ${ads}`);
const save = await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')));
check(save.stars.filter(Boolean).length === LEVELS.length && save.coins > 100, `save ${JSON.stringify(save)}`);
await page.reload();
await page.getByTestId('skin-berry').click();
check((await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')).skin)) === 'berry', 'skin');
await page.getByTestId('den').click();
await page.getByTestId('item-rug').click();
await page.getByTestId('item-window').click();
check((await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')).den.length)) === 2, 'den purchase');
// A full den, to look at.
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('pip.save'));
  s.den = ['window', 'lights', 'shelf', 'picture', 'fireplace', 'rug', 'bed', 'lamp', 'plant', 'cake', 'telescope', 'trophy'];
  localStorage.setItem('pip.save', JSON.stringify(s));
});
await page.reload();
await page.getByTestId('den').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${shots}den.png` });
await page.getByTestId('back').click();
await page.getByTestId('daily').click();
await draw((await pip()).solution);
check((await settle()).state === 'won', 'daily mirror');

await browser.close();
await server.close();
console.log(problems.length ? `FAIL\n${problems.join('\n')}` : 'PASS');
process.exit(problems.length ? 1 : 0);
