import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, MAX_PILE } from '../src/logic/levels';
import {
  applyTake,
  bestFirst,
  isMagic,
  legalTakes,
  magicList,
  winner,
  winningTake,
  type Level,
} from '../src/logic/rules';

const level = (id: number): Level => levelById(id);

describe('the levels', () => {
  it('have the magic piles in the brief’s table', () => {
    const table: Record<number, number[]> = {
      1: [0, 3, 6],
      2: [0, 3, 6, 9],
      3: [0, 3, 6, 9, 12],
      4: [0, 4, 8, 12],
      5: [1, 4, 7, 10],
      6: [0, 2, 7, 9, 14],
    };
    for (const lv of LEVELS) {
      expect(magicList(lv, Math.max(...lv.piles)), `level ${lv.id}`).toEqual(table[lv.id]);
    }
  });

  it('all let you take 1, so every pile has a move', () => {
    for (const lv of LEVELS) expect(lv.take).toContain(1);
  });

  it('can all be won by going first on a level where the child can’t choose', () => {
    for (const lv of LEVELS.filter((l) => l.first === 'you')) {
      for (const pile of lv.piles) expect(bestFirst(lv, pile), `level ${lv.id}, pile ${pile}`).toBe('you');
    }
  });

  it('mix go-first and go-second wins wherever the child chooses, so stars need the rule', () => {
    for (const lv of LEVELS.filter((l) => l.first === 'choose')) {
      const ways = new Set(lv.piles.map((pile) => bestFirst(lv, pile)));
      expect([...ways].sort(), `level ${lv.id}`).toEqual(['beep', 'you']);
    }
  });

  it('have three different piles each, within the room the layouts make', () => {
    for (const lv of LEVELS) {
      expect(new Set(lv.piles).size).toBe(3);
      for (const pile of lv.piles) expect(pile).toBeLessThanOrEqual(15);
    }
    expect(MAX_PILE).toBe(14);
  });
});

describe('taking', () => {
  it('allows only the level’s counts, at least one and never more than are left', () => {
    expect(legalTakes(level(1), 7)).toEqual([1, 2]);
    expect(legalTakes(level(1), 1)).toEqual([1]);
    expect(legalTakes(level(6), 3)).toEqual([1, 3]);
    expect(legalTakes(level(4), 2)).toEqual([1, 2]);
  });

  it('rejects taking none, more than are left, or a count the level doesn’t allow', () => {
    const start = { pile: 5, toMove: 'you' as const };
    expect(() => applyTake(level(1), start, 0)).toThrow();
    expect(() => applyTake(level(1), start, 3)).toThrow();
    expect(() => applyTake(level(1), { pile: 1, toMove: 'you' }, 2)).toThrow();
    expect(() => applyTake(level(6), start, 2)).toThrow();
    expect(() => applyTake(level(1), start, 1.5)).toThrow();
    expect(() => applyTake(level(1), { pile: 0, toMove: 'you' }, 1)).toThrow();
  });

  it('passes the turn', () => {
    expect(applyTake(level(1), { pile: 5, toMove: 'you' }, 2)).toEqual({ pile: 3, toMove: 'beep' });
    expect(applyTake(level(1), { pile: 3, toMove: 'beep' }, 1)).toEqual({ pile: 2, toMove: 'you' });
  });
});

describe('winning', () => {
  it('goes to whoever takes the golden acorn', () => {
    const end = applyTake(level(3), { pile: 2, toMove: 'you' }, 2);
    expect(winner(level(3), end)).toBe('you');
    const beepTook = applyTake(level(3), { pile: 1, toMove: 'beep' }, 1);
    expect(winner(level(3), beepTook)).toBe('beep');
  });

  it('goes against whoever takes the prickly chestnut', () => {
    const youTook = applyTake(level(5), { pile: 1, toMove: 'you' }, 1);
    expect(winner(level(5), youTook)).toBe('beep');
    const beepTook = applyTake(level(5), { pile: 2, toMove: 'beep' }, 2);
    expect(winner(level(5), beepTook)).toBe('you');
  });

  it('is undecided while acorns are left', () => {
    expect(winner(level(1), { pile: 3, toMove: 'you' })).toBeNull();
  });
});

describe('hints', () => {
  it('always point at a move that leaves a magic pile, from every winning position', () => {
    for (const lv of LEVELS) {
      for (let pile = 1; pile <= 20; pile += 1) {
        const take = winningTake(lv, pile);
        if (isMagic(lv, pile)) {
          expect(take, `level ${lv.id}, pile ${pile}`).toBeNull();
        } else {
          expect(take, `level ${lv.id}, pile ${pile}`).not.toBeNull();
          expect(legalTakes(lv, pile)).toContain(take);
          expect(isMagic(lv, pile - take!), `level ${lv.id}, pile ${pile}`).toBe(true);
        }
      }
    }
  });

  it('say "take 1, leave 9" from 10 with 1 or 2 per turn', () => {
    expect(winningTake(level(3), 10)).toBe(1);
  });
});
