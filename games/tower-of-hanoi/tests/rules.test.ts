import { describe, expect, it } from 'vitest';
import {
  allStates,
  applyMove,
  checkMove,
  fewestMoves,
  goalState,
  isWon,
  legalMoves,
  stackOn,
  startState,
  statesAlong,
  topTurtle,
  tryMove,
  type State,
} from '../src/logic/rules';

describe('the rules', () => {
  it('starts with every turtle on the left rock, biggest at the bottom', () => {
    expect(startState(3)).toEqual([0, 0, 0]);
    expect(stackOn(startState(3), 0)).toEqual([2, 1, 0]);
    expect(topTurtle(startState(3), 0)).toBe(0);
    expect(topTurtle(startState(3), 1)).toBe(-1);
  });

  it('refuses a move from an empty rock', () => {
    expect(checkMove(startState(3), 1, 2)).toBe('empty');
    expect(tryMove(startState(3), 2, 0)).toEqual({ ok: false, reason: 'empty' });
  });

  it('refuses putting a turtle back on its own rock as a move', () => {
    expect(checkMove(startState(3), 0, 0)).toBe('same');
  });

  it('refuses a big turtle on a smaller one: too heavy', () => {
    // Little turtle on the sunny rock, middle on the left on top of the big one.
    const state: State = [2, 0, 0];
    expect(checkMove(state, 0, 2)).toBe('heavy');
    expect(tryMove(state, 0, 2)).toEqual({ ok: false, reason: 'heavy' });
    expect(() => applyMove(state, { turtle: 1, from: 0, to: 2 })).toThrow();
  });

  it('allows a turtle onto an empty rock or a bigger turtle', () => {
    const state: State = [2, 0, 0];
    expect(tryMove(state, 0, 1)).toEqual({ ok: true, move: { turtle: 1, from: 0, to: 1 }, state: [2, 1, 0] });
    expect(tryMove(state, 2, 0)).toEqual({ ok: true, move: { turtle: 0, from: 2, to: 0 }, state: [0, 0, 0] });
  });

  it('refuses a move that names the wrong turtle', () => {
    expect(() => applyMove(startState(3), { turtle: 2, from: 0, to: 1 })).toThrow();
  });

  it('is won only with every turtle on the sunny rock', () => {
    expect(isWon(goalState(3))).toBe(true);
    expect(isWon([2, 2, 1])).toBe(false);
    expect(isWon([1, 1, 1])).toBe(false);
    expect(isWon(startState(3))).toBe(false);
  });

  it('lists the legal moves', () => {
    expect(legalMoves(startState(3))).toEqual([
      { turtle: 0, from: 0, to: 1 },
      { turtle: 0, from: 0, to: 2 },
    ]);
    // Three rocks, three different tops: always exactly three moves.
    expect(legalMoves([0, 1, 2])).toHaveLength(3);
  });

  it('knows the fewest moves: double it and add one', () => {
    expect([1, 2, 3, 4, 5, 6].map(fewestMoves)).toEqual([1, 3, 7, 15, 31, 63]);
  });

  it('has 3ⁿ states', () => {
    expect(allStates(3)).toHaveLength(27);
    expect(new Set(allStates(4).map((s) => s.join(''))).size).toBe(81);
  });

  it('follows a list of moves', () => {
    const states = statesAlong(startState(2), [
      { turtle: 0, from: 0, to: 1 },
      { turtle: 1, from: 0, to: 2 },
      { turtle: 0, from: 1, to: 2 },
    ]);
    expect(states).toEqual([[0, 0], [1, 0], [1, 2], [2, 2]]);
  });
});
