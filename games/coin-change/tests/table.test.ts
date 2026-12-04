import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/logic/levels';
import { biggestFirstPay, fewestPayments, fewestTable, jarCoins } from '../src/logic/table';

const greedyCount = (coins: number[], n: number) => biggestFirstPay(coins, n)!.length;
const range = (to: number) => Array.from({ length: to + 1 }, (_, n) => n);

describe('the fewest-coins table', () => {
  it('for coins 1, 3, 4: fewest and biggest first from 0 to 12', () => {
    const table = fewestTable([1, 3, 4], 12);
    expect(table.fewest).toEqual([0, 1, 2, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    expect(range(12).map((n) => greedyCount([1, 3, 4], n))).toEqual([0, 1, 2, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3]);
  });

  it('for coins 1, 3, 4 up to 50, biggest first uses more exactly at 6, 10, 14, … 50', () => {
    const table = fewestTable([1, 3, 4], 50);
    const worse = range(50).filter((n) => greedyCount([1, 3, 4], n) > table.fewest[n]);
    const expected = range(50).filter((n) => n >= 6 && n % 4 === 2);
    expect(worse).toEqual(expected);
    expect(worse[0]).toBe(6);
    expect(worse[worse.length - 1]).toBe(50);
  });

  it('for coins 1, 4, 5, biggest first uses more at 8 and 12 within 0 to 12', () => {
    const table = fewestTable([1, 4, 5], 12);
    const worse = range(12).filter((n) => greedyCount([1, 4, 5], n) > table.fewest[n]);
    expect(worse).toEqual([8, 12]);
    expect(biggestFirstPay([1, 4, 5], 8)).toEqual([5, 1, 1, 1]);
    expect(fewestPayments(table, 8)).toEqual([[4, 4]]);
  });

  it('for everyday coins 1, 2, 5, biggest first is the fewest for every amount up to 50', () => {
    const table = fewestTable([1, 2, 5], 50);
    for (const n of range(50)) expect(greedyCount([1, 2, 5], n)).toBe(table.fewest[n]);
  });

  it('fills every jar with as few coins as the table says, adding up to its number, built from a smaller jar', () => {
    for (const coins of [
      [1, 2, 5],
      [1, 3, 4],
      [1, 4, 5],
    ]) {
      const table = fewestTable(coins, 30);
      for (let n = 1; n <= 30; n += 1) {
        const jar = jarCoins(table, n);
        expect(jar.reduce((a, b) => a + b, 0)).toBe(n);
        expect(jar.length).toBe(table.fewest[n]);
        // Jar n is its last coin plus jar n − that coin.
        expect(jar[0]).toBe(table.last[n]);
        expect(jar.slice(1)).toEqual(jarCoins(table, n - table.last[n]));
      }
      expect(jarCoins(table, 0)).toEqual([]);
    }
  });

  it('puts the biggest coin that still gives the fewest in last', () => {
    const table = fewestTable([1, 3, 4], 12);
    expect(jarCoins(table, 10)).toEqual([4, 3, 3]);
    expect(jarCoins(table, 9)).toEqual([4, 4, 1]);
    expect(jarCoins(table, 6)).toEqual([3, 3]);
    expect(jarCoins(table, 7)).toEqual([4, 3]);
  });

  it('finds exactly the fewest payments the levels are built on', () => {
    expect(fewestPayments(fewestTable([1, 3, 4], 12), 6)).toEqual([[3, 3]]);
    expect(fewestPayments(fewestTable([1, 3, 4], 12), 10)).toEqual([[4, 3, 3]]);
    expect(fewestPayments(fewestTable([1, 4, 5], 12), 8)).toEqual([[4, 4]]);
    expect(fewestPayments(fewestTable([1, 2, 5], 12), 8)).toEqual([[5, 2, 1]]);
  });

  it('agrees with the levels table: fewest and biggest first for every price', () => {
    const want: Record<number, { fewest: number[]; greedy: number[] }> = {
      1: { fewest: [3], greedy: [3] },
      2: { fewest: [2], greedy: [3] },
      3: { fewest: [2], greedy: [4] },
      4: { fewest: [3], greedy: [4] },
      5: { fewest: [1, 1, 2, 3, 2], greedy: [1, 1, 2, 3, 4] },
    };
    for (const level of LEVELS) {
      const table = fewestTable(level.coins, 12);
      expect(level.prices.map((p) => table.fewest[p])).toEqual(want[level.id].fewest);
      expect(level.prices.map((p) => greedyCount([...level.coins], p))).toEqual(want[level.id].greedy);
      expect(level.items.length).toBe(level.prices.length);
    }
  });
});
