/**
 * The game is just the list of the child's choices, one per rope Captain Otter
 * has brought: build it, or no thanks. Everything else (the bridges, the
 * shells spent, the flags, the rope on offer, what is still on the raft) is
 * worked out by replaying that list from the start. Undo drops the last
 * choice.
 *
 * Two choices stop the game straight away:
 * - building a rope between islands that are already joined makes a loop;
 * - saying no thanks when, afterwards, some island can no longer reach
 *   Harbour on the bridges plus the ropes still to come cuts that island off.
 */
import { Groups } from './groups';
import { offerOrder, type Choice, type Flag, type IslandId, type Level } from './levels';
import { pathBetween, reachableFrom, type Path } from './paths';

export interface Position {
  readonly level: Level;
  readonly choices: readonly Choice[];
  /** The order Captain Otter brings the ropes in. */
  readonly order: readonly number[];
  /** The bridges, in the order they were built. */
  readonly built: readonly number[];
  /** The ropes let go, in order. */
  readonly passed: readonly number[];
  /** Bridges that were built although their islands were already joined (kept loops). */
  readonly loops: readonly number[];
  readonly spent: number;
  /** The rope on offer, or null when everyone is joined. */
  readonly offer: number | null;
  /** The rope on offer and the ropes after it. Empty once everyone is joined: the rest never came. */
  readonly coming: readonly number[];
  /** The ropes after the one on offer. */
  readonly later: readonly number[];
  readonly joined: boolean;
  readonly groups: Groups;
}

export type Mistake =
  | { readonly kind: 'loop'; readonly rope: number; readonly path: Path }
  | { readonly kind: 'strand'; readonly rope: number; readonly islands: readonly IslandId[] };

export function replay(level: Level, choices: readonly Choice[]): Position {
  const order = offerOrder(level);
  const groups = new Groups(level);
  const built: number[] = [];
  const passed: number[] = [];
  const loops: number[] = [];
  let spent = 0;
  choices.forEach((choice, k) => {
    if (groups.everyoneJoined() || k >= order.length) throw new Error('No rope on offer');
    const i = order[k];
    const rope = level.ropes[i];
    if (choice === 'build') {
      if (!groups.union(rope.a, rope.b)) loops.push(i);
      built.push(i);
      spent += rope.price;
    } else passed.push(i);
  });
  const joined = groups.everyoneJoined();
  const step = choices.length;
  const offer = !joined && step < order.length ? order[step] : null;
  return {
    level,
    choices: [...choices],
    order,
    built,
    passed,
    loops,
    spent,
    offer,
    coming: joined ? [] : order.slice(step),
    later: joined ? [] : order.slice(step + 1),
    joined,
    groups,
  };
}

export const start = (level: Level): Position => replay(level, []);

/** Islands that can no longer reach Harbour on the bridges plus the ropes still to come. */
export function cutOff(position: Position): IslandId[] {
  const { level } = position;
  const allowed = [...position.built, ...position.coming];
  const reach = reachableFrom(level, level.home, allowed);
  return level.islands.map((i) => i.id).filter((id) => !reach.has(id));
}

/** The mistake the last choice made, if it made one. */
export function mistakeOf(level: Level, choices: readonly Choice[]): Mistake | null {
  if (choices.length === 0) return null;
  const before = replay(level, choices.slice(0, -1));
  const i = before.offer;
  if (i === null) return null;
  const rope = level.ropes[i];
  if (choices[choices.length - 1] === 'build') {
    if (!before.groups.same(rope.a, rope.b)) return null;
    const path = pathBetween(level, rope.a, rope.b, before.built);
    return path ? { kind: 'loop', rope: i, path } : null;
  }
  const off = cutOff(replay(level, choices));
  return off.length ? { kind: 'strand', rope: i, islands: off } : null;
}

export interface Decision {
  readonly position: Position;
  readonly mistake: Mistake | null;
  /** For a build that joins two groups: the islands whose flags change, nearest the new bridge first. */
  readonly flips: readonly IslandId[];
}

export function decide(level: Level, choices: readonly Choice[], choice: Choice): Decision {
  const before = replay(level, choices);
  if (before.offer === null) throw new Error('No rope on offer');
  const next = [...choices, choice];
  const position = replay(level, next);
  return { position, mistake: mistakeOf(level, next), flips: choice === 'build' ? flagChanges(before, position, before.offer) : [] };
}

/**
 * The islands whose flag colour changed between two positions, ordered by how
 * many bridges they are from the new bridge (so the flips run outwards).
 */
export function flagChanges(before: Position, after: Position, rope: number): IslandId[] {
  const level = after.level;
  const was = before.groups.colours();
  const now = after.groups.colours();
  const changed = new Set(level.islands.map((i) => i.id).filter((id) => was[id] !== now[id]));
  if (changed.size === 0) return [];
  const r = level.ropes[rope];
  const startAt = changed.has(r.a) ? r.a : r.b;
  const ordered: IslandId[] = [];
  const seen = new Set([startAt]);
  const queue = [startAt];
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head];
    if (changed.has(id)) ordered.push(id);
    for (const i of after.built) {
      const b = level.ropes[i];
      const other = b.a === id ? b.b : b.b === id ? b.a : null;
      if (other && !seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  for (const id of changed) if (!ordered.includes(id)) ordered.push(id);
  return ordered;
}

export function flagOf(position: Position, id: IslandId): Flag {
  return position.groups.flag(id);
}
