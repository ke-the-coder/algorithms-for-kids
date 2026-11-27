import { describe, expect, it } from 'vitest';
import { classicLevel as level } from '../src/logic/levels';
import {
  applyMove,
  checkMove,
  initialState,
  isSafe,
  isWon,
  stateFrom,
  stateKey,
  type Level,
} from '../src/logic/puzzle';
import {
  crossingsNeeded,
  distancesToGoal,
  reachableSafeStates,
  shortestRoutes,
  solve,
} from '../src/logic/solver';

describe('the solver', () => {
  it('finds a 7-crossing solution from the start', () => {
    const route = solve(level);
    expect(route).not.toBeNull();
    expect(route!.moves).toHaveLength(7);
    expect(route!.states).toHaveLength(8);
  });

  it('returns a route that really works: legal, safe at every step, and ending at the goal', () => {
    const route = solve(level)!;
    let state = initialState(level);
    route.moves.forEach((move, index) => {
      expect(checkMove(level, state, move)).toBeNull();
      state = applyMove(level, state, move);
      expect(isSafe(level, state)).toBe(true);
      expect(stateKey(level, state)).toBe(stateKey(level, route.states[index + 1]));
    });
    expect(isWon(level, state)).toBe(true);
  });

  it('starts by taking the sheep, because nothing else is safe', () => {
    expect(solve(level)!.moves[0].riders).toEqual(['farmer', 'sheep']);
  });

  it('knows there are exactly two shortest routes', () => {
    const routes = shortestRoutes(level);
    expect(routes).toHaveLength(2);
    for (const route of routes) expect(route.moves).toHaveLength(7);
    const thirdMoves = routes.map((route) => route.moves[2].riders.join('+')).sort();
    expect(thirdMoves).toEqual(['farmer+cabbage', 'farmer+wolf']);
  });

  it('finds ten safe states reachable from the start', () => {
    expect(reachableSafeStates(level)).toHaveLength(10);
  });

  it('can still solve the puzzle from every safe state the player can reach', () => {
    const distances = distancesToGoal(level);
    for (const state of reachableSafeStates(level)) {
      const route = solve(level, state);
      expect(route, stateKey(level, state)).not.toBeNull();
      const last = route!.states[route!.states.length - 1];
      expect(isWon(level, last)).toBe(true);
      expect(route!.moves.length).toBe(distances.get(stateKey(level, state)));
      for (const visited of route!.states) expect(isSafe(level, visited)).toBe(true);
    }
  });

  it('gives the right distance from a state in the middle', () => {
    // The sheep is across and the farmer has rowed back: five crossings to go.
    expect(crossingsNeeded(level, stateFrom(level, 'left', ['farmer', 'wolf', 'cabbage']))).toBe(5);
    expect(crossingsNeeded(level, stateFrom(level, 'right', []))).toBe(0);
  });

  it('refuses to plan from an unsafe state', () => {
    expect(solve(level, stateFrom(level, 'right', ['wolf', 'sheep']))).toBeNull();
  });

  it('says so when a level has no solution', () => {
    const impossible: Level = { ...level, id: 'impossible', guardians: [], boatSeats: 2 };
    // With nobody keeping the peace, even the starting bank is unsafe.
    expect(solve(impossible)).toBeNull();
    expect(crossingsNeeded(impossible)).toBeNull();
  });

  it('solves a variant level from its rules alone', () => {
    const bigBoat: Level = { ...level, id: 'big-boat', boatSeats: 3 };
    // With two passenger seats: take the sheep, row back, take the wolf and the cabbage.
    expect(crossingsNeeded(bigBoat)).toBe(3);
  });
});
