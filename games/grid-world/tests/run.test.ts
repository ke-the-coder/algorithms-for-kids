import { describe, expect, test } from 'vitest';
import { CAP } from '../src/logic/evaluate';
import { parsePond, NORMAL, type Level } from '../src/logic/levels';
import { CHICKS, dinner, gullMeter, resume, startRun, tick, type Run } from '../src/logic/run';
import { resultOf } from '../src/logic/result';
import { L2, signsOf } from './helpers';

const all = (x: number) => Array.from({ length: CHICKS }, () => x);

describe('a run', () => {
  test('starts with ten chicks on the start square', () => {
    const run = startRun(L2);
    expect(run.chicks).toHaveLength(10);
    expect(run.chicks.every((c) => c.state === 'ice' && c.at[0] === 0 && c.at[1] === 2)).toBe(true);
  });

  test('a tick moves every chick once, each with its own luck', () => {
    const signs = signsOf(L2.shortWay);
    // Chick 0 slides up (first side of "right"), chick 1 slides down into the water, the rest go right.
    const randoms = all(0.1);
    randoms[0] = 0.85;
    randoms[1] = 0.95;
    const { run, moves } = tick(L2, signs, startRun(L2), randoms);
    expect(moves).toHaveLength(10);
    expect(run.steps).toBe(10);
    expect(run.chicks[0]).toMatchObject({ at: [0, 1], state: 'ice', steps: 1 });
    expect(run.chicks[1]).toMatchObject({ at: [0, 3], state: 'splash' });
    expect(run.chicks[2]).toMatchObject({ at: [1, 2], state: 'ice' });
    expect(run.seal).toBe(1);
    // The next tick the splashed chick is on the bank and doesn't move.
    const next = tick(L2, signs, run, all(0.1));
    expect(next.run.chicks[1].state).toBe('wet');
    expect(next.moves.map((m) => m.id)).not.toContain(1);
  });

  test('the seagull takes a fish every 25 steps, and one more at the end if its meter is at least half full', () => {
    const signs = signsOf(L2.shortWay);
    let run: Run = startRun(L2);
    const took: number[] = [];
    while (!run.over) {
      const t = tick(L2, signs, run, all(0.1));
      took.push(t.gullTook);
      run = t.run;
    }
    // Straight along the bottom row: 4 steps each, 40 steps: 1 fish at 25, and 15 left over rounds up.
    expect(run.steps).toBe(40);
    expect(run.fish).toBe(10);
    expect(run.gull).toBe(2);
    expect(took).toEqual([0, 0, 1, 1]);
    expect(dinner(run)).toBe(8);
    expect(gullMeter(run)).toBe(15);
  });

  test('a lost chick pauses the run on its square, and no chick moves that tick', () => {
    const rowOnly = signsOf({ '0,2': 'right', '1,2': 'right', '2,2': 'right', '3,2': 'right' });
    const randoms = all(0.1);
    randoms[3] = 0.85; // chick 3 slides up from the start to (0,1)
    const first = tick(L2, rowOnly, startRun(L2), randoms).run;
    expect(first.chicks[3].at).toEqual([0, 1]);
    const paused = tick(L2, rowOnly, first, all(0.1));
    expect(paused.moves).toEqual([]);
    expect(paused.run.lost).toEqual([0, 1]);
    expect(paused.run.steps).toBe(first.steps);
    expect(paused.run.chicks.map((c) => c.at)).toEqual(first.chicks.map((c) => c.at));
    // With a signpost on (0,1), the run carries on.
    const fixed = new Map(rowOnly).set('0,1', 'down');
    const carried = tick(L2, fixed, resume(paused.run), all(0.1));
    expect(carried.run.lost).toBeNull();
    expect(carried.moves).toHaveLength(10);
    expect(carried.run.chicks[3].at).toEqual([0, 2]);
  });

  test('chicks still on the ice after 40 steps are carried home tired, and the run ends', () => {
    // Two signposts pointing at each other, with the slides blocked by rocks.
    const corridor: Level = { id: 9, kind: 'signposts', pond: parsePond(['R R R R', 'S . . F', 'R R R R']), ice: NORMAL, water: 'hole', shortWay: {} };
    const signs = signsOf({ '0,1': 'right', '1,1': 'left' });
    let run = startRun(corridor);
    let ticks = 0;
    while (!run.over) {
      run = tick(corridor, signs, run, all(0.1)).run;
      ticks += 1;
    }
    expect(ticks).toBe(CAP);
    expect(run.chicks.every((c) => c.state === 'tired' && c.steps === CAP)).toBe(true);
    expect(run.steps).toBe(CAP * CHICKS);
    expect(run.gull).toBe(16);
  });
});

describe('the result card', () => {
  test('the short way’s typical run: 6 home, 4 splashed', () => {
    const run: Run = {
      chicks: startRun(L2).chicks.map((c) => ({ ...c, state: c.id < 6 ? 'home' : 'wet' })),
      steps: 37,
      fish: 6,
      seal: 4,
      gull: 1,
      lost: null,
      over: true,
    };
    const r = resultOf(L2, signsOf(L2.shortWay), run);
    expect(r).toMatchObject({ dinner: 1, home: 6, splashed: 4, mine100: 9, best100: 56, stars: 1, luck: null });
  });

  test('the luck line, when a run’s dinner × 10 is more than 15 from the average', () => {
    const base = { chicks: startRun(L2).chicks, steps: 0, seal: 0, gull: 0, lost: null, over: true };
    expect(resultOf(L2, signsOf(L2.shortWay), { ...base, fish: 3 }).luck).toBe('kind');
    expect(resultOf(L2, signsOf(L2.shortWay), { ...base, fish: 2 }).luck).toBeNull();
    expect(resultOf(L2, signsOf(L2.shortWay), { ...base, fish: 0, seal: 1 }).luck).toBe('unkind');
  });
});
