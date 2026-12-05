/**
 * The rules: what each piece does, which spot it fits, the ways the inputs can
 * be set (in wish-card order), and what power reaches every spot and lamp.
 */
import type { Board, Level, Piece, Signal, Spot, SpotId, Way } from './types';

/** What a square piece does with its two wires. */
export function gate(piece: Piece, a: boolean, b: boolean): boolean {
  switch (piece) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'XOR':
      return a !== b;
    default:
      // NOT never sits in a square spot.
      return false;
  }
}

/** NOT has one wire coming in, so it fits a round spot; AND, OR and XOR have two, so they fit a square one. */
export function fits(spot: Spot, piece: Piece): boolean {
  return piece === 'NOT' ? spot.shape === 'round' : spot.shape === 'square';
}

export function spotById(level: Level, id: SpotId): Spot {
  const spot = level.spots.find((s) => s.id === id);
  if (!spot) throw new Error(`No spot ${id} on level ${level.id}`);
  return spot;
}

export function emptyBoard(level: Level): Board {
  return Object.fromEntries(level.spots.map((s) => [s.id, null]));
}

/** Every square spot has a piece. (A round spot may stay empty: its wire passes straight through.) */
export function complete(level: Level, board: Board): boolean {
  return level.spots.every((s) => s.shape === 'round' || !!board[s.id]);
}

export function pieceCount(level: Level, board: Board): number {
  return level.spots.filter((s) => !!board[s.id]).length;
}

/** "OR AND - AND": each spot's piece in spot order, "-" for empty. */
export function boardKey(level: Level, board: Board): string {
  return level.spots.map((s) => board[s.id] ?? '-').join(' ');
}

export function boardFromKey(level: Level, key: string): Board {
  const parts = key.split(' ');
  return Object.fromEntries(level.spots.map((s, i) => [s.id, parts[i] === '-' || !parts[i] ? null : (parts[i] as Piece)]));
}

/**
 * Every way the inputs can be set, in the wish card's order: each way differs
 * from the next by one input (Gray order), with the first input flipping first.
 * Two inputs: 00, 10, 11, 01. Three: 000, 100, 110, 010, 011, 111, 101, 001.
 */
export function ways(level: Level): Way[] {
  const n = level.inputs.length;
  const out: Way[] = [];
  for (let i = 0; i < 2 ** n; i += 1) {
    const gray = i ^ (i >> 1);
    out.push(level.inputs.map((_, k) => ((gray >> k) & 1) === 1));
  }
  return out;
}

export function wayIndex(level: Level, way: Way): number {
  return ways(level).findIndex((w) => w.every((v, k) => v === way[k]));
}

export interface Power {
  /** Every input's and every spot's signal, by id. */
  readonly at: Readonly<Record<string, Signal>>;
  /** Each lamp, in the level's order. */
  readonly lamps: readonly Signal[];
}

/** What power reaches every spot and lamp with the inputs set this way. */
export function evaluate(level: Level, board: Board, way: Way): Power {
  const at: Record<string, Signal> = {};
  level.inputs.forEach((input, k) => (at[input.id] = !!way[k]));
  for (const spot of level.spots) {
    const ins = spot.from.map((id) => at[id] ?? null);
    const piece = board[spot.id] ?? null;
    if (spot.shape === 'round') {
      const x = ins[0];
      at[spot.id] = x === null ? null : piece === 'NOT' ? !x : x;
    } else {
      at[spot.id] = !piece || ins.some((x) => x === null) ? null : gate(piece, !!ins[0], !!ins[1]);
    }
  }
  return { at, lamps: level.lamps.map((lamp) => at[lamp.from] ?? null) };
}

/** The lamps' answers for one way, or null while the board is incomplete. */
export function lampsFor(level: Level, board: Board, way: Way): boolean[] | null {
  if (!complete(level, board)) return null;
  return evaluate(level, board, way).lamps.map((v) => !!v);
}

export function sameLamps(a: readonly boolean[], b: readonly boolean[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Level 5's lamps as a number: each lit lamp adds its worth. */
export function lampNumber(level: Level, lamps: readonly boolean[]): number {
  return level.lamps.reduce((sum, lamp, i) => sum + (lamps[i] ? (lamp.worth ?? 1) : 0), 0);
}

export function inputIndex(level: Level, id: string): number {
  return level.inputs.findIndex((input) => input.id === id);
}
