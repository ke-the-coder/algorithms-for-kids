/**
 * "Can't be done?": the child claims the picture can't be made.
 *
 * The search decides. When the child is right, the claim carries the proof
 * for the card: the reason (a, b and c), the moves the picture would need if
 * carriages could leave the siding in any order, and the bridges that would
 * have to cross.
 */
import { bridgesOf, crossings, type Bridge } from './bridges';
import type { Level } from './levels';
import { movesNeeded, reasonFor, type Reason } from './picture';
import type { Move } from './rules';
import { canBeMade } from './solver';

export type ClaimResult =
  /** It can be done: nothing changes. */
  | { readonly right: false }
  | {
      readonly right: true;
      readonly reason: Reason;
      readonly moves: readonly Move[];
      readonly bridges: readonly Bridge[];
      readonly crossings: readonly (readonly [Bridge, Bridge])[];
    };

export function claim(level: Level): ClaimResult {
  if (canBeMade(level)) return { right: false };
  const reason = reasonFor(level.cars, level.picture);
  if (!reason) throw new Error(`Level ${level.id} can't be made, but no three carriages say why`);
  const moves = movesNeeded(level.cars, level.picture);
  const bridges = bridgesOf(moves);
  return { right: true, reason, moves, bridges, crossings: crossings(bridges) };
}
