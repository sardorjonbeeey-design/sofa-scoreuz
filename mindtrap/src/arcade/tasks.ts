// One-glance, one-tap micro challenges. Pure data: the screen never decides what is correct.
import type { Rng } from '../engine/rng';
import type { Color, Dir, Shape } from '../engine/types';

export const KINDS = ['tap', 'odd', 'not', 'arrow', 'freeze', 'number', 'read', 'count', 'math'] as const;
export type Kind = (typeof KINDS)[number];

export interface Art { shape: Shape; color: Color; rot?: number; size?: number }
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
  tap: { title: 'FIND IT', how: 'Tap the shape it names.' },
  odd: { title: 'ODD ONE', how: 'One points a different way. Tap it.' },
  not: { title: 'DON’T!', how: 'Tap anything EXCEPT the named shape.' },
  arrow: { title: 'MIRROR', how: 'SAME: follow the arrow. OPPOSITE: go the other way.' },
  freeze: { title: 'FREEZE!', how: 'When it says DON’T TOUCH, do nothing.' },
  number: { title: 'BIG LIE', how: 'Big letters can hide small numbers. Judge the value.' },
  read: { title: 'WORD TRAP', how: 'SEE means the drawing. READ means the word.' },
  count: { title: 'COUNT', how: 'How many of that shape?' },
  math: { title: 'QUICK SUM', how: 'Solve it before the fuse burns out.' },
};

const SHAPES: readonly Shape[] = ['circle', 'square', 'triangle', 'star', 'cross', 'diamond'];
const COLORS: readonly Color[] = ['cyan', 'amber', 'lime', 'white'];
export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
const ROT: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const art = (rng: Rng, shape: Shape, extra: Partial<Art> = {}): Art => ({ shape, color: rng.pick(COLORS), ...extra });
const shapeChoice = (a: Art): Choice => ({ label: a.shape, art: [a] });
const num = (v: number, textScale = 1): Choice => ({ label: String(v), text: String(v), textScale });
const indices = <T,>(list: readonly T[], test: (v: T) => boolean) => list.flatMap((v, i) => (test(v) ? [i] : []));

