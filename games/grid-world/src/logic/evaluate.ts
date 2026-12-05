/**
 * What a set of signposts brings home, worked out exactly rather than by
 * playing: follow every chick's chances from the start square, step by step,
 * for up to 40 steps.
 *
 * Per chick, the fish is +1, a splash −1 and each step −1/25 (the seagull's
 * share), the same numbers the solver uses, so with the best signposts the
 * average is the start square's value on the map (apart from the cap). A chick
 * on a square with no signpost waits there, with no fish (0); a chick still on
 * the ice after 40 steps of its own is carried home tired, with no fish.
 */
import type { Level } from './levels';
import { cellOf, fromKey, key, outcomes, type Dir, type Square } from './rules';
import { STEP_COST, bestSigns } from './solver';

/** Signposts, keyed "col,row". */
export type Signs = ReadonlyMap<string, Dir>;

/** A chick still on the ice after this many steps of its own is carried home. */
export const CAP = 40;

export interface Evaluation {
  /** The average dinner per chick: fish − the seal's − steps / 25. Children see it ×100. */
  readonly average: number;
  /** The chance a chick reaches the fish. */
  readonly home: number;
  /** The chance a chick falls in the water. */
  readonly splash: number;
  /** The chance a chick is carried home tired after 40 steps. */
  readonly tired: number;
  /** The chance a chick ends up waiting on a square with no signpost. */
  readonly waiting: number;
  /** The average number of steps per chick. */
  readonly steps: number;
  /** How many times, on average, a chick stands on each square (keyed "col,row"), counting the start. */
  readonly visits: ReadonlyMap<string, number>;
  /** Ice squares chicks can reach that have no signpost, most visited first. */
  readonly missing: readonly Square[];
}

const evaluations = new WeakMap<Level, Map<string, Evaluation>>();

const signsKey = (signs: Signs): string =>
  [...signs.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, d]) => `${k}${d[0]}`)
    .join(';');

export function evaluate(level: Level, signs: Signs): Evaluation {
  let cache = evaluations.get(level);
  if (!cache) {
    cache = new Map();
    evaluations.set(level, cache);
  }
  const id = signsKey(signs);
  const cached = cache.get(id);
  if (cached) return cached;
  const result = work(level, signs);
  if (cache.size > 500) cache.clear();
  cache.set(id, result);
  return result;
}

function work(level: Level, signs: Signs): Evaluation {
  const { pond, ice } = level;
  let mass = new Map<string, number>([[key(pond.start), 1]]);
  const visits = new Map<string, number>();
  let home = 0;
  let splash = 0;
  let waiting = 0;
  let steps = 0;
  for (let t = 0; t < CAP && mass.size > 0; t += 1) {
    const next = new Map<string, number>();
    for (const [k, m] of mass) {
      visits.set(k, (visits.get(k) ?? 0) + m);
      const dir = signs.get(k);
      if (!dir) {
        waiting += m;
        continue;
      }
      steps += m;
      for (const o of outcomes(pond, ice, fromKey(k), dir)) {
        const share = (m * o.tenths) / 10;
        if (o.kind === 'fish') home += share;
        else if (o.kind === 'water') splash += share;
        else next.set(key(o.to), (next.get(key(o.to)) ?? 0) + share);
      }
    }
    mass = next;
  }
  let tired = 0;
  for (const m of mass.values()) tired += m;
  const missing = [...visits.entries()]
    .filter(([k, v]) => v > 1e-12 && !signs.has(k) && cellOf(pond, fromKey(k)) === 'ice')
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => fromKey(k));
  return { average: home - splash - STEP_COST * steps, home, splash, tired, waiting, steps, visits, missing };
}

/** Whether chicks following these signposts can reach `sq` at all. */
export function canReach(evaluation: Evaluation, sq: Square): boolean {
  return (evaluation.visits.get(key(sq)) ?? 0) > 1e-12;
}

/** An average as children see it: fish for dinner from 100 chicks, rounded. */
export const per100 = (average: number): number => Math.round(average * 100);

/** The best signposts' average, ×100 and rounded. */
export function bestAverage100(level: Level): number {
  return per100(evaluate(level, bestSigns(level)).average);
}

/** Stars come from the average, never from the run: 3 within 2 of the best (per 100 chicks), 2 within 15, otherwise 1. */
export function starsFor(mine100: number, best100: number): 1 | 2 | 3 {
  if (mine100 >= best100 - 2) return 3;
  if (mine100 >= best100 - 15) return 2;
  return 1;
}
