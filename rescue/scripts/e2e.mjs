// Plays every level by drawing with the mouse in a real browser.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { preview, transformWithOxc } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../src/levels.ts', import.meta.url), 'utf8');
const { LEVELS } = await import(`data:text/javascript,${encodeURIComponent((await transformWithOxc(src, 'levels.ts')).code)}`);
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

for (const [i, level] of LEVELS.entries()) {
  await draw(level.solution);
  if ([0, 6, 12, 17].includes(i)) {
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${shots}level-${i + 1}-run.png` });
  }
  const r = await settle();
  check(r.state === 'won', `level ${i + 1}: ${r.state} ${r.cause}`);
  if (i === 0) await page.screenshot({ path: `${shots}win.png` });
  if (r.state !== 'won') break;
  await page.getByTestId('next').click();
  if (i === 8 || i === 19) await page.screenshot({ path: `${shots}level-${i + 1}-after.png` });
}
const save = await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')));
check(save.stars.filter(Boolean).length === LEVELS.length && save.coins > 100, `save ${JSON.stringify(save)}`);
await page.reload();
await page.getByTestId('skin-berry').click();
check((await page.evaluate(() => JSON.parse(localStorage.getItem('pip.save')).skin)) === 'berry', 'skin');
await page.getByTestId('daily').click();
await draw(LEVELS[0].solution);
await settle();

await browser.close();
await server.close();
console.log(problems.length ? `FAIL\n${problems.join('\n')}` : 'PASS');
process.exit(problems.length ? 1 : 0);
