/**
 * Hints, from the solver, so they are right from wherever the child is.
 *
 * The first ask is a question about the carriage the train needs next: can
 * it get out right now? The second ask gives the next move of the one way to
 * make the train, or "undo" once the yard is stuck. On a level whose picture
 * can't be made it leads toward the furthest the picture gets, which walks
 * the child into the stuck; there it asks whether the train can be made at all.
 */
import type { Level } from './levels';
import { nextNeeded, stuck, type Car, type Move, type Yard } from './rules';
import { canBeMade, furthestRoute, nextMove } from './solver';

export type SecondHint =
  | { readonly kind: 'move'; readonly move: Move }
  /** Stuck on a level that can be made: take the last move back. */
  | { readonly kind: 'undo' }
  /** Stuck on a level that can't: can this train be made at all? */
  | { readonly kind: 'question' };

export interface Hint {
  /** The carriage the train needs next: the first ask is about it. */
  readonly next: Car;
  readonly second: SecondHint;
}

/** The hint from `yard`, or `null` once the train is finished. */
export function hintFor(level: Level, yard: Yard): Hint | null {
  const next = nextNeeded(yard, level.picture);
  if (next === null) return null;
  return { next, second: secondHint(level, yard) };
}

function secondHint(level: Level, yard: Yard): SecondHint {
  const makeable = canBeMade(level);
  if (stuck(yard, level.picture)) return makeable ? { kind: 'undo' } : { kind: 'question' };
  if (makeable) {
    const move = nextMove(level, yard);
    if (move) return { kind: 'move', move };
    return { kind: 'undo' };
  }
  const route = furthestRoute(level, yard);
  const move = route.moves[0];
  return move ? { kind: 'move', move } : { kind: 'question' };
}
