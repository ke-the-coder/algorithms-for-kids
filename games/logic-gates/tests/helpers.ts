import { patternOf, waysRight } from '../src/logic/circuits';
import { levelById, LEVELS } from '../src/logic/levels';
import { setPiece, startPlay, type Play } from '../src/logic/play';
import { boardFromKey } from '../src/logic/rules';
import type { Board, Level, Piece } from '../src/logic/types';

export const L1 = levelById(1);
export const L2 = levelById(2);
export const L3 = levelById(3);
export const L4 = levelById(4);
export const L5 = levelById(5);
export { LEVELS };

/** A board written in spot order, "-" for empty: "OR AND - AND". */
export const board = (level: Level, key: string): Board => boardFromKey(level, key);

export const right = (level: Level, key: string): number => waysRight(level, patternOf(level, board(level, key)));

/** Plays a list of changes, written "s1 OR", "s3 -". */
export function playChanges(level: Level, changes: readonly string[], from: Play = startPlay(level)): Play {
  return changes.reduce((play, change) => {
    const [spot, piece] = change.split(' ');
    return setPiece(play, spot, piece === '-' ? null : (piece as Piece));
  }, from);
}

/** Ways written as in the brief ("10" = first input on, second off). */
export const way = (text: string): boolean[] => [...text].map((ch) => ch === '1');
