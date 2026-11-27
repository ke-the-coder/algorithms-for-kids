import { describe, expect, it } from 'vitest';
import { mapPosition, pathOf, puzzleMap, shortestPath } from '../src/logic/map';
import { fewestMoves, startState } from '../src/logic/rules';
import { solve } from '../src/logic/solver';

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the puzzle map', () => {
  it.each([1, 2, 3, 4, 5])('has 3ⁿ states and 3(3ⁿ − 1)/2 edges (%i turtles)', (turtles) => {
    const map = puzzleMap(turtles);
    expect(map.states).toHaveLength(3 ** turtles);
    expect(map.edges).toHaveLength((3 * (3 ** turtles - 1)) / 2);
  });

  it('has 39 edges for 3 turtles', () => {
    expect(puzzleMap(3).edges).toHaveLength(39);
  });

  it.each([1, 2, 3, 4, 5])('joins every edge between positions exactly one step apart (%i turtles)', (turtles) => {
    const map = puzzleMap(turtles);
    for (const edge of map.edges) {
      expect(distance(map.positions[edge.a], map.positions[edge.b])).toBeCloseTo(1, 6);
    }
  });

  it.each([2, 3, 4, 5])('puts every state in its own place (%i turtles)', (turtles) => {
    const map = puzzleMap(turtles);
    const places = new Set(map.positions.map((p) => `${p.x.toFixed(6)},${p.y.toFixed(6)}`));
    expect(places.size).toBe(map.states.length);
  });

  it.each([2, 3, 4, 5])('has the start bottom-left and the goal bottom-right (%i turtles)', (turtles) => {
    const map = puzzleMap(turtles);
    const side = 2 ** turtles - 1;
    expect(map.side).toBe(side);
    expect(map.positions[map.start]).toEqual({ x: 0, y: 0 });
    expect(map.positions[map.goal]).toEqual({ x: side, y: 0 });
    // Nothing lies below the bottom edge or outside the triangle.
    for (const p of map.positions) {
      expect(p.y).toBeLessThanOrEqual(1e-9);
      expect(p.x).toBeGreaterThanOrEqual(-1e-9);
      expect(p.x).toBeLessThanOrEqual(side + 1e-9);
    }
    // The top corner is everyone on the middle rock.
    const top = mapPosition(Array(turtles).fill(1));
    expect(top.x).toBeCloseTo(side / 2, 9);
    expect(top.y).toBeCloseTo((-side * Math.sqrt(3)) / 2, 9);
  });

  it.each([2, 3, 4, 5])('lays a shortest solution along the bottom edge (%i turtles)', (turtles) => {
    const map = puzzleMap(turtles);
    const path = shortestPath(map);
    expect(path).toHaveLength(fewestMoves(turtles) + 1);
    path.forEach((index, step) => expect(map.positions[index]).toEqual({ x: step, y: 0 }));
  });

  it('gives each state the region of its biggest turtle, inside that region triangle', () => {
    const map = puzzleMap(3);
    map.states.forEach((state, index) => {
      expect(map.regions[index]).toBe(state[2]);
      const [a, b, c] = map.regionCorners[map.regions[index]];
      const p = map.positions[index];
      // Barycentric check: inside (or on) the region's triangle.
      const area = (p1: typeof a, p2: typeof a, p3: typeof a) => (p2.x - p1.x) * (p3.y - p1.y) - (p3.x - p1.x) * (p2.y - p1.y);
      const total = area(a, b, c);
      const s = area(p, b, c) / total;
      const t = area(a, p, c) / total;
      const u = area(a, b, p) / total;
      for (const w of [s, t, u]) expect(w).toBeGreaterThanOrEqual(-1e-9);
    });
    // The three regions are smaller copies: corners at the big triangle's corners.
    expect(map.regionCorners[0][0]).toEqual({ x: 0, y: 0 });
    expect(map.regionCorners[2][2]).toEqual({ x: 7, y: 0 });
  });

  it("turns a game's moves into a path on the map, walked legs included", () => {
    const map = puzzleMap(2);
    const moves = [
      { turtle: 0, from: 0, to: 2 } as const,
      { turtle: 0, from: 2, to: 0 } as const,
      ...solve(startState(2)).moves,
    ];
    const path = pathOf(map, moves);
    expect(path).toHaveLength(moves.length + 1);
    expect(path[0]).toBe(map.start);
    expect(path[2]).toBe(map.start);
    expect(path[path.length - 1]).toBe(map.goal);
    for (let i = 1; i < path.length; i += 1) {
      expect(distance(map.positions[path[i - 1]], map.positions[path[i]])).toBeCloseTo(1, 6);
    }
  });
});
