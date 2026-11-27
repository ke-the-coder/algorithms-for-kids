import { describe, expect, it } from 'vitest';
import {
  crosses,
  goBack,
  isWon,
  moveIn,
  sees,
  seers,
  startCliff,
  stuckState,
  usableCaves,
  type Cliff,
} from '../src/logic/rules';

/** Moves dragons in, top first, by cave number counting from 1 as the child does. */
function cliffOf(size: number, caves: number[], tried: Record<number, number[]> = {}): Cliff {
  let cliff = startCliff(size);
  for (const cave of caves) {
    const result = moveIn(cliff, cliff.placed.length, cave - 1);
    if (!result.ok) throw new Error(`cave ${cave} refused: ${result.reason}`);
    cliff = result.cliff;
  }
  const footprints = cliff.tried.map((caves) => caves.slice());
  for (const [ledge, caves] of Object.entries(tried)) footprints[Number(ledge)] = caves.map((cave) => cave - 1);
  return { ...cliff, tried: footprints };
}

describe('seeing', () => {
  it('two caves see each other exactly when they share a ledge, a column or a slant', () => {
    for (let r1 = 0; r1 < 6; r1 += 1)
      for (let c1 = 0; c1 < 6; c1 += 1)
        for (let r2 = 0; r2 < 6; r2 += 1)
          for (let c2 = 0; c2 < 6; c2 += 1) {
            if (r1 === r2 && c1 === c2) continue;
            const line = r1 === r2 || c1 === c2 || r1 - c1 === r2 - c2 || r1 + c1 === r2 + c2;
            expect(sees(r1, c1, r2, c2)).toBe(line);
          }
  });

  it('lists who sees a cave, top first, and colours each ✗ by the topmost', () => {
    // Red in cave 1, green in cave 4 on a 4×4 cliff.
    const cliff = cliffOf(4, [1, 4]);
    expect(seers(cliff.placed, 2, 0)).toEqual([0]);
    expect(seers(cliff.placed, 2, 2)).toEqual([0, 1]);
    expect(seers(cliff.placed, 2, 1)).toEqual([]);
    const marks = crosses(cliff);
    expect(marks[0]).toEqual([null, null, null, null]);
    expect(marks[1]).toEqual([null, null, null, null]);
    expect(marks[2]).toEqual([0, null, 0, 1]);
    expect(marks[3]).toEqual([0, 1, null, 0]);
  });
});

describe('moving in', () => {
  it('accepts a free cave on the glowing ledge only', () => {
    const cliff = cliffOf(4, [1]);
    expect(moveIn(cliff, 0, 2)).toEqual({ ok: false, reason: 'ledge' });
    expect(moveIn(cliff, 2, 1)).toEqual({ ok: false, reason: 'ledge' });
    expect(moveIn(cliff, 1, 1)).toEqual({ ok: false, reason: 'seen', seenBy: [0] });
    const moved = moveIn(cliff, 1, 2);
    expect(moved.ok && moved.cliff.placed).toEqual([0, 2]);
  });

  it('refuses a cave with footprints', () => {
    const cliff = cliffOf(4, [1], { 1: [3] });
    expect(moveIn(cliff, 1, 2)).toEqual({ ok: false, reason: 'tried' });
    expect(usableCaves(cliff)).toEqual([3]);
  });

  it('wins when every dragon has a cave', () => {
    expect(isWon(cliffOf(4, [2, 4, 1, 3]))).toBe(true);
    expect(isWon(cliffOf(4, [2, 4, 1]))).toBe(false);
  });
});

