import { describe, expect, it } from 'vitest';
import { firstAsk, nextCrossing, rewind, secondAsk } from '../src/logic/hints';
import { LEVELS } from '../src/logic/levels';
import { START, apply, isHome, keyOf, type Crossing } from '../src/logic/rules';
import { onQuickest, planOf, solve, walkOf } from '../src/logic/solver';

const [three, classic, gap, tricky, five] = LEVELS;

/** Follows the second ask from the start, tapping what it points at and pressing Go. */
function followHints(level = classic): Crossing[] {
  const history: Crossing[] = [];
  for (let guard = 0; guard < 20; guard += 1) {
    if (isHome(level, walkOf(history).position)) return history;
    let picked: number[] = [];
    for (let taps = 0; taps < 4; taps += 1) {
      const ask = secondAsk(level, history, picked);
      if (ask.kind === 'tap') picked = [...picked, ask.target];
      else if (ask.kind === 'go') {
        history.push(ask.crossing);
        break;
      } else throw new Error(`unexpected ${ask.kind}`);
    }
  }
  throw new Error('never got home');
}

const groups = (list: Crossing[]) => list.map((c) => c.group);

describe('the second ask', () => {
  it('from every position on a quickest route, on every level, its crossing stays on a quickest route', () => {
    for (const level of LEVELS) {
      const { positions, fromStart } = solve(level);
      for (const position of positions) {
        const used = fromStart.get(keyOf(position))!;
        if (!onQuickest(level, position, used) || isHome(level, position)) continue;
        const crossing = nextCrossing(level, position, used)!;
        expect(crossing).not.toBeNull();
        expect(onQuickest(level, apply(position, crossing), used + crossing.minutes)).toBe(true);
      }
    }
  });

  it('followed from the start, gives the routes in the brief', () => {
    expect(groups(followHints(three))).toEqual([[0, 1], [0], [0, 2]]);
    expect(groups(followHints(classic))).toEqual([[0, 1], [0], [2, 3], [1], [0, 1]]);
    expect(groups(followHints(gap))).toEqual([[0, 1], [0], [2, 3], [1], [0, 1]]);
    expect(groups(followHints(tricky))).toEqual([[0, 1], [0], [0, 2], [0], [0, 3]]);
    expect(groups(followHints(five))).toEqual([[0, 1], [0], [0, 2], [0], [3, 4], [1], [0, 1]]);
  });

  it('follows the child’s picking: a wrong friend steps back, the right ones mean Go', () => {
    expect(secondAsk(classic, [], [])).toMatchObject({ kind: 'tap', target: 0 });
    expect(secondAsk(classic, [], [0])).toMatchObject({ kind: 'tap', target: 1 });
    expect(secondAsk(classic, [], [2])).toMatchObject({ kind: 'stepBack', friend: 2 });
    expect(secondAsk(classic, [], [1, 0])).toMatchObject({ kind: 'go' });
  });

  it('says undo off a quickest route', () => {
    const history = planOf(classic, [[0, 1], [0], [0, 2]]);
    expect(secondAsk(classic, history, [])).toEqual({ kind: 'undo' });
    expect(secondAsk(classic, history, [0])).toEqual({ kind: 'undo' });
  });
});

describe('the rewind after an ending', () => {
  it('lands on the last position that was on a quickest route', () => {
    // The obvious plan goes off at its third crossing (Bunny and Bear).
    expect(rewind(classic, planOf(classic, [[0, 1], [0], [0, 2], [0], [0, 3]]))).toBe(2);
    // Snail over first is already off.
    expect(rewind(classic, planOf(classic, [[3], [3]]))).toBe(0);
    // Level 4: the trick from level 2 goes off at Bear and Snail.
    expect(rewind(tricky, planOf(tricky, [[0, 1], [0], [2, 3], [1], [0, 1]]))).toBe(2);
    // A quickest plan stays whole.
    expect(rewind(classic, planOf(classic, [[0, 1], [0], [2, 3], [1], [0, 1]]))).toBe(5);
  });
});

describe('the first ask', () => {
  it('is "off track" off a quickest route, with the crossings so far and their total', () => {
    const history = planOf(classic, [[0, 1], [0], [0, 2]]);
    expect(firstAsk(classic, history)).toEqual({ question: 'offTrack', crossings: history, total: 8 });
  });

  it('is "quick back" when the lantern is across, picturing the friends over there', () => {
    expect(firstAsk(classic, planOf(classic, [[0, 1]]))).toEqual({ question: 'quickBack', friends: [0, 1] });
    expect(firstAsk(five, planOf(five, [[0, 1], [0], [0, 2]]))).toEqual({ question: 'quickBack', friends: [0, 1, 2] });
  });

  it('is otherwise the level’s own question', () => {
    expect(firstAsk(three, [])).toEqual({ question: 'quickBack', friends: [0] });
    expect(firstAsk(classic, [])).toEqual({ question: 'slowTogether', friends: [2, 3] });
    expect(firstAsk(gap, planOf(gap, [[0, 1], [0]]))).toEqual({ question: 'slowTogether', friends: [2, 3] });
    expect(firstAsk(tricky, [])).toEqual({ question: 'addUp', count: 5, total: 17 });
    expect(firstAsk(five, [])).toEqual({ question: 'slowTogether', friends: [3, 4] });
    expect(START.light).toBe('near');
  });
});
