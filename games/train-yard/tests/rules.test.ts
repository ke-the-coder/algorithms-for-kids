import { describe, expect, it } from 'vitest';
import { LEVELS, levelById } from '../src/logic/levels';
import {
  applyMove,
  arrowIn,
  arrowOut,
  legalMoves,
  startYard,
  stuck,
  tap,
  yardsAlong,
  type Move,
  type Yard,
} from '../src/logic/rules';
import { reachableYards } from '../src/logic/solver';

const m = (text: string): Move[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((word) => ({ kind: word[0] === '+' ? 'in' : 'out', car: word[1] as Move['car'] }));

const after = (cars: Yard['waiting'], moves: string): Yard => yardsAlong(startYard(cars), m(moves)).pop()!;

describe('the rules', () => {
  it('taps the front waiting carriage in, and the rest of the line moves up', () => {
    const result = tap(startYard(['R', 'Y', 'B']), 'R', ['Y', 'R', 'B']);
    expect(result).toEqual({
      kind: 'move',
      move: { kind: 'in', car: 'R' },
      yard: { waiting: ['Y', 'B'], siding: ['R'], train: [] },
    });
  });

  it('sends the carriage nearest the way out onto the train when the picture wants it', () => {
    const yard = after(['R', 'Y', 'B'], '+R +Y');
    expect(tap(yard, 'Y', ['Y', 'R', 'B'])).toEqual({
      kind: 'move',
      move: { kind: 'out', car: 'Y' },
      yard: { waiting: ['B'], siding: ['R'], train: ['Y'] },
    });
  });

  it('refuses an out for a carriage the picture does not want next, naming the one it wants', () => {
    const yard = after(['R', 'Y', 'B'], '+R');
    expect(tap(yard, 'R', ['Y', 'R', 'B'])).toEqual({ kind: 'notYet', car: 'R', next: 'Y' });
    expect(arrowOut(yard, ['Y', 'R', 'B'])).toEqual({ kind: 'notYet', car: 'R', next: 'Y' });
    // Level 2: red straight back out.
    const swap = levelById(2);
    expect(tap(after(swap.cars, '+R'), 'R', swap.picture)).toEqual({ kind: 'notYet', car: 'R', next: 'Y' });
  });

  it('names the carriage that can move when a blocked one is tapped', () => {
    const start = startYard(['R', 'Y', 'B']);
    expect(tap(start, 'B', ['Y', 'R', 'B'])).toEqual({ kind: 'blocked', car: 'B', inFront: 'R' });
    expect(tap(start, 'Y', ['Y', 'R', 'B'])).toEqual({ kind: 'blocked', car: 'Y', inFront: 'R' });
    const buried = after(['R', 'Y', 'B'], '+R +Y +B');
    expect(tap(buried, 'R', ['Y', 'R', 'B'])).toEqual({ kind: 'blocked', car: 'R', inFront: 'B' });
    expect(tap(buried, 'Y', ['Y', 'R', 'B'])).toEqual({ kind: 'blocked', car: 'Y', inFront: 'B' });
  });

  it('does nothing for a carriage already on the train', () => {
    const yard = after(['R', 'Y', 'B'], '+R +Y -Y');
    expect(tap(yard, 'Y', ['Y', 'R', 'B'])).toEqual({ kind: 'onTrain', car: 'Y' });
  });

  it('has arrow keys for in and out, and nothing when there is nothing to move', () => {
    const start = startYard(['R', 'Y']);
    expect(arrowIn(start)).toMatchObject({ kind: 'move', move: { kind: 'in', car: 'R' } });
    expect(arrowOut(start, ['R', 'Y'])).toBeNull();
    const done = after(['R', 'Y'], '+R -R +Y -Y');
    expect(arrowIn(done)).toBeNull();
    expect(arrowOut(done, ['R', 'Y'])).toBeNull();
  });

  it('only ever moves a carriage in from the waiting track or out onto the train', () => {
    for (const level of LEVELS) {
      for (const yard of reachableYards(level)) {
        for (const { move, yard: next } of legalMoves(yard, level.picture)) {
          // Nothing goes back to the waiting track, and nothing comes off the train.
          expect(next.train.slice(0, yard.train.length)).toEqual(yard.train);
          expect(yard.waiting.slice(yard.waiting.length - next.waiting.length)).toEqual(next.waiting);
          if (move.kind === 'in') {
            expect(next.waiting).toEqual(yard.waiting.slice(1));
            expect(next.siding).toEqual([...yard.siding, move.car]);
            expect(next.train).toEqual(yard.train);
          } else {
            expect(next.waiting).toEqual(yard.waiting);
            expect(next.siding).toEqual(yard.siding.slice(0, -1));
            expect(next.train).toEqual([...yard.train, move.car]);
            // The train is always the start of the picture.
            expect(next.train).toEqual(level.picture.slice(0, next.train.length));
          }
        }
      }
    }
  });

  it('refuses to apply a move that is not possible', () => {
    expect(() => applyMove(startYard(['R', 'Y']), { kind: 'in', car: 'Y' })).toThrow();
    expect(() => applyMove(startYard(['R', 'Y']), { kind: 'out', car: 'R' })).toThrow();
  });

  it('is stuck when the carriage the train needs is buried in the siding', () => {
    const mix = levelById(4);
    expect(stuck(after(mix.cars, '+R +Y +B'), mix.picture)).toEqual({ need: 'Y', front: 'B' });
    expect(stuck(after(mix.cars, '+R +Y'), mix.picture)).toBeNull();
    expect(stuck(after(mix.cars, '+R'), mix.picture)).toBeNull();
    const first = levelById(1);
    expect(stuck(after(first.cars, '+R +Y'), first.picture)).toEqual({ need: 'R', front: 'Y' });
  });
});
