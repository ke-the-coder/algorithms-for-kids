/**
 * Where each picture goes on the puzzle map.
 *
 * Only positions live here. Which pictures exist, which are safe, and how
 * they connect all comes from `buildPuzzleMap`; this file just says "put that
 * one in column 3, row 0". A level without hand-tuned positions still gets a
 * usable (if plainer) arrangement from `autoSlots`.
 */
import type { PuzzleMap } from '../logic/graph';

/** A cell on the map grid: column counts from Start toward Home, row 1 is the main line. */
export interface Slot {
  readonly col: number;
  readonly row: number;
}

export interface MapSlots {
  /** Safe states by state key, dead ends by dead-end id. */
  readonly slots: Readonly<Record<string, Slot>>;
  readonly cols: number;
  readonly rows: number;
}

/**
 * The classic level, tuned by hand. State keys read "boat:farmer wolf sheep
 * cabbage", L or R each; a dead end is "state>who was in the boat".
 *
 *   col:   0        1        2        3        4        5        6
 *   row 0           dead     dead     wolf  -  sheep    dead
 *                    |        :  ....  over    back  ....
 *   row 1  dead .. START -- sheep -- farmer   only  -- farmer -- HOME
 *                    |       over     back    sheep    back
 *   row 2           dead     dead ... cabb. - sheep .. dead
 *                                     over    back
 */
const CLASSIC: Record<string, Slot> = {
  'L:LLLL': { col: 1, row: 1 }, // Start
  'R:RLRL': { col: 2, row: 1 }, // sheep across
  'L:LLRL': { col: 3, row: 1 }, // farmer back
  'R:RRRL': { col: 3, row: 0 }, // wolf across
  'R:RLRR': { col: 3, row: 2 }, // cabbage across
  'L:LRLL': { col: 4, row: 0 }, // sheep back, wolf over
  'L:LLLR': { col: 4, row: 2 }, // sheep back, cabbage over
  'R:RRLR': { col: 4, row: 1 }, // only the sheep left
  'L:LRLR': { col: 5, row: 1 }, // farmer back for the sheep
  'R:RRRR': { col: 6, row: 1 }, // Home

  'L:LLLL>farmer': { col: 0, row: 1 }, // farmer crosses alone
  'L:LLLL>cabbage+farmer': { col: 1, row: 0 }, // cabbage first
  'L:LLLL>farmer+wolf': { col: 1, row: 2 }, // wolf first
  'R:RRRL>farmer': { col: 2, row: 0 }, // rows back alone, leaving wolf and sheep
  'R:RLRR>farmer': { col: 2, row: 2 }, // rows back alone, leaving sheep and cabbage
  'L:LRLL>farmer': { col: 5, row: 0 }, // crosses alone, leaving sheep and cabbage
  'L:LLLR>farmer': { col: 5, row: 2 }, // crosses alone, leaving wolf and sheep
};

const TUNED: Record<string, Record<string, Slot>> = { classic: CLASSIC };

function extent(slots: Record<string, Slot>): MapSlots {
  const all = Object.values(slots);
  return {
    slots,
    cols: Math.max(...all.map((slot) => slot.col)) + 1,
    rows: Math.max(...all.map((slot) => slot.row)) + 1,
  };
}

/** A plain arrangement for any level: one column per crossing from Start, dead ends in between. */
export function autoSlots(map: PuzzleMap): MapSlots {
  const depth = new Map<string, number>([[map.startKey, 0]]);
  const queue = [map.startKey];
  for (let head = 0; head < queue.length; head += 1) {
    const key = queue[head];
    for (const edge of map.edges) {
      const next = edge.a === key ? edge.b : edge.b === key ? edge.a : null;
      if (next === null || depth.has(next)) continue;
      depth.set(next, depth.get(key)! + 1);
      queue.push(next);
    }
  }
  const slots: Record<string, Slot> = {};
  const used = new Map<number, number>();
  const take = (col: number): Slot => {
    const row = used.get(col) ?? 0;
    used.set(col, row + 1);
    return { col, row };
  };
  for (const node of map.nodes) slots[node.key] = take((depth.get(node.key) ?? 0) * 2);
  for (const deadEnd of map.deadEnds) slots[deadEnd.id] = take((depth.get(deadEnd.from) ?? 0) * 2 + 1);
  return extent(slots);
}

/** The hand-tuned arrangement if the level has one that matches the map exactly; otherwise the plain one. */
export function slotsFor(levelId: string, map: PuzzleMap): MapSlots {
  const tuned = TUNED[levelId];
  if (tuned) {
    const wanted = [...map.nodes.map((node) => node.key), ...map.deadEnds.map((deadEnd) => deadEnd.id)];
    const complete = wanted.every((id) => id in tuned) && Object.keys(tuned).length === wanted.length;
    if (complete) return extent(tuned);
  }
  return autoSlots(map);
}
