// "The Lamplighter Files": eight sealed files, each opened by a password found in its evidence.
import { createRng } from '../engine/rng';

export type Evidence =
  | { kind: 'note'; title: string; lines: string[] }
  | { kind: 'halves'; title: string; pieces: string[] }
  | { kind: 'clocks'; title: string; clocks: { room: string; hour: number; minute: number }[] }
  | { kind: 'plates'; title: string; a: string[]; b: string[] }
  | { kind: 'route'; title: string; grid: string[]; start: number }
  | { kind: 'wheel'; title: string; cipher: string }
  | { kind: 'glyphs'; title: string; message: string[] }
  | { kind: 'switches'; title: string; labels: string[]; wires: number[][] };

export interface CaseFile {
  title: string;
  brief: string;
  evidence: Evidence[];
  answer: string;
  hints: [string, string, string];
}

const FONT: Record<string, string[]> = {
  R: ['110', '101', '110', '101', '101'],
  A: ['010', '101', '111', '101', '101'],
  V: ['101', '101', '101', '101', '010'],
  E: ['111', '100', '110', '100', '111'],
  N: ['1001', '1101', '1111', '1011', '1001'],
};

/** Pixel rows of a word, letters separated by one blank column. */
export const lettering = (word: string): string[] =>
  Array.from({ length: 5 }, (_, r) => [...word].map((ch) => FONT[ch]![r]!).join('0'));

export const flipH = (rows: string[]) => rows.map((r) => [...r].reverse().join(''));
export const flipV = (rows: string[]) => rows.slice().reverse();
export const stack = (a: string[], b: string[]) => a.map((r, y) => [...r].map((v, x) => (v === b[y]![x] ? '0' : '1')).join(''));

/** Two plates of noise that only mean something on top of each other. Plate B is filed mirrored and upside down. */
function plates(word: string): { a: string[]; b: string[] } {
  const rng = createRng(1889);
  const art = lettering(word);
  const a = art.map((r) => [...r].map(() => (rng.next() < 0.5 ? '1' : '0')).join(''));
  return { a, b: flipV(flipH(stack(a, art))) };
}

export const shift = (text: string, by: number): string =>
  text.replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + by + 26) % 26) + 65));

/** Glyph key, torn in two. */
export const KEY_LEFT: [string, string][] = [['▲', 'O'], ['◆', 'R'], ['●', 'C']];
/** The other half never pairs a glyph with a letter directly. */
export const KEY_RIGHT: [string, string][] = [['■', 'the letter after G'], ['✚', 'the ninth letter'], ['★', 'the first letter of DUSK']];

