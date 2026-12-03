import { describe, expect, it } from 'vitest';
import { bridgesOf, crossings } from '../src/logic/bridges';
import { claim } from '../src/logic/claim';
import { LEVELS, levelById, type Level } from '../src/logic/levels';
import { allPictures, movesNeeded, playable, reasonFor } from '../src/logic/picture';
import type { Car } from '../src/logic/rules';
import { canBeMade, solution } from '../src/logic/solver';

const ALL: Car[] = ['R', 'Y', 'B', 'G'];
const NAMES: Record<string, Car> = { red: 'R', yellow: 'Y', blue: 'B', green: 'G' };

let nextId = 1000;
/** A level made up on the spot, so the solver can be asked about any picture. */
const levelFor = (cars: readonly Car[], picture: readonly Car[]): Level => ({
  id: nextId++,
  cars,
  picture,
  canBeMade: true,
  claimButton: true,
});

describe('which trains can be made', () => {
  it.each([
    [2, 2, 2],
    [3, 5, 6],
    [4, 14, 24],
  ])('%i carriages can make %i of %i orders', (n, made, orders) => {
    const cars = ALL.slice(0, n);
    const pictures = allPictures(cars);
    expect(pictures).toHaveLength(orders);
    expect(pictures.filter((picture) => canBeMade(levelFor(cars, picture)))).toHaveLength(made);
  });

  it('5 carriages can make 42 of 120 orders, and the reason agrees with the search on all of them', () => {
    // There are only four carriage colours; the rules never look at a carriage's name, so a fifth can be any letter.
    const five = ['R', 'Y', 'B', 'G', 'P'] as unknown as Car[];
    const pictures = allPictures(five);
    expect(pictures).toHaveLength(120);
    const made = pictures.filter((picture) => canBeMade(levelFor(five, picture)));
    expect(made).toHaveLength(42);
    for (const picture of pictures) {
      expect(reasonFor(five, picture) === null).toBe(canBeMade(levelFor(five, picture)));
    }
  });

  it('lists exactly these 10 trains that 4 carriages can’t make', () => {
    const expected = [
      'red-green-yellow-blue',
      'yellow-green-red-blue',
      'blue-red-yellow-green',
      'blue-red-green-yellow',
      'blue-green-red-yellow',
      'green-red-yellow-blue',
      'green-red-blue-yellow',
      'green-yellow-red-blue',
      'green-yellow-blue-red',
      'green-blue-red-yellow',
    ].map((train) => train.split('-').map((name) => NAMES[name]));
    const cant = allPictures(ALL).filter((picture) => !canBeMade(levelFor(ALL, picture)));
    expect(cant).toEqual(expected);
  });

  it.each([2, 3, 4])('the reason agrees with the search on every picture of %i carriages', (n) => {
    const cars = ALL.slice(0, n);
    for (const picture of allPictures(cars)) {
      expect(reasonFor(cars, picture) === null).toBe(canBeMade(levelFor(cars, picture)));
    }
  });

  it('gives the reasons for levels 5 and 7', () => {
    expect(reasonFor(levelById(5).cars, levelById(5).picture)).toEqual({ a: 'B', b: 'R', c: 'Y' });
    expect(reasonFor(levelById(7).cars, levelById(7).picture)).toEqual({ a: 'G', b: 'R', c: 'B' });
  });

  it('needs, for a picture that can be made, exactly the moves of its one way', () => {
    for (const n of [2, 3, 4]) {
      const cars = ALL.slice(0, n);
      for (const picture of allPictures(cars)) {
        const level = levelFor(cars, picture);
        if (canBeMade(level)) expect(movesNeeded(cars, picture)).toEqual(solution(level));
        // Every carriage goes in once and out once.
        expect(movesNeeded(cars, picture)).toHaveLength(2 * n);
      }
    }
  });

  it('needs moves for a picture that can’t be made that break the rules', () => {
    for (const n of [3, 4]) {
      const cars = ALL.slice(0, n);
      for (const picture of allPictures(cars)) {
        if (reasonFor(cars, picture) === null) continue;
        expect(playable(cars, movesNeeded(cars, picture))).toBeNull();
      }
    }
  });
});

describe('the bridges', () => {
  it('never cross for a train that is made', () => {
    for (const n of [2, 3, 4]) {
      const cars = ALL.slice(0, n);
      for (const picture of allPictures(cars)) {
        const moves = solution(levelFor(cars, picture));
        if (!moves) continue;
        const bridges = bridgesOf(moves);
        expect(bridges).toHaveLength(n);
        expect(crossings(bridges)).toEqual([]);
      }
    }
  });

  it('cross at least once for every train that can’t be made', () => {
    for (const n of [3, 4]) {
      const cars = ALL.slice(0, n);
      for (const picture of allPictures(cars)) {
        if (canBeMade(levelFor(cars, picture))) continue;
        expect(crossings(bridgesOf(movesNeeded(cars, picture))).length).toBeGreaterThan(0);
      }
    }
  });

  it('crosses red and yellow on level 5', () => {
    const level = levelById(5);
    const pairs = crossings(bridgesOf(movesNeeded(level.cars, level.picture)));
    expect(pairs.map(([p, r]) => [p.car, r.car])).toEqual([['R', 'Y']]);
  });
});

describe('a claim', () => {
  it('is right on levels 5 and 7, with the reason and the crossing bridges', () => {
    const five = claim(levelById(5));
    expect(five.right).toBe(true);
    if (five.right) {
      expect(five.reason).toEqual({ a: 'B', b: 'R', c: 'Y' });
      expect(five.crossings.length).toBe(1);
    }
    const seven = claim(levelById(7));
    expect(seven.right).toBe(true);
    if (seven.right) {
      expect(seven.reason).toEqual({ a: 'G', b: 'R', c: 'B' });
      expect(seven.crossings.length).toBeGreaterThan(0);
    }
  });

  it('says "it can be done" on every other level', () => {
    for (const level of LEVELS) {
      if (level.id === 5 || level.id === 7) continue;
      expect(claim(level)).toEqual({ right: false });
    }
  });
});
