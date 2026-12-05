import { describe, expect, test } from 'vitest';
import { allBoards, isRight, rightCircuit } from '../src/logic/circuits';
import { firstAsk, secondAsk } from '../src/logic/hints';
import { setPiece, startPlay } from '../src/logic/play';
import { boardKey, emptyBoard, fits, spotById } from '../src/logic/rules';
import { starsFor } from '../src/logic/result';
import { L1, L3, L4, LEVELS, board, playChanges } from './helpers';

describe('the first ask', () => {
  test('fill for an incomplete board', () => {
    expect(firstAsk(L4, board(L4, 'OR - - -')).kind).toBe('fill');
    expect(firstAsk(L1, emptyBoard(L1))).toEqual({ kind: 'fill', fix: { spot: 's1', piece: 'AND' } });
  });

  test('the first wrong way for a wrong circuit', () => {
    expect(firstAsk(L4, board(L4, 'OR OR - OR'))).toEqual({ kind: 'way', way: 2, fix: { spot: 's2', piece: 'AND' } });
    expect(firstAsk(L1, board(L1, 'OR'))).toMatchObject({ kind: 'way', way: 1 });
  });

  test('ok for the right one', () => {
    for (const level of LEVELS) expect(firstAsk(level, rightCircuit(level))).toEqual({ kind: 'ok' });
  });
});

describe('the second ask', () => {
  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: from every board, it leads to the right circuit, one change per hint', (_, level) => {
    const right = rightCircuit(level);
    for (const start of allBoards(level)) {
      const differ = level.spots.filter((s) => (start[s.id] ?? null) !== (right[s.id] ?? null)).length;
      let b = start;
      let hints = 0;
      for (let fix = secondAsk(level, b); fix; fix = secondAsk(level, b)) {
        // Each hint changes one spot to what the right circuit has, and the piece fits it.
        expect(fix.piece).toBe(right[fix.spot] ?? null);
        if (fix.piece) expect(fits(spotById(level, fix.spot), fix.piece)).toBe(true);
        b = { ...b, [fix.spot]: fix.piece };
        hints += 1;
        expect(hints).toBeLessThanOrEqual(level.spots.length);
      }
      expect(isRight(level, b), boardKey(level, start)).toBe(true);
      expect(hints).toBe(differ);
    }
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: from the empty board, the fewest changes and 3 stars', (_, level) => {
    let p = startPlay(level);
    for (let fix = secondAsk(level, p.board); fix; fix = secondAsk(level, p.board)) p = setPiece(p, fix.spot, fix.piece);
    expect(starsFor(level, p.changes.length)).toBe(3);
  });

  test('level 3: a NOT on the cot’s wire is taken out', () => {
    expect(secondAsk(L3, board(L3, 'NOT NOT AND'))).toEqual({ spot: 'r2', piece: null });
  });

  test('level 4: OR OR – OR gets AND in the bottom-right spot first', () => {
    expect(secondAsk(L4, board(L4, 'OR OR - OR'))).toEqual({ spot: 's2', piece: 'AND' });
  });

  test('level 4: from a wrong circuit, following the hints reaches it', () => {
    let p = playChanges(L4, ['s1 OR', 's2 OR', 's4 OR']);
    const fixes: string[] = [];
    for (let fix = secondAsk(L4, p.board); fix; fix = secondAsk(L4, p.board)) {
      fixes.push(`${fix.spot} ${fix.piece ?? '-'}`);
      p = setPiece(p, fix.spot, fix.piece);
    }
    expect(fixes).toEqual(['s2 AND', 's3 NOT', 's4 AND']);
  });
});
