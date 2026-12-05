import { describe, expect, test } from 'vitest';
import { bestAverage100, evaluate, per100 } from '../src/logic/evaluate';
import { signHint } from '../src/logic/hints';
import { outcomes, type Dir } from '../src/logic/rules';
import { bestSigns } from '../src/logic/solver';
import { steerHint, steer, verdict } from '../src/logic/steer';
import { L1, L2, SIGNPOST_LEVELS, signsOf } from './helpers';

describe('signpost hints', () => {
  test('the start square comes first', () => {
    expect(signHint(L2, new Map())).toEqual({ kind: 'missing', sq: [0, 2], dir: 'up' });
  });

  test('then a reachable square with no signpost', () => {
    const rowOnly = signsOf({ '0,2': 'right', '1,2': 'right', '2,2': 'right', '3,2': 'right' });
    expect(signHint(L2, rowOnly)).toEqual({ kind: 'missing', sq: [0, 1], dir: 'up' });
  });

  test('then the costliest signpost, saying when the best one goes the long way', () => {
    const hint = signHint(L2, signsOf(L2.shortWay));
    expect(hint.kind).toBe('long');
    if (hint.kind === 'long') expect(hint.dir).toBe('up');
  });

  test('with the best signposts up, there is nothing to improve', () => {
    for (const level of SIGNPOST_LEVELS) expect(signHint(level, bestSigns(level))).toEqual({ kind: 'done' });
  });

  test('following the second hint from no signposts reaches the best average, and never points into the water', () => {
    for (const level of SIGNPOST_LEVELS) {
      const signs = new Map<string, Dir>();
      let steps = 0;
      for (;;) {
        const hint = signHint(level, signs);
        if (hint.kind === 'done') break;
        const into = outcomes(level.pond, level.ice, hint.sq, hint.dir)[0];
        expect(into.kind).not.toBe('water');
        signs.set(`${hint.sq[0]},${hint.sq[1]}`, hint.dir);
        steps += 1;
        expect(steps).toBeLessThan(40);
      }
      expect(per100(evaluate(level, signs).average)).toBe(bestAverage100(level));
    }
  });
});

describe('level 1', () => {
  test('verdicts', () => {
    expect(verdict(L1, [2, 1], 'up')).toBe('risky');
    expect(verdict(L1, [2, 1], 'right')).toBe('water');
    expect(verdict(L1, [2, 0], 'right')).toBe('fish');
    expect(verdict(L1, [0, 2], 'up')).toBe('safe');
  });

  test('hints: the best move and why', () => {
    expect(steerHint(L1, [0, 2])).toMatchObject({ dir: 'up', why: 'safe', longWay: false });
    expect(steerHint(L1, [2, 2])).toMatchObject({ dir: 'left', why: 'long', longWay: true });
    expect(steerHint(L1, [2, 0])).toMatchObject({ dir: 'right', why: 'fish' });
    expect(steerHint(L1, [2, 1])).toMatchObject({ dir: 'up', why: 'risky' });
  });

  test('a step: straight, slide, bump, splash, fish', () => {
    expect(steer(L1, [0, 2], 'up', 0.1)).toMatchObject({ kind: 'straight', to: [0, 1] });
    expect(steer(L1, [0, 2], 'up', 0.95)).toMatchObject({ kind: 'slide', to: [1, 2] });
    expect(steer(L1, [0, 2], 'up', 0.85)).toMatchObject({ kind: 'bump', to: [0, 2] });
    expect(steer(L1, [2, 1], 'up', 0.95)).toMatchObject({ kind: 'splash', to: [3, 1] });
    expect(steer(L1, [2, 0], 'right', 0.1)).toMatchObject({ kind: 'fish', to: [3, 0] });
    expect(steer(L1, [2, 0], 'right', 0.1).draw.slice).toBe(1);
  });
});
