import type { Rng } from '../engine/rng';
import type { Item, Shape } from '../engine/types';
import { content as tx } from '../i18n';
import { BASIC, colsFor, glyphItem, mix, num, range, shapeItem, shapeName, textItem, type Template } from './helpers';

/** T1: chain of weight clues between shapes. */
export const shortLogic: Template = (p, rng, boost) => {
  const n = num(p, 'count') + (boost ? 1 : 0);
  const order = rng.sample(BASIC, n); // heaviest first
  const clues = range(n - 1).map((i) =>
    p.mixed && rng.next() < 0.5 ? tx().lighter(shapeName(order[i + 1]!), shapeName(order[i]!)) : tx().heavier(shapeName(order[i]!), shapeName(order[i + 1]!)),
  );
  const askLightest = rng.next() < 0.5;
  const correct = askLightest ? order[n - 1]! : order[0]!;
  const shown = rng.shuffle(order);
  return {
    steps: [{
      prompt: tx().whichWeight(askLightest),
      scene: { cols: 1, cells: rng.shuffle(clues).map((text) => ({ label: text, text })) },
      items: shown.map((s) => shapeItem(s)),
      cols: colsFor(n),
      mode: 'one',
      answer: [shown.indexOf(correct)],
    }],
    explanation: tx().weightOrder(tx().list(order.map(shapeName))),
  };
};

/** T2: one clearly defined numeric rule, shown with five terms. */
export const numberPattern: Template = (p, rng) => {
  let seq: number[];
  let why: string;
  if (p.rule === 'double') {
    const a = rng.int(1, 5);
    seq = range(6).map((i) => a * 2 ** i);
    why = tx().doubles;
  } else if (p.rule === 'grow') {
    const a = rng.int(1, 9);
    const d = rng.int(1, 3);
    let v = a;
    seq = range(6).map((i) => (v += i ? d + i - 1 : 0));
    why = tx().stepGrows(d);
  } else {
    const d = rng.int(2, 9) * (p.rule === 'down' ? -1 : 1);
    const a = p.rule === 'down' ? rng.int(60, 99) : rng.int(1, 20);
    seq = range(6).map((i) => a + d * i);
    why = tx().adds(d);
  }
  const next = seq[5]!;
  const step = Math.abs(seq[5]! - seq[4]!);
  const wrong = [...new Set([next + 1, next - 1, next + 2, next - step, next + step, next - 2])]
    .filter((v) => v > 0 && v !== next);
  const opts = mix(rng, next, rng.sample(wrong, 3));
  return {
    steps: [{ prompt: tx().nextNumber, scene: { cols: 6, cells: [...seq.slice(0, 5).map(textItem), { label: tx().unknown, text: '?', empty: true }] }, items: opts.list.map(textItem), cols: 4, mode: 'one', answer: [opts.at] }],
    explanation: tx().nextIs(why, next),
  };
};

export const rotateCells = (on: readonly number[], n: number, turns: number): number[] => {
  let out = on.slice();
  for (let t = 0; t < ((turns % 4) + 4) % 4; t++) out = out.map((i) => (i % n) * n + (n - 1 - Math.floor(i / n)));
  return out.sort((a, b) => a - b);
};
export const mirrorCells = (on: readonly number[], n: number): number[] =>
  on.map((i) => Math.floor(i / n) * n + (n - 1 - (i % n))).sort((a, b) => a - b);

/** T3: pick the clockwise rotation of a grid figure. */
export const spatialRotation: Template = (p, rng) => {
  const n = 3;
  const turns = num(p, 'turns');
  const size = num(p, 'cells');
  const key = (c: readonly number[]) => c.join('.');
  let base: number[];
  // A figure is usable only if its 4 rotations and 4 mirrored rotations are all different.
  do {
    base = rng.sample(range(9), size).sort((a, b) => a - b);
  } while (new Set(range(4).flatMap((t) => [key(rotateCells(base, n, t)), key(rotateCells(mirrorCells(base, n), n, t))])).size !== 8);
  const correct = rotateCells(base, n, turns);
  const wrong = rng.sample([
    rotateCells(base, n, turns + 2),
    rotateCells(base, n, turns + 1),
    rotateCells(mirrorCells(base, n), n, turns),
    rotateCells(mirrorCells(base, n), n, turns + 1),
  ], 3);
  const opts = mix(rng, correct, wrong);
  const item = (on: number[], label: string): Item => ({ label, grid: { n, on } });
  const words = tx().turnWords(turns);
  return {
    steps: [{ prompt: tx().turnIt(words), scene: { cols: 1, cells: [item(base, tx().figure(base.map((i) => i + 1)))] }, items: opts.list.map((cells, i) => item(cells, tx().optionCells(i + 1, cells.map((v) => v + 1)))), cols: 2, mode: 'one', answer: [opts.at] }],
    explanation: tx().turnedWhy(words),
  };
};

/** T4: arrange items by a stated property. */
export const ordering: Template = (p, rng, boost) => {
  const n = Math.min(5, num(p, 'count') + boost);
  let items: Item[];
  let keys: number[];
  let prompt: string;
  if (p.by === 'sides') {
    const sided: [Shape, number][] = [['triangle', 3], ['square', 4], ['pentagon', 5], ['hexagon', 6]];
    const chosen = rng.sample(sided, Math.min(4, n));
    items = chosen.map(([shape]) => shapeItem(shape));
    keys = chosen.map(([, k]) => k);
    prompt = tx().bySides;
  } else {
    const sizes = rng.sample([0.4, 0.6, 0.85, 1.1, 1.4], n);
    const shape = rng.pick(BASIC);
    items = sizes.map((size) => glyphItem({ shape, size }, tx().sized(shapeName(shape), Math.round(size * 100))));
    keys = sizes;
    prompt = tx().bySize;
  }
  const answer = range(keys.length).sort((a, b) => keys[a]! - keys[b]!);
  return { steps: [{ prompt, items, cols: colsFor(keys.length), mode: 'order', answer }], explanation: p.by === 'sides' ? tx().orderSides : tx().orderSize };
};

