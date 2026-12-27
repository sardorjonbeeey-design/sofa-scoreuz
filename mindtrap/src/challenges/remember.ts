import type { Item, Shape } from '../engine/types';
import { BASIC, SHAPES, colsFor, mix, num, range, shapeItem, textItem, where, type Template } from './helpers';

const names = (list: readonly Shape[]) => list.join(', ');

/** M1: reproduce a symbol sequence from a fixed palette. */
export const symbolSequence: Template = (p, rng, boost) => {
  const length = num(p, 'length') + boost;
  const palette = rng.sample(BASIC, 4);
  const seq: Shape[] = [];
  while (seq.length < length) {
    const s = rng.pick(palette);
    if (s !== seq[seq.length - 1]) seq.push(s);
  }
  return {
    steps: [{
      show: { scene: { cols: length, cells: seq.map((s) => shapeItem(s)) }, ms: 1200 + length * 700, caption: 'Memorise, left to right' },
      prompt: `Repeat the ${length} symbols`,
      items: palette.map((s) => shapeItem(s)),
      cols: 4,
      mode: 'order',
      answer: seq.map((s) => palette.indexOf(s)),
    }],
    explanation: `The sequence was ${names(seq)}.`,
  };
};

/** M2: where was a given object on the grid. */
export const positionMemory: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const shapes = rng.sample(SHAPES, n);
  const spots = rng.sample(range(9), n);
  const cells: Item[] = range(9).map(() => ({ label: 'empty', empty: true }));
  shapes.forEach((s, i) => (cells[spots[i]!] = shapeItem(s)));
  const ask = rng.int(0, n - 1);
  return {
    steps: [{
      show: { scene: { cols: 3, cells }, ms: 1500 + n * 550, caption: 'Remember the positions' },
      prompt: `Where was the ${shapes[ask]}?`,
      items: range(9).map((i) => ({ label: `cell ${i + 1}`, empty: true })),
      cols: 3,
      mode: 'one',
      answer: [spots[ask]!],
    }],
    explanation: `The ${shapes[ask]} was in row ${Math.floor(spots[ask]! / 3) + 1}, column ${(spots[ask]! % 3) + 1}.`,
  };
};

/** M3: one object is removed. */
export const whatDisappeared: Template = (p, rng, boost) => {
  const n = Math.min(7, num(p, 'count') + boost);
  const shapes = rng.sample(SHAPES, n);
  const gone = rng.pick(shapes);
  const left = rng.shuffle(shapes.filter((s) => s !== gone));
  const unseen = SHAPES.filter((s) => !shapes.includes(s));
  const distractors = rng.sample([...left, ...unseen], 3);
  const opts = mix(rng, gone, distractors);
  return {
    steps: [{
      show: { scene: { cols: colsFor(n), cells: shapes.map((s) => shapeItem(s)) }, ms: 1500 + n * 500, caption: 'Remember these' },
      prompt: 'Which one disappeared?',
      scene: { cols: colsFor(left.length), cells: left.map((s) => shapeItem(s)) },
      items: opts.list.map((s) => shapeItem(s)),
      cols: 4,
      mode: 'one',
      answer: [opts.at],
    }],
    explanation: `The ${gone} disappeared.`,
  };
};

/** M4: reproduce a numbered list order. */
export const orderRecall: Template = (p, rng, boost) => {
  const n = num(p, 'count') + boost;
  const list = rng.sample(SHAPES, n);
  const shuffled = rng.shuffle(list);
  return {
    steps: [{
      show: { scene: { cols: 1, cells: list.map((s, i) => ({ ...shapeItem(s), caption: `${i + 1}` })) }, ms: 1500 + n * 800, caption: 'Remember the order, top to bottom' },
      prompt: 'Tap them in the same order',
      items: shuffled.map((s) => shapeItem(s)),
      cols: colsFor(n),
      mode: 'order',
      answer: list.map((s) => shuffled.indexOf(s)),
    }],
    explanation: `The order was ${names(list)}.`,
  };
};

/** M5: recreate a filled-cell pattern. */
export const patternMemory: Template = (p, rng, boost) => {
  const n = num(p, 'size');
  const filled = num(p, 'cells') + boost;
  const on = rng.sample(range(n * n), filled).sort((a, b) => a - b);
  const cell = (lit: boolean, i: number): Item =>
    lit ? { ...shapeItem('square'), label: `cell ${i + 1}, filled` } : { label: `cell ${i + 1}`, empty: true };
  return {
    steps: [{
      show: { scene: { cols: n, cells: range(n * n).map((i) => cell(on.includes(i), i)) }, ms: 1500 + filled * 450, caption: 'Remember the filled cells' },
      prompt: `Tap the ${filled} cells that were filled`,
      items: range(n * n).map((i) => cell(false, i)),
      cols: n,
      mode: 'set',
      answer: on,
    }],
    explanation: `The filled cells were number ${on.map((i) => i + 1).join(', ')}, counting left to right.`,
  };
};

/** M6: remember shape-number pairs. */
export const pairRecall: Template = (p, rng, boost) => {
  const n = num(p, 'pairs') + (boost ? 1 : 0);
  const shapes = rng.sample(BASIC, n);
  const digits = rng.sample(range(9).map((i) => i + 1), Math.max(n, 4));
  const ask = rng.int(0, n - 1);
  const options = rng.shuffle([digits[ask]!, ...rng.sample(digits.filter((_, i) => i !== ask), 3)]);
  const cells = shapes.map((s, i): Item => ({ ...shapeItem(s), label: `${s} with ${digits[i]}`, caption: String(digits[i]) }));
  return {
    steps: [{
      show: { scene: { cols: colsFor(n), cells }, ms: 1800 + n * 800, caption: 'Remember each pair' },
      prompt: `Which number was with the ${shapes[ask]}?`,
      scene: { cols: 1, cells: [shapeItem(shapes[ask]!)] },
      items: options.map(textItem),
      cols: 4,
      mode: 'one',
      answer: where(options, (v) => v === digits[ask]),
    }],
    explanation: `The ${shapes[ask]} was paired with ${digits[ask]}.`,
  };
};
