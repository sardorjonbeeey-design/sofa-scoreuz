// Plays early, middle and last levels of every game in a real browser.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = new URL('../artifacts/screens/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: 'dist-test' }, preview: { port: 4330, strictPort: true } });
const browser = await chromium.launch();
const problems = [];
const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true });
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
await page.goto('http://localhost:4330/');
await page.screenshot({ path: `${shots}menu.png` });
const full = Object.fromEntries(['line', 'arrows', 'laser', 'water', 'memory'].map((g) => [g, Array(40).fill(1)]));

async function solveLevel(name) {
  const clicks = await page.evaluate(() => window.__solve());
  for (const id of clicks) {
    if (await page.locator('.sheet').count()) break;
    // Swiping games ignore synthetic clicks without a pointer, so use the real mouse.
    const box = await page.getByTestId(id).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  await page.locator('.sheet').waitFor({ timeout: 5000 }).catch(() => problems.push(`${name} not solved`));
  if (!(await page.getByTestId('next').count())) problems.push(`${name} has no win screen`);
  if (name === 'arrows 20') { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}win.png` }); }
}

for (const game of Object.keys(full)) {
  for (const level of process.env.FULL ? Array.from({ length: 40 }, (_, i) => i + 1) : [1, 20, 40]) {
    await page.evaluate((s) => localStorage.setItem('brainmix.save', s), JSON.stringify({ stars: full, sound: false }));
    await page.reload();
    await page.getByTestId(`game-${game}`).click();
    await page.getByTestId(`level-${level}`).click();
    await page.waitForTimeout(150);
    if (level === 20) await page.screenshot({ path: `${shots}${game}.png` });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (wide) problems.push(`${game} ${level} overflows sideways`);
    await solveLevel(`${game} ${level}`);
  }
}
await page.evaluate(() => localStorage.setItem('brainmix.save', JSON.stringify({ coins: 100, sound: false })));
await page.reload();
await page.getByTestId('den').click();
await page.getByTestId('item-rug').click();
if ((await page.evaluate(() => JSON.parse(localStorage.getItem('brainmix.save')).den.length)) !== 1) problems.push('den purchase');
await page.screenshot({ path: `${shots}den.png` });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.getByTestId('daily').click();
for (let step = 0; step < 3; step++) {
  await solveLevel(`daily ${step + 1}`);
  await page.getByTestId('next').click();
}
const save = await page.evaluate(() => JSON.parse(localStorage.getItem('brainmix.save')));
if (save.streak !== 1 || save.coins < 60) problems.push(`daily reward ${JSON.stringify(save)}`);

await browser.close();
await server.close();
console.log(problems.length ? `FAIL\n${problems.join('\n')}` : 'PASS');
process.exit(problems.length ? 1 : 0);
