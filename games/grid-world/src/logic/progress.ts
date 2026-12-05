/**
 * What the child has done: the best stars on each signpost level, the furthest
 * level reached, and each level's last signposts. Saved in the browser under
 * `grid-world.progress`. The game opens at the furthest level reached, with
 * that level's last signposts up.
 */
import type { Signs } from './evaluate';
import { LEVELS, type Level } from './levels';
import { DIRS, fromKey, isIce, key, waysFrom, type Dir } from './rules';

export interface Progress {
  readonly stars: Readonly<Record<number, number>>;
  readonly reached: number;
  /** Each signpost level's last signposts, keyed "col,row". */
  readonly signs: Readonly<Record<number, Readonly<Record<string, Dir>>>>;
}

export const FRESH: Progress = { stars: {}, reached: 1, signs: {} };
export const STORAGE_KEY = 'grid-world.progress';
/** Stars needed to open the next level. */
export const UNLOCK = 2;

/** Level 1 is a tutorial, not graded: reaching the fish opens level 2. */
export function recordTutorial(progress: Progress, levels: readonly Level[] = LEVELS): Progress {
  return { ...progress, reached: Math.max(progress.reached, Math.min(levels[levels.length - 1].id, 2)) };
}

/** A run's stars: kept if they are the best, and 2 or more open the next level. */
export function recordStars(progress: Progress, level: Level, stars: number, levels: readonly Level[] = LEVELS): { progress: Progress; unlockedNext: boolean } {
  const last = levels[levels.length - 1].id;
  const reached = stars >= UNLOCK ? Math.max(progress.reached, Math.min(last, level.id + 1)) : progress.reached;
  return {
    progress: { ...progress, stars: { ...progress.stars, [level.id]: Math.max(progress.stars[level.id] ?? 0, stars) }, reached },
    unlockedNext: reached > progress.reached,
  };
}

export function recordSigns(progress: Progress, level: Level, signs: Signs): Progress {
  return { ...progress, signs: { ...progress.signs, [level.id]: Object.fromEntries(signs) } };
}

export function signsFor(progress: Progress, level: Level): Map<string, Dir> {
  return new Map(Object.entries(progress.signs[level.id] ?? {}));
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
    const savedStars = (data.stars && typeof data.stars === 'object' ? data.stars : {}) as Record<string, unknown>;
    const signs: Record<number, Record<string, Dir>> = {};
    const savedSigns = (data.signs && typeof data.signs === 'object' ? data.signs : {}) as Record<string, unknown>;
    for (const level of levels) {
      const value = savedStars[level.id];
      if (whole(value) && value >= 1) stars[level.id] = Math.min(3, value);
      const list = savedSigns[level.id];
      if (level.kind !== 'signposts' || !list || typeof list !== 'object') continue;
      const kept: Record<string, Dir> = {};
      for (const [k, d] of Object.entries(list as Record<string, unknown>)) {
        if (!/^\d+,\d+$/.test(k) || !DIRS.includes(d as Dir)) continue;
        const sq = fromKey(k);
        if (isIce(level.pond, sq) && waysFrom(level.pond, sq).includes(d as Dir)) kept[key(sq)] = d as Dir;
      }
      signs[level.id] = kept;
    }
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { stars, reached, signs };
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
