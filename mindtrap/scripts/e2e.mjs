// Drives the test build in Chromium: every challenge, every mode, persistence, pause and layout.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = new URL('../artifacts/screens/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });

const server = await preview({ build: { outDir: 'dist-test' }, preview: { port: 4317, strictPort: true } });
const url = 'http://localhost:4317/';
const browser = await chromium.launch();
const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };

async function open(width, height) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto(url);
  await page.getByTestId('arcade').waitFor();
  return { context, page };
}

const view = (page) => page.evaluate(() => window.__mt());

async function layout(page, label) {
  const r = await page.evaluate(() => {
    const stage = document.querySelector('.stage');
    const tiles = [...document.querySelectorAll('.stage button')].map((b) => b.getBoundingClientRect());
    return {
      wide: document.documentElement.scrollWidth > window.innerWidth,
      small: tiles.filter((t) => t.width < 44 || t.height < 44).length,
      off: tiles.filter((t) => t.left < -1 || t.right > window.innerWidth + 1).length,
      scroll: stage ? stage.scrollHeight - stage.clientHeight : 0,
    };
  });
  check(!r.wide && !r.off, `${label}: horizontal overflow`);
  check(!r.small, `${label}: ${r.small} touch targets under 44px`);
  check(r.scroll <= 1, `${label}: stage scrolls by ${r.scroll}px`);
}

/** Play the current challenge to its feedback sheet. */
async function solve(page, { wrong = false, shot, label } = {}) {
  let measured = -1;
  for (let guard = 0; guard < 400; guard++) {
    const v = await view(page);
    if (!v || v.state === 'feedback' || v.state === 'complete') return;
    if (v.state === 'intro') await page.getByTestId('go').click();
    else if (v.ready === 'announce') await page.getByTestId('ack').click();
    else if (v.state !== 'active' || (v.step.mode === 'signal' && !v.signalOn && !wrong)) await page.waitForTimeout(60);
    else {
      await page.waitForTimeout(190);
      if (label && measured !== v.stepIndex) {
        measured = v.stepIndex;
        await layout(page, `${label} step ${v.stepIndex}`);
        if (shot && v.stepIndex === 0) await page.screenshot({ path: `${shots}${shot}.png` });
      }
      let index = v.step.answer[v.taps.length];
      if (wrong && v.step.mode !== 'signal') index = v.step.items.findIndex((_, i) => !v.step.answer.includes(i));
      if (wrong && index < 0) index = v.step.answer[1];
      await page.locator(`.stage [data-index="${index}"]`).click({ timeout: 4000 });
    }
  }
  problems.push(`${label ?? 'round'}: did not finish`);
}

const verdict = (page) => page.locator('.verdict h1').textContent({ timeout: 4000 });

async function session(page, rounds, options = {}) {
  for (let i = 0; i < rounds; i++) {
    await solve(page, { ...options, label: `${options.name} ${i + 1}` });
    check((await verdict(page)) === (options.wrong ? 'Try again' : 'Correct'), `${options.name}: round ${i + 1} verdict`);
    await page.getByTestId('next').click();
  }
}

/** From the home screen into the arcade hub. */
const lab = async (page) => {
  if (await page.getByTestId('arcade').count()) await page.getByTestId('arcade').click();
};

const classic = async (page, id) => {
  await lab(page);
  await page.getByTestId('classic').click();
  if (id) await page.getByTestId(id).click();
};

