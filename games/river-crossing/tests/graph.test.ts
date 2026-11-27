import { describe, expect, it } from 'vitest';
import { buildPuzzleMap, edgeId, shortestRouteNear, walkEdges } from '../src/logic/graph';
import { classicLevel as level } from '../src/logic/levels';
import { applyMove, initialState, isSafe, makeMove, stateKey, type ItemId, type State } from '../src/logic/puzzle';

const map = buildPuzzleMap(level);

/** Plays a list of passengers (null for an empty boat) and returns the states passed through, as keys. */
function walk(passengers: (ItemId | null)[]): string[] {
  let state: State = initialState(level);
  const keys = [stateKey(level, state)];
  for (const passenger of passengers) {
    state = applyMove(level, state, makeMove(level, passenger ? ['farmer', passenger] : ['farmer']));
    expect(isSafe(level, state)).toBe(true);
    keys.push(stateKey(level, state));
  }
  return keys;
}

describe('the puzzle map', () => {
  it('has the ten safe states, with one start and one home', () => {
    expect(map.nodes).toHaveLength(10);
    expect(map.nodes.filter((node) => node.isStart).map((node) => node.key)).toEqual(['L:LLLL']);
    expect(map.goalKeys).toEqual(['R:RRRR']);
  });

  it('joins them with ten crossings, forming one loop', () => {
    expect(map.edges).toHaveLength(10);
    // Ten places joined by ten paths, all connected: exactly one loop.
    const degree = new Map<string, number>();
    for (const edge of map.edges) {
      degree.set(edge.a, (degree.get(edge.a) ?? 0) + 1);
      degree.set(edge.b, (degree.get(edge.b) ?? 0) + 1);
    }
    expect([...degree.values()].filter((count) => count === 3)).toHaveLength(2);
    expect(degree.get(map.startKey)).toBe(1);
    expect(degree.get(map.goalKeys[0])).toBe(1);
  });

  it('finds seven dead ends, each next to the move that causes it', () => {
    expect(map.deadEnds).toHaveLength(7);
    for (const deadEnd of map.deadEnds) {
      expect(deadEnd.trouble.length).toBeGreaterThan(0);
      const from = map.nodes.find((node) => node.key === deadEnd.from)!;
      expect(stateKey(level, applyMove(level, from.state, deadEnd.move))).toBe(stateKey(level, deadEnd.state));
    }
    expect(map.deadEnds.filter((deadEnd) => deadEnd.from === map.startKey)).toHaveLength(3);
  });

  it('leaves out moves back from home', () => {
    expect(map.deadEnds.some((deadEnd) => map.goalKeys.includes(deadEnd.from))).toBe(false);
  });

  it('can show the same unsafe picture in more than one place', () => {
    const pictures = map.deadEnds.map((deadEnd) => stateKey(level, deadEnd.state));
    expect(new Set(pictures).size).toBeLessThan(pictures.length);
  });
});

describe('paths on the map', () => {
  it('names an edge the same in both directions', () => {
    expect(edgeId('L:LLLL', 'R:RLRL')).toBe(edgeId('R:RLRL', 'L:LLLL'));
  });

  it('counts a leg walked twice as two legs', () => {
    const keys = walk(['sheep', null, 'wolf', 'wolf', 'cabbage', 'sheep', 'wolf', null, 'sheep']);
    const legs = walkEdges(keys);
    expect(legs).toHaveLength(9);
    expect(legs[2]).toBe(legs[3]);
  });

  it('only ever walks along edges that are on the map', () => {
    const known = new Set(map.edges.map((edge) => edge.id));
    for (const leg of walkEdges(walk(['sheep', null, 'cabbage', 'sheep', 'wolf', null, 'sheep']))) {
      expect(known.has(leg)).toBe(true);
    }
  });

  it('compares the player with the shortest route that shares more of their path', () => {
    const viaWolf = walk(['sheep', null, 'wolf', 'sheep', 'cabbage', null, 'sheep']);
    const viaCabbage = walk(['sheep', null, 'cabbage', 'sheep', 'wolf', null, 'sheep']);
    expect(shortestRouteNear(level, viaWolf)).toEqual(viaWolf);
    expect(shortestRouteNear(level, viaCabbage)).toEqual(viaCabbage);

    // Took the wolf over, changed their mind, then went round by the cabbage.
    const wandering = walk(['sheep', null, 'wolf', 'wolf', 'cabbage', 'sheep', 'wolf', null, 'sheep']);
    expect(shortestRouteNear(level, wandering)).toEqual(viaCabbage);
  });

  it('returns a seven-crossing route even for an empty walk', () => {
    expect(shortestRouteNear(level, [])).toHaveLength(8);
  });
});
