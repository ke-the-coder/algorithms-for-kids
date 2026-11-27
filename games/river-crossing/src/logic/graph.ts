/**
 * The puzzle seen as a maze: every safe situation is a place, every crossing
 * is a path between two places, and every crossing that leaves a bad pair
 * behind is a dead end. The puzzle map is drawn from this.
 */
import {
  applyMove,
  findTrouble,
  initialState,
  isSafe,
  isWon,
  legalMoves,
  moveKey,
  stateKey,
  type Level,
  type Move,
  type State,
  type Trouble,
} from './puzzle';
import { reachableSafeStates, shortestRoutes } from './solver';

export interface MapNode {
  readonly key: string;
  readonly state: State;
  readonly isStart: boolean;
  readonly isGoal: boolean;
}

/** A crossing between two safe states. It can be walked either way. */
export interface MapEdge {
  readonly id: string;
  readonly a: string;
  readonly b: string;
  /** The crossing that leads from `a` to `b`. */
  readonly move: Move;
}

/** A crossing that leaves a bad pair behind, drawn next to the state it starts from. */
export interface DeadEnd {
  readonly id: string;
  readonly from: string;
  readonly move: Move;
  readonly state: State;
  readonly trouble: readonly Trouble[];
}

export interface PuzzleMap {
  readonly startKey: string;
  readonly goalKeys: readonly string[];
  readonly nodes: readonly MapNode[];
  readonly edges: readonly MapEdge[];
  readonly deadEnds: readonly DeadEnd[];
}

/** The same name whichever way the edge is walked. */
export function edgeId(a: string, b: string): string {
  return a < b ? `${a}~${b}` : `${b}~${a}`;
}

export function deadEndId(from: string, move: Move): string {
  return `${from}>${moveKey(move)}`;
}

export function buildPuzzleMap(level: Level): PuzzleMap {
  const start = initialState(level);
  const states = reachableSafeStates(level, start);
  const nodes: MapNode[] = states.map((state) => ({
    key: stateKey(level, state),
    state,
    isStart: stateKey(level, state) === stateKey(level, start),
    isGoal: isWon(level, state),
  }));

  const edges = new Map<string, MapEdge>();
  const deadEnds: DeadEnd[] = [];
  for (const node of nodes) {
    // Once everyone is home the puzzle is over, so crossings back out aren't drawn.
    if (node.isGoal) continue;
    for (const move of legalMoves(level, node.state)) {
      const next = applyMove(level, node.state, move);
      if (isSafe(level, next)) {
        const nextKey = stateKey(level, next);
        const id = edgeId(node.key, nextKey);
        if (!edges.has(id)) edges.set(id, { id, a: node.key, b: nextKey, move });
      } else {
        deadEnds.push({
          id: deadEndId(node.key, move),
          from: node.key,
          move,
          state: next,
          trouble: findTrouble(level, next),
        });
      }
    }
  }

  return {
    startKey: stateKey(level, start),
    goalKeys: nodes.filter((node) => node.isGoal).map((node) => node.key),
    nodes,
    edges: [...edges.values()],
    deadEnds,
  };
}

/** The edges a walk passes along, in order. A leg walked twice appears twice. */
export function walkEdges(walk: readonly string[]): string[] {
  const ids: string[] = [];
  for (let index = 1; index < walk.length; index += 1) ids.push(edgeId(walk[index - 1], walk[index]));
  return ids;
}

/**
 * The shortest route from the start, as state keys. When several routes are
 * equally short, the one that shares the most legs with `walked` wins, so the
 * map compares the player's path with the route closest to it.
 */
export function shortestRouteNear(level: Level, walked: readonly string[]): string[] {
  const walkedEdges = new Set(walkEdges(walked));
  let best: string[] = [];
  let bestShared = -1;
  for (const route of shortestRoutes(level)) {
    const keys = route.states.map((state) => stateKey(level, state));
    const shared = walkEdges(keys).filter((id) => walkedEdges.has(id)).length;
    if (shared > bestShared) {
      best = keys;
      bestShared = shared;
    }
  }
  return best;
}
