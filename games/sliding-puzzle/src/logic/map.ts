/**
 * The puzzle map, worked out in full: which ways to stand are drawn, their
 * columns and rows, every slide between them, the child's route and the
 * quickest, the ways Owl looked at, the three counts and the sentence's
 * numbers. The view only scales it to the screen.
 *
 * Each way to stand sits in the column of its fewest slides to the photo,
 * with the photo in column 0. Every slide changes that number by exactly
 * one, so every slide joins neighbouring columns: the quickest way walks
 * straight toward the photo, and every step away costs two slides.
 */
import { squares, type Level } from './levels';
import { applySlide, boardKey, boardsAlong, footprints, photoBoard, slidesFrom, startBoard, type Board, type Slide } from './rules';
import { distance, owlLooks, owlSearch, quickest, routeFollowing, smallDistances, usesTable, waysToStand, type Looks } from './solver';

export interface MapNode {
  readonly key: string;
  readonly board: Board;
  /** Slides to the photo: the column, with the photo in column 0. */
  readonly column: number;
  /** Place in the column, centred on 0 (half steps when a column has an even count). */
  readonly row: number;
  /** Owl looked at it (A* counting footprints took it off the heap). */
  readonly looked: boolean;
  /** On the child's route. */
  readonly mine: boolean;
  /** On the quickest route. */
  readonly best: boolean;
  readonly start: boolean;
  readonly photo: boolean;
}

export interface MapLine {
  readonly from: string;
  readonly to: string;
}

export interface MapLeg extends MapLine {
  readonly slide: Slide;
  /** The child's route and the quickest share this slide: drawn side by side. */
  readonly shared: boolean;
}

export type MapKind = 'pics' | 'some' | 'all' | 'big';

export interface PuzzleMap {
  /** pics: every way as a little picture (2×2); some/all: dots (2×3); big: only Owl's looks and the routes (3×3). */
  readonly kind: MapKind;
  readonly nodes: readonly MapNode[];
  /** Every slide between two drawn ways, once each. */
  readonly lines: readonly MapLine[];
  readonly mine: readonly MapLeg[];
  readonly best: readonly MapLeg[];
  /** The child's route is the quickest route. */
  readonly identical: boolean;
  /** Columns from the photo (0) to the furthest drawn. */
  readonly columns: number;
  /** The most ways in one column. */
  readonly tallest: number;
  /** Ways to stand on this board: 12, 360 or 181,440. */
  readonly total: number;
  readonly looks: Looks;
  readonly sentence: {
    /** Footprints at the start: the fewest slides possible. */
    readonly footprints: number;
    readonly used: number;
    readonly quickest: number;
  };
}

/** At most this many dots on 2×3 before the map keeps only the routes and Owl's looks further out. */
export const DOT_LIMIT = 90;

