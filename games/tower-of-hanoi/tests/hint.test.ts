import { describe, expect, it } from 'vitest';
import { afterFrog, frogTowerSize } from '../src/logic/frog';
import { askTurtle, heldHint, hintFor } from '../src/logic/hint';
import { allStates, applyMove, fewestMoves, isWon, startState, type State } from '../src/logic/rules';
import { movesToGo, solve } from '../src/logic/solver';

describe('the hint', () => {
  it('asks about the biggest turtle not yet in the sun', () => {
    expect(askTurtle(startState(3))).toBe(2);
    // The big turtle is home: the question moves to the next one down.
    expect(askTurtle([1, 1, 2])).toBe(1);
    expect(askTurtle([0, 2, 2])).toBe(0);
    expect(askTurtle([2, 2, 2])).toBe(-1);
  });

  it('has nothing to say once everyone is home', () => {
    expect(hintFor([2, 2, 2], 3)).toBeNull();
  });

  it('brings the goal one move closer from every state, up to 4 turtles', () => {
    for (const turtles of [1, 2, 3, 4]) {
      for (const state of allStates(turtles)) {
        const hint = hintFor(state, 0);
        if (isWon(state)) continue;
        expect(movesToGo(applyMove(state, hint!.move))).toBe(movesToGo(state) - 1);
      }
    }
  });

  it('suggests Frog only when a shortest solution starts with its whole tower', () => {
    for (const turtles of [3, 4]) {
      for (const learned of [2, 3]) {
        const size = frogTowerSize(learned, turtles);
        for (const state of allStates(turtles)) {
          const hint = hintFor(state, learned);
          if (!hint) continue;
          // Does any shortest route start with Frog's tower? Check both targets directly.
          const best = [1, 2, 0]
            .map((to) => afterFrog(state, size, to as 0 | 1 | 2))
            .some((after) => after !== null && movesToGo(after) === movesToGo(state) - fewestMoves(size));
          expect(hint.frog !== null, `${state.join('')} with ${learned}`).toBe(best);
          if (hint.frog) {
            expect(hint.frog.size).toBe(size);
            const after = afterFrog(state, size, hint.frog.to)!;
            expect(movesToGo(after)).toBe(movesToGo(state) - fewestMoves(size));
          }
        }
      }
    }
  });

  it('suggests Frog from the start of 3 turtles: its tower of 2 to the middle', () => {
    expect(hintFor(startState(3), 2)!.frog).toEqual({ size: 2, from: 0, to: 1 });
    // ...and not before Frog has learned anything.
    expect(hintFor(startState(3), 0)!.frog).toBeNull();
  });

  it('suggests Frog for the last part too: the tower onto the big turtle in the sun', () => {
    expect(hintFor([1, 1, 2], 2)!.frog).toEqual({ size: 2, from: 1, to: 2 });
  });

  it('does not suggest Frog off the shortest route', () => {
    // The tower of 2 went to the sunny rock: carrying it again is not the best start.
    const state: State = [2, 2, 0];
    expect(hintFor(state, 2)!.frog).not.toBeNull();
    expect(hintFor(state, 2)!.frog!.to).toBe(1);
    // Split apart, there's no tower to carry.
    expect(hintFor([1, 2, 0], 2)!.frog).toBeNull();
  });

  it('while a turtle is lifted, rings its target if it is the right one, or its own rock', () => {
    expect(heldHint(startState(3), 0)).toEqual({ right: true, to: 2 });
    const state: State = [2, 0, 0];
    // The next move is the middle turtle to the middle rock.
    expect(solve(state).moves[0]).toEqual({ turtle: 1, from: 0, to: 1 });
    expect(heldHint(state, 0)).toEqual({ right: true, to: 1 });
    expect(heldHint(state, 2)).toEqual({ right: false, to: 2 });
    expect(heldHint([2, 2, 2], 2)).toBeNull();
  });
});