/** Play an arcade run to its end card. `lose` answers everything wrongly. */
async function arcade(page, { lose = false, loseAfter = Infinity, label, check: measure = false } = {}) {
  const kinds = new Set();
  for (let guard = 0; guard < 2000; guard++) {
    const v = await page.evaluate(() => window.__arcade());
    if (!v || v.phase === 'won' || v.phase === 'lost') break;
    if (v.phase === 'intro' && v.task) await page.getByTestId('trap-ok').click();
    else if (v.phase !== 'play' || !v.task) await page.waitForTimeout(60);
    else {
      const { answer, choices, kind } = v.task;
      if (measure && !kinds.has(kind)) {
        kinds.add(kind);
        await page.waitForTimeout(350);
        const r = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll('.a-tile, .ask')].map((e) => e.getBoundingClientRect());
          return boxes.filter((b) => b.left < -2 || b.right > innerWidth + 2 || b.top < -2 || b.bottom > innerHeight + 2).length;
        });
        check(!r, `${label}: ${kind} does not fit`);
      }
      const index = lose || v.solved >= loseAfter ? choices.findIndex((_, i) => !answer.includes(i)) : answer[0];
      if (index === undefined) await page.waitForTimeout(100);
      else await page.locator(`.board [data-index="${index}"]`).click({ force: true, timeout: 800 }).catch(() => {});
      await page.waitForTimeout(80);
    }
  }
  await page.locator('.sheet .btn').first().waitFor({ timeout: 4000 });
}

