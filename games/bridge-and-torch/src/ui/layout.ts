/**
 * Where things stand in the scene, for each layout. Everything is drawn in a
 * 1200-wide space mirrored about x = 600: the near bank on the left, the
 * bridge, the far bank and home on the right. `bx0`/`bx1` are the bridge's
 * ends and `by` is where feet stand on the log.
 *
 * Portrait uses a shorter bridge and closer banks so the friends stay big
 * enough to tap; upright phones (narrow) shorter still.
 */
import { LANTERN_HEIGHT } from '../art/characters';
import type { Side } from '../logic/rules';

export type Mode = 'wide' | 'portrait' | 'narrow' | 'short';

export interface Geometry {
  readonly viewBox: string;
  readonly bx0: number;
  readonly bx1: number;
  readonly by: number;
  /** x, y, scale. */
  readonly house: readonly [number, number, number];
  readonly moon: readonly [number, number];
  /** Each friend's place on the near bank, by how many friends there are. Staggered so no badge is hidden. */
  readonly slots: Readonly<Record<number, readonly (readonly [number, number])[]>>;
}

const WIDE_SLOTS = {
  3: [[110, 452], [255, 446], [180, 570]],
  4: [[130, 438], [268, 434], [66, 578], [222, 582]],
  5: [[60, 436], [180, 432], [100, 580], [228, 584], [300, 428]],
} as const;

export const GEOMETRY: Record<Mode, Geometry> = {
  wide: { viewBox: '0 0 1200 590', bx0: 345, bx1: 855, by: 430, house: [1088, 402, 1], moon: [1000, 112], slots: WIDE_SLOTS },
  portrait: {
    viewBox: '170 60 860 720',
    bx0: 462,
    bx1: 738,
    by: 470,
    house: [968, 442, 0.82],
    moon: [600, 150],
    slots: {
      3: [[262, 492], [392, 488], [322, 612]],
      4: [[290, 478], [406, 474], [236, 620], [366, 624]],
      5: [[240, 478], [380, 474], [224, 620], [352, 624], [292, 744]],
    },
  },
  // Upright phones: the scene is only as wide as the phone, so the bridge is shorter and the friends stand
  // closer together, in rows down the bank, to stay big enough for a small finger.
  narrow: {
    viewBox: '235 -40 730 880',
    bx0: 525,
    bx1: 675,
    by: 470,
    house: [912, 442, 0.62],
    moon: [600, 120],
    slots: {
      3: [[315, 486], [430, 482], [372, 616]],
      4: [[318, 478], [430, 474], [300, 612], [414, 616]],
      5: [[300, 478], [414, 474], [300, 610], [414, 614], [357, 742]],
    },
  },
  short: { viewBox: '0 40 1200 560', bx0: 345, bx1: 855, by: 430, house: [1088, 402, 1], moon: [1000, 130], slots: WIDE_SLOTS },
};

export type Point = readonly [number, number];

/** A friend's place on its bank. */
export function slotPos(g: Geometry, count: number, friend: number, side: Side): Point {
  const p = g.slots[count][friend];
  return side === 'far' ? [1200 - p[0], p[1]] : [p[0], p[1]];
}

/** Waiting at the bridge head on `side`: k = 0 in front, k = 1 behind. */
export function waitPos(g: Geometry, side: Side, k: number): Point {
  return side === 'far' ? [g.bx1 - 42 + k * 84, g.by + k * 2] : [g.bx0 + 42 - k * 84, g.by + k * 2];
}

/** Where a walk ends on `side`. */
export function arrivePos(g: Geometry, side: Side, k: number): Point {
  return side === 'far' ? [g.bx1 + 42 - k * 84, g.by + k * 2] : [g.bx0 - 42 + k * 84, g.by + k * 2];
}

/** The stone the lantern rests on at each bridge head. */
export function stonePos(g: Geometry, side: Side): Point {
  return [side === 'far' ? g.bx1 + 4 : g.bx0 - 4, g.by + 52];
}

/** The lantern's origin (top of its handle) resting on its stone. */
export function restPos(g: Geometry, side: Side): Point {
  const s = stonePos(g, side);
  return [s[0], s[1] - 10 - LANTERN_HEIGHT];
}
