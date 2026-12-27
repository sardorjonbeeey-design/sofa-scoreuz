// Curated challenge content (English pack). Logic lives in ../challenges; this file is data only.
import type { ChallengeDef, Family, Params } from '../engine/types';

type Row = [template: string, title: string, family: Family, instruction: string, tip: string, levels: [Params, number][]];

const ROWS: Row[] = [
  ["O1", "Odd One Out", "observe", "Find the symbol that is different.", "Compare shape, direction and fill.", [[{"count": 6, "by": "shape"}, 8], [{"count": 9, "by": "rotation"}, 9]]],
  ["O2", "Find the Change", "observe", "Memorise the scene. Something will change.", "Compare each position with what you saw.", [[{"count": 4, "change": "shape"}, 9], [{"count": 6, "change": "fill"}, 10]]],
  ["O3", "Missing Piece", "observe", "Complete the grid.", "Look along rows and columns.", [[{"size": 2}, 9], [{"size": 3}, 11]]],
  ["O4", "Count Quickly", "observe", "Count only the shape you are asked for.", "Count row by row.", [[{"total": 10, "kinds": 1}, 10], [{"total": 14, "kinds": 3}, 12]]],
  ["O5", "Different Movement", "observe", "One arrow turns the other way.", "Watch the direction of rotation.", [[{"count": 6, "speed": 70}, 9], [{"count": 9, "speed": 110}, 10]]],
  ["O6", "Pattern Continuation", "observe", "Choose what comes next.", "Find what repeats or changes each step.", [[{"rule": "repeat", "period": 2}, 10], [{"rule": "turn"}, 11]]],
  ["R1", "Tap the Target", "react", "Tap only the named shape, every one of them.", "Scan before you tap.", [[{"count": 9, "hits": 3}, 8], [{"count": 12, "hits": 4}, 9]]],
  ["R2", "Avoid the Trap", "react", "Tap everything except the trap.", "One wrong tap ends the challenge.", [[{"count": 6, "traps": 2, "kinds": 1}, 9], [{"count": 9, "traps": 3, "kinds": 3}, 10]]],
  ["R3", "Direction Switch", "react", "Follow the arrows. Watch for a new rule.", "Read the rule banner.", [[{"rounds": 4, "switch": 0}, 10], [{"rounds": 6, "switch": 1}, 13]]],
  ["R4", "Stop at the Signal", "react", "Do not tap until you see the star.", "Patience first, speed second.", [[{"rounds": 1, "maxWait": 3000}, 3], [{"rounds": 2, "maxWait": 4000}, 3]]],
  ["R5", "Sequence Tap", "react", "Tap the numbers in rising order.", "Find the smallest first.", [[{"count": 5, "gap": 1, "start": "one"}, 9], [{"count": 8, "gap": 3, "start": "random"}, 14]]],
  ["R6", "Fast Classification", "react", "Sort each object into the right group.", "Judge one property only.", [[{"rounds": 5, "by": "shape"}, 10], [{"rounds": 7, "by": "fill"}, 11]]],
  ["M1", "Symbol Sequence", "remember", "Memorise the symbols, then repeat them.", "Say the shapes to yourself.", [[{"length": 3}, 9], [{"length": 5}, 12]]],
  ["M2", "Position Memory", "remember", "Remember where each shape is.", "Picture the grid as rows.", [[{"count": 3}, 8], [{"count": 5}, 8]]],
  ["M3", "What Disappeared?", "remember", "One shape will vanish.", "Note every shape before it hides.", [[{"count": 4}, 9], [{"count": 6}, 10]]],
  ["M4", "Order Recall", "remember", "Remember the order of the list.", "Link each item to the next.", [[{"count": 3}, 9], [{"count": 5}, 12]]],
  ["M5", "Pattern Memory", "remember", "Remember the filled cells and rebuild them.", "Look for lines and corners.", [[{"size": 3, "cells": 3}, 9], [{"size": 4, "cells": 5}, 12]]],
  ["M6", "Pair Recall", "remember", "Each shape has a number. Remember the pairs.", "Read each pair as one item.", [[{"pairs": 3}, 8], [{"pairs": 4}, 8]]],
  ["A1", "Rule Switch", "adapt", "The target will change. Watch for NEW RULE.", "Drop the old rule when a new one appears.", [[{"each": 2, "switches": 1}, 10], [{"each": 2, "switches": 2}, 14]]],
  ["A2", "Opposite Rule", "adapt", "Size rules flip when announced.", "Check the banner, then compare sizes.", [[{"each": 2, "count": 3, "flips": 1}, 10], [{"each": 2, "count": 4, "flips": 2}, 14]]],
  ["A3", "Ignore Distraction", "adapt", "Words may lie. Trust the drawing.", "Do not read; look.", [[{"rounds": 3, "count": 3}, 10], [{"rounds": 5, "count": 4}, 14]]],
  ["A4", "Two-Step Rule", "adapt", "Two taps, two different rules.", "Shape first, outline second.", [[{"rounds": 2, "count": 4}, 10], [{"rounds": 3, "count": 6}, 14]]],
  ["A5", "Exception Round", "adapt", "One exception will be announced.", "Check for the exception before tapping.", [[{"rounds": 5, "hits": 1}, 14], [{"rounds": 6, "hits": 2}, 15]]],
  ["A6", "Reverse Control", "adapt", "Arrow controls will reverse. You will be told.", "Read the banner before the arrow.", [[{"each": 2, "phases": 2}, 10], [{"each": 2, "phases": 3}, 14]]],
  ["T1", "Short Logic", "think", "Use every clue.", "Build one chain from heaviest to lightest.", [[{"count": 3, "mixed": 0}, 14], [{"count": 4, "mixed": 1}, 20]]],
  ["T2", "Number Pattern", "think", "Find the rule and continue it.", "Compare neighbouring numbers.", [[{"rule": "up"}, 12], [{"rule": "grow"}, 16]]],
  ["T3", "Spatial Rotation", "think", "Turn the figure in your head.", "Follow one corner as it moves.", [[{"turns": 1, "cells": 3}, 14], [{"turns": 3, "cells": 4}, 16]]],
  ["T4", "Ordering", "think", "Arrange by the stated property.", "Find the extreme first.", [[{"by": "size", "count": 3}, 9], [{"by": "sides", "count": 4}, 11]]],
  ["T5", "One-Step Deduction", "think", "Find the only cup that fits.", "Cross out what the clues rule out.", [[{"cups": 3, "style": "not"}, 11], [{"cups": 5, "style": "range"}, 13]]],
  ["T6", "Shape Construction", "think", "Pick the two pieces that build the shape.", "Count cells, then fit the outline.", [[{"cells": 6}, 18], [{"cells": 7}, 22]]],
];

export const TITLES: Record<string, string> = Object.fromEntries(ROWS.map((r) => [r[0], r[1]]));

export const DEFINITIONS: ChallengeDef[] = ROWS.flatMap(([template, , family, instruction, explanation, levels]) =>
  levels.map(([params, timeLimit], i): ChallengeDef => ({
    id: `${template}-${i + 1}`,
    family,
    template,
    difficulty: i === 0 ? 1 : 2,
    instruction,
    params,
    timeLimit,
    explanation,
    a11y: 'Touch only. No sound or color cue is required; every option has a text label.',
    version: 1,
  })),
);
