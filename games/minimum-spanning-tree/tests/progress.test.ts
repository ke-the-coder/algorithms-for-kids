import { describe, expect, test } from 'vitest';
import { FRESH, STORAGE_KEY, loadProgress, parseProgress, recordStars, saveProgress } from '../src/logic/progress';
import { L1, L2, L4 } from './helpers';

describe('progress', () => {
  test('2 stars open the next level; the best stars are kept', () => {
    const one = recordStars(FRESH, L1, 1);
    expect(one.progress.reached).toBe(1);
    expect(one.unlockedNext).toBe(false);
    const two = recordStars(one.progress, L1, 2);
    expect(two.progress.reached).toBe(2);
    expect(two.unlockedNext).toBe(true);
    expect(recordStars(two.progress, L1, 1).progress.stars[1]).toBe(2);
    expect(recordStars({ ...FRESH, reached: 2 }, L2, 3).progress.reached).toBe(3);
    // Level 4 is the last: nothing past it.
    expect(recordStars({ ...FRESH, reached: 4 }, L4, 3).progress.reached).toBe(4);
  });

  test('survives a save and load', () => {
    const p = recordStars(recordStars(FRESH, L1, 3).progress, L2, 2).progress;
    const store = new Map<string, string>();
    saveProgress(p, { setItem: (k, v) => void store.set(k, v) });
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(loadProgress({ getItem: (k) => store.get(k) ?? null })).toEqual({ stars: { 1: 3, 2: 2 }, reached: 3 });
  });

  test('anything odd falls back to something safe', () => {
    expect(parseProgress(null)).toEqual(FRESH);
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('{"reached":99}').reached).toBe(4);
    expect(parseProgress('{"reached":0}').reached).toBe(1);
    expect(parseProgress(JSON.stringify({ reached: 2, stars: { 1: 7, 2: 'x', 9: 3 } }))).toEqual({ stars: { 1: 3 }, reached: 2 });
  });
});
