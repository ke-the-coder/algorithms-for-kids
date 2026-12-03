import { describe, expect, it } from 'vitest';
import { hintFor } from '../src/logic/hint';
import { LEVELS, levelById } from '../src/logic/levels';
import { applyMove, startYard, stuck, yardKey, type Move } from '../src/logic/rules';
import {
  canBeMade,
  canFinish,
  furthestStart,
  movesLeft,
  nextMove,
  reachableYards,
  solution,
  yardsInPlay,
} from '../src/logic/solver';

const m = (text: string): Move[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((word) => ({ kind: word[0] === '+' ? 'in' : 'out', car: word[1] as Move['car'] }));

/**
 * The numbers in the brief's level table: made?, the one way, states (every
 * yard the two moves reach), stuck (the stuck yards a child can get to: the
 * game freezes at the first one). In play, levels 6 and 7 have one yard fewer
 * than "states": the one past a stuck yard.
 */
const TABLE: Record<number, { made: boolean; way: string | null; states: number; stuck: number; inPlay: number }> = {
  1: { made: true, way: '+R -R +Y -Y', states: 6, stuck: 1, inPlay: 6 },
  2: { made: true, way: '+R +Y -Y -R', states: 5, stuck: 0, inPlay: 5 },
  3: { made: true, way: '+R +Y +B -B -Y -R', states: 7, stuck: 0, inPlay: 7 },
  4: { made: true, way: '+R +Y -Y -R +B -B', states: 9, stuck: 2, inPlay: 9 },
  5: { made: false, way: null, states: 5, stuck: 1, inPlay: 5 },
  6: { made: true, way: '+R +Y -Y +B -B -R +G -G', states: 13, stuck: 3, inPlay: 12 },
  7: { made: false, way: null, states: 9, stuck: 2, inPlay: 8 },
};

describe('the levels, by the search', () => {
  it.each(LEVELS.map((level) => [level.id]))('level %i has the numbers in the brief', (id) => {
    const level = levelById(id);
    const want = TABLE[id];
    expect(canBeMade(level)).toBe(want.made);
    // The level's own flag is only checked here: the game asks the search.
    expect(level.canBeMade).toBe(canBeMade(level));
    expect(solution(level)).toEqual(want.way === null ? null : m(want.way));
    expect(reachableYards(level)).toHaveLength(want.states);
    const inPlay = yardsInPlay(level);
    expect(inPlay).toHaveLength(want.inPlay);
    expect(inPlay.filter((yard) => stuck(yard, level.picture))).toHaveLength(want.stuck);
  });

  it('makes every train that can be made in exactly 2 moves per carriage', () => {
    for (const level of LEVELS) {
      if (!canBeMade(level)) continue;
      expect(movesLeft(level, startYard(level.cars))).toBe(2 * level.cars.length);
    }
  });

  it('is stuck exactly when the level can no longer be finished, on every level that can be made', () => {
    for (const level of LEVELS) {
      if (!canBeMade(level)) continue;
      for (const yard of reachableYards(level)) {
        expect(stuck(yard, level.picture) !== null).toBe(!canFinish(level, yard));
      }
    }
  });

  it('finds the furthest the picture gets on the levels that can’t be made', () => {
    const five = furthestStart(levelById(5));
    expect(five.moves).toEqual(m('+R +Y +B -B'));
    expect(five.yard).toEqual({ waiting: [], siding: ['R', 'Y'], train: ['B'] });
    const seven = furthestStart(levelById(7));
    expect(seven.moves).toEqual(m('+R +Y -Y +B +G -G'));
    expect(seven.yard).toEqual({ waiting: [], siding: ['R', 'B'], train: ['Y', 'G'] });
  });
});

describe('hints', () => {
  it('asks about the carriage the train needs next', () => {
    expect(hintFor(levelById(4), startYard(['R', 'Y', 'B']))?.next).toBe('Y');
    const yard = [...m('+R +Y -Y')].reduce(applyMove, startYard(['R', 'Y', 'B']));
    expect(hintFor(levelById(4), yard)?.next).toBe('R');
  });

  it('gives a move that leaves one move fewer, from every yard that isn’t stuck', () => {
    for (const level of LEVELS) {
      if (!canBeMade(level)) continue;
      for (const yard of reachableYards(level)) {
        const hint = hintFor(level, yard);
        const left = movesLeft(level, yard);
        if (left === 0) {
          expect(hint).toBeNull();
          continue;
        }
        if (stuck(yard, level.picture)) {
          expect(hint?.second).toEqual({ kind: 'undo' });
          continue;
        }
        expect(hint?.second.kind).toBe('move');
        if (hint?.second.kind !== 'move') continue;
        expect(hint.second.move).toEqual(nextMove(level, yard));
        expect(movesLeft(level, applyMove(yard, hint.second.move))).toBe(left! - 1);
      }
    }
  });

  it.each([
    [5, ['B']],
    [7, ['Y', 'G']],
  ])('on level %i, following the second ask from the start ends stuck with %j on the train', (id, train) => {
    const level = levelById(id);
    let yard = startYard(level.cars);
    const seen = new Set<string>();
    for (;;) {
      const second = hintFor(level, yard)!.second;
      if (second.kind !== 'move') {
        expect(second).toEqual({ kind: 'question' });
        break;
      }
      expect(seen.has(yardKey(yard))).toBe(false);
      seen.add(yardKey(yard));
      yard = applyMove(yard, second.move);
    }
    expect(stuck(yard, level.picture)).not.toBeNull();
    expect(yard.train).toEqual(train);
  });

  it('asks the question from any stuck yard on a level that can’t be made', () => {
    for (const id of [5, 7]) {
      const level = levelById(id);
      for (const yard of reachableYards(level)) {
        const second = hintFor(level, yard)!.second;
        if (stuck(yard, level.picture)) expect(second).toEqual({ kind: 'question' });
        else expect(second.kind).toBe('move');
      }
    }
  });
});
