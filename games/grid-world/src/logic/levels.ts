/**
 * The levels, as data. `S` is the start, `F` the fish, `R` a rock, `W` water
 * and `.` ice. Level 1 is steered one step at a time; the others are planned
 * with signposts.
 */
import type { Dir, Ice, Pond, Square } from './rules';

export type Level = {
  readonly id: number;
  readonly kind: 'steer' | 'signposts';
  readonly pond: Pond;
  readonly ice: Ice;
  /** A hole in the ice, or open water along the bottom edge. */
  readonly water: 'hole' | 'open';
  /** The signposts a child is likely to try first (the short way), keyed "col,row". Empty on level 1. */
  readonly shortWay: Readonly<Record<string, Dir>>;
};

export const NORMAL: Ice = { aim: 8, side: 1 };
export const THIN: Ice = { aim: 6, side: 2 };

/** Reads a pond from rows of letters. */
export function parsePond(rows: readonly string[]): Pond {
  const grid = rows.map((row) => row.replace(/\s+/g, ''));
  const rocks: Square[] = [];
  const water: Square[] = [];
  let start: Square | null = null;
  let fish: Square | null = null;
  grid.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === 'R') rocks.push([c, r]);
      else if (ch === 'W') water.push([c, r]);
      else if (ch === 'S') start = [c, r];
      else if (ch === 'F') fish = [c, r];
      else if (ch !== '.') throw new Error(`Unknown square "${ch}"`);
    });
  });
  if (!start || !fish) throw new Error('A pond needs a start and the fish');
  return { cols: grid[0].length, rows: grid.length, start, fish, rocks, water };
}

const OPEN_WATER = parsePond(['. . . . .', '. R R R .', 'S . . . F', 'W W W W W']);

/** Right along the bottom ice row, and down from (0,1) so a chick that slides up is sent straight back. */
const OPEN_SHORT: Record<string, Dir> = { '0,1': 'down', '0,2': 'right', '1,2': 'right', '2,2': 'right', '3,2': 'right' };

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    kind: 'steer',
    pond: parsePond(['. . . F', '. R . W', 'S . . .']),
    ice: NORMAL,
    water: 'hole',
    shortWay: {},
  },
  { id: 2, kind: 'signposts', pond: OPEN_WATER, ice: NORMAL, water: 'open', shortWay: OPEN_SHORT },
  {
    id: 3,
    kind: 'signposts',
    pond: parsePond(['. . . . .', '. R . R .', 'S . W . F', '. . . . .']),
    ice: THIN,
    water: 'hole',
    // Down from the start, right along the bottom row, up from (4,3) to the fish, down from (1,2) and right from (3,2).
    shortWay: { '0,2': 'down', '0,3': 'right', '1,3': 'right', '2,3': 'right', '3,3': 'right', '4,3': 'up', '1,2': 'down', '3,2': 'right' },
  },
  { id: 4, kind: 'signposts', pond: OPEN_WATER, ice: THIN, water: 'open', shortWay: OPEN_SHORT },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}
