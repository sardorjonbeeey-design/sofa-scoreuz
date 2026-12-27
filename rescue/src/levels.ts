import data from './levels.data.json';
/** World is 360 × 640 units. Rects are [x, y, width, height] from the top-left corner. */
export type Rect = [number, number, number, number];
export type Point = [number, number];

export interface Level {
  ink: number;
  hero: Point;
  goal: Point;
  ground: Rect[];
  lava?: Rect[];
  spikes?: Rect[];
  /** a line that touches a nail stays in the air */
  nails?: Point[];
  /** x, y, radius, horizontal speed */
  rocks?: [number, number, number, number][];
  /** one known winning stroke: used by the hint and proven by the tests */
  solution: Point[];
  /** walk to the flag (default), roll the nut to Pip, or shield sleeping Pip */
  kind?: 'roll' | 'shield';
  ball?: Point;
  basket?: Point;
  bees?: Point[];
  /** optional stars to walk through */
  gems?: Point[];
  /** a second friend who must also reach the flag */
  pal?: Point;
  /** bounce pads */
  springs?: Rect[];
  /** columns of rising air */
  fans?: Rect[];
  /** x, y, starting direction: walking pests */
  blobs?: [number, number, number][];
}

const lava: Rect = [-40, 600, 440, 80];
const cliff = (x: number, y: number, w: number): Rect => [x, y, w, 640 - y];

