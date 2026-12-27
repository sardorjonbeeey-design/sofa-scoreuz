// One-glance, one-tap micro challenges. Pure data: the screen never decides what is correct.
import type { Rng } from '../engine/rng';
import type { Color, Dir, Shape } from '../engine/types';

export const KINDS = ['tap', 'odd', 'not', 'arrow', 'freeze', 'number', 'logic', 'read', 'count', 'math'] as const;
export type Kind = (typeof KINDS)[number];

export interface Art { shape: Shape; color: Color; rot?: number; size?: number; hollow?: boolean }
export interface Choice { label: string; art?: Art[]; text?: string; textScale?: number; dir?: Dir }

export interface Task {
  kind: Kind;
  prompt: string;
  /** true when the rule inverts what instinct would do */
  trap: boolean;
  stimulus?: Choice;
  choices: Choice[];
  cols: number;
  /** any of these indices is correct; empty means the right move is not to touch */
  answer: number[];
  /** multiplier on the level's time budget */
  pace: number;
}

export const INFO: Record<Kind, { title: string; how: string }> = {
  tap: { title: 'CONJUNCTION', how: 'Match both properties: fill and shape.' },
  odd: { title: 'DEVIATION', how: 'One element is rotated. Find it.' },
  not: { title: 'NEITHER / NOR', how: 'Tap the only item with none of the named properties.' },
  arrow: { title: 'INVERSION', how: 'SAME: follow the arrow. OPPOSITE: go the other way.' },
  freeze: { title: 'RESTRAINT', how: 'When told not to touch, do nothing.' },
  number: { title: 'INTERFERENCE', how: 'Type size lies. Judge the value.' },
  logic: { title: 'DEDUCTION', how: 'Chain the two statements.' },
  read: { title: 'CONFLICT', how: 'SEE means the drawing. READ means the word.' },
  count: { title: 'ENUMERATION', how: 'Count only items matching both properties.' },
  math: { title: 'ARITHMETIC', how: 'Respect the order of operations.' },
};

const SHAPES: readonly Shape[] = ['circle', 'square', 'triangle', 'star', 'cross', 'diamond'];
export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const num = (v: number, textScale = 1): Choice => ({ label: String(v), text: String(v), textScale });
const indices = <T,>(list: readonly T[], test: (v: T) => boolean) => list.flatMap((v, i) => (test(v) ? [i] : []));

const fillName = (hollow: boolean) => (hollow ? 'HOLLOW' : 'SOLID');
const artChoice = (a: Art): Choice => ({ label: `${a.hollow ? 'hollow' : 'solid'} ${a.shape}`, art: [a] });
/** `n` distinct-looking values that include `v` and sit close to it. */
const near = (rng: Rng, v: number, offsets: readonly number[]) => rng.shuffle([v, ...rng.sample(offsets, 3).map((d) => v + d)]);

