import { describe, expect, it } from 'vitest';
import { LEVELS, levelById } from '../src/logic/levels';
import { applyTake, isMagic, isOver, legalTakes, winner, winningTake, type Level, type Player } from '../src/logic/rules';
import {
  alphaBeta,
  beepOptions,
  chooseOption,
  chosenPath,
  countNodes,
  depthOf,
  minimax,
  searchTree,
  verdictOf,
  type Random,
  type SearchNode,
} from '../src/logic/search';

/** A repeatable random source (mulberry32). */
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const withLook = (level: Level, lookAhead: number | 'end'): Level => ({ ...level, lookAhead });

/** The first move plain minimax would pick (highest score; the first of any tie). */
function minimaxMove(level: Level, pile: number, depth: number): { take: number; score: number } {
  let best = { take: 0, score: -Infinity };
  for (const take of legalTakes(level, pile)) {
    const score = minimax(level, pile - take, depth - 1, false);
    if (score > best.score) best = { take, score };
  }
  return best;
}

describe('minimax, seeing to the end', () => {
  it('agrees with the magic piles for every pile up to 20 on every level', () => {
    for (const level of LEVELS) {
      for (let pile = 1; pile <= 20; pile += 1) {
        const magic = isMagic(level, pile);
        // Beep to move from a magic pile loses; the child to move from one hands Beep the win.
        expect(minimax(level, pile, Infinity, true), `level ${level.id}, pile ${pile}`).toBe(magic ? -1 : 1);
        expect(minimax(level, pile, Infinity, false), `level ${level.id}, pile ${pile}`).toBe(magic ? 1 : -1);
      }
    }
  });
});

describe('alpha-beta', () => {
  it('gives the same score and move as plain minimax, at every look-ahead', () => {
    for (const level of LEVELS) {
      for (const look of [1, 2, 3, 'end'] as const) {
        for (let pile = 1; pile <= 20; pile += 1) {
          const depth = depthOf(look);
          const label = `level ${level.id}, look ${look}, pile ${pile}`;
          expect(alphaBeta(level, pile, depth, true), label).toBe(minimax(level, pile, depth, true));
          expect(alphaBeta(level, pile, depth, false), label).toBe(minimax(level, pile, depth, false));
          const tree = searchTree(level, pile, look);
          const plain = minimaxMove(level, pile, depth);
          expect(tree.score, label).toBe(plain.score);
          expect(tree.children[tree.best!].take, label).toBe(plain.take);
        }
      }
    }
  });

  it('scores each of Beep’s options exactly, the same as plain minimax', () => {
    for (const level of LEVELS) {
      for (const look of [1, 2, 'end'] as const) {
        const lv = withLook(level, look);
        for (let pile = 1; pile <= 16; pile += 1) {
          for (const option of beepOptions(lv, pile)) {
            expect(option.score).toBe(minimax(lv, option.left, depthOf(look) - 1, false));
          }
        }
      }
    }
  });

  it('skips exactly the branch the mock greys out, from 5 with 1 or 2 per turn', () => {
    const tree = searchTree(levelById(3), 5, 'end');
    const pruned: string[] = [];
    const walk = (node: SearchNode, path: number[]) => {
      if (node.status === 'pruned') pruned.push(path.join('-'));
      node.children.forEach((child) => walk(child, [...path, child.take!]));
    };
    walk(tree, []);
    // Under Beep's "take 1" (leaving 4), the child's "take 2" reply and everything below it.
    expect(pruned).toEqual(['1-2', '1-2-1', '1-2-1-1', '1-2-2']);
    // Nothing that was skipped got a score.
    expect(tree.children[0].children[1].score).toBeNull();
    // Beep chose "take 2, leave you 3", and saw that it wins.
    expect(tree.score).toBe(1);
    expect(chosenPath(tree)[1].take).toBe(2);
    expect(countNodes(tree)).toBe(20);
  });

  it('marks the positions at the look-ahead as "?"', () => {
    const tree = searchTree(levelById(2), 4, 2);
    const cut = tree.children[0].children;
    expect(cut.map((node) => [node.pile, node.status, node.score])).toEqual([
      [2, 'cutoff', 0],
      [1, 'cutoff', 0],
    ]);
  });
});

