/**
 * One hunt for the treasure: where Pip has been, what he has learned, what the
 * notebook has crossed out, and his steps. Hunts never change; every action
 * returns a new one, so undo is just going back to the one before.
 *
 * Steps are entries into rooms Pip hadn't been in, the treasure room
 * included. A maybe step is a step into a room that wasn't sure safe at that
 * moment, whether or not it went wrong. Walking back costs nothing.
 */
import { shortestRoute, type Problem } from '@shared/search';
import {
  WAY_IN,
  allRooms,
  distance,
  hasRoom,
  isNextTo,
  neighbours,
  roomFromKey,
  roomKey,
  sameRoom,
  treasureRoom,
  type Room,
} from './grid';
import type { Cave, Level } from './levels';
import {
  firstBreak,
  holdsIn,
  picturesFor,
  standingPictures,
  verdictIn,
  visitFact,
  type BreakWhy,
  type Clue,
  type Fact,
  type Kind,
  type Picture,
  type Verdict,
} from './notebook';

export interface Hunt {
  readonly level: Level;
  /** The real cave. */
  readonly cave: Cave;
  /** What Pip has learned, in order. The first is always the way in. */
  readonly facts: readonly Fact[];
  /** The room Pip is in: always one he has visited. */
  readonly at: Room;
  /** By picture id: crossed out in the notebook. */
  readonly crossed: readonly boolean[];
  readonly steps: number;
  readonly maybe: number;
  readonly won: boolean;
}

export function startHunt(level: Level, cave: Cave): Hunt {
  const hunt: Hunt = {
    level,
    cave,
    facts: [visitFact(cave, level.size, WAY_IN)],
    at: WAY_IN,
    crossed: picturesFor(level).map(() => false),
    steps: 0,
    maybe: 0,
    won: false,
  };
  return level.crossOutByHand ? hunt : crossAll(hunt).hunt;
}

// ------------------------------------------------------------------ what is known

export function visitedRooms(hunt: Hunt): Room[] {
  return hunt.facts.filter((fact) => fact.kind === 'visit').map((fact) => fact.room);
}

export function isVisited(hunt: Hunt, room: Room): boolean {
  return hunt.facts.some((fact) => fact.kind === 'visit' && sameRoom(fact.room, room));
}

/** What was found the hard way in a room, or null. */
export function foundIn(hunt: Hunt, room: Room): Kind | null {
  for (const fact of hunt.facts) if (fact.kind === 'found' && sameRoom(fact.room, room)) return fact.what;
  return null;
}

export function clueAt(hunt: Hunt, room: Room): Clue | null {
  for (const fact of hunt.facts) if (fact.kind === 'visit' && sameRoom(fact.room, room)) return fact.clue;
  return null;
}

/** The dark rooms Pip can walk into next: next to a room he has been in, and not found the hard way. */
export function frontier(hunt: Hunt): Room[] {
  const visited = visitedRooms(hunt);
  return allRooms(hunt.level.size).filter(
    (room) => !hasRoom(visited, room) && foundIn(hunt, room) === null && visited.some((seen) => isNextTo(seen, room)),
  );
}

export function isFrontier(hunt: Hunt, room: Room): boolean {
  return frontier(hunt).some((other) => sameRoom(other, room));
}

const standingCache = new WeakMap<readonly Fact[], Picture[]>();

/** The pictures that fit everything Pip knows (whether or not the child has crossed out the rest yet). */
export function fitting(hunt: Hunt): Picture[] {
  let list = standingCache.get(hunt.facts);
  if (!list) {
    list = standingPictures(hunt.level, hunt.facts);
    standingCache.set(hunt.facts, list);
  }
  return list;
}

/** The pictures in the notebook that aren't crossed out. */
export function uncrossed(hunt: Hunt): Picture[] {
  return picturesFor(hunt.level).filter((picture) => !hunt.crossed[picture.id]);
}

/** Pictures that no longer fit but haven't been crossed out yet: only ever on the by-hand level, or just after a fall. */
export function pending(hunt: Hunt): Picture[] {
  const fit = new Set(fitting(hunt).map((picture) => picture.id));
  return uncrossed(hunt).filter((picture) => !fit.has(picture.id));
}

export function verdictOf(hunt: Hunt, room: Room): Verdict {
  return verdictIn(fitting(hunt), room, hunt.level.rumbles);
}

// ------------------------------------------------------------------ the notebook

