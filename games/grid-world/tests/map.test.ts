import { describe, expect, test } from 'vitest';
import { defaultSquare, mapAt, startGoesLong, sumFor } from '../src/logic/map';
import { key } from '../src/logic/rules';
import { solve } from '../src/logic/solver';
import { L2, L3, L4, signsOf } from './helpers';

describe('the map', () => {
  test('round 0 knows only the fish and the water, with no arrows', () => {
    const map = mapAt(L2, new Map(), 0);
    const at = (k: string) => map.squares.find((s) => key(s.sq) === k)!;
    expect(at('4,2').value).toBe(100);
    expect(at('0,3').value).toBe(-100);
    expect(at('0,2').value).toBe(0);
    expect(map.squares.every((s) => s.arrow === null)).toBe(true);
    expect(map.done).toBe(false);
  });

  test('the settled round shows the long-way squares', () => {
    const map = mapAt(L2, new Map(), 18);
    expect(map.done).toBe(true);
    expect(map.squares.filter((s) => s.longWay).map((s) => key(s.sq))).toEqual(['0,1', '0,2', '1,2']);
    expect(mapAt(L2, new Map(), 17).squares.some((s) => s.longWay)).toBe(false);
    expect(startGoesLong(L2)).toBe(true);
  });

  test('the default sum square is the lowest long-way square: (1,2)', () => {
    expect(defaultSquare(L2)).toEqual([1, 2]);
    expect(defaultSquare(L3)).toEqual([1, 2]);
    expect(defaultSquare(L4)).toEqual([1, 2]);
  });

  test('level 2’s sum on (1,2): 8/10 × 56 + 1/10 × 34 (bump, stays) + 1/10 × −100 − 4 = 34', () => {
    const sum = sumFor(L2, [1, 2], solve(L2).settle);
    expect(sum.kind).toBe('sum');
    if (sum.kind !== 'sum') return;
    expect(sum.dir).toBe('left');
    expect(sum.rows.map((r) => [r.outcome.tenths, r.outcome.dir, r.value, r.label])).toEqual([
      [8, 'left', 56, null],
      [1, 'down', -100, 'water'],
      [1, 'up', 34, 'stays'],
    ]);
    expect(sum.step).toBe(4);
    expect(sum.total).toBe(34);
  });

  test('notes for round 0, rocks, the fish and the water', () => {
    expect(sumFor(L2, [1, 2], 0)).toEqual({ kind: 'note', note: 'round0' });
    expect(sumFor(L2, [1, 1], 5)).toEqual({ kind: 'note', note: 'rock' });
    expect(sumFor(L2, [4, 2], 5)).toEqual({ kind: 'note', note: 'fish' });
    expect(sumFor(L2, [0, 3], 5)).toEqual({ kind: 'note', note: 'water' });
  });

  test('the short way’s circles: (0,1), (0,2), (1,2) not best; (2,2), (3,2) best; nothing on squares chicks can’t reach', () => {
    const map = mapAt(L2, signsOf(L2.shortWay), 18);
    const mine = Object.fromEntries(map.squares.filter((s) => s.mine).map((s) => [key(s.sq), s.mine!.kind]));
    expect(mine).toEqual({ '0,1': 'not', '0,2': 'not', '1,2': 'not', '2,2': 'best', '3,2': 'best' });
  });

  test('a grey "?" where chicks can reach a square with no signpost', () => {
    const rowOnly = signsOf({ '0,2': 'right', '1,2': 'right', '2,2': 'right', '3,2': 'right' });
    const map = mapAt(L2, rowOnly, 18);
    expect(map.squares.find((s) => key(s.sq) === '0,1')!.mine).toEqual({ kind: 'missing' });
    expect(map.squares.find((s) => key(s.sq) === '0,0')!.mine).toBeNull();
  });
});
