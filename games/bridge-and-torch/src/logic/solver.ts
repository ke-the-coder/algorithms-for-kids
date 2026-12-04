/**
 * What uniform-cost search says about a level: the fewest minutes from the
 * start to every position, the fewest from every position to home, the
 * quickest time, and which crossings stay on a quickest route.
 *
 * Every crossing can be walked back for the same minutes, so the minutes to
 * home could come from a search started at home; the search does exactly
 * that, backwards along the crossings.
 */
import type { Level } from './levels';
import {
  START,
  apply,
  crossings,
  isHome,
  keyOf,
  maskOf,
  minutesOf,
  positionsAlong,
  type Crossing,
  type Position,
} from './rules';
import { cheapestFrom, cheapestToGoal, reachable, type Problem } from './search';

export function problemFor(level: Level): Problem<Position, Crossing> {
  return {
    key: keyOf,
    steps: (position) => crossings(level, position).map((move) => ({ move, next: apply(position, move), cost: move.minutes })),
    isGoal: (position) => isHome(level, position),
  };
}

export interface Solution {
  /** Every position, in the order a breadth-first walk from the start finds them. */
  readonly positions: readonly Position[];
  /** Fewest minutes from the start, by position key. */
  readonly fromStart: ReadonlyMap<string, number>;
  /** Fewest minutes to get everyone home, by position key. */
  readonly toHome: ReadonlyMap<string, number>;
  /** The quickest time home. */
  readonly quickest: number;
}

const solved = new WeakMap<Level, Solution>();

export function solve(level: Level): Solution {
  let solution = solved.get(level);
  if (!solution) {
    const problem = problemFor(level);
    const toHome = cheapestToGoal(problem, START);
    solution = {
      positions: reachable(problem, START),
      fromStart: cheapestFrom(problem, START),
      toHome,
      quickest: toHome.get(keyOf(START))!,
    };
    solved.set(level, solution);
  }
  return solution;
}

export function quickestTime(level: Level): number {
  return solve(level).quickest;
}

export function toHome(level: Level, position: Position): number {
  return solve(level).toHome.get(keyOf(position)) ?? Infinity;
}

/** Minutes used so far plus the fewest minutes from here to home equals the quickest time. */
export function onQuickest(level: Level, position: Position, used: number): boolean {
  return used + toHome(level, position) === quickestTime(level);
}

/** The crossings from here that stay on a quickest route, given the minutes used so far. */
export function quickestCrossings(level: Level, position: Position, used: number): Crossing[] {
  const best = quickestTime(level);
  return crossings(level, position).filter((crossing) => used + crossing.minutes + toHome(level, apply(position, crossing)) === best);
}

/**
 * The crossing a hint suggests among several quickest ones: the fewest
 * minutes, then a pair over a friend alone, then the quicker friends.
 */
export function preferred(options: readonly Crossing[]): Crossing | null {
  let pick: Crossing | null = null;
  for (const option of options) {
    if (
      !pick ||
      option.minutes < pick.minutes ||
      (option.minutes === pick.minutes && option.group.length > pick.group.length) ||
      (option.minutes === pick.minutes && option.group.length === pick.group.length && maskOf(option.group) < maskOf(pick.group))
    ) {
      pick = option;
    }
  }
  return pick;
}

export function sameCrossing(a: Crossing, b: Crossing): boolean {
  return maskOf(a.group) === maskOf(b.group) && a.dir === b.dir;
}

/**
 * A quickest route from the start. It follows `like` (the child's route) for
 * as long as that stays quickest, then takes the crossing a hint would.
 */
export function quickestRoute(level: Level, like: readonly Crossing[] = []): Crossing[] {
  const route: Crossing[] = [];
  let position = START;
  let used = 0;
  let following = true;
  while (!isHome(level, position)) {
    const options = quickestCrossings(level, position, used);
    const wanted = following ? like[route.length] : undefined;
    let pick = wanted ? options.find((option) => sameCrossing(option, wanted)) ?? null : null;
    if (!pick) {
      following = false;
      pick = preferred(options);
    }
    if (!pick) break;
    route.push(pick);
    used += pick.minutes;
    position = apply(position, pick);
  }
  return route;
}

/** Every different list of crossings that takes the quickest time. */
export function quickestPlans(level: Level): Crossing[][] {
  const plans: Crossing[][] = [];
  const walk = (position: Position, used: number, route: Crossing[]) => {
    if (isHome(level, position)) {
      plans.push([...route]);
      return;
    }
    for (const crossing of quickestCrossings(level, position, used)) {
      route.push(crossing);
      walk(apply(position, crossing), used + crossing.minutes, route);
      route.pop();
    }
  };
  walk(START, 0, []);
  return plans;
}

/** The positions where the minutes from the start plus the minutes to home equal the quickest time. */
export function positionsOnQuickest(level: Level): Position[] {
  const { positions, fromStart, toHome: rest, quickest } = solve(level);
  return positions.filter((position) => fromStart.get(keyOf(position))! + rest.get(keyOf(position))! === quickest);
}

/** "Fastest walks all": the quickest friend walks everyone over and comes back each time. */
export function fastestWalksAll(level: Level): Crossing[] {
  const plan: number[][] = [];
  const n = level.minutes.length;
  for (let friend = 1; friend < n; friend += 1) {
    plan.push([0, friend]);
    if (friend < n - 1) plan.push([0]);
  }
  return planOf(level, plan);
}

/** "Slowest together", for four friends: the two slowest cross together, so their slowness is paid once. */
export function slowestTogether(level: Level): Crossing[] | null {
  if (level.minutes.length !== 4) return null;
  return planOf(level, [[0, 1], [0], [2, 3], [1], [0, 1]]);
}

/** Groups of friends, crossing in turn from the start, as crossings. */
export function planOf(level: Level, groups: readonly (readonly number[])[]): Crossing[] {
  const out: Crossing[] = [];
  let position = START;
  for (const group of groups) {
    const lightSide = position.light;
    const minutes = Math.max(...group.map((friend) => level.minutes[friend]));
    const crossing: Crossing = { group: [...group].sort((a, b) => a - b), minutes, dir: lightSide === 'near' ? 'over' : 'back' };
    out.push(crossing);
    position = apply(position, crossing);
  }
  return out;
}

/** Where a list of crossings ends, and its minutes. */
export function walkOf(crossingList: readonly Crossing[]): { position: Position; used: number } {
  const along = positionsAlong(crossingList);
  return { position: along[along.length - 1], used: minutesOf(crossingList) };
}
