/** Lists the levels whose mirrored form is still won by the mirrored line. */
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { LEVELS, mirror, type Point } from '../src/levels';
import { extend, Sim } from '../src/sim';

it('pool', () => {
  const pool = LEVELS.flatMap((l, i) => {
    const level = mirror(l);
    const stroke: Point[] = [];
    for (const p of level.solution) extend(level, stroke, p);
    const sim = new Sim(level);
    sim.release(stroke);
    return sim.run() === 'won' && sim.collected === (level.gems?.length ?? 0) ? [i] : [];
  });
  console.log('pool', pool.length);
  writeFileSync(new URL('../src/daily.ts', import.meta.url), `/** Written by tools/pool.test.ts. */\nexport const DAILY_POOL = ${JSON.stringify(pool)};\n`);
});
