/**
 * Where things stand in the scene, for each window shape, from the mock.
 *
 * `area` is where the frame stands: its centre, its bottom, the room it has
 * and the largest square. The frame grows to fill it, so 2×2, 2×3 and 3×3
 * all use the space. `owl` and `cam` are where Owl and the camera stand
 * (x, y, scale); `easel` is the photo to take (x, y, scale, tilt). The
 * scenery bleeds far past the edges, so no window shape shows bars.
 */
import type { Level } from '../logic/levels';
import { squares } from '../logic/levels';
import type { FrameBox } from '../art/scenery';

export type Mode = 'wide' | 'portrait' | 'short';

export interface Layout {
  readonly viewBox: string;
  readonly area: { readonly cx: number; readonly bottom: number; readonly w: number; readonly h: number; readonly tmax: number };
  readonly ground: number;
  readonly owl: readonly [number, number, number];
  readonly cam: readonly [number, number, number];
  readonly easel: readonly [number, number, number, number];
  readonly sun: readonly [number, number];
}

export const LAYOUTS: Record<Mode, Layout> = {
  wide: { viewBox: '0 0 1200 590', area: { cx: 604, bottom: 548, w: 552, h: 430, tmax: 160 }, ground: 470, owl: [92, 566, 1], cam: [238, 570, 1], easel: [1012, 330, 1, 3], sun: [1110, 60] },
  portrait: {
    viewBox: '220 -20 760 880',
    area: { cx: 600, bottom: 600, w: 720, h: 610, tmax: 210 },
    ground: 640,
    owl: [316, 850, 0.82],
    cam: [448, 852, 0.82],
    easel: [838, 742, 0.9, -3],
    sun: [920, 30],
  },
  short: { viewBox: '130 30 940 560', area: { cx: 612, bottom: 560, w: 470, h: 400, tmax: 150 }, ground: 480, owl: [194, 572, 0.8], cam: [316, 576, 0.8], easel: [990, 360, 0.75, 3], sun: [1000, 80] },
};

/** The gap between squares and the frame's padding. */
const GAP = 8;
const PAD = 26;

export interface Frame extends FrameBox {
  readonly gap: number;
}

/** Sizes the squares so the board fills the frame's area. */
export function frameFor(layout: Layout, level: Level): Frame {
  const A = layout.area;
  const tile = Math.floor(Math.min(A.tmax, (A.w - 2 * PAD - (level.cols - 1) * GAP) / level.cols, (A.h - 2 * PAD - (level.rows - 1) * GAP) / level.rows));
  const width = level.cols * tile + (level.cols - 1) * GAP + 2 * PAD;
  const height = level.rows * tile + (level.rows - 1) * GAP + 2 * PAD;
  return { tile, gap: GAP, pad: PAD, x0: A.cx - width / 2, y0: A.bottom - height, width, height };
}

/** The top-left corner of square `i`. */
export function cellXY(frame: Frame, level: Level, i: number): [number, number] {
  return [frame.x0 + frame.pad + (i % level.cols) * (frame.tile + frame.gap), frame.y0 + frame.pad + Math.floor(i / level.cols) * (frame.tile + frame.gap)];
}

export function allCells(frame: Frame, level: Level): [number, number][] {
  return Array.from({ length: squares(level) }, (_, i) => cellXY(frame, level, i));
}
