import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, nextLevel } from '../src/logic/levels';
import { FRESH, parseProgress, recordWin, starsFor } from '../src/logic/progress';

describe('levels and progress', () => {
  it('has four levels of 2 to 5 turtles', () => {
    expect(LEVELS.map((level) => level.turtles)).toEqual([2, 3, 4, 5]);
    expect(nextLevel(levelById(3))!.id).toBe(4);
    expect(nextLevel(levelById(4))).toBeNull();
  });

  it('gives three stars for the fewest, two for up to twice that, one for more', () => {
    expect(starsFor(7, 3)).toBe(3);
    expect(starsFor(8, 3)).toBe(2);
    expect(starsFor(14, 3)).toBe(2);
    expect(starsFor(15, 3)).toBe(1);
  });

  it('teaches Frog and opens the next level on a win', () => {
    const first = recordWin(FRESH, levelById(1), 5);
    expect(first.stars).toBe(2);
    expect(first.frogLearned).toBe(true);
    expect(first.unlockedNext).toBe(true);
    expect(first.progress).toEqual({ stars: { 1: 2 }, reached: 2, frog: 2 });

    const again = recordWin(first.progress, levelById(1), 3);
    expect(again.frogLearned).toBe(false);
    expect(again.unlockedNext).toBe(false);
    expect(again.progress.stars[1]).toBe(3);

    // A worse win never takes stars away.
    expect(recordWin(again.progress, levelById(1), 20).progress.stars[1]).toBe(3);
  });

  it('stays on the last level after winning it', () => {
    const last = recordWin({ stars: {}, reached: 4, frog: 4 }, levelById(4), 31);
    expect(last.progress.reached).toBe(4);
    expect(last.progress.frog).toBe(5);
    expect(last.unlockedNext).toBe(false);
  });

  it('reads saved progress, and anything odd falls back to a fresh start', () => {
    expect(parseProgress(JSON.stringify({ stars: { 1: 3, 2: 9, 7: 1 }, reached: 3, frog: 3 }))).toEqual({
      stars: { 1: 3, 2: 3 },
      reached: 3,
      frog: 3,
    });
    expect(parseProgress(JSON.stringify({ reached: 99, frog: 1 }))).toEqual({ stars: {}, reached: 4, frog: 0 });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
