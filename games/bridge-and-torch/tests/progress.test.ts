import { describe, expect, it } from 'vitest';
import { LEVELS, levelAt, nextLevel } from '../src/logic/levels';
import { FRESH, isUnlocked, parseProgress, recordComplete } from '../src/logic/progress';
import { ending, stars } from '../src/logic/rules';
import { planOf, walkOf } from '../src/logic/solver';

const [three, classic, , , five] = LEVELS;

describe('progress', () => {
  it('a win completes a level and unlocks the next', () => {
    const { position, used } = walkOf(planOf(three, [[0, 1], [0], [0, 2]]));
    expect(ending(three, position, used)).toBe('win');
    const result = recordComplete(FRESH, three, stars(three, used));
    expect(result.unlockedNext).toBe(true);
    expect(result.progress).toEqual({ stars: { three: 3 }, reached: 2 });
    expect(isUnlocked(result.progress, classic)).toBe(true);
    expect(isUnlocked(result.progress, LEVELS[2])).toBe(false);
  });

  it('Keep it after "Even faster?" completes the level too, with its stars', () => {
    const { position, used } = walkOf(planOf(classic, [[0, 1], [0], [0, 2], [0], [0, 3]]));
    expect(ending(classic, position, used)).toBe('evenFaster');
    const result = recordComplete({ stars: { three: 3 }, reached: 2 }, classic, stars(classic, used));
    expect(result.unlockedNext).toBe(true);
    expect(result.progress).toEqual({ stars: { three: 3, classic: 2 }, reached: 3 });
  });

  it('running out of light doesn’t complete anything (the game never records it)', () => {
    const { position, used } = walkOf(planOf(classic, [[3], [3]]));
    expect(ending(classic, position, used)).toBe('outOfLight');
    // The game only calls recordComplete on 'win' and Keep it, so progress stays as it was.
    expect(isUnlocked(FRESH, classic)).toBe(false);
  });

  it('keeps the best stars, and stays on the last level', () => {
    let progress = recordComplete(FRESH, three, 3).progress;
    progress = recordComplete(progress, three, 1).progress;
    expect(progress.stars.three).toBe(3);
    const last = recordComplete({ stars: {}, reached: 5 }, five, 2);
    expect(last.progress.reached).toBe(5);
    expect(last.unlockedNext).toBe(false);
    expect(nextLevel(five)).toBeNull();
    expect(nextLevel(three)).toBe(classic);
    expect(levelAt(9)).toBe(five);
  });

  it('survives a save and load, and keeps only what makes sense', () => {
    let progress = recordComplete(FRESH, three, 3).progress;
    progress = recordComplete(progress, classic, 2).progress;
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(parseProgress(JSON.stringify({ stars: { three: 3, classic: 7, bogus: 2, gap: 'x' }, reached: 12 }))).toEqual({
      stars: { three: 3 },
      reached: 5,
    });
    expect(parseProgress('not json')).toEqual(FRESH);
    expect(parseProgress('null')).toEqual(FRESH);
    expect(parseProgress(null)).toEqual(FRESH);
  });
});