describe('stuck', () => {
  it('on 4×4, red in 1 and green in 3 leaves blue nowhere to go', () => {
    expect(stuckState(cliffOf(4, [1, 3]))).toEqual({ kind: 'nowhere', ledge: 2 });
    expect(stuckState(cliffOf(4, [1, 4]))).toEqual({ kind: 'none' });
  });

  it('on 6×6, red in 1, green in 6 and blue in 2 is a dead end ahead for yellow, then all tried for blue', () => {
    const cliff = cliffOf(6, [1, 6, 2], { 2: [4] });
    expect(stuckState(cliff)).toEqual({ kind: 'ahead', ledge: 4 });
    // Purple still has a cave: the child may move it in, and nothing stops them.
    expect(usableCaves(cliff).length).toBeGreaterThan(0);
    const back = goBack(cliff)!;
    expect(back.footprints).toBe(true);
    expect(back.cliff.tried[2]).toEqual([3, 1]);
    expect(stuckState(back.cliff)).toEqual({ kind: 'tried', ledge: 2 });
  });
});

describe('footprints', () => {
  it('going back adds them only when stuck', () => {
    const changedMind = goBack(cliffOf(4, [1, 4]))!;
    expect(changedMind.footprints).toBe(false);
    expect(changedMind.cliff.tried).toEqual([[], [], [], []]);
    expect(changedMind.cliff.placed).toEqual([0]);

    const stuck = goBack(cliffOf(4, [1, 3]))!;
    expect(stuck.footprints).toBe(true);
    expect(stuck.dragon).toBe(1);
    expect(stuck.cave).toBe(2);
    expect(stuck.cliff.tried).toEqual([[], [2], [], []]);
  });

  it('moving in clears the next ledge’s footprints', () => {
    const cliff = cliffOf(4, [], { 0: [2], 1: [4] });
    const moved = moveIn(cliff, 0, 2);
    expect(moved.ok && moved.cliff.tried).toEqual([[1], [], [], []]);
  });

  it('has nothing to send back from an empty cliff', () => {
    expect(goBack(startCliff(4))).toBeNull();
  });

  it('replays the mock’s sample route on 4×4: 8 moves in, 4 go-backs', () => {
    type Step = { do: number | 'back'; placed: number[]; tried: number[][]; stuck: ReturnType<typeof stuckState> };
    const none = { kind: 'none' } as const;
    const route: Step[] = [
      { do: 0, placed: [0], tried: [[], [], [], []], stuck: none },
      { do: 2, placed: [0, 2], tried: [[], [], [], []], stuck: { kind: 'nowhere', ledge: 2 } },
      { do: 'back', placed: [0], tried: [[], [2], [], []], stuck: none },
      { do: 3, placed: [0, 3], tried: [[], [2], [], []], stuck: none },
      { do: 1, placed: [0, 3, 1], tried: [[], [2], [], []], stuck: { kind: 'nowhere', ledge: 3 } },
      { do: 'back', placed: [0, 3], tried: [[], [2], [1], []], stuck: { kind: 'tried', ledge: 2 } },
      { do: 'back', placed: [0], tried: [[], [2, 3], [], []], stuck: { kind: 'tried', ledge: 1 } },
      { do: 'back', placed: [], tried: [[0], [], [], []], stuck: none },
      { do: 1, placed: [1], tried: [[0], [], [], []], stuck: none },
      { do: 3, placed: [1, 3], tried: [[0], [], [], []], stuck: none },
      { do: 0, placed: [1, 3, 0], tried: [[0], [], [], []], stuck: none },
      { do: 2, placed: [1, 3, 0, 2], tried: [[0], [], [], []], stuck: none },
    ];
    let cliff = startCliff(4);
    let backs = 0;
    for (const step of route) {
      if (step.do === 'back') {
        cliff = goBack(cliff)!.cliff;
        backs += 1;
      } else {
        const result = moveIn(cliff, cliff.placed.length, step.do);
        expect(result.ok).toBe(true);
        if (result.ok) cliff = result.cliff;
      }
      expect(cliff.placed).toEqual(step.placed);
      expect(cliff.tried).toEqual(step.tried);
      expect(stuckState(cliff)).toEqual(step.stuck);
    }
    expect(backs).toBe(4);
    expect(isWon(cliff)).toBe(true);
  });
});
