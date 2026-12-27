// "Liar grid": hidden traps, neighbour-counting sensors, and exactly one sensor that lies.
// Every puzzle is verified against all legal trap layouts, so it has exactly one solution.
import { createRng } from '../engine/rng';

export const TIERS = {
  analyst: { name: 'Analyst', size: 5, perLine: 1, spare: 1 },
  expert: { name: 'Expert', size: 6, perLine: 2, spare: 3 },
  master: { name: 'Master', size: 6, perLine: 2, spare: 0 },
} as const;
export type Tier = keyof typeof TIERS;

export interface Sensor { cell: number; value: number }
export interface Puzzle {
  tier: Tier;
  size: number;
  perLine: number;
  sensors: Sensor[];
  /** cell index of the sensor whose number is false */
  liar: number;
  /** cell indices, ascending */
  traps: number[];
}

const bits = (v: number): number => {
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

export function neighbours(cell: number, size: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  for (let y = r - 1; y <= r + 1; y++)
    for (let x = c - 1; x <= c + 1; x++)
      if ((x !== c || y !== r) && x >= 0 && y >= 0 && x < size && y < size) out.push(y * size + x);
  return out;
}

interface Layouts { lo: Int32Array; hi: Int32Array }
const cache = new Map<string, Layouts>();

/** Every way to put `k` traps in each row and column, as two 32-bit masks. */
export function layouts(size: number, k: number): Layouts {
  const key = `${size}:${k}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rows: number[] = [];
  for (let m = 0; m < 1 << size; m++) if (bits(m) === k) rows.push(m);
  const lo: number[] = [];
  const hi: number[] = [];
  const used = new Array<number>(size).fill(0);
  const walk = (r: number, a: number, b: number) => {
    if (r === size) {
      lo.push(a);
      hi.push(b);
      return;
    }
    for (const row of rows) {
      let ok = true;
      for (let c = 0; c < size && ok; c++) {
        const n = used[c]! + ((row >> c) & 1);
        ok = n <= k && k - n <= size - r - 1;
      }
      if (!ok) continue;
      let na = a;
      let nb = b;
      for (let c = 0; c < size; c++) {
        if (!((row >> c) & 1)) continue;
        used[c]!++;
        const i = r * size + c;
        if (i < 32) na |= 1 << i;
        else nb |= 1 << (i - 32);
      }
      walk(r + 1, na, nb);
      for (let c = 0; c < size; c++) used[c]! -= (row >> c) & 1;
    }
  };
  walk(0, 0, 0);
  const out = { lo: Int32Array.from(lo), hi: Int32Array.from(hi) };
  cache.set(key, out);
  return out;
}

/** 1 for every layout where this sensor's number would be false. */
function disagreement(s: Sensor, size: number, all: Layouts): Uint8Array {
  let a = 0;
  let b = 0;
  for (const n of neighbours(s.cell, size)) {
    if (n < 32) a |= 1 << n;
    else b |= 1 << (n - 32);
  }
  const self = s.cell < 32 ? 1 << s.cell : 0;
  const selfHi = s.cell < 32 ? 0 : 1 << (s.cell - 32);
  const out = new Uint8Array(all.lo.length);
  for (let i = 0; i < out.length; i++) {
    const lo = all.lo[i]!;
    const hi = all.hi[i]!;
    // A sensor never sits on a trap: such layouts are impossible, not merely a lie.
    out[i] = lo & self || hi & selfHi ? 100 : bits(lo & a) + bits(hi & b) === s.value ? 0 : 1;
  }
  return out;
}

export function generate(tier: Tier, seed: number): Puzzle {
  const { size, perLine, spare } = TIERS[tier];
  const all = layouts(size, perLine);
  const rng = createRng(seed);
  for (;;) {
    const sol = rng.int(0, all.lo.length - 1);
    const isTrap = (i: number) => (i < 32 ? (all.lo[sol]! >>> i) & 1 : (all.hi[sol]! >>> (i - 32)) & 1) === 1;
    const traps: number[] = [];
    const sensors: Sensor[] = [];
    for (let i = 0; i < size * size; i++) {
      if (isTrap(i)) traps.push(i);
      else sensors.push({ cell: i, value: neighbours(i, size).filter(isTrap).length });
    }
    const liar = rng.pick(sensors);
    const max = neighbours(liar.cell, size).length;
    liar.value += liar.value === 0 ? 1 : liar.value === max || rng.next() < 0.5 ? -1 : 1;

    const miss = new Map(sensors.map((s) => [s.cell, disagreement(s, size, all)]));
    const total = new Uint16Array(all.lo.length);
    for (const m of miss.values()) for (let i = 0; i < total.length; i++) total[i] += m[i]!;
    const uniqueWithout = (m: Uint8Array | null) => {
      for (let i = 0; i < total.length; i++) if (i !== sol && total[i]! - (m ? m[i]! : 0) === 1) return false;
      return true;
    };
    if (!uniqueWithout(null)) continue;

    let kept = sensors.slice();
    // Spare sensors are chosen up front: adding a clue back could open a second solution.
    for (const s of rng.shuffle(sensors.filter((s) => s.cell !== liar.cell)).slice(spare)) {
      const m = miss.get(s.cell)!;
      // Removing a sensor also allows a trap on its cell.
      if (!uniqueWithout(m)) continue;
      for (let i = 0; i < total.length; i++) total[i] -= m[i]!;
      kept = kept.filter((x) => x !== s);
    }
    kept.sort((x, y) => x.cell - y.cell);
    return { tier, size, perLine, sensors: kept, liar: liar.cell, traps };
  }
}
