/**
 * The bridges: write the moves in a row, and join each carriage's "in" to its
 * "out" with a bridge. A made train's bridges sit inside each other and never
 * cross, like brackets. A picture that can't be made would need two bridges
 * to cross.
 */
import type { Car, Move } from './rules';

export interface Bridge {
  readonly car: Car;
  /** The index of its "in" in the row of moves. */
  readonly from: number;
  /** The index of its "out". */
  readonly to: number;
}

/** One bridge per carriage that went in and came out again, in the order they went in. */
export function bridgesOf(moves: readonly Move[]): Bridge[] {
  const open = new Map<Car, number>();
  const bridges: Bridge[] = [];
  moves.forEach((move, at) => {
    if (move.kind === 'in') open.set(move.car, at);
    else {
      const from = open.get(move.car);
      if (from === undefined) return;
      open.delete(move.car);
      bridges.push({ car: move.car, from, to: at });
    }
  });
  return bridges.sort((p, r) => p.from - r.from);
}

/** Two bridges cross when one starts inside the other and ends outside it. */
export function cross(p: Bridge, r: Bridge): boolean {
  return (p.from < r.from && r.from < p.to && p.to < r.to) || (r.from < p.from && p.from < r.to && r.to < p.to);
}

/** Every pair of bridges that cross, each pair once, the one that starts first first. */
export function crossings(bridges: readonly Bridge[]): [Bridge, Bridge][] {
  const pairs: [Bridge, Bridge][] = [];
  for (let i = 0; i < bridges.length; i += 1) {
    for (let j = i + 1; j < bridges.length; j += 1) {
      if (cross(bridges[i], bridges[j])) {
        pairs.push(bridges[i].from < bridges[j].from ? [bridges[i], bridges[j]] : [bridges[j], bridges[i]]);
      }
    }
  }
  return pairs;
}
