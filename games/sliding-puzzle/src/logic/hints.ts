/**
 * The two hints, from the search, so they are right from wherever the child
 * is, and the rewind Hint does after "Even better?".
 *
 * The first ask is a question that fits the moment, picturing the friends
 * who can slide with the −1 or +1 each slide would make. The second ask is
 * the next slide of a quickest way from here.
 */
import type { Level } from './levels';
import { boardOf, isStuck, slidesFrom, type Board, type Dir, type Round } from './rules';
import { bestSlide, onQuickest } from './solver';

export type FirstAsk = 'stuck' | 'trap' | 'look';

export interface FirstAskInfo {
  readonly question: FirstAsk;
  /** The friends who can slide, each with the change their slide would make. */
  readonly options: readonly { readonly friend: number; readonly change: 1 | -1 }[];
}

export interface SecondAskInfo {
  readonly friend: number;
  readonly dir: Dir;
  readonly from: number;
  readonly to: number;
  /** The slide adds a footprint: "Let Frog make way for now". */
  readonly makesWay: boolean;
}

/**
 * - stuck: every slide adds a footprint;
 * - trap: the quickest slide adds a footprint although another slide takes one away;
 * - look: otherwise.
 */
export function firstAsk(level: Level, board: Board): FirstAskInfo {
  const options = slidesFrom(level, board).map((slide) => ({ friend: slide.friend, change: slide.change }));
  let question: FirstAsk = 'look';
  if (isStuck(level, board)) question = 'stuck';
  else {
    const best = bestSlide(level, board);
    if (best && best.change > 0) question = 'trap';
  }
  return { question, options };
}

export function secondAsk(level: Level, board: Board): SecondAskInfo | null {
  const slide = bestSlide(level, board);
  if (!slide) return null;
  return { friend: slide.friend, dir: slide.dir, from: slide.from, to: slide.to, makesWay: slide.change > 0 };
}

/** How many slides to keep: back to the last position that was still on a quickest way. */
export function rewindCount(round: Round): number {
  for (let count = round.slides.length; count > 0; count -= 1) {
    if (onQuickest(round.level, round.boards[count], count)) return count;
  }
  return 0;
}

/** Whether the round's current position is still on a quickest way. */
export function stillQuickest(round: Round): boolean {
  return onQuickest(round.level, boardOf(round), round.slides.length);
}
