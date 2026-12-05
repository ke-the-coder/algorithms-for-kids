import { describe, expect, it } from 'vitest';
import { levelById } from '../src/logic/levels';
import { PLAN_LIMIT, addStep, imagined, planTiles, removeStep, runPlan, type Plan } from '../src/logic/plan';
import { applyMove, isMatch, stepToMove, type Move } from '../src/logic/rules';
import { shortestPlans } from '../src/logic/solver';

const five = levelById(5);

/** Plans a list of (block, spot) taps, failing the test if any isn't added. */
function planOf(taps: [Move['block'], number][], start = five.start): Plan {
  let plan: Plan = [];
  for (const [block, to] of taps) {
    const result = addStep(start, plan, block, to);
    expect(result.kind).toBe('added');
    if (result.kind === 'added') plan = result.plan;
  }
  return plan;
}

describe('plans', () => {
  it("level 5's only shortest plan is purple to the ground, blue onto green, red onto blue, purple onto red", () => {
    const plans = shortestPlans(five.picture, five.start);
    expect(plans).toEqual([
      [
        { block: 'P', onto: 'ground' },
        { block: 'B', onto: 'G' },
        { block: 'R', onto: 'B' },
        { block: 'P', onto: 'R' },
      ],
    ]);
  });

  it('plans that plan and runs it to the picture', () => {
    const plan = planOf([
      ['P', 2],
      ['B', 1],
      ['R', 1],
      ['P', 1],
    ]);
    expect(imagined(five.start, plan)).toEqual([[], ['G', 'B', 'R', 'P'], [], []]);
    const run = runPlan(five.start, plan, five.picture);
    expect(run.matched).toBe(true);
    expect(run.along).toHaveLength(5);
  });

  it('refuses a covered block while planning, naming the block on top', () => {
    expect(addStep(five.start, [], 'R', 2)).toEqual({ kind: 'covered', onTop: 'B' });
    // Once blue has gone in the plan, red is free.
    const plan = planOf([['B', 2]]);
    expect(addStep(five.start, plan, 'R', 1).kind).toBe('added');
  });

  it('keeps nothing for putting a block back or tidying a lone block', () => {
    expect(addStep(five.start, [], 'B', 0)).toEqual({ kind: 'back' });
    const plan = planOf([['B', 2]]);
    expect(addStep(five.start, plan, 'B', 3)).toEqual({ kind: 'back' });
  });

  it('runs a plan to the same spots as making its moves', () => {
    const six = levelById(6);
    const steps = shortestPlans(six.picture, six.start)[0];
    let spots = six.start;
    const plan: Move[] = [];
    for (const step of steps) {
      const move = stepToMove(spots, step);
      plan.push(move);
      spots = applyMove(spots, move);
    }
    const run = runPlan(six.start, plan, six.picture);
    expect(run.end).toEqual(spots);
    expect(run.matched).toBe(true);
    expect(planTiles(six.start, plan).map((tile) => tile.spots)).toEqual(run.along.slice(1));
  });

  it('reports a miss for a plan that does not build the picture', () => {
    const plan = planOf([['P', 2]]);
    const run = runPlan(five.start, plan, five.picture);
    expect(run.matched).toBe(false);
    expect(isMatch(run.end, five.picture)).toBe(false);
  });

  it('takes steps back from the end', () => {
    const plan = planOf([
      ['P', 2],
      ['B', 1],
    ]);
    expect(removeStep(plan)).toEqual(plan.slice(0, 1));
    expect(imagined(five.start, removeStep(plan))).toEqual([['R', 'B'], ['G'], ['P'], []]);
  });

  it(`stops at ${PLAN_LIMIT} steps`, () => {
    // Purple back and forth between two spots, six times each way.
    const taps: [Move['block'], number][] = [];
    for (let k = 0; k < PLAN_LIMIT / 2; k += 1) taps.push(['P', 0], ['P', 1]);
    const plan = planOf(taps);
    expect(plan).toHaveLength(PLAN_LIMIT);
    expect(addStep(five.start, plan, 'P', 0)).toEqual({ kind: 'full' });
  });

  it('outlines the moved block on each tile', () => {
    const plan = planOf([
      ['P', 2],
      ['B', 1],
    ]);
    expect(planTiles(five.start, plan).map((tile) => tile.moved)).toEqual(['P', 'B']);
  });
});