/** Positions (0-based) still possible after "not under X" clues. */
export const candidates = (cups: number, excluded: readonly number[]): number[] =>
  range(cups).filter((i) => !excluded.includes(i));

/** T5: eliminate cups until one remains. */
export const oneStepDeduction: Template = (p, rng, boost) => {
  const cups = num(p, 'cups') + (boost ? 1 : 0);
  const at = rng.int(0, cups - 1);
  const excluded = rng.shuffle(range(cups).filter((i) => i !== at));
  const clues: string[] = [];
  if (p.style === 'range') {
    if (at > 0) clues.push(tx().starRight(at));
    if (at < cups - 1) clues.push(tx().starLeft(at + 2));
  } else {
    clues.push(...excluded.map((i) => tx().starNot(i + 1)));
  }
  return {
    steps: [{
      prompt: tx().whichCup,
      scene: { cols: 1, cells: clues.map((text) => ({ label: text, text })) },
      items: range(cups).map((i) => textItem(i + 1)),
      cols: cups,
      mode: 'one',
      answer: [at],
    }],
    explanation: tx().onlyCup(at + 1),
  };
};

type Cell = [number, number];
const normalise = (cells: Cell[]): Cell[] => {
  const x = Math.min(...cells.map((c) => c[0]));
  const y = Math.min(...cells.map((c) => c[1]));
  return cells.map(([a, b]): Cell => [a - x, b - y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const orientations = (piece: Cell[]): Cell[][] => {
  let cur = piece;
  return range(4).map(() => (cur = normalise(cur.map(([x, y]): Cell => [-y, x]))));
};

/** Can the two pieces (rotation allowed, no flipping, no overlap) exactly cover the target? */
export function canTile(target: readonly number[], a: readonly number[], b: readonly number[], n = 3): boolean {
  if (a.length + b.length !== target.length) return false;
  const want = new Set(target);
  const cells = (on: readonly number[]) => normalise(on.map((i): Cell => [i % n, Math.floor(i / n)]));
  const placements = (piece: readonly number[]) =>
    orientations(cells(piece)).flatMap((o) =>
      range(n * n).flatMap((at) => {
        const placed = o.map(([x, y]) => {
          const px = x + (at % n);
          const py = y + Math.floor(at / n);
          return px < n && py < n ? py * n + px : -1;
        });
        return placed.every((c) => want.has(c)) ? [placed] : [];
      }),
    );
  const second = placements(b);
  return placements(a).some((pa) => second.some((pb) => pb.every((c) => !pa.includes(c))));
}

/** Rotation- and position-independent identity of a piece. */
const pieceKey = (on: readonly number[]): string =>
  orientations(normalise(on.map((i): Cell => [i % 3, Math.floor(i / 3)]))).map((o) => o.join(';')).sort()[0]!;

const connected = (rng: Rng, within: readonly number[], size: number, n = 3): number[] => {
  const out = [rng.pick(within)];
  while (out.length < size) {
    const next = within.filter((c) => !out.includes(c) && out.some((o) =>
      (Math.abs(o - c) === n) || (Math.abs(o - c) === 1 && Math.floor(o / n) === Math.floor(c / n))));
    if (!next.length) break;
    out.push(rng.pick(next));
  }
  return out.sort((a, b) => a - b);
};

const isConnected = (cells: readonly number[], rng: Rng) => connected(rng, cells, cells.length).length === cells.length;

/** T6: choose the pair of pieces that forms the target shape. */
export const shapeConstruction: Template = (p, rng) => {
  const size = num(p, 'cells');
  const all = range(9);
  for (;;) {
    const target = connected(rng, all, size);
    const first = connected(rng, target, 4);
    const second = target.filter((c) => !first.includes(c));
    if (first.length + second.length !== size || !isConnected(second, rng)) continue;
    const wrong: [number[], number[]][] = [];
    const seen = new Set<string>([`${pieceKey(first)}|${pieceKey(second)}`]);
    for (let tries = 0; tries < 200 && wrong.length < 3; tries++) {
      const a = connected(rng, all, first.length);
      const b = connected(rng, all, second.length);
      if (a.length !== first.length || b.length !== second.length) continue;
      const key = `${pieceKey(a)}|${pieceKey(b)}`;
      if (!seen.has(key) && !canTile(target, a, b)) {
        seen.add(key);
        wrong.push([a, b]);
      }
    }
    if (wrong.length < 3) continue;
    const opts = mix(rng, [first, second] as [number[], number[]], wrong);
    // Both pieces share one 3x7 drawing: left piece, one empty column, right piece.
    const item = ([a, b]: [number[], number[]], i: number): Item => ({
      label: tx().pieces(i + 1, a.map((v) => v + 1), b.map((v) => v + 1)),
      grid: { n: 7, on: [...a.map((v) => Math.floor(v / 3) * 7 + (v % 3)), ...b.map((v) => Math.floor(v / 3) * 7 + (v % 3) + 4)] },
    });
    return {
      steps: [{ prompt: tx().whichPieces, scene: { cols: 1, cells: [{ label: tx().targetCells(target.map((v) => v + 1)), grid: { n: 3, on: target } }] }, items: opts.list.map(item), cols: 2, mode: 'one', answer: [opts.at] }],
      explanation: tx().fits(opts.at + 1),
    };
  }
};

