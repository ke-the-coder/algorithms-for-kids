/** The levels, as data. The game is these four for now. */

export interface Level {
  readonly id: number;
  /** How many turtles, 2 to 5. */
  readonly turtles: number;
}

export const LEVELS: readonly Level[] = [
  { id: 1, turtles: 2 },
  { id: 2, turtles: 3 },
  { id: 3, turtles: 4 },
  { id: 4, turtles: 5 },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}
