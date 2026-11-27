import { describe, expect, it } from 'vitest';
import { getHint } from '../src/logic/hints';
import { classicLevel as level } from '../src/logic/levels';
import { applyMove, initialState, isSafe, makeMove, stateFrom, stateKey } from '../src/logic/puzzle';
import { distancesToGoal, reachableSafeStates } from '../src/logic/solver';

describe('hints', () => {
  it('suggests the sheep first and asks who cannot be left together', () => {
    const hint = getHint(level, initialState(level))!;
    expect(hint.passengers).toEqual(['sheep']);
    expect(hint.direction).toBe('across');
    expect(hint.question).toEqual({ kind: 'who-cant-stay' });
    expect(hint.step).toEqual({ kind: 'board', item: 'sheep' });
  });

  it('moves on to Go once the right passenger is aboard', () => {
    expect(getHint(level, initialState(level), ['sheep'])!.step).toEqual({ kind: 'go' });
  });

  it('points at the right passenger when the wrong one is aboard', () => {
    expect(getHint(level, initialState(level), ['wolf'])!.step).toEqual({ kind: 'board', item: 'sheep' });
  });

  it('says to row back alone after dropping off the sheep', () => {
    const state = stateFrom(level, 'right', ['wolf', 'cabbage']);
    const hint = getHint(level, state)!;
    expect(hint.passengers).toEqual([]);
    expect(hint.direction).toBe('back');
    expect(hint.question).toEqual({ kind: 'who-is-waiting' });
    expect(hint.step).toEqual({ kind: 'go' });
  });

  it('asks for the boat to be emptied when it should cross empty', () => {
    const state = stateFrom(level, 'right', ['wolf', 'cabbage']);
    expect(getHint(level, state, ['sheep'])!.step).toEqual({ kind: 'unboard', item: 'sheep' });
  });

  it('nudges toward bringing something back before the sheep meets company', () => {
    const state = stateFrom(level, 'left', ['farmer', 'wolf', 'cabbage']);
    expect(getHint(level, state)!.question).toEqual({ kind: 'can-bring-back' });
  });

  it('suggests taking the sheep back when the wolf has just joined it (the mock situation)', () => {
    const state = stateFrom(level, 'right', ['cabbage']);
    const hint = getHint(level, state)!;
    expect(hint.passengers).toEqual(['sheep']);
    expect(hint.direction).toBe('back');
    expect(hint.question).toEqual({ kind: 'who-cant-stay' });
    expect(hint.step).toEqual({ kind: 'board', item: 'sheep' });
  });

  it('asks who is safe with whoever is already across', () => {
    const withWolfAcross = getHint(level, stateFrom(level, 'left', ['farmer', 'sheep', 'cabbage']))!;
    expect(withWolfAcross.passengers).toEqual(['cabbage']);
    expect(withWolfAcross.question).toEqual({ kind: 'who-is-safe-with', companion: 'wolf' });

    const withCabbageAcross = getHint(level, stateFrom(level, 'left', ['farmer', 'wolf', 'sheep']))!;
    expect(withCabbageAcross.passengers).toEqual(['wolf']);
    expect(withCabbageAcross.question).toEqual({ kind: 'who-is-safe-with', companion: 'cabbage' });
  });

  it('asks who is left on the last crossing', () => {
    const hint = getHint(level, stateFrom(level, 'left', ['farmer', 'sheep']))!;
    expect(hint.passengers).toEqual(['sheep']);
    expect(hint.question).toEqual({ kind: 'who-is-left' });
  });

  it('has nothing to say once everyone is home', () => {
    expect(getHint(level, stateFrom(level, 'right', []))).toBeNull();
  });

  it('always moves one crossing closer to the goal, from any reachable state', () => {
    const distances = distancesToGoal(level);
    for (const state of reachableSafeStates(level)) {
      const hint = getHint(level, state);
      const remaining = distances.get(stateKey(level, state))!;
      if (remaining === 0) {
        expect(hint).toBeNull();
        continue;
      }
      const next = applyMove(level, state, makeMove(level, hint!.move.riders));
      expect(isSafe(level, next)).toBe(true);
      expect(distances.get(stateKey(level, next))).toBe(remaining - 1);
    }
  });
});
