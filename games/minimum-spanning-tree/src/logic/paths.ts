/**
 * Getting about the lagoon on a given set of ropes: which islands can be
 * reached, and the way with the fewest ropes from one island to another.
 * Islands are the states and the allowed ropes are the moves, for the shared
 * breadth-first search.
 */
import { reachable, shortestRoute, type Problem } from '@shared/search';
import { otherEnd, type IslandId, type Level } from './levels';

/** A way across the lagoon: the islands passed through, and the ropes between them. */
export interface Path {
  readonly islands: readonly IslandId[];
  readonly ropes: readonly number[];
}

function problem(level: Level, allowed: readonly number[], goal: IslandId | null): Problem<IslandId, number> {
  return {
    key: (id) => id,
    steps: (id) => {
      const out: { move: number; next: IslandId }[] = [];
      for (const i of allowed) {
        const next = otherEnd(level.ropes[i], id);
        if (next !== null) out.push({ move: i, next });
      }
      return out;
    },
    isGoal: (id) => id === goal,
  };
}

/** Every island that can be reached from `from` on the allowed ropes, itself included. */
export function reachableFrom(level: Level, from: IslandId, allowed: readonly number[]): Set<IslandId> {
  return new Set(reachable(problem(level, allowed, null), from));
}

/** The way with the fewest ropes from `a` to `b` on the allowed ropes, or null. */
export function pathBetween(level: Level, a: IslandId, b: IslandId, allowed: readonly number[]): Path | null {
  const route = shortestRoute(problem(level, allowed, b), a);
  return route ? { islands: route.states, ropes: route.moves } : null;
}
