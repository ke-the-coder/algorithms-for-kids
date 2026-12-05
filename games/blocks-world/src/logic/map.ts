/**
 * The puzzle map: every way the blocks can stand, every crane move between
 * them, where each one is drawn, and the child's path across it.
 *
 * With 2 or 3 blocks it is a flower: everything on the ground in the middle,
 * two blocks stacked in the inner ring, towers of three outside, each tower
 * straight out from the pair it grows from. The pairs go round in an order
 * set by the picture (the pair rule below), so the finish is at the right.
 * With 4 blocks there are 73 arrangements, drawn in rings by how many blocks
 * are off the ground, each ring ordered to sit near its neighbours inside.
 */
import { reachable } from '@shared/search';
import { problemFor, distances } from './solver';
import {
  BLOCKS,
  arrangementOf,
  keyOf,
  movedBlock,
  soClose,
  stepsFrom,
  tickCount,
  type Arrangement,
  type Block,
  type Stack,
} from './rules';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface MapEdge {
  /** Indexes into `PuzzleMap.states`, with `a < b`. */
  readonly a: number;
  readonly b: number;
  /** The block that moves along it. */
  readonly block: Block;
}

export interface PuzzleMap {
  readonly blocks: readonly Block[];
  readonly layout: 'flower' | 'rings';
  readonly states: readonly Arrangement[];
  readonly keys: readonly string[];
  readonly index: ReadonlyMap<string, number>;
  readonly edges: readonly MapEdge[];
  /** Where each arrangement is drawn; the middle is (0, 0) and down is positive, as on screen. */
  readonly positions: readonly Point[];
  /** How many blocks are off the ground: 0 in the middle, then ring by ring. */
  readonly rings: readonly number[];
  /** Each arrangement's ✓ count against the picture. */
  readonly ticks: readonly number[];
  readonly movesLeft: readonly number[];
  readonly start: number;
  readonly finish: number;
  /** Everything on the ground. */
  readonly ground: number;
  /** The size of an arrangement's picture, in the same units as the positions. */
  readonly tile: { readonly w: number; readonly h: number };
}

/**
 * Flower sizes, from the mock: the inner and outer ellipses' half-widths and
 * half-heights. The outer one is a little taller than the mock's, so a tower's
 * picture never touches its pair's.
 */
export const INNER = { x: 210, y: 175 };
export const OUTER = { x: 400, y: 290 };
const FLOWER_TILE = { w: 100, h: 88 };
/** Rings for 4 blocks, by how many blocks are off the ground. */
const RING_RADII: readonly Point[] = [
  { x: 0, y: 0 },
  { x: 300, y: 230 },
  { x: 600, y: 420 },
  { x: 900, y: 620 },
];
/** Ring 2 alternates between two radii, so neighbouring pictures there never touch. */
const RING2_STAGGER = 62;
const RING_TILE = { w: 92, h: 92 };

const DEG = Math.PI / 180;
const q = (value: number): number => Math.round(value * 10) / 10;

/** The pair-rule angle for a pair (top on bottom), given the picture's tower: top T, middle M, bottom Bo. */
export function pairAngles(picture: Arrangement, blocks: readonly Block[]): Map<string, number> {
  const angles = new Map<string, number>();
  const tower = picture.reduce((tallest, stack) => (stack.length > tallest.length ? stack : tallest), picture[0]);
  if (blocks.length === 2) {
    const [bottom, top] = tower.length === 2 ? tower : blocks;
    angles.set(`${top}/${bottom}`, 0);
    angles.set(`${bottom}/${top}`, 180);
    return angles;
  }
  const [Bo, M, T] = tower.length === 3 ? tower : blocks;
  const rule: [Block, Block, number][] = [
    [M, Bo, 0],
    [M, T, 60],
    [Bo, M, 120],
    [Bo, T, 180],
    [T, M, 240],
    [T, Bo, 300],
  ];
  for (const [top, bottom, angle] of rule) angles.set(`${top}/${bottom}`, angle);
  return angles;
}

const offGround = (arrangement: Arrangement, blocks: number): number => blocks - arrangement.length;

