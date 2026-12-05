import { describe, expect, test } from 'vitest';
import { allBoards, allCircuits, bands, fewest, patternKey, patternOf, rightCircuit, rightCircuits } from '../src/logic/circuits';
import { boardKey } from '../src/logic/rules';
import type { Level } from '../src/logic/types';
import { L1, L2, L3, L4, L5, LEVELS, right } from './helpers';

const keys = (level: Level, boards: readonly Parameters<typeof boardKey>[1][]) => boards.map((b) => boardKey(level, b));

describe('the numbers', () => {
  test('boards, circuits and different lamps', () => {
    expect(LEVELS.map((l) => allBoards(l).length)).toEqual([3, 9, 12, 54, 16]);
    expect(LEVELS.map((l) => allCircuits(l).length)).toEqual([2, 4, 8, 16, 9]);
    expect(LEVELS.map((l) => new Set(allCircuits(l).map((b) => patternKey(patternOf(l, b)))).size)).toEqual([2, 4, 8, 6, 9]);
  });

  test('exactly one right circuit each, and the fewest', () => {
    for (const level of LEVELS) expect(rightCircuits(level)).toHaveLength(1);
    expect(LEVELS.map((l) => boardKey(l, rightCircuit(l)))).toEqual(['AND', 'OR OR', 'NOT - AND', 'OR AND NOT AND', 'AND XOR']);
    expect(LEVELS.map(fewest)).toEqual([1, 2, 2, 4, 2]);
  });
});

describe('how right every circuit is', () => {
  const table = (level: Level) => Object.fromEntries(allCircuits(level).map((b) => [boardKey(level, b), right(level, boardKey(level, b))]));

  test('level 1', () => {
    expect(table(L1)).toEqual({ AND: 4, OR: 2 });
  });

  test('level 2', () => {
    expect(table(L2)).toEqual({ 'OR OR': 8, 'AND OR': 6, 'OR AND': 4, 'AND AND': 2 });
  });

  test('level 3', () => {
    expect(table(L3)).toEqual({
      'NOT - AND': 4,
      '- - AND': 2,
      '- - OR': 2,
      '- NOT AND': 2,
      'NOT - OR': 2,
      'NOT NOT AND': 2,
      'NOT NOT OR': 2,
      '- NOT OR': 0,
    });
  });

  test('level 4', () => {
    const t = table(L4);
    expect(t['OR AND NOT AND']).toBe(4);
    for (const k of ['AND OR - OR', 'OR AND - OR', 'OR OR - AND', 'OR OR - OR']) expect(t[k], k).toBe(3);
    for (const k of ['AND AND NOT AND', 'AND OR NOT AND', 'OR OR NOT AND', 'AND AND NOT OR', 'OR AND NOT OR', 'OR OR NOT OR']) expect(t[k], k).toBe(2);
    for (const k of ['AND AND - AND', 'AND AND - OR', 'AND OR - AND', 'OR AND - AND']) expect(t[k], k).toBe(1);
    expect(t['AND OR NOT OR']).toBe(0);
  });

  test('level 5', () => {
    const t = table(L5);
    expect(t['AND XOR']).toBe(4);
    expect(t['AND OR']).toBe(3);
    expect(t['OR XOR']).toBe(2);
    const rest = Object.entries(t).filter(([k]) => !['AND XOR', 'AND OR', 'OR XOR'].includes(k));
    expect(rest).toHaveLength(6);
    for (const [k, n] of rest) expect(n, k).toBe(1);
  });
});

describe('the bands', () => {
  test('level 4: six bands, named, in order of ways right', () => {
    const b = bands(L4);
    expect(b.map((x) => x.name)).toEqual(['wish', 'or', 'off', 'on', 'and', 'opp']);
    expect(b.map((x) => x.circuits.length)).toEqual([1, 4, 3, 3, 4, 1]);
    expect(b.map((x) => x.right)).toEqual([4, 3, 2, 2, 1, 0]);
    expect(keys(L4, b[1].circuits)).toEqual(['AND OR - OR', 'OR AND - OR', 'OR OR - AND', 'OR OR - OR']);
    expect(keys(L4, b[2].circuits)).toEqual(['AND AND NOT AND', 'AND OR NOT AND', 'OR OR NOT AND']);
    expect(keys(L4, b[3].circuits)).toEqual(['AND AND NOT OR', 'OR AND NOT OR', 'OR OR NOT OR']);
    expect(keys(L4, b[4].circuits)).toEqual(['AND AND - AND', 'AND AND - OR', 'AND OR - AND', 'OR AND - AND']);
    expect(keys(L4, b[5].circuits)).toEqual(['AND OR NOT OR']);
  });

  const nameOf = (level: Level, key: string) => bands(level).find((b) => keys(level, b.circuits).includes(key))?.name;

  test('level 1: AND is the wish, OR is like OR', () => {
    expect(nameOf(L1, 'AND')).toBe('wish');
    expect(nameOf(L1, 'OR')).toBe('or');
  });

  test('level 2: AND AND is like AND (if all); the other two wrong bands have no name', () => {
    expect(nameOf(L2, 'OR OR')).toBe('wish');
    expect(nameOf(L2, 'AND AND')).toBe('and');
    expect(nameOf(L2, 'AND OR')).toBeNull();
    expect(nameOf(L2, 'OR AND')).toBeNull();
    expect(bands(L2).map((b) => b.right)).toEqual([8, 6, 4, 2]);
  });

  test('level 3: like AND, like OR, and back to front', () => {
    expect(bands(L3)).toHaveLength(8);
    expect(nameOf(L3, '- - AND')).toBe('and');
    expect(nameOf(L3, '- - OR')).toBe('or');
    expect(nameOf(L3, '- NOT OR')).toBe('opp');
    expect(bands(L3)[0].name).toBe('wish');
    expect(bands(L3)[7].name).toBe('opp');
  });

  test('level 5: nine bands, the wish first', () => {
    expect(bands(L5)).toHaveLength(9);
    expect(bands(L5)[0].name).toBe('wish');
  });
});
