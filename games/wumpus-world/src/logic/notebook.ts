/**
 * Pip's notebook: every way the cave could still be, and what that adds up to.
 *
 * There is one list per kind of thing hidden. A hole picture says where the
 * hole (or both holes) could be; a Rumbles picture says where Rumbles could
 * be. Breezes depend only on the holes and snoring only on Rumbles, so the two
 * lists can be checked separately. "A hole and Rumbles never share a room"
 * only matters once one of them has been found the hard way.
 *
 * A room is sure safe when no hole picture has a hole there and no Rumbles
 * picture has Rumbles there. Every real way the cave could be is one hole
 * picture together with one Rumbles picture, so a room that is empty in every
 * picture is empty in the real cave: the lists can call a room "maybe" that a
 * cleverer reader would know is safe, but never call a dangerous room safe.
 * The tests check that over every cave and many orders of play.
 */
import { WAY_IN, allRooms, hasRoom, isNextTo, neighbours, sameRoom, treasureRoom, type Room } from './grid';
import type { Cave, Level } from './levels';

export type Kind = 'hole' | 'rumbles';

/** What a visited room tells Pip. */
export interface Clue {
  readonly breeze: boolean;
  readonly snore: boolean;
}

/** One picture in the notebook: where it puts the hole(s), or Rumbles. */
export interface Picture {
  /** Its place in `picturesFor(level)`. */
  readonly id: number;
  readonly kind: Kind;
  readonly at: readonly Room[];
}

/** Something Pip has learned, in the order he learned it. */
export type Fact =
  /** He walked into the room and felt (or didn't feel) its clue. */
  | { readonly kind: 'visit'; readonly room: Room; readonly clue: Clue }
  /** He found what was in the room the hard way: fell into the hole, or woke Rumbles. */
  | { readonly kind: 'found'; readonly room: Room; readonly what: Kind };

/** What is in a room of the real cave, if anything. */
export function holdsIn(cave: Cave, room: Room): Kind | null {
  if (hasRoom(cave.holes, room)) return 'hole';
  if (sameRoom(cave.rumbles, room)) return 'rumbles';
  return null;
}

/** A breeze if a hole is next door, snoring if Rumbles is next door. Corners never count. */
export function clueIn(cave: Cave, size: number, room: Room): Clue {
  let breeze = false;
  let snore = false;
  for (const next of neighbours(size, room)) {
    if (hasRoom(cave.holes, next)) breeze = true;
    if (sameRoom(cave.rumbles, next)) snore = true;
  }
  return { breeze, snore };
}

export function visitFact(cave: Cave, size: number, room: Room): Fact {
  return { kind: 'visit', room, clue: clueIn(cave, size, room) };
}

function combinations<T>(items: readonly T[], count: number): T[][] {
  const out: T[][] = [];
  const pick = (from: number, chosen: T[]) => {
    if (chosen.length === count) {
      out.push(chosen.slice());
      return;
    }
    for (let index = from; index < items.length; index += 1) {
      chosen.push(items[index]);
      pick(index + 1, chosen);
      chosen.pop();
    }
  };
  pick(0, []);
  return out;
}

/** The rooms that could hide something: all but the way in and the treasure. */
export function hidingRooms(size: number): Room[] {
  const treasure = treasureRoom(size);
  return allRooms(size).filter((room) => !sameRoom(room, WAY_IN) && !sameRoom(room, treasure));
}

const pictureCache = new Map<string, readonly Picture[]>();

/**
 * Every picture for a level before any clue: every way to put that many
 * holes in the rooms that could hide them, then every room for Rumbles.
 * Both in row-by-row order.
 */
export function picturesFor(level: Pick<Level, 'size' | 'holes' | 'rumbles'>): readonly Picture[] {
  const key = `${level.size}:${level.holes}:${level.rumbles}`;
  const cached = pictureCache.get(key);
  if (cached) return cached;
  const rooms = hidingRooms(level.size);
  const out: Picture[] = [];
  for (const at of combinations(rooms, level.holes)) out.push({ id: out.length, kind: 'hole', at });
  if (level.rumbles) for (const room of rooms) out.push({ id: out.length, kind: 'rumbles', at: [room] });
  pictureCache.set(key, out);
  return out;
}