/** `heat` 0..1 adds more choices as the game speeds up. */
export function makeTask(kind: Kind, rng: Rng, heat = 0): Task {
  const n = heat > 0.66 ? 9 : heat > 0.33 ? 6 : 4;
  const cols = n === 4 ? 2 : 3;
  const base = { kind, trap: false, cols, pace: 1 };
  switch (kind) {
    case 'tap': {
      const target = rng.pick(SHAPES);
      const shapes = rng.shuffle([target, ...range(n - 1).map(() => rng.pick(SHAPES.filter((s) => s !== target)))]);
      return { ...base, prompt: `TAP THE ${target.toUpperCase()}`, choices: shapes.map((s) => shapeChoice(art(rng, s))), answer: [shapes.indexOf(target)] };
    }
    case 'odd': {
      const shape = rng.pick<Shape>(['arrow', 'triangle']);
      const rot = rng.int(0, 3) * 90;
      const color = rng.pick(COLORS);
      const at = rng.int(0, n - 1);
      const choices = range(n).map((i) => {
        const turn = i === at ? (rot + 180) % 360 : rot;
        return { label: `${shape} turned ${turn}`, art: [{ shape, color, rot: turn }] };
      });
      return { ...base, prompt: 'FIND THE ODD ONE', choices, answer: [at] };
    }
    case 'not': {
      const bad = rng.pick(SHAPES);
      const good = rng.pick(SHAPES.filter((s) => s !== bad));
      const at = rng.int(0, n - 1);
      const shapes = range(n).map((i) => (i === at ? good : bad));
      return { ...base, trap: true, prompt: `DON’T TAP THE ${bad.toUpperCase()}`, choices: shapes.map((s) => shapeChoice(art(rng, s))), answer: [at] };
    }
    case 'arrow': {
      const shown = rng.pick(DIRS);
      const flip = rng.next() < 0.5;
      const want = flip ? DIRS[(DIRS.indexOf(shown) + 2) % 4]! : shown;
      return {
        ...base, cols: 4, trap: flip, prompt: flip ? 'OPPOSITE!' : 'SAME WAY',
        stimulus: { label: `arrow ${shown}`, art: [{ shape: 'arrow', color: flip ? 'amber' : 'cyan', rot: ROT[shown] }] },
        choices: DIRS.map((d) => ({ label: d, dir: d, art: [{ shape: 'arrow', color: 'white', rot: ROT[d] }] })),
        answer: [DIRS.indexOf(want)],
      };
    }
    case 'freeze': {
      const shapes = rng.sample(SHAPES, 4);
      const still = rng.next() < 0.6;
      const target = shapes[rng.int(0, 3)]!;
      return {
        ...base, cols: 2, trap: still, pace: still ? 0.6 : 1, prompt: still ? 'DON’T TOUCH!' : `TOUCH THE ${target.toUpperCase()}`,
        choices: shapes.map((s) => shapeChoice(art(rng, s))), answer: still ? [] : [shapes.indexOf(target)],
      };
    }
    case 'number': {
      const small = rng.next() < 0.35;
      const values = rng.sample(range(60).map((i) => i + 10), 3);
      const goal = small ? Math.min(...values) : Math.max(...values);
      // The wrong answers get the loudest type.
      const scales = values.map((v) => (v === goal ? 0.7 : 1.45));
      return { ...base, cols: 3, trap: true, pace: 1.1, prompt: small ? 'SMALLEST NUMBER' : 'BIGGEST NUMBER', choices: values.map((v, i) => num(v, scales[i])), answer: [values.indexOf(goal)] };
    }
    case 'read': {
      const see = rng.next() < 0.5;
      const [drawn, written] = rng.sample(SHAPES, 2) as [Shape, Shape];
      const others = rng.sample(SHAPES.filter((s) => s !== drawn && s !== written), 2);
      const options = rng.shuffle([drawn, written, ...others]);
      return {
        ...base, cols: 2, trap: true, pace: 1.25, prompt: see ? 'TAP WHAT YOU SEE' : 'TAP WHAT YOU READ',
        stimulus: { label: `drawing of ${drawn}, word ${written}`, art: [art(rng, drawn)], text: written.toUpperCase() },
        choices: options.map((s) => ({ label: s, art: [{ shape: s, color: 'white' }] })), answer: [options.indexOf(see ? drawn : written)],
      };
    }
    case 'count': {
      const target = rng.pick(SHAPES);
      const count = rng.int(2, 5);
      const total = count + rng.int(2, 4);
      const shapes = rng.shuffle([...range(count).map(() => target), ...range(total - count).map(() => rng.pick(SHAPES.filter((s) => s !== target)))]);
      return {
        ...base, cols: 4, pace: 1.5, prompt: `HOW MANY ${target.toUpperCase()}S?`,
        stimulus: { label: shapes.join(', '), art: shapes.map((s) => art(rng, s)) },
        choices: [2, 3, 4, 5].map((v) => num(v)), answer: [count - 2],
      };
    }
    case 'math': {
      const plus = rng.next() < 0.6;
      const a = rng.int(plus ? 3 : 9, plus ? 9 : 18);
      const b = rng.int(2, plus ? 9 : 8);
      const sum = plus ? a + b : a - b;
      const options = rng.shuffle([sum, sum + 1, sum - 1, sum + 2].filter((v, i, l) => l.indexOf(v) === i));
      return { ...base, cols: 4, pace: 1.4, prompt: `${a} ${plus ? '+' : '−'} ${b}`, choices: options.map((v) => num(v)), answer: [indices(options, (v) => v === sum)[0]!] };
    }
  }
}