const maps = new Map<string, PuzzleMap>();

/** The map for a level: its blocks, where it starts, and its picture. */
export function puzzleMap(blocks: readonly Block[], start: readonly Stack[], picture: Arrangement): PuzzleMap {
  const cacheKey = `${keyOf(start)}>${keyOf(picture)}`;
  const known = maps.get(cacheKey);
  if (known) return known;

  const n = blocks.length;
  const ground = arrangementOf(blocks.map((block) => [block]));
  const found = reachable(problemFor(picture), ground);
  const states = found
    .map((state) => ({ state, key: keyOf(state), ring: offGround(state, n) }))
    .sort((a, b) => a.ring - b.ring || (a.key < b.key ? -1 : 1));
  const keys = states.map((entry) => entry.key);
  const index = new Map(keys.map((key, at) => [key, at] as const));
  const edges: MapEdge[] = [];
  states.forEach(({ state }, a) => {
    for (const { step, next } of stepsFrom(state)) {
      const b = index.get(keyOf(next))!;
      if (a < b) edges.push({ a, b, block: step.block });
    }
  });
  const rings = states.map((entry) => entry.ring);
  const flower = n <= 3;
  const positions = flower
    ? flowerPositions(states.map((entry) => entry.state), picture, blocks)
    : ringPositions(states.map((entry) => entry.state), rings, edges, index.get(keyOf(picture))!);
  const left = distances(picture);
  const map: PuzzleMap = {
    blocks,
    layout: flower ? 'flower' : 'rings',
    states: states.map((entry) => entry.state),
    keys,
    index,
    edges,
    positions,
    rings,
    ticks: states.map((entry) => tickCount(entry.state, picture)),
    movesLeft: keys.map((key) => left.get(key) ?? Infinity),
    start: index.get(keyOf(start))!,
    finish: index.get(keyOf(picture))!,
    ground: index.get(keyOf(ground))!,
    tile: flower ? FLOWER_TILE : RING_TILE,
  };
  maps.set(cacheKey, map);
  return map;
}

function flowerPositions(states: readonly Arrangement[], picture: Arrangement, blocks: readonly Block[]): Point[] {
  const angles = pairAngles(picture, blocks);
  return states.map((state) => {
    const tall = state.reduce((tallest, stack) => (stack.length > tallest.length ? stack : tallest), state[0]);
    if (tall.length === 1) return { x: 0, y: 0 };
    // A pair, or a tower drawn straight out from the pair at its base.
    const angle = (angles.get(`${tall[1]}/${tall[0]}`) ?? 0) * DEG;
    const radius = tall.length === 2 ? INNER : OUTER;
    return { x: q(radius.x * Math.cos(angle)), y: q(radius.y * Math.sin(angle)) };
  });
}

/** The angle halfway round all of these, or `null` when they cancel out. */
function circularMean(angles: readonly number[]): number | null {
  let x = 0;
  let y = 0;
  for (const angle of angles) {
    x += Math.cos(angle);
    y += Math.sin(angle);
  }
  return Math.hypot(x, y) < 1e-9 ? null : Math.atan2(y, x);
}

