import type { Template } from './helpers';
import * as observe from './observe';
import * as react from './react';
import * as remember from './remember';
import * as adapt from './adapt';
import * as think from './think';

export const TEMPLATES: Record<string, Template> = {
  O1: observe.oddOneOut,
  O2: observe.findChange,
  O3: observe.missingPiece,
  O4: observe.countQuickly,
  O5: observe.differentMovement,
  O6: observe.patternContinue,
  R1: react.tapTarget,
  R2: react.avoidTrap,
  R3: react.directionSwitch,
  R4: react.stopAtSignal,
  R5: react.sequenceTap,
  R6: react.fastClassify,
  M1: remember.symbolSequence,
  M2: remember.positionMemory,
  M3: remember.whatDisappeared,
  M4: remember.orderRecall,
  M5: remember.patternMemory,
  M6: remember.pairRecall,
  A1: adapt.ruleSwitch,
  A2: adapt.oppositeRule,
  A3: adapt.ignoreDistraction,
  A4: adapt.twoStepRule,
  A5: adapt.exceptionRound,
  A6: adapt.reverseControl,
  T1: think.shortLogic,
  T2: think.numberPattern,
  T3: think.spatialRotation,
  T4: think.ordering,
  T5: think.oneStepDeduction,
  T6: think.shapeConstruction,
};
