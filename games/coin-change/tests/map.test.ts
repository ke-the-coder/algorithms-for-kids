import { describe, expect, it } from 'vitest';
import { puzzleMap } from '../src/logic/map';

describe('the puzzle map', () => {
  it('matches the mock for coins 1, 3, 4: every arc, the jars, and coral at 6 and 10', () => {
    const map = puzzleMap([1, 3, 4], 6, [3, 3]);
    expect(map.limit).toBe(12);
    expect(map.jars.map((jar) => jar.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(map.jars[0].arc).toBeNull();
    expect(map.jars[0].coins).toEqual([]);
    const arcs = map.jars.slice(1).map((jar) => [jar.arc!.from, jar.n, jar.arc!.coin]);
    expect(arcs).toEqual([
      [0, 1, 1],
      [1, 2, 1],
      [0, 3, 3],
      [0, 4, 4],
      [1, 5, 4],
      [3, 6, 3],
      [3, 7, 4],
      [4, 8, 4],
      [5, 9, 4],
      [6, 10, 4],
      [7, 11, 4],
      [8, 12, 4],
    ]);
    expect(map.jars.map((jar) => jar.fewest)).toEqual([0, 1, 2, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    expect(map.jars.map((jar) => jar.greedy.length)).toEqual([0, 1, 2, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3]);
    expect(map.jars.filter((jar) => jar.worse).map((jar) => jar.n)).toEqual([6, 10]);
    expect(map.jars[6].greedy).toEqual([4, 1, 1]);
    expect(map.jars[10].greedy).toEqual([4, 4, 1, 1]);
    expect(map.greedyAlwaysFewest).toBe(false);
  });

  it('follows the child’s coins in the order put down, on the best arcs for 3 + 3', () => {
    const map = puzzleMap([1, 3, 4], 6, [3, 3]);
    expect(map.hops).toEqual([
      { from: 0, to: 3, coin: 3, onArc: true },
      { from: 3, to: 6, coin: 3, onArc: true },
    ]);
  });

  it('draws a kept payment’s hops even where they aren’t the jar’s best arcs', () => {
    const map = puzzleMap([1, 3, 4], 6, [4, 1, 1]);
    expect(map.hops).toEqual([
      { from: 0, to: 4, coin: 4, onArc: true },
      { from: 4, to: 5, coin: 1, onArc: false },
      { from: 5, to: 6, coin: 1, onArc: false },
    ]);
  });

  it('follows a poured jar’s coins in its order', () => {
    // A 3, then jar 7 (4 + 3) poured: 0 → 3 → 7 → 10.
    const map = puzzleMap([1, 3, 4], 10, [3, 4, 3]);
    expect(map.hops.map((hop) => [hop.from, hop.to, hop.coin])).toEqual([
      [0, 3, 3],
      [3, 7, 4],
      [7, 10, 3],
    ]);
    expect(map.hops.map((hop) => hop.onArc)).toEqual([true, true, false]);
  });

  it('for everyday coins, no pill turns coral', () => {
    const map = puzzleMap([1, 2, 5], 8, [5, 2, 1]);
    expect(map.jars.some((jar) => jar.worse)).toBe(false);
    expect(map.greedyAlwaysFewest).toBe(true);
  });

  it('for coins 1, 4, 5, coral at 8 and 12', () => {
    const map = puzzleMap([1, 4, 5], 8, [4, 4]);
    expect(map.jars.filter((jar) => jar.worse).map((jar) => jar.n)).toEqual([8, 12]);
    expect(map.jars[8].greedy).toEqual([5, 1, 1, 1]);
    expect(map.jars[8].coins).toEqual([4, 4]);
  });
});
