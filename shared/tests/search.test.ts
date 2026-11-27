import { describe, expect, it } from 'vitest';
import { distancesToGoal, reachable, shortestRoute, shortestRoutes, type Problem } from '../search';

/** A number line from 0 to 10: step +1 or +2, goal is 7. Moves can't be undone. */
const line: Problem<number, number> = {
  key: (n) => String(n),
  steps: (n) =>
    [1, 2].filter((d) => n + d <= 10).map((d) => ({ move: d, next: n + d })),
  isGoal: (n) => n === 7,
};

/** A small undirected graph: a square A-B-C-D with a dead end E off A. Goal is C. */
const square: Record<string, string[]> = { A: ['B', 'D', 'E'], B: ['A', 'C'], C: ['B', 'D'], D: ['A', 'C'], E: ['A'] };
const graph: Problem<string, string> = {
  key: (s) => s,
  steps: (s) => square[s].map((next) => ({ move: `${s}>${next}`, next })),
  isGoal: (s) => s === 'C',
};

describe('the shared breadth-first search', () => {
  it('finds every reachable state, starting with the start', () => {
    expect(reachable(line, 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(reachable(line, 9)).toEqual([9, 10]);
    expect(new Set(reachable(graph, 'E'))).toEqual(new Set(['A', 'B', 'C', 'D', 'E']));
  });

  it('measures distances to the goal along moves that cannot be undone', () => {
    const d = distancesToGoal(line, 0);
    expect(d.get('0')).toBe(4);
    expect(d.get('5')).toBe(1);
    expect(d.get('7')).toBe(0);
    // Past the goal there is no way back.
    expect(d.has('8')).toBe(false);
  });

  it('finds a shortest route that really leads to the goal', () => {
    const route = shortestRoute(graph, 'E')!;
    expect(route.states[0]).toBe('E');
    expect(route.states[route.states.length - 1]).toBe('C');
    expect(route.moves).toHaveLength(3);
    expect(route.moves[0]).toBe('E>A');
  });

  it('lists every shortest route, up to a limit', () => {
    expect(shortestRoutes(graph, 'A')).toHaveLength(2);
    expect(shortestRoutes(graph, 'A', 1)).toHaveLength(1);
    expect(shortestRoutes(line, 0).every((r) => r.moves.length === 4)).toBe(true);
  });

  it('returns nothing when the goal cannot be reached', () => {
    expect(shortestRoute(line, 8)).toBeNull();
    expect(shortestRoutes(line, 9)).toEqual([]);
  });

  it('has an empty route from the goal itself', () => {
    const route = shortestRoute(graph, 'C')!;
    expect(route.moves).toEqual([]);
    expect(route.states).toEqual(['C']);
  });
});
