/**
 * The rules of the Tower of Hanoi, told as turtles on three rocks.
 *
 * Turtles are numbered by size, smallest first: turtle 0 is the littlest.
 * A state says which rock each turtle is on. Because a turtle may only sit on
 * a bigger one, the order of a stack never needs storing: on any rock the
 * turtles are always biggest at the bottom.
 */

/** 0 the left rock, 1 the middle rock, 2 the sunny rock. */
export type Rock = 0 | 1 | 2;
export const ROCKS: readonly Rock[] = [0, 1, 2];
export const LEFT: Rock = 0;
export const MIDDLE: Rock = 1;
export const SUNNY: Rock = 2;

/** Which rock each turtle is on, smallest turtle first. */
export type State = readonly Rock[];

export interface Move {
  /** The turtle that moves (0 is the littlest). */
  readonly turtle: number;
  readonly from: Rock;
  readonly to: Rock;
}

export type Refusal =
  /** There is no turtle on the rock it should come from. */
  | 'empty'
  /** It would be put back where it is. */
  | 'same'
  /** It would sit on a smaller turtle. */
  | 'heavy';

export function startState(turtles: number): State {
  return Array.from({ length: turtles }, () => LEFT);
}

export function goalState(turtles: number): State {
  return Array.from({ length: turtles }, () => SUNNY);
}

export function isWon(state: State): boolean {
  return state.every((rock) => rock === SUNNY);
}

/** The fewest moves for a tower of `turtles`: 2ⁿ − 1. */
export function fewestMoves(turtles: number): number {
  return 2 ** turtles - 1;
}

/** The turtle on top of a rock, or −1 when the rock is empty. */
export function topTurtle(state: State, rock: Rock): number {
  return state.indexOf(rock);
}

/** The turtles on a rock, from the bottom up. */
export function stackOn(state: State, rock: Rock): number[] {
  const stack: number[] = [];
  for (let turtle = state.length - 1; turtle >= 0; turtle -= 1) if (state[turtle] === rock) stack.push(turtle);
  return stack;
}

/** Why the top turtle of `from` can't go to `to`, or `null` when it can. */
export function checkMove(state: State, from: Rock, to: Rock): Refusal | null {
  const turtle = topTurtle(state, from);
  if (turtle < 0) return 'empty';
  if (from === to) return 'same';
  const below = topTurtle(state, to);
  if (below >= 0 && below < turtle) return 'heavy';
  return null;
}

export type Outcome =
  | { readonly ok: true; readonly move: Move; readonly state: State }
  | { readonly ok: false; readonly reason: Refusal };

/** Moves the top turtle of `from` onto `to`, or says why it can't. */
export function tryMove(state: State, from: Rock, to: Rock): Outcome {
  const reason = checkMove(state, from, to);
  if (reason) return { ok: false, reason };
  const turtle = topTurtle(state, from);
  const next = state.slice();
  next[turtle] = to;
  return { ok: true, move: { turtle, from, to }, state: next };
}

/** Applies a move that is known to be legal; throws on one that isn't. */
export function applyMove(state: State, move: Move): State {
  const outcome = tryMove(state, move.from, move.to);
  if (!outcome.ok) throw new Error(`Illegal move (${outcome.reason}): ${JSON.stringify(move)}`);
  if (outcome.move.turtle !== move.turtle) throw new Error(`Turtle ${move.turtle} is not on top of rock ${move.from}`);
  return outcome.state;
}

export function legalMoves(state: State): Move[] {
  const moves: Move[] = [];
  for (const from of ROCKS) {
    for (const to of ROCKS) {
      if (checkMove(state, from, to) === null) moves.push({ turtle: topTurtle(state, from), from, to });
    }
  }
  return moves;
}

/** The rock that is neither of these two. */
export function spareRock(a: Rock, b: Rock): Rock {
  return (3 - a - b) as Rock;
}

export function stateKey(state: State): string {
  return state.join('');
}

/** Every state of a puzzle with `turtles` turtles: 3ⁿ of them, in counting order. */
export function allStates(turtles: number): State[] {
  const states: State[] = [];
  for (let index = 0; index < 3 ** turtles; index += 1) {
    const state: Rock[] = [];
    let rest = index;
    for (let turtle = 0; turtle < turtles; turtle += 1) {
      state.push((rest % 3) as Rock);
      rest = Math.floor(rest / 3);
    }
    states.push(state);
  }
  return states;
}

/** The states a list of moves passes through, starting with `from`. */
export function statesAlong(from: State, moves: readonly Move[]): State[] {
  const states = [from];
  let state = from;
  for (const move of moves) {
    state = applyMove(state, move);
    states.push(state);
  }
  return states;
}
