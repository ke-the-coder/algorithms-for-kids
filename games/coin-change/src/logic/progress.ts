/**
 * What the child has done: the best stars on each level, the furthest level
 * reached, and whether the elephant has explained its jars. Saved in the
 * browser under `coin-change.progress`.
 *
 * Three stars for the fewest coins, two for keeping a payment with more.
 * Every exact payment is a success, so there is no one-star ending, and any
 * win unlocks the next level.
 */
import { LEVELS, type Level } from './levels';

export type Stars = 2 | 3;

export interface Progress {
  /** Best stars by level id. */
  readonly stars: Readonly<Record<number, Stars>>;
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
  /** The "My coin jars" card has been shown. */
  readonly jarsSeen: boolean;
}

export const FRESH: Progress = { stars: {}, reached: 1, jarsSeen: false };

export interface WinResult {
  readonly progress: Progress;
  /** The next level opened with this. */
  readonly unlockedNext: boolean;
}

export function recordWin(progress: Progress, level: Level, stars: Stars, levels: readonly Level[] = LEVELS): WinResult {
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  const best = Math.max(progress.stars[level.id] ?? 0, stars) as Stars;
  return {
    progress: { ...progress, stars: { ...progress.stars, [level.id]: best }, reached },
    unlockedNext: reached > progress.reached,
  };
}

export function markJarsSeen(progress: Progress): Progress {
  return progress.jarsSeen ? progress : { ...progress, jarsSeen: true };
}

/** Reads saved progress, keeping only what makes sense. Anything odd falls back to a fresh start. */
export function parseProgress(text: string | null, levels: readonly Level[] = LEVELS): Progress {
  if (!text) return FRESH;
  try {
    const data = JSON.parse(text) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return FRESH;
    const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
    const ids = new Set(levels.map((level) => level.id));
    const stars: Record<number, Stars> = {};
    if (data.stars && typeof data.stars === 'object') {
      for (const [key, value] of Object.entries(data.stars as Record<string, unknown>)) {
        const id = Number(key);
        if (ids.has(id) && (value === 2 || value === 3)) stars[id] = value;
      }
    }
    const last = levels[levels.length - 1].id;
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { stars, reached, jarsSeen: data.jarsSeen === true };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'coin-change.progress';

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
