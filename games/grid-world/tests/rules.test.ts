import { describe, expect, test } from 'vitest';
import { NORMAL, THIN, parsePond } from '../src/logic/levels';
import { choose, cellOf, inPond, iceSquares, outcomes, sliceAngles, waysFrom } from '../src/logic/rules';
import { seeded } from '../src/logic/run';
import { L1, L2, L3, L4 } from './helpers';

describe('the pond', () => {
  test('parses the levels', () => {
    expect(L1.pond).toMatchObject({ cols: 4, rows: 3, start: [0, 2], fish: [3, 0], rocks: [[1, 1]], water: [[3, 1]] });
    expect(L2.pond.water).toHaveLength(5);
    expect(L3.pond).toMatchObject({ cols: 5, rows: 4, water: [[2, 2]], rocks: [[1, 1], [3, 1]] });
    expect(L4.pond).toBe(L2.pond);
    expect(L3.ice).toEqual(THIN);
    expect(L2.ice).toEqual(NORMAL);
  });

  test('refuses a pond without a start or fish', () => {
    expect(() => parsePond(['. . .'])).toThrow();
    expect(() => parsePond(['S X F'])).toThrow();
  });

  test('signposts never point into a rock or the bank, but may point into the water', () => {
    expect(waysFrom(L1.pond, [0, 2])).toEqual(['up', 'right']);
    expect(waysFrom(L1.pond, [2, 1])).toEqual(['up', 'right', 'down']);
    expect(waysFrom(L2.pond, [1, 2])).toEqual(['right', 'down', 'left']);
  });
});

describe('outcomes', () => {
  test('aiming up from (2,1) on level 1: 8/10 there, 1/10 a bump against the rock, 1/10 into the water', () => {
    const [aim, left, right] = outcomes(L1.pond, L1.ice, [2, 1], 'up');
    expect(aim).toMatchObject({ dir: 'up', to: [2, 0], tenths: 8, aimed: true, kind: 'move' });
    expect(left).toMatchObject({ dir: 'left', to: [2, 1], tenths: 1, aimed: false, kind: 'bump' });
    expect(right).toMatchObject({ dir: 'right', to: [3, 1], tenths: 1, aimed: false, kind: 'water' });
  });

  test('add up to 10 tenths and never land on a rock or off the pond', () => {
    for (const level of [L1, L2, L3, L4]) {
      for (const sq of iceSquares(level.pond)) {
        for (const dir of waysFrom(level.pond, sq)) {
          const outs = outcomes(level.pond, level.ice, sq, dir);
          expect(outs.reduce((s, o) => s + o.tenths, 0)).toBe(10);
          for (const o of outs) {
            expect(inPond(level.pond, o.to)).toBe(true);
            expect(cellOf(level.pond, o.to)).not.toBe('rock');
          }
        }
      }
    }
  });

  test('the fish is reached as fish', () => {
    expect(outcomes(L1.pond, L1.ice, [2, 0], 'right')[0].kind).toBe('fish');
  });
});

describe('choosing an outcome', () => {
  test('cuts at 0.8 and 0.9 on normal ice and 0.6 and 0.8 on thin ice', () => {
    expect(choose(NORMAL, 0).index).toBe(0);
    expect(choose(NORMAL, 0.7999).index).toBe(0);
    expect(choose(NORMAL, 0.8).index).toBe(1);
    expect(choose(NORMAL, 0.8999).index).toBe(1);
    expect(choose(NORMAL, 0.9).index).toBe(2);
    expect(choose(NORMAL, 0.99999).index).toBe(2);
    expect(choose(THIN, 0.5999).index).toBe(0);
    expect(choose(THIN, 0.6).index).toBe(1);
    expect(choose(THIN, 0.7999).index).toBe(1);
    expect(choose(THIN, 0.8).index).toBe(2);
  });

  test('gives the spinner slice, which always belongs to the outcome', () => {
    expect(choose(NORMAL, 0.35)).toMatchObject({ index: 0, slice: 3 });
    expect(choose(NORMAL, 0.95).slice).toBe(9);
    expect(choose(NORMAL, 0.35).within).toBeCloseTo(0.5);
  });

  test('over 100,000 seeded draws, each outcome comes up within a percentage point of its chance', () => {
    for (const ice of [NORMAL, THIN]) {
      const rand = seeded(42);
      const counts = [0, 0, 0];
      const n = 100_000;
      for (let i = 0; i < n; i += 1) counts[choose(ice, rand()).index] += 1;
      expect(Math.abs(counts[0] / n - ice.aim / 10)).toBeLessThan(0.01);
      expect(Math.abs(counts[1] / n - ice.side / 10)).toBeLessThan(0.01);
      expect(Math.abs(counts[2] / n - ice.side / 10)).toBeLessThan(0.01);
    }
  });

  test('the wheel: the way aimed centred at the top, the sides meeting at the bottom, ten slices with no gaps', () => {
    for (const ice of [NORMAL, THIN]) {
      const spans = Array.from({ length: 10 }, (_, i) => sliceAngles(ice, i)).sort((a, b) => a[0] - b[0]);
      for (const [a, b] of spans) expect(b - a).toBe(36);
      for (let i = 1; i < 10; i += 1) expect(spans[i][0]).toBe(spans[i - 1][1]);
      expect(spans[9][1] - spans[0][0]).toBe(360);
    }
    expect(sliceAngles(NORMAL, 0)[0]).toBe(-144);
    expect(sliceAngles(NORMAL, 8)).toEqual([-180, -144]);
    expect(sliceAngles(NORMAL, 9)).toEqual([144, 180]);
  });
});

