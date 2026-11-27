/**
 * One game as a list of decisions, and what can be read from it: where the
 * game stands, which of the child's decisions were wrong, and where it turned.
 *
 * A decision is either the who-goes-first choice (on levels that ask) or a
 * take by one of the players. Going back is cutting the list.
 */
import {
  applyTake,
  bestFirst,
  isMagic,
  isOver,
  winningTake,
  type Level,
  type Player,
  type Position,
} from './rules';

export type Decision =
  | { readonly kind: 'choice'; readonly first: Player }
  | { readonly kind: 'take'; readonly who: Player; readonly count: number };

export interface GameRecord {
  readonly level: Level;
  /** How many acorns the game started with. */
  readonly start: number;
  readonly decisions: readonly Decision[];
}

export function newRecord(level: Level, start: number): GameRecord {
  return { level, start, decisions: [] };
}

export function withDecision(record: GameRecord, decision: Decision): GameRecord {
  return { ...record, decisions: [...record.decisions, decision] };
}

/** The record as it was before decision `index` was made. */
export function before(record: GameRecord, index: number): GameRecord {
  return { ...record, decisions: record.decisions.slice(0, Math.max(0, index)) };
}

/** True while the level still wants the child to say who goes first. */
export function awaitingChoice(record: GameRecord): boolean {
  return record.level.first === 'choose' && record.decisions.length === 0;
}

/**
 * The position just before each decision, then the one after the last. The
 * choice itself doesn't change the pile, only whose turn it is.
 */
export function positions(record: GameRecord): (Position | null)[] {
  const { level } = record;
  let position: Position | null = level.first === 'you' ? { pile: record.start, toMove: 'you' } : null;
  const list: (Position | null)[] = [position];
  for (const decision of record.decisions) {
    if (decision.kind === 'choice') {
      position = { pile: record.start, toMove: decision.first };
    } else {
      if (!position) throw new Error('A take came before anyone was chosen to go first.');
      if (position.toMove !== decision.who) throw new Error(`It is not ${decision.who}'s turn.`);
      position = applyTake(level, position, decision.count);
    }
    list.push(position);
  }
  return list;
}

/** Where the game stands now; null while waiting for the who-goes-first choice. */
export function current(record: GameRecord): Position | null {
  const list = positions(record);
  return list[list.length - 1];
}

export function isFinished(record: GameRecord): boolean {
  const position = current(record);
  return position !== null && isOver(position);
}

/** Choosing to go first from a magic pile, or second from one that isn't. */
export function isWrongChoice(level: Level, start: number, first: Player): boolean {
  return first !== bestFirst(level, start);
}

/** A take is wrong when the child had a winning move (one that leaves a magic pile) and took one that doesn't. */
export function isWrongTake(level: Level, pile: number, count: number): boolean {
  return winningTake(level, pile) !== null && !isMagic(level, pile - count);
}

/** Whether the child's decision at `index` was a wrong one. Beep's takes are never "wrong" here. */
export function isWrongDecision(record: GameRecord, index: number): boolean {
  const decision = record.decisions[index];
  if (!decision) return false;
  if (decision.kind === 'choice') return isWrongChoice(record.level, record.start, decision.first);
  if (decision.who !== 'you') return false;
  const position = positions(record)[index];
  return position !== null && isWrongTake(record.level, position.pile, decision.count);
}

/** Where it turned: the index of the child's last wrong decision in this game, or null. */
export function turningPoint(record: GameRecord): number | null {
  for (let index = record.decisions.length - 1; index >= 0; index -= 1) {
    if (isWrongDecision(record, index)) return index;
  }
  return null;
}

/**
 * The wrong decision that Beep may yet notice: the child's latest wrong one,
 * as long as the child hasn't been handed a winning position since (which
 * happens only when a short-sighted Beep slips). Null when there is none.
 */
export function pendingWrong(record: GameRecord): number | null {
  const turn = turningPoint(record);
  if (turn === null) return null;
  const list = positions(record);
  for (let index = turn + 1; index < list.length; index += 1) {
    const position = list[index];
    if (position && position.toMove === 'you' && position.pile > 0 && !isMagic(record.level, position.pile)) return null;
  }
  return turn;
}

/** The better decision at a wrong one: the winning take, or the other choice of who goes first. */
export function betterDecision(record: GameRecord, index: number): Decision | null {
  const decision = record.decisions[index];
  if (!decision) return null;
  if (decision.kind === 'choice') return { kind: 'choice', first: bestFirst(record.level, record.start) };
  const position = positions(record)[index];
  if (!position) return null;
  const count = winningTake(record.level, position.pile);
  return count === null ? null : { kind: 'take', who: 'you', count };
}

/** A hop on the map: one take, from one stone to another. */
export interface Hop {
  readonly index: number;
  readonly who: Player;
  readonly from: number;
  readonly to: number;
}

export function hops(record: GameRecord): Hop[] {
  const list = positions(record);
  const result: Hop[] = [];
  record.decisions.forEach((decision, index) => {
    if (decision.kind !== 'take') return;
    const from = list[index]!.pile;
    result.push({ index, who: decision.who, from, to: from - decision.count });
  });
  return result;
}

/**
 * Undo: the record as it was at the child's previous decision, taking back the
 * child's last take and Beep's reply to it. Returns null when there is
 * nothing of the child's to take back.
 */
export function undone(record: GameRecord): GameRecord | null {
  for (let index = record.decisions.length - 1; index >= 0; index -= 1) {
    const decision = record.decisions[index];
    if (decision.kind === 'choice' || decision.who === 'you') return before(record, index);
  }
  return null;
}
