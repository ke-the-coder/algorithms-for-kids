/**
 * The game so far: the board (the list of changes, replayed from empty, which
 * makes Undo trivial), the switches, which ways have been checked on the
 * circuit now on the board, and every circuit the board has passed through.
 *
 * Checking: whenever the circuit is complete, the way the switches show is
 * checked. Any change to the board clears every check. It works when every way
 * has been checked on the current circuit and every one matched.
 */
import { patternOf, rightWays } from './circuits';
import { boardKey, complete, emptyBoard, evaluate, lampsFor, wayIndex, ways, type Power } from './rules';
import type { Board, Change, Level, Piece, SpotId, Way } from './types';

export interface Play {
  readonly level: Level;
  readonly changes: readonly Change[];
  readonly board: Board;
  readonly switches: Way;
  /** Per way: checked on the circuit now on the board. */
  readonly checked: readonly boolean[];
  /** The circuit the checks belong to; null while the board is incomplete. */
  readonly circuit: string | null;
  /** Every complete circuit the board has passed through, once each, Undo or not. */
  readonly tries: readonly string[];
}

export function startPlay(level: Level): Play {
  return {
    level,
    changes: [],
    board: emptyBoard(level),
    switches: level.inputs.map(() => false),
    checked: ways(level).map(() => false),
    circuit: null,
    tries: [],
  };
}

/** Brings the checks up to date after anything changed: the mock's liveCheck. */
function settle(play: Play): Play {
  const { level, board } = play;
  if (!complete(level, board)) return { ...play, circuit: null, checked: play.checked.map(() => false) };
  const key = boardKey(level, board);
  let { checked, tries } = play;
  if (key !== play.circuit) {
    checked = checked.map(() => false);
    if (!tries.includes(key)) tries = [...tries, key];
  }
  const now = wayIndex(level, play.switches);
  checked = checked.map((v, i) => v || i === now);
  return { ...play, circuit: key, checked, tries };
}

function replay(level: Level, changes: readonly Change[]): Board {
  const board: Record<SpotId, Piece | null> = { ...emptyBoard(level) };
  for (const change of changes) board[change.spot] = change.to;
  return board;
}

/** Puts a piece in a spot (swapping any piece there), or takes one out with null. One change; none if nothing would change. */
export function setPiece(play: Play, spot: SpotId, piece: Piece | null): Play {
  const from = play.board[spot] ?? null;
  if (from === piece) return play;
  const changes = [...play.changes, { spot, from, to: piece }];
  return settle({ ...play, changes, board: replay(play.level, changes) });
}

export function undo(play: Play): Play {
  if (!play.changes.length) return play;
  const changes = play.changes.slice(0, -1);
  return settle({ ...play, changes, board: replay(play.level, changes) });
}

/** Flips one input. Never counted. */
export function flip(play: Play, input: number): Play {
  return settle({ ...play, switches: play.switches.map((v, k) => (k === input ? !v : v)) });
}

/** Sets every switch to one way (a wish-card row, or a step of Try every way). */
export function showWay(play: Play, way: number): Play {
  const w = ways(play.level)[way];
  return w ? settle({ ...play, switches: [...w] }) : play;
}

export function wayNow(play: Play): number {
  return wayIndex(play.level, play.switches);
}

export function powerNow(play: Play): Power {
  return evaluate(play.level, play.board, play.switches);
}

/** The lamps now, or null while the board is incomplete. */
export function lampsNow(play: Play): boolean[] | null {
  return lampsFor(play.level, play.board, play.switches);
}

/** Whether the lamps do what Mimi wishes for the way the switches show; null while the board is incomplete. */
export function rightNow(play: Play): boolean | null {
  const lamps = lampsNow(play);
  if (!lamps) return null;
  const want = play.level.wish[wayNow(play)];
  return want.every((v, k) => v === lamps[k]);
}

export function isComplete(play: Play): boolean {
  return complete(play.level, play.board);
}

/** Every way checked on the current circuit, and every one right. */
export function works(play: Play): boolean {
  if (!play.circuit) return false;
  const right = rightWays(play.level, patternOf(play.level, play.board));
  return play.checked.every(Boolean) && right.every(Boolean);
}

export function count(play: Play): number {
  return play.changes.length;
}

export interface TryRun {
  /** Every way, in card order. */
  readonly visits: readonly number[];
  readonly wrong: readonly number[];
  /** Where the switches go back to: the first wrong way, or the level's happy way. */
  readonly end: number;
}

/** Try every way: the ways to visit and where it stops. Null while the board is incomplete. */
export function tryEveryWay(play: Play): TryRun | null {
  if (!isComplete(play)) return null;
  const right = rightWays(play.level, patternOf(play.level, play.board));
  const wrong = right.flatMap((ok, i) => (ok ? [] : [i]));
  return { visits: right.map((_, i) => i), wrong, end: wrong.length ? wrong[0] : play.level.happyWay };
}
