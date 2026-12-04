/**
 * The rules of the bridge at night, as plain data and small functions.
 *
 * A position is who is across (one bit per friend, quick to slow) and which
 * side the lantern is on. A crossing takes one or two friends from the
 * lantern's side to the other side, the lantern goes with them, and it takes
 * the slower friend's minutes. Nobody crosses without the lantern.
 */
import type { Level } from './levels';

export type Side = 'near' | 'far';

export interface Position {
  /** Bit i set: friend i is across, by the house. */
  readonly across: number;
  /** Where the lantern is. */
  readonly light: Side;
}

export interface Crossing {
  /** Friend indexes, quick to slow. */
  readonly group: readonly number[];
  readonly minutes: number;
  readonly dir: 'over' | 'back';
}

export type Ending = 'win' | 'evenFaster' | 'outOfLight' | null;

export type TapResult =
  | { readonly kind: 'picked' | 'unpicked'; readonly picked: readonly number[] }
  /** A third friend. */
  | { readonly kind: 'tooMany'; readonly friend: number }
  /** A friend on the side without the lantern. */
  | { readonly kind: 'noLight'; readonly friend: number }
  /** After an ending. */
  | { readonly kind: 'ignored' };

export const START: Position = { across: 0, light: 'near' };

export function everyone(level: Level): number {
  return (1 << level.minutes.length) - 1;
}

export function home(level: Level): Position {
  return { across: everyone(level), light: 'far' };
}

export function isHome(level: Level, position: Position): boolean {
  return position.across === everyone(level) && position.light === 'far';
}

export function keyOf(position: Position): string {
  return `${position.across}${position.light === 'far' ? 'f' : 'n'}`;
}

export function sideOf(position: Position, friend: number): Side {
  return (position.across >> friend) & 1 ? 'far' : 'near';
}

/** The friends on one side, quick to slow. */
export function friendsOn(level: Level, position: Position, side: Side): number[] {
  return level.minutes.map((_, friend) => friend).filter((friend) => sideOf(position, friend) === side);
}

export function maskOf(group: readonly number[]): number {
  return group.reduce((mask, friend) => mask | (1 << friend), 0);
}

/** The crossing a group of friends would make from this position. The group is put quick to slow. */
export function crossingFor(level: Level, position: Position, group: readonly number[]): Crossing {
  const sorted = [...group].sort((a, b) => a - b);
  return {
    group: sorted,
    minutes: Math.max(...sorted.map((friend) => level.minutes[friend])),
    dir: position.light === 'near' ? 'over' : 'back',
  };
}

/** Every crossing that can be made from a position: each friend on the lantern's side alone, then each pair. */
export function crossings(level: Level, position: Position): Crossing[] {
  const here = friendsOn(level, position, position.light);
  const out: Crossing[] = [];
  for (let a = 0; a < here.length; a += 1) {
    out.push(crossingFor(level, position, [here[a]]));
    for (let b = a + 1; b < here.length; b += 1) out.push(crossingFor(level, position, [here[a], here[b]]));
  }
  return out;
}

export function apply(position: Position, crossing: Crossing): Position {
  return {
    across: position.across ^ maskOf(crossing.group),
    light: position.light === 'near' ? 'far' : 'near',
  };
}

/** The positions passed through, starting at the start. */
export function positionsAlong(crossingList: readonly Crossing[], from: Position = START): Position[] {
  const out = [from];
  for (const crossing of crossingList) out.push(apply(out[out.length - 1], crossing));
  return out;
}

export function minutesOf(crossingList: readonly Crossing[]): number {
  return crossingList.reduce((total, crossing) => total + crossing.minutes, 0);
}

/**
 * A tap on a friend, given who is already picked. Only friends on the
 * lantern's side can be picked, and at most two; tapping a picked friend puts
 * them back.
 */
export function tapFriend(position: Position, picked: readonly number[], friend: number, ended: boolean): TapResult {
  if (ended) return { kind: 'ignored' };
  if (sideOf(position, friend) !== position.light) return { kind: 'noLight', friend };
  if (picked.includes(friend)) return { kind: 'unpicked', picked: picked.filter((other) => other !== friend) };
  if (picked.length >= 2) return { kind: 'tooMany', friend };
  return { kind: 'picked', picked: [...picked, friend] };
}

/**
 * The ending after a crossing, if any. A crossing that has started always
 * finishes, so the minutes can run past the light.
 */
export function ending(level: Level, position: Position, used: number): Ending {
  if (isHome(level, position)) return used <= level.light ? 'win' : 'evenFaster';
  if (used >= level.light) return 'outOfLight';
  return null;
}

/** Minutes walked after the light went out. */
export function overLight(level: Level, used: number): number {
  return Math.max(0, used - level.light);
}

/** Stars for getting everyone home: 3 within the light, 2 when 1 or 2 minutes over, else 1. */
export function stars(level: Level, used: number): 1 | 2 | 3 {
  const over = overLight(level, used);
  if (over === 0) return 3;
  return over <= 2 ? 2 : 1;
}

/** With n friends there are 2 × 2ⁿ − 2 positions. */
export function positionCount(level: Level): number {
  return 2 * 2 ** level.minutes.length - 2;
}
