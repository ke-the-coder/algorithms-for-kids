import { describe, expect, it } from 'vitest';
import { classicLevel as level } from '../src/logic/levels';
import {
  applyMove,
  checkMove,
  findTrouble,
  initialState,
  isSafe,
  isWon,
  itemsOn,
  legalMoves,
  makeMove,
  stateFrom,
  stateKey,
  type Level,
} from '../src/logic/puzzle';

const start = initialState(level);

describe('the starting position', () => {
  it('puts everyone and the boat on the left bank', () => {
    expect(start.boat).toBe('left');
    expect(itemsOn(level, start, 'left')).toEqual(['farmer', 'wolf', 'sheep', 'cabbage']);
    expect(itemsOn(level, start, 'right')).toEqual([]);
    expect(stateKey(level, start)).toBe('L:LLLL');
  });

  it('is safe and not yet won', () => {
    expect(isSafe(level, start)).toBe(true);
    expect(isWon(level, start)).toBe(false);
  });
});

describe('crossing', () => {
  it('carries the riders and the boat to the other bank', () => {
    const next = applyMove(level, start, makeMove(level, ['farmer', 'sheep']));
    expect(next.boat).toBe('right');
    expect(itemsOn(level, next, 'left')).toEqual(['wolf', 'cabbage']);
    expect(itemsOn(level, next, 'right')).toEqual(['farmer', 'sheep']);
  });

  it('leaves the state it started from untouched', () => {
    applyMove(level, start, makeMove(level, ['farmer', 'sheep']));
    expect(stateKey(level, start)).toBe('L:LLLL');
  });

  it('can be undone by the same riders', () => {
    const move = makeMove(level, ['farmer', 'sheep']);
    const there = applyMove(level, start, move);
    const back = applyMove(level, there, move);
    expect(stateKey(level, back)).toBe(stateKey(level, start));
  });

  it('lists the farmer alone or with one passenger from the start', () => {
    const riders = legalMoves(level, start).map((move) => move.riders);
    expect(riders).toHaveLength(4);
    expect(riders).toEqual(
      expect.arrayContaining([['farmer'], ['farmer', 'wolf'], ['farmer', 'sheep'], ['farmer', 'cabbage']]),
    );
  });

  it('only offers passengers from the bank the boat is at', () => {
    const state = stateFrom(level, 'right', ['wolf', 'cabbage']);
    const riders = legalMoves(level, state).map((move) => move.riders);
    expect(riders).toHaveLength(2);
    expect(riders).toEqual(expect.arrayContaining([['farmer'], ['farmer', 'sheep']]));
  });
});

describe('illegal moves', () => {
  it('rejects a boat without the farmer', () => {
    expect(checkMove(level, start, { riders: ['sheep'] })).toBe('no-pilot');
    expect(checkMove(level, start, { riders: ['wolf', 'cabbage'] })).toBe('no-pilot');
    expect(() => applyMove(level, start, { riders: ['sheep'] })).toThrow(/no-pilot/);
  });

  it('rejects an empty boat', () => {
    expect(checkMove(level, start, { riders: [] })).toBe('empty-boat');
  });

  it('rejects two passengers', () => {
    expect(checkMove(level, start, { riders: ['farmer', 'wolf', 'sheep'] })).toBe('too-many');
    expect(() => applyMove(level, start, { riders: ['farmer', 'wolf', 'sheep'] })).toThrow(/too-many/);
  });

  it('rejects a passenger from the wrong bank', () => {
    const state = stateFrom(level, 'right', ['wolf', 'cabbage']);
    expect(checkMove(level, state, { riders: ['farmer', 'wolf'] })).toBe('wrong-bank');
    expect(() => applyMove(level, state, { riders: ['farmer', 'cabbage'] })).toThrow(/wrong-bank/);
  });

  it('rejects the farmer when the boat is on the other bank', () => {
    const state = { ...start, boat: 'right' as const };
    expect(checkMove(level, state, { riders: ['farmer'] })).toBe('wrong-bank');
  });

  it('rejects strangers and doubles', () => {
    expect(checkMove(level, start, { riders: ['farmer', 'goat'] })).toBe('unknown-item');
    expect(checkMove(level, start, { riders: ['farmer', 'farmer'] })).toBe('duplicate-rider');
  });

  it('never lists an illegal move', () => {
    for (const move of legalMoves(level, start)) expect(checkMove(level, start, move)).toBeNull();
  });
});

