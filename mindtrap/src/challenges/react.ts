import type { Dir, Fill, Item, Shape, Step } from '../engine/types';
import { content as tx } from '../i18n';
import { BASIC, colsFor, glyphItem, num, range, shapeItem, shapeName, textItem, where, type Template } from './helpers';

/** R1: tap every instance of the target shape. */
export const tapTarget: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost * 2;
  const hits = num(p, 'hits');
  const [target, ...others] = rng.sample(BASIC, 4) as Shape[];
  const shapes = rng.shuffle([...range(hits).map(() => target!), ...range(n - hits).map(() => rng.pick(others))]);
  return {
    steps: [{ prompt: tx().tapEvery(shapeName(target!)), items: shapes.map((s) => shapeItem(s)), cols: colsFor(n), mode: 'set', answer: where(shapes, (s) => s === target) }],
    explanation: tx().onlyTargets(hits, shapeName(target!)),
  };
};

/** R2: tap everything except the trap. */
export const avoidTrap: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const traps = num(p, 'traps') + (boost > 1 ? 1 : 0);
  const [trap, ...safe] = rng.sample(BASIC, num(p, 'kinds') + 1) as Shape[];
  const shapes = rng.shuffle([...range(traps).map(() => trap!), ...range(n - traps).map(() => rng.pick(safe))]);
  return {
    steps: [{ prompt: tx().neverThe(shapeName(trap!)), items: shapes.map((s) => shapeItem(s)), cols: colsFor(n), mode: 'set', answer: where(shapes, (s) => s !== trap) }],
    explanation: tx().allSafe(shapeName(trap!)),
  };
};

export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
export const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };
export const opposite = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 2) % 4]!;

export const dirStep = (shown: Dir, expected: Dir, prompt: string): Step => ({
  prompt,
  scene: { cols: 1, cells: [{ label: tx().arrowPointing(tx().dirs[shown]), glyphs: [{ shape: 'arrow', rot: ROT[shown], size: 1.2 }] }] },
  items: DIRS.map((d) => ({ label: tx().dirs[d], dir: d, glyphs: [{ shape: 'arrow', rot: ROT[d], color: 'white' }] })),
  cols: 4,
  mode: 'one',
  answer: [DIRS.indexOf(expected)],
});

/** R3: follow the arrow; harder variant announces a reversal halfway. */
export const directionSwitch: Template = (p, rng, boost) => {
  const n = num(p, 'rounds') + boost;
  const switchAt = p.switch ? Math.ceil(n / 2) : n;
  const steps = range(n).map((i): Step => {
    const shown = rng.pick(DIRS);
    const reversed = i >= switchAt;
    const step = dirStep(shown, reversed ? opposite(shown) : shown, reversed ? tx().swipeOpposite : tx().swipeSame);
    if (i === switchAt) step.announce = tx().newRuleOpposite;
    return step;
  });
  return { steps, explanation: p.switch ? tx().followThenOpposite : tx().followArrow };
};

/** R4: wait for the signal. */
export const stopAtSignal: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + (boost > 1 ? 1 : 0);
  const steps = range(rounds).map((): Step => ({
    prompt: tx().waitStar,
    items: [{ label: tx().signalButton }],
    cols: 1,
    mode: 'signal',
    answer: [0],
    signalMs: rng.int(1000, num(p, 'maxWait')),
  }));
  return { steps, explanation: tx().earlyMiss };
};

/** R5: tap numbered targets in order. */
export const sequenceTap: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const start = p.start === 'random' ? rng.int(3, 20) : 1;
  const gap = num(p, 'gap');
  const values = rng.shuffle(range(n).map((i) => start + i * gap));
  const sorted = values.slice().sort((a, b) => a - b);
  return {
    steps: [{ prompt: tx().lowestHighest, items: values.map(textItem), cols: colsFor(n), mode: 'order', answer: sorted.map((v) => values.indexOf(v)) }],
    explanation: tx().orderWas(sorted),
  };
};

/** R6: sort objects into two large buckets. */
export const fastClassify: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + boost;
  const byFill = p.by === 'fill';
  const buckets: Item[] = byFill
    ? [{ label: tx().solid, text: tx().solid }, { label: tx().outlineWord, text: tx().outlineWord }]
    : [{ label: tx().round, text: tx().round }, { label: tx().corners, text: tx().corners }];
  const steps = range(rounds).map((): Step => {
    const fill: Fill = rng.pick<Fill>(['solid', 'outline']);
    const shape: Shape = byFill ? rng.pick(BASIC) : rng.next() < 0.5 ? 'circle' : rng.pick<Shape>(['square', 'triangle', 'diamond', 'star', 'pentagon']);
    const answer = byFill ? (fill === 'solid' ? 0 : 1) : shape === 'circle' ? 0 : 1;
    return {
      prompt: byFill ? tx().solidOrOutline : tx().roundOrCorners,
      scene: { cols: 1, cells: [glyphItem({ shape, fill, size: 1.2 })] },
      items: buckets,
      cols: 2,
      mode: 'one',
      answer: [answer],
    };
  });
  return { steps, explanation: byFill ? tx().judgeFill : tx().onlyCircleRound };
};
