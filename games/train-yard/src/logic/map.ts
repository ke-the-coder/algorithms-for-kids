/**
 * The yard map: every way to shunt the carriages, ignoring the picture.
 *
 * Each moment can be reached in only one way (carriages never go back to the
 * waiting track, and nothing comes off the train), so every way to shunt
 * forms a tree, and it is enumerated directly here rather than searched: from
 * each moment, "in" first, then "out". Its leaves are the trains that can be
 * made. With 3 carriages it has 22 moments and 5 trains; the 6th order has no
 * way in.
 *
 * Everything the map view draws comes from here: the moments and the lines
 * between them, where each one goes, the child's path, the trains that can't
 * be made, and the dead-end line with its note.
 */
import type { Level } from './levels';
import { allPictures } from './picture';
import { moveIn, moveOutAnyway, startYard, yardKey, yardsAlong, type Car, type Move, type Yard } from './rules';

export interface Moment {
  readonly id: number;
  readonly yard: Yard;
  /** -1 for the start. */
  readonly parent: number;
  /** The move that led here from the parent; `null` for the start. */
  readonly move: Move | null;
  readonly children: readonly number[];
  /** Moves made so far: the column. */
  readonly depth: number;
  /** Leaves are rows 0, 1, 2… in the order the search finds them; a moment sits level with the middle of its children. */
  readonly row: number;
}

export interface ShuntTree {
  readonly cars: readonly Car[];
  readonly moments: readonly Moment[];
  /** The finished trains, top to bottom. */
  readonly leaves: readonly number[];
  readonly byKey: ReadonlyMap<string, number>;
}

interface Draft {
  id: number;
  yard: Yard;
  parent: number;
  move: Move | null;
  children: number[];
  depth: number;
  row: number;
}

const trees = new Map<string, ShuntTree>();

export function shuntTree(cars: readonly Car[]): ShuntTree {
  const cacheKey = cars.join('');
  const known = trees.get(cacheKey);
  if (known) return known;
  const moments: Draft[] = [];
  const grow = (yard: Yard, parent: number, move: Move | null, depth: number): number => {
    const node: Draft = { id: moments.length, yard, parent, move, children: [], depth, row: 0 };
    moments.push(node);
    for (const step of [moveIn(yard), moveOutAnyway(yard)]) {
      if (step) node.children.push(grow(step.yard, node.id, step.move, depth + 1));
    }
    return node.id;
  };
  grow(startYard(cars), -1, null, 0);

  const leaves: number[] = [];
  const place = (id: number): void => {
    const node = moments[id];
    if (node.children.length === 0) {
      node.row = leaves.length;
      leaves.push(id);
      return;
    }
    node.children.forEach(place);
    node.row = node.children.reduce((sum, child) => sum + moments[child].row, 0) / node.children.length;
  };
  place(0);

  const byKey = new Map(moments.map((node) => [yardKey(node.yard), node.id] as const));
  const tree: ShuntTree = { cars: cars.slice(), moments, leaves, byKey };
  trees.set(cacheKey, tree);
  return tree;
}

/** How many moments in each column, from the start. */
export function columnCounts(tree: ShuntTree): number[] {
  const counts: number[] = [];
  for (const node of tree.moments) counts[node.depth] = (counts[node.depth] ?? 0) + 1;
  return counts;
}

/** The moments a game passed through, start first. */
export function pathOf(tree: ShuntTree, moves: readonly Move[]): number[] {
  return yardsAlong(startYard(tree.cars), moves).map((yard) => {
    const id = tree.byKey.get(yardKey(yard));
    if (id === undefined) throw new Error(`Not on the map: ${yardKey(yard)}`);
    return id;
  });
}

/** The trains no way leads to, in dictionary order of arrival. */
export function trainsThatCantBeMade(tree: ShuntTree): Car[][] {
  const made = new Set(tree.leaves.map((leaf) => tree.moments[leaf].yard.train.join('')));
  return allPictures(tree.cars).filter((picture) => !made.has(picture.join('')));
}

export interface DeadEnd {
  /** The moment the dead-end line starts from. */
  readonly moment: number;
  /** The carriage the train needs next, buried in the siding… */
  readonly stuck: Car;
  /** …behind this one, nearest the way out. */
  readonly behind: Car;
}

/**
 * Where a train that can't be made would have to come from: the moment with
 * the longest start of it already on the train and the next carriage it
 * needs buried in the siding. The fewest moves in, then the first found.
 */
export function deadEndFor(tree: ShuntTree, picture: readonly Car[]): DeadEnd | null {
  for (let k = picture.length - 1; k >= 0; k -= 1) {
    const start = picture.slice(0, k).join('');
    let best: Moment | null = null;
    for (const node of tree.moments) {
      const { siding, train } = node.yard;
      if (train.join('') !== start) continue;
      const at = siding.indexOf(picture[k]);
      if (at < 0 || at === siding.length - 1) continue;
      if (!best || node.depth < best.depth) best = node;
    }
    if (best) {
      const { siding } = best.yard;
      return { moment: best.id, stuck: picture[k], behind: siding[siding.length - 1] };
    }
  }
  return null;
}

