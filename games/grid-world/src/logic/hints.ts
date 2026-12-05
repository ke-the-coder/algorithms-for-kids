/**
 * The signpost levels' second hint, from the solver, so it is right for
 * whatever signposts are up. In this order:
 *
 *  1. the start square has no signpost;
 *  2. a square chicks can reach has no signpost (the one they reach most often);
 *  3. the costliest signpost: how much the average would gain by switching it
 *     to the best one, weighted by how often chicks stand there, if that is
 *     worth at least 0.2 fish per 100 chicks;
 *  4. nothing to improve.
 *
 * (The first hint is a question and needs no working out.)
 */
import { evaluate, type Signs } from './evaluate';
import type { Level } from './levels';
import { fromKey, key, type Dir, type Square } from './rules';
import { bestSign, isLongWay, settledQ } from './solver';

export type SignHint =
  | { readonly kind: 'missing'; readonly sq: Square; readonly dir: Dir }
  /** Switch this signpost; 'long' when the best one there goes the long way round. */
  | { readonly kind: 'long' | 'better'; readonly sq: Square; readonly dir: Dir; readonly gain: number }
  | { readonly kind: 'done' };

/** A switch must be worth at least this much per chick (0.2 fish per 100 chicks). */
export const WORTH = 0.002;

export function signHint(level: Level, signs: Signs): SignHint {
  const start = level.pond.start;
  if (!signs.has(key(start))) return { kind: 'missing', sq: start, dir: bestSign(level, start) };
  const evaluation = evaluate(level, signs);
  const missing = evaluation.missing[0];
  if (missing) return { kind: 'missing', sq: missing, dir: bestSign(level, missing) };
  let best: { sq: Square; gain: number } | null = null;
  for (const [k, visits] of evaluation.visits) {
    const dir = signs.get(k);
    if (!dir || visits <= 0) continue;
    const sq = fromKey(k);
    const gain = visits * (settledQ(level, sq, bestSign(level, sq)) - settledQ(level, sq, dir));
    if (gain >= WORTH - 1e-12 && (!best || gain > best.gain + 1e-12)) best = { sq, gain };
  }
  if (!best) return { kind: 'done' };
  return { kind: isLongWay(level, best.sq) ? 'long' : 'better', sq: best.sq, dir: bestSign(level, best.sq), gain: best.gain };
}