export function buildMap(level: Level, route: readonly Slide[]): PuzzleMap {
  const start = startBoard(level);
  const pics = squares(level) <= 4;
  const mineBoards = boardsAlong(start, route);
  const bestSlides = routeFollowing(
    level,
    route.map((slide) => slide.friend),
    start,
  );
  const bestBoards = boardsAlong(start, bestSlides);
  const search = owlSearch(level, 'footprints');
  const looked = search.looked;

  // Which ways are drawn, and their columns.
  const nodes = new Map<string, { board: Board; column: number }>();
  const add = (board: Board) => {
    const key = boardKey(board);
    if (!nodes.has(key)) nodes.set(key, { board, column: distance(level, board) });
  };
  let kind: MapKind = 'big';
  if (!usesTable(level)) {
    const all = smallDistances(level);
    if (pics) {
      kind = 'pics';
      for (const key of all.keys()) add(key.split('').map(Number));
    } else {
      let furthest = 0;
      for (const board of [...mineBoards, ...bestBoards]) furthest = Math.max(furthest, distance(level, board));
      for (const board of looked.values()) furthest = Math.max(furthest, distance(level, board));
      // Every way up to one column past the furthest the routes and Owl's looks reach, while that keeps 90 dots or fewer.
      const perColumn: number[] = [];
      for (const d of all.values()) perColumn[d] = (perColumn[d] ?? 0) + 1;
      let limit = -1;
      let count = 0;
      while (limit < furthest + 1 && count + (perColumn[limit + 1] ?? 0) <= DOT_LIMIT) {
        limit += 1;
        count += perColumn[limit] ?? 0;
      }
      for (const [key, d] of all) if (d <= limit) add(key.split('').map(Number));
      kind = count >= all.size ? 'all' : 'some';
    }
  }
  for (const board of looked.values()) add(board);
  for (const board of [...mineBoards, ...bestBoards]) add(board);

  // Every slide between drawn ways.
  const adjacent = new Map<string, string[]>();
  for (const [key, node] of nodes) {
    adjacent.set(
      key,
      slidesFrom(level, node.board)
        .map((slide) => boardKey(applySlide(node.board, slide)))
        .filter((next) => nodes.has(next)),
    );
  }
  const lines: MapLine[] = [];
  for (const [key, list] of adjacent) for (const next of list) if (key < next) lines.push({ from: key, to: next });

  // Columns, and within each the order of where their neighbours one column nearer the photo sit, so lines cross less.
  const columns: string[][] = [];
  for (const [key, node] of nodes) (columns[node.column] ??= []).push(key);
  const rowOf = new Map<string, number>();
  let tallest = 0;
  for (let d = 0; d < columns.length; d += 1) {
    const column = columns[d] ?? [];
    tallest = Math.max(tallest, column.length);
    const centre = new Map<string, number>();
    for (const key of column) {
      const nearer = (adjacent.get(key) ?? []).filter((next) => nodes.get(next)!.column === d - 1);
      centre.set(key, nearer.length ? nearer.reduce((sum, next) => sum + rowOf.get(next)!, 0) / nearer.length : 0);
    }
    column.sort((a, b) => centre.get(a)! - centre.get(b)! || (a < b ? -1 : 1));
    column.forEach((key, r) => rowOf.set(key, r - (column.length - 1) / 2));
  }

  const mineKeys = new Set(mineBoards.map(boardKey));
  const bestKeys = new Set(bestBoards.map(boardKey));
  const startKey = boardKey(start);
  const photoKey = boardKey(photoBoard(level));
  const legsOf = (boards: Board[], slides: readonly Slide[]) =>
    slides.map((slide, i) => ({ from: boardKey(boards[i]), to: boardKey(boards[i + 1]), slide }));
  const mineLegs = legsOf(mineBoards, route);
  const bestLegs = legsOf(bestBoards, bestSlides);
  const mineSet = new Set(mineLegs.map((leg) => `${leg.from}>${leg.to}`));
  const bestSet = new Set(bestLegs.map((leg) => `${leg.from}>${leg.to}`));

  const quick = quickest(level);
  return {
    kind,
    nodes: [...nodes].map(([key, node]) => ({
      key,
      board: node.board,
      column: node.column,
      row: rowOf.get(key)!,
      looked: looked.has(key),
      mine: mineKeys.has(key),
      best: bestKeys.has(key),
      start: key === startKey,
      photo: key === photoKey,
    })),
    lines,
    mine: mineLegs.map((leg) => ({ ...leg, shared: bestSet.has(`${leg.from}>${leg.to}`) })),
    best: bestLegs.map((leg) => ({ ...leg, shared: mineSet.has(`${leg.from}>${leg.to}`) })),
    identical: route.length === bestSlides.length && route.every((slide, i) => slide.friend === bestSlides[i].friend),
    columns: columns.length,
    tallest,
    total: waysToStand(level),
    looks: owlLooks(level),
    sentence: { footprints: footprints(level, start), used: route.length, quickest: quick },
  };
}
