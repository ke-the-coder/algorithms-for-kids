import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/logic/levels';
import {
  goBack,
  isTried,
  isWay,
  isWon,
  keyOf,
  mirror,
  moveIn,
  startCliff,
  stuckState,
  usableCaves,
  type Cliff,
  type Placement,
} from '../src/logic/rules';
import { allWays, finishFrom, hintFor } from '../src/logic/search';

/** Every cliff (dragons and footprints) a child can reach by moving in and going back. */
function reachable(size: number): Cliff[] {
  const key = (cliff: Cliff) => `${keyOf(cliff.placed)}|${cliff.tried.map(keyOf).join('/')}`;
  const seen = new Map<string, Cliff>();
  const queue: Cliff[] = [startCliff(size)];
  seen.set(key(queue[0]), queue[0]);
  while (queue.length) {
    const cliff = queue.shift()!;
    const next: Cliff[] = [];
    if (cliff.placed.length < size) {
      for (const cave of usableCaves(cliff)) {
        const result = moveIn(cliff, cliff.placed.length, cave);
        if (result.ok) next.push(result.cliff);
      }
    }
    const back = cliff.placed.length < size ? goBack(cliff) : null;
    if (back) next.push(back.cliff);
    for (const other of next) {
      const k = key(other);
      if (!seen.has(k)) {
        seen.set(k, other);
        queue.push(other);
      }
    }
  }
  return [...seen.values()];
}

/** The ways that start with the cliff's dragons and don't use a cave with footprints on the glowing ledge. */
function waysFrom(cliff: Cliff, ways: readonly Placement[]): Placement[] {
  const ledge = cliff.placed.length;
  return ways.filter(
    (way) => cliff.placed.every((cave, index) => way[index] === cave) && !isTried(cliff, ledge, way[ledge]),
  );
}

function after(cliff: Cliff, cave: number): Cliff {
  const result = moveIn(cliff, cliff.placed.length, cave);
  if (!result.ok) throw new Error(`hint move refused: ${result.reason}`);
  return result.cliff;
}

describe('the ways', () => {
  it('has 2, 10 and 4 ways for 4, 5 and 6 dragons, each one valid', () => {
    expect(allWays(4).length).toBe(2);
    expect(allWays(5).length).toBe(10);
    expect(allWays(6).length).toBe(4);
    for (const level of LEVELS) {
      const ways = allWays(level.size);
      expect(ways.length).toBe(level.ways);
      for (const way of ways) expect(isWay(level.size, way)).toBe(true);
    }
  });

  it('the two 4×4 ways are mirror images', () => {
    const [a, b] = allWays(4);
    expect(mirror(4, a)).toEqual(b);
    expect(a).toEqual([1, 3, 0, 2]);
  });
});

describe('finishing from here', () => {
  it('finds the rest of a way, preferring one not found yet', () => {
    const ways = allWays(4);
    expect(finishFrom(startCliff(4))).toEqual(ways[0]);
    expect(finishFrom(startCliff(4), [ways[0]])).toEqual(ways[1]);
    // Both found: any way will do.
    expect(finishFrom(startCliff(4), ways)).toEqual(ways[0]);
    // Red in cave 1: nothing can be finished.
    expect(finishFrom(after(startCliff(4), 0))).toBeNull();
  });
});

describe('the hint', () => {
  for (const size of [4, 5]) {
    const ways = allWays(size);
    const cliffs = reachable(size).filter((cliff) => cliff.placed.length < size);

    it(`from every reachable ${size}×${size} cliff, its move leaves a way, and it says go back exactly when none can be finished`, () => {
      expect(cliffs.length).toBeGreaterThan(size * 4);
      for (const cliff of cliffs) {
        const hint = hintFor(cliff)!;
        expect(hint).not.toBeNull();
        const possible = waysFrom(cliff, ways).length > 0;
        expect(hint.move.kind === 'back').toBe(!possible);
        expect(hint.stuck).toBe(stuckState(cliff).kind !== 'none');
        expect(hint.ask).toBe(hint.stuck ? 'stuck' : 'look');
        if (hint.move.kind === 'move') {
          expect(hint.move.dragon).toBe(cliff.placed.length);
          const next = after(cliff, hint.move.cave);
          expect(isWon(next) || finishFrom(next) !== null).toBe(true);
        } else {
          expect(hint.move.dragon).toBe(cliff.placed.length - 1);
        }
      }
    });

    it(`on ${size}×${size}, prefers a way not yet found when one can be reached`, () => {
      for (const found of ways.map((way) => [way])) {
        for (const cliff of cliffs) {
          const hint = hintFor(cliff, found)!;
          const open = waysFrom(cliff, ways).filter((way) => keyOf(way) !== keyOf(found[0]));
          if (!open.length || hint.move.kind !== 'move') continue;
          const cave = hint.move.cave;
          expect(open.some((way) => way[cliff.placed.length] === cave)).toBe(true);
        }
      }
    });
  }

  it('has nothing to say once the cliff is full', () => {
    let cliff = startCliff(4);
    for (const cave of [1, 3, 0, 2]) cliff = after(cliff, cave);
    expect(hintFor(cliff)).toBeNull();
  });
});
