/**
 * The map after a level: the same ropes in price order.
 *
 * - Cheapest first (Kruskal): look at the ropes one at a time, cheapest
 *   first, and build each one that doesn't close a loop. The flags show the
 *   groups after each step, coloured exactly as in the game.
 * - Grow from Harbour (Prim): start at Harbour and keep adding the cheapest
 *   rope that reaches a new island. The ropes that could do it are the
 *   frontier.
 *
 * Both end with the cheapest way. Each rope also shows what the child chose,
 * and whether that matched the cheapest way. Nothing here is typed in.
 */
import { Groups } from './groups';
import { byPrice, offerOrder, type Choice, type Flag, type IslandId, type Level } from './levels';
import { cheapestWay, inCheapestWay } from './solver';

export type MapMode = 'cheapest' | 'grow';
export type RopeStatus = 'take' | 'loop';

export interface KruskalStep {
  readonly rope: number;
  readonly taken: boolean;
  /** Every island's flag after this step. */
  readonly flags: Readonly<Record<IslandId, Flag>>;
}

export function kruskalSteps(level: Level): KruskalStep[] {
  const groups = new Groups(level);
  return byPrice(level).map((i) => {
    const taken = groups.union(level.ropes[i].a, level.ropes[i].b);
    return { rope: i, taken, flags: groups.colours() };
  });
}

export interface PrimStep {
  readonly rope: number;
  /** The island this rope reaches. */
  readonly island: IslandId;
  /** The ropes from the joined islands to a new one, just before this step. */
  readonly frontier: readonly number[];
}

export function primSteps(level: Level): PrimStep[] {
  const reached = new Set<IslandId>([level.home]);
  const steps: PrimStep[] = [];
  while (reached.size < level.islands.length) {
    const frontier = level.ropes.map((_, i) => i).filter((i) => reached.has(level.ropes[i].a) !== reached.has(level.ropes[i].b));
    if (frontier.length === 0) throw new Error('The ropes don’t join every island');
    const best = frontier.reduce((x, y) => (level.ropes[y].price < level.ropes[x].price ? y : x));
    const r = level.ropes[best];
    const island = reached.has(r.a) ? r.b : r.a;
    reached.add(island);
    steps.push({ rope: best, island, frontier });
  }
  return steps;
}

export interface MapFrame {
  readonly mode: MapMode;
  readonly step: number;
  readonly last: number;
  /** Each rope's status once the steps have reached it. */
  readonly status: Readonly<Record<number, RopeStatus>>;
  /** Grow from Harbour: the step number each rope was added at. */
  readonly stepOf: Readonly<Record<number, number>>;
  /** The flag colour of each island's circle, or null for an island not reached yet (Grow from Harbour). */
  readonly colours: Readonly<Record<IslandId, Flag | null>>;
  /** The rope this step looked at. */
  readonly current: number | null;
  /** Grow from Harbour: the ropes that could reach a new island next. */
  readonly frontier: readonly number[];
  /** Whether the current step built its rope (Cheapest first) . */
  readonly took: boolean | null;
}

export function lastStep(level: Level, mode: MapMode): number {
  return mode === 'cheapest' ? level.ropes.length : level.islands.length - 1;
}

export function mapFrame(level: Level, mode: MapMode, step: number): MapFrame {
  const last = lastStep(level, mode);
  const k = Math.max(0, Math.min(last, step));
  const status: Record<number, RopeStatus> = {};
  const stepOf: Record<number, number> = {};
  const colours: Record<IslandId, Flag | null> = {};
  let current: number | null = null;
  let frontier: number[] = [];
  let took: boolean | null = null;
  if (mode === 'cheapest') {
    const steps = kruskalSteps(level);
    for (let j = 0; j < k; j += 1) status[steps[j].rope] = steps[j].taken ? 'take' : 'loop';
    const flags = k > 0 ? steps[k - 1].flags : new Groups(level).colours();
    for (const island of level.islands) colours[island.id] = flags[island.id];
    if (k > 0) {
      current = steps[k - 1].rope;
      took = steps[k - 1].taken;
    }
  } else {
    const steps = primSteps(level);
    const reached = new Set<IslandId>([level.home]);
    for (let j = 0; j < k; j += 1) {
      status[steps[j].rope] = 'take';
      stepOf[steps[j].rope] = j + 1;
      reached.add(steps[j].island);
    }
    if (k > 0) {
      current = steps[k - 1].rope;
      took = true;
    }
    if (k < last) frontier = [...steps[k].frontier];
    else level.ropes.forEach((_, i) => (status[i] ??= 'loop'));
    const home = level.islands.find((i) => i.id === level.home)?.flag ?? 'orange';
    for (const island of level.islands) colours[island.id] = reached.has(island.id) ? home : null;
  }
  return { mode, step: k, last, status, stepOf, colours, current, frontier, took };
}

export type ChoiceMark = { readonly choice: Choice | null; readonly matched: boolean | null };

/** What the child chose for each rope (null: it never came), and whether it matched the cheapest way. */
export function choiceMarks(level: Level, choices: readonly Choice[]): ChoiceMark[] {
  const order = offerOrder(level);
  return level.ropes.map((_, i) => {
    const k = order.indexOf(i);
    const choice = k < choices.length ? choices[k] : null;
    return { choice, matched: choice === null ? null : (choice === 'build') === inCheapestWay(level, i) };
  });
}

export function mapSummary(level: Level): { ropes: number; shells: number } {
  const way = cheapestWay(level);
  return { ropes: way.ropes.length, shells: way.cost };
}
