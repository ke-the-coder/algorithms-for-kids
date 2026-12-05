import { describe, expect, it } from 'vitest';
import { reachable } from '@shared/search';
import { levelById } from '../src/logic/levels';
import {
  applyMove,
  arrangementOf,
  isMatch,
  keyOf,
  soClose,
  stepToMove,
  stepsFrom,
  tickCount,
  ticks,
  tryLift,
  tryMove,
  type Block,
  type Spots,
} from '../src/logic/rules';
import { problemFor } from '../src/logic/solver';

// The classic Sussman anomaly start (C on A, B alone, as blue on red with green alone). Level 4 now starts one step into its trap.
const SUSSMAN: Spots = [['R', 'B'], ['G'], []];

const ground = (blocks: Block[]) => blocks.map((block) => [block]);

function countArrangements(blocks: Block[]) {
  const states = reachable(problemFor([blocks]), arrangementOf(ground(blocks)));
  const edges = new Set<string>();
  for (const state of states) {
    for (const { next } of stepsFrom(state)) {
      const a = keyOf(state);
      const b = keyOf(next);
      edges.add(a < b ? `${a}~${b}` : `${b}~${a}`);
    }
  }
  return { arrangements: states.length, moves: edges.size };
}

describe('counting', () => {
  it('has 3, 13 and 73 arrangements for 2, 3 and 4 blocks, joined by 2, 15 and 120 moves', () => {
    expect(countArrangements(['R', 'B'])).toEqual({ arrangements: 3, moves: 2 });
    expect(countArrangements(['R', 'G', 'B'])).toEqual({ arrangements: 13, moves: 15 });
    expect(countArrangements(['R', 'G', 'B', 'P'])).toEqual({ arrangements: 73, moves: 120 });
  });

  it('can undo every move', () => {
    const states = reachable(problemFor([['R', 'G', 'B', 'P']]), arrangementOf(ground(['R', 'G', 'B', 'P'])));
    for (const state of states) {
      for (const { next } of stepsFrom(state)) {
        expect(stepsFrom(next).some((back) => keyOf(back.next) === keyOf(state))).toBe(true);
      }
    }
  });
});

describe('the rules', () => {
  const sussman = { ...levelById(4), start: SUSSMAN };

  it('refuses to lift red at the Sussman start, naming blue', () => {
    expect(tryLift(sussman.start, 'R')).toEqual({ ok: false, onTop: 'B' });
    expect(tryMove(sussman.start, 'R', 2)).toEqual({ kind: 'covered', onTop: 'B' });
    expect(tryLift(sussman.start, 'B')).toEqual({ ok: true, from: 0 });
  });

  it('names the block directly on top, not the one at the top of the stack', () => {
    const tower: Spots = [['B', 'G', 'R'], [], []];
    expect(tryLift(tower, 'B')).toEqual({ ok: false, onTop: 'G' });
  });

  it('does not count putting a block back on its own spot', () => {
    expect(tryMove(sussman.start, 'B', 0)).toEqual({ kind: 'back' });
  });

  it('does not count a lone block moved to another empty spot, and its key stays the same', () => {
    const attempt = tryMove(sussman.start, 'G', 2);
    expect(attempt.kind).toBe('tidy');
    if (attempt.kind === 'tidy') {
      expect(attempt.spots).toEqual([['R', 'B'], [], ['G']]);
      expect(keyOf(attempt.spots)).toBe(keyOf(sussman.start));
    }
  });

  it('counts a block from a stack to an empty spot, and a lone block onto another stack', () => {
    expect(tryMove(sussman.start, 'B', 2)).toMatchObject({ kind: 'move', move: { block: 'B', from: 0, to: 2 } });
    expect(tryMove(sussman.start, 'G', 0)).toMatchObject({ kind: 'move', spots: [['R', 'B', 'G'], [], []] });
  });

  it('matches the picture on any spots', () => {
    const picture = sussman.picture;
    expect(isMatch([['B', 'G', 'R'], [], []], picture)).toBe(true);
    expect(isMatch([[], [], ['B', 'G', 'R']], picture)).toBe(true);
    expect(isMatch([[], ['B', 'G', 'R'], []], picture)).toBe(true);
    expect(isMatch([['B', 'G'], ['R'], []], picture)).toBe(false);
  });

  it('ticks a block when it sits on the same thing as in the picture', () => {
    const t = ticks([['R'], ['G'], ['B']], sussman.picture);
    expect([...t.entries()]).toEqual([
      ['R', false],
      ['G', false],
      ['B', true],
    ]);
    expect(tickCount(sussman.start, sussman.picture)).toBe(0);
  });

  it('puts "the ground" on the first empty spot that is not the block\'s own', () => {
    expect(stepToMove([['R', 'B'], ['G'], []], { block: 'B', onto: 'ground' })).toEqual({ block: 'B', from: 0, to: 2 });
    expect(stepToMove([[], ['R', 'B'], ['G']], { block: 'B', onto: 'ground' })).toEqual({ block: 'B', from: 1, to: 0 });
    expect(stepToMove([['R'], ['G'], ['B']], { block: 'R', onto: 'G' })).toEqual({ block: 'R', from: 0, to: 1 });
  });

  it('throws on applying something that is not a move', () => {
    expect(() => applyMove(sussman.start, { block: 'R', from: 0, to: 2 })).toThrow();
  });
});

describe('"So close?"', () => {
  const picture = levelById(4).picture;

  it('fires after red onto green from all on the ground (x red, y and w green)', () => {
    const after = applyMove([['R'], ['G'], ['B']], { block: 'R', from: 0, to: 1 });
    expect(soClose(after, picture, 'R')).toEqual({ x: 'R', y: 'G', w: 'G' });
  });

  it('fires after green onto blue at the Sussman start (w blue)', () => {
    const after = applyMove(SUSSMAN, { block: 'G', from: 1, to: 0 });
    expect(soClose(after, picture, 'G')).toEqual({ x: 'G', y: 'B', w: 'B' });
  });

  it('fires after red onto green at the level 6 start, because green is still on purple', () => {
    const six = levelById(6);
    const after = applyMove(six.start, { block: 'R', from: 1, to: 0 });
    expect(soClose(after, six.picture, 'R')).toEqual({ x: 'R', y: 'G', w: 'G' });
  });

  it('does not fire after blue goes to the ground at the Sussman start', () => {
    const after = applyMove(SUSSMAN, { block: 'B', from: 0, to: 2 });
    expect(soClose(after, picture, 'B')).toBeNull();
  });

  it('does not fire when the moved block has no ✓, or everything under it has', () => {
    expect(soClose([['B', 'R'], ['G'], []], picture, 'R')).toBeNull();
    expect(soClose([['B', 'G'], ['R'], []], picture, 'G')).toBeNull();
  });
});
