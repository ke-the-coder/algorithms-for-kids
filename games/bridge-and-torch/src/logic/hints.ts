/**
 * The two hints, worked out from the search so they are right from wherever
 * the child is, and the rewind that Hint does after an ending.
 *
 * The first ask is a question that fits the moment. The second ask is the
 * next crossing on a quickest route, and follows the child's picking: the
 * friend to tap, a friend to put back, "Go", or "Undo" when the plan has
 * already used more minutes than it needed.
 */
import type { Level } from './levels';
import { friendsOn, minutesOf, positionsAlong, type Crossing, type Position } from './rules';
import { onQuickest, preferred, quickestCrossings, quickestRoute, quickestTime } from './solver';

export type FirstAsk =
  /** Off a quickest route: the crossings so far and their total. */
  | { readonly question: 'offTrack'; readonly crossings: readonly Crossing[]; readonly total: number }
  /** Who is quickest at bringing the light back? Pictures these friends and the lantern. */
  | { readonly question: 'quickBack'; readonly friends: readonly number[] }
  /** Who is slowing everyone down? Pictures the two slowest. */
  | { readonly question: 'slowTogether'; readonly friends: readonly number[] }
  /** Does last level's trick still save time? Pictures "?" crossings and the quickest time. */
  | { readonly question: 'addUp'; readonly count: number; readonly total: number };

export type SecondAsk =
  /** Tap `target` next, towards `crossing`. */
  | { readonly kind: 'tap'; readonly crossing: Crossing; readonly target: number }
  /** A picked friend who isn't in the crossing: tap them to step back. */
  | { readonly kind: 'stepBack'; readonly crossing: Crossing; readonly friend: number }
  /** The right friends are picked. */
  | { readonly kind: 'go'; readonly crossing: Crossing }
  /** Off a quickest route. */
  | { readonly kind: 'undo' };

export function firstAsk(level: Level, history: readonly Crossing[]): FirstAsk {
  const along = positionsAlong(history);
  const position = along[along.length - 1];
  const used = minutesOf(history);
  if (!onQuickest(level, position, used)) return { question: 'offTrack', crossings: history, total: used };
  if (position.light === 'far') return { question: 'quickBack', friends: friendsOn(level, position, 'far') };
  const n = level.minutes.length;
  switch (level.question) {
    case 'quickBack':
      return { question: 'quickBack', friends: [0] };
    case 'slowTogether':
      return { question: 'slowTogether', friends: [n - 2, n - 1] };
    case 'addUp':
      return { question: 'addUp', count: quickestRoute(level).length, total: quickestTime(level) };
  }
}

/** The crossing the second ask suggests from a position on a quickest route. */
export function nextCrossing(level: Level, position: Position, used: number): Crossing | null {
  return preferred(quickestCrossings(level, position, used));
}

export function secondAsk(level: Level, history: readonly Crossing[], picked: readonly number[]): SecondAsk {
  const along = positionsAlong(history);
  const position = along[along.length - 1];
  const used = minutesOf(history);
  const crossing = onQuickest(level, position, used) ? nextCrossing(level, position, used) : null;
  if (!crossing) return { kind: 'undo' };
  const wrong = picked.find((friend) => !crossing.group.includes(friend));
  if (wrong !== undefined) return { kind: 'stepBack', crossing, friend: wrong };
  const missing = crossing.group.find((friend) => !picked.includes(friend));
  if (missing === undefined) return { kind: 'go', crossing };
  return { kind: 'tap', crossing, target: missing };
}

/** How many of the child's crossings to keep so the plan is back on a quickest route: the longest such start. */
export function rewind(level: Level, history: readonly Crossing[]): number {
  const along = positionsAlong(history);
  let used = minutesOf(history);
  for (let keep = history.length; keep > 0; keep -= 1) {
    if (onQuickest(level, along[keep], used)) return keep;
    used -= history[keep - 1].minutes;
  }
  return 0;
}
