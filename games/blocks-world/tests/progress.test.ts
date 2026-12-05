import { describe, expect, it } from 'vitest';
import { LEVELS, levelById } from '../src/logic/levels';
import { FRESH, STORAGE_KEY, loadProgress, parseProgress, recordWin, saveProgress, starsFor } from '../src/logic/progress';

describe('stars', () => {
  it('gives 3 at the fewest, 2 up to twice the fewest, 1 beyond', () => {
    expect(starsFor(3, 3)).toBe(3);
    expect(starsFor(4, 3)).toBe(2);
    expect(starsFor(6, 3)).toBe(2);
    expect(starsFor(7, 3)).toBe(1);
    expect(starsFor(5, 3)).toBe(2);
  });
});

describe('progress', () => {
  it('unlocks the next level with a win and keeps the best stars', () => {
    const first = recordWin(FRESH, levelById(1), 4);
    expect(first.stars).toBe(2);
    expect(first.unlockedNext).toBe(true);
    expect(first.progress.reached).toBe(2);
    const again = recordWin(first.progress, levelById(1), 9);
    expect(again.stars).toBe(1);
    expect(again.unlockedNext).toBe(false);
    expect(again.progress.stars[1]).toBe(2);
  });

  it('does not reach past the last level', () => {
    const last = LEVELS[LEVELS.length - 1];
    expect(recordWin({ stars: {}, reached: last.id }, last, last.fewest).progress.reached).toBe(last.id);
  });

  it('survives a save and a load', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    const won = recordWin(FRESH, levelById(1), 2).progress;
    saveProgress(won, storage);
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(loadProgress(storage)).toEqual(won);
  });

  it('falls back to a fresh start on anything odd', () => {
    expect(parseProgress(null)).toEqual(FRESH);
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('{"reached": 99, "stars": {"1": 7, "2": "x"}}')).toEqual({ stars: { 1: 3 }, reached: 6 });
  });
});
