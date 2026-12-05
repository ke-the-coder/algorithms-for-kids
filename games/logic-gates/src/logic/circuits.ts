/**
 * Every way to fill a level's spots, what each circuit makes the lamp do, and
 * the bands that group circuits by that: the basis of the map, the hints and
 * the fewest pieces.
 *
 * "Boards" include empty spots; "circuits" are the complete ones.
 */
import { boardKey, complete, fits, lampsFor, pieceCount, ways } from './rules';
import type { Board, Level, Piece } from './types';

/** Per way, in card order: the lamps' answers. */
export type Pattern = readonly (readonly boolean[])[];

export type BandName = 'wish' | 'or' | 'and' | 'off' | 'on' | 'opp';

/** Named bands come in this order when they are as right as each other. */
const NAME_ORDER: readonly BandName[] = ['wish', 'or', 'and', 'off', 'on', 'opp'];

/** What one spot can hold. Square: each toolbox piece that fits (and empty); round: empty or NOT. */
function options(level: Level, spotIndex: number, withEmpty: boolean): (Piece | null)[] {
  const spot = level.spots[spotIndex];
  const pieces = level.pieces.filter((p) => fits(spot, p));
  if (spot.shape === 'round') return [null, ...pieces];
  return withEmpty ? [null, ...pieces] : pieces;
}

function enumerate(level: Level, withEmpty: boolean): Board[] {
  let boards: Record<string, Piece | null>[] = [{}];
  level.spots.forEach((spot, i) => {
    const next: Record<string, Piece | null>[] = [];
    for (const board of boards) for (const piece of options(level, i, withEmpty)) next.push({ ...board, [spot.id]: piece });
    boards = next;
  });
  return boards;
}

/** Every board, empty spots included. */
export function allBoards(level: Level): Board[] {
  return enumerate(level, true);
}

/** Every complete circuit, the first spot changing slowest, pieces in toolbox order. */
export function allCircuits(level: Level): Board[] {
  return enumerate(level, false).filter((b) => complete(level, b));
}

export function patternOf(level: Level, board: Board): Pattern {
  return ways(level).map((way) => lampsFor(level, board, way) ?? level.lamps.map(() => false));
}

export function patternKey(pattern: Pattern): string {
  return pattern.map((lamps) => lamps.map((v) => (v ? '1' : '0')).join('')).join(' ');
}

/** For each way, whether every lamp did what Mimi wished. */
export function rightWays(level: Level, pattern: Pattern): boolean[] {
  return level.wish.map((want, i) => want.every((v, k) => v === pattern[i][k]));
}

export function waysRight(level: Level, pattern: Pattern): number {
  return rightWays(level, pattern).filter(Boolean).length;
}

/** A band's name, where one fits; null when its bulbs have to say it. */
export function bandName(level: Level, pattern: Pattern): BandName | null {
  const all = ways(level);
  const flat = pattern.map((lamps) => lamps[0]);
  const single = level.lamps.length === 1;
  if (patternKey(pattern) === patternKey(level.wish)) return 'wish';
  if (single && flat.every((v, i) => v === all[i].some(Boolean))) return 'or';
  if (single && flat.every((v, i) => v === all[i].every(Boolean))) return 'and';
  if (pattern.every((lamps) => lamps.every((v) => !v))) return 'off';
  if (pattern.every((lamps) => lamps.every((v) => v))) return 'on';
  if (pattern.every((lamps, i) => lamps.every((v, k) => v !== level.wish[i][k]))) return 'opp';
  return null;
}

export interface Band {
  readonly pattern: Pattern;
  readonly key: string;
  readonly name: BandName | null;
  readonly right: number;
  readonly circuits: readonly Board[];
}

/**
 * The circuits grouped by what the lamp does: the wish first, then by ways
 * right, most first. Ties go by name (like OR, like AND, never, always, back
 * to front), then to bands with no name, in the order their first circuit
 * comes up.
 */
export function bands(level: Level): Band[] {
  const byKey = new Map<string, { pattern: Pattern; circuits: Board[]; first: number }>();
  allCircuits(level).forEach((board, i) => {
    const pattern = patternOf(level, board);
    const key = patternKey(pattern);
    const band = byKey.get(key);
    if (band) band.circuits.push(board);
    else byKey.set(key, { pattern, circuits: [board], first: i });
  });
  const list = [...byKey.entries()].map(([key, b]) => ({
    pattern: b.pattern,
    key,
    name: bandName(level, b.pattern),
    right: waysRight(level, b.pattern),
    circuits: b.circuits,
    first: b.first,
  }));
  const rank = (name: BandName | null) => (name ? NAME_ORDER.indexOf(name) : NAME_ORDER.length);
  list.sort((a, b) => {
    if ((a.name === 'wish') !== (b.name === 'wish')) return a.name === 'wish' ? -1 : 1;
    return b.right - a.right || rank(a.name) - rank(b.name) || a.first - b.first;
  });
  return list.map(({ pattern, key, name, right, circuits }) => ({ pattern, key, name, right, circuits }));
}

/** The circuits that light the lamp just as Mimi wishes. Every level has exactly one. */
export function rightCircuits(level: Level): Board[] {
  const wish = patternKey(level.wish);
  return allCircuits(level).filter((b) => patternKey(patternOf(level, b)) === wish);
}

const cache = new Map<number, Board>();

/** The one right circuit. */
export function rightCircuit(level: Level): Board {
  let board = cache.get(level.id);
  if (!board) {
    const found = rightCircuits(level);
    if (found.length !== 1) throw new Error(`Level ${level.id} has ${found.length} right circuits`);
    board = found[0];
    cache.set(level.id, board);
  }
  return board;
}

/** The fewest changes from the empty board: the right circuit's pieces. */
export function fewest(level: Level): number {
  return pieceCount(level, rightCircuit(level));
}

export function isRight(level: Level, board: Board): boolean {
  return complete(level, board) && boardKey(level, board) === boardKey(level, rightCircuit(level));
}
