/**
 * Union-find: which islands are joined, and the colour each group flies.
 *
 * Every island starts in a group of its own, with its own flag. When a bridge
 * joins two groups, the smaller one takes the bigger one's colour (union by
 * size). In a tie, Harbour's group wins if it is one of the two, otherwise the
 * group of the rope's first island. The map shows exactly the same colours.
 */
import type { Flag, IslandId, Level } from './levels';

export class Groups {
  private readonly parent = new Map<IslandId, IslandId>();
  private readonly sizes = new Map<IslandId, number>();
  private readonly flags = new Map<IslandId, Flag>();

  constructor(private readonly level: Level) {
    for (const island of level.islands) {
      this.parent.set(island.id, island.id);
      this.sizes.set(island.id, 1);
      this.flags.set(island.id, island.flag);
    }
  }

  find(id: IslandId): IslandId {
    let x = id;
    for (;;) {
      const up = this.parent.get(x);
      if (up === undefined) throw new Error(`No island ${id}`);
      if (up === x) return x;
      x = up;
    }
  }

  same(a: IslandId, b: IslandId): boolean {
    return this.find(a) === this.find(b);
  }

  size(id: IslandId): number {
    return this.sizes.get(this.find(id)) ?? 1;
  }

  /** The colour of the island's group: the colour of the island at its root. */
  flag(id: IslandId): Flag {
    return this.flags.get(this.find(id)) as Flag;
  }

  /** Joins the groups of `a` and `b` (a rope from a to b). False when they were already joined. */
  union(a: IslandId, b: IslandId): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    const home = this.find(this.level.home);
    const sa = this.size(ra);
    const sb = this.size(rb);
    let keep = ra;
    let give = rb;
    if (sb > sa || (sb === sa && rb === home)) {
      keep = rb;
      give = ra;
    }
    this.parent.set(give, keep);
    this.sizes.set(keep, sa + sb);
    return true;
  }

  /** Each island's flag, in the level's island order. */
  colours(): Record<IslandId, Flag> {
    const out: Record<IslandId, Flag> = {};
    for (const island of this.level.islands) out[island.id] = this.flag(island.id);
    return out;
  }

  /** The islands joined to `id`, itself included, in the level's island order. */
  members(id: IslandId): IslandId[] {
    const root = this.find(id);
    return this.level.islands.map((i) => i.id).filter((other) => this.find(other) === root);
  }

  everyoneJoined(): boolean {
    return this.size(this.level.home) === this.level.islands.length;
  }
}
