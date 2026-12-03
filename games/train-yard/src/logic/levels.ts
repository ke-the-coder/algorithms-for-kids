/**
 * The levels, as data. Carriages are listed in arrival order, front first;
 * pictures from the engine back.
 *
 * `canBeMade` is not used by the game: the solver decides whether a picture
 * can be made, and a test checks that this column agrees with it.
 */
import type { Car } from './rules';

export interface Level {
  readonly id: number;
  /** Arrival order, front first. */
  readonly cars: readonly Car[];
  /** The dotted picture, from the engine back. */
  readonly picture: readonly Car[];
  /** Checked against the solver by a test; the game asks the solver. */
  readonly canBeMade: boolean;
  /** "Can't be done?" is in the dock. */
  readonly claimButton: boolean;
  /** The one-time card that introduces "Can't be done?". */
  readonly introCard?: boolean;
}

export const LEVELS: readonly Level[] = [
  // In and out: stuck if both go in.
  { id: 1, cars: ['R', 'Y'], picture: ['R', 'Y'], canBeMade: true, claimButton: false },
  // Swap: the siding swaps them; "Not yet!" if red goes straight back out.
  { id: 2, cars: ['R', 'Y'], picture: ['Y', 'R'], canBeMade: true, claimButton: false },
  // Turn it round: the siding turns a whole train round.
  { id: 3, cars: ['R', 'Y', 'B'], picture: ['B', 'Y', 'R'], canBeMade: true, claimButton: false },
  // Mix: out at the right moment. "Can't be done?" appears, and this train can be made.
  { id: 4, cars: ['R', 'Y', 'B'], picture: ['Y', 'R', 'B'], canBeMade: true, claimButton: true, introCard: true },
  // Can it be done? The impossible train.
  { id: 5, cars: ['R', 'Y', 'B'], picture: ['B', 'R', 'Y'], canBeMade: false, claimButton: true },
  // Four: longer bridges, more chances to bury the one you need.
  { id: 6, cars: ['R', 'Y', 'B', 'G'], picture: ['Y', 'B', 'R', 'G'], canBeMade: true, claimButton: true },
  // Four, or not? The impossible part hides inside a longer train.
  { id: 7, cars: ['R', 'Y', 'B', 'G'], picture: ['Y', 'G', 'R', 'B'], canBeMade: false, claimButton: true },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}
