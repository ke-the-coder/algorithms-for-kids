/**
 * Where things sit in the lagoon, worked out from a level's data: each rope's
 * curve from island edge to island edge (with a slight sag) and its price tag
 * at the middle, each island's bunny, flag and name label, the raft's outline,
 * and the crop of the scene for phones. Pure numbers, so the tests can check
 * that nothing crowds anything else.
 */
import { islandOf, type Island, type IslandId, type Kind, type Level } from './levels';

export type Point = readonly [number, number];

export const q = (v: number): number => Math.round(v * 10) / 10;

/** How far each landmark reaches above its island's centre, in scene units. */
const TOP: Readonly<Record<Kind, number>> = {
  harbour: 58,
  pine: 74,
  carrot: 40,
  flower: 40,
  mushroom: 50,
  lighthouse: 86,
  apple: 74,
  windmill: 92,
  strawberry: 36,
  palm: 82,
  gull: 48,
};

export const isRock = (island: Island): boolean => island.kind === 'lighthouse' || island.kind === 'gull';

/** How high the island's drawing reaches above its centre: its landmark, or its bunny and flag. */
export function topOf(island: Island): number {
  return Math.max(TOP[island.kind], 50);
}

export interface RopeCurve {
  readonly p0: Point;
  readonly c: Point;
  readonly p2: Point;
  readonly mid: Point;
  /** Unit vector from p0 to p2, and its normal. */
  readonly u: Point;
  readonly n: Point;
  readonly len: number;
  readonly d: string;
}

const pt = (p: Point): string => `${p[0]},${p[1]}`;

/** Where the line from A's centre towards B leaves A's sandy edge. */
function edgePoint(A: Island, B: Island): Point {
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const L = Math.hypot(dx, dy);
  const ux = dx / L;
  const uy = dy / L;
  const k = 1 / Math.sqrt((ux / (A.rx * 0.84)) ** 2 + (uy / (A.ry * 0.84)) ** 2);
  return [q(A.x + ux * k), q(A.y + uy * k)];
}

const curveCache = new WeakMap<Level, RopeCurve[]>();

/** Every rope's curve: from island edge to island edge, sagging a little (more for flatter, longer ropes). */
export function ropeCurves(level: Level): RopeCurve[] {
  const cached = curveCache.get(level);
  if (cached) return cached;
  const curves = level.ropes.map((rope) => {
    const A = islandOf(level, rope.a);
    const B = islandOf(level, rope.b);
    const p0 = edgePoint(A, B);
    const p2 = edgePoint(B, A);
    const dx = p2[0] - p0[0];
    const dy = p2[1] - p0[1];
    const len = Math.hypot(dx, dy);
    const sag = ((10 + len * 0.06) * Math.abs(dx)) / len;
    const c: Point = [q((p0[0] + p2[0]) / 2), q((p0[1] + p2[1]) / 2 + sag)];
    const mid: Point = [q((p0[0] + 2 * c[0] + p2[0]) / 4), q((p0[1] + 2 * c[1] + p2[1]) / 4)];
    const u: Point = [dx / len, dy / len];
    return { p0, c, p2, mid, u, n: [-u[1], u[0]] as Point, len, d: `M${pt(p0)}Q${pt(c)} ${pt(p2)}` };
  });
  curveCache.set(level, curves);
  return curves;
}

/** The same curve, moved sideways by `o` (a bridge's rope rails). */
export function offsetPath(g: RopeCurve, o: number): string {
  const f = (p: Point) => `${q(p[0] + g.n[0] * o)},${q(p[1] + g.n[1] * o)}`;
  return `M${f(g.p0)}Q${f(g.c)} ${f(g.p2)}`;
}

/** A point along the curve, t from 0 (p0) to 1 (p2). */
export function along(g: RopeCurve, t: number): Point {
  const s = 1 - t;
  return [q(s * s * g.p0[0] + 2 * s * t * g.c[0] + t * t * g.p2[0]), q(s * s * g.p0[1] + 2 * s * t * g.c[1] + t * t * g.p2[1])];
}

/** The bunny stands on the right of an island and the flag on the left; on a rock, the other way round. */
export function bunnySpot(island: Island): Point {
  const s = island.rx / 72;
  return isRock(island) ? [island.x - 27, island.y + 6] : [q(island.x + 30 * s), island.y + 8];
}

export function flagSpot(island: Island): Point {
  const s = island.rx / 72;
  return isRock(island) ? [island.x + 30, island.y + 6] : [q(island.x - 46 * s), island.y + 8];
}

export function labelSide(island: Island): 'above' | 'below' {
  return island.label ?? (island.y < 350 ? 'above' : 'below');
}

