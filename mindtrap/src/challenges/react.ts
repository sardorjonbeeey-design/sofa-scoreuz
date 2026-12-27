import type { Dir, Fill, Item, Shape, Step } from '../engine/types';
import { BASIC, colsFor, glyphItem, num, range, shapeItem, textItem, where, type Template } from './helpers';

/** R1: tap every instance of the target shape. */
export const tapTarget: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost * 2;
  const hits = num(p, 'hits');
  const [target, ...others] = rng.sample(BASIC, 4) as Shape[];
  const shapes = rng.shuffle([...range(hits).map(() => target!), ...range(n - hits).map(() => rng.pick(others))]);
  return {
    steps: [{ prompt: `Tap every ${target}`, items: shapes.map((s) => shapeItem(s)), cols: colsFor(n), mode: 'set', answer: where(shapes, (s) => s === target) }],
    explanation: `There were ${hits} ${target}s to tap and nothing else.`,
  };
};

/** R2: tap everything except the trap. */
export const avoidTrap: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const traps = num(p, 'traps') + (boost > 1 ? 1 : 0);
  const [trap, ...safe] = rng.sample(BASIC, num(p, 'kinds') + 1) as Shape[];
  const shapes = rng.shuffle([...range(traps).map(() => trap!), ...range(n - traps).map(() => rng.pick(safe))]);
  return {
    steps: [{ prompt: `Tap all shapes. Never the ${trap}`, items: shapes.map((s) => shapeItem(s)), cols: colsFor(n), mode: 'set', answer: where(shapes, (s) => s !== trap) }],
    explanation: `Every shape except the ${trap} was safe.`,
  };
};

export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
export const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };
export const opposite = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 2) % 4]!;

export const dirStep = (shown: Dir, expected: Dir, prompt: string): Step => ({
  prompt,
  scene: { cols: 1, cells: [{ label: `arrow pointing ${shown}`, glyphs: [{ shape: 'arrow', rot: ROT[shown], size: 1.2 }] }] },
  items: DIRS.map((d) => ({ label: d, dir: d, glyphs: [{ shape: 'arrow', rot: ROT[d], color: 'white' }] })),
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
    const step = dirStep(shown, reversed ? opposite(shown) : shown, reversed ? 'Swipe or tap the OPPOSITE way' : 'Swipe or tap the arrow direction');
    if (i === switchAt) step.announce = 'NEW RULE: now choose the OPPOSITE direction';
    return step;
  });
  return { steps, explanation: p.switch ? 'Follow the arrow, then choose the opposite after the announced switch.' : 'Choose the direction the arrow points.' };
};

/** R4: wait for the signal. */
export const stopAtSignal: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + (boost > 1 ? 1 : 0);
  const steps = range(rounds).map((): Step => ({
    prompt: 'Wait for the STAR, then tap',
    items: [{ label: 'signal button' }],
    cols: 1,
    mode: 'signal',
    answer: [0],
    signalMs: rng.int(1000, num(p, 'maxWait')),
  }));
  return { steps, explanation: 'Tapping before the star appears counts as a miss.' };
};

/** R5: tap numbered targets in order. */
export const sequenceTap: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const start = p.start === 'random' ? rng.int(3, 20) : 1;
  const gap = num(p, 'gap');
  const values = rng.shuffle(range(n).map((i) => start + i * gap));
  const sorted = values.slice().sort((a, b) => a - b);
  return {
    steps: [{ prompt: 'Tap the numbers from lowest to highest', items: values.map(textItem), cols: colsFor(n), mode: 'order', answer: sorted.map((v) => values.indexOf(v)) }],
    explanation: `The order was ${sorted.join(', ')}.`,
  };
};

/** R6: sort objects into two large buckets. */
export const fastClassify: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + boost;
  const byFill = p.by === 'fill';
  const buckets: Item[] = byFill
    ? [{ label: 'Solid', text: 'SOLID' }, { label: 'Outline', text: 'OUTLINE' }]
    : [{ label: 'Round', text: 'ROUND' }, { label: 'Has corners', text: 'CORNERS' }];
  const steps = range(rounds).map((): Step => {
    const fill: Fill = rng.pick<Fill>(['solid', 'outline']);
    const shape: Shape = byFill ? rng.pick(BASIC) : rng.next() < 0.5 ? 'circle' : rng.pick<Shape>(['square', 'triangle', 'diamond', 'star', 'pentagon']);
    const answer = byFill ? (fill === 'solid' ? 0 : 1) : shape === 'circle' ? 0 : 1;
    return {
      prompt: byFill ? 'Solid or outline?' : 'Round or corners?',
      scene: { cols: 1, cells: [glyphItem({ shape, fill, size: 1.2 })] },
      items: buckets,
      cols: 2,
      mode: 'one',
      answer: [answer],
    };
  });
  return { steps, explanation: byFill ? 'Judge only the fill, not the shape.' : 'Only the circle is round.' };
};