export const FILES: CaseFile[] = [
  {
    title: 'The Torn Ledger',
    brief: 'The lamplighter vanished on Tuesday. He tore his own ledger before he left.',
    evidence: [
      { kind: 'halves', title: 'Ledger scraps', pieces: ['CAN', 'TERN', 'WIN', 'BOR', 'LAN', 'DOW', 'HAR', 'DLE'] },
      { kind: 'note', title: 'Margin note', lines: ['Mend every word.', 'One ships sleep in. One you look through.', 'Of the two that burn, take the one a gale cannot kill.'] },
    ],
    answer: 'LANTERN',
    hints: ['Join the scraps into four whole words.', 'Two of the words give light. One has glass around its flame.', 'The password is LANTERN.'],
  },
  {
    title: 'Five Stopped Clocks',
    brief: 'Every clock in his house stopped at a different time. None of them ran out.',
    evidence: [
      { kind: 'clocks', title: 'The clocks', clocks: [
        { room: 'Attic', hour: 4, minute: 40 }, { room: 'Cellar', hour: 2, minute: 10 }, { room: 'Hall', hour: 5, minute: 55 },
        { room: 'Kitchen', hour: 1, minute: 25 }, { room: 'Study', hour: 7, minute: 35 },
      ] },
      { kind: 'note', title: 'Housekeeper’s statement', lines: ['“I heard him walk the house.', 'Cellar first. Then the kitchen.', 'He went up to the attic, came down to the study, and left through the hall.”'] },
      { kind: 'note', title: 'Pencil scrawl', lines: ['The long hand lies. The short one spells.'] },
    ],
    answer: 'BADGE',
    hints: ['Only the hour hand matters, in the order he walked.', 'Turn each hour into a letter: 1 is A, 2 is B.', 'The password is BADGE.'],
  },
  {
    title: 'The Glass Plates',
    brief: 'Behind the badge: two photographic plates of pure static.',
    evidence: [
      { kind: 'plates', title: 'Plates A and B', ...plates('RAVEN') },
      { kind: 'note', title: 'Photographer’s label', lines: ['Plate B was filed carelessly.', 'Neither plate says anything alone.'] },
    ],
    answer: 'RAVEN',
    hints: ['Lay plate B over plate A.', 'Plate B needs turning both ways: mirror it and flip it.', 'The password is RAVEN.'],
  },
  {
    title: 'The Night Route',
    brief: 'The raven is painted on a street map. His lamp round is written underneath.',
    evidence: [
      { kind: 'route', title: 'Street map', start: 14, grid: ['KATOEB', 'RPLNBA', 'RIMDUF', 'CGOVHX', 'UOZJYW', 'QBFELT'] },
      { kind: 'note', title: 'Lamp round', lines: ['Start at the raven. Light a lamp where each leg ends.', 'W2 N1 · E3 S3 · N2 E1 · S1 W4 · N3 E3 · S3 E1'] },
      { kind: 'note', title: 'Warning', lines: ['His compass was mounted upside down:', 'when he wrote north he walked south, and east meant west.'] },
    ],
    answer: 'HARBOR',
    hints: ['Reverse every direction before you walk it.', 'Each pair between the dots is one leg. Read the letter where it ends: the first is H.', 'The password is HARBOR.'],
  },
  {
    title: 'The Brass Wheel',
    brief: 'At the harbour office: a cipher wheel and one line of nonsense.',
    evidence: [
      { kind: 'wheel', title: 'Cipher wheel', cipher: shift('READ THE FIRST LETTER OF EACH LINE IN THE HARBOUR LOG', 6) },
      { kind: 'note', title: 'Scratched on the rim', lines: ['Turn me back once for every letter of where your route ended.'] },
      { kind: 'note', title: 'Harbour log', lines: ['Calm water at dusk.', 'Oil delivered, two barrels.', 'Moon hidden by nine.', 'Pilot boat late again.', 'A stranger asked for the lamplighter.', 'Seals on the pier.', 'Storm glass falling.'] },
    ],
    answer: 'COMPASS',
    hints: ['Where did the route end? Count the letters of that password.', 'Turn the wheel back 6, then do what the message says.', 'The password is COMPASS.'],
  },
  {
    title: 'The Split Key',
    brief: 'Inside the compass lid, six marks. The key to them was torn down the middle.',
    evidence: [
      { kind: 'glyphs', title: 'Compass lid', message: ['▲', '◆', '●', '■', '✚', '★'] },
      { kind: 'note', title: 'Left half of the key', lines: KEY_LEFT.map(([g, l]) => `${g}  =  ${l}`) },
      { kind: 'note', title: 'Right half of the key', lines: KEY_RIGHT.map(([g, l]) => `${g}  is  ${l}`) },
    ],
    answer: 'ORCHID',
    hints: ['The two halves together cover all six marks.', 'Work out each letter on the right half, then read the lid left to right.', 'The password is ORCHID.'],
  },
  {
    title: 'The Switchboard',
    brief: 'The orchid house is dark. Eight switches, six lamps, and someone rewired them.',
    evidence: [
      { kind: 'switches', title: 'Switchboard', labels: ['V', 'O', 'A', 'U', 'E', 'L', 'S', 'T'], wires: [[0, 4, 5], [4, 5], [2, 3], [1, 2], [2, 3, 4], [0, 5], [1, 4], [0, 2, 5]] },
      { kind: 'note', title: 'Electrician’s card', lines: ['Each switch flips the lamps wired to it.', 'Light all six using five switches.', 'The five you need, read left to right, name the place.'] },
    ],
    answer: 'VAULT',
    hints: ['Every switch you need is pressed exactly once; order does not matter.', 'Leave O, E and S alone.', 'The password is VAULT.'],
  },
  {
    title: 'The Vault',
    brief: 'His last page. It only makes sense if you remember every door you have opened.',
    evidence: [
      { kind: 'note', title: 'The last page', lines: ['File I, fourth.', 'File IV, third.', 'File VII, third.', 'File VII, last.', 'File VI, fourth.'] },
      { kind: 'note', title: 'Postscript', lines: ['Read them in order, and you will have what I could not say.'] },
    ],
    answer: 'TRUTH',
    hints: ['Each line points to one letter of an earlier password.', 'File I was LANTERN; its fourth letter is T.', 'The password is TRUTH.'],
  },
];

export const normalise = (text: string): string => text.toUpperCase().replace(/[^A-Z]/g, '');
