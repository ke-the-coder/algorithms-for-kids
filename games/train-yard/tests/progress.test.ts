import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, nextLevel } from '../src/logic/levels';
import { FRESH, markIntroSeen, parseProgress, recordComplete } from '../src/logic/progress';

describe('levels and progress', () => {
  it('has seven levels, with Can’t be done? from level 4 and its card on level 4 only', () => {
    expect(LEVELS.map((level) => level.id)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(LEVELS.filter((level) => level.claimButton).map((level) => level.id)).toEqual([4, 5, 6, 7]);
    expect(LEVELS.filter((level) => level.introCard).map((level) => level.id)).toEqual([4]);
    expect(nextLevel(levelById(6))!.id).toBe(7);
    expect(nextLevel(levelById(7))).toBeNull();
  });

  it('completes a level and unlocks the next, by a win or by a correct claim alike', () => {
    const won = recordComplete(FRESH, levelById(1));
    expect(won.unlockedNext).toBe(true);
    expect(won.progress).toEqual({ completed: [1], reached: 2, introSeen: false });
    // Level 5 is completed by proving its train can't be made.
    const claimed = recordComplete({ completed: [1, 2, 3, 4], reached: 5, introSeen: true }, levelById(5));
    expect(claimed.unlockedNext).toBe(true);
    expect(claimed.progress).toEqual({ completed: [1, 2, 3, 4, 5], reached: 6, introSeen: true });
  });

  it('does not unlock anything twice, and stays on the last level', () => {
    const again = recordComplete({ completed: [1], reached: 4, introSeen: false }, levelById(1));
    expect(again.unlockedNext).toBe(false);
    expect(again.progress.reached).toBe(4);
    expect(again.progress.completed).toEqual([1]);
    const last = recordComplete({ completed: [], reached: 7, introSeen: true }, levelById(7));
    expect(last.progress.reached).toBe(7);
    expect(last.unlockedNext).toBe(false);
  });

  it('survives a save and load, the level 4 card included', () => {
    let progress = recordComplete(FRESH, levelById(1)).progress;
    progress = recordComplete(progress, levelById(2)).progress;
    progress = markIntroSeen(progress);
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(parseProgress(JSON.stringify(progress)).introSeen).toBe(true);
  });

  it('keeps only what makes sense from saved progress, and anything odd falls back to a fresh start', () => {
    const saved = { completed: [3, 1, 1, 9, 'x', 2.5], reached: 12, introSeen: 'yes' };
    expect(parseProgress(JSON.stringify(saved))).toEqual({ completed: [1, 3], reached: 7, introSeen: false });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
