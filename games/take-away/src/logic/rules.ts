/**
 * The rules of the take-away game, as data and pure functions. No drawing.
 *
 * A row of acorns lies on a log, with one special one at the far end (the
 * golden acorn, or on one level a prickly chestnut). The child and Beep take
 * turns taking one of the level's allowed counts from the front of the row.
 * On a golden level whoever takes the last one wins; on a prickly level
 * whoever takes the last one loses.
 *
 * The whole state of a game is how many acorns are left and whose turn it is.
 */

export type Player = 'you' | 'beep';

export interface Level {
  readonly id: number;
  /** Pile sizes: the first game, then the replays for more stars. */
  readonly piles: readonly number[];
  /** Allowed counts per turn, smallest first, e.g. [1, 2]. Must include 1, so every pile above 0 has a move. */
  readonly take: readonly number[];
  /** True: whoever takes the last one wins (golden acorn). False: whoever takes it loses (prickly chestnut). */
  readonly lastWins: boolean;
  /** Beep's minimax depth, in moves (its own and the child's). */
  readonly lookAhead: number | 'end';
  /** Whether the child always goes first, or chooses. */
  readonly first: 'you' | 'choose';
}

export interface Position {
  /** How many acorns are left, the special one included. */
  readonly pile: number;
  /** Whose turn it is. */
  readonly toMove: Player;
}

export const other = (player: Player): Player => (player === 'you' ? 'beep' : 'you');

/** The counts that can be taken from this pile: allowed by the level, at least one, never more than are left. */
export function legalTakes(level: Level, pile: number): number[] {
  return level.take.filter((count) => count >= 1 && count <= pile);
}

export function isLegal(level: Level, pile: number, count: number): boolean {
  return Number.isInteger(count) && legalTakes(level, pile).includes(count);
}

/** Takes `count` from the front. Throws for a take the rules don't allow, so a bug can't slip through quietly. */
export function applyTake(level: Level, position: Position, count: number): Position {
  if (isOver(position)) throw new Error('The game is already over.');
  if (!isLegal(level, position.pile, count)) {
    throw new Error(`Can't take ${count} from ${position.pile} (allowed: ${level.take.join(', ')}).`);
  }
  return { pile: position.pile - count, toMove: other(position.toMove) };
}

export function isOver(position: Position): boolean {
  return position.pile === 0;
}

/**
 * Who won a finished game. At 0 it is the turn of the player who did *not*
 * take the last one; on a golden level the other player won, on a prickly
 * level this one did.
 */
export function winner(level: Level, position: Position): Player | null {
  if (!isOver(position)) return null;
  const tookLast = other(position.toMove);
  return level.lastWins ? tookLast : position.toMove;
}

/**
 * Which piles are magic, from 0 to `upTo`: whoever has to move from a magic
 * pile loses if the other player never slips. Worked out backwards from the
 * end, the way the map explains it, not by searching:
 *
 * - 0 is magic on a golden level (the other player just took the golden
 *   acorn) and not on a prickly level (the other player just took the chestnut).
 * - Any other pile is magic exactly when every move from it leaves a pile
 *   that is not magic.
 */
export function magicPiles(level: Level, upTo: number): boolean[] {
  const magic: boolean[] = [level.lastWins];
  for (let pile = 1; pile <= upTo; pile += 1) {
    magic[pile] = legalTakes(level, pile).every((count) => !magic[pile - count]);
  }
  return magic;
}

export function isMagic(level: Level, pile: number): boolean {
  return magicPiles(level, pile)[pile];
}

/** The magic piles from 0 to `upTo`, as a list. */
export function magicList(level: Level, upTo: number): number[] {
  return magicPiles(level, upTo).flatMap((magic, pile) => (magic ? [pile] : []));
}

/** The take that leaves a magic pile, or null when there is none (the player to move is already losing). */
export function winningTake(level: Level, pile: number): number | null {
  const magic = magicPiles(level, pile);
  return legalTakes(level, pile).find((count) => magic[pile - count]) ?? null;
}

/** Who should go first from this pile: whoever doesn't have to move from a magic pile. */
export function bestFirst(level: Level, pile: number): Player {
  return isMagic(level, pile) ? 'beep' : 'you';
}
