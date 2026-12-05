/**
 * What the child has done: each level's best stars and the furthest level
 * reached. Saved in the browser under `sliding-puzzle.progress`.
 *
 * Getting everyone into the photo completes a level and unlocks the next,
 * whether by a win or by Keep this photo after "Even better?".
 */
import { LEVELS, type Level } from './levels';

export interface Progress {
  /** Best stars by level id; a level not yet completed is missing. */
  readonly stars: Readonly<Partial<Record<Level['id'], number>>>;
  /** The furthest level reached, numbered from 1; the game opens there. */
  readonly reached: number;
}

export const FRESH: Progress = { stars: {}, reached: 1 };

export interface CompleteResult {
  readonly progress: Progress;
  /** The next level opened with this. */
  readonly unlockedNext: boolean;
}

/** Everyone is in the photo on `level`, earning `stars`. */
export function recordComplete(progress: Progress, level: Level, stars: number, levels: readonly Level[] = LEVELS): CompleteResult {
  const number = levels.indexOf(level) + 1;
  const reached = Math.max(progress.reached, Math.min(levels.length, number + 1));
  const best = Math.max(progress.stars[level.id] ?? 0, stars);
  return { progress: { stars: { ...progress.stars, [level.id]: best }, reached }, unlockedNext: reached > progress.reached };
}

export function isUnlocked(progress: Progress, level: Level, levels: readonly Level[] = LEVELS): boolean {
  return levels.indexOf(level) + 1 <= progress.reached;
}

/** Reads saved progress, keeping only what makes sense. Anything odd falls back to a fresh start. */
export function parseProgress(text: string | null, levels: readonly Level[] = LEVELS): Progress {
  if (!text) return FRESH;
  try {
    const data = JSON.parse(text) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return FRESH;
    const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
    const stars: Partial<Record<Level['id'], number>> = {};
    const saved = data.stars && typeof data.stars === 'object' ? (data.stars as Record<string, unknown>) : {};
    for (const level of levels) {
      const value = saved[level.id];
      if (whole(value) && value >= 1 && value <= 3) stars[level.id] = value;
    }
    const reached = whole(data.reached) ? Math.max(1, Math.min(levels.length, data.reached)) : 1;
    return { stars, reached };
  } catch {
    return FRESH;
  }
}

export function serializeProgress(progress: Progress): string {
  return JSON.stringify(progress);
}

export const STORAGE_KEY = 'sliding-puzzle.progress';

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return FRESH;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeProgress(progress));
  } catch {
    // Storage can be unavailable (a private window); progress then lasts for this visit.
  }
}
