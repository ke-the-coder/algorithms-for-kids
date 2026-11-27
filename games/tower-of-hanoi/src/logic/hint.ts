/**
 * Hints, worked out by the solver from wherever the child is.
 *
 * The first ask is a question about the biggest turtle not yet in the sun:
 * "who is in its way?". Once that turtle is home, the question moves down to
 * the next one, which is the recursion again. The second ask shows the next
 * move of a shortest solution, or suggests Frog when a shortest solution
 * starts by carrying Frog's whole tower.
 */
import { afterFrog, frogTargets, frogTowerSize, towerRock } from './frog';
import { fewestMoves, SUNNY, type Move, type Rock, type State } from './rules';
import { movesToGo, nextMove } from './solver';

export interface FrogHint {
  readonly size: number;
  readonly from: Rock;
  readonly to: Rock;
}

export interface Hint {
  /** The turtle the question is about: the biggest one not on the sunny rock. */
  readonly ask: number;
  /** The next move of a shortest solution. */
  readonly move: Move;
  /** Set when a shortest solution begins with Frog carrying its whole tower. */
  readonly frog: FrogHint | null;
}

/** The biggest turtle not yet on the sunny rock, or −1 when everyone is home. */
export function askTurtle(state: State): number {
  for (let turtle = state.length - 1; turtle >= 0; turtle -= 1) if (state[turtle] !== SUNNY) return turtle;
  return -1;
}

/**
 * A shortest way to start with Frog's tower of `size`, if there is one:
 * carrying it must bring the goal exactly as many moves closer as it takes.
 */
export function frogHint(state: State, size: number): FrogHint | null {
  if (size < 2) return null;
  const from = towerRock(state, size);
  if (from === null) return null;
  const before = movesToGo(state);
  for (const to of frogTargets(state, size)) {
    const after = afterFrog(state, size, to);
    if (after && movesToGo(after) === before - fewestMoves(size)) return { size, from, to };
  }
  return null;
}

/** The hint from `state` when Frog has learned towers of `learned`; `null` once won. */
export function hintFor(state: State, learned = 0): Hint | null {
  const move = nextMove(state);
  if (!move) return null;
  return { ask: askTurtle(state), move, frog: frogHint(state, frogTowerSize(learned, state.length)) };
}

/**
 * The hint while a turtle is lifted from `held`: if it is the right turtle,
 * the rock it should go to; otherwise, back to its own rock.
 */
export function heldHint(state: State, held: Rock): { readonly right: boolean; readonly to: Rock } | null {
  const move = nextMove(state);
  if (!move) return null;
  return move.from === held ? { right: true, to: move.to } : { right: false, to: held };
}
