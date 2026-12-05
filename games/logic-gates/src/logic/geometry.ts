/**
 * Where wires plug in, and reading a wire's path back into straight runs and
 * its hop. Used by the tests that check the wiring, and by the scene.
 */
import type { Input, Lamp, Level, Spot, Wire } from './types';

export type Point = readonly [number, number];

/** Square spots: the dashed box is 92 × 72; round ones a circle of radius 27. */
export const SQUARE_HALF: Point = [46, 36];
export const ROUND_R = 27;

export const inputPin = (input: Input): Point => [input.x, input.y + 34];

/** Where wire k (0 left, 1 right) comes in to a spot. */
export function spotIn(spot: Spot, k: number): Point {
  if (spot.shape === 'round') return [spot.x, spot.y + 25];
  return [spot.x + (k === 0 ? -22 : 22), spot.y + 37];
}

export function spotOut(spot: Spot): Point {
  return spot.shape === 'round' ? [spot.x, spot.y - 25] : [spot.x, spot.y - 37];
}

export const lampPin = (lamp: Lamp): Point => [lamp.x, lamp.y];

/** A spot's box: [left, top, right, bottom]. */
export function spotBox(spot: Spot, pad = 0): [number, number, number, number] {
  const [hx, hy] = spot.shape === 'round' ? [ROUND_R, ROUND_R] : SQUARE_HALF;
  return [spot.x - hx - pad, spot.y - hy - pad, spot.x + hx + pad, spot.y + hy + pad];
}

export interface Run {
  readonly from: Point;
  readonly to: Point;
  /** A hop: a half circle over another wire. */
  readonly hop: boolean;
  /** Not H, V or a hop: a slanted run. */
  readonly slanted: boolean;
}

/** Reads an absolute path of M, H, V and A commands into runs. */
export function runsOf(path: string): Run[] {
  const tokens = path.match(/[MHVAL]|-?\d+(?:\.\d+)?/g) ?? [];
  const runs: Run[] = [];
  let at: Point = [0, 0];
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') at = [num(), num()];
    else if (cmd === 'H') {
      const to: Point = [num(), at[1]];
      runs.push({ from: at, to, hop: false, slanted: false });
      at = to;
    } else if (cmd === 'V') {
      const to: Point = [at[0], num()];
      runs.push({ from: at, to, hop: false, slanted: false });
      at = to;
    } else if (cmd === 'A') {
      i += 5;
      const to: Point = [num(), num()];
      runs.push({ from: at, to, hop: true, slanted: false });
      at = to;
    } else if (cmd === 'L') {
      const to: Point = [num(), num()];
      runs.push({ from: at, to, hop: false, slanted: to[0] !== at[0] && to[1] !== at[1] });
      at = to;
    } else throw new Error(`Unexpected "${cmd}" in ${path}`);
  }
  return runs;
}

export function pathStart(path: string): Point {
  const m = /^M(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(path);
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

export function pathEnd(path: string): Point {
  const runs = runsOf(path);
  return runs.length ? runs[runs.length - 1].to : pathStart(path);
}

/** Where a wire should start: under its input's switch, or at its spot's top. */
export function wireStart(level: Level, wire: Wire): Point | null {
  const input = level.inputs.find((i) => i.id === wire.from);
  if (input) return inputPin(input);
  const spot = level.spots.find((s) => s.id === wire.from);
  return spot ? spotOut(spot) : null;
}

/** Where a wire should end: its spot's wire in, or its lamp. */
export function wireEnd(level: Level, wire: Wire): Point | null {
  const spot = level.spots.find((s) => s.id === wire.to);
  if (spot) return spotIn(spot, spot.from.indexOf(wire.from));
  const lamp = level.lamps.find((l) => l.id === wire.to);
  return lamp ? lampPin(lamp) : null;
}

/** Whether a straight run passes through a box. */
export function runHitsBox(run: Run, box: readonly [number, number, number, number]): boolean {
  const [l, t, r, b] = box;
  const x1 = Math.min(run.from[0], run.to[0]);
  const x2 = Math.max(run.from[0], run.to[0]);
  const y1 = Math.min(run.from[1], run.to[1]);
  const y2 = Math.max(run.from[1], run.to[1]);
  return x2 > l && x1 < r && y2 > t && y1 < b;
}

/** Where two straight runs cross (one H, one V), or null. Touching ends don't count. */
export function crossing(a: Run, b: Run): Point | null {
  const aV = a.from[0] === a.to[0];
  const bV = b.from[0] === b.to[0];
  if (aV === bV) return null;
  const v = aV ? a : b;
  const h = aV ? b : a;
  const x = v.from[0];
  const y = h.from[1];
  const within = (p: number, q1: number, q2: number) => p > Math.min(q1, q2) && p < Math.max(q1, q2);
  return within(x, h.from[0], h.to[0]) && within(y, v.from[1], v.to[1]) ? [x, y] : null;
}
