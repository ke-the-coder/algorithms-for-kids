/**
 * What the search knows about a level: the fewest slides from any way to
 * stand to the photo, the quickest for each level, whether a position is
 * still on a quickest way, the hint's next slide, and Owl's looks.
 *
 * On 2×2 and 2×3 (12 and 360 ways to stand) the shared breadth-first search
 * gives every distance. On 3×3 (181,440) a table does (see table.ts).
 */
import { distancesToGoal, type Problem } from '@shared/search';
import { astar, breadthFirstLooks, type AStarResult, type GuessProblem } from './astar';
import { squares, type Level } from './levels';
import {
  applySlide,
  boardKey,
  footprints,
  isDone,
  notInPlace,
  photoBoard,
  slidesFrom,
  startBoard,
  type Board,
  type Slide,
} from './rules';
import { UNREACHABLE, rankOf, tableFor } from './table';

/** The puzzle as the searches see it: a board's key, its slides, and the photo. */
export function problemFor(level: Level): Problem<Board, Slide> {
  return {
    key: boardKey,
    steps: (board) => slidesFrom(level, board).map((slide) => ({ move: slide, next: applySlide(board, slide) })),
    isGoal: (board) => isDone(level, board),
  };
}

export type Guess = 'footprints' | 'notInPlace' | 'none';

export function guessProblem(level: Level, guess: Guess): GuessProblem<Board, Slide> {
  const h = guess === 'footprints' ? (b: Board) => footprints(level, b) : guess === 'notInPlace' ? (b: Board) => notInPlace(level, b) : () => 0;
  return { ...problemFor(level), h };
}

const small = new Map<string, Map<string, number>>();

/** Every way to stand on a small board, by key, with its fewest slides to the photo. */
export function smallDistances(level: Level): Map<string, number> {
  const id = `${level.rows}x${level.cols}`;
  let map = small.get(id);
  if (!map) {
    map = distancesToGoal(problemFor(level), photoBoard(level));
    small.set(id, map);
  }
  return map;
}

/** True when the board is big enough to need the table. */
export function usesTable(level: Level): boolean {
  return squares(level) > 6;
}

/** The fewest slides from `board` to the photo; Infinity when it can't get there. */
export function distance(level: Level, board: Board): number {
  if (usesTable(level)) {
    const d = tableFor(level).table[rankOf(board)];
    return d === UNREACHABLE ? Infinity : d;
  }
  return smallDistances(level).get(boardKey(board)) ?? Infinity;
}

const quickestCache = new Map<Level['id'], number>();

/** The fewest slides for the level, from its start. */
export function quickest(level: Level): number {
  let q = quickestCache.get(level.id);
  if (q === undefined) {
    q = distance(level, startBoard(level));
    quickestCache.set(level.id, q);
  }
  return q;
}

/** Slides so far plus the fewest slides from here equal the level's quickest. */
export function onQuickest(level: Level, board: Board, slidesSoFar: number): boolean {
  return slidesSoFar + distance(level, board) === quickest(level);
}

/** The slides from `board` that lead one slide nearer the photo. */
export function quickestSlides(level: Level, board: Board): Slide[] {
  const d = distance(level, board);
  if (!Number.isFinite(d) || d === 0) return [];
  return slidesFrom(level, board).filter((slide) => distance(level, applySlide(board, slide)) === d - 1);
}

/**
 * The next slide of a quickest way from here: of the quickest slides, the
 * one that leaves the fewest footprints, then the first in the search's
 * order (above the empty spot, to its right, below it, to its left).
 * `like`, when it is one of the quickest, wins: the child's own choice.
 */
export function bestSlide(level: Level, board: Board, like?: number): Slide | null {
  const options = quickestSlides(level, board);
  if (like !== undefined) {
    const mine = options.find((slide) => slide.friend === like);
    if (mine) return mine;
  }
  let pick: Slide | null = null;
  let pickLeft = Infinity;
  for (const slide of options) {
    const left = footprints(level, applySlide(board, slide));
    if (left < pickLeft) {
      pick = slide;
      pickLeft = left;
    }
  }
  return pick;
}

