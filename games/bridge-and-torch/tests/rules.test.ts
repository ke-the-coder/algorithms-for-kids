import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/logic/levels';
import {
  START,
  apply,
  crossingFor,
  crossings,
  ending,
  overLight,
  stars,
  tapFriend,
  type Crossing,
  type Position,
} from '../src/logic/rules';
import { planOf, walkOf } from '../src/logic/solver';

const [three, classic, gap] = LEVELS;

/** Plays a list of groups from the start, checking the ending only after the last crossing. */
function play(level = classic, groups: number[][]): { position: Position; used: number; end: ReturnType<typeof ending>; plan: Crossing[] } {
  const plan = planOf(level, groups);
  const { position, used } = walkOf(plan);
  // No ending before the last crossing.
  for (let i = 1; i < plan.length; i += 1) {
    const part = walkOf(plan.slice(0, i));
    expect(ending(level, part.position, part.used)).toBeNull();
  }
  return { position, used, end: ending(level, position, used), plan };
}

describe('the rules', () => {
  it('only friends on the lantern’s side can be picked, and at most two', () => {
    expect(tapFriend(START, [], 0, false)).toEqual({ kind: 'picked', picked: [0] });
    expect(tapFriend(START, [0], 2, false)).toEqual({ kind: 'picked', picked: [0, 2] });
    expect(tapFriend(START, [0, 2], 1, false)).toEqual({ kind: 'tooMany', friend: 1 });
    expect(tapFriend(START, [0, 2], 0, false)).toEqual({ kind: 'unpicked', picked: [2] });
    const after = apply(START, crossingFor(classic, START, [0, 1]));
    // Bunny and Fox are across with the lantern: Bear can't be picked now.
    expect(tapFriend(after, [], 2, false)).toEqual({ kind: 'noLight', friend: 2 });
    expect(tapFriend(after, [], 1, false)).toEqual({ kind: 'picked', picked: [1] });
    expect(tapFriend(after, [], 1, true)).toEqual({ kind: 'ignored' });
  });

  it('a crossing takes the slower friend’s minutes and moves the lantern', () => {
    const c = crossingFor(classic, START, [3, 0]);
    expect(c).toEqual({ group: [0, 3], minutes: 10, dir: 'over' });
    const after = apply(START, c);
    expect(after).toEqual({ across: 0b1001, light: 'far' });
    expect(crossingFor(classic, after, [0])).toEqual({ group: [0], minutes: 1, dir: 'back' });
    // From the start, each of four friends alone and each of six pairs.
    expect(crossings(classic, START)).toHaveLength(10);
    expect(crossings(classic, after).map((x) => x.group)).toEqual([[0], [0, 3], [3]]);
  });

  it('a crossing that ends past the light still ends where it should', () => {
    const { position, used } = walkOf(planOf(classic, [[0, 1], [0], [0, 2], [0], [0, 3]]));
    expect(used).toBe(19);
    expect(position).toEqual({ across: 15, light: 'far' });
  });

  it('gives stars by the minutes over the light', () => {
    expect(stars(classic, 17)).toBe(3);
    expect(stars(classic, 18)).toBe(2);
    expect(stars(classic, 19)).toBe(2);
    expect(stars(classic, 20)).toBe(1);
    expect(overLight(classic, 19)).toBe(2);
    expect(overLight(classic, 15)).toBe(0);
  });
});

describe('the endings', () => {
  it('level 2: the obvious plan ends "Even faster?" at 19, 2 over, with 2 stars', () => {
    const { used, end } = play(classic, [[0, 1], [0], [0, 2], [0], [0, 3]]);
    expect(used).toBe(19);
    expect(end).toBe('evenFaster');
    expect(overLight(classic, used)).toBe(2);
    expect(stars(classic, used)).toBe(2);
  });

  it('level 2: the quickest plan wins at 17 with 3 stars', () => {
    const { used, end } = play(classic, [[0, 1], [0], [2, 3], [1], [0, 1]]);
    expect(used).toBe(17);
    expect(end).toBe('win');
    expect(stars(classic, used)).toBe(3);
  });

  it('level 2: Snail over and back runs out of light at 20, with everyone on the near bank', () => {
    const { used, end, position } = play(classic, [[3], [3]]);
    expect(used).toBe(20);
    expect(end).toBe('outOfLight');
    expect(position).toEqual(START);
  });

  it('runs out of light as soon as the minutes reach the light with someone still waiting', () => {
    // Bunny and Snail over (10), Bunny back (1), Bunny and Bear over (5), Bunny back (1) = 17: Fox is still waiting.
    const { used, end } = play(classic, [[0, 3], [0], [0, 2], [0]]);
    expect(used).toBe(17);
    expect(end).toBe('outOfLight');
  });

  it('level 3: the obvious plan ends "Even faster?" at 21 with 1 star', () => {
    const { used, end } = play(gap, [[0, 1], [0], [0, 2], [0], [0, 3]]);
    expect(used).toBe(21);
    expect(end).toBe('evenFaster');
    expect(stars(gap, used)).toBe(1);
  });

  it('level 1: the obvious plan is already the quickest', () => {
    const { used, end } = play(three, [[0, 1], [0], [0, 2]]);
    expect(used).toBe(8);
    expect(end).toBe('win');
  });
});
