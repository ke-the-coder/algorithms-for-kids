/**
 * The rules of a river-crossing puzzle, with nothing about how it is drawn.
 *
 * A level is plain data: who has to cross, who can row, how many fit in the
 * boat, and who can't be left with whom. Nothing in here knows about wolves,
 * sheep or cabbages, so a re-skin or a harder variant is a new `Level`.
 */

export type Bank = 'left' | 'right';
export type ItemId = string;

/** "The threat can't be left with the victim." */
export interface Conflict {
  readonly threat: ItemId;
  readonly victim: ItemId;
}

export interface Level {
  readonly id: string;
  /** Everyone and everything that has to cross, in a fixed order. */
  readonly items: readonly ItemId[];
  /** The boat only moves with one of these aboard. */
  readonly pilots: readonly ItemId[];
  /** How many fit in the boat at once, the pilot included. */
  readonly boatSeats: number;
  /** Pairs that can't share a bank... */
  readonly conflicts: readonly Conflict[];
  /** ...unless one of these is on that bank with them. */
  readonly guardians: readonly ItemId[];
  readonly startBank: Bank;
  readonly goalBank: Bank;
}

export interface State {
  /** The bank the boat is moored at. */
  readonly boat: Bank;
  /** The bank each item is on. */
  readonly where: Readonly<Record<ItemId, Bank>>;
}

/** One crossing: everyone riding in the boat, the pilot included. */
export interface Move {
  readonly riders: readonly ItemId[];
}

/** A pair left together on a bank with no guardian. */
export interface Trouble {
  readonly bank: Bank;
  readonly threat: ItemId;
  readonly victim: ItemId;
}

export type MoveError =
  | 'empty-boat'
  | 'unknown-item'
  | 'duplicate-rider'
  | 'too-many'
  | 'no-pilot'
  | 'wrong-bank';

export function otherBank(bank: Bank): Bank {
  return bank === 'left' ? 'right' : 'left';
}

export function initialState(level: Level): State {
  const where: Record<ItemId, Bank> = {};
  for (const item of level.items) where[item] = level.startBank;
  return { boat: level.startBank, where };
}

/** Builds a state from the list of items on the left bank. Handy for tests and layouts. */
export function stateFrom(level: Level, boat: Bank, onLeft: readonly ItemId[]): State {
  const where: Record<ItemId, Bank> = {};
  for (const item of level.items) where[item] = onLeft.includes(item) ? 'left' : 'right';
  return { boat, where };
}

/** A short, stable name for a state, e.g. "L:LLRL" (boat, then each item in level order). */
export function stateKey(level: Level, state: State): string {
  const letter = (bank: Bank) => (bank === 'left' ? 'L' : 'R');
  return `${letter(state.boat)}:${level.items.map((item) => letter(state.where[item])).join('')}`;
}

export function itemsOn(level: Level, state: State, bank: Bank): ItemId[] {
  return level.items.filter((item) => state.where[item] === bank);
}

/** Riders in level order, so the same crossing always has the same name. */
export function makeMove(level: Level, riders: readonly ItemId[]): Move {
  return { riders: level.items.filter((item) => riders.includes(item)) };
}

export function moveKey(move: Move): string {
  return [...move.riders].sort().join('+');
}

/** Why a move isn't allowed, or `null` if it is. */
export function checkMove(level: Level, state: State, move: Move): MoveError | null {
  const riders = move.riders;
  if (riders.length === 0) return 'empty-boat';
  if (riders.some((rider) => !level.items.includes(rider))) return 'unknown-item';
  if (new Set(riders).size !== riders.length) return 'duplicate-rider';
  if (riders.length > level.boatSeats) return 'too-many';
  if (!riders.some((rider) => level.pilots.includes(rider))) return 'no-pilot';
  if (riders.some((rider) => state.where[rider] !== state.boat)) return 'wrong-bank';
  return null;
}

export function isLegalMove(level: Level, state: State, move: Move): boolean {
  return checkMove(level, state, move) === null;
}

/**
 * Every crossing the boat could make from here. A move that leaves a bad pair
 * behind is still listed: the boat can physically make it, and the game wants
 * to show what happens. Use `isSafe` on the result to tell them apart.
 */
export function legalMoves(level: Level, state: State): Move[] {
  const here = itemsOn(level, state, state.boat);
  const moves: Move[] = [];
  const pick = (from: number, chosen: ItemId[]) => {
    if (chosen.length > 0) {
      const move = { riders: [...chosen] };
      if (isLegalMove(level, state, move)) moves.push(move);
    }
    if (chosen.length === level.boatSeats) return;
    for (let index = from; index < here.length; index += 1) {
      chosen.push(here[index]);
      pick(index + 1, chosen);
      chosen.pop();
    }
  };
  pick(0, []);
  return moves;
}

/** The state after a crossing. Throws if the move isn't allowed. */
export function applyMove(level: Level, state: State, move: Move): State {
  const error = checkMove(level, state, move);
  if (error) throw new Error(`Illegal move (${error}): ${move.riders.join(', ') || 'nobody'}`);
  const destination = otherBank(state.boat);
  const where = { ...state.where };
  for (const rider of move.riders) where[rider] = destination;
  return { boat: destination, where };
}

/** Every pair that has been left together without a guardian, start bank first. */
export function findTrouble(level: Level, state: State): Trouble[] {
  const trouble: Trouble[] = [];
  for (const bank of [level.startBank, otherBank(level.startBank)]) {
    const here = itemsOn(level, state, bank);
    if (here.some((item) => level.guardians.includes(item))) continue;
    for (const { threat, victim } of level.conflicts) {
      if (here.includes(threat) && here.includes(victim)) trouble.push({ bank, threat, victim });
    }
  }
  return trouble;
}

export function isSafe(level: Level, state: State): boolean {
  return findTrouble(level, state).length === 0;
}

export function isWon(level: Level, state: State): boolean {
  return level.items.every((item) => state.where[item] === level.goalBank);
}
