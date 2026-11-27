/**
 * Frog's trick: carrying a tower of the k smallest turtles, still one turtle
 * at a time, using the plan the child has already found by hand.
 */
import { ROCKS, applyMove, spareRock, type Move, type Rock, type State } from './rules';

/**
 * The tower Frog offers on a level with `turtles` turtles when it has learned
 * towers of `learned`: the biggest it knows, but never the whole tower, and
 * nothing under 2 (a tower of one is just a move). 0 means Frog can't help.
 */
export function frogTowerSize(learned: number, turtles: number): number {
  const size = Math.min(learned, turtles - 1);
  return size >= 2 ? size : 0;
}

/**
 * Where Frog can lift a tower of the `size` smallest turtles from: the rock
 * they are all on, or `null` when they are not stacked together. When they
 * share a rock they are always its top `size` turtles, since every other
 * turtle on it is bigger.
 */
export function towerRock(state: State, size: number): Rock | null {
  if (size < 1 || size > state.length) return null;
  const rock = state[0];
  for (let turtle = 1; turtle < size; turtle += 1) if (state[turtle] !== rock) return null;
  return rock;
}

/**
 * Frog's plan: the moves that carry the `size` smallest turtles from one rock
 * to another. It is the classic recursion: the smaller tower to the spare
 * rock, the biggest of them across, the smaller tower back on top.
 */
export function frogPlan(size: number, from: Rock, to: Rock): Move[] {
  if (size <= 0 || from === to) return [];
  const spare = spareRock(from, to);
  return [...frogPlan(size - 1, from, spare), { turtle: size - 1, from, to }, ...frogPlan(size - 1, spare, to)];
}

/** The rocks Frog's tower could be sent to from `state`: the two it isn't on. */
export function frogTargets(state: State, size: number): Rock[] {
  const from = towerRock(state, size);
  return from === null ? [] : ROCKS.filter((rock) => rock !== from);
}

/** Where everyone ends up after Frog carries its tower from `state` to `to`, or `null` if it can't. */
export function afterFrog(state: State, size: number, to: Rock): State | null {
  const from = towerRock(state, size);
  if (from === null || from === to) return null;
  return frogPlan(size, from, to).reduce(applyMove, state);
}
