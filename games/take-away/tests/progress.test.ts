import { describe, expect, it } from 'vitest';
import { LEVELS, levelById } from '../src/logic/levels';
import { firstPile, FRESH, parseProgress, recordWin, replayPile, starsFor } from '../src/logic/progress';

const L1 = levelById(1);
const L3 = levelById(3);

describe('stars', () => {
  it('come one per pile size won, up to three', () => {
    let progress = FRESH;
    expect(starsFor(progress, L3)).toBe(0);
    let result = recordWin(progress, L3, 10, LEVELS.length);
    expect(result.newStar).toBe(true);
    progress = result.progress;
    result = recordWin(progress, L3, 10, LEVELS.length);
    expect(result.newStar).toBe(false);
    progress = recordWin(result.progress, L3, 12, LEVELS.length).progress;
    progress = recordWin(progress, L3, 11, LEVELS.length).progress;
    expect(starsFor(progress, L3)).toBe(3);
  });

  it('unlock the next level with the first win, and never beyond the last', () => {
    const result = recordWin(FRESH, L1, 7, LEVELS.length);
    expect(result.unlockedNext).toBe(true);
    expect(result.progress.unlocked).toBe(2);
    expect(recordWin(result.progress, L1, 5, LEVELS.length).unlockedNext).toBe(false);
    expect(recordWin({ ...FRESH, unlocked: 6 }, levelById(6), 13, LEVELS.length).progress.unlocked).toBe(6);
  });
});

describe('which pile comes next', () => {
  it('starts with the first pile', () => {
    expect(firstPile(FRESH, L3)).toBe(10);
  });

  it('moves to the next pile not yet won after a win, and keeps the pile after a loss', () => {
    const won10 = recordWin(FRESH, L3, 10, LEVELS.length).progress;
    expect(replayPile(won10, L3, 10, 'won')).toBe(12);
    expect(replayPile(won10, L3, 12, 'lost')).toBe(12);
    const won12 = recordWin(won10, L3, 12, LEVELS.length).progress;
    expect(replayPile(won12, L3, 12, 'won')).toBe(11);
    // Out of order: won 11 first, so after 11 the next unwon wraps round to 10.
    const won11 = recordWin(FRESH, L3, 11, LEVELS.length).progress;
    expect(replayPile(won11, L3, 11, 'won')).toBe(10);
  });

  it('keeps going round once every pile is won', () => {
    let progress = FRESH;
    for (const pile of L3.piles) progress = recordWin(progress, L3, pile, LEVELS.length).progress;
    expect(replayPile(progress, L3, 10, 'won')).toBe(12);
    expect(replayPile(progress, L3, 11, 'won')).toBe(10);
  });
});

describe('saved progress', () => {
  it('reads back what was saved', () => {
    const progress = recordWin(FRESH, L1, 7, LEVELS.length).progress;
    expect(parseProgress(JSON.stringify(progress), LEVELS)).toEqual(progress);
  });

  it('shrugs off anything odd', () => {
    expect(parseProgress(null, LEVELS)).toEqual(FRESH);
    expect(parseProgress('not json', LEVELS)).toEqual(FRESH);
    expect(parseProgress('{"unlocked":99,"level":7,"won":{"1":[7,99]}}', LEVELS)).toEqual({
      won: { 1: [7] },
      unlocked: 6,
      level: 6,
    });
  });
});
