import { describe, expect, it } from 'vitest';
import { FILES, flipH, flipV, KEY_LEFT, KEY_RIGHT, lettering, shift, stack, type Evidence } from '../src/files/cases';

const ev = <K extends Evidence['kind']>(file: number, kind: K) => FILES[file]!.evidence.find((e) => e.kind === kind) as Extract<Evidence, { kind: K }>;
const note = (file: number, title: string) => (FILES[file]!.evidence.find((e) => e.title === title) as Extract<Evidence, { kind: 'note' }>).lines;

// Each password is re-derived from what the player is shown.
describe('lamplighter files', () => {
  it('I: the scraps make four words, one of them the password', () => {
    const p = ev(0, 'halves').pieces;
    for (const w of ['LANTERN', 'CANDLE', 'WINDOW', 'HARBOR']) expect(p.some((a) => p.some((b) => a + b === w))).toBe(true);
    expect(p).toHaveLength(8);
  });
  it('II: hour hands in walking order', () => {
    const clocks = ev(1, 'clocks').clocks;
    const walk = ['Cellar', 'Kitchen', 'Attic', 'Study', 'Hall'];
    expect(walk.map((r) => String.fromCharCode(64 + clocks.find((c) => c.room === r)!.hour)).join('')).toBe(FILES[1]!.answer);
  });
  it('III: only the right orientation shows the word', () => {
    const { a, b } = ev(2, 'plates');
    const views = [b, flipH(b), flipV(b), flipV(flipH(b))].map((v) => stack(a, v).join());
    expect(views.filter((v) => v === lettering(FILES[2]!.answer).join())).toHaveLength(1);
    expect(views[3]).toBe(lettering('RAVEN').join());
  });
  it('IV: walking the reversed route lights the password', () => {
    const { grid, start } = ev(3, 'route');
    let [r, c] = [Math.floor(start / 6), start % 6];
    let word = '';
    for (const line of note(3, 'Route')) {
      for (const [, dir, count] of line.matchAll(/(North|South|East|West) (\d)/g)) {
        const n = Number(count);
        // opposite: north walks down, east walks left
        if (dir === 'North') r += n;
        else if (dir === 'South') r -= n;
        else if (dir === 'East') c -= n;
        else c += n;
        expect(r >= 0 && r < 6 && c >= 0 && c < 6).toBe(true);
      }
      word += grid[r]![c];
    }
    expect(word).toBe(FILES[3]!.answer);
  });
  it('V: the wheel reveals the acrostic instruction', () => {
    expect(shift(ev(4, 'wheel').cipher, -FILES[3]!.answer.length)).toContain('FIRST LETTER OF EACH LINE');
    expect(note(4, 'Harbour log').map((l) => l[0]).join('')).toBe(FILES[4]!.answer);
  });
  it('VI: the two key halves read the lid', () => {
    const key = new Map<string, string>(KEY_LEFT);
    const right = ['H', 'I', 'D']; // after G, 9th letter, first of DOOR
    KEY_RIGHT.forEach(([g], i) => key.set(g, right[i]!));
    expect(ev(5, 'glyphs').message.map((g) => key.get(g)).join('')).toBe(FILES[5]!.answer);
  });
  it('VII: exactly one set of five switches lights every lamp', () => {
    const { labels, wires } = ev(6, 'switches');
    const found: string[] = [];
    for (let m = 0; m < 1 << labels.length; m++) {
      const used = labels.map((_, i) => i).filter((i) => (m >> i) & 1);
      const lit = [0, 1, 2, 3, 4, 5].every((l) => used.filter((s) => wires[s]!.includes(l)).length % 2 === 1);
      if (lit && used.length === 5) found.push(used.map((i) => labels[i]).join(''));
    }
    expect(found).toEqual([FILES[6]!.answer]);
  });
  it('VIII: letters from earlier passwords', () => {
    const at = (file: number, n: number) => FILES[file]!.answer.at(n)!;
    expect(at(0, 3) + at(3, 2) + at(6, 2) + at(6, -1) + at(5, 3)).toBe(FILES[7]!.answer);
  });
});
