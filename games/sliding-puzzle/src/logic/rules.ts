/**
 * The rules of the frame: who can slide, where to, and what it does to the
 * footprints. Pure TypeScript, no DOM.
 *
 * A friend's footprints are their steps from their spot: rows apart plus
 * columns apart. A slide moves one friend one square along a row or a
 * column, so it changes the total by exactly one. That is why the total
 * never overcounts the slides left, and why every slide that adds a
 * footprint costs two in the end.
 */
import { squares, type Level } from './levels';

/** `board[i]`: the friend in square i, 0 for the empty spot. */
export type Board = readonly number[];
export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Slide {
  readonly friend: number;
  readonly from: number;
  readonly to: number;
  readonly dir: Dir;
  /** −1: a step closer to their spot; +1: a step away. */
  readonly change: 1 | -1;
}

export type TapResult =
  /** home: the friend reached their spot; done: everyone is in place. */
  | { readonly kind: 'slid'; readonly slide: Slide; readonly home: boolean; readonly done: boolean }
  /** Not next to the empty spot; the first time on this level opens the card. */
  | { readonly kind: 'cantJump'; readonly friend: number; readonly firstTime: boolean }
  /** During the photo, or after it. */
  | { readonly kind: 'ignored' };

export type Ending = 'win' | 'evenBetter' | null;

export function parseBoard(text: string): Board {
  return text.split('').map(Number);
}

export function startBoard(level: Level): Board {
  return parseBoard(level.start);
}

/** The photo: friends 1, 2, 3… in order, the empty spot bottom right. */
export function photoBoard(level: Level): Board {
  const n = squares(level);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? 0 : i + 1));
}

export function boardKey(board: Board): string {
  return board.join('');
}

/**
 * The friends next to the empty spot, in the order every search lists them:
 * the friend above it, to its right, below it, to its left. `dir` is the way
 * the friend slides, into the empty spot.
 */
const AROUND: readonly (readonly [number, number, Dir])[] = [
  [-1, 0, 'down'],
  [0, 1, 'left'],
  [1, 0, 'up'],
  [0, -1, 'right'],
];

/** A friend's footprints in square `at`: rows apart plus columns apart from their spot. */
export function stepsFrom(level: Level, friend: number, at: number): number {
  const spot = friend - 1;
  const c = level.cols;
  return Math.abs(Math.floor(spot / c) - Math.floor(at / c)) + Math.abs((spot % c) - (at % c));
}

/** Each friend's footprints, by friend number (index 0 unused). */
export function footprintsEach(level: Level, board: Board): number[] {
  const out = new Array<number>(squares(level)).fill(0);
  board.forEach((friend, at) => {
    if (friend) out[friend] = stepsFrom(level, friend, at);
  });
  return out;
}

/** All the friends' footprints added up. Owl and the empty square don't count. */
export function footprints(level: Level, board: Board): number {
  let total = 0;
  for (let at = 0; at < board.length; at += 1) if (board[at]) total += stepsFrom(level, board[at], at);
  return total;
}

/** Friends not in their spot: the simpler guess, used only for the map's comparison. */
export function notInPlace(_level: Level, board: Board): number {
  let count = 0;
  for (let at = 0; at < board.length; at += 1) if (board[at] && board[at] !== at + 1) count += 1;
  return count;
}

export function isDone(_level: Level, board: Board): boolean {
  for (let at = 0; at < board.length - 1; at += 1) if (board[at] !== at + 1) return false;
  return board[board.length - 1] === 0;
}

/** The slides that can be made, in the search's order. */
export function slidesFrom(level: Level, board: Board): Slide[] {
  const gap = board.indexOf(0);
  const gr = Math.floor(gap / level.cols);
  const gc = gap % level.cols;
  const out: Slide[] = [];
  for (const [dr, dc, dir] of AROUND) {
    const r = gr + dr;
    const c = gc + dc;
    if (r < 0 || r >= level.rows || c < 0 || c >= level.cols) continue;
    const from = r * level.cols + c;
    const friend = board[from];
    const change = stepsFrom(level, friend, gap) - stepsFrom(level, friend, from);
    out.push({ friend, from, to: gap, dir, change: change > 0 ? 1 : -1 });
  }
  return out;
}

export function applySlide(board: Board, slide: Slide): Board {
  const next = board.slice();
  next[slide.to] = next[slide.from];
  next[slide.from] = 0;
  return next;
}

