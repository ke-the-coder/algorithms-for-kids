import { describe, expect, it } from 'vitest';
import { levelById } from '../src/logic/levels';
import {
  awaitingChoice,
  betterDecision,
  current,
  hops,
  isFinished,
  newRecord,
  pendingWrong,
  turningPoint,
  undone,
  withDecision,
  type Decision,
  type GameRecord,
} from '../src/logic/record';

const choose = (first: 'you' | 'beep'): Decision => ({ kind: 'choice', first });
const you = (count: number): Decision => ({ kind: 'take', who: 'you', count });
const beep = (count: number): Decision => ({ kind: 'take', who: 'beep', count });

function play(levelId: number, start: number, decisions: Decision[]): GameRecord {
  return decisions.reduce(withDecision, newRecord(levelById(levelId), start));
}

describe('a game record', () => {
  it('waits for the who-goes-first choice where the level asks for it', () => {
    expect(awaitingChoice(play(3, 10, []))).toBe(true);
    expect(current(play(3, 10, []))).toBeNull();
    expect(awaitingChoice(play(1, 7, []))).toBe(false);
    expect(current(play(1, 7, []))).toEqual({ pile: 7, toMove: 'you' });
    expect(current(play(3, 10, [choose('beep')]))).toEqual({ pile: 10, toMove: 'beep' });
  });

  it('replays the mock’s lost game: 10 → 8 → 6 → 5 → 3 → 2 → 0', () => {
    const game = play(3, 10, [choose('you'), you(2), beep(2), you(1), beep(2), you(1), beep(2)]);
    expect(isFinished(game)).toBe(true);
    expect(hops(game).map((hop) => [hop.who, hop.from, hop.to])).toEqual([
      ['you', 10, 8],
      ['beep', 8, 6],
      ['you', 6, 5],
      ['beep', 5, 3],
      ['you', 3, 2],
      ['beep', 2, 0],
    ]);
  });

  it('refuses a take out of turn', () => {
    expect(() => current(play(1, 7, [beep(1)]))).toThrow();
  });
});

describe('where it turned', () => {
  it('is the first move of the mock’s lost game', () => {
    const game = play(3, 10, [choose('you'), you(2), beep(2), you(1), beep(2), you(1), beep(2)]);
    expect(turningPoint(game)).toBe(1);
    expect(betterDecision(game, 1)).toEqual({ kind: 'take', who: 'you', count: 1 });
  });

  it('is the choice when going first from 12 on level 4', () => {
    const game = play(4, 12, [choose('you'), you(1), beep(3), you(2), beep(2), you(4 - 3), beep(3)]);
    expect(isFinished(game)).toBe(true);
    expect(turningPoint(game)).toBe(0);
    expect(betterDecision(game, 0)).toEqual({ kind: 'choice', first: 'beep' });
  });

  it('is the choice when going second from a pile that isn’t magic', () => {
    expect(turningPoint(play(3, 10, [choose('beep')]))).toBe(0);
  });

  it('is nowhere in a game played right', () => {
    expect(turningPoint(play(3, 10, [choose('you'), you(1), beep(2), you(1), beep(1), you(2)]))).toBeNull();
    expect(turningPoint(play(4, 12, [choose('beep'), beep(3), you(1)]))).toBeNull();
  });

  it('is the latest wrong decision when a short-sighted Beep slips and the child slips again', () => {
    // Level 2: from 8 the winning take is 2. The child takes 1 (wrong), Beep slips back to a winning
    // pile for the child (5), and the child goes wrong again (5 → 4 instead of 5 → 3).
    const game = play(2, 8, [choose('you'), you(1), beep(2), you(1)]);
    expect(turningPoint(game)).toBe(3);
  });
});

describe('the wrong decision Beep may yet notice', () => {
  it('stays pending while the child is losing', () => {
    const game = play(1, 7, [you(2), beep(1)]);
    // 7 → 5 was wrong (7 → 6 wins). Beep 5 → 4 hands the child a winning pile again: it slipped.
    expect(pendingWrong(game)).toBeNull();
    expect(pendingWrong(play(1, 7, [you(2), beep(2)]))).toBe(0);
  });

  it('is cleared once the child has a winning position again', () => {
    expect(pendingWrong(play(2, 8, [choose('you'), you(1), beep(2)]))).toBeNull();
    expect(pendingWrong(play(2, 8, [choose('you'), you(1), beep(2), you(1)]))).toBe(3);
  });
});

describe('undo', () => {
  it('takes back the child’s last move and Beep’s reply to it', () => {
    const game = play(3, 10, [choose('you'), you(1), beep(2), you(1), beep(1)]);
    expect(undone(game)!.decisions).toEqual([choose('you'), you(1), beep(2)]);
  });

  it('goes back to the who-goes-first choice when Beep went first and the child hasn’t moved', () => {
    const game = play(3, 9, [choose('beep'), beep(1)]);
    expect(undone(game)!.decisions).toEqual([]);
  });

  it('has nothing to take back at the start of level 1', () => {
    expect(undone(play(1, 7, []))).toBeNull();
  });
});

describe('the game map', () => {
  it('shows the mock’s lost game: magic stones, hops, where it turned and the better move', async () => {
    const { buildStoneMap } = await import('../src/logic/map');
    const map = buildStoneMap(play(3, 10, [choose('you'), you(2), beep(2), you(1), beep(2), you(1), beep(2)]));
    expect(map.stones.map((stone) => stone.pile)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect(map.stones.filter((stone) => stone.magic).map((stone) => stone.pile)).toEqual([9, 6, 3, 0]);
    expect(map.order[0]).toBe(0);
    expect(map.hops).toHaveLength(6);
    expect(map.turn).toMatchObject({ index: 1, from: 10, better: { kind: 'take', count: 1 } });
  });

  it('marks the start when the game turned at the choice', async () => {
    const { buildStoneMap } = await import('../src/logic/map');
    const map = buildStoneMap(play(4, 12, [choose('you'), you(1), beep(3)]));
    expect(map.turn).toMatchObject({ index: 0, from: 12, better: { kind: 'choice', first: 'beep' } });
  });

  it('has no turn in a game played right', async () => {
    const { buildStoneMap } = await import('../src/logic/map');
    expect(buildStoneMap(play(3, 10, [choose('you'), you(1), beep(2), you(1)])).turn).toBeNull();
  });

  it('opens the tree view on the mock’s position: 5, the biggest of Beep’s turns that fits', async () => {
    const { defaultTreePile, treeFits } = await import('../src/logic/map');
    const game = play(3, 10, [choose('you'), you(2), beep(2), you(1), beep(2), you(1), beep(2)]);
    expect(defaultTreePile(game)).toBe(5);
    expect(treeFits(levelById(3), 8, 'end')).toBe(false);
    // A Beep that looks 2 ahead has a small tree from anywhere.
    expect(defaultTreePile(play(2, 10, [choose('beep')]))).toBe(10);
  });

  it('picks hand-written steps for each rule set', async () => {
    const { findSteps } = await import('../src/logic/map');
    expect([1, 2, 3, 4, 5, 6].map((id) => findSteps(levelById(id)))).toEqual(['g12', 'g12', 'g12', 'g123', 'p12', 'g134']);
  });
});
