/**
 * The levels, as data. The fewest counts and the biggest-first counts in the
 * comments are not used by the game: the table works them out, and a test
 * checks that it agrees.
 */
import type { Coin } from './table';

/** Something for sale. Each has its own drawing in art/goods.ts. */
export type Item = 'boat' | 'ice' | 'teddy' | 'balloon' | 'lolly' | 'duck' | 'gift' | 'sweets' | 'ball';

export interface Level {
  readonly id: number;
  /** What the purse holds, as many of each as you like. */
  readonly coins: readonly Coin[];
  /** One item per price, paid in order (most levels have one). */
  readonly prices: readonly number[];
  /** Which item stands on the counter for each price. */
  readonly items: readonly Item[];
  /** No jars; jars below the price already filled; or the child fills one per item. */
  readonly jars: 'none' | 'ready' | 'fill';
  /** For 'fill': the jars the elephant has filled before the level starts. */
  readonly filledUpTo?: number;
}

export const LEVELS: readonly Level[] = [
  // Everyday coins: 8 = 5 + 2 + 1, and biggest first is the fewest. The control.
  { id: 1, coins: [1, 2, 5], prices: [8], items: ['boat'], jars: 'none' },
  // Even fewer? 6 = 3 + 3, where biggest first takes 4 + 1 + 1.
  { id: 2, coins: [1, 3, 4], prices: [6], items: ['ice'], jars: 'none' },
  // It happens with other coins too: 8 = 4 + 4, where biggest first takes 5 + 1 + 1 + 1.
  { id: 3, coins: [1, 4, 5], prices: [8], items: ['teddy'], jars: 'none' },
  // The jars: 10 = a coin plus a smaller jar (4 + 3 + 3, where biggest first takes 4 + 4 + 1 + 1).
  { id: 4, coins: [1, 3, 4], prices: [10], items: ['balloon'], jars: 'ready' },
  // Filling the jars from small to big. The last, 8, is "a 4 plus jar 4", not "a 5 plus jar 3".
  {
    id: 5,
    coins: [1, 4, 5],
    prices: [4, 5, 6, 7, 8],
    items: ['lolly', 'duck', 'gift', 'sweets', 'ball'],
    jars: 'fill',
    filledUpTo: 3,
  },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}

/** The biggest price on the level: how many jars its shelf holds. */
export function topPrice(level: Level): number {
  return Math.max(...level.prices);
}

/** How far the table must go for a level: every price, and the map's 12. */
export function tableLimit(level: Level): number {
  return Math.max(12, topPrice(level));
}
