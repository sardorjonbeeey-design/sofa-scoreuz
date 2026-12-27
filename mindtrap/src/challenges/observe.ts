import type { Glyph, Item, Shape } from '../engine/types';
import { BASIC, FILLS, SHAPES, colsFor, glyphItem, glyphName, mix, num, range, shapeItem, textItem, type Template } from './helpers';

/** O1: one symbol differs by shape, rotation or fill. */
export const oddOneOut: Template = (p, rng, boost) => {
  const n = Math.min(9, num(p, 'count') + boost);
  const kind = p.by as 'shape' | 'rotation' | 'fill';
  let base: Glyph;
  let odd: Glyph;
  if (kind === 'shape') {
    const [a, b] = rng.sample(SHAPES, 2) as [Shape, Shape];
    base = { shape: a };
    odd = { shape: b };
  } else if (kind === 'rotation') {
    const shape = rng.pick<Shape>(['triangle', 'arrow']);
    const rot = rng.pick([0, 90, 180, 270]);
    base = { shape, rot };
    odd = { shape, rot: (rot + 180) % 360 };
  } else {
    const shape = rng.pick(BASIC);
    const [a, b] = rng.sample(FILLS, 2);
    base = { shape, fill: a };
    odd = { shape, fill: b };
  }
  const at = rng.int(0, n - 1);
  const items = range(n).map((i) => glyphItem(i === at ? odd : base, `symbol ${i + 1}: ${glyphName(i === at ? odd : base)}${kind === 'rotation' ? ` turned ${(i === at ? odd : base).rot}` : ''}`));
  return {
    steps: [{ prompt: 'Tap the one that is different', items, cols: 3, mode: 'one', answer: [at] }],
    explanation: `One symbol differed by ${kind}.`,
  };
};

/** O2: one symbol changes while the scene is hidden. */
export const findChange: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const before: Glyph[] = rng.sample(SHAPES, n).map((shape) => ({ shape, fill: 'solid' }));
  const at = rng.int(0, n - 1);
  const after = before.slice();
  const old = before[at]!;
  if (p.change === 'fill') after[at] = { ...old, fill: 'outline' };
  else after[at] = { shape: rng.pick(SHAPES.filter((s) => !before.some((g) => g.shape === s))), fill: 'solid' };
  return {
    steps: [{
      show: { scene: { cols: colsFor(n), cells: before.map((g) => glyphItem(g)) }, ms: 2500 + n * 250, caption: 'Look carefully' },
      prompt: 'Tap what changed',
      items: after.map((g) => glyphItem(g)),
      cols: colsFor(n),
      mode: 'one',
      answer: [at],
    }],
    explanation: `The ${glyphName(old)} became a ${glyphName(after[at]!)}.`,
  };
};

/** O3: grid where rows share a shape and columns share a fill; one tile missing. */
export const missingPiece: Template = (p, rng) => {
  const size = num(p, 'size');
  const shapes = rng.sample(BASIC, size);
  const fills = rng.shuffle(FILLS).slice(0, size);
  const cells: Item[] = shapes.flatMap((shape) => fills.map((fill) => shapeItem(shape, fill)));
  const hole = rng.int(0, cells.length - 1);
  const row = Math.floor(hole / size);
  const col = hole % size;
  const correct: Glyph = { shape: shapes[row]!, fill: fills[col]! };
  const wrong: Glyph[] = [
    { shape: correct.shape, fill: fills[(col + 1) % size]! },
    { shape: shapes[(row + 1) % size]!, fill: correct.fill },
    { shape: shapes[(row + 1) % size]!, fill: fills[(col + 1) % size]! },
  ];
  const opts = mix(rng, correct, wrong);
  cells[hole] = { label: 'missing piece', text: '?', empty: true };
  return {
    steps: [{ prompt: 'Which piece is missing?', scene: { cols: size, cells }, items: opts.list.map((g) => glyphItem(g)), cols: opts.list.length, mode: 'one', answer: [opts.at] }],
    explanation: `Each row keeps one shape and each column one fill, so the gap is a ${glyphName(correct)}.`,
  };
};

/** O4: count one shape among others. */
export const countQuickly: Template = (p, rng, boost) => {
  const total = num(p, 'total') + boost * 2;
  const [target, ...others] = rng.sample(BASIC, 1 + num(p, 'kinds')) as Shape[];
  const count = rng.int(3, Math.min(7, total - 3));
  const cells = rng.shuffle([
    ...range(count).map(() => shapeItem(target!)),
    ...range(total - count).map((i) => shapeItem(others[i % others.length]!)),
  ]);
  const wrong = rng.sample([count - 2, count - 1, count + 1, count + 2].filter((v) => v > 0), 3);
  const opts = mix(rng, count, wrong);
  return {
    steps: [{ prompt: `How many ${target}s?`, scene: { cols: 4, cells }, items: opts.list.map(textItem), cols: 4, mode: 'one', answer: [opts.at] }],
    explanation: `There were ${count} ${target}s.`,
  };
};

/** O5: everything turns one way except one. */
export const differentMovement: Template = (p, rng, boost) => {
  const n = Math.min(9, num(p, 'count') + boost);
  const speed = num(p, 'speed') * rng.pick([1, -1]);
  const at = rng.int(0, n - 1);
  const items = range(n).map((i) =>
    glyphItem({ shape: 'arrow', rot: rng.int(0, 7) * 45, spin: i === at ? -speed : speed }, `spinner ${i + 1}, turning ${(i === at ? -speed : speed) > 0 ? 'clockwise' : 'counter-clockwise'}`),
  );
  return {
    steps: [{ prompt: 'Tap the one turning the other way', items, cols: 3, mode: 'one', answer: [at] }],
    explanation: `One arrow turned ${speed > 0 ? 'counter-clockwise' : 'clockwise'} while the rest did the opposite.`,
  };
};

/** O6: repeating sequence or steadily rotating arrow. */
export const patternContinue: Template = (p, rng) => {
  let seq: Glyph[];
  let correct: Glyph;
  let wrong: Glyph[];
  let why: string;
  if (p.rule === 'turn') {
    const start = rng.int(0, 3) * 90;
    const turn = rng.pick([90, -90]);
    const at = (i: number): Glyph => ({ shape: 'arrow', rot: (((start + turn * i) % 360) + 360) % 360 });
    seq = range(5).map(at);
    correct = at(5);
    wrong = [90, 180, 270].map((d) => ({ shape: 'arrow', rot: (correct.rot! + d) % 360 }));
    why = `The arrow turns a quarter ${turn > 0 ? 'clockwise' : 'counter-clockwise'} each time.`;
  } else {
    const period = num(p, 'period');
    const unit = rng.sample(BASIC, period);
    const length = period * 2 + 1;
    seq = range(length).map((i) => ({ shape: unit[i % period]! }));
    correct = { shape: unit[length % period]! };
    const rest = SHAPES.filter((s) => s !== correct.shape);
    wrong = rng.sample(rest, 3).map((shape) => ({ shape }));
    why = `The group of ${period} shapes repeats.`;
  }
  const opts = mix(rng, correct, wrong);
  const cells: Item[] = [...seq.map((g) => glyphItem(g)), { label: 'next item', text: '?', empty: true }];
  const label = (g: Glyph) => (g.shape === 'arrow' ? `arrow turned ${g.rot}` : glyphName(g));
  return {
    steps: [{ prompt: 'What comes next?', scene: { cols: cells.length, cells }, items: opts.list.map((g) => glyphItem(g, label(g))), cols: 4, mode: 'one', answer: [opts.at] }],
    explanation: why,
  };
};
