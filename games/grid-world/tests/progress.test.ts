import { describe, expect, test } from 'vitest';
import { FRESH, STORAGE_KEY, loadProgress, parseProgress, recordSigns, recordStars, recordTutorial, saveProgress, signsFor } from '../src/logic/progress';
import { L1, L2, L4, signsOf } from './helpers';

describe('progress', () => {
  test('level 1 opens level 2', () => {
    expect(recordTutorial(FRESH).reached).toBe(2);
    expect(recordTutorial({ ...FRESH, reached: 3 }).reached).toBe(3);
  });

  test('2 stars open the next level; the best stars are kept', () => {
    const one = recordStars({ ...FRESH, reached: 2 }, L2, 1);
    expect(one.progress.reached).toBe(2);
    expect(one.unlockedNext).toBe(false);
    const two = recordStars(one.progress, L2, 2);
    expect(two.progress.reached).toBe(3);
    expect(two.unlockedNext).toBe(true);
    expect(recordStars(two.progress, L2, 1).progress.stars[2]).toBe(2);
    expect(recordStars({ ...FRESH, reached: 4 }, L4, 3).progress.reached).toBe(4);
  });

  test('signposts are kept per level, and survive a save and load', () => {
    const p = recordSigns({ ...FRESH, reached: 2 }, L2, signsOf(L2.shortWay));
    const store = new Map<string, string>();
    saveProgress(p, { setItem: (k, v) => void store.set(k, v) });
    const back = loadProgress({ getItem: (k) => store.get(k) ?? null });
    expect(signsFor(back, L2)).toEqual(signsOf(L2.shortWay));
    expect(store.has(STORAGE_KEY)).toBe(true);
  });

  test('anything odd falls back to something safe', () => {
    expect(parseProgress(null)).toEqual(FRESH);
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('{"reached":99}').reached).toBe(4);
    const odd = parseProgress(JSON.stringify({ reached: 2, signs: { 2: { '1,1': 'up', '0,2': 'left', '0,1': 'down', x: 'up' } }, stars: { 2: 7 } }));
    // A rock, a signpost into the bank, and a bad key are dropped.
    expect(Object.fromEntries(signsFor(odd, L2))).toEqual({ '0,1': 'down' });
    expect(odd.stars[2]).toBe(3);
    expect(signsFor(odd, L1).size).toBe(0);
  });
});
