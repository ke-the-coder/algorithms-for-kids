import { describe, expect, test } from 'vitest';
import { flip, isComplete, lampsNow, setPiece, showWay, startPlay, tryEveryWay, undo, wayNow, works, count } from '../src/logic/play';
import { resultOf, starsFor } from '../src/logic/result';
import { fits, spotById, ways } from '../src/logic/rules';
import type { Level } from '../src/logic/types';
import { L1, L2, L3, L4, L5, LEVELS, playChanges } from './helpers';

const checkedWays = (p: ReturnType<typeof startPlay>) => p.checked.flatMap((v, i) => (v ? [i] : []));

/** Applies a Try every way run as the game does: every way, then back to where it stops. */
function runTry(play: ReturnType<typeof startPlay>) {
  const run = tryEveryWay(play);
  if (!run) return { play, run };
  let p = play;
  for (const w of run.visits) p = showWay(p, w);
  p = showWay(p, run.end);
  return { play: p, run };
}

describe('checking', () => {
  test('a way only counts with the circuit complete', () => {
    let p = playChanges(L4, ['s1 OR', 's2 AND']);
    expect(isComplete(p)).toBe(false);
    p = flip(p, 0);
    expect(checkedWays(p)).toEqual([]);
    expect(lampsNow(p)).toBeNull();
    p = setPiece(p, 's4', 'OR');
    // Completing the board checks the way the switches show: door on, bed off.
    expect(checkedWays(p)).toEqual([1]);
    expect(p.tries).toEqual(['OR AND - OR']);
  });

  test('flipping and rows check ways; any change to the board clears every check', () => {
    let p = playChanges(L4, ['s1 OR', 's2 OR', 's4 OR']);
    expect(checkedWays(p)).toEqual([0]);
    p = flip(p, 0);
    p = flip(p, 1);
    expect(wayNow(p)).toBe(2);
    expect(checkedWays(p)).toEqual([0, 1, 2]);
    p = showWay(p, 3);
    expect(checkedWays(p)).toEqual([0, 1, 2, 3]);
    p = setPiece(p, 's2', 'AND');
    expect(checkedWays(p)).toEqual([3]);
    expect(p.tries).toEqual(['OR OR - OR', 'OR AND - OR']);
    p = undo(p);
    expect(checkedWays(p)).toEqual([3]);
    expect(p.tries).toEqual(['OR OR - OR', 'OR AND - OR']);
    expect(count(p)).toBe(3);
  });

  test('placing the same piece again is no change; swapping is one; taking out is one', () => {
    let p = playChanges(L4, ['s1 OR']);
    expect(setPiece(p, 's1', 'OR')).toBe(p);
    p = setPiece(p, 's1', 'AND');
    expect(count(p)).toBe(2);
    p = setPiece(p, 's1', null);
    expect(count(p)).toBe(3);
    expect(p.board.s1).toBeNull();
    p = undo(undo(undo(p)));
    expect(count(p)).toBe(0);
    expect(undo(p)).toBe(p);
  });

  test('it works only with every way checked and right', () => {
    let p = playChanges(L4, ['s1 OR', 's2 AND', 's3 NOT', 's4 AND']);
    expect(works(p)).toBe(false);
    for (const w of [1, 2, 3]) p = showWay(p, w);
    expect(works(p)).toBe(true);
    let q = playChanges(L4, ['s1 OR', 's2 OR', 's4 OR']);
    for (const w of [0, 1, 2, 3]) q = showWay(q, w);
    expect(works(q)).toBe(false);
  });

  test('NOT fits round spots, the others square ones', () => {
    expect(fits(spotById(L4, 's3'), 'NOT')).toBe(true);
    expect(fits(spotById(L4, 's3'), 'AND')).toBe(false);
    expect(fits(spotById(L4, 's4'), 'NOT')).toBe(false);
    expect(fits(spotById(L5, 's1'), 'XOR')).toBe(true);
  });
});

