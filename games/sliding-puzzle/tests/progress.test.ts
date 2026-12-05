import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/logic/levels';
import { FRESH, isUnlocked, parseProgress, recordComplete, serializeProgress } from '../src/logic/progress';

describe('progress', () => {
  it('a win and Keep this photo both complete a level and unlock the next', () => {
    const win = recordComplete(FRESH, LEVELS[0], 3);
    expect(win.unlockedNext).toBe(true);
    expect(win.progress.reached).toBe(2);
    expect(isUnlocked(win.progress, LEVELS[1])).toBe(true);
    expect(isUnlocked(win.progress, LEVELS[2])).toBe(false);
    const keep = recordComplete(win.progress, LEVELS[1], 2);
    expect(keep.unlockedNext).toBe(true);
    expect(keep.progress.reached).toBe(3);
  });

  it('keeps the best stars', () => {
    let p = recordComplete(FRESH, LEVELS[0], 2).progress;
    p = recordComplete(p, LEVELS[0], 3).progress;
    p = recordComplete(p, LEVELS[0], 1).progress;
    expect(p.stars.three).toBe(3);
  });

  it('never goes past the last level', () => {
    let p = FRESH;
    for (const level of LEVELS) p = recordComplete(p, level, 3).progress;
    expect(p.reached).toBe(LEVELS.length);
  });

  it('survives a save and load, and ignores anything odd', () => {
    const p = recordComplete(recordComplete(FRESH, LEVELS[0], 3).progress, LEVELS[1], 1).progress;
    expect(parseProgress(serializeProgress(p))).toEqual(p);
    expect(parseProgress(null)).toEqual(FRESH);
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('{"stars":{"three":9,"pond":2},"reached":99}')).toEqual({ stars: { pond: 2 }, reached: 5 });
  });
});
