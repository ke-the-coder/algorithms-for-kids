/**
 * What the child has done: the best stars on each level and the furthest
 * level reached. Saved in the browser.
 */
import { LEVELS, type Level } from './levels';

export interface Progress {
  /** The best stars earned on each level, by level id. */
  readonly stars: Readonly<Record<number, number>>;
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
}

export const FRESH: Progress = { stars: {}, reached: 1 };

/** Three stars for the fewest moves, two for up to twice the fewest, one for more. */
export function starsFor(moves: number, fewest: number): number {
  if (moves <= fewest) return 3;
  if (moves <= fewest * 2) return 2;
  return 1;
}

export interface WinResult {
  readonly progress: Progress;
  readonly stars: number;
  /** The next level opened with this win. */
  readonly unlockedNext: boolean;
}

/** A win: its stars are kept if they are the best, and the next level opens. */
export function recordWin(progress: Progress, level: Level, moves: number, levels: readonly Level[] = LEVELS): WinResult {
  const stars = starsFor(moves, level.fewest);
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  return {
    progress: {
      stars: { ...progress.stars, [level.id]: Math.max(progress.stars[level.id] ?? 0, stars) },
      reached,
    },
    stars,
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
    const stars: Record<number, number> = {};
    const saved = (data.stars && typeof data.stars === 'object' ? data.stars : {}) as Record<string, unknown>;
    for (const level of levels) {
      const value = saved[level.id];
      if (whole(value) && value >= 1) stars[level.id] = Math.min(3, value);
    }
    const last = levels[levels.length - 1].id;
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { stars, reached };
  } catch {
    return FRESH;
  }
}

export const STORAGE_KEY = 'blocks-world.progress';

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
