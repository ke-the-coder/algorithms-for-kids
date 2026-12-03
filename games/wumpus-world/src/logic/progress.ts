/**
 * What the child has done: the best gems on each level, the furthest level
 * reached, and which cave is next on each level. Saved in the browser under
 * `wumpus-world.progress`.
 */
import { gemsFor } from './hunt';
import { LEVELS, deckOf, type Level } from './levels';

export interface Progress {
  /** The best gems earned on each level, by level id. */
  readonly gems: Readonly<Record<number, number>>;
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
  /** By level id: the place in the level's caves of the cave to play next. */
  readonly next: Readonly<Record<number, number>>;
}

export const FRESH: Progress = { gems: {}, reached: 1, next: {} };

export function nextCaveIndex(progress: Progress, level: Level): number {
  return progress.next[level.id] ?? 0;
}

export interface WinResult {
  readonly progress: Progress;
  readonly gems: number;
  /** The next level opened with this win. */
  readonly unlockedNext: boolean;
}

/**
 * A win on the cave at `caveIndex`. Keeps the best gems, opens the next level,
 * and moves the level on to its next cave, which Play again then plays.
 */
export function recordWin(
  progress: Progress,
  level: Level,
  caveIndex: number,
  maybeSteps: number,
  levels: readonly Level[] = LEVELS,
): WinResult {
  const gems = gemsFor(maybeSteps);
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  const count = deckOf(level).length;
  return {
    progress: {
      gems: { ...progress.gems, [level.id]: Math.max(progress.gems[level.id] ?? 0, gems) },
      reached,
      next: { ...progress.next, [level.id]: (caveIndex + 1) % count },
    },
    gems,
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
    const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const savedGems = record(data.gems);
    const savedNext = record(data.next);
    const gems: Record<number, number> = {};
    const next: Record<number, number> = {};
    for (const level of levels) {
      const value = savedGems[level.id];
      if (whole(value) && value >= 1) gems[level.id] = Math.min(3, value);
      const index = savedNext[level.id];
      if (whole(index) && index >= 0 && index < deckOf(level).length) next[level.id] = index;
    }
    const last = levels[levels.length - 1].id;
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { gems, reached, next };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'wumpus-world.progress';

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