/**
 * Why a picture doesn't fit a fact:
 * - `here`: it puts something in a room Pip has been in (and found empty);
 * - `missing`: the room has a clue, but the picture has nothing next to it;
 * - `extra`: the room has no clue, but the picture has something next to it;
 * - `found`: it disagrees with what Pip found the hard way.
 */
export type BreakWhy = 'here' | 'missing' | 'extra' | 'found';

export interface Break {
  /** Which fact it breaks first: its place in the list of facts. */
  readonly index: number;
  readonly room: Room;
  readonly why: BreakWhy;
}

/** Whether a picture agrees with one fact, and if not, why. */
export function breaksFact(picture: Picture, fact: Fact): BreakWhy | null {
  const has = hasRoom(picture.at, fact.room);
  if (fact.kind === 'found') return (fact.what === picture.kind) === has ? null : 'found';
  if (has) return 'here';
  const near = picture.at.some((spot) => isNextTo(spot, fact.room));
  const clue = picture.kind === 'hole' ? fact.clue.breeze : fact.clue.snore;
  if (near === clue) return null;
  return clue ? 'missing' : 'extra';
}

/** The first fact, in the order Pip learned them, that a picture disagrees with; null if it fits them all. */
export function firstBreak(picture: Picture, facts: readonly Fact[]): Break | null {
  for (let index = 0; index < facts.length; index += 1) {
    const why = breaksFact(picture, facts[index]);
    if (why) return { index, room: facts[index].room, why };
  }
  return null;
}

export function fits(picture: Picture, facts: readonly Fact[]): boolean {
  return firstBreak(picture, facts) === null;
}

/** The pictures that fit every fact, in their list order. */
export function standingPictures(level: Pick<Level, 'size' | 'holes' | 'rumbles'>, facts: readonly Fact[]): Picture[] {
  return picturesFor(level).filter((picture) => fits(picture, facts));
}

/** For one list: how many pictures put something in the room, out of how many pictures. */
export interface Tally {
  readonly count: number;
  readonly of: number;
}

export type VerdictKind = 'safe' | 'maybe' | 'sureHole' | 'sureRumbles';

export interface Verdict {
  readonly kind: VerdictKind;
  /** The list that decides it: for a maybe in both lists, the hole. */
  readonly about: Kind;
  readonly hole: Tally;
  /** Null on levels without Rumbles. */
  readonly rumbles: Tally | null;
}

/** Sure safe, maybe, sure hole or sure monster: the room looked at in every picture still standing. */
export function verdictIn(standing: readonly Picture[], room: Room, withRumbles: boolean): Verdict {
  let holeCount = 0;
  let holeOf = 0;
  let rumblesCount = 0;
  let rumblesOf = 0;
  for (const picture of standing) {
    const has = hasRoom(picture.at, room);
    if (picture.kind === 'hole') {
      holeOf += 1;
      if (has) holeCount += 1;
    } else {
      rumblesOf += 1;
      if (has) rumblesCount += 1;
    }
  }
  const hole = { count: holeCount, of: holeOf };
  const rumbles = withRumbles ? { count: rumblesCount, of: rumblesOf } : null;
  if (holeOf > 0 && holeCount === holeOf) return { kind: 'sureHole', about: 'hole', hole, rumbles };
  if (rumbles && rumblesOf > 0 && rumblesCount === rumblesOf) return { kind: 'sureRumbles', about: 'rumbles', hole, rumbles };
  if (holeCount > 0) return { kind: 'maybe', about: 'hole', hole, rumbles };
  if (rumblesCount > 0) return { kind: 'maybe', about: 'rumbles', hole, rumbles };
  return { kind: 'safe', about: 'hole', hole, rumbles };
}

export function verdictFor(level: Pick<Level, 'size' | 'holes' | 'rumbles'>, facts: readonly Fact[], room: Room): Verdict {
  return verdictIn(standingPictures(level, facts), room, level.rumbles);
}

/** Whether a picture is the real cave's: its holes are the real holes, or its Rumbles is the real Rumbles. */
export function isReal(picture: Picture, cave: Cave): boolean {
  if (picture.kind === 'rumbles') return sameRoom(picture.at[0], cave.rumbles);
  return picture.at.length === cave.holes.length && picture.at.every((room) => hasRoom(cave.holes, room));
}
