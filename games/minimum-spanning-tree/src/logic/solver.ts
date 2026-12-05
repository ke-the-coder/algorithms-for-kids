/**
 * The cheapest way to join every island, the question for the rope on offer,
 * and the cheapest finish from wherever the child is.
 *
 * The question: can the offer's two islands be joined using ropes already
 * built (at any price, since they're paid for) or cheaper ropes still to come?
 * If yes, the rope isn't needed. If no, build it. For a grown-up, that is the
 * cycle property of a minimum spanning tree. Answering it for every rope always
 * gives the cheapest finish from the current position, whatever came before.
 */
import { Groups } from './groups';
import { byPrice, type Choice, type IslandId, type Level } from './levels';
import { pathBetween, type Path } from './paths';
import { replay, type Position } from './play';

export interface CheapestWay {
  /** Its ropes, cheapest first. */
  readonly ropes: readonly number[];
  readonly cost: number;
}

const cheapestCache = new WeakMap<Level, CheapestWay>();

/** The cheapest way to join every island (Kruskal: cheapest first, build unless it closes a loop). */
export function cheapestWay(level: Level): CheapestWay {
  const cached = cheapestCache.get(level);
  if (cached) return cached;
  const groups = new Groups(level);
  const ropes = byPrice(level).filter((i) => groups.union(level.ropes[i].a, level.ropes[i].b));
  const way = { ropes, cost: ropes.reduce((sum, i) => sum + level.ropes[i].price, 0) };
  cheapestCache.set(level, way);
  return way;
}

export function inCheapestWay(level: Level, rope: number): boolean {
  return cheapestWay(level).ropes.includes(rope);
}

/** The offer's answer: no thanks when a way round exists, otherwise build. */
export function shouldBuild(position: Position): boolean {
  const i = position.offer;
  if (i === null) throw new Error('No rope on offer');
  const { level } = position;
  const rope = level.ropes[i];
  const cheaper = position.later.filter((j) => level.ropes[j].price < rope.price);
  return pathBetween(level, rope.a, rope.b, [...position.built, ...cheaper]) === null;
}

export interface Finish {
  /** Shells spent at the end, the ones already spent included. */
  readonly cost: number;
  /** The ropes still to come that it builds, in offer order. */
  readonly ropes: readonly number[];
  /** The choices that get there from the position. */
  readonly choices: readonly Choice[];
}

/** The cheapest finish from a position, found by following the second ask to the end. */
export function cheapestFinish(position: Position): Finish {
  const { level } = position;
  let here = position;
  const choices: Choice[] = [];
  const ropes: number[] = [];
  while (here.offer !== null) {
    const build = shouldBuild(here);
    if (build) ropes.push(here.offer);
    choices.push(build ? 'build' : 'pass');
    here = replay(level, [...position.choices, ...choices]);
  }
  return { cost: here.spent, ropes, choices };
}

export type Way =
  | { readonly kind: 'built'; readonly path: Path }
  | { readonly kind: 'way'; readonly path: Path }
  | { readonly kind: 'none' };

/**
 * The second ask: the way round for the rope on offer.
 * - Already joined: the way on built bridges with the fewest ropes.
 * - A way round: the way along the cheapest finish from here (the bridges plus
 *   the ropes still to come that following the hints would build). Every rope
 *   on it is built or cheaper than the offer, and none is one the child will
 *   later be told to let go.
 * - None: build it.
 */
export function wayRound(position: Position): Way {
  const i = position.offer;
  if (i === null) throw new Error('No rope on offer');
  const { level } = position;
  const rope = level.ropes[i];
  const onBuilt = pathBetween(level, rope.a, rope.b, position.built);
  if (onBuilt) return { kind: 'built', path: onBuilt };
  if (shouldBuild(position)) return { kind: 'none' };
  const finish = cheapestFinish(position);
  const path = pathBetween(level, rope.a, rope.b, [...position.built, ...finish.ropes]);
  if (!path) throw new Error('The cheapest finish must join the offer’s islands');
  return { kind: 'way', path };
}

// ------------------------------------------------------------------ results

export const UNLOCK = 2;

/** 3 for the cheapest way, 2 when at most 3 shells over, otherwise 1. */
export function starsFor(level: Level, spent: number): number {
  const best = cheapestWay(level).cost;
  if (spent <= best) return 3;
  return spent <= best + 3 ? 2 : 1;
}

export interface Result {
  readonly spent: number;
  readonly best: number;
  readonly stars: number;
  /** The priciest rope bought that isn't in the cheapest way, for the card's note. */
  readonly extra: number | null;
}

export function resultOf(position: Position): Result {
  const { level } = position;
  const best = cheapestWay(level).cost;
  const extras = position.built.filter((i) => !inCheapestWay(level, i)).sort((x, y) => level.ropes[y].price - level.ropes[x].price);
  return { spent: position.spent, best, stars: starsFor(level, position.spent), extra: extras[0] ?? null };
}

/** The islands in the order Hoppy visits them, and the bridges walked: depth first along the bridges from Harbour. */
export function visitWalk(position: Position): { islands: IslandId[]; hops: { rope: number; from: IslandId; to: IslandId }[] } {
  const { level } = position;
  const seen = new Set<IslandId>([level.home]);
  const islands: IslandId[] = [level.home];
  const hops: { rope: number; from: IslandId; to: IslandId }[] = [];
  const tree = position.built.filter((i) => !position.loops.includes(i));
  const walk = (id: IslandId): void => {
    for (const i of tree) {
      const r = level.ropes[i];
      const next = r.a === id ? r.b : r.b === id ? r.a : null;
      if (!next || seen.has(next)) continue;
      seen.add(next);
      islands.push(next);
      hops.push({ rope: i, from: id, to: next });
      walk(next);
      if (seen.size < level.islands.length) hops.push({ rope: i, from: next, to: id });
    }
  };
  walk(level.home);
  // Hoppy stops at the last new island: drop the walk back from there.
  while (hops.length && islands.indexOf(hops[hops.length - 1].to) < islands.indexOf(hops[hops.length - 1].from)) hops.pop();
  return { islands, hops };
}
