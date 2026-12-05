/**
 * What the child has done: the best stars on each level and the furthest
 * level reached. Saved in the browser under `logic-gates.progress`. The game
 * opens at the furthest level reached, from its start.
 */
import { LEVELS } from './levels';
import type { Level } from './types';

export interface Progress {
  readonly stars: Readonly<Record<number, number>>;
  readonly reached: number;
}

export const FRESH: Progress = { stars: {}, reached: 1 };
export const STORAGE_KEY = 'logic-gates.progress';
/** Stars needed to open the next level. */
export const UNLOCK = 2;

/** A finished level's stars: kept if they are the best, and 2 or more open the next level. */
export function recordStars(
  progress: Progress,
  level: Level,
  stars: number,
  levels: readonly Level[] = LEVELS,
): { progress: Progress; unlockedNext: boolean } {
  const last = levels[levels.length - 1].id;
  const reached = stars >= UNLOCK ? Math.max(progress.reached, Math.min(last, level.id + 1)) : progress.reached;
  return {
    progress: { stars: { ...progress.stars, [level.id]: Math.max(progress.stars[level.id] ?? 0, stars) }, reached },
    unlockedNext: reached > progress.reached,
  };
}

/** Reads saved progress, keeping only what makes sense. Anything odd falls back to a fresh start. */
export function parseProgress(text: string | null, levels: readonly Level[] = LEVELS): Progress {
  if (!text) return FRESH;
  try {
    const data = JSON.parse(text) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return FRESH;
    const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
    const last = levels[levels.length - 1].id;
    const stars: Record<number, number> = {};
    const saved = (data.stars && typeof data.stars === 'object' ? data.stars : {}) as Record<string, unknown>;
    for (const level of levels) {
      const value = saved[level.id];
      if (whole(value) && value >= 1) stars[level.id] = Math.min(3, value);
    }
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { stars, reached };
  } catch {
    return FRESH;
  }
}

export function loadProgress(storage: Pick<Storage, 'getItem'> | null = safeStorage()): Progress {
  try {
    return parseProgress(storage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return FRESH;
  }
}

export function saveProgress(progress: Progress, storage: Pick<Storage, 'setItem'> | null = safeStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable (a private window); progress then lasts for this visit.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