/** The notebook crosses out by itself every picture that no longer fits. Returns the ones it crossed, in list order. */
export function crossAll(hunt: Hunt): { hunt: Hunt; ids: number[] } {
  const ids = pending(hunt).map((picture) => picture.id);
  if (!ids.length) return { hunt, ids };
  const crossed = hunt.crossed.slice();
  for (const id of ids) crossed[id] = true;
  return { hunt: { ...hunt, crossed }, ids };
}

export type CrossResult = 'crossed' | 'fits' | 'already';

/** Level 1: the child taps a picture to cross it out. Only a picture that doesn't fit can be crossed out. */
export function crossOut(hunt: Hunt, id: number): { result: CrossResult; hunt: Hunt } {
  if (hunt.crossed[id]) return { result: 'already', hunt };
  if (!pending(hunt).some((picture) => picture.id === id)) return { result: 'fits', hunt };
  const crossed = hunt.crossed.slice();
  crossed[id] = true;
  return { result: 'crossed', hunt: { ...hunt, crossed } };
}

/**
 * The latest round of crossing out by hand: how many pictures the newest clue
 * rules out, and how many of those are still to cross out.
 */
export function sortingRound(hunt: Hunt): { total: number; left: number } {
  const last = hunt.facts.length - 1;
  let total = 0;
  let left = 0;
  for (const picture of picturesFor(hunt.level)) {
    if (firstBreak(picture, hunt.facts)?.index !== last) continue;
    total += 1;
    if (!hunt.crossed[picture.id]) left += 1;
  }
  return { total, left };
}

// ------------------------------------------------------------------ looking, walking, entering

/** Why a room can or can't be looked at (and entered). */
export type LookCheck = 'ok' | 'sorting' | 'far' | 'found' | 'visited' | 'won';

export function canLook(hunt: Hunt, room: Room): LookCheck {
  if (hunt.won) return 'won';
  if (isVisited(hunt, room)) return 'visited';
  if (foundIn(hunt, room) !== null) return 'found';
  if (!isFrontier(hunt, room)) return 'far';
  if (pending(hunt).length) return 'sorting';
  return 'ok';
}

/**
 * The walk from where Pip is to `room`, through rooms he has been in only, by
 * a shortest route along the tunnels and ladders. Starts with the room he is
 * in and ends with `room`; null if he can't get there.
 */
export function routeTo(hunt: Hunt, room: Room): Room[] | null {
  if (sameRoom(hunt.at, room)) return [hunt.at];
  const size = hunt.level.size;
  const goal = roomKey(room);
  const open = new Set(visitedRooms(hunt).map(roomKey));
  const problem: Problem<string, string> = {
    key: (state) => state,
    steps: (state) =>
      neighbours(size, roomFromKey(state))
        .map(roomKey)
        .filter((next) => next === goal || open.has(next))
        .map((next) => ({ move: next, next })),
    isGoal: (state) => state === goal,
  };
  const route = shortestRoute(problem, roomKey(hunt.at));
  return route ? route.states.map(roomFromKey) : null;
}

export type Outcome = 'clue' | 'fell' | 'woke' | 'treasure';

export interface Step {
  readonly outcome: Outcome;
  /** After the step. After a fall or a wake-up Pip is back in the room he came from, and the room is found. */
  readonly hunt: Hunt;
  /** The walk, from where Pip was to the room he stepped into. */
  readonly route: readonly Room[];
  /** What the notebook said about the room just before. */
  readonly verdict: Verdict;
  /** Whether it counts as a maybe step. */
  readonly maybe: boolean;
  /** The pictures the notebook crossed out by itself after the clue (from level 2), in list order. */
  readonly crossed: readonly number[];
}

/**
 * A step into a dark room. A new clue, a fall, a wake-up or the treasure.
 * After a fall or a wake-up the notebook acts when Pip climbs back: see `climbBack`.
 */
