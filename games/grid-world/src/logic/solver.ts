/**
 * How good is each square? Value iteration over the pond.
 *
 * The fish are worth +1, the water −1, and every step costs 0.04, with no
 * discount. Round 0 knows only the fish and the water (the ice is 0); each
 * round, every ice square works itself out again from the round before: for
 * each way it could point, the chances times the values a round earlier, minus
 * the step, and the best of those. Children see the values ×100.
 */
import { distancesToGoal, type Problem } from '@shared/search';
import type { Level } from './levels';
import { DIRS, cellOf, inPond, iceSquares, key, neighbour, outcomes, squares, stepTo, waysFrom, type Dir, type Square } from './rules';

/** The cost of one step, and the seagull's share: one fish for every 25 steps. */
export const STEP_COST = 0.04;
export const FISH_VALUE = 1;
export const WATER_VALUE = -1;
/** A signpost within this much of the best counts as a best one. */
export const BEST_MARGIN = 0.01;

/** Each square's value, keyed "col,row" (rocks are left out). */
export type Values = ReadonlyMap<string, number>;

export interface Solution {
  /** The values after each round, from round 0 until no value moves by more than 0.00001. */
  readonly rounds: readonly Values[];
  /** The first round from which every value ×100, rounded, stops changing. The map runs from 0 to here. */
  readonly settle: number;
  /** The settled values (the last round). */
  readonly values: Values;
}

const TOLERANCE = 1e-5;
const MAX_ROUNDS = 1000;

/** The value of going `dir` from `sq`, given every square's value: the chances times where each lands, minus the step. */
export function qValue(level: Level, values: Values, sq: Square, dir: Dir): number {
  let total = -STEP_COST;
  for (const o of outcomes(level.pond, level.ice, sq, dir)) total += (o.tenths / 10) * (values.get(key(o.to)) ?? 0);
  return total;
}

/** The best way from an ice square by these values (the first of any ties, in the order up, right, down, left). */
export function bestWay(level: Level, values: Values, sq: Square): Dir {
  let best: Dir = waysFrom(level.pond, sq)[0];
  let bestValue = -Infinity;
  for (const dir of waysFrom(level.pond, sq)) {
    const v = qValue(level, values, sq, dir);
    if (v > bestValue + 1e-12) {
      bestValue = v;
      best = dir;
    }
  }
  return best;
}

function startValues(level: Level): Map<string, number> {
  const values = new Map<string, number>();
  for (const sq of squares(level.pond)) {
    const cell = cellOf(level.pond, sq);
    values.set(key(sq), cell === 'fish' ? FISH_VALUE : cell === 'water' ? WATER_VALUE : 0);
  }
  return values;
}

/** One round: every ice square, worked out again from the last round's values. */
export function nextRound(level: Level, values: Values): Map<string, number> {
  const out = new Map(values);
  for (const sq of iceSquares(level.pond)) {
    out.set(key(sq), qValue(level, values, sq, bestWay(level, values, sq)));
  }
  return out;
}

const shown = (values: Values): string => [...values.values()].map((v) => Math.round(v * 100)).join(',');

const solutions = new WeakMap<Level, Solution>();

export function solve(level: Level): Solution {
  const cached = solutions.get(level);
  if (cached) return cached;
  const rounds: Values[] = [startValues(level)];
  for (let i = 0; i < MAX_ROUNDS; i += 1) {
    const before = rounds[rounds.length - 1];
    const after = nextRound(level, before);
    rounds.push(after);
    let moved = 0;
    for (const [k, v] of after) moved = Math.max(moved, Math.abs(v - (before.get(k) ?? 0)));
    if (moved <= TOLERANCE) break;
  }
  const values = rounds[rounds.length - 1];
  const final = shown(values);
  let settle = rounds.length - 1;
  while (settle > 0 && shown(rounds[settle - 1]) === final) settle -= 1;
  const solution = { rounds, settle, values };
  solutions.set(level, solution);
  return solution;
}

/** The settled value of going `dir` from `sq`. */
export function settledQ(level: Level, sq: Square, dir: Dir): number {
  return qValue(level, solve(level).values, sq, dir);
}

/** The best signpost on a square, by the settled values. */
export function bestSign(level: Level, sq: Square): Dir {
  return bestWay(level, solve(level).values, sq);
}

/** Whether a signpost counts as a best one: within 0.01 of the best, by the settled values. */
export function isBestSign(level: Level, sq: Square, dir: Dir): boolean {
  return settledQ(level, sq, dir) >= settledQ(level, sq, bestSign(level, sq)) - BEST_MARGIN;
}

/** The best signpost on every ice square. */
export function bestSigns(level: Level): Map<string, Dir> {
  return new Map(iceSquares(level.pond).map((sq) => [key(sq), bestSign(level, sq)] as const));
}

/** How far each square is from the fish on foot: around rocks, never through water, ignoring slides. */
export function walkDistances(level: Level): Map<string, number> {
  const pond = level.pond;
  const problem: Problem<Square, Dir> = {
    key,
    isGoal: (sq) => cellOf(pond, sq) === 'fish',
    steps: (sq) =>
      cellOf(pond, sq) !== 'ice'
        ? []
        : DIRS.map((dir) => ({ move: dir, next: neighbour(sq, dir) })).filter(
            (step) => inPond(pond, step.next) && (cellOf(pond, step.next) === 'ice' || cellOf(pond, step.next) === 'fish'),
          ),
  };
  return distancesToGoal(problem, pond.start);
}

/** Whether the best signpost on `sq` leads further from the fish on foot: the long way round. */
export function isLongWay(level: Level, sq: Square): boolean {
  if (cellOf(level.pond, sq) !== 'ice') return false;
  const distances = walkDistances(level);
  const here = distances.get(key(sq)) ?? Infinity;
  const there = distances.get(key(stepTo(level.pond, sq, bestSign(level, sq)))) ?? Infinity;
  return there > here;
}

/** The squares whose best signpost goes the long way round, row by row. */
export function longWaySquares(level: Level): Square[] {
  return iceSquares(level.pond).filter((sq) => isLongWay(level, sq));
}

/** How much the best way beats the next best on `sq`, by the settled values. */
export function bestMargin(level: Level, sq: Square): number {
  const qs = waysFrom(level.pond, sq)
    .map((dir) => settledQ(level, sq, dir))
    .sort((a, b) => b - a);
  return qs.length > 1 ? qs[0] - qs[1] : Infinity;
}
