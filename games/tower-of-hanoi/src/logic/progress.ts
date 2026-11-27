/**
 * What the child has done: the best stars on each level, the furthest level
 * reached, and the biggest tower Frog has learned. Saved in the browser.
 */
import { LEVELS, type Level } from './levels';
import { fewestMoves } from './rules';

export interface Progress {
  /** The best stars earned on each level, by level id. */
  readonly stars: Readonly<Record<number, number>>;
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
  /** The biggest tower Frog has learned: 0 before the first win. */
  readonly frog: number;
}

export const FRESH: Progress = { stars: {}, reached: 1, frog: 0 };

/** Three stars for the fewest moves, two for up to twice the fewest, one for more. */
export function starsFor(moves: number, turtles: number): number {
  const fewest = fewestMoves(turtles);
  if (moves <= fewest) return 3;
  if (moves <= fewest * 2) return 2;
  return 1;
}

export interface WinResult {
  readonly progress: Progress;
  readonly stars: number;
  /** Frog learned a bigger tower with this win. */
  readonly frogLearned: boolean;
  /** The next level opened with this win. */
  readonly unlockedNext: boolean;
}

/**
 * A win. Finishing a level with k turtles teaches Frog towers of k, with or
 * without Frog's help, and opens the next level.
 */
export function recordWin(progress: Progress, level: Level, moves: number, levels: readonly Level[] = LEVELS): WinResult {
  const stars = starsFor(moves, level.turtles);
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  const frog = Math.max(progress.frog, level.turtles);
  return {
    progress: {
      stars: { ...progress.stars, [level.id]: Math.max(progress.stars[level.id] ?? 0, stars) },
      reached,
      frog,
    },
    stars,
    frogLearned: frog > progress.frog,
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
    const biggest = Math.max(...levels.map((level) => level.turtles));
    const frog = whole(data.frog) && data.frog >= 2 ? Math.min(biggest, data.frog) : 0;
    return { stars, reached, frog };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'tower-of-hanoi.progress';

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