function ringPositions(states: readonly Arrangement[], rings: readonly number[], edges: readonly MapEdge[], finish: number): Point[] {
  const angle = new Array<number>(states.length).fill(0);
  const slot = new Array<number>(states.length).fill(0);
  const neighbours = states.map(() => [] as number[]);
  for (const edge of edges) {
    neighbours[edge.a].push(edge.b);
    neighbours[edge.b].push(edge.a);
  }
  const deepest = Math.max(...rings);
  for (let ring = 1; ring <= deepest; ring += 1) {
    const members = states.map((_, at) => at).filter((at) => rings[at] === ring);
    let order: { at: number; want: number }[];
    if (ring === 1) {
      // The pairs, in colour order of the top block and then the bottom one, so pairs sharing a top sit side by side.
      const pairOf = (at: number) => states[at].find((stack) => stack.length === 2) ?? states[at][0];
      const rank = (at: number) => BLOCKS.indexOf(pairOf(at)[1]) * BLOCKS.length + BLOCKS.indexOf(pairOf(at)[0]);
      order = members
        .slice()
        .sort((a, b) => rank(a) - rank(b))
        .map((at, k) => ({ at, want: k }));
    } else {
      order = members.map((at) => {
        const inside = neighbours[at].filter((other) => rings[other] === ring - 1).map((other) => angle[other]);
        return { at, want: circularMean(inside) ?? 0 };
      });
      order.sort((a, b) => a.want - b.want || a.at - b.at);
    }
    const count = order.length;
    // Spread evenly in that order, turned so that each one sits as close as it can to where it wants to be.
    let shift = 0;
    if (ring > 1) {
      shift = circularMean(order.map((entry, k) => entry.want - (2 * Math.PI * k) / count)) ?? 0;
    }
    order.forEach((entry, k) => {
      angle[entry.at] = shift + (2 * Math.PI * k) / count;
      slot[entry.at] = k;
    });
  }
  // Turn the whole thing so the finish is at the right.
  const turn = -angle[finish];
  return states.map((_, at) => {
    const ring = rings[at];
    if (ring === 0) return { x: 0, y: 0 };
    const a = angle[at] + turn;
    let radius = RING_RADII[ring];
    if (ring === 2) {
      const extra = slot[at] % 2 === 0 ? RING2_STAGGER : -RING2_STAGGER;
      radius = { x: radius.x + extra, y: radius.y + extra };
    }
    return { x: q(radius.x * Math.cos(a)), y: q(radius.y * Math.sin(a)) };
  });
}

// ------------------------------------------------------------------ the child's path

export interface PathLeg {
  /** Indexes into the map's states. */
  readonly from: number;
  readonly to: number;
  /** The move's number, from 1. */
  readonly step: number;
  /** A leg walked there and straight back is drawn as a loop: two curves, out on one side and back on the other. */
  readonly loop: 'out' | 'back' | null;
  /** How many times this leg had been walked before (outside loops), so repeats are drawn side by side. */
  readonly repeat: number;
}

export interface PathLoop {
  /** Where the loop starts and ends. */
  readonly near: number;
  /** The far end. */
  readonly far: number;
  /** The block that went on and came off again. */
  readonly block: Block;
  /** The far end was a "So close?": the block had its ✓ there, but something under it didn't. */
  readonly soClose: boolean;
}

export interface MapPath {
  /** The arrangements passed through, as map indexes, from the start. */
  readonly states: readonly number[];
  readonly legs: readonly PathLeg[];
  readonly loops: readonly PathLoop[];
}

const legKey = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

/**
 * The child's path from the stacks they passed through (spots or arrangements,
 * the start first). A leg walked there and straight back becomes a loop.
 */
export function mapPath(map: PuzzleMap, picture: Arrangement, along: readonly (readonly Stack[])[]): MapPath {
  const states = along.map((stacks) => map.index.get(keyOf(stacks))!);
  const legs: PathLeg[] = [];
  const loops: PathLoop[] = [];
  const walked = new Map<string, number>();
  for (let at = 0; at + 1 < states.length; at += 1) {
    const a = states[at];
    const b = states[at + 1];
    if (at + 2 < states.length && states[at + 2] === a && a !== b) {
      const block = movedBlock(map.states[a], map.states[b]);
      legs.push({ from: a, to: b, step: at + 1, loop: 'out', repeat: 0 });
      legs.push({ from: b, to: a, step: at + 2, loop: 'back', repeat: 0 });
      if (block) {
        loops.push({ near: a, far: b, block, soClose: soClose(map.states[b], picture, block) !== null });
      }
      at += 1;
      continue;
    }
    const key = legKey(a, b);
    const times = walked.get(key) ?? 0;
    walked.set(key, times + 1);
    legs.push({ from: a, to: b, step: at + 1, loop: null, repeat: times });
  }
  return { states, legs, loops };
}

/** Whether two pictures, centred at `a` and `b`, would overlap. */
export function picturesOverlap(map: PuzzleMap, a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < map.tile.w && Math.abs(a.y - b.y) < map.tile.h;
}
