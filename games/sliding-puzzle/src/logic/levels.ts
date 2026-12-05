/**
 * The five photos to take. Levels are data: the board's size, who stands in
 * it, and where everyone starts. Every number the game shows about a level
 * (its footprints, its quickest way, Owl's looks) comes from the search, and
 * the tests hold them to the brief's table.
 */

export type FriendId = 'bunny' | 'fox' | 'bear' | 'frog' | 'duck' | 'cat' | 'pig' | 'penguin';

export interface Level {
  readonly id: 'three' | 'picnic' | 'makeway' | 'pond' | 'class';
  readonly rows: 2 | 3;
  readonly cols: 2 | 3;
  /** `friends[k - 1]` is friend k, whose spot is square k - 1 (row by row). */
  readonly friends: readonly FriendId[];
  /** The squares row by row: friend numbers, 0 for the empty spot. */
  readonly start: string;
  /** The photo's backdrop. */
  readonly sky: 0 | 1 | 2 | 3;
  /** Level 5. */
  readonly bonus?: boolean;
}

export const LEVELS: readonly Level[] = [
  { id: 'three', rows: 2, cols: 2, friends: ['bunny', 'fox', 'bear'], start: '2310', sky: 0 },
  { id: 'picnic', rows: 2, cols: 3, friends: ['bunny', 'fox', 'bear', 'frog', 'duck'], start: '412530', sky: 1 },
  { id: 'makeway', rows: 2, cols: 3, friends: ['cat', 'pig', 'duck', 'penguin', 'frog'], start: '413250', sky: 2 },
  { id: 'pond', rows: 2, cols: 3, friends: ['frog', 'duck', 'penguin', 'fox', 'bear'], start: '241530', sky: 3 },
  {
    id: 'class',
    rows: 3,
    cols: 3,
    friends: ['bunny', 'fox', 'bear', 'frog', 'duck', 'cat', 'pig', 'penguin'],
    start: '812536470',
    sky: 1,
    bonus: true,
  },
];

/** Squares on the board. */
export function squares(level: Level): number {
  return level.rows * level.cols;
}

/** Level `n`, counting from 1. */
export function levelAt(n: number): Level {
  return LEVELS[Math.max(1, Math.min(LEVELS.length, n)) - 1];
}

export function levelNumber(level: Level): number {
  return LEVELS.indexOf(level) + 1;
}

export function nextLevel(level: Level): Level | null {
  return LEVELS[LEVELS.indexOf(level) + 1] ?? null;
}
