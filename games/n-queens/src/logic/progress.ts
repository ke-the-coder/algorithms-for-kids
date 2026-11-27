/**
 * What the child has done: the ways found on each level and the furthest
 * level reached. Saved in the browser under `n-queens.progress`.
 *
 * There is no score: going back is the method here, not a mistake.
 */
import { LEVELS, type Level } from './levels';
import { isWay, keyOf, type Placement } from './rules';

export interface Progress {
  /** The ways found on each level, by level id, in the order they were found. */
  readonly found: Readonly<Record<number, readonly (readonly number[])[]>>;
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
}

export const FRESH: Progress = { found: {}, reached: 1 };

export function foundOn(progress: Progress, level: Level): readonly (readonly number[])[] {
  return progress.found[level.id] ?? [];
}

export interface WayResult {
  readonly progress: Progress;
  /** Not found before on this level. */
  readonly isNew: boolean;
  /** The next level opened with this way. */
  readonly unlockedNext: boolean;
}

/** A way found. Finding one opens the next level. */
export function recordWay(progress: Progress, level: Level, placed: Placement, levels: readonly Level[] = LEVELS): WayResult {
  const before = foundOn(progress, level);
  const isNew = !before.some((way) => keyOf(way) === keyOf(placed));
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  return {
    progress: {
      found: { ...progress.found, [level.id]: isNew ? [...before, placed.slice()] : before },
      reached,
    },
    isNew,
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
    const saved = (data.found && typeof data.found === 'object' ? data.found : {}) as Record<string, unknown>;
    const found: Record<number, number[][]> = {};
    for (const level of levels) {
      const list = saved[level.id];
      if (!Array.isArray(list)) continue;
      const ways: number[][] = [];
      for (const way of list) {
        if (!Array.isArray(way) || !way.every(whole)) continue;
        if (!isWay(level.size, way) || ways.some((other) => keyOf(other) === keyOf(way))) continue;
        ways.push(way.slice());
      }
      if (ways.length) found[level.id] = ways;
    }
    const last = levels[levels.length - 1].id;
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { found, reached };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'n-queens.progress';

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return FRESH;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable (a private window); progress then lasts for this visit.
  }
}