describe('Try every way', () => {
  test('does not run on an incomplete board', () => {
    expect(tryEveryWay(playChanges(L4, ['s1 OR']))).toBeNull();
  });

  test('level 4: OR OR - OR stops on door on, bed on, the only wrong way', () => {
    const { play, run } = runTry(playChanges(L4, ['s1 OR', 's2 OR', 's4 OR']));
    expect(run?.visits).toEqual([0, 1, 2, 3]);
    expect(run?.wrong).toEqual([2]);
    expect(run?.end).toBe(2);
    expect(play.switches).toEqual([true, true]);
    expect(works(play)).toBe(false);
  });

  test('level 1: OR stops on dark with nobody on the mat; wrong ways 2 and 4', () => {
    const { play, run } = runTry(playChanges(L1, ['s1 OR']));
    expect(run?.wrong).toEqual([1, 3]);
    expect(play.switches).toEqual([true, false]);
  });

  test('level 5: AND OR stops on two pieces of cheese (the lamps say 3)', () => {
    const { play, run } = runTry(playChanges(L5, ['s1 AND', 's2 OR']));
    expect(run?.wrong).toEqual([2]);
    expect(play.switches).toEqual([true, true]);
    expect(lampsNow(play)).toEqual([true, true]);
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: a right circuit ends on the happy way, and works', (_, level: Level) => {
    const { play, run } = runTry(playChanges(level, rightChanges(level)));
    expect(run?.wrong).toEqual([]);
    expect(wayNow(play)).toBe(level.happyWay);
    expect(works(play)).toBe(true);
  });

  test('level 2 visits eight ways', () => {
    const { run } = runTry(playChanges(L2, ['s1 AND', 's2 OR']));
    expect(run?.visits).toHaveLength(8);
    expect(run?.wrong).toEqual([1, 3]);
  });

  test('level 3: – – AND is wrong when Peanut is in his cot in the dark', () => {
    const { run } = runTry(playChanges(L3, ['s1 AND']));
    expect(run?.wrong).toEqual([2, 3]);
    expect(ways(L3)[run?.end ?? 0]).toEqual([true, true]);
  });
});

function rightChanges(level: Level): string[] {
  const right: Record<number, string[]> = {
    1: ['s1 AND'],
    2: ['s1 OR', 's2 OR'],
    3: ['r1 NOT', 's1 AND'],
    4: ['s1 OR', 's2 AND', 's3 NOT', 's4 AND'],
    5: ['s1 AND', 's2 XOR'],
  };
  return right[level.id];
}

describe('the mock’s tabs on level 4', () => {
  test('tab 2: OR in s1, AND picked: AND fits s1, s2 and s4, not s3', () => {
    const p = playChanges(L4, ['s1 OR']);
    expect(p.board.s1).toBe('OR');
    expect(L4.spots.filter((s) => fits(s, 'AND')).map((s) => s.id)).toEqual(['s1', 's2', 's4']);
  });

  test('tab 3: OR everywhere after Try every way: right 3 ways, wrong one', () => {
    const { play } = runTry(playChanges(L4, ['s1 OR', 's2 OR', 's4 OR']));
    expect(play.checked).toEqual([true, true, true, true]);
    expect(lampsNow(play)).toEqual([true]);
  });

  test('tab 5: six changes work, earn 2 stars, with four tries', () => {
    const p = playChanges(L4, ['s1 OR', 's2 OR', 's4 OR', 's2 AND', 's3 NOT', 's4 AND']);
    const { play } = runTry(p);
    expect(works(play)).toBe(true);
    expect(count(play)).toBe(6);
    expect(starsFor(L4, count(play))).toBe(2);
    expect(play.tries).toEqual(['OR OR - OR', 'OR AND - OR', 'OR AND NOT OR', 'OR AND NOT AND']);
    expect(resultOf(L4, 6)).toEqual({ stars: 2, mine: 6, fewest: 4 });
  });
});

describe('stars', () => {
  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i at the boundaries', (_, level: Level) => {
    const f = rightChanges(level).length;
    expect(starsFor(level, f)).toBe(3);
    expect(starsFor(level, f + 1)).toBe(2);
    expect(starsFor(level, f * 2)).toBe(2);
    expect(starsFor(level, f * 2 + 1)).toBe(1);
  });

  test('level 1: 1, 2, 2, 3 changes give 3, 2, 2, 1', () => {
    expect([1, 2, 2, 3].map((n) => starsFor(L1, n))).toEqual([3, 2, 2, 1]);
  });
});
