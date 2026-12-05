import { describe, expect, test } from 'vitest';
import { playRule } from '../src/logic/rules';
import { L1, L2, L3, L4, full, ropeName } from './helpers';

const loop = { kind: 'loop' } as const;
const lastWay = { kind: 'last-way' } as const;
const limit = (price: number) => ({ kind: 'limit', price }) as const;

function strandOf(level: typeof L1, price: number): string | null {
  const game = playRule(level, limit(price));
  return game.strand ? `${game.strand.islands.map(full).join(' and ')} at ${ropeName(level, game.strand.rope, true)}` : null;
}

describe('the rules of thumb, played out exactly', () => {
  test('build unless it closes a loop', () => {
    expect([L1, L2, L3, L4].map((level) => [playRule(level, loop).spent, playRule(level, loop).stars])).toEqual([
      [10, 3],
      [26, 2],
      [40, 1],
      [38, 1],
    ]);
  });

  test("no thanks unless it's the last way", () => {
    expect([L1, L2, L3, L4].map((level) => [playRule(level, lastWay).spent, playRule(level, lastWay).stars])).toEqual([
      [15, 1],
      [31, 1],
      [23, 3],
      [48, 1],
    ]);
  });

  test('neither rule ever cuts an island off', () => {
    for (const level of [L1, L2, L3, L4]) {
      expect(playRule(level, loop).strand).toBeNull();
      expect(playRule(level, lastWay).strand).toBeNull();
    }
  });

  test('level 1: up to 4 cuts off Carrot or Flower; 5 or more gives 10', () => {
    expect(strandOf(L1, 2)).toBe('Carrot at Carrot–Flower 5');
    expect(strandOf(L1, 3)).toBe('Flower at Pine–Flower 6');
    expect(strandOf(L1, 4)).toBe('Flower at Pine–Flower 6');
    for (const price of [5, 6]) expect(playRule(L1, limit(price))).toMatchObject({ spent: 10, stars: 3, strand: null });
  });

  test('level 2: up to 8 cuts off Mushroom or Lighthouse Rock; 9 gives 25, 10 gives 26', () => {
    for (const price of [2, 3, 4]) expect(strandOf(L2, price)).toBe('Mushroom at Carrot–Mushroom 8');
    for (const price of [5, 6, 7, 8]) expect(strandOf(L2, price)).toBe('Lighthouse Rock at Flower–Lighthouse Rock 9');
    expect(playRule(L2, limit(9))).toMatchObject({ spent: 25, stars: 2, strand: null });
    expect(playRule(L2, limit(10))).toMatchObject({ spent: 26, stars: 2, strand: null });
  });

  test('level 3: up to 8 cuts off Gull Rock; 9 or more gives 32 to 40', () => {
    for (let price = 2; price <= 8; price += 1) expect(strandOf(L3, price)).toBe('Gull Rock at Palm–Gull 9');
    for (const price of [9, 10, 11]) {
      const game = playRule(L3, limit(price));
      expect(game.strand).toBeNull();
      expect(game.stars).toBe(1);
      expect(game.spent).toBeGreaterThanOrEqual(32);
      expect(game.spent).toBeLessThanOrEqual(40);
    }
  });

  test('level 4: up to 9 cuts off islands; 10 or more gives 37 or 38', () => {
    for (let price = 2; price <= 9; price += 1) expect(playRule(L4, limit(price)).strand).not.toBeNull();
    for (const price of [10, 11, 12]) {
      const game = playRule(L4, limit(price));
      expect(game.strand).toBeNull();
      expect(game.stars).toBe(1);
      expect([37, 38]).toContain(game.spent);
    }
  });

  test('only the real question always wins: no price limit reaches the cheapest way on levels 2 to 4', () => {
    for (const level of [L2, L3, L4]) {
      for (let price = 1; price <= 12; price += 1) expect(playRule(level, limit(price)).stars ?? 0).toBeLessThan(3);
    }
    expect(playRule(L2, loop).stars).toBeLessThan(3);
    expect(playRule(L4, loop).stars).toBeLessThan(3);
    expect(playRule(L1, lastWay).stars).toBeLessThan(3);
    expect(playRule(L2, lastWay).stars).toBeLessThan(3);
    expect(playRule(L4, lastWay).stars).toBeLessThan(3);
  });
});
