/**
 * Works out what to hint at, from wherever the player has got to.
 *
 * The solver supplies the next crossing; this module turns it into the two
 * things the hint UI needs: which question would point a child at the reason
 * for that crossing, and which single tap comes next given who is already
 * sitting in the boat.
 */
import {
  applyMove,
  isWon,
  itemsOn,
  otherBank,
  type ItemId,
  type Level,
  type Move,
  type State,
} from './puzzle';
import { solve } from './solver';

export type HintQuestion =
  /** Leaving now would put a bad pair together: "Who can't be left alone together?" */
  | { readonly kind: 'who-cant-stay' }
  /** Nobody needs to ride; someone is still waiting on the far bank. */
  | { readonly kind: 'who-is-waiting' }
  /** The next passenger can't stay where they land, so something will have to come back. */
  | { readonly kind: 'can-bring-back' }
  /** The next passenger is the one who gets on with whoever is already across. */
  | { readonly kind: 'who-is-safe-with'; readonly companion: ItemId }
  /** One more crossing finishes the puzzle. */
  | { readonly kind: 'who-is-left' };

export type HintStep =
  /** Put this passenger in the boat. */
  | { readonly kind: 'board'; readonly item: ItemId }
  /** Take this passenger out of the boat. */
  | { readonly kind: 'unboard'; readonly item: ItemId }
  /** Everyone who should ride is aboard: go. */
  | { readonly kind: 'go' };

export interface Hint {
  /** The solver's next crossing. */
  readonly move: Move;
  /** Who should ride with the pilot (empty when the boat should cross empty). */
  readonly passengers: readonly ItemId[];
  /** Toward the goal bank, or back toward the start bank. */
  readonly direction: 'across' | 'back';
  readonly question: HintQuestion;
  /** The next tap, given who is aboard right now. */
  readonly step: HintStep;
}

function conflictBetween(level: Level, a: ItemId, b: ItemId): boolean {
  return level.conflicts.some(
    (rule) => (rule.threat === a && rule.victim === b) || (rule.threat === b && rule.victim === a),
  );
}

function hasConflict(level: Level, items: readonly ItemId[]): boolean {
  return items.some((a, index) => items.slice(index + 1).some((b) => conflictBetween(level, a, b)));
}

function chooseQuestion(level: Level, state: State, move: Move, passengers: readonly ItemId[]): HintQuestion {
  const next = applyMove(level, state, move);
  if (isWon(level, next)) return { kind: 'who-is-left' };
  if (passengers.length === 0) return { kind: 'who-is-waiting' };

  const isPilot = (item: ItemId) => level.pilots.includes(item) || level.guardians.includes(item);
  const here = itemsOn(level, state, state.boat).filter((item) => !isPilot(item));
  const there = itemsOn(level, state, otherBank(state.boat)).filter((item) => !isPilot(item));

  // The pair that mustn't be left is right here, so pointing at it is the hint.
  if (hasConflict(level, here) && (state.boat === level.goalBank || there.length === 0)) {
    return { kind: 'who-cant-stay' };
  }
  const clash = there.some((item) => passengers.some((rider) => conflictBetween(level, rider, item)));
  if (clash) return { kind: 'can-bring-back' };
  if (there.length > 0) return { kind: 'who-is-safe-with', companion: there[0] };
  return { kind: 'who-cant-stay' };
}

/**
 * The hint for a safe, unfinished state, or `null` when there is nothing to
 * hint at (already won, or no route to the goal).
 *
 * @param aboard passengers already sitting in the boat (not the pilot)
 */
export function getHint(level: Level, state: State, aboard: readonly ItemId[] = []): Hint | null {
  if (isWon(level, state)) return null;
  const route = solve(level, state);
  if (!route || route.moves.length === 0) return null;

  const move = route.moves[0];
  const passengers = move.riders.filter((rider) => !level.pilots.includes(rider));
  const stray = aboard.find((item) => !passengers.includes(item));
  const missing = passengers.find((item) => !aboard.includes(item));
  const boatIsFull = aboard.length >= level.boatSeats - 1;

  let step: HintStep;
  if (missing !== undefined && !(stray !== undefined && boatIsFull && level.boatSeats > 2)) {
    // With one passenger seat, tapping the right passenger swaps out the wrong one.
    step = { kind: 'board', item: missing };
  } else if (stray !== undefined) {
    step = { kind: 'unboard', item: stray };
  } else {
    step = { kind: 'go' };
  }

  return {
    move,
    passengers,
    direction: state.boat === level.goalBank ? 'back' : 'across',
    question: chooseQuestion(level, state, move, passengers),
    step,
  };
}
