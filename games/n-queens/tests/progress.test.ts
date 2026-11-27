import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, nextLevel } from '../src/logic/levels';
import { FRESH, parseProgress, recordWay } from '../src/logic/progress';

describe('levels and progress', () => {
  it('has three levels of 4, 5 and 6 dragons', () => {
    expect(LEVELS.map((level) => level.size)).toEqual([4, 5, 6]);
    expect(nextLevel(levelById(2))!.id).toBe(3);
    expect(nextLevel(levelById(3))).toBeNull();
  });

  it('finding a way unlocks the next level; the same way again is not new', () => {
    const first = recordWay(FRESH, levelById(1), [1, 3, 0, 2]);
    expect(first.isNew).toBe(true);
    expect(first.unlockedNext).toBe(true);
    expect(first.progress).toEqual({ found: { 1: [[1, 3, 0, 2]] }, reached: 2 });

    const same = recordWay(first.progress, levelById(1), [1, 3, 0, 2]);
    expect(same.isNew).toBe(false);
    expect(same.unlockedNext).toBe(false);
    expect(same.progress.found[1]).toEqual([[1, 3, 0, 2]]);

    const other = recordWay(same.progress, levelById(1), [2, 0, 3, 1]);
    expect(other.isNew).toBe(true);
    expect(other.progress.found[1]).toEqual([
      [1, 3, 0, 2],
      [2, 0, 3, 1],
    ]);
  });

  it('stays on the last level after finding a way there', () => {
    const last = recordWay({ found: {}, reached: 3 }, levelById(3), [1, 3, 5, 0, 2, 4]);
    expect(last.progress.reached).toBe(3);
    expect(last.unlockedNext).toBe(false);
  });

  it('survives a save and load', () => {
    let progress = recordWay(FRESH, levelById(1), [2, 0, 3, 1]).progress;
    progress = recordWay(progress, levelById(2), [0, 2, 4, 1, 3]).progress;
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });

  it('keeps only real ways from saved progress, and anything odd falls back to a fresh start', () => {
    const saved = {
      found: { 1: [[1, 3, 0, 2], [0, 1, 2, 3], [1, 3, 0, 2], 'x'], 2: 'nope', 9: [[0]] },
      reached: 7,
    };
    expect(parseProgress(JSON.stringify(saved))).toEqual({ found: { 1: [[1, 3, 0, 2]] }, reached: 3 });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
