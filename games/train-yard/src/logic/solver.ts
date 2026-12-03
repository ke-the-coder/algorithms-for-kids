/**
 * Where the yard can go, through the shared breadth-first search.
 *
 * Playing with the picture, a yard's steps are "in" and an "out" allowed only
 * for the carriage the picture wants next. The distances to the finished
 * train, searched once per level from its start, answer everything else:
 * whether the picture can be made at all (the start has a distance), whether
 * the level can still be finished, how many moves are left, and the next move.
 *
 * On a level whose picture can't be made there are no distances at all. There
 * the hints lead toward the furthest the picture gets: the stuck yard with the
 * longest train.
 */
import { distancesToGoal, reachable, shortestRoute, type Problem, type Route } from '@shared/search';
import type { Level } from './levels';
import { legalMoves, startYard, stuck, yardKey, type Car, type Move, type Yard } from './rules';

/** Playing with the picture: the goal is the finished train. */
export function problemFor(picture: readonly Car[]): Problem<Yard, Move> {
  return {
    key: yardKey,
    steps: (yard) => legalMoves(yard, picture).map(({ move, yard: next }) => ({ move, next })),
    isGoal: (yard) => yard.train.length === picture.length,
  };
}

const distanceCache = new Map<number, ReadonlyMap<string, number>>();
const problemCache = new Map<number, Problem<Yard, Move>>();

function problemOf(level: Level): Problem<Yard, Move> {
  let known = problemCache.get(level.id);
  if (!known) {
    known = problemFor(level.picture);
    problemCache.set(level.id, known);
  }
  return known;
}

/** How many moves each yard reachable from the level's start is from the finished train. Empty when it can't be made. */
export function distances(level: Level): ReadonlyMap<string, number> {
  let known = distanceCache.get(level.id);
  if (!known) {
    known = distancesToGoal(problemOf(level), startYard(level.cars));
    distanceCache.set(level.id, known);
  }
  return known;
}

/** Whether the level's picture can be made at all, by the search (not by the level's own flag). */
export function canBeMade(level: Level): boolean {
  return distances(level).has(yardKey(startYard(level.cars)));
}

/** Moves still needed to finish from `yard`, or `null` when it can't be finished from there. */
export function movesLeft(level: Level, yard: Yard): number | null {
  return distances(level).get(yardKey(yard)) ?? null;
}

export function canFinish(level: Level, yard: Yard): boolean {
  return movesLeft(level, yard) !== null;
}

/** The next move of the one way to finish from `yard`, or `null` when it is finished or can't be. */
export function nextMove(level: Level, yard: Yard): Move | null {
  const left = movesLeft(level, yard);
  if (left === null || left === 0) return null;
  for (const { move, next } of problemOf(level).steps(yard)) {
    if (movesLeft(level, next) === left - 1) return move;
  }
  return null;
}

/** The way to make the level's train from its start, or `null` when it can't be made. */
export function solution(level: Level): Move[] | null {
  const route = shortestRoute(problemOf(level), startYard(level.cars), distances(level));
  return route ? route.moves.slice() : null;
}

/** Every yard reachable from the level's start with the two moves. */
export function reachableYards(level: Level): Yard[] {
  return reachable(problemOf(level), startYard(level.cars));
}

/**
 * The yards a child can reach in the game. Once the yard is stuck, nothing
 * moves until Undo or Restart, so a stuck yard leads nowhere further. (With
 * the two moves alone, a carriage could still go in on top of a stuck yard:
 * `reachableYards` counts those too.)
 */
export function yardsInPlay(level: Level): Yard[] {
  const problem = problemOf(level);
  const frozen: Problem<Yard, Move> = {
    ...problem,
    steps: (yard) => (stuck(yard, level.picture) ? [] : problem.steps(yard)),
  };
  return reachable(frozen, startYard(level.cars));
}

/**
 * The shortest route from `from` to the furthest the picture can get from
 * there: a stuck yard with the longest train reachable. Every route that
 * can't finish ends stuck, so there always is one; it is empty when `from`
 * is already such a yard.
 */
export function furthestRoute(level: Level, from: Yard): Route<Yard, Move> {
  const problem = problemOf(level);
  const longest = Math.max(...reachable(problem, from).map((yard) => yard.train.length));
  const toFurthest: Problem<Yard, Move> = {
    ...problem,
    isGoal: (yard) => yard.train.length === longest && stuck(yard, level.picture) !== null,
  };
  const route = shortestRoute(toFurthest, from);
  return route ?? { states: [from], moves: [] };
}

/** On a level whose picture can't be made: the furthest it gets from the start, and the moves there. */
export function furthestStart(level: Level): { readonly yard: Yard; readonly moves: readonly Move[] } {
  const route = furthestRoute(level, startYard(level.cars));
  return { yard: route.states[route.states.length - 1], moves: route.moves };
}