const total = await (async () => {
  // 1. Quick Trap, replay and persistence.
  const { context, page } = await open(390, 844);
  await page.screenshot({ path: `${shots}home.png` });
  await lab(page);
  await page.getByTestId('gift').click();
  await page.waitForTimeout(1100);
  await classic(page, 'quick');
  await session(page, 5, { name: 'quick' });
  await page.waitForTimeout(900); // let the count-up finish
  const score = Number(await page.locator('.score strong').textContent());
  check(score >= 500, `quick score ${score}`);
  await page.screenshot({ path: `${shots}results.png` });
  await page.reload();
  await page.getByTestId('arcade').waitFor();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')));
  check(save.best.quick === score && save.sessions === 1 && save.answered === 5, 'progress did not persist');

  // 2. Pause via button and backgrounding.
  await classic(page, 'quick');
  await page.getByTestId('go').click();
  await page.getByRole('button', { name: 'Pause' }).click();
  check((await view(page)).state === 'paused', 'pause button');
  const cover = await page.locator('.overlay').boundingBox();
  check(cover.y === 0 && cover.height >= 844, 'pause overlay does not cover the screen');
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
  });
  check((await view(page)).state === 'paused', 'background pause');
  await page.getByRole('button', { name: 'Quit' }).click();

  // 3. Endless ends after three mistakes.
  await classic(page, 'endless');
  await session(page, 3, { name: 'endless', wrong: true });
  await page.getByTestId('score').waitFor();

  // 4. Daily: one official attempt.
  await page.getByRole('button', { name: 'Home', exact: true }).last().click();
  await classic(page, 'daily');
  await page.getByTestId('daily-start').click();
  await session(page, 5, { name: 'daily' });
  await page.getByRole('button', { name: 'Home', exact: true }).last().click();
  await classic(page, 'daily');
  check((await page.getByTestId('daily-start').count()) === 0, 'daily can be replayed officially');

  // 5. Settings persist; other screens render.
  await page.getByRole('button', { name: 'Home', exact: true }).last().click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByTestId('sound').click();
  await page.reload();
  await page.getByTestId('arcade').waitFor();
  await page.getByRole('button', { name: 'Settings' }).click();
  check((await page.getByTestId('sound').getAttribute('aria-checked')) === 'false', 'sound setting not saved');
  for (const tab of ['Records', 'Profile']) {
    await page.getByRole('button', { name: tab }).last().click().catch(async () => {
      await page.getByRole('button', { name: 'Back' }).click();
      await page.getByRole('button', { name: tab }).last().click();
    });
    await page.screenshot({ path: `${shots}${tab.toLowerCase()}.png` });
  }
  await context.close();

  // 6. Every definition through Practice on a small phone.
  const small = await open(360, 640);
  await layout(small.page, 'home 360');
  await classic(small.page, 'practice');
  const ids = await small.page.locator('[data-testid]').evaluateAll((els) => els.map((e) => e.dataset.testid).filter((v) => /^[ORMAT]\d-\d$/.test(v)));
  for (const id of ids) {
    await small.page.getByTestId(id).click();
    await solve(small.page, { label: id, shot: id });
    check((await verdict(small.page)) === 'Correct', `${id}: not correct`);
    await small.page.getByRole('button', { name: 'Back' }).click();
  }
  await small.context.close();

  // 7. Works with the network off once loaded.
  const off = await open(412, 915);
  await off.context.setOffline(true);
  await classic(off.page, 'quick');
  await session(off.page, 5, { name: 'offline' });
  await off.context.close();
  // 8. Arcade: levels through the last trap unlock, rewards, revive, shop, rush.
  const run = await open(360, 640);
  const p = run.page;
  await lab(p);
  await p.screenshot({ path: `${shots}hub.png` });
  await p.getByTestId('gift').click();
  await p.waitForTimeout(1100);
  await p.getByTestId('play').click();
  await arcade(p, { label: 'level 1', check: true });
  for (let level = 2; level <= 6; level++) {
    await p.getByTestId('next-level').click();
    await arcade(p, { label: `level ${level}`, check: true });
  }
  await p.getByTestId('arcade-home').click();
  let arc = await p.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')));
  check(arc.arcade.level === 7 && arc.arcade.stars['6'] === 3 && arc.arcade.coins > 100, `level progress ${JSON.stringify(arc.arcade)}`);
  await p.screenshot({ path: `${shots}hub-progress.png` });
  await p.getByTestId('shop').click();
  await p.getByTestId('skin-lime').click();
  await p.getByRole('button', { name: 'Back' }).click();
  // Force every trap into play, then confirm each fits a small phone.
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('mindtrap.save')); s.arcade.level = 40; localStorage.setItem('mindtrap.save', JSON.stringify(s)); });
  await p.reload();
  await p.getByTestId('arcade').waitFor();
  await lab(p);
  await p.getByTestId('play').click();
  await arcade(p, { label: 'level 40', check: true });
  await p.getByTestId('next-level').click();
  await arcade(p, { label: 'level 40 loss', lose: true });
  await p.getByTestId('arcade-home').click();
  await p.getByTestId('rush').click();
  await arcade(p, { label: 'rush', lose: true });
  await p.getByTestId('again').click();
  await arcade(p, { label: 'rush revive', loseAfter: 4 });
  const coins = () => p.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')).arcade.coins);
  const before = await coins();
  await p.getByTestId('revive').click();
  await p.waitForTimeout(600);
  check((await p.evaluate(() => window.__arcade())).phase === 'play', 'revive did not resume');
  check((await coins()) === before - 30, 'revive price');
  await p.getByRole('button', { name: 'Pause' }).click();
  const frozen = await p.evaluate(() => window.__arcade().score);
  await p.waitForTimeout(6000);
  check((await p.evaluate(() => window.__arcade().phase)) === 'play' && (await p.evaluate(() => window.__arcade().score)) === frozen, 'arcade pause');
  await p.getByRole('button', { name: 'Quit' }).click();
  arc = await p.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')));
  check(arc.arcade.skin === 'lime', 'skin not saved');
  await run.context.close();
  // 9. Liar grid: resume, wrong verdict, solve every tier on a small phone.
  const lg = await open(360, 640);
  const g = lg.page;
  const toGrid = async () => {
    await g.getByTestId('liargrid').click();
  };
  await toGrid();
  await g.screenshot({ path: `${shots}lobby.png` });
  const logic = () => g.evaluate(() => window.__logic());
  const cell = (i) => g.locator(`[data-cell="${i}"]`);
  const answer = async () => {
    const v = await logic();
    for (const i of v.traps) await cell(i).click();
    await cell(v.liar).click();
  };
  for (const tier of ['analyst', 'expert', 'master']) {
    await g.getByTestId(`tier-${tier}`).click();
    if (tier === 'analyst') await g.getByTestId('rules-ok').click();
    await g.getByTestId('submit').click();
    check((await logic()).done === null, 'empty verdict accepted');
    const fit = await g.evaluate(() => {
      const boxes = [...document.querySelectorAll('.gc')].map((b) => b.getBoundingClientRect());
      return { wide: document.documentElement.scrollWidth > innerWidth, small: boxes.filter((b) => b.width < 40).length };
    });
    check(!fit.wide && !fit.small, `${tier}: board does not fit ${JSON.stringify(fit)}`);
    await g.screenshot({ path: `${shots}case-${tier}.png` });
    // Leaving and coming back keeps the marks.
    await cell((await logic()).traps[0]).click();
    const before = await logic();
    await g.reload();
    await toGrid();
    await g.getByTestId('resume').click();
    const after = await logic();
    check(after.marks === before.marks && after.seed === before.seed, `${tier}: progress lost`);
    await g.getByTestId('undo').count();
    await g.getByRole('button', { name: 'Clear' }).click();
    await answer();
    await g.getByTestId('submit').click();
    check((await logic()).done === 'solved', `${tier}: not solved`);
    await g.screenshot({ path: `${shots}solved-${tier}.png` });
    await g.getByRole('button', { name: 'Home', exact: true }).click();
  }
  // Closing a solved case returns to the grid lobby.
  await g.getByTestId('daily-case').click();
  await answer();
  await g.getByTestId('submit').click();
  const saved = await g.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')).logic);
  check(saved.streak === 1 && saved.solved.expert === 2 && saved.current === '', `logic save ${JSON.stringify(saved)}`);
  await lg.context.close();
  // 10. All eight files, played from their evidence on a small phone.
  const fl = await open(360, 640);
  const f = fl.page;
  const answers = ['LANTERN', 'BADGE', 'RAVEN', 'HARBOR', 'COMPASS', 'ORCHID', 'VAULT', 'TRUTH'];
  await f.screenshot({ path: `${shots}shelf.png` });
  await f.getByTestId('open-next').click();
  for (const [i, answer] of answers.entries()) {
    const tabs = await f.getByRole('tab').count();
    for (let k = 0; k < tabs; k++) {
      await f.getByTestId(`exhibit-${k}`).click();
      check(!(await f.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `file ${i + 1} exhibit ${k} overflows`);
    }
    await f.getByTestId('exhibit-0').click();
    if (i === 2) for (const id of ['mirror', 'flip', 'overlay']) await f.getByTestId(id).click();
    if (i === 4) for (let n = 0; n < 6; n++) await f.getByTestId('wheel-back').click();
    if (i === 4) check((await f.locator('.cipher').textContent()).startsWith('READ THE FIRST'), 'wheel does not decode');
    if (i === 6) {
      for (const s of [0, 2, 3, 5, 7]) await f.getByTestId(`switch-${s}`).click();
      check((await f.locator('.lamps i.on').count()) === 6, 'switchboard does not light');
    }
    await f.screenshot({ path: `${shots}file-${i + 1}.png` });
    await f.getByTestId('password').fill('wrong');
    await f.getByTestId('unlock').click();
    await f.getByTestId('password').fill(answer.toLowerCase());
    await f.getByTestId('unlock').click();
    await f.getByTestId('next-file').click();
  }
  const files = await f.evaluate(() => JSON.parse(localStorage.getItem('mindtrap.save')).files);
  check(files.solved === 8, `files save ${JSON.stringify(files)}`);
  await fl.context.close();
  return ids.length;
})().catch((e) => { problems.push(e.message); return 0; });

await browser.close();
await server.close();
console.log(`practice definitions played: ${total}`);
console.log(problems.length ? `FAIL (${problems.length})\n${problems.join('\n')}` : 'PASS');
process.exit(problems.length ? 1 : 0);
