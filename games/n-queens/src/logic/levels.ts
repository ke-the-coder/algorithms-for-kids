/** The levels, as data. The game is these three for now. */

export interface Level {
  readonly id: number;
  /** Dragons, ledges, and caves on each ledge. */
  readonly size: 4 | 5 | 6;
  /** How many ways there are to fill the cliff (checked by a test). */
  readonly ways: number;
}

export const LEVELS: readonly Level[] = [
  { id: 1, size: 4, ways: 2 },
  { id: 2, size: 5, ways: 10 },
  { id: 3, size: 6, ways: 4 },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}
