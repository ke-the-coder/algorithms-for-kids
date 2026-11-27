/**
 * Stars and unlocked levels.
 *
 * Each level lists three pile sizes. Each win with a pile size not won with
 * before earns a star, up to three. Winning once unlocks the next level.
 */
import type { Level } from './rules';

export interface Progress {
  /** For each level id, the pile sizes the child has won with. */
  readonly won: Readonly<Record<number, readonly number[]>>;
  /** The highest level that can be played. */
  readonly unlocked: number;
  /** The level last played, to come back to. */
  readonly level: number;
}

export const FRESH: Progress = { won: {}, unlocked: 1, level: 1 };

export function starsFor(progress: Progress, level: Level): number {
  const won = progress.won[level.id] ?? [];
  return Math.min(3, level.piles.filter((pile) => won.includes(pile)).length);
}

export function isUnlocked(progress: Progress, level: Level): boolean {
  return level.id <= progress.unlocked;
}

export interface WinResult {
  readonly progress: Progress;
  /** A star was earned by this win. */
  readonly newStar: boolean;
  /** The next level became playable with this win. */
  readonly unlockedNext: boolean;
}

export function recordWin(progress: Progress, level: Level, pile: number, levelCount: number): WinResult {
  const won = progress.won[level.id] ?? [];
  const newStar = level.piles.includes(pile) && !won.includes(pile);
  const unlocked = Math.max(progress.unlocked, Math.min(levelCount, level.id + 1));
  return {
    progress: {
      ...progress,
      won: { ...progress.won, [level.id]: newStar ? [...won, pile] : won },
      unlocked,
    },
    newStar,
    unlockedNext: unlocked > progress.unlocked,
  };
}

/** The pile for a level's next game when arriving at it: the first not yet won (the first, if all are). */
export function firstPile(progress: Progress, level: Level): number {
  const won = progress.won[level.id] ?? [];
  return level.piles.find((pile) => !won.includes(pile)) ?? level.piles[0];
}

/**
 * Play again. After a win: the next pile in the list not yet won (or simply the
 * next one, once all are won). After a loss: the same pile.
 */
export function replayPile(progress: Progress, level: Level, pile: number, outcome: 'won' | 'lost'): number {
  if (outcome === 'lost') return pile;
  const won = progress.won[level.id] ?? [];
  const at = Math.max(0, level.piles.indexOf(pile));
  for (let step = 1; step <= level.piles.length; step += 1) {
    const candidate = level.piles[(at + step) % level.piles.length];
    if (!won.includes(candidate)) return candidate;
  }
  return level.piles[(at + 1) % level.piles.length];
}

/** Reads saved progress, keeping only what makes sense. Anything odd falls back to a fresh start. */
export function parseProgress(text: string | null, levels: readonly Level[]): Progress {
  if (!text) return FRESH;
  try {
    const data = JSON.parse(text) as Partial<Progress>;
    const won: Record<number, number[]> = {};
    for (const level of levels) {
      const list = (data.won as Record<string, unknown> | undefined)?.[level.id];
      if (Array.isArray(list)) won[level.id] = level.piles.filter((pile) => list.includes(pile));
    }
    const clamp = (value: unknown, fallback: number) =>
      typeof value === 'number' && Number.isInteger(value) ? Math.max(1, Math.min(levels.length, value)) : fallback;
    const unlocked = clamp(data.unlocked, 1);
    return { won, unlocked, level: Math.min(unlocked, clamp(data.level, 1)) };
  } catch {
    return FRESH;
  }
}

const STORAGE_KEY = 'take-away.progress';

export function loadProgress(levels: readonly Level[]): Progress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY), levels);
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
