import { describe, expect, it } from 'vitest';
import { levelById } from '../src/logic/levels';
import { FRESH, nextCaveIndex, parseProgress, recordWin } from '../src/logic/progress';

describe('progress', () => {
  it('keeps the best gems, opens the next level and moves on to the next cave', () => {
    const level1 = levelById(1);
    const first = recordWin(FRESH, level1, 0, 1);
    expect(first.gems).toBe(2);
    expect(first.unlockedNext).toBe(true);
    expect(first.progress).toEqual({ gems: { 1: 2 }, reached: 2, next: { 1: 1 } });
    expect(nextCaveIndex(first.progress, level1)).toBe(1);

    const again = recordWin(first.progress, level1, 1, 0);
    expect(again.unlockedNext).toBe(false);
    expect(again.progress.gems[1]).toBe(3);
    // A worse win never takes gems away.
    expect(recordWin(again.progress, level1, 2, 4).progress.gems[1]).toBe(3);
    // Level 1 has five caves, then starts over.
    expect(recordWin(again.progress, level1, 4, 0).progress.next[1]).toBe(0);
  });

  it('stays on the last level after winning it', () => {
    const last = recordWin({ gems: {}, reached: 4, next: {} }, levelById(4), 5, 0);
    expect(last.progress.reached).toBe(4);
    expect(last.progress.next[4]).toBe(0);
    expect(last.unlockedNext).toBe(false);
  });

  it('reads saved progress, and anything odd falls back to a fresh start', () => {
    expect(parseProgress(JSON.stringify({ gems: { 1: 3, 2: 9, 7: 1 }, reached: 3, next: { 1: 4, 2: 6, 3: -1 } }))).toEqual({
      gems: { 1: 3, 2: 3 },
      reached: 3,
      next: { 1: 4 },
    });
    expect(parseProgress(JSON.stringify({ reached: 99 }))).toEqual({ gems: {}, reached: 4, next: {} });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
