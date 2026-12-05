/**
 * Shortest plans from anywhere, through the shared breadth-first search.
 *
 * The search thinks in arrangements (spots forgotten) and steps ("red onto
 * green", "blue onto the ground"). Every move can be undone, so one search
 * from the picture covers every arrangement; it is kept per picture.
 */
import { distancesToGoal, shortestRoutes, type Problem } from '@shared/search';
import { arrangementOf, keyOf, stepsFrom, type Arrangement, type Stack, type Step } from './rules';

export function problemFor(picture: Arrangement): Problem<Arrangement, Step> {
  const goal = keyOf(picture);
  return {
    key: keyOf,
    steps: (arrangement) => stepsFrom(arrangement).map(({ step, next }) => ({ move: step, next })),
    isGoal: (arrangement) => keyOf(arrangement) === goal,
  };
}

const cache = new Map<string, { readonly problem: Problem<Arrangement, Step>; readonly distances: ReadonlyMap<string, number> }>();

function solverFor(picture: Arrangement) {
  const goal = keyOf(picture);
  let known = cache.get(goal);
  if (!known) {
    const problem = problemFor(picture);
    known = { problem, distances: distancesToGoal(problem, arrangementOf(picture)) };
    cache.set(goal, known);
  }
  return known;
}

/** How far every arrangement is from the picture, by key. */
export function distances(picture: Arrangement): ReadonlyMap<string, number> {
  return solverFor(picture).distances;
}

/** The fewest moves still needed from some stacks (spots or an arrangement). */
export function movesLeft(picture: Arrangement, stacks: readonly Stack[]): number {
  return distances(picture).get(keyOf(stacks)) ?? Infinity;
}

/** Every shortest plan from some stacks to the picture, as steps (up to `limit`). */
export function shortestPlans(picture: Arrangement, stacks: readonly Stack[], limit = 64): Step[][] {
  const { problem, distances: known } = solverFor(picture);
  return shortestRoutes(problem, arrangementOf(stacks), limit, known).map((route) => route.moves.slice());
}

/** The first step of a shortest plan, or `null` when the picture is already built. */
export function nextStep(picture: Arrangement, stacks: readonly Stack[]): Step | null {
  return shortestPlans(picture, stacks, 1)[0]?.[0] ?? null;
}

/** Every step that starts some shortest plan from here. */
export function shortestSteps(picture: Arrangement, stacks: readonly Stack[]): Step[] {
  const known = distances(picture);
  const here = movesLeft(picture, stacks);
  return stepsFrom(arrangementOf(stacks))
    .filter(({ next }) => known.get(keyOf(next)) === here - 1)
    .map(({ step }) => step);
}
