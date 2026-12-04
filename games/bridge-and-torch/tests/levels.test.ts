import { describe, expect, it } from 'vitest';
import { LEVELS, type Level } from '../src/logic/levels';
import { minutesOf, positionCount } from '../src/logic/rules';
import {
  fastestWalksAll,
  planOf,
  positionsOnQuickest,
  quickestPlans,
  quickestTime,
  slowestTogether,
  solve,
  walkOf,
} from '../src/logic/solver';

const TABLE: Record<Level['id'], { quickest: number; fastest: number; slowest: number | null; positions: number; onRoute: number; plans: number; crossings: number }> = {
  three: { quickest: 8, fastest: 8, slowest: null, positions: 14, onRoute: 6, plans: 2, crossings: 3 },
  classic: { quickest: 17, fastest: 19, slowest: 17, positions: 30, onRoute: 8, plans: 2, crossings: 5 },
  gap: { quickest: 17, fastest: 21, slowest: 17, positions: 30, onRoute: 8, plans: 2, crossings: 5 },
  tricky: { quickest: 17, fastest: 17, slowest: 19, positions: 30, onRoute: 14, plans: 6, crossings: 5 },
  five: { quickest: 25, fastest: 32, slowest: null, positions: 62, onRoute: 18, plans: 8, crossings: 7 },
};

describe('the levels', () => {
  it('are the five levels of the brief, quick to slow', () => {
    expect(LEVELS.map((level) => level.id)).toEqual(['three', 'classic', 'gap', 'tricky', 'five']);
    for (const level of LEVELS) {
      expect(level.friends).toHaveLength(level.minutes.length);
      for (let i = 1; i < level.minutes.length; i += 1) expect(level.minutes[i]).toBeGreaterThan(level.minutes[i - 1]);
    }
    expect(LEVELS.filter((level) => level.basket).map((level) => level.id)).toEqual(['gap']);
    expect(LEVELS.filter((level) => level.bonus).map((level) => level.id)).toEqual(['five']);
  });

  for (const level of LEVELS) {
    const row = TABLE[level.id];
    it(`${level.id}: has the numbers in the brief's table`, () => {
      expect(quickestTime(level)).toBe(row.quickest);
      // The light is only data: the search decides, and they must agree.
      expect(level.light).toBe(quickestTime(level));
      expect(minutesOf(fastestWalksAll(level))).toBe(row.fastest);
      const slow = slowestTogether(level);
      expect(slow ? minutesOf(slow) : null).toBe(row.slowest);
      expect(positionCount(level)).toBe(row.positions);
      expect(solve(level).positions).toHaveLength(row.positions);
      expect(positionsOnQuickest(level)).toHaveLength(row.onRoute);
      const plans = quickestPlans(level);
      expect(plans).toHaveLength(row.plans);
      for (const plan of plans) {
        expect(plan).toHaveLength(row.crossings);
        expect(minutesOf(plan)).toBe(row.quickest);
        expect(walkOf(plan).position).toEqual({ across: (1 << level.minutes.length) - 1, light: 'far' });
      }
    });
  }

  it('level 4: all six orders of "Bunny walks everyone over" are the quickest plans', () => {
    const tricky = LEVELS[3];
    const shapes = quickestPlans(tricky).map((plan) => plan.map((c) => c.group.join('+')).join(' '));
    for (const shape of shapes) expect(shape).toMatch(/^0\+\d 0 0\+\d 0 0\+\d$/);
    expect(new Set(shapes).size).toBe(6);
  });
});

describe('the four-friend rule', () => {
  it('for every four different minutes from 1 to 12, the quickest is the smaller of the two plans, and the trick wins exactly when 2b < a + c', () => {
    let sets = 0;
    let trickWins = 0;
    for (let a = 1; a <= 12; a += 1)
      for (let b = a + 1; b <= 12; b += 1)
        for (let c = b + 1; c <= 12; c += 1)
          for (let d = c + 1; d <= 12; d += 1) {
            sets += 1;
            const level: Level = { id: 'classic', friends: ['bunny', 'fox', 'bear', 'snail'], minutes: [a, b, c, d], light: 0, question: 'addUp' };
            const walksAll = 2 * a + b + c + d;
            const together = a + 3 * b + d;
            expect(quickestTime(level)).toBe(Math.min(walksAll, together));
            expect(minutesOf(planOf(level, [[0, 1], [0], [2, 3], [1], [0, 1]]))).toBe(together);
            const wins = together < walksAll;
            expect(wins).toBe(2 * b < a + c);
            if (wins) trickWins += 1;
          }
    expect(sets).toBe(495);
    expect(trickWins).toBe(200);
  });
});
