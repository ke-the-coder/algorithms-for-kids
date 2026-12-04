/**
 * The levels, as data. Friends are listed quick to slow; the minutes belong
 * to the level, not the animal (Fox takes 4 minutes on level 4, Bear 7 on the
 * night he carries the picnic).
 *
 * `light` is how long the lantern lasts. On every level it is exactly the
 * quickest time home; the game never trusts this column, and a test checks it
 * against the search.
 */

export type FriendId = 'bunny' | 'fox' | 'bear' | 'snail' | 'sloth';

export interface Level {
  readonly id: 'three' | 'classic' | 'gap' | 'tricky' | 'five';
  /** Quick to slow. */
  readonly friends: readonly FriendId[];
  /** Each friend's crossing time, same order, increasing. */
  readonly minutes: readonly number[];
  /** Equals the quickest time: checked by a test. */
  readonly light: number;
  /** The first hint's question at the level's own moments. */
  readonly question: 'quickBack' | 'slowTogether' | 'addUp';
  /** Bear carries the picnic (level 3). */
  readonly basket?: boolean;
  /** Level 5. */
  readonly bonus?: boolean;
}

export const LEVELS: readonly Level[] = [
  // The obvious plan is already the quickest: learn the control, the light and the pace of a pair.
  { id: 'three', friends: ['bunny', 'fox', 'bear'], minutes: [1, 2, 5], light: 8, question: 'quickBack' },
  // The classic: the obvious plan takes 19; send the two slowest together for 17.
  { id: 'classic', friends: ['bunny', 'fox', 'bear', 'snail'], minutes: [1, 2, 5, 10], light: 17, question: 'slowTogether' },
  // The same lesson again, saving more: the obvious plan takes 21.
  {
    id: 'gap',
    friends: ['bunny', 'fox', 'bear', 'snail'],
    minutes: [1, 2, 7, 10],
    light: 17,
    question: 'slowTogether',
    basket: true,
  },
  // The trick doesn't help here (19); Bunny walking everyone over is quickest (17). Add up the minutes.
  { id: 'tricky', friends: ['bunny', 'fox', 'bear', 'snail'], minutes: [1, 4, 5, 6], light: 17, question: 'addUp' },
  // Bonus: both ideas in one plan.
  {
    id: 'five',
    friends: ['bunny', 'fox', 'bear', 'snail', 'sloth'],
    minutes: [1, 2, 5, 10, 12],
    light: 25,
    question: 'slowTogether',
    bonus: true,
  },
];

/** Level numbers, as the child sees them, start at 1. */
export function levelNumber(level: Level): number {
  return LEVELS.indexOf(level) + 1;
}

export function levelAt(number: number): Level {
  return LEVELS[Math.max(1, Math.min(LEVELS.length, Math.round(number))) - 1];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS[LEVELS.indexOf(level) + 1] ?? null;
}
