/**
 * What the game map shows, worked out from the rules and the game record:
 * one stone per pile size with whether it is magic, the order the magic
 * stones are worked out in (from the end backwards), the hops of the game,
 * where it turned and the better move from there. Also which position the
 * adults' tree view opens on. Nothing here is typed in by hand.
 */
import { betterDecision, hops, positions, turningPoint, type Decision, type GameRecord, type Hop } from './record';
import { magicPiles, type Level } from './rules';
import { countLeaves, countNodes, searchTree, treeDepth } from './search';

export interface Stone {
  readonly pile: number;
  readonly magic: boolean;
}

export interface Turn {
  /** Index of the wrong decision in the record. */
  readonly index: number;
  /** The pile it was made from. */
  readonly from: number;
  readonly decision: Decision;
  readonly better: Decision | null;
}

export interface StoneMap {
  readonly start: number;
  /** From the start pile down to 0, the way the map reads left to right. */
  readonly stones: Stone[];
  /** The order the stones colour in: from 0 upwards, the order the magic ones are worked out. */
  readonly order: number[];
  readonly hops: Hop[];
  readonly turn: Turn | null;
}

export function buildStoneMap(record: GameRecord): StoneMap {
  const magic = magicPiles(record.level, record.start);
  const stones: Stone[] = [];
  for (let pile = record.start; pile >= 0; pile -= 1) stones.push({ pile, magic: magic[pile] });
  const index = turningPoint(record);
  let turn: Turn | null = null;
  if (index !== null) {
    const position = positions(record)[index];
    turn = {
      index,
      from: position?.pile ?? record.start,
      decision: record.decisions[index],
      better: betterDecision(record, index),
    };
  }
  return {
    start: record.start,
    stones,
    order: Array.from({ length: record.start + 1 }, (_, pile) => pile),
    hops: hops(record),
    turn,
  };
}

/** Which hand-written "how to find the magic stones" steps fit a level's rules. */
export type FindSteps = 'g12' | 'g123' | 'p12' | 'g134' | 'any';

export function findSteps(level: Level): FindSteps {
  const key = `${level.lastWins ? 'g' : 'p'}${level.take.join('')}`;
  return key === 'g12' || key === 'g123' || key === 'p12' || key === 'g134' ? key : 'any';
}

/** The most a tree drawing can hold and still be read. */
export const TREE_LIMIT = { nodes: 40, leaves: 13, depth: 6 };

/** Whether Beep's recorded search from `pile` fits on the screen. */
export function treeFits(level: Level, pile: number, lookAhead: number | 'end'): boolean {
  if (pile < 1) return false;
  const tree = searchTree(level, pile, lookAhead);
  return countNodes(tree) <= TREE_LIMIT.nodes && countLeaves(tree) <= TREE_LIMIT.leaves && treeDepth(tree) <= TREE_LIMIT.depth;
}

/**
 * Where the tree view opens: the biggest position from the game where it was
 * Beep's turn whose tree still fits; failing that, the biggest pile up to the
 * start that fits.
 */
export function defaultTreePile(record: GameRecord, lookAhead: number | 'end' = record.level.lookAhead): number {
  const level = record.level;
  const beepTurns = positions(record)
    .filter((position) => position !== null && position.toMove === 'beep' && position.pile > 0)
    .map((position) => position!.pile)
    .sort((a, b) => b - a);
  const fromGame = beepTurns.find((pile) => treeFits(level, pile, lookAhead));
  if (fromGame !== undefined) return fromGame;
  for (let pile = record.start; pile >= 1; pile -= 1) if (treeFits(level, pile, lookAhead)) return pile;
  return 1;
}
