/**
 * A run: ten chicks set off from the start square together, each following
 * the signpost on its own square with its own luck, one tick at a time.
 *
 * Home brings a fish (+1). A splash costs one: the seal pushes the wet chick
 * out onto the bank, where it stays for the rest of the run. The seagull takes
 * one fish for every 25 steps, all chicks counted together, and at the end one
 * more if its meter is at least half full. A chick still on the ice after 40
 * steps of its own is carried home tired. Before each tick, a chick on a
 * square with no signpost stops the run until that square gets one.
 */
import type { Signs } from './evaluate';
import { CAP } from './evaluate';
import type { Level } from './levels';
import { choose, key, outcomes, type Dir, type Outcome, type Square } from './rules';

export const CHICKS = 10;
/** The seagull takes one fish for every this many steps. */
export const GULL_EVERY = 25;

export type ChickState = 'ice' | 'splash' | 'wet' | 'home' | 'tired';

export type Chick = {
  readonly id: number;
  readonly at: Square;
  /** 'splash' lasts one tick (in the water, with the seal); then the chick is 'wet', shivering on the bank. */
  readonly state: ChickState;
  readonly steps: number;
};

export type Run = {
  readonly chicks: readonly Chick[];
  /** Steps taken by all the chicks together. */
  readonly steps: number;
  /** Fish caught. */
  readonly fish: number;
  /** Fish for the seal: one per splash. */
  readonly seal: number;
  /** Fish for the seagull so far. */
  readonly gull: number;
  /** The square a lost chick is waiting on, while the run is paused for a signpost. */
  readonly lost: Square | null;
  readonly over: boolean;
};

/** What one chick did in a tick, for the drawing. */
export type Move = {
  readonly id: number;
  readonly from: Square;
  readonly aim: Dir;
  readonly outcome: Outcome;
  /** It reached 40 steps still on the ice, and is carried home. */
  readonly tired: boolean;
};

export interface Tick {
  readonly run: Run;
  readonly moves: readonly Move[];
  /** Fish the seagull took in this tick (the end-of-run rounding included). */
  readonly gullTook: number;
}

export function startRun(level: Level): Run {
  const chicks: Chick[] = [];
  for (let id = 0; id < CHICKS; id += 1) chicks.push({ id, at: level.pond.start, state: 'ice', steps: 0 });
  return { chicks, steps: 0, fish: 0, seal: 0, gull: 0, lost: null, over: false };
}

export const onIce = (run: Run): Chick[] => run.chicks.filter((c) => c.state === 'ice');

/** The first chick on the ice standing on a square with no signpost, if any. */
export function lostChick(run: Run, signs: Signs): Chick | null {
  return onIce(run).find((c) => !signs.has(key(c.at))) ?? null;
}

/**
 * One tick. `randoms[id]` is chick `id`'s random number in [0, 1); only chicks
 * on the ice use theirs. If a chick on the ice stands on a square with no
 * signpost, nobody moves and the run pauses there (`lost`).
 */
export function tick(level: Level, signs: Signs, run: Run, randoms: readonly number[]): Tick {
  if (run.over) return { run, moves: [], gullTook: 0 };
  const settled = run.chicks.map((c): Chick => (c.state === 'splash' ? { ...c, state: 'wet' } : c));
  const lost = lostChick({ ...run, chicks: settled }, signs);
  if (lost) return { run: { ...run, chicks: settled, lost: lost.at }, moves: [], gullTook: 0 };

  let { steps, fish, seal } = run;
  const moves: Move[] = [];
  const chicks = settled.map((c): Chick => {
    if (c.state !== 'ice') return c;
    const aim = signs.get(key(c.at)) as Dir;
    const outcome = outcomes(level.pond, level.ice, c.at, aim)[choose(level.ice, randoms[c.id] ?? Math.random()).index];
    steps += 1;
    const taken = c.steps + 1;
    let state: ChickState = 'ice';
    if (outcome.kind === 'water') {
      state = 'splash';
      seal += 1;
    } else if (outcome.kind === 'fish') {
      state = 'home';
      fish += 1;
    } else if (taken >= CAP) {
      state = 'tired';
    }
    moves.push({ id: c.id, from: c.at, aim, outcome, tired: state === 'tired' });
    return { id: c.id, at: outcome.to, state, steps: taken };
  });
  const over = !chicks.some((c) => c.state === 'ice');
  // At the end a meter at least half full counts as one more fish, so a run's dinner averages out to the exact score.
  const gull = over ? Math.round(steps / GULL_EVERY) : Math.floor(steps / GULL_EVERY);
  return { run: { chicks, steps, fish, seal, gull, lost: null, over }, moves, gullTook: gull - run.gull };
}

/** The run carries on after a lost chick's square gets its signpost. */
export function resume(run: Run): Run {
  return { ...run, lost: null };
}

/** Dinner: fish caught − the seal's − the seagull's. It can be below zero. */
export const dinner = (run: Run): number => run.fish - run.seal - run.gull;

/** How many of the seagull's 25 pips are filled. */
export const gullMeter = (run: Run): number => run.steps % GULL_EVERY;

/** A small seeded random number generator (mulberry32), for tests and repeatable checks. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays a whole run with a random-number source (no pauses: every square chicks reach must have a signpost). */
export function playOut(level: Level, signs: Signs, rand: () => number): Run {
  let run = startRun(level);
  for (let guard = 0; guard < CAP + 2 && !run.over; guard += 1) {
    const randoms = run.chicks.map(() => rand());
    const next = tick(level, signs, run, randoms).run;
    if (next.lost) throw new Error(`A chick is lost on ${key(next.lost)}`);
    run = next;
  }
  return run;
}
