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
  /** plain instructions: what to do, never the answer */
  steps: string[];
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
export const KEY_RIGHT: [string, string][] = [['■', 'the letter after G'], ['✚', 'the 9th letter of the alphabet'], ['★', 'the first letter of DOOR']];

export const FILES: CaseFile[] = [
  {
    title: 'The Torn Ledger',
    brief: 'A lamp keeper has disappeared. He tore up his notebook.',
    steps: ['Tap two pieces to join them into a word. Make 4 words.', 'Read the clue. It describes ONE of those words.', 'Type that word below and press Unlock.'],
    evidence: [
      { kind: 'halves', title: 'Ledger scraps', pieces: ['CAN', 'TERN', 'WIN', 'BOR', 'LAN', 'DOW', 'HAR', 'DLE'] },
      { kind: 'note', title: 'Clue', lines: ['The password is a light you can carry outside.', 'Even strong wind cannot blow it out.'] },
    ],
    answer: 'LANTERN',
    hints: ['Join the scraps into four whole words.', 'Two of the words give light. One has glass around its flame.', 'The password is LANTERN.'],
  },
  {
    title: 'Five Stopped Clocks',
    brief: 'All the clocks in his house are stopped.',
    steps: ['Read the statement: it gives the order of the rooms.', 'In that order, look at the SHORT hand of each clock.', 'Change each hour into a letter: 1 = A, 2 = B, 3 = C … These 5 letters are the password.'],
    evidence: [
      { kind: 'clocks', title: 'The clocks', clocks: [
        { room: 'Attic', hour: 4, minute: 40 }, { room: 'Cellar', hour: 2, minute: 10 }, { room: 'Hall', hour: 5, minute: 55 },
        { room: 'Kitchen', hour: 1, minute: 25 }, { room: 'Study', hour: 7, minute: 35 },
      ] },
      { kind: 'note', title: 'Housekeeper’s statement', lines: ['He walked through the rooms in this order:', '1. Cellar   2. Kitchen   3. Attic', '4. Study   5. Hall'] },
      { kind: 'note', title: 'Note', lines: ['Only the short hand matters.'] },
    ],
    answer: 'BADGE',
    hints: ['Only the hour hand matters, in the order he walked.', 'Turn each hour into a letter: 1 is A, 2 is B.', 'The password is BADGE.'],
  },
  {
    title: 'The Glass Plates',
    brief: 'You found two photos that look like noise. Together they show a word.',
    steps: ['Press “Put B on A”.', 'No word yet? Turn photo B with the two flip buttons.', 'Type the word you can read.'],
    evidence: [
      { kind: 'plates', title: 'Plates A and B', ...plates('RAVEN') },
      { kind: 'note', title: 'Note', lines: ['Photo B was saved the wrong way round.'] },
    ],
    answer: 'RAVEN',
    hints: ['Lay plate B over plate A.', 'Plate B needs turning both ways: mirror it and flip it.', 'The password is RAVEN.'],
  },
  {
    title: 'The Night Route',
    brief: 'A map with letters. He walked a path on it at night.',
    steps: ['Start at the red dot.', 'Walk each line of the route. His directions are OPPOSITE: North means go down, East means go left.', 'Tap the square where each line ends. The 6 letters are the password.'],
    evidence: [
      { kind: 'route', title: 'Street map', start: 14, grid: ['KATOEB', 'RPLNBA', 'RIMDUF', 'CGOVHX', 'UOZJYW', 'QBFELT'] },
      { kind: 'note', title: 'Route', lines: ['1.  West 2, North 1', '2.  East 3, South 3', '3.  North 2, East 1', '4.  South 1, West 4', '5.  North 3, East 3', '6.  South 3, East 1'] },
      { kind: 'note', title: 'Warning', lines: ['His compass was broken. Do the opposite:', 'North ↓    South ↑    East ←    West →'] },
    ],
    answer: 'HARBOR',
    hints: ['Line 1 really means: 2 squares right, 1 square down.', 'The first letter is H.', 'The password is HARBOR.'],
  },
  {
    title: 'The Brass Wheel',
    brief: 'A secret message and a wheel that decodes it.',
    steps: ['Count the letters of your last password.', 'Press “Back” that many times. The message becomes readable.', 'Do what the message says.'],
    evidence: [
      { kind: 'wheel', title: 'Cipher wheel', cipher: shift('READ THE FIRST LETTER OF EACH LINE IN THE HARBOUR LOG', 6) },
      { kind: 'note', title: 'Note', lines: ['Press Back once for each letter of HARBOR.'] },
      { kind: 'note', title: 'Harbour log', lines: ['Calm water at dusk.', 'Oil delivered, two barrels.', 'Moon hidden by nine.', 'Pilot boat late again.', 'A stranger asked for the lamplighter.', 'Seals on the pier.', 'Storm glass falling.'] },
    ],
    answer: 'COMPASS',
    hints: ['Where did the route end? Count the letters of that password.', 'Press Back 6 times, then read the first letter of each log line.', 'The password is COMPASS.'],
  },
  {
    title: 'The Split Key',
    brief: 'Six symbols. Each symbol is one letter.',
    steps: ['Use the two key cards to find the letter for each symbol.', 'Write the letters in the order of the symbols.', 'That word is the password.'],
    evidence: [
      { kind: 'glyphs', title: 'Compass lid', message: ['▲', '◆', '●', '■', '✚', '★'] },
      { kind: 'note', title: 'Key card 1', lines: KEY_LEFT.map(([g, l]) => `${g}  =  ${l}`) },
      { kind: 'note', title: 'Key card 2', lines: KEY_RIGHT.map(([g, l]) => `${g}  is  ${l}`) },
    ],
    answer: 'ORCHID',
    hints: ['The two halves together cover all six marks.', 'Work out each letter on the right half, then read the lid left to right.', 'The password is ORCHID.'],
  },
  {
    title: 'The Switchboard',
    brief: 'The lights are out. Turn all six lamps on.',
    steps: ['Each switch changes the lamps numbered under it (on ↔ off).', 'Find 5 switches that leave all 6 lamps on.', 'Read the letters of those 5 switches, left to right.'],
    evidence: [
      { kind: 'switches', title: 'Switchboard', labels: ['V', 'O', 'A', 'U', 'E', 'L', 'S', 'T'], wires: [[0, 4, 5], [4, 5], [2, 3], [1, 2], [2, 3, 4], [0, 5], [1, 4], [0, 2, 5]] },
      { kind: 'note', title: 'Note', lines: ['You need exactly 5 switches.'] },
    ],
    answer: 'VAULT',
    hints: ['Every switch you need is pressed exactly once; order does not matter.', 'Leave O, E and S alone.', 'The password is VAULT.'],
  },
  {
    title: 'The Vault',
    brief: 'The last file. It uses the words you already found.',
    steps: ['Each line names one of your old passwords and a letter number.', 'Write down those 5 letters in order.', 'Type the word they make.'],
    evidence: [
      { kind: 'note', title: 'His last page', lines: ['1.  LANTERN → letter 4', '2.  HARBOR → letter 3', '3.  VAULT → letter 3', '4.  VAULT → letter 5', '5.  ORCHID → letter 4'] },
    ],
    answer: 'TRUTH',
    hints: ['Count the letters inside each word.', 'LANTERN: L-A-N-T. Letter 4 is T.', 'The password is TRUTH.'],
  },
];

export const normalise = (text: string): string => text.toUpperCase().replace(/[^A-Z]/g, '');