export function enter(hunt: Hunt, room: Room): Step | null {
  if (canLook(hunt, room) !== 'ok') return null;
  const route = routeTo(hunt, room);
  if (!route) return null;
  const verdict = verdictOf(hunt, room);
  const maybe = verdict.kind !== 'safe';
  const counted = { steps: hunt.steps + 1, maybe: hunt.maybe + (maybe ? 1 : 0) };
  const what = holdsIn(hunt.cave, room);
  if (what) {
    const fact: Fact = { kind: 'found', room, what };
    const after: Hunt = { ...hunt, ...counted, facts: [...hunt.facts, fact], at: route[route.length - 2] };
    return { outcome: what === 'hole' ? 'fell' : 'woke', hunt: after, route, verdict, maybe, crossed: [] };
  }
  const won = sameRoom(room, treasureRoom(hunt.level.size));
  let after: Hunt = { ...hunt, ...counted, facts: [...hunt.facts, visitFact(hunt.cave, hunt.level.size, room)], at: room, won };
  let crossed: number[] = [];
  if (!hunt.level.crossOutByHand) ({ hunt: after, ids: crossed } = crossAll(after));
  return { outcome: won ? 'treasure' : 'clue', hunt: after, route, verdict, maybe, crossed };
}

/** After a fall or a wake-up: the notebook crosses out every picture that disagrees, by itself, even on level 1. */
export function climbBack(hunt: Hunt): { hunt: Hunt; ids: number[] } {
  return crossAll(hunt);
}

/** Walking back to a room Pip has been in. It costs nothing and isn't a step. */
export function walkBack(hunt: Hunt, room: Room): { hunt: Hunt; route: Room[] } | null {
  if (hunt.won || !isVisited(hunt, room) || sameRoom(hunt.at, room)) return null;
  const route = routeTo(hunt, room);
  return route ? { hunt: { ...hunt, at: room }, route } : null;
}

// ------------------------------------------------------------------ hints

export type Hint =
  /** Pictures are waiting to be crossed out: this one doesn't fit, and why. */
  | { readonly phase: 'sort'; readonly picture: number; readonly room: Room; readonly why: BreakWhy; readonly breeze: boolean }
  /** Choosing a room: the sure-safe room Pip can walk into that is nearest the treasure (null only once he is there). */
  | { readonly phase: 'room'; readonly room: Room | null };

/** The sure-safe rooms Pip can walk into, nearest the treasure first (then nearest Pip). */
export function sureRooms(hunt: Hunt): Room[] {
  const treasure = treasureRoom(hunt.level.size);
  const standing = fitting(hunt);
  return frontier(hunt)
    .filter((room) => verdictIn(standing, room, hunt.level.rumbles).kind === 'safe')
    .sort(
      (a, b) =>
        distance(a, treasure) - distance(b, treasure) ||
        (routeTo(hunt, a)?.length ?? 99) - (routeTo(hunt, b)?.length ?? 99) ||
        a[0] - b[0] ||
        a[1] - b[1],
    );
}

export function hintFor(hunt: Hunt): Hint {
  const waiting = pending(hunt);
  if (waiting.length) {
    const picture = waiting[0];
    const broken = firstBreak(picture, hunt.facts);
    const fact = broken ? hunt.facts[broken.index] : hunt.facts[hunt.facts.length - 1];
    const breeze = fact.kind === 'visit' && (picture.kind === 'hole' ? fact.clue.breeze : fact.clue.snore);
    return { phase: 'sort', picture: picture.id, room: fact.room, why: broken?.why ?? 'found', breeze };
  }
  return { phase: 'room', room: sureRooms(hunt)[0] ?? null };
}

// ------------------------------------------------------------------ fairness and gems

/**
 * Whether a cave is fair: from the way in, keep entering rooms that are sure
 * safe until none are left, and see whether the treasure was reached.
 * Entering a sure-safe room only ever adds clues, so this is the same as
 * asking whether any all-sure route exists.
 */
export function isFair(level: Pick<Level, 'size' | 'holes' | 'rumbles'>, cave: Cave): boolean {
  const size = level.size;
  const treasure = treasureRoom(size);
  const facts: Fact[] = [visitFact(cave, size, WAY_IN)];
  const visited: Room[] = [WAY_IN];
  for (;;) {
    if (hasRoom(visited, treasure)) return true;
    const standing = standingPictures(level, facts);
    const next = allRooms(size).find(
      (room) =>
        !hasRoom(visited, room) &&
        visited.some((seen) => isNextTo(seen, room)) &&
        verdictIn(standing, room, level.rumbles).kind === 'safe',
    );
    if (!next) return false;
    facts.push(visitFact(cave, size, next));
    visited.push(next);
  }
}

/** Three gems for no maybe steps, two for one, one for more. */
export function gemsFor(maybeSteps: number): 1 | 2 | 3 {
  if (maybeSteps <= 0) return 3;
  if (maybeSteps === 1) return 2;
  return 1;
}