/** The centre of an island's name label. */
export function labelSpot(island: Island): Point {
  const x = island.x + (island.labelDx ?? 0);
  return labelSide(island) === 'above' ? [x, island.y - Math.max(topOf(island), 70) - 30] : [x, island.y + island.ry + 24];
}

/** A name label's width in scene units, as the scene draws it. */
export function labelWidth(text: string, zh: boolean): number {
  return Math.round((zh ? [...text].length * 17 : text.length * 9.6) + 46);
}

export const LABEL_HEIGHT = 28;

// ------------------------------------------------------------------ shapes, for checking nothing crowds anything

export type Shape =
  | { readonly kind: 'ellipse'; readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number }
  | { readonly kind: 'rect'; readonly x: number; readonly y: number; readonly w: number; readonly h: number };

const ellipse = (cx: number, cy: number, rx: number, ry: number): Shape => ({ kind: 'ellipse', cx, cy, rx, ry });
const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h });

export function inside(shape: Shape, x: number, y: number): boolean {
  if (shape.kind === 'ellipse') return ((x - shape.cx) / shape.rx) ** 2 + ((y - shape.cy) / shape.ry) ** 2 <= 1;
  return x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h;
}

/** Whether two sets of shapes overlap, by sampling the first set every few units. */
export function overlaps(a: readonly Shape[], b: readonly Shape[], stepSize = 3): boolean {
  for (const s of a) {
    const box = s.kind === 'ellipse' ? { x: s.cx - s.rx, y: s.cy - s.ry, w: s.rx * 2, h: s.ry * 2 } : s;
    for (let x = box.x; x <= box.x + box.w; x += stepSize) {
      for (let y = box.y; y <= box.y + box.h; y += stepSize) {
        if (inside(s, x, y) && b.some((o) => inside(o, x, y))) return true;
      }
    }
  }
  return false;
}

/**
 * An island as drawn: its sandy oval, its landmark (left of centre on an
 * island, in the middle of a rock), and its flag and bunny standing on top.
 */
export function islandShapes(island: Island): Shape[] {
  const { x, y, rx, ry } = island;
  const base = ellipse(x, y, rx, ry);
  const people = rect(x - rx * 0.78, y - 50, rx * 1.56, 50);
  const landmark = isRock(island) ? rect(x - 22, y - TOP[island.kind], 44, TOP[island.kind]) : rect(x - rx * 0.8, y - TOP[island.kind], rx * 0.95, TOP[island.kind]);
  return [base, people, landmark];
}

/** Captain Otter on her raft at a spot (the raft's middle at the waterline), drawn at 0.85 scale. */
export function raftShapes(at: Point): Shape[] {
  const [x, y] = at;
  return [
    // The logs, the coil of rope, Captain Otter (cap to tail), and her paddle.
    rect(x - 50, y - 17, 100, 25),
    ellipse(x + 26, y - 22, 18, 10),
    ellipse(x - 20, y - 51, 18, 37),
    rect(x - 63, y - 32, 22, 36),
  ];
}

/** A price tag: the offer's is the biggest. */
export function tagShapes(level: Level, rope: number, scale = 1.32): Shape[] {
  const m = ropeCurves(level)[rope].mid;
  return [rect(m[0] - 30 * scale, m[1] - 15 * scale, 60 * scale, 30 * scale)];
}

export function labelShapes(island: Island, width: number): Shape[] {
  const [x, y] = labelSpot(island);
  return [rect(x - width / 2, y - LABEL_HEIGHT / 2, width, LABEL_HEIGHT)];
}

// ------------------------------------------------------------------ the crop for phones

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/**
 * The part of the scene to show on phones: every island with its landmark and
 * label, and every spot the raft can wait at, plus a little sea round it.
 * `widest` gives the widest label each island can have (in either language).
 */
export function cropBox(level: Level, widest: (id: IslandId) => number, pad = 14): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const take = (x: number, y: number) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const island of level.islands) {
    take(island.x - island.rx * 1.24, island.y + island.ry * 1.38);
    take(island.x + island.rx * 1.24, island.y - topOf(island));
    const [lx, ly] = labelSpot(island);
    const w = widest(island.id);
    take(lx - w / 2, ly - LABEL_HEIGHT / 2);
    take(lx + w / 2, ly + LABEL_HEIGHT / 2);
  }
  for (const at of [...level.raft, level.raftHome]) {
    take(at[0] - 64, at[1] - 92);
    take(at[0] + 54, at[1] + 16);
  }
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(1200, x1 + pad);
  y1 = Math.min(590, y1 + pad);
  return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
}
