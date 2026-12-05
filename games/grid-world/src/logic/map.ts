/**
 * The map's data: every square's value at any round of value iteration, its
 * best arrow by that round's values, the long-way squares once the numbers
 * have settled, the sum for a square ("How is 34 worked out?"), and the
 * child's own signposts marked best, not best, or missing. Nothing on the map
 * is typed in.
 */
import { canReach, evaluate, type Signs } from './evaluate';
import type { Level } from './levels';
import { cellOf, inPond, isIce, key, outcomes, same, type Cell, type Dir, type Outcome, type Square } from './rules';
import { STEP_COST, bestWay, isBestSign, isLongWay, longWaySquares, qValue, solve } from './solver';

export type Mine =
  | { readonly kind: 'best' | 'not'; readonly dir: Dir }
  /** Chicks can reach this square, and it has no signpost. */
  | { readonly kind: 'missing' }
  | null;

export interface MapSquare {
  readonly sq: Square;
  readonly cell: Cell;
  /** The value at this round, ×100 and rounded. */
  readonly value: number;
  /** The best arrow by this round's values: none at round 0, and none on the fish, the water or a rock. */
  readonly arrow: Dir | null;
  /** Once the numbers have settled: the best signpost here goes the long way round. */
  readonly longWay: boolean;
  readonly start: boolean;
  /** The child's signpost, if chicks can reach this square. */
  readonly mine: Mine;
}

export interface MapRound {
  readonly round: number;
  readonly settle: number;
  readonly done: boolean;
  readonly squares: readonly MapSquare[];
}

export const v100 = (value: number): number => Math.round(value * 100);

export function mapAt(level: Level, signs: Signs, round: number): MapRound {
  const { rounds, settle } = solve(level);
  const k = Math.max(0, Math.min(settle, round));
  const values = rounds[k];
  const done = k >= settle;
  const evaluation = evaluate(level, signs);
  const out: MapSquare[] = [];
  for (let r = 0; r < level.pond.rows; r += 1) {
    for (let c = 0; c < level.pond.cols; c += 1) {
      const sq: Square = [c, r];
      const cell = cellOf(level.pond, sq);
      const ice = cell === 'ice';
      let mine: Mine = null;
      if (ice && canReach(evaluation, sq)) {
        const dir = signs.get(key(sq));
        mine = dir ? { kind: isBestSign(level, sq, dir) ? 'best' : 'not', dir } : { kind: 'missing' };
      }
      out.push({
        sq,
        cell,
        value: cell === 'rock' ? 0 : v100(values.get(key(sq)) ?? 0),
        arrow: ice && k > 0 ? bestWay(level, values, sq) : null,
        longWay: ice && done && isLongWay(level, sq),
        start: same(sq, level.pond.start),
        mine,
      });
    }
  }
  return { round: k, settle, done, squares: out };
}

export interface SumRow {
  readonly outcome: Outcome;
  /** The value a round earlier of where it lands, ×100 and rounded. */
  readonly value: number;
  /** "fish", "water" or "stays" where it applies. */
  readonly label: 'fish' | 'water' | 'stays' | null;
}

export type Sum =
  | { readonly kind: 'note'; readonly note: 'rock' | 'fish' | 'water' | 'round0' }
  | {
      readonly kind: 'sum';
      /** The best signpost by the round before's values. */
      readonly dir: Dir;
      readonly rows: readonly SumRow[];
      /** Each step costs this (×100). */
      readonly step: number;
      /** The square's value at this round, ×100 and rounded. */
      readonly total: number;
    };

/** How a square's value at round `round` is built from round `round − 1`. */
export function sumFor(level: Level, sq: Square, round: number): Sum {
  const cell = inPond(level.pond, sq) ? cellOf(level.pond, sq) : 'rock';
  if (cell !== 'ice') return { kind: 'note', note: cell };
  const { rounds, settle } = solve(level);
  const k = Math.max(0, Math.min(settle, round));
  if (k === 0) return { kind: 'note', note: 'round0' };
  // Once settled, the sum is built from the settled values themselves, so it reads "34 = … + 1/10 × 34 …":
  // another round wouldn't change a thing.
  const before = k >= settle ? rounds[rounds.length - 1] : rounds[k - 1];
  const dir = bestWay(level, before, sq);
  const rows = outcomes(level.pond, level.ice, sq, dir).map(
    (outcome): SumRow => ({
      outcome,
      value: v100(before.get(key(outcome.to)) ?? 0),
      label: outcome.kind === 'fish' ? 'fish' : outcome.kind === 'water' ? 'water' : outcome.kind === 'bump' ? 'stays' : null,
    }),
  );
  return { kind: 'sum', dir, rows, step: v100(STEP_COST), total: v100(qValue(level, before, sq, dir)) };
}

/** The square whose sum the map opens on: the long-way square with the lowest settled value (else the start). */
export function defaultSquare(level: Level): Square {
  const { values } = solve(level);
  const long = longWaySquares(level);
  if (!long.length) return level.pond.start;
  return long.reduce((low, sq) => ((values.get(key(sq)) ?? 0) < (values.get(key(low)) ?? 0) ? sq : low));
}

/** Whether the best signpost from the start goes the long way (the map's closing sentence). */
export const startGoesLong = (level: Level): boolean => isIce(level.pond, level.pond.start) && isLongWay(level, level.pond.start);
