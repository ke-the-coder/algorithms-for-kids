/**
 * Shortest solutions from anywhere, through the shared breadth-first search.
 *
 * Hanoi has a famous formula, but the hints and the map ask the search, so
 * they are right from wherever the child has wandered to.
 */
import { distancesToGoal, shortestRoute, type Problem, type Route } from '@shared/search';
import { applyMove, goalState, isWon, legalMoves, stateKey, type Move, type State } from './rules';

export const problem: Problem<State, Move> = {
  key: stateKey,
  steps: (state) => legalMoves(state).map((move) => ({ move, next: applyMove(state, move) })),
  isGoal: isWon,
};

const cache = new Map<number, ReadonlyMap<string, number>>();

/**
 * How far every state is from the goal, for a puzzle with `turtles` turtles.
 * Every state can be reached from the goal and every move can be undone, so
 * one search from the goal covers them all. It is kept: at most 243 states.
 */
export function distances(turtles: number): ReadonlyMap<string, number> {
  let known = cache.get(turtles);
  if (!known) {
    known = distancesToGoal(problem, goalState(turtles));
    cache.set(turtles, known);
  }
  return known;
}

/** The fewest moves still needed from `state`. */
export function movesToGo(state: State): number {
  return distances(state.length).get(stateKey(state)) ?? Infinity;
}

/** A shortest solution from `state`. */
export function solve(state: State): Route<State, Move> {
  const route = shortestRoute(problem, state, distances(state.length));
  if (!route) throw new Error(`No way to the goal from ${stateKey(state)}`);
  return route;
}

/** The first move of a shortest solution from `state`, or `null` when it is already won. */
export function nextMove(state: State): Move | null {
  return solve(state).moves[0] ?? null;
}