/** The slide that moves `friend`, or null when they aren't next to the empty spot. */
export function slideOf(level: Level, board: Board, friend: number): Slide | null {
  return slidesFrom(level, board).find((slide) => slide.friend === friend) ?? null;
}

/** An arrow key: the friend on that side of the empty spot slides toward it (← slides the friend on its right leftwards). */
export function arrowSlide(level: Level, board: Board, dir: Dir): Slide | null {
  return slidesFrom(level, board).find((slide) => slide.dir === dir) ?? null;
}

/** Not the photo, and every slide adds a footprint: someone has to make way. */
export function isStuck(level: Level, board: Board): boolean {
  return !isDone(level, board) && slidesFrom(level, board).every((slide) => slide.change > 0);
}

/** 3 for the quickest; 2 for up to 4 slides more (one or two slides away beyond what was needed); 1 for more. */
export function starsFor(used: number, quickest: number): number {
  if (used <= quickest) return 3;
  return used <= quickest + 4 ? 2 : 1;
}

/** How a finished level ends: a win in the quickest number of slides, "Even better?" in more. */
export function endingFor(level: Level, board: Board, used: number, quickest: number): Ending {
  if (!isDone(level, board)) return null;
  return used === quickest ? 'win' : 'evenBetter';
}

/** The slides that went away from the spots: a finished game took the starting footprints plus 2 for each. */
export function awaySlides(slides: readonly Slide[]): number {
  return slides.filter((slide) => slide.change > 0).length;
}

/**
 * One go at a level: the boards so far (the start first), the slides
 * between them, and whether "Can't jump!" has opened on this level yet.
 */
export interface Round {
  readonly level: Level;
  readonly boards: readonly Board[];
  readonly slides: readonly Slide[];
  readonly oopsShown: boolean;
}

export function newRound(level: Level, oopsShown = false): Round {
  return { level, boards: [startBoard(level)], slides: [], oopsShown };
}

export function boardOf(round: Round): Board {
  return round.boards[round.boards.length - 1];
}

/** A tap on a friend. Once everyone is in place the round is locked: the photo, then the card. */
export function tap(round: Round, friend: number): { round: Round; result: TapResult } {
  const level = round.level;
  const board = boardOf(round);
  if (isDone(level, board)) return { round, result: { kind: 'ignored' } };
  const slide = slideOf(level, board, friend);
  if (!slide) {
    const firstTime = !round.oopsShown;
    return { round: { ...round, oopsShown: true }, result: { kind: 'cantJump', friend, firstTime } };
  }
  return slideRound(round, slide);
}

/** Makes a slide that is allowed (from a tap or an arrow key). */
export function slideRound(round: Round, slide: Slide): { round: Round; result: TapResult } {
  const level = round.level;
  const board = boardOf(round);
  if (isDone(level, board)) return { round, result: { kind: 'ignored' } };
  const next = applySlide(board, slide);
  const result: TapResult = {
    kind: 'slid',
    slide,
    home: stepsFrom(level, slide.friend, slide.to) === 0,
    done: isDone(level, next),
  };
  return { round: { ...round, boards: [...round.boards, next], slides: [...round.slides, slide] }, result };
}

/** An arrow key, as a tap on the friend it slides; nothing when no friend is on that side. */
export function arrow(round: Round, dir: Dir): { round: Round; result: TapResult } | null {
  const slide = arrowSlide(round.level, boardOf(round), dir);
  return slide ? slideRound(round, slide) : null;
}

/** Takes back the last slide. */
export function undoRound(round: Round): Round {
  if (!round.slides.length) return round;
  return { ...round, boards: round.boards.slice(0, -1), slides: round.slides.slice(0, -1) };
}

/** Back to the first `count` slides. */
export function backTo(round: Round, count: number): Round {
  return { ...round, boards: round.boards.slice(0, count + 1), slides: round.slides.slice(0, count) };
}

/** The friends' slides along a route given as friend numbers, from the start. */
export function slidesAlong(level: Level, friends: readonly number[], from: Board = startBoard(level)): Slide[] {
  const out: Slide[] = [];
  let board = from;
  for (const friend of friends) {
    const slide = slideOf(level, board, friend);
    if (!slide) throw new Error(`Friend ${friend} can't slide from ${boardKey(board)}`);
    out.push(slide);
    board = applySlide(board, slide);
  }
  return out;
}

/** The boards passed through along `slides`, starting with `from`. */
export function boardsAlong(from: Board, slides: readonly Slide[]): Board[] {
  const out = [from];
  for (const slide of slides) out.push(applySlide(out[out.length - 1], slide));
  return out;
}
