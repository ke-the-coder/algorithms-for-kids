/**
 * The puzzle map, laid out from the search: every position as a small
 * picture (or, on the five-friend level, a dot when neither route passes
 * through it), every crossing as a line, the child's route, the quickest
 * route, and the numbers for the sentence under the title.
 *
 * Positions go in columns so every crossing joins neighbouring columns: with
 * k friends across, a position is in column 2k when the lantern is on the
 * near side and 2k − 3 when it is across. Sending friends over or bringing
 * one back then always steps one column right, and every sensible plan reads
 * left to right. Going over alone, or bringing two back, steps left. The two
 * end columns only waste time, so they are faded.
 *
 * Nothing here touches the page; the map view only draws what this returns.
 */
import type { Level } from './levels';
import { START, apply, crossings, home, isHome, keyOf, minutesOf, positionsAlong, type Crossing, type Position } from './rules';
import { quickestRoute, solve } from './solver';

/** A position's picture, in map units. */
export const PICTURE = { width: 124, height: 58 } as const;
/** A position drawn as a dot. */
export const DOT = { radius: 17 } as const;

const GAP_X = 40;
const PICTURE_SLOT = 78;
const DOT_SLOT = 44;
const TOP = 44;
const LEFT = 24;
const BOTTOM = 14;

export interface MapNode {
  readonly key: string;
  readonly position: Position;
  /** Left to right from 0. */
  readonly column: number;
  /** Top to bottom within the column, from 0. */
  readonly row: number;
  /** The centre of the picture or dot. */
  readonly x: number;
  readonly y: number;
  readonly kind: 'picture' | 'dot';
  /** In an end column and on neither route. */
  readonly faded: boolean;
  /** The fewest minutes to get here from the start. */
  readonly minutes: number;
  readonly mine: boolean;
  readonly best: boolean;
  readonly start: boolean;
  readonly home: boolean;
}

/** One crossing between two positions, drawn faint; listed once, from the near-lantern end. */
export interface MapLine {
  readonly from: string;
  readonly to: string;
  readonly minutes: number;
}

/** One crossing of a route. */
export interface MapLeg {
  readonly from: string;
  readonly to: string;
  readonly crossing: Crossing;
  /** The other route makes the same crossing here, so the two run side by side. */
  readonly shared: boolean;
}

export interface PuzzleMap {
  readonly nodes: readonly MapNode[];
  readonly lines: readonly MapLine[];
  readonly mine: readonly MapLeg[];
  readonly best: readonly MapLeg[];
  /** How many positions each column holds, left to right. */
  readonly columns: readonly number[];
  readonly width: number;
  readonly height: number;
  /** The two routes are the same crossings. */
  readonly identical: boolean;
  /** Which sentence goes under the title, and its numbers. */
  readonly sentence: {
    readonly kind: 'best' | 'same' | 'diff';
    readonly mineCrossings: number;
    readonly mineMinutes: number;
    readonly bestCrossings: number;
    readonly bestMinutes: number;
  };
}

function popcount(mask: number): number {
  let count = 0;
  for (let rest = mask; rest; rest >>= 1) count += rest & 1;
  return count;
}

/** The column a position belongs in, before shifting so the leftmost is 0. */
export function columnOf(position: Position): number {
  const k = popcount(position.across);
  return position.light === 'near' ? 2 * k : 2 * k - 3;
}

function legsOf(route: readonly Crossing[], other: ReadonlySet<string>): MapLeg[] {
  const along = positionsAlong(route);
  return route.map((crossing, index) => {
    const from = keyOf(along[index]);
    const to = keyOf(along[index + 1]);
    return { from, to, crossing, shared: other.has(`${from}>${to}`) };
  });
}

function legKeys(route: readonly Crossing[]): Set<string> {
  const along = positionsAlong(route);
  return new Set(route.map((_, index) => `${keyOf(along[index])}>${keyOf(along[index + 1])}`));
}

/**
 * The map after a level, for the child's route `mine`. Up to four friends,
 * every position is a picture in an even grid. With five, positions on
 * neither route are dots, and each column stacks its pictures and dots
 * tightly so the whole map fits a tablet screen.
 */
export function buildMap(level: Level, mine: readonly Crossing[]): PuzzleMap {
  const { positions, fromStart, quickest } = solve(level);
  const best = quickestRoute(level, mine);
  const mineKeys = new Set(positionsAlong(mine).map(keyOf));
  const bestKeys = new Set(positionsAlong(best).map(keyOf));
  const dots = level.minutes.length > 4;

  const byColumn = new Map<number, Position[]>();
  for (const position of positions) {
    const column = columnOf(position);
    byColumn.set(column, [...(byColumn.get(column) ?? []), position]);
  }
  const columnIds = [...byColumn.keys()].sort((a, b) => a - b);
  const first = columnIds[0];
  const last = columnIds[columnIds.length - 1];
  for (const id of columnIds) byColumn.get(id)!.sort((a, b) => a.across - b.across);

  const kindOf = (position: Position): 'picture' | 'dot' => {
    const key = keyOf(position);
    if (!dots || mineKeys.has(key) || bestKeys.has(key) || isHome(level, position) || key === keyOf(START)) return 'picture';
    return 'dot';
  };
  const slot = (position: Position) => (kindOf(position) === 'picture' ? PICTURE_SLOT : DOT_SLOT);
  const columnHeight = (id: number) => byColumn.get(id)!.reduce((total, position) => total + slot(position), 0);
  const tallest = Math.max(...columnIds.map(columnHeight));

  const nodes: MapNode[] = [];
  for (const id of columnIds) {
    const list = byColumn.get(id)!;
    let y = TOP + (tallest - columnHeight(id)) / 2;
    list.forEach((position, row) => {
      const key = keyOf(position);
      const kind = kindOf(position);
      const height = slot(position);
      const centre = kind === 'picture' ? y + PICTURE.height / 2 + 5 : y + height / 2;
      const mineHere = mineKeys.has(key);
      const bestHere = bestKeys.has(key);
      nodes.push({
        key,
        position,
        column: id - first,
        row,
        x: LEFT + PICTURE.width / 2 + (id - first) * (PICTURE.width + GAP_X),
        y: centre,
        kind,
        faded: (id === first || id === last) && !mineHere && !bestHere,
        minutes: fromStart.get(key)!,
        mine: mineHere,
        best: bestHere,
        start: key === keyOf(START),
        home: key === keyOf(home(level)),
      });
      y += height;
    });
  }

  const lines: MapLine[] = [];
  for (const position of positions) {
    if (position.light !== 'near') continue;
    for (const crossing of crossings(level, position)) {
      lines.push({ from: keyOf(position), to: keyOf(apply(position, crossing)), minutes: crossing.minutes });
    }
  }

  const mineMinutes = minutesOf(mine);
  return {
    nodes,
    lines,
    mine: legsOf(mine, legKeys(best)),
    best: legsOf(best, legKeys(mine)),
    columns: columnIds.map((id) => byColumn.get(id)!.length),
    width: LEFT * 2 + PICTURE.width + (last - first) * (PICTURE.width + GAP_X),
    height: TOP + tallest + BOTTOM,
    identical: mine.length === best.length && legsOf(mine, legKeys(best)).every((leg) => leg.shared),
    sentence: {
      kind: mineMinutes === quickest ? 'best' : mine.length === best.length ? 'same' : 'diff',
      mineCrossings: mine.length,
      mineMinutes,
      bestCrossings: best.length,
      bestMinutes: quickest,
    },
  };
}
