import { describe, expect, it } from 'vitest';
import { LEVELS, type Level } from '../src/logic/levels';
import { footprints, startBoard } from '../src/logic/rules';
import { astarFrom, owlLooks, positionsOnQuickest, quickest, quickestPlans, waysToStand } from '../src/logic/solver';

const TABLE: Record<Level['id'], { f: number; q: number; ways: number; on: number; plans: number; looks: [number, number, number] }> = {
  three: { f: 4, q: 4, ways: 12, on: 5, plans: 1, looks: [5, 5, 8] },
  picnic: { f: 6, q: 6, ways: 360, on: 7, plans: 1, looks: [7, 8, 32] },
  makeway: { f: 4, q: 6, ways: 360, on: 7, plans: 1, looks: [8, 10, 33] },
  pond: { f: 8, q: 12, ways: 360, on: 13, plans: 1, looks: [24, 56, 146] },
  class: { f: 10, q: 14, ways: 181440, on: 22, plans: 2, looks: [20, 132, 3697] },
};

describe('the levels', () => {
  it('are the five levels of the brief', () => {
    expect(LEVELS.map((level) => level.id)).toEqual(['three', 'picnic', 'makeway', 'pond', 'class']);
    expect(LEVELS.filter((level) => level.bonus).map((level) => level.id)).toEqual(['class']);
    for (const level of LEVELS) {
      expect(level.friends).toHaveLength(level.rows * level.cols - 1);
      expect([...level.start].sort().join('')).toBe(Array.from({ length: level.rows * level.cols }, (_, i) => i).join(''));
    }
  });

  for (const level of LEVELS) {
    const row = TABLE[level.id];
    it(`${level.id}: has the numbers in the brief’s table`, () => {
      expect(footprints(level, startBoard(level))).toBe(row.f);
      expect(quickest(level)).toBe(row.q);
      expect((row.q - row.f) / 2).toBe(Number.isInteger((row.q - row.f) / 2) ? (row.q - row.f) / 2 : NaN);
      expect(waysToStand(level)).toBe(row.ways);
      expect(positionsOnQuickest(level).size).toBe(row.on);
      expect(quickestPlans(level)).toBe(row.plans);
      const looks = owlLooks(level);
      expect([looks.footprints, looks.notInPlace, looks.none]).toEqual(row.looks);
    });

    it(`${level.id}: A* finds the quickest with either guess`, () => {
      expect(astarFrom(level, startBoard(level), 'footprints')!.length).toBe(row.q);
      expect(astarFrom(level, startBoard(level), 'notInPlace')!.length).toBe(row.q);
      expect(astarFrom(level, startBoard(level), 'none')!.length).toBe(row.q);
    });
  }
});
