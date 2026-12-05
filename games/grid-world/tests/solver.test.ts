import { describe, expect, test } from 'vitest';
import type { Level } from '../src/logic/levels';
import { fromKey, iceSquares, key, squares } from '../src/logic/rules';
import { bestMargin, bestSign, isBestSign, longWaySquares, solve } from '../src/logic/solver';
import { L1, L2, L3, L4, readTable } from './helpers';

/*
 * The settled values (×100), best arrows and settling rounds. Levels 1 and 2
 * are exactly the brief's. The brief's figures for the thin-ice levels (3 and
 * 4) can't come from its own rules (for example, on level 4, (3,2) pointing
 * right is 0.6 × 100 + 0.2 × V + 0.2 × −100 − 4, so V = 45, not 54), so these
 * rows are what the rules give.
 */
const TABLES: [string, Level, number, string[]][] = [
  ['1', L1, 19, ['81→  87→  92→  fish', '76↑  rock 66↑  water', '71↑  66←  61←  39←']],
  ['2', L2, 18, ['69→  74→  79→  84→  89↓', '64↑  rock rock rock 95↓', '56↑  34←  50→  73→  fish', 'water water water water water']],
  ['3', L3, 35, ['53→  62→  69→  78→  84↓', '47↑  rock 62↑  rock 93↓', '38↑  30←  water 92→  fish', '30↑  29→  35→  87→  92↑']],
  ['4', L4, 31, ['56→  64→  71→  78→  84↓', '49↑  rock rock rock 93↓', '30↑  -8←  4→  45→  fish', 'water water water water water']],
];

describe('value iteration', () => {
  test('the textbook numbers on level 1', () => {
    const { values } = solve(L1);
    const expected: [string, number][] = [
      ['0,0', 0.812],
      ['1,0', 0.868],
      ['2,0', 0.918],
      ['0,1', 0.762],
      ['2,1', 0.66],
      ['0,2', 0.705],
      ['1,2', 0.655],
      ['2,2', 0.611],
      ['3,2', 0.388],
    ];
    for (const [k, v] of expected) expect(values.get(k), k).toBeCloseTo(v, 3);
  });

  test('early rounds on level 1', () => {
    const { rounds } = solve(L1);
    expect(rounds[0].get('2,0')).toBe(0);
    expect(rounds[0].get('3,0')).toBe(1);
    expect(rounds[0].get('3,1')).toBe(-1);
    expect(rounds[1].get('2,0')).toBeCloseTo(0.76, 10);
    // Every other ice square is −0.04, except (2,1) and (3,2), where every way risks the water: 1/10 × −100 − 4 = −14.
    for (const sq of iceSquares(L1.pond)) {
      if (key(sq) !== '2,0') expect(rounds[1].get(key(sq)), key(sq)).toBeCloseTo(['2,1', '3,2'].includes(key(sq)) ? -0.14 : -0.04, 10);
    }
    // Round 3: 8/10 × 100 + 1/10 × 82 (bump, stays) + 1/10 × 45 (slide down) − 4 = 89. (The brief says 83 and 46, from
    // taking (2,1) as −4 at round 1.)
    expect(Math.round(rounds[2].get('2,0')! * 100)).toBe(82);
    expect(Math.round(rounds[2].get('2,1')! * 100)).toBe(45);
    expect(Math.round(rounds[3].get('2,0')! * 100)).toBe(89);
  });

  test.each(TABLES)('level %s settles to its values and arrows at its round', (_name, level, settle, rows) => {
    const solution = solve(level);
    expect(solution.settle).toBe(settle);
    const shown = (round: number) => squares(level.pond).map((sq) => Math.round(solution.rounds[round].get(key(sq))! * 100)).join();
    for (let k = settle; k < solution.rounds.length; k += 1) expect(shown(k)).toBe(shown(solution.rounds.length - 1));
    expect(shown(settle - 1)).not.toBe(shown(settle));
    for (const [k, cell] of readTable(rows)) {
      if (cell.value === null) continue;
      expect(Math.round(solution.values.get(k)! * 100), k).toBe(cell.value);
      expect(bestSign(level, fromKey(k)), k).toBe(cell.dir);
    }
  });
});

describe('best moves', () => {
  test('every square’s best way beats the next by at least 0.01', () => {
    const smallest = [L1, L2, L3, L4].map((level) => Math.min(...iceSquares(level.pond).map((sq) => bestMargin(level, sq))));
    for (const m of smallest) expect(m).toBeGreaterThanOrEqual(0.01);
    expect(smallest.map((m) => Math.round(m * 1000) / 1000)).toEqual([0.019, 0.051, 0.015, 0.062]);
  });

  test('no settled value is negative, except one square on the bonus level (see the report)', () => {
    for (const level of [L1, L2, L3, L4]) {
      const negative = iceSquares(level.pond)
        .filter((sq) => solve(level).values.get(key(sq))! < 0)
        .map(key);
      expect(negative).toEqual(level === L4 ? ['1,2'] : []);
    }
  });

  test('a signpost counts as best within 0.01', () => {
    expect(isBestSign(L2, [0, 2], 'up')).toBe(true);
    expect(isBestSign(L2, [0, 2], 'right')).toBe(false);
    expect(isBestSign(L2, [0, 1], 'down')).toBe(false);
  });

  test('the long-way squares', () => {
    expect(longWaySquares(L1)).toEqual([
      [1, 2],
      [2, 2],
    ]);
    expect(longWaySquares(L2)).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
    expect(longWaySquares(L3)).toEqual([
      [0, 2],
      [1, 2],
      [0, 3],
    ]);
    expect(longWaySquares(L4)).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
  });
});
