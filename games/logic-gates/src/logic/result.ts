/**
 * Stars (bulbs) for a finished level: 3 for no more changes than the fewest,
 * 2 for up to twice the fewest, otherwise 1. Two stars open the next level.
 */
import { fewest } from './circuits';
import type { Level } from './types';

export function starsFor(level: Level, changes: number): number {
  const best = fewest(level);
  return changes <= best ? 3 : changes <= best * 2 ? 2 : 1;
}

export interface Result {
  readonly stars: number;
  /** Changes made: the counter, "Your pieces". */
  readonly mine: number;
  readonly fewest: number;
}

export function resultOf(level: Level, changes: number): Result {
  return { stars: starsFor(level, changes), mine: changes, fewest: fewest(level) };
}
