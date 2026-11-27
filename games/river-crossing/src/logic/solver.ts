/**
 * Breadth-first search over the puzzle. It only ever steps through safe
 * states, so whatever it returns is a route a player could really take.
 */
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

/** Every safe state that can be reached from `from`, in the order the search finds them. */
export function reachableSafeStates(level: Level, from: State = initialState(level)): State[] {
  const seen = new Map<string, State>([[stateKey(level, from), from]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    for (const { next } of safeSteps(level, queue[head])) {
      const key = stateKey(level, next);
      if (seen.has(key)) continue;
      seen.set(key, next);
      queue.push(next);
    }
  }
  return [...seen.values()];
}

/**
 * How many crossings each safe state is from the goal. States that can't
 * reach the goal at all are left out.
 */
export function distancesToGoal(level: Level, from: State = initialState(level)): Map<string, number> {
  const states = reachableSafeStates(level, from);
  // Crossings can always be undone by the same riders, so the safe states form
  // an undirected graph and one search outward from the goal covers them all.
  const distances = new Map<string, number>();
  let frontier = states.filter((state) => isWon(level, state));
  for (const state of frontier) distances.set(stateKey(level, state), 0);
  for (let depth = 1; frontier.length > 0; depth += 1) {
    const nextFrontier: State[] = [];
    for (const state of frontier) {
      for (const { next } of safeSteps(level, state)) {
        const key = stateKey(level, next);
        if (distances.has(key)) continue;
        distances.set(key, depth);
        nextFrontier.push(next);
      }
    }
    frontier = nextFrontier;
  }
  return distances;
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
  const distances = distancesToGoal(level, from);
  const total = distances.get(stateKey(level, from));
  if (total === undefined) return [];

  const routes: Route[] = [];
  const walk = (state: State, states: State[], moves: Move[]) => {
    if (routes.length >= limit) return;
    const remaining = distances.get(stateKey(level, state)) ?? Infinity;
    if (remaining === 0) {
      routes.push({ states: [...states], moves: [...moves] });
      return;
    }
    for (const { move, next } of safeSteps(level, state)) {
      if (distances.get(stateKey(level, next)) !== remaining - 1) continue;
      states.push(next);
      moves.push(move);
      walk(next, states, moves);
      states.pop();
      moves.pop();
    }
  };
  walk(from, [from], []);
  return routes;
}

/** The fewest crossings needed from `from`, or `null` if the goal can't be reached. */
export function crossingsNeeded(level: Level, from: State = initialState(level)): number | null {
  const route = solve(level, from);
  return route ? route.moves.length : null;
}
