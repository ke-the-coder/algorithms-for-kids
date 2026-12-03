/**
 * The yard's geometry, and motion along the rails.
 *
 * Three tracks: the train's (top right, y = 382), the siding (left, y = 482,
 * with its way out at x = 486) and the waiting track (bottom right, y = 582).
 * Two curves join the siding's way out to the other two at x = 626.
 *
 * A route is a list of pieces of track; `at(s)` says where a carriage is
 * after rolling `s` along it, and how much it tilts, so a carriage follows
 * the rails round the curves, curves included.
 */

/** Rail heights: the train's track, the siding, the waiting track. */
export const D = 382;
export const S = 482;
export const A = 582;
/** The siding's way out, where the curves meet the straights, and the buffer stop's face. */
export const PX = 486;
export const QX = 626;
export const BUF = 48;
/** The engine's rear coupler, and the engine's size. */
export const ENGINE_X = 1050;
export const ENGINE_U = 130;
/** Where a carriage starts when it rolls out of the tunnel. */
export const TUNNEL_X = 1260;

/** A carriage's size: 118 for up to 3 carriages, 96 for 4, so 4 fit on every track. */
export function carSize(cars: number): number {
  return cars >= 4 ? 96 : 118;
}

/** The yard for a number of carriages: where each slot on each track is. */
export class Geometry {
  readonly u: number;
  /** Carriage centres are this far apart. */
  readonly pitch: number;
  /** Half a carriage, couplers included. */
  readonly half: number;

  constructor(cars: number) {
    this.u = carSize(cars);
    this.pitch = 1.08 * this.u + 2;
    this.half = 0.54 * this.u;
  }

  /** The k-th slot in the siding, from the buffer stop. */
  sidingX(k: number): number {
    return BUF + this.half + 2 + k * this.pitch;
  }

  /** The k-th slot on the waiting track, from the front. */
  waitingX(k: number): number {
    return QX + this.half + 4 + k * this.pitch;
  }

  /** The k-th slot on the train, from the engine back. */
  trainX(k: number): number {
    return ENGINE_X - this.half - 2 - k * this.pitch;
  }
}

/** Where a carriage is: x, y and how much it tilts, in degrees. */
export type Pose = readonly [number, number, number];

export interface Piece {
  readonly len: number;
  at(s: number): Pose;
}

export interface Route extends Piece {
  readonly pieces: readonly Piece[];
}

export function line(x0: number, y0: number, x1: number, y1: number): Piece {
  const len = Math.hypot(x1 - x0, y1 - y0);
  return {
    len,
    at: (s) => {
      const k = len ? s / len : 0;
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0];
    },
  };
}

/** A tilt that never turns a carriage upside down, whichever way it rolls. */
function tilt(dx: number, dy: number): number {
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  return angle;
}

type P = readonly [number, number];

/** A cubic Bézier curve, measured so a carriage rolls along it at an even speed. */
export function bezier(p0: P, p1: P, p2: P, p3: P): Piece {
  const point = (t: number): P => {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
  };
  const slope = (t: number): P => {
    const u = 1 - t;
    return [
      3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
      3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
    ];
  };
  const N = 64;
  const lengths = [0];
  let previous = point(0);
  let total = 0;
  for (let i = 1; i <= N; i += 1) {
    const p = point(i / N);
    total += Math.hypot(p[0] - previous[0], p[1] - previous[1]);
    lengths.push(total);
    previous = p;
  }
  return {
    len: total,
    at: (distance) => {
      const s = Math.max(0, Math.min(total, distance));
      let j = 1;
      while (j < N && lengths[j] < s) j += 1;
      const span = lengths[j] - lengths[j - 1];
      const t = (j - 1 + (span ? (s - lengths[j - 1]) / span : 0)) / N;
      const p = point(t);
      const d = slope(t);
      return [p[0], p[1], tilt(d[0], d[1])];
    },
  };
}

export function reverse(piece: Piece): Piece {
  return { len: piece.len, at: (s) => piece.at(piece.len - s) };
}

export function route(pieces: readonly Piece[]): Route {
  const len = pieces.reduce((sum, piece) => sum + piece.len, 0);
  return {
    pieces,
    len,
    at: (distance) => {
      let s = distance;
      for (let i = 0; i < pieces.length; i += 1) {
        if (s <= pieces[i].len || i === pieces.length - 1) return pieces[i].at(Math.min(s, pieces[i].len));
        s -= pieces[i].len;
      }
      return pieces[pieces.length - 1].at(0);
    },
  };
}

/** The first stretch of a route, from `a` to `b` along it. */
export function part(whole: Piece, a: number, b: number): Route {
  return route([{ len: b - a, at: (s) => whole.at(a + s) }]);
}

/** The curve from the siding's way out up to the train's track, and down to the waiting track. */
export const UP = bezier([PX, S], [PX + 40, S], [QX - 40, D], [QX, D]);
export const DOWN = bezier([PX, S], [PX + 40, S], [QX - 40, A], [QX, A]);

/** "In": from the front of the waiting line, round the curve, into the siding's next slot. */
export function inRoute(g: Geometry, sidingLength: number): Route {
  return route([line(g.waitingX(0), A, QX, A), reverse(DOWN), line(PX, S, g.sidingX(sidingLength), S)]);
}

/** "Out": from the siding's slot nearest the way out, up the curve, onto the back of the train. */
export function outRoute(g: Geometry, sidingLength: number, trainLength: number): Route {
  return route([line(g.sidingX(sidingLength - 1), S, PX, S), UP, line(QX, D, g.trainX(trainLength), D)]);
}

/** How far along an "out" route a refused carriage gets before it stops: partway up the curve. */
export function notYetStop(out: Route): number {
  return out.pieces[0].len + UP.len * 0.55;
}

/** Undoing an "in": back out of the siding, round the curve, to the front of the waiting line. */
export function undoInRoute(g: Geometry, sidingLength: number): Route {
  return route([line(g.sidingX(sidingLength - 1), S, PX, S), DOWN, line(QX, A, g.waitingX(0), A)]);
}

/** Undoing an "out": off the back of the train, down the curve, into the siding's next slot. */
export function undoOutRoute(g: Geometry, sidingLength: number, trainLength: number): Route {
  return route([line(g.trainX(trainLength - 1), D, QX, D), reverse(UP), line(PX, S, g.sidingX(sidingLength), S)]);
}

/** Along a straight track, from one x to another. */
export function along(y: number, x0: number, x1: number): Route {
  return route([line(x0, y, x1, y)]);
}

/** Smooth start and stop: a carriage eases away and eases to a stop. */
export function ease(k: number): number {
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
}