// ------------------------------------------------------------------ layout

export interface Box {
  /** Centre. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type SpotKind = 'yard' | 'train' | 'dot';

export interface Spot extends Box {
  readonly kind: SpotKind;
}

export interface Ghost extends Box {
  readonly picture: readonly Car[];
  /** The level's own picture. */
  readonly mine: boolean;
  /** Drawn at this size: the 10 trains 4 carriages can't make are smaller than the ones that can be made. */
  readonly scale: number;
}

export interface DeadLine {
  readonly from: number;
  /** Index into `ghosts`. */
  readonly ghost: number;
  /** The line, from the moment to the ghost, as corners. */
  readonly points: readonly Point[];
  /** Where the ✗ goes. */
  readonly mark: Point;
  /** Where the note's first line is centred; further lines go below (or above, when `noteUp`). */
  readonly note: Point;
  readonly noteUp: boolean;
  readonly stuck: Car;
  readonly behind: Car;
}

export interface YardMap {
  readonly level: Level;
  readonly tree: ShuntTree;
  /** One per moment, by id. */
  readonly spots: readonly Spot[];
  /** Each moment's line from its parent: from the parent's right edge to its left edge. */
  readonly lines: readonly { readonly id: number; readonly from: Point; readonly to: Point }[];
  /** The child's moments, start first. */
  readonly path: readonly number[];
  /** The path ends at a finished train (a win), not at a claim. */
  readonly finished: boolean;
  readonly ghosts: readonly Ghost[];
  /** Where the pill over the trains that can't be made goes. */
  readonly ghostPill: Point | null;
  readonly deadLine: DeadLine | null;
  /** How many trains can be made, and how many orders there are. */
  readonly made: number;
  readonly orders: number;
  /** Everything drawn, with room for labels. */
  readonly bounds: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

const YARD_W = 112;
const YARD_H = 76;
const TRAIN_H = 68;
const DOT = 22;

/** A small train with its engine: wider for more carriages. */
export function trainWidth(cars: number): number {
  return 150 + Math.max(0, cars - 3) * 31;
}

/**
 * The map for a level, with the child's moves. 2 and 3 carriages are drawn as
 * in the mock: every moment a little picture, the train that can't be made
 * above the last column. 4 carriages are dots, except the start, the child's
 * path and the dead-end moment; the 10 trains that can't be made sit in a
 * band above the tree.
 */
export function yardMap(level: Level, moves: readonly Move[]): YardMap {
  const tree = shuntTree(level.cars);
  const n = level.cars.length;
  const big = n >= 4;
  const path = pathOf(tree, moves);
  const onPath = new Set(path);
  const last = tree.moments[path[path.length - 1]];
  const finished = last.children.length === 0;
  const ghostsWanted = trainsThatCantBeMade(tree);
  const mineKey = level.picture.join('');
  const mineIsGhost = ghostsWanted.some((picture) => picture.join('') === mineKey);
  // The dead-end line: always with one ghost; with many, only for the level's own picture.
  const lineFor = ghostsWanted.length === 1 ? ghostsWanted[0] : mineIsGhost ? level.picture : null;
  const dead = lineFor ? deadEndFor(tree, lineFor) : null;

  const dx = big ? 210 : 176;
  const dy = big ? YARD_H : 100;
  const x0 = 74;
  const y0 = big ? 300 : 182;
  const X = (depth: number) => x0 + depth * dx;
  const Y = (row: number) => y0 + row * dy;
  const tw = trainWidth(n);

  const spots: Spot[] = tree.moments.map((node) => {
    const x = X(node.depth);
    const y = Y(node.row);
    if (node.children.length === 0) return { x, y, w: tw, h: TRAIN_H, kind: 'train' };
    const picture = !big || node.id === 0 || onPath.has(node.id) || node.id === dead?.moment;
    return picture ? { x, y, w: YARD_W, h: YARD_H, kind: 'yard' } : { x, y, w: DOT, h: DOT, kind: 'dot' };
  });

  const lines = tree.moments
    .filter((node) => node.parent >= 0)
    .map((node) => {
      const a = spots[node.parent];
      const b = spots[node.id];
      return { id: node.id, from: { x: a.x + a.w / 2, y: a.y }, to: { x: b.x - b.w / 2, y: b.y } };
    });

  let ghosts: Ghost[] = [];
  let ghostPill: Point | null = null;
  let deadLine: DeadLine | null = null;
  const ghostScale = big ? 0.8 : 1;
  const ghostOf = (picture: readonly Car[], x: number, y: number): Ghost => ({
    picture,
    x,
    y,
    w: round(tw * ghostScale),
    h: round(TRAIN_H * ghostScale),
    mine: picture.join('') === mineKey,
    scale: ghostScale,
  });

  if (!big && ghostsWanted.length) {
    // As in the mock: above the first finished train.
    ghosts = ghostsWanted.map((picture, at) => ghostOf(picture, X(2 * n) - at * (tw + 24), Y(-1)));
    ghostPill = { x: ghosts[0].x, y: ghosts[0].y - 48 };
    if (dead) {
      const from = spots[dead.moment];
      const ghost = ghosts[0];
      const nx = from.x;
      const ny = from.y - from.h / 2 - 2;
      const gx = ghost.x - ghost.w / 2;
      const mark = { x: round((nx + 60 + gx) / 2), y: ghost.y };
      deadLine = {
        from: dead.moment,
        ghost: 0,
        points: [
          { x: nx, y: ny },
          { x: nx, y: ghost.y },
          { x: gx, y: ghost.y },
        ],
        mark,
        note: { x: mark.x, y: mark.y + 36 },
        noteUp: false,
        stuck: dead.stuck,
        behind: dead.behind,
      };
    }
  } else if (ghostsWanted.length) {
    // A band of faded trains above the tree, two rows, filled column by column, right-aligned with the finished trains.
    const columns = Math.ceil(ghostsWanted.length / 2);
    const gw = tw * ghostScale;
    const gh = TRAIN_H * ghostScale;
    const stepX = gw + 18;
    const treeTop = Y(0) - YARD_H / 2;
    // A lane for the dead-end line between the band and the tree, with room above it for the note.
    const lane = treeTop - 24;
    const lower = lane - 76 - gh / 2;
    const upper = lower - gh - 10;
    const slots = ghostsWanted.map((_, at) => ({ column: Math.floor(at / 2), up: at % 2 === 0 }));
    // The level's own picture goes in the lower row, so its line can reach it from below.
    const mine = ghostsWanted.findIndex((picture) => picture.join('') === mineKey);
    if (mine >= 0 && slots[mine].up) {
      const below = slots.findIndex((slot) => slot.column === slots[mine].column && !slot.up);
      if (below >= 0) [slots[mine], slots[below]] = [slots[below], slots[mine]];
    }
    ghosts = ghostsWanted.map((picture, at) => {
      const x = X(2 * n) - (columns - 1 - slots[at].column) * stepX;
      return ghostOf(picture, x, slots[at].up ? upper : lower);
    });
    const left = Math.min(...ghosts.map((ghost) => ghost.x));
    ghostPill = { x: round((left + X(2 * n)) / 2), y: upper - gh / 2 - 22 };
    if (dead && mine >= 0) {
      const from = spots[dead.moment];
      const ghost = ghosts[mine];
      const gap = from.x + dx / 2;
      const bottom = ghost.y + ghost.h / 2 + 4;
      const mark = { x: round((gap + ghost.x) / 2), y: lane };
      deadLine = {
        from: dead.moment,
        ghost: mine,
        points: [
          { x: from.x + from.w / 2, y: from.y },
          { x: gap, y: from.y },
          { x: gap, y: lane },
          { x: ghost.x, y: lane },
          { x: ghost.x, y: bottom },
        ],
        mark,
        note: { x: mark.x, y: lane - 44 },
        noteUp: true,
        stuck: dead.stuck,
        behind: dead.behind,
      };
    }
  }

  const boxes: Box[] = [...spots, ...ghosts];
  let minX = Math.min(...boxes.map((b) => b.x - b.w / 2));
  let maxX = Math.max(...boxes.map((b) => b.x + b.w / 2));
  let minY = Math.min(...boxes.map((b) => b.y - b.h / 2));
  let maxY = Math.max(...boxes.map((b) => b.y + b.h / 2));
  // Room for the Start, Finish and "can't be made" pills, the finish star and the step numbers.
  minY = Math.min(minY, Y(0) - (big ? 90 : 70), ghostPill ? ghostPill.y - (big ? 40 : 20) : Infinity);
  minX -= 24;
  maxX += 34;
  maxY += 30;
  return {
    level,
    tree,
    spots,
    lines,
    path,
    finished,
    ghosts,
    ghostPill,
    deadLine,
    made: tree.leaves.length,
    orders: allPictures(level.cars).length,
    bounds: { x: round(minX), y: round(minY - 10), w: round(maxX - minX), h: round(maxY - minY + 10) },
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Two boxes overlap (touching edges don't count). */
export function overlap(p: Box, r: Box): boolean {
  return Math.abs(p.x - r.x) * 2 < p.w + r.w && Math.abs(p.y - r.y) * 2 < p.h + r.h;
}
