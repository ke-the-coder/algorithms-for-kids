import { describe, expect, it } from 'vitest';
import { afterFrog, frogPlan, frogTargets, frogTowerSize, towerRock } from '../src/logic/frog';
import { ROCKS, allStates, checkMove, fewestMoves, stackOn, startState, type Rock, type State } from '../src/logic/rules';
import { solve } from '../src/logic/solver';

describe("Frog's trick", () => {
  it('offers the biggest tower it knows, never the whole tower and never a tower of one', () => {
    expect(frogTowerSize(0, 2)).toBe(0);
    expect(frogTowerSize(2, 2)).toBe(0);
    expect(frogTowerSize(2, 3)).toBe(2);
    expect(frogTowerSize(3, 3)).toBe(2);
    expect(frogTowerSize(3, 4)).toBe(3);
    expect(frogTowerSize(5, 5)).toBe(4);
    expect(frogTowerSize(2, 5)).toBe(2);
  });

  it('can lift only when the k smallest are stacked together on one rock', () => {
    expect(towerRock([0, 0, 0], 2)).toBe(0);
    expect(towerRock([1, 1, 0], 2)).toBe(1);
    expect(towerRock([1, 0, 0], 2)).toBeNull();
    expect(towerRock([2, 2, 2, 0], 3)).toBe(2);
    expect(towerRock([2, 2, 1, 0], 3)).toBeNull();
    // Stacked together means the top of that rock.
    for (const state of allStates(4)) {
      for (const size of [2, 3]) {
        const rock = towerRock(state, size);
        if (rock === null) continue;
        const stack = stackOn(state, rock);
        expect(stack.slice(stack.length - size).sort()).toEqual([...Array(size).keys()]);
      }
    }
  });

  it('has no targets without a tower', () => {
    expect(frogTargets([1, 0, 0], 2)).toEqual([]);
    expect(frogTargets([0, 0, 0], 2)).toEqual([1, 2]);
    expect(afterFrog([1, 0, 0], 2, 2)).toBeNull();
    expect(afterFrog([0, 0, 0], 2, 0)).toBeNull();
  });

  it('plays the recursion: little, middle, little for a tower of 2', () => {
    expect(frogPlan(2, 0, 2)).toEqual([
      { turtle: 0, from: 0, to: 1 },
      { turtle: 1, from: 0, to: 2 },
      { turtle: 0, from: 1, to: 2 },
    ]);
    expect(frogPlan(3, 0, 2).map((move) => move.turtle)).toEqual([0, 1, 0, 2, 0, 1, 0]);
  });

  it('carries every tower up to 4 from every rock to every other in 2ᵏ − 1 legal moves', () => {
    for (let size = 1; size <= 4; size += 1) {
      for (const from of ROCKS) {
        for (const to of ROCKS) {
          if (from === to) continue;
          const plan = frogPlan(size, from, to);
          expect(plan).toHaveLength(fewestMoves(size));
          // On its own, and with bigger turtles sitting anywhere below.
          for (const bigger of [[], [from], [to], [3 - from - to], [from, to]] as Rock[][]) {
            let state: State = [...Array(size).fill(from), ...bigger];
            for (const move of plan) {
              expect(checkMove(state, move.from, move.to)).toBeNull();
              const next = state.slice();
              expect(next[move.turtle]).toBe(move.from);
              next[move.turtle] = move.to;
              state = next;
            }
            expect(state.slice(0, size).every((rock) => rock === to)).toBe(true);
            expect(state.slice(size)).toEqual(bigger);
          }
        }
      }
    }
  });

  it('solves the whole puzzle in as few moves as the search', () => {
    for (let turtles = 1; turtles <= 5; turtles += 1) {
      expect(frogPlan(turtles, 0, 2)).toHaveLength(solve(startState(turtles)).moves.length);
    }
  });

  it('builds 3 turtles out of its tower of 2: tower to the middle, big one across, tower on top', () => {
    let state: State = startState(3);
    state = afterFrog(state, 2, 1)!;
    expect(state).toEqual([1, 1, 0]);
    state = [1, 1, 2];
    expect(afterFrog(state, 2, 2)).toEqual([2, 2, 2]);
  });
});
