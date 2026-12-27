import type { Fill, Shape, Step } from '../engine/types';
import type { Rng } from '../engine/rng';
import { content as tx } from '../i18n';
import { BASIC, glyphItem, num, range, shapeItem, shapeName, where, type Template } from './helpers';
import { DIRS, dirStep, opposite } from './react';

const pickOne = (rng: Rng, target: Shape, prompt: string, extra: Shape[] = []): Step => {
  const others = rng.sample(BASIC.filter((s) => s !== target && !extra.includes(s)), 3 - extra.length);
  const shapes = rng.shuffle([target, ...extra, ...others]);
  return { prompt, items: shapes.map((s) => shapeItem(s)), cols: 2, mode: 'one', answer: where(shapes, (s) => s === target) };
};

/** A1: tap circles, then (announced) squares. */
export const ruleSwitch: Template = (p, rng, boost) => {
  const each = num(p, 'each') + (boost ? 1 : 0);
  const [a, b, c] = rng.sample(BASIC, 3) as [Shape, Shape, Shape];
  const targets = p.switches === 2 ? [a, b, c] : [a, b];
  const steps = targets.flatMap((t, phase) =>
    range(each).map((i): Step => {
      const step = pickOne(rng, t, tx().tapThe(shapeName(t)));
      if (i === 0) step.announce = phase === 0 ? tx().ruleTap(shapeName(t)) : tx().newRuleTap(shapeName(t));
      return step;
    }),
  );
  return { steps, explanation: tx().targetChanged(targets.map(shapeName)) };
};

const sized = (rng: Rng, n: number, largest: boolean): Step => {
  const sizes = rng.sample([0.4, 0.62, 0.86, 1.15, 1.4], n);
  const shape = rng.pick(BASIC);
  const target = largest ? Math.max(...sizes) : Math.min(...sizes);
  return {
    prompt: tx().tapThe(largest ? tx().largest : tx().smallest),
    items: sizes.map((size, i) => glyphItem({ shape, size }, tx().sizeLabel(shapeName(shape), i + 1, Math.round(size * 100)))),
    cols: 2,
    mode: 'one',
    answer: [sizes.indexOf(target)],
  };
};

/** A2: largest becomes smallest. */
export const oppositeRule: Template = (p, rng, boost) => {
  const each = num(p, 'each') + (boost ? 1 : 0);
  const n = num(p, 'count');
  const flips = num(p, 'flips');
  const steps = range(flips + 1).flatMap((phase) =>
    range(each).map((i): Step => {
      const largest = phase % 2 === 0;
      const step = sized(rng, n, largest);
      if (i === 0) step.announce = tx().ruleSize(phase > 0, largest ? tx().largest : tx().smallest);
      return step;
    }),
  );
  return { steps, explanation: tx().sizeFlipped };
};

/** A3: captions try to mislead; only the drawn shape counts. */
export const ignoreDistraction: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + boost;
  const target = rng.pick(BASIC);
  const steps = range(rounds).map((i): Step => {
    const shapes = rng.sample(BASIC.filter((s) => s !== target), num(p, 'count') - 1);
    shapes.splice(rng.int(0, shapes.length), 0, target);
    const decoy = rng.pick(where(shapes, (s) => s !== target));
    const items = shapes.map((s, k) => {
      const caption = k === decoy ? target : rng.pick(BASIC.filter((x) => x !== target && x !== s));
      return { ...shapeItem(s), label: tx().drawnCaption(shapeName(s), shapeName(caption)), caption: shapeName(caption).toUpperCase() };
    });
    const step: Step = { prompt: tx().ignoreWords(shapeName(target)), items, cols: 2, mode: 'one', answer: where(shapes, (s) => s === target) };
    if (i === 0) step.announce = tx().trustShape(shapeName(target));
    return step;
  });
  return { steps, explanation: tx().wordsDistracted };
};

/** A4: one rule for the first tap, another for the second. */
export const twoStepRule: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + (boost ? 1 : 0);
  const n = num(p, 'count');
  const [first, ...rest] = rng.sample(BASIC, 4) as Shape[];
  const steps = range(rounds).map((i): Step => {
    // Exactly one solid `first` and exactly one outline shape, never the same tile.
    const tiles = [
      { shape: first!, fill: 'solid' as Fill },
      { shape: rng.pick(rest), fill: 'outline' as Fill },
      ...range(n - 2).map(() => ({ shape: rng.pick(rest), fill: 'solid' as Fill })),
    ];
    const order = rng.shuffle(range(n));
    const items = order.map((k) => glyphItem(tiles[k]!));
    const step: Step = { prompt: tx().twoStepPrompt(shapeName(first!)), items, cols: 2, mode: 'order', answer: [order.indexOf(0), order.indexOf(1)] };
    if (i === 0) step.announce = tx().twoStepRule(shapeName(first!));
    return step;
  });
  return { steps, explanation: tx().twoStepWhy(shapeName(first!)) };
};

/** A5: a single announced exception to the rule. */
export const exceptionRound: Template = (p, rng, boost) => {
  const rounds = num(p, 'rounds') + boost;
  const [target, exception] = rng.sample(BASIC, 2) as [Shape, Shape];
  const from = 2;
  // Exactly `hits` of the later rounds contain the exception shape.
  const hits = new Set(rng.sample(range(rounds - from).map((i) => i + from), num(p, 'hits')));
  const steps = range(rounds).map((i): Step => {
    const active = i >= from;
    const present = hits.has(i);
    const answer = present ? exception : target;
    const others = rng.sample(BASIC.filter((s) => s !== target && s !== exception), present ? 2 : 3);
    const shapes = rng.shuffle(present ? [target, exception, ...others] : [target, ...others]);
    const step: Step = {
      prompt: active ? tx().unless(shapeName(target), shapeName(exception)) : tx().tapThe(shapeName(target)),
      items: shapes.map((s) => shapeItem(s)),
      cols: 2,
      mode: 'one',
      answer: where(shapes, (s) => s === answer),
    };
    if (i === 0) step.announce = tx().ruleTap(shapeName(target));
    if (i === from) step.announce = tx().exception(shapeName(exception));
    return step;
  });
  return { steps, explanation: tx().exceptionWhy(shapeName(target), shapeName(exception)) };
};

/** A6: the control direction reverses, then may return. */
export const reverseControl: Template = (p, rng, boost) => {
  const each = num(p, 'each') + (boost ? 1 : 0);
  const phases = num(p, 'phases');
  const steps = range(phases).flatMap((phase) =>
    range(each).map((i): Step => {
      const reversed = phase % 2 === 1;
      const shown = rng.pick(DIRS);
      const step = dirStep(shown, reversed ? opposite(shown) : shown, reversed ? tx().reversedPrompt : tx().samePrompt);
      if (i === 0) step.announce = reversed ? tx().reverseRule : tx().sameRule(phase > 0);
      return step;
    }),
  );
  return { steps, explanation: tx().reverseWhy };
};