/** A quickest route from `from` as slides, following the hint's preference. */
export function bestRoute(level: Level, from: Board = startBoard(level)): Slide[] {
  return routeFollowing(level, [], from);
}

/**
 * A quickest route from `from` that follows `route` (friend numbers) for as
 * long as that stays quickest, then the hint's preference.
 */
export function routeFollowing(level: Level, route: readonly number[], from: Board = startBoard(level)): Slide[] {
  const out: Slide[] = [];
  let board = from;
  let follow = route.length > 0;
  while (!isDone(level, board) && out.length < 100) {
    const like = follow ? route[out.length] : undefined;
    const slide = bestSlide(level, board, like);
    if (!slide) break;
    if (follow && slide.friend !== like) follow = false;
    out.push(slide);
    board = applySlide(board, slide);
  }
  return out;
}

/** Every position on some quickest way from the start (slides from the start + slides to the photo = quickest), by key. */
export function positionsOnQuickest(level: Level): Map<string, Board> {
  const out = new Map<string, Board>();
  const walk = (board: Board) => {
    const key = boardKey(board);
    if (out.has(key)) return;
    out.set(key, board);
    for (const slide of quickestSlides(level, board)) walk(applySlide(board, slide));
  };
  walk(startBoard(level));
  return out;
}

/** How many different quickest ways there are from the start. */
export function quickestPlans(level: Level): number {
  const memo = new Map<string, number>();
  const count = (board: Board): number => {
    if (isDone(level, board)) return 1;
    const key = boardKey(board);
    const known = memo.get(key);
    if (known !== undefined) return known;
    let total = 0;
    for (const slide of quickestSlides(level, board)) total += count(applySlide(board, slide));
    memo.set(key, total);
    return total;
  };
  return count(startBoard(level));
}

const astarCache = new Map<string, AStarResult<Board, Slide>>();

/** A* from the level's start with a guess. */
export function owlSearch(level: Level, guess: Guess = 'footprints'): AStarResult<Board, Slide> {
  const id = `${level.id}:${guess}`;
  let result = astarCache.get(id);
  if (!result) {
    const found = astar(guessProblem(level, guess), startBoard(level));
    if (!found) throw new Error(`No way to the photo on ${level.id}`);
    result = found;
    astarCache.set(id, result);
  }
  return result;
}

/** A* from any board, with the footprints as its guess (used to check the table). */
export function astarFrom(level: Level, board: Board, guess: Guess = 'footprints'): AStarResult<Board, Slide> | null {
  return astar(guessProblem(level, guess), board);
}

export interface Looks {
  /** Counting footprints (A* with the Manhattan distance). */
  readonly footprints: number;
  /** Counting friends not in place (A* with the misplaced-tiles guess). */
  readonly notInPlace: number;
  /** No counting at all (breadth-first from the start). */
  readonly none: number;
}

const looksCache = new Map<Level['id'], Looks>();

/** How many ways Owl looked at to find the quickest way, with each guess. */
export function owlLooks(level: Level): Looks {
  let looks = looksCache.get(level.id);
  if (!looks) {
    looks = {
      footprints: owlSearch(level, 'footprints').looks,
      notInPlace: owlSearch(level, 'notInPlace').looks,
      none: breadthFirstLooks(problemFor(level), startBoard(level)),
    };
    looksCache.set(level.id, looks);
  }
  return looks;
}

/** How many ways to stand can become the photo: 12, 360 or 181,440. */
export function waysToStand(level: Level): number {
  if (usesTable(level)) {
    let n = 0;
    for (const d of tableFor(level).table) if (d !== UNREACHABLE) n += 1;
    return n;
  }
  return smallDistances(level).size;
}