/** Hand-made layouts; tools/generate.test.ts turns these into the first twenty played levels. */
export const BASE: Level[] = [
  // 1-4: bridges
  { ink: 260, hero: [40, 386], goal: [320, 386], ground: [cliff(-20, 400, 130), cliff(250, 400, 130)], lava: [lava], solution: [[102,382],[278,378]] },
  { ink: 300, hero: [40, 386], goal: [325, 336], ground: [cliff(-20, 400, 130), cliff(250, 350, 130)], lava: [lava], solution: [[74,375],[126,392],[261,327],[266,341]] },
  { ink: 300, hero: [40, 306], goal: [320, 446], ground: [cliff(-20, 320, 120), cliff(240, 460, 140)], lava: [lava], solution: [[80,309],[114,308],[243,449],[268,453]] },
  { ink: 340, hero: [34, 386], goal: [326, 386], ground: [cliff(-20, 400, 100), cliff(280, 400, 100), [160, 440, 40, 240]], lava: [lava], solution: [[64,391],[316,385]] },
  // 5-8: spikes and climbs
  { ink: 260, hero: [40, 436], goal: [320, 436], ground: [cliff(-20, 450, 400)], spikes: [[150, 436, 60, 14]], solution: [[112, 444], [150, 414], [210, 414], [248, 444]] },
  { ink: 320, hero: [40, 466], goal: [318, 386], ground: [cliff(-20, 480, 260), cliff(240, 400, 140)], solution: [[115,465],[251,382],[264,393]] },
  { ink: 360, hero: [40, 436], goal: [330, 436], ground: [cliff(-20, 450, 400), [170, 410, 30, 40]], solution: [[103,444],[175,395],[210,393],[269,437]] },
  { ink: 330, hero: [40, 436], goal: [322, 436], ground: [cliff(-20, 450, 110), cliff(150, 450, 60), cliff(270, 450, 110)], lava: [lava], solution: [[67,437],[286,441]] },
  // 9-12: nails
  { ink: 300, hero: [40, 306], goal: [320, 306], ground: [cliff(-20, 320, 80), cliff(300, 320, 80)], lava: [lava], nails: [[180, 340]], solution: [[82,312],[186,347],[293,312]] },
  { ink: 420, hero: [40, 236], goal: [320, 456], ground: [cliff(-20, 250, 90), cliff(270, 470, 110)], lava: [lava], nails: [[160, 340]], solution: [[77,247],[169,336],[279,464]] },
  { ink: 340, hero: [40, 436], goal: [320, 316], ground: [cliff(-20, 450, 130), cliff(280, 330, 100)], lava: [lava], nails: [[200, 390]], solution: [[95,444],[196,391],[277,319]] },
  { ink: 330, hero: [40, 386], goal: [320, 386], ground: [cliff(-20, 400, 90), cliff(290, 400, 90)], spikes: [[150, 396, 60, 16]], lava: [lava], nails: [[180, 360]], solution: [[78,399],[115,378],[186,369],[252,369],[318,385]] },
  // 13-16: falling rocks
  { ink: 300, hero: [40, 436], goal: [320, 436], ground: [cliff(-20, 450, 400)], nails: [[180, 300]], rocks: [[180, 90, 26, 0]], solution: [[120, 330], [180, 300], [240, 330]] },
  { ink: 340, hero: [40, 436], goal: [325, 436], ground: [cliff(-20, 450, 400)], nails: [[150, 300], [250, 300]], rocks: [[150, 80, 20, 0], [250, 40, 20, 0]], solution: [[100, 340], [150, 300], [250, 300], [310, 340]] },
  { ink: 330, hero: [40, 436], goal: [325, 436], ground: [cliff(-20, 450, 400)], nails: [[110, 300], [250, 300]], rocks: [[110, 90, 18, 0], [180, 30, 18, 0], [250, 90, 18, 0]], solution: [[80, 330], [110, 300], [250, 300], [280, 330]] },
  { ink: 260, hero: [90, 436], goal: [320, 436], ground: [cliff(-20, 450, 400)], nails: [[46, 430]], rocks: [[18, 420, 20, 4]], solution: [[52,377],[46,428],[47,442]] },
  // 17-20: everything together
  { ink: 420, hero: [40, 256], goal: [320, 456], ground: [cliff(-20, 270, 90), cliff(150, 380, 60), cliff(280, 470, 100)], lava: [lava], solution: [[57,258],[81,268],[161,362],[206,364],[290,446],[316,459]] },
  { ink: 380, hero: [40, 436], goal: [325, 436], ground: [cliff(-20, 450, 400)], spikes: [[110, 436, 46, 14], [220, 436, 46, 14]], solution: [[80,441],[114,408],[273,408],[300,437]] },
  { ink: 360, hero: [40, 456], goal: [320, 346], ground: [cliff(-20, 470, 130), cliff(220, 415, 50), cliff(285, 360, 95)], lava: [lava], solution: [[89, 451], [231, 404], [291, 345], [324, 354]] },
  { ink: 380, hero: [40, 386], goal: [325, 356], ground: [cliff(-20, 400, 90), cliff(160, 430, 40), cliff(290, 370, 90)], spikes: [[162, 416, 36, 14]], lava: [lava], solution: [[66,371],[198,341],[310,348],[334,338]] },
];

export const LEVELS = data as unknown as Level[];

/** The same puzzle, left to right swapped: used for the daily challenge. */
export function mirror(level: Level): Level {
  const p = ([x, y]: Point): Point => [360 - x, y];
  const r = ([x, y, w, h]: Rect): Rect => [360 - x - w, y, w, h];
  return {
    ...level,
    hero: p(level.hero),
    goal: p(level.goal),
    pal: level.pal && p(level.pal),
    ground: level.ground.map(r),
    lava: level.lava?.map(r),
    spikes: level.spikes?.map(r),
    springs: level.springs?.map(r),
    fans: level.fans?.map(r),
    nails: level.nails?.map(p),
    gems: level.gems?.map(p),
    ball: level.ball && p(level.ball),
    basket: level.basket && p(level.basket),
    bees: level.bees?.map(p),
    rocks: level.rocks?.map(([x, y, radius, vx]) => [360 - x, y, radius, -vx]),
    blobs: level.blobs?.map(([x, y, dir]) => [360 - x, y, -dir]),
    solution: level.solution.map(p),
  };
}
