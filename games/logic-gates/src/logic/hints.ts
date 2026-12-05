/**
 * Hints come from the level's one right circuit, so they are right wherever
 * the child is. The first ask is a question (fill the spots, look at the
 * first wrong way, or "it might work"); the second names one piece for one
 * spot: the first spot, in the level's hint order, that differs from the
 * right circuit.
 */
import { patternOf, rightCircuit, rightWays } from './circuits';
import { complete } from './rules';
import type { Board, Fix, Hint, Level } from './types';

export function secondAsk(level: Level, board: Board): Fix | null {
  const right = rightCircuit(level);
  for (const spot of level.hintOrder) {
    const want = right[spot] ?? null;
    if ((board[spot] ?? null) !== want) return { spot, piece: want };
  }
  return null;
}

/** The first wrong way in card order, or -1. Only for a complete board. */
export function firstWrongWay(level: Level, board: Board): number {
  return rightWays(level, patternOf(level, board)).indexOf(false);
}

export function firstAsk(level: Level, board: Board): Hint {
  const fix = secondAsk(level, board);
  if (!complete(level, board)) return { kind: 'fill', fix: fix as Fix };
  const way = firstWrongWay(level, board);
  if (way < 0 || !fix) return { kind: 'ok' };
  return { kind: 'way', way, fix };
}
