/**
 * The pond and the ice: squares, where a step leads, and the three things that
 * can happen when a chick (or Bobo) goes one way.
 *
 * Squares are (column, row), counting from 0 at the top left. Two squares are
 * next to each other when they share a side, never corner to corner. Chances
 * are in tenths: normal ice is 8 / 1 / 1, thin ice 6 / 2 / 2.
 */

export type Square = readonly [col: number, row: number];
export type Dir = 'up' | 'right' | 'down' | 'left';
/** Tenths: { aim: 8, side: 1 } or { aim: 6, side: 2 }. aim + 2 × side = 10. */
export type Ice = { readonly aim: number; readonly side: number };

export type Pond = {
  readonly cols: number;
  readonly rows: number;
  readonly start: Square;
  readonly fish: Square;
  readonly rocks: readonly Square[];
  readonly water: readonly Square[];
};

export type Outcome = {
  /** The way the chick actually goes: the way aimed, or a side. */
  readonly dir: Dir;
  /** Where it ends up (its own square after a bump). */
  readonly to: Square;
  readonly tenths: number;
  /** True for the way aimed at. */
  readonly aimed: boolean;
  readonly kind: 'move' | 'bump' | 'water' | 'fish';
};

export type Cell = 'ice' | 'rock' | 'water' | 'fish';

export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];

export const STEP: Readonly<Record<Dir, Square>> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

/**
 * The two ways the ice can slide a chick going `dir`: first the side a quarter
 * turn anticlockwise, then the one a quarter turn clockwise. (Going up, that
 * is left then right.) The wheel draws them on the same sides.
 */
export const SIDES: Readonly<Record<Dir, readonly [Dir, Dir]>> = {
  up: ['left', 'right'],
  right: ['up', 'down'],
  down: ['right', 'left'],
  left: ['down', 'up'],
};

export const key = (sq: Square): string => `${sq[0]},${sq[1]}`;

export function fromKey(text: string): Square {
  const [c, r] = text.split(',').map(Number);
  return [c, r];
}

export const same = (a: Square | null | undefined, b: Square | null | undefined): boolean =>
  !!a && !!b && a[0] === b[0] && a[1] === b[1];

export function inPond(pond: Pond, sq: Square): boolean {
  return sq[0] >= 0 && sq[1] >= 0 && sq[0] < pond.cols && sq[1] < pond.rows;
}

const has = (list: readonly Square[], sq: Square) => list.some((other) => same(other, sq));

/** What a square is. Off the pond is the snowy bank, which isn't a square: ask `inPond` first. */
export function cellOf(pond: Pond, sq: Square): Cell {
  if (has(pond.rocks, sq)) return 'rock';
  if (has(pond.water, sq)) return 'water';
  if (same(pond.fish, sq)) return 'fish';
  return 'ice';
}

export function isIce(pond: Pond, sq: Square): boolean {
  return inPond(pond, sq) && cellOf(pond, sq) === 'ice';
}

/** The fish or the water: a chick that gets there stops. */
export function isEnd(pond: Pond, sq: Square): boolean {
  if (!inPond(pond, sq)) return false;
  const cell = cellOf(pond, sq);
  return cell === 'fish' || cell === 'water';
}

/** The square one step from `sq`, whatever is there (it may be off the pond). */
export function neighbour(sq: Square, dir: Dir): Square {
  const v = STEP[dir];
  return [sq[0] + v[0], sq[1] + v[1]];
}

/** What stops a step that way: the bank, a rock, or nothing. */
export function blockedBy(pond: Pond, sq: Square, dir: Dir): 'bank' | 'rock' | null {
  const next = neighbour(sq, dir);
  if (!inPond(pond, next)) return 'bank';
  return cellOf(pond, next) === 'rock' ? 'rock' : null;
}

/** Where a step that way really leads: the next square, or nowhere (a bump) into a rock or the bank. */
export function stepTo(pond: Pond, sq: Square, dir: Dir): Square {
  return blockedBy(pond, sq, dir) ? sq : neighbour(sq, dir);
}

/** The squares next to `sq` that are on the pond, with the way to each. */
export function nextTo(pond: Pond, sq: Square): { dir: Dir; sq: Square }[] {
  return DIRS.map((dir) => ({ dir, sq: neighbour(sq, dir) })).filter((n) => inPond(pond, n.sq));
}

/** The ways a signpost (or Bobo) can point from `sq`: never into a rock or the bank. Into the water is allowed. */
export function waysFrom(pond: Pond, sq: Square): Dir[] {
  return DIRS.filter((dir) => !blockedBy(pond, sq, dir));
}

/** Every square on the pond that isn't a rock, row by row. */
export function squares(pond: Pond): Square[] {
  const out: Square[] = [];
  for (let r = 0; r < pond.rows; r += 1) {
    for (let c = 0; c < pond.cols; c += 1) {
      if (cellOf(pond, [c, r]) !== 'rock') out.push([c, r]);
    }
  }
  return out;
}

/** The ice squares, row by row: where signposts can go. */
export function iceSquares(pond: Pond): Square[] {
  return squares(pond).filter((sq) => cellOf(pond, sq) === 'ice');
}

/** The three things that can happen going `dir` from `sq`: the way aimed, then each side. Their tenths add up to 10. */
export function outcomes(pond: Pond, ice: Ice, sq: Square, dir: Dir): [Outcome, Outcome, Outcome] {
  const one = (way: Dir, tenths: number, aimed: boolean): Outcome => {
    const to = stepTo(pond, sq, way);
    const kind = same(to, sq) ? 'bump' : cellOf(pond, to) === 'water' ? 'water' : cellOf(pond, to) === 'fish' ? 'fish' : 'move';
    return { dir: way, to, tenths, aimed, kind };
  };
  const [first, second] = SIDES[dir];
  return [one(dir, ice.aim, true), one(first, ice.side, false), one(second, ice.side, false)];
}

export interface Draw {
  /** Which of the three outcomes: 0 the way aimed, 1 the first side, 2 the second. */
  readonly index: 0 | 1 | 2;
  /** The wheel's slice it lands in, 0 to 9: the first `aim` slices are the way aimed, then the first side's, then the second's. */
  readonly slice: number;
  /** Where in that slice, 0 to 1, so the wheel can stop on a random point inside it. */
  readonly within: number;
}

/**
 * Chooses an outcome from a random number in [0, 1): the first aim / 10 is the
 * way aimed, the next side / 10 the first side, the rest the second side. The
 * number is an argument, so tests (and checks in a browser) can force one.
 */
export function choose(ice: Ice, x: number): Draw {
  const clamped = Math.min(Math.max(x, 0), 1 - 1e-12);
  const tenth = clamped * 10;
  const slice = Math.floor(tenth);
  const index = slice < ice.aim ? 0 : slice < ice.aim + ice.side ? 1 : 2;
  return { index, slice, within: tenth - slice };
}

/**
 * Where slice `slice` sits on the wheel, in degrees clockwise from the top: its
 * start and end. The way aimed is centred at the top, the first side runs
 * anticlockwise from it (the left of the wheel) and the second clockwise (the
 * right), so they meet at the bottom.
 */
export function sliceAngles(ice: Ice, slice: number): [number, number] {
  const half = ice.aim * 18;
  if (slice < ice.aim) return [-half + 36 * slice, -half + 36 * (slice + 1)];
  if (slice < ice.aim + ice.side) {
    const j = slice - ice.aim;
    return [-half - 36 * (j + 1), -half - 36 * j];
  }
  const j = slice - ice.aim - ice.side;
  return [half + 36 * j, half + 36 * (j + 1)];
}
