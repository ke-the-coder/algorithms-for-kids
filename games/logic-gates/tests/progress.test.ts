import { describe, expect, test } from 'vitest';
import { FRESH, STORAGE_KEY, loadProgress, parseProgress, recordStars, saveProgress } from '../src/logic/progress';
import { L1, L2, L5 } from './helpers';

describe('progress', () => {
  test('2 stars open the next level; the best stars are kept', () => {
    const one = recordStars(FRESH, L1, 1);
    expect(one.progress.reached).toBe(1);
    expect(one.unlockedNext).toBe(false);
    const two = recordStars(one.progress, L1, 2);
    expect(two.progress.reached).toBe(2);
    expect(two.unlockedNext).toBe(true);
    expect(recordStars(two.progress, L1, 1).progress.stars[1]).toBe(2);
    expect(recordStars({ ...FRESH, reached: 5 }, L5, 3).progress.reached).toBe(5);
  });

  test('survives a save and load', () => {
    const p = recordStars(recordStars(FRESH, L1, 3).progress, L2, 2).progress;
    const store = new Map<string, string>();
    saveProgress(p, { setItem: (k, v) => void store.set(k, v) });
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(STORAGE_KEY).toBe('logic-gates.progress');
    expect(loadProgress({ getItem: (k) => store.get(k) ?? null })).toEqual({ stars: { 1: 3, 2: 2 }, reached: 3 });
  });

  test('anything odd falls back to something safe', () => {
    expect(parseProgress(null)).toEqual(FRESH);
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('{"reached":99}').reached).toBe(5);
    expect(parseProgress('{"reached":0,"stars":{"1":7,"2":"x"}}')).toEqual({ stars: { 1: 3 }, reached: 1 });
  });
});
