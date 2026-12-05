import { describe, expect, it } from 'vitest';
import { LEVELS, levelById, nextLevel } from '../src/logic/levels';
import { arrangementOf, keyOf, tickCount, type Arrangement, type Block } from '../src/logic/rules';
import { distances, movesLeft, shortestPlans } from '../src/logic/solver';

const SHORTEST_PLANS: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2 };
const MAP_SIZES: Record<number, number> = { 1: 3, 2: 13, 3: 13, 4: 13, 5: 73, 6: 73 };

const say = (plan: { block: Block; onto: Block | 'ground' }[]) => plan.map((step) => `${step.block}>${step.onto}`).join(' ');

describe('the levels', () => {
  it('has one spot per block, and every block once in the start and the picture', () => {
    for (const level of LEVELS) {
      expect(level.start.length).toBe(level.blocks.length);
      expect(level.start.flat().sort()).toEqual([...level.blocks].sort());
      expect(level.picture.flat().sort()).toEqual([...level.blocks].sort());
    }
  });

  it('has the fewest moves and the number of shortest plans the brief gives', () => {
    for (const level of LEVELS) {
      expect(movesLeft(level.picture, level.start), `level ${level.id}`).toBe(level.fewest);
      expect(shortestPlans(level.picture, level.start).length, `level ${level.id}`).toBe(SHORTEST_PLANS[level.id]);
      expect(distances(level.picture).size).toBe(MAP_SIZES[level.id]);
    }
  });

  it('lets every arrangement reach the picture', () => {
    for (const level of LEVELS) {
      for (const moves of distances(level.picture).values()) expect(Number.isFinite(moves)).toBe(true);
    }
  });

  it('has the shortest plans the brief describes', () => {
    expect(shortestPlans(levelById(1).picture, levelById(1).start).map(say)).toEqual(['B>ground R>B']);
    expect(shortestPlans(levelById(2).picture, levelById(2).start).map(say)).toEqual(['G>B R>G']);
    expect(shortestPlans(levelById(3).picture, levelById(3).start).map(say)).toEqual(['R>ground G>R B>G']);
    expect(shortestPlans(levelById(4).picture, levelById(4).start).map(say)).toEqual(['R>ground G>B R>G']);
    expect(shortestPlans(levelById(5).picture, levelById(5).start).map(say)).toEqual(['P>ground B>G R>B P>R']);
    expect(shortestPlans(levelById(6).picture, levelById(6).start).map(say).sort()).toEqual([
      'G>R P>ground G>B R>G P>R',
      'G>ground P>ground G>B R>G P>R',
    ]);
  });

  it('knows which level comes next', () => {
    expect(nextLevel(levelById(1))?.id).toBe(2);
    expect(nextLevel(levelById(6))).toBeNull();
  });
});

describe('the anomaly on level 4', () => {
  const { picture } = levelById(4);
  const row = (stacks: Arrangement) => ({ ticks: tickCount(stacks, picture), left: movesLeft(picture, stacks) });

  it('starts in the trap: 2 ✓, and still 3 moves from the picture', () => {
    const four = levelById(4);
    expect(tickCount(four.start, four.picture)).toBe(2);
    expect(movesLeft(four.picture, four.start)).toBe(3);
  });

  it('has the numbers in the brief', () => {
    expect(row([['R', 'B'], ['G']])).toEqual({ ticks: 0, left: 3 });
    expect(row([['R'], ['G'], ['B']])).toEqual({ ticks: 1, left: 2 });
    expect(row([['G', 'R'], ['B']])).toEqual({ ticks: 2, left: 3 });
    expect(row([['R', 'B', 'G']])).toEqual({ ticks: 1, left: 4 });
    expect(row([['B', 'G'], ['R']])).toEqual({ ticks: 2, left: 1 });
  });

  it('shows that more ✓ does not always mean fewer moves left', () => {
    const rows = [...distances(picture).entries()].map(([key, left]) => ({
      ticks: tickCount(arrangementOf(key.split('|').map((stack) => stack.split('') as Block[])), picture),
      left,
    }));
    const misleading = rows.some((a) => rows.some((b) => a.ticks > b.ticks && a.left > b.left));
    expect(misleading).toBe(true);
  });

  it('backs up the map lines: "red on green" is 3 moves away on levels 2 and 4, and 6 on level 6', () => {
    expect(movesLeft(levelById(2).picture, [['G', 'R'], ['B']])).toBe(3);
    expect(movesLeft(levelById(4).picture, [['G', 'R'], ['B']])).toBe(3);
    expect(tickCount([['G', 'R'], ['B']], picture)).toBe(2);
    const six = levelById(6);
    expect(movesLeft(six.picture, [['B', 'P', 'G', 'R'], [], [], []])).toBe(6);
    expect(keyOf(six.start)).not.toBe(keyOf(six.picture));
  });
});
