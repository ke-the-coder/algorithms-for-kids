import { describe, expect, test } from 'vitest';
import { bestAverage100, evaluate, per100, starsFor } from '../src/logic/evaluate';
import type { Level } from '../src/logic/levels';
import { key } from '../src/logic/rules';
import { dinner, playOut, seeded } from '../src/logic/run';
import { bestSigns, solve } from '../src/logic/solver';
import { L2, L3, L4, SIGNPOST_LEVELS, signsOf } from './helpers';

/*
 * The plan table: average per 100 chicks, % reaching the fish, % splashing,
 * steps per chick, and stars. The short-way rows (and level 2's best row) are
 * the brief's exactly; the thin-ice best rows are what the rules give (see
 * solver.test.ts).
 */
type Row = [string, Level, 'best' | 'short', number, number, number, number, number];
const TABLE: Row[] = [
  ['2 best', L2, 'best', 56, 98.6, 1.4, 10.3, 3],
  ['2 short', L2, 'short', 9, 62.4, 37.6, 3.9, 1],
  ['3 best', L3, 'best', 38, 98.4, 1.6, 14.8, 3],
  ['3 short', L3, 'short', -3, 65.4, 34.6, 8.4, 1],
  ['4 best', L4, 'best', 30, 92.3, 7.7, 13.7, 3],
  ['4 short', L4, 'short', -52, 31.6, 68.4, 3.8, 1],
];

const plan = (level: Level, which: 'best' | 'short') => (which === 'best' ? bestSigns(level) : signsOf(level.shortWay));

describe('evaluating signposts exactly', () => {
  test.each(TABLE)('level %s', (_name, level, which, avg, home, splash, steps, stars) => {
    const e = evaluate(level, plan(level, which));
    expect(per100(e.average)).toBe(avg);
    expect(Math.round(e.home * 1000) / 10).toBe(home);
    expect(Math.round(e.splash * 1000) / 10).toBe(splash);
    expect(Math.round(e.steps * 10) / 10).toBe(steps);
    expect(starsFor(per100(e.average), bestAverage100(level))).toBe(stars);
    expect(e.missing).toEqual([]);
    // Every chick ends somewhere: home, in the water, tired, or waiting.
    expect(e.home + e.splash + e.tired + e.waiting).toBeCloseTo(1, 9);
  });

  test('the average is fish − seal − steps / 25 per chick', () => {
    const e = evaluate(L2, bestSigns(L2));
    expect(e.average).toBeCloseTo(e.home - e.splash - e.steps / 25, 12);
  });

  test('with the best signposts, the average is the start square’s value (only the cap separates them)', () => {
    for (const level of SIGNPOST_LEVELS) {
      const e = evaluate(level, bestSigns(level));
      expect(Math.abs(e.average - solve(level).values.get(key(level.pond.start))!)).toBeLessThan(0.01);
    }
  });

  test('a chick on a square with no signpost waits there, with no fish', () => {
    const e = evaluate(L2, new Map());
    expect(e.average).toBe(0);
    expect(e.waiting).toBe(1);
    expect(e.missing).toEqual([[0, 2]]);
    const row = evaluate(L2, signsOf({ '0,2': 'right', '1,2': 'right', '2,2': 'right', '3,2': 'right' }));
    expect(row.missing).toEqual([[0, 1]]);
    expect(row.waiting).toBeGreaterThan(0);
  });

  test('stars: 3 within 2 of the best, 2 within 15, otherwise 1', () => {
    expect(starsFor(56, 56)).toBe(3);
    expect(starsFor(54, 56)).toBe(3);
    expect(starsFor(53, 56)).toBe(2);
    expect(starsFor(41, 56)).toBe(2);
    expect(starsFor(40, 56)).toBe(1);
    expect(starsFor(-52, 30)).toBe(1);
  });
});

describe('evaluation matches simulation', () => {
  test.each(TABLE)('level %s, over 20,000 seeded runs of ten chicks', (_name, level, which) => {
    const signs = plan(level, which);
    const exact = evaluate(level, signs).average * 100;
    const rand = seeded(level.id * 1000 + (which === 'best' ? 1 : 2));
    const runs = 20_000;
    let score = 0;
    let shown = 0;
    for (let i = 0; i < runs; i += 1) {
      const run = playOut(level, signs, rand);
      score += run.fish - run.seal - run.steps / 25;
      shown += dinner(run);
    }
    // Per 100 chicks: a run is 10 chicks, so ×10.
    expect(Math.abs((score / runs) * 10 - exact)).toBeLessThan(1);
    expect(Math.abs((shown / runs) * 10 - exact)).toBeLessThan(2);
  });
});