describe('Beep’s thought bubbles in the mock', () => {
  it('looking 2 ahead from 4: "take 1" is "?" and "take 2" is worrying', () => {
    const options = beepOptions(levelById(2), 4);
    expect(options.map((o) => [o.take, o.left, o.score])).toEqual([
      [1, 3, 0],
      [2, 2, -1],
    ]);
    expect(chooseOption(options, () => 0.99).take).toBe(1);
    expect(verdictOf(levelById(2), options)).toBe('cantSee');
  });

  it('seeing to the end from 8: "take 2" wins and "take 1" loses', () => {
    const options = beepOptions(levelById(3), 8);
    expect(options.map((o) => [o.take, o.left, o.score])).toEqual([
      [1, 7, -1],
      [2, 6, 1],
    ]);
    expect(chooseOption(options, () => 0).take).toBe(2);
    expect(verdictOf(levelById(3), options)).toBe('canWin');
  });

  it('says every move looks bad when it is left a magic pile', () => {
    const options = beepOptions(levelById(3), 9);
    expect(options.every((o) => o.score === -1)).toBe(true);
    expect(verdictOf(levelById(3), options)).toBe('allBad');
  });

  it('only notices a win one move ahead when it looks 1 move ahead', () => {
    expect(verdictOf(levelById(1), beepOptions(levelById(1), 2))).toBe('canWin');
    expect(verdictOf(levelById(1), beepOptions(levelById(1), 4))).toBe('seeOwn');
  });
});

describe('tie-breaking', () => {
  it('is random, so a Beep that can’t see far enough varies its play', () => {
    const options = beepOptions(levelById(1), 7);
    expect(options.every((o) => o.score === 0)).toBe(true);
    expect(chooseOption(options, () => 0).take).toBe(1);
    expect(chooseOption(options, () => 0.75).take).toBe(2);
  });

  it('never picks a worse move over a better one', () => {
    const random = seeded(7);
    for (let round = 0; round < 50; round += 1) {
      expect(chooseOption(beepOptions(levelById(3), 8), random).take).toBe(2);
    }
  });
});

/** Plays one game to the end. */
function playOut(level: Level, pile: number, first: Player, child: (pile: number) => number, random: Random): Player {
  let position = { pile, toMove: first };
  while (!isOver(position)) {
    const count = position.toMove === 'you' ? child(position.pile) : chooseOption(beepOptions(level, position.pile), random).take;
    position = applyTake(level, position, count);
  }
  return winner(level, position)!;
}

describe('whole games', () => {
  it('a child who always takes the winning move beats every Beep from a winning start', () => {
    const random = seeded(1);
    for (const level of LEVELS) {
      for (const look of [1, 2, 'end'] as const) {
        const lv = withLook(level, look);
        for (let pile = 1; pile <= 16; pile += 1) {
          const first: Player = isMagic(lv, pile) ? 'beep' : 'you';
          for (let round = 0; round < 5; round += 1) {
            const perfect = (p: number) => winningTake(lv, p) ?? legalTakes(lv, p)[0];
            expect(playOut(lv, pile, first, perfect, random), `level ${level.id}, look ${look}, pile ${pile}`).toBe('you');
          }
        }
      }
    }
  });

  it('a Beep that sees to the end never loses from a pile that isn’t magic on its turn', () => {
    const random = seeded(2);
    for (const level of LEVELS) {
      const lv = withLook(level, 'end');
      for (let pile = 1; pile <= 16; pile += 1) {
        if (isMagic(lv, pile)) continue;
        for (let round = 0; round < 8; round += 1) {
          const any = (p: number) => {
            const takes = legalTakes(lv, p);
            return takes[Math.floor(random() * takes.length)];
          };
          expect(playOut(lv, pile, 'beep', any, random), `level ${level.id}, pile ${pile}`).toBe('beep');
        }
      }
    }
  });
});
