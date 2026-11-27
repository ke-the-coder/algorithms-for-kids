import { describe, expect, it } from 'vitest';
import { reachable } from '@shared/search';
import { allStates, applyMove, fewestMoves, isWon, startState, stateKey } from '../src/logic/rules';
import { distances, movesToGo, nextMove, problem, solve } from '../src/logic/solver';

describe('the solver', () => {
  it.each([1, 2, 3, 4, 5])('solves %i turtles from the start in 2ⁿ − 1 moves', (turtles) => {
    const route = solve(startState(turtles));
    expect(route.moves).toHaveLength(fewestMoves(turtles));
    let state = startState(turtles);
    for (const move of route.moves) state = applyMove(state, move);
    expect(isWon(state)).toBe(true);
  });

  it.each([1, 2, 3, 4, 5])('can reach the goal from every one of the 3ⁿ states (%i turtles)', (turtles) => {
    const known = distances(turtles);
    expect(known.size).toBe(3 ** turtles);
    for (const state of allStates(turtles)) expect(known.has(stateKey(state))).toBe(true);
    expect(reachable(problem, startState(turtles))).toHaveLength(3 ** turtles);
  });

  it('never needs more than 2ⁿ − 1 moves from anywhere', () => {
    for (const turtles of [2, 3, 4]) {
      const most = Math.max(...distances(turtles).values());
      expect(most).toBe(fewestMoves(turtles));
    }
  });

  it('gives a next move that brings the goal one move closer, from every state', () => {
    for (const turtles of [1, 2, 3, 4]) {
      for (const state of allStates(turtles)) {
        const move = nextMove(state);
        if (isWon(state)) {
          expect(move).toBeNull();
          continue;
        }
        expect(movesToGo(applyMove(state, move!))).toBe(movesToGo(state) - 1);
      }
    }
  });

  it('starts 3 turtles by moving the little turtle to the sunny rock', () => {
    expect(nextMove(startState(3))).toEqual({ turtle: 0, from: 0, to: 2 });
    // With an even number of turtles the little one goes to the middle first.
    expect(nextMove(startState(2))).toEqual({ turtle: 0, from: 0, to: 1 });
  });
});
