import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, nextLevel } from '../src/logic/levels';
import { FRESH, markJarsSeen, parseProgress, recordWin } from '../src/logic/progress';

describe('levels and progress', () => {
  it('has five levels, with jars on 4 and 5', () => {
    expect(LEVELS.map((level) => level.id)).toEqual([1, 2, 3, 4, 5]);
    expect(LEVELS.filter((level) => level.jars !== 'none').map((level) => level.id)).toEqual([4, 5]);
    expect(nextLevel(levelById(4))!.id).toBe(5);
    expect(nextLevel(levelById(5))).toBeNull();
  });

  it('any win unlocks the next level, two stars as well as three', () => {
    const kept = recordWin(FRESH, levelById(1), 2);
    expect(kept.unlockedNext).toBe(true);
    expect(kept.progress).toEqual({ stars: { 1: 2 }, reached: 2, jarsSeen: false });
  });

  it('keeps the best stars', () => {
    let progress = recordWin(FRESH, levelById(2), 3).progress;
    progress = recordWin(progress, levelById(2), 2).progress;
    expect(progress.stars[2]).toBe(3);
    progress = recordWin(progress, levelById(3), 2).progress;
    progress = recordWin(progress, levelById(3), 3).progress;
    expect(progress.stars[3]).toBe(3);
  });

  it('does not unlock anything twice, and stays on the last level', () => {
    const again = recordWin({ stars: { 1: 3 }, reached: 4, jarsSeen: false }, levelById(1), 3);
    expect(again.unlockedNext).toBe(false);
    expect(again.progress.reached).toBe(4);
    const last = recordWin({ stars: {}, reached: 5, jarsSeen: true }, levelById(5), 3);
    expect(last.progress.reached).toBe(5);
    expect(last.unlockedNext).toBe(false);
  });

  it('survives a save and load', () => {
    let progress = recordWin(FRESH, levelById(1), 3).progress;
    progress = recordWin(progress, levelById(2), 2).progress;
    progress = markJarsSeen(progress);
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });

  it('keeps only what makes sense from saved progress, and anything odd falls back to a fresh start', () => {
    const saved = { stars: { 1: 3, 2: 1, 9: 3, x: 2, 3: '3' }, reached: 12, jarsSeen: 'yes' };
    expect(parseProgress(JSON.stringify(saved))).toEqual({ stars: { 1: 3 }, reached: 5, jarsSeen: false });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
