/**
 * Breadth-first search over the puzzle. It only ever steps through safe
 * states, so whatever it returns is a route a player could really take.
 *
 * The search itself is shared (`@shared/search`); this file says what a
 * step is for River Crossing and keeps the names the rest of the game uses.
 */
import { distancesToGoal as searchDistances, reachable, shortestRoutes as searchRoutes, type Problem } from '@shared/search';
import {
  applyMove,
  initialState,
  isSafe,
  isWon,
  legalMoves,
  stateKey,
  type Level,
  type Move,
  type State,
} from './puzzle';

export interface Route {
  /** The states passed through, starting with the one the search began at. */
  readonly states: readonly State[];
  /** The crossings between them: `moves[i]` leads from `states[i]` to `states[i + 1]`. */
  readonly moves: readonly Move[];
}

interface Step {
  readonly move: Move;
  readonly next: State;
}

/** The crossings from `state` that don't leave a bad pair behind. */
export function safeSteps(level: Level, state: State): Step[] {
  const steps: Step[] = [];
  for (const move of legalMoves(level, state)) {
    const next = applyMove(level, state, move);
    if (isSafe(level, next)) steps.push({ move, next });
  }
  return steps;
}

/** The puzzle as the shared search sees it. */
function problem(level: Level): Problem<State, Move> {
  return {
    key: (state) => stateKey(level, state),
    steps: (state) => safeSteps(level, state),
    isGoal: (state) => isWon(level, state),
  };
}

/** Every safe state that can be reached from `from`, in the order the search finds them. */
export function reachableSafeStates(level: Level, from: State = initialState(level)): State[] {
  return reachable(problem(level), from);
}

/**
 * How many crossings each safe state is from the goal. States that can't
 * reach the goal at all are left out.
 */
export function distancesToGoal(level: Level, from: State = initialState(level)): Map<string, number> {
  return searchDistances(problem(level), from);
}

/** A shortest safe route from `from` to the goal, or `null` if there isn't one. */
export function solve(level: Level, from: State = initialState(level)): Route | null {
  return shortestRoutes(level, from, 1)[0] ?? null;
}

/**
 * Every shortest safe route from `from` to the goal (there can be several of
 * the same length), up to `limit` of them.
 */
export function shortestRoutes(level: Level, from: State = initialState(level), limit = 64): Route[] {
  if (!isSafe(level, from)) return [];
  return searchRoutes(problem(level), from, limit);
}

/** The fewest crossings needed from `from`, or `null` if the goal can't be reached. */
export function crossingsNeeded(level: Level, from: State = initialState(level)): number | null {
  const route = solve(level, from);
  return route ? route.moves.length : null;
}
