import { describe, expect, it } from 'vitest';
import { distancesToGoal, type Problem as BfsProblem } from '@shared/search';
import { LEVELS } from '../src/logic/levels';
import { START, apply, crossings, isHome, keyOf, type Crossing, type Position } from '../src/logic/rules';
import { problemFor, solve } from '../src/logic/solver';
import { cheapestFrom, cheapestToGoal, type Problem } from '../src/logic/search';

describe('uniform-cost search', () => {
  it('agrees with the shared breadth-first search when every crossing costs 1', () => {
    for (const level of LEVELS) {
      const bfs: BfsProblem<Position, Crossing> = {
        key: keyOf,
        steps: (position) => crossings(level, position).map((move) => ({ move, next: apply(position, move) })),
        isGoal: (position) => isHome(level, position),
      };
      const ucs: Problem<Position, Crossing> = {
        key: keyOf,
        steps: (position) => crossings(level, position).map((move) => ({ move, next: apply(position, move), cost: 1 })),
        isGoal: (position) => isHome(level, position),
      };
      const expected = distancesToGoal(bfs, START);
      const actual = cheapestToGoal(ucs, START);
      expect(actual.size).toBe(expected.size);
      for (const [key, distance] of expected) expect(actual.get(key)).toBe(distance);
    }
  });

  it('finds the cheapest way even when a longer list of steps is cheaper', () => {
    // A→C costs 10 directly, or 1 + 1 by way of B.
    const edges: Record<string, [string, number][]> = { A: [['C', 10], ['B', 1]], B: [['C', 1]], C: [] };
    const problem: Problem<string, string> = {
      key: (state) => state,
      steps: (state) => edges[state].map(([next, cost]) => ({ move: `${state}>${next}`, next, cost })),
      isGoal: (state) => state === 'C',
    };
    expect(cheapestFrom(problem, 'A').get('C')).toBe(2);
    expect(cheapestToGoal(problem, 'A').get('A')).toBe(2);
  });

  it('the minutes to home plus the minutes from the start are at least the quickest time, and equal exactly on quickest routes', () => {
    for (const level of LEVELS) {
      const { positions, fromStart, toHome, quickest } = solve(level);
      const problem = problemFor(level);
      for (const position of positions) {
        const key = keyOf(position);
        const total = fromStart.get(key)! + toHome.get(key)!;
        expect(total).toBeGreaterThanOrEqual(quickest);
        // On a quickest route exactly when some quickest crossing list passes through it:
        // equal totals mean a cheapest way in joined to a cheapest way out.
        if (total === quickest) {
          const onward = problem.steps(position).some((step) => toHome.get(keyOf(step.next))! + step.cost === toHome.get(key));
          expect(onward || isHome(level, position)).toBe(true);
        }
      }
    }
  });
});
