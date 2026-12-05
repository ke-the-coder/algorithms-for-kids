import { describe, expect, test } from 'vitest';
import { addSteps, canAdd, mapBands, mapGrid, tryNote, wishCounts } from '../src/logic/map';
import { L1, L3, L4, L5, LEVELS, playChanges } from './helpers';

describe('the map', () => {
  const tab5 = playChanges(L4, ['s1 OR', 's2 OR', 's4 OR', 's2 AND', 's3 NOT', 's4 AND']).tries;

  test('level 4 after tab 5: the bands, their circuits and the tries’ badges', () => {
    const bands = mapBands(L4, tab5);
    expect(bands.map((b) => b.chips.length)).toEqual([1, 4, 3, 3, 4, 1]);
    const badges = bands.map((b) => b.chips.flatMap((c) => (c.tryNo ? [`${c.key}#${c.tryNo}`] : [])));
    expect(badges).toEqual([['OR AND NOT AND#4'], ['OR AND - OR#2', 'OR OR - OR#1'], [], ['OR AND NOT OR#3'], [], []]);
    // Wrong bulbs are ringed: like OR is wrong only with both switches on.
    expect(bands[1].wrong).toEqual([false, false, true, false]);
    expect(bands[0].wrong).toEqual([false, false, false, false]);
  });

  test('the step notes', () => {
    expect(tryNote(L4, tab5, 1)).toMatchObject({ name: 'or', right: 3, ways: 4, wish: false });
    expect(tryNote(L4, tab5, 3)).toMatchObject({ name: 'on', right: 2 });
    expect(tryNote(L4, tab5, 4)).toMatchObject({ name: 'wish', right: 4, wish: true });
    expect(tryNote(L4, tab5, 5)).toBeNull();
  });

  test('level 1 has two bands; level 3 has eight', () => {
    expect(mapBands(L1, []).map((b) => b.name)).toEqual(['wish', 'or']);
    expect(mapBands(L3, [])).toHaveLength(8);
  });

  test('level 5’s grid of what the lamps say', () => {
    const tries = playChanges(L5, ['s1 AND', 's2 OR', 's2 XOR']).tries;
    const grid = mapGrid(L5, tries);
    expect(grid.map((row) => row.map((c) => `${c.twos} ${c.ones}`))).toEqual([
      ['AND AND', 'AND OR', 'AND XOR'],
      ['OR AND', 'OR OR', 'OR XOR'],
      ['XOR AND', 'XOR OR', 'XOR XOR'],
    ]);
    const cell = (twos: string, ones: string) => grid.flat().find((c) => c.twos === twos && c.ones === ones);
    expect(cell('AND', 'XOR')?.counts).toEqual([0, 1, 2, 1]);
    expect(cell('AND', 'OR')?.counts).toEqual([0, 1, 3, 1]);
    expect(cell('OR', 'XOR')?.counts).toEqual([0, 3, 2, 3]);
    expect(cell('AND', 'AND')?.counts).toEqual([0, 0, 3, 0]);
    expect(cell('XOR', 'XOR')?.counts).toEqual([0, 3, 0, 3]);
    expect(cell('AND', 'OR')?.wrong).toEqual([false, false, true, false]);
    expect(grid.flat().filter((c) => c.wish).map((c) => `${c.twos} ${c.ones}`)).toEqual(['AND XOR']);
    expect(cell('AND', 'OR')?.tryNo).toBe(1);
    expect(cell('AND', 'XOR')?.tryNo).toBe(2);
    expect(wishCounts(L5)).toEqual([0, 1, 2, 1]);
  });

  test('It can add! steps 0, 1, 1, 2 on levels 4 and 5', () => {
    for (const level of [L4, L5]) {
      expect(addSteps(level).map((s) => s.sum)).toEqual([0, 1, 1, 2]);
      expect(addSteps(level).map((s) => [s.twos, s.ones])).toEqual([
        [false, false],
        [false, true],
        [false, true],
        [true, false],
      ]);
    }
    expect(LEVELS.map(canAdd)).toEqual([false, false, false, true, true]);
  });
});
