import { describe, expect, it } from 'vitest';
import { firstHint, secondHint } from '../src/logic/hints';
import { LEVELS, levelById } from '../src/logic/levels';
import { applyMove, fromKey, spotOf, stepToMove, type Spots } from '../src/logic/rules';
import { distances, movesLeft } from '../src/logic/solver';

// The classic Sussman anomaly start (C on A, B alone, as blue on red with green alone). Level 4 now starts one step into its trap.
const SUSSMAN: Spots = [['R', 'B'], ['G'], []];

/** Every arrangement of a level, set out on its spots (stacks first, empty spots after). */
function everySpots(levelId: number): Spots[] {
  const level = levelById(levelId);
  return [...distances(level.picture).keys()].map((key) => {
    const stacks: Spots = fromKey(key);
    return [...stacks, ...Array.from({ length: level.blocks.length - stacks.length }, () => [])];
  });
}

describe('the first ask', () => {
  it('asks about the bottom of the picture', () => {
    expect(firstHint(levelById(4).picture)).toEqual({ stack: ['B', 'G', 'R'], bottom: 'B' });
    expect(firstHint(levelById(5).picture).bottom).toBe('G');
  });
});

describe('the second ask', () => {
  it('leaves one move fewer to go, from every arrangement on every level', () => {
    for (const level of LEVELS) {
      for (const spots of everySpots(level.id)) {
        const hint = secondHint(level.picture, spots);
        const left = movesLeft(level.picture, spots);
        if (left === 0) {
          expect(hint).toBeNull();
          continue;
        }
        expect(hint?.kind).toBe('lift');
        if (hint?.kind !== 'lift') continue;
        const move = stepToMove(spots, { block: hint.block, onto: hint.onto });
        expect(move.from).toBe(hint.spot);
        expect(movesLeft(level.picture, applyMove(spots, move))).toBe(left - 1);
      }
    }
  });

  it('says "lift it off" with the block it sits on, when the move clears a block to the ground', () => {
    const four = { ...levelById(4), start: SUSSMAN };
    expect(secondHint(four.picture, four.start)).toEqual({ kind: 'lift', block: 'B', onto: 'ground', under: 'R', spot: 0 });
  });

  it('names the target when the right block is held, and says to put it back when a wrong one is', () => {
    for (const level of LEVELS) {
      for (const spots of everySpots(level.id)) {
        const left = movesLeft(level.picture, spots);
        if (left === 0) continue;
        for (const stack of spots) {
          const held = stack[stack.length - 1];
          if (!held) continue;
          const hint = secondHint(level.picture, spots, held);
          const own = spotOf(spots, held);
          if (hint?.kind === 'put') {
            expect(hint.spot).not.toBe(own);
            expect(movesLeft(level.picture, applyMove(spots, { block: held, from: own, to: hint.spot }))).toBe(left - 1);
          } else {
            expect(hint).toEqual({ kind: 'back', block: held, spot: own });
            // No shortest plan starts with this block.
            for (let to = 0; to < spots.length; to += 1) {
              if (to === own) continue;
              const next = spots.map((s) => s.slice());
              next[own].pop();
              next[to].push(held);
              expect(movesLeft(level.picture, next)).toBeGreaterThanOrEqual(left);
            }
          }
        }
      }
    }
  });

  it('never puts "the ground" on the held block\'s own spot', () => {
    // Blue is lifted from spot 1 of the Sussman start: the ground is spot 3, not its own.
    const four = { ...levelById(4), start: SUSSMAN };
    const spots: Spots = [[], ['R', 'B'], ['G']];
    expect(secondHint(four.picture, spots, 'B')).toEqual({ kind: 'put', block: 'B', onto: 'ground', spot: 0 });
    expect(secondHint(four.picture, four.start, 'B')).toEqual({ kind: 'put', block: 'B', onto: 'ground', spot: 2 });
  });

  it('tells the child to put red back when red is held at the start of level 2 (red on green is the trap)', () => {
    const two = levelById(2);
    expect(secondHint(two.picture, two.start, 'R')).toEqual({ kind: 'back', block: 'R', spot: 0 });
    expect(secondHint(two.picture, two.start, 'G')).toEqual({ kind: 'put', block: 'G', onto: 'B', spot: 2 });
  });

  it('accepts either shortest first move on level 6 when its block is held', () => {
    const six = levelById(6);
    expect(secondHint(six.picture, six.start, 'G')?.kind).toBe('put');
  });
});
