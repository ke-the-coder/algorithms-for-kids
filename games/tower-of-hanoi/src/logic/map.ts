/**
 * The puzzle map: every situation, every move between them, and where each
 * one is drawn.
 *
 * Laid out by the recursion, it is a Sierpiński triangle. The biggest turtle's
 * rock picks one of three corners; the rest of the turtles are placed the
 * same way inside that third, half the size, with the two other rocks
 * swapped. The left rock is bottom-left, the middle rock the top and the
 * sunny rock bottom-right, so "all on the left rock" is the bottom-left
 * corner, the goal the bottom-right one, and the shortest solution runs along
 * the bottom edge. Every move joins two places exactly one unit apart.
 */
import {
  ROCKS,
  allStates,
  applyMove,
  goalState,
  legalMoves,
  startState,
  stateKey,
  statesAlong,
  type Move,
  type Rock,
  type State,
} from './rules';
import { solve } from './solver';

export interface Point {
  readonly x: number;
  /** Up is negative, as on screen. */
  readonly y: number;
}

/** The corners of a triangle with sides of 1: left rock, middle rock, sunny rock. */
const CORNERS: readonly Point[] = [
  { x: 0, y: 0 },
  { x: 0.5, y: -Math.sqrt(3) / 2 },
  { x: 1, y: 0 },
];

/** Where a situation is drawn, in units where one move is 1 long. */
export function mapPosition(state: State): Point {
  // corner[rock] is the corner that rock stands for at the current size.
  const corner: Rock[] = [0, 1, 2];
  let x = 0;
  let y = 0;
  for (let turtle = state.length - 1; turtle >= 0; turtle -= 1) {
    const rock = state[turtle];
    const scale = 2 ** turtle;
    x += CORNERS[corner[rock]].x * scale;
    y += CORNERS[corner[rock]].y * scale;
    // The smaller turtles are placed inside this third with the other two rocks swapped.
    const [a, b] = ROCKS.filter((other) => other !== rock);
    [corner[a], corner[b]] = [corner[b], corner[a]];
  }
  return { x: tidy(x), y: tidy(y) };
}

function tidy(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

export interface MapEdge {
  /** Indexes into `PuzzleMap.states`, with `a < b`. */
  readonly a: number;
  readonly b: number;
  /** The turtle that moves along it. */
  readonly turtle: number;
}

export interface PuzzleMap {
  readonly turtles: number;
  readonly states: readonly State[];
  readonly positions: readonly Point[];
  /** For each state, the rock its biggest turtle is on: which of the three copies it is in. */
  readonly regions: readonly Rock[];
  readonly edges: readonly MapEdge[];
  /** For each region, the corners of its triangle: everyone else on the left, middle and sunny rock. */
  readonly regionCorners: readonly (readonly Point[])[];
  /** The length of the big triangle's side: 2ⁿ − 1. */
  readonly side: number;
  readonly start: number;
  readonly goal: number;
  /** A state's index, by its key. */
  readonly index: ReadonlyMap<string, number>;
}

const maps = new Map<number, PuzzleMap>();

export function puzzleMap(turtles: number): PuzzleMap {
  const known = maps.get(turtles);
  if (known) return known;
  const states = allStates(turtles);
  const index = new Map(states.map((state, at) => [stateKey(state), at] as const));
  const edges: MapEdge[] = [];
  states.forEach((state, a) => {
    for (const move of legalMoves(state)) {
      const b = index.get(stateKey(applyMove(state, move)))!;
      if (a < b) edges.push({ a, b, turtle: move.turtle });
    }
  });
  const big = turtles - 1;
  const regionCorners = ROCKS.map((region) =>
    ROCKS.map((rock) => mapPosition(Array.from({ length: turtles }, (_, turtle) => (turtle === big ? region : rock)))),
  );
  const map: PuzzleMap = {
    turtles,
    states,
    positions: states.map(mapPosition),
    regions: states.map((state) => state[big]),
    edges,
    regionCorners,
    side: 2 ** turtles - 1,
    start: index.get(stateKey(startState(turtles)))!,
    goal: index.get(stateKey(goalState(turtles)))!,
    index,
  };
  maps.set(turtles, map);
  return map;
}

/** The situations a game passed through, as map indexes. */
export function pathOf(map: PuzzleMap, moves: readonly Move[], from: State = startState(map.turtles)): number[] {
  return statesAlong(from, moves).map((state) => map.index.get(stateKey(state))!);
}

/** A shortest path to the goal, as map indexes. */
export function shortestPath(map: PuzzleMap, from: State = startState(map.turtles)): number[] {
  return solve(from).states.map((state) => map.index.get(stateKey(state))!);
}