describe('unsafe pairings', () => {
  it('spots the wolf left with the sheep on the left bank', () => {
    const state = stateFrom(level, 'right', ['wolf', 'sheep']);
    expect(findTrouble(level, state)).toEqual([{ bank: 'left', threat: 'wolf', victim: 'sheep' }]);
    expect(isSafe(level, state)).toBe(false);
  });

  it('spots the wolf left with the sheep on the right bank', () => {
    const state = stateFrom(level, 'left', ['farmer', 'cabbage']);
    expect(findTrouble(level, state)).toEqual([{ bank: 'right', threat: 'wolf', victim: 'sheep' }]);
  });

  it('spots the sheep left with the cabbage on the left bank', () => {
    const state = stateFrom(level, 'right', ['sheep', 'cabbage']);
    expect(findTrouble(level, state)).toEqual([{ bank: 'left', threat: 'sheep', victim: 'cabbage' }]);
  });

  it('spots the sheep left with the cabbage on the right bank', () => {
    const state = stateFrom(level, 'left', ['farmer', 'wolf']);
    expect(findTrouble(level, state)).toEqual([{ bank: 'right', threat: 'sheep', victim: 'cabbage' }]);
  });

  it('reports both pairs when all three are left behind', () => {
    const state = stateFrom(level, 'right', ['wolf', 'sheep', 'cabbage']);
    expect(findTrouble(level, state)).toEqual([
      { bank: 'left', threat: 'wolf', victim: 'sheep' },
      { bank: 'left', threat: 'sheep', victim: 'cabbage' },
    ]);
  });

  it('is happy when the farmer is there to keep the peace', () => {
    expect(isSafe(level, stateFrom(level, 'left', ['farmer', 'wolf', 'sheep']))).toBe(true);
    expect(isSafe(level, stateFrom(level, 'right', ['cabbage']))).toBe(true);
  });

  it('lets the wolf and the cabbage stay together', () => {
    expect(isSafe(level, stateFrom(level, 'right', ['wolf', 'cabbage']))).toBe(true);
    expect(isSafe(level, stateFrom(level, 'left', ['farmer', 'sheep']))).toBe(true);
  });
});

describe('winning', () => {
  it('needs everyone on the right bank', () => {
    expect(isWon(level, stateFrom(level, 'right', []))).toBe(true);
    expect(isWon(level, stateFrom(level, 'right', ['sheep']))).toBe(false);
  });
});

describe('rules as data', () => {
  it('plays a different level without any new code', () => {
    // A fox, a goose and a sack of beans, starting on the right, in a boat for three.
    const variant: Level = {
      id: 'variant',
      items: ['rower', 'fox', 'goose', 'beans'],
      pilots: ['rower'],
      boatSeats: 3,
      conflicts: [
        { threat: 'fox', victim: 'goose' },
        { threat: 'goose', victim: 'beans' },
      ],
      guardians: ['rower'],
      startBank: 'right',
      goalBank: 'left',
    };
    const begin = initialState(variant);
    expect(begin.boat).toBe('right');
    expect(checkMove(variant, begin, { riders: ['rower', 'fox', 'goose'] })).toBeNull();
    expect(checkMove(variant, begin, { riders: ['rower', 'fox', 'goose', 'beans'] })).toBe('too-many');
    const next = applyMove(variant, begin, { riders: ['rower', 'fox'] });
    expect(findTrouble(variant, next)).toEqual([{ bank: 'right', threat: 'goose', victim: 'beans' }]);
  });
});