/** `heat` 0..1 enlarges the grid and deepens the rules as play speeds up. */
export function makeTask(kind: Kind, rng: Rng, heat = 0): Task {
  const n = heat > 0.66 ? 16 : heat > 0.33 ? 12 : 9;
  const cols = n === 9 ? 3 : 4;
  const base = { kind, trap: false, cols, pace: 1 };
  const item = (shape: Shape, hollow: boolean): Art => ({ shape, hollow, color: 'white' });
  /** A target plus distractors, each drawn by `other`, shuffled. */
  const field = (target: Art, other: (i: number) => Art) => {
    const list = rng.shuffle([target, ...range(n - 1).map(other)]);
    return { choices: list.map(artChoice), answer: [list.indexOf(target)] };
  };
  switch (kind) {
    case 'tap': {
      const shape = rng.pick(SHAPES);
      const hollow = rng.next() < 0.5;
      const rest = SHAPES.filter((s) => s !== shape);
      // Half the distractors share the shape, half share the fill: neither cue alone is enough.
      return { ...base, pace: 1.15, prompt: `${fillName(hollow)} ${shape.toUpperCase()}`, ...field(item(shape, hollow), (i) => (i % 2 ? item(shape, !hollow) : item(rng.pick(rest), hollow))) };
    }
    case 'odd': {
      const shape = rng.pick<Shape>(['arrow', 'triangle']);
      const rot = rng.int(0, 7) * 45;
      const delta = heat > 0.33 ? 45 : 90;
      const at = rng.int(0, n - 1);
      const choices = range(n).map((i) => {
        const turn = i === at ? (rot + delta) % 360 : rot;
        return { label: `${shape} turned ${turn}`, art: [{ shape, color: 'white' as const, rot: turn }] };
      });
      return { ...base, pace: 1.1, prompt: 'ONE IS OFF', choices, answer: [at] };
    }
    case 'not': {
      const bad = rng.pick(SHAPES);
      const badFill = rng.next() < 0.5;
      const rest = SHAPES.filter((s) => s !== bad);
      const target = item(rng.pick(rest), !badFill);
      return {
        ...base, trap: true, pace: 1.3, prompt: `NEITHER ${fillName(badFill)} NOR ${bad.toUpperCase()}`,
        ...field(target, (i) => (i % 2 ? item(bad, rng.next() < 0.5) : item(rng.pick(rest), badFill))),
      };
    }
    case 'arrow': {
      const shown = rng.pick(DIRS);
      const flip = rng.next() < 0.5;
      const want = flip ? DIRS[(DIRS.indexOf(shown) + 2) % 4]! : shown;
      return {
        ...base, cols: 4, trap: flip, pace: 0.8, prompt: flip ? 'OPPOSITE' : 'SAME',
        stimulus: { label: `arrow ${shown}`, art: [{ shape: 'arrow', color: flip ? 'amber' : 'white', rot: ROT[shown] }] },
        choices: DIRS.map((d) => ({ label: d, dir: d, art: [{ shape: 'arrow', color: 'white', rot: ROT[d] }] })),
        answer: [DIRS.indexOf(want)],
      };
    }
    case 'freeze': {
      const still = rng.next() < 0.55;
      const shape = rng.pick(SHAPES);
      const hollow = rng.next() < 0.5;
      const rest = SHAPES.filter((s) => s !== shape);
      const list = rng.shuffle([item(shape, hollow), item(shape, !hollow), item(rng.pick(rest), hollow), item(rng.pick(rest), !hollow)]);
      const answer = still ? [] : indices(list, (a) => a.shape === shape && a.hollow === hollow);
      return { ...base, cols: 2, trap: still, pace: still ? 0.55 : 0.9, prompt: still ? 'DO NOT TOUCH' : `TOUCH ${fillName(hollow)} ${shape.toUpperCase()}`, choices: list.map(artChoice), answer };
    }
    case 'number': {
      const small = rng.next() < 0.5;
      const [a, b, c] = rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3) as [number, number, number];
      // Same three digits rearranged, so a glance is never enough.
      const values = rng.sample([100 * a + 10 * b + c, 100 * a + 10 * c + b, 100 * b + 10 * a + c, 100 * b + 10 * c + a, 100 * c + 10 * a + b, 100 * c + 10 * b + a], 4);
      const goal = small ? Math.min(...values) : Math.max(...values);
      const scales = values.map((v) => (v === goal ? 0.65 : 1.2));
      return { ...base, cols: 2, trap: true, pace: 1.3, prompt: small ? 'SMALLEST' : 'LARGEST', choices: values.map((v, i) => num(v, scales[i])), answer: [values.indexOf(goal)] };
    }
    case 'logic': {
      const names = rng.sample(['K', 'M', 'R', 'T', 'V', 'X'], 3) as [string, string, string];
      const [hi, mid, lo] = names;
      const first = rng.next() < 0.5 ? `${hi} > ${mid}` : `${mid} < ${hi}`;
      const second = rng.next() < 0.5 ? `${mid} > ${lo}` : `${lo} < ${mid}`;
      const askLow = rng.next() < 0.5;
      const options = rng.shuffle(names);
      return {
        ...base, cols: 3, pace: 1.6, prompt: askLow ? 'WHICH IS LOWEST?' : 'WHICH IS HIGHEST?',
        stimulus: { label: `${first}, ${second}`, text: rng.shuffle([first, second]).join('   ·   ') },
        choices: options.map((v) => ({ label: v, text: v })), answer: [options.indexOf(askLow ? lo : hi)],
      };
    }
    case 'read': {
      const see = rng.next() < 0.5;
      const [drawn, written] = rng.sample(SHAPES, 2) as [Shape, Shape];
      const others = rng.sample(SHAPES.filter((s) => s !== drawn && s !== written), 4);
      const options = rng.shuffle([drawn, written, ...others]);
      return {
        ...base, cols: 3, trap: true, pace: 1.2, prompt: see ? 'WHAT YOU SEE' : 'WHAT YOU READ',
        stimulus: { label: `drawing of ${drawn}, word ${written}`, art: [item(drawn, false)], text: written.toUpperCase() },
        choices: options.map((s) => ({ label: s, art: [item(s, false)] })), answer: [options.indexOf(see ? drawn : written)],
      };
    }
    case 'count': {
      const shape = rng.pick(SHAPES);
      const hollow = rng.next() < 0.5;
      const count = rng.int(3, 6);
      const total = 12 + Math.round(heat * 4);
      const rest = SHAPES.filter((s) => s !== shape);
      const list = rng.shuffle([
        ...range(count).map(() => item(shape, hollow)),
        ...range(total - count).map((i) => (i % 2 ? item(shape, !hollow) : item(rng.pick(rest), hollow))),
      ]);
      const options = near(rng, count, [-2, -1, 1, 2]).sort((x, y) => x - y);
      return {
        ...base, cols: 4, pace: 2.1, prompt: `HOW MANY ${fillName(hollow)} ${shape.toUpperCase()}S?`,
        stimulus: { label: list.map((x) => `${x.hollow ? 'hollow' : 'solid'} ${x.shape}`).join(', '), art: list },
        choices: options.map((v) => num(v)), answer: [options.indexOf(count)],
      };
    }
    case 'math': {
      const a = rng.int(3, 9);
      const b = rng.int(3, 9);
      const c = rng.int(2, 9);
      const minus = rng.next() < 0.5;
      // The addend comes first so reading left to right gives the wrong result.
      const value = minus ? a * b - c : c + a * b;
      const options = near(rng, value, [-10, -2, -1, 1, 2, 10]);
      return { ...base, cols: 4, pace: 2, prompt: minus ? `${a} × ${b} − ${c}` : `${c} + ${a} × ${b}`, choices: options.map((v) => num(v)), answer: [options.indexOf(value)] };
    }
  }
}
