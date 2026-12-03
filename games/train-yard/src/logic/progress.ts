/**
 * What the child has done: the levels completed (made, or proved impossible),
 * the furthest level reached, and whether the card introducing "Can't be
 * done?" has been shown. Saved in the browser under `train-yard.progress`.
 *
 * There are no stars: each picture can be made in only one way, so there is
 * no "fewest".
 */
import { LEVELS, type Level } from './levels';

export interface Progress {
  /** Level ids completed, in id order. */
  readonly completed: readonly number[];
  /** The furthest level reached; the game opens there. */
  readonly reached: number;
  /** The level 4 card about "Can't be done?" has been shown. */
  readonly introSeen: boolean;
}

export const FRESH: Progress = { completed: [], reached: 1, introSeen: false };

export interface CompleteResult {
  readonly progress: Progress;
  /** The next level opened with this. */
  readonly unlockedNext: boolean;
}

/** A level completed, by making its train or by a correct claim. It opens the next level. */
export function recordComplete(progress: Progress, level: Level, levels: readonly Level[] = LEVELS): CompleteResult {
  const last = levels[levels.length - 1].id;
  const reached = Math.max(progress.reached, Math.min(last, level.id + 1));
  const completed = progress.completed.includes(level.id)
    ? progress.completed
    : [...progress.completed, level.id].sort((a, b) => a - b);
  return { progress: { ...progress, completed, reached }, unlockedNext: reached > progress.reached };
}

export function markIntroSeen(progress: Progress): Progress {
  return progress.introSeen ? progress : { ...progress, introSeen: true };
}

/** Reads saved progress, keeping only what makes sense. Anything odd falls back to a fresh start. */
export function parseProgress(text: string | null, levels: readonly Level[] = LEVELS): Progress {
  if (!text) return FRESH;
  try {
    const data = JSON.parse(text) as Record<string, unknown> | null;
    if (!data || typeof data !== 'object') return FRESH;
    const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
    const ids = new Set(levels.map((level) => level.id));
    const list = Array.isArray(data.completed) ? data.completed : [];
    const completed = [...new Set(list.filter((id): id is number => whole(id) && ids.has(id)))].sort((a, b) => a - b);
    const last = levels[levels.length - 1].id;
    const reached = whole(data.reached) ? Math.max(1, Math.min(last, data.reached)) : 1;
    return { completed, reached, introSeen: data.introSeen === true };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'train-yard.progress';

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
