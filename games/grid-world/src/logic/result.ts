/**
 * The result card's numbers after a run. Stars come from the signposts'
 * average, worked out exactly, never from the run's luck.
 */
import { bestAverage100, evaluate, per100, starsFor, type Signs } from './evaluate';
import type { Level } from './levels';
import { dinner, type Run } from './run';

export interface Result {
  readonly dinner: number;
  readonly fish: number;
  readonly seal: number;
  readonly gull: number;
  /** Chicks that reached the fish. */
  readonly home: number;
  /** Chicks that fell in the water. */
  readonly splashed: number;
  /** These signposts' average, as fish for dinner from 100 chicks. */
  readonly mine100: number;
  /** The best signposts' average, the same way. */
  readonly best100: number;
  readonly stars: 1 | 2 | 3;
  /** When this run's dinner × 10 is more than 15 away from the average: was the ice kind or unkind? */
  readonly luck: 'kind' | 'unkind' | null;
}

/** How far a run's dinner × 10 may drift from the average before the card mentions luck. */
export const LUCK_GAP = 15;

export function resultOf(level: Level, signs: Signs, run: Run): Result {
  const mine100 = per100(evaluate(level, signs).average);
  const best100 = bestAverage100(level);
  const food = dinner(run);
  const gap = food * 10 - mine100;
  return {
    dinner: food,
    fish: run.fish,
    seal: run.seal,
    gull: run.gull,
    home: run.chicks.filter((c) => c.state === 'home').length,
    splashed: run.chicks.filter((c) => c.state === 'wet' || c.state === 'splash').length,
    mine100,
    best100,
    stars: starsFor(mine100, best100),
    luck: gap > LUCK_GAP ? 'kind' : gap < -LUCK_GAP ? 'unkind' : null,
  };
}
