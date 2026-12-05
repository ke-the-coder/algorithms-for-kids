import { describe, expect, it } from 'vitest';
import { LEVELS, type FriendId, type Level } from '../src/logic/levels';
import { firstAsk, rewindCount, secondAsk, type FirstAsk } from '../src/logic/hints';
import {
  applySlide,
  arrow,
  awaySlides,
  boardOf,
  endingFor,
  footprints,
  isDone,
  newRound,
  slideRound,
  slidesFrom,
  starsFor,
  startBoard,
  tap,
  undoRound,
  type Dir,
  type Round,
} from '../src/logic/rules';
import { bestRoute, distance, quickest, quickestSlides, routeFollowing, smallDistances } from '../src/logic/solver';
import { UNREACHABLE, boardOfRank, tableFor } from '../src/logic/table';

const byId = (id: Level['id']) => LEVELS.find((level) => level.id === id)!;
const num = (level: Level, id: FriendId) => level.friends.indexOf(id) + 1;

/** Taps friends by name, in order. */
function play(level: Level, names: FriendId[], round: Round = newRound(level)): Round {
  for (const name of names) {
    const { round: next, result } = tap(round, num(level, name));
    expect(result.kind).toBe('slid');
    round = next;
  }
  return round;
}

/** Follows the second ask from the start: friend, direction, make way, and the first ask before each slide. */
function hintRoute(level: Level) {
  let board = startBoard(level);
  const out: { name: FriendId; dir: Dir; makesWay: boolean; ask: FirstAsk }[] = [];
  while (!isDone(level, board) && out.length < 40) {
    const ask = firstAsk(level, board).question;
    const hint = secondAsk(level, board)!;
    out.push({ name: level.friends[hint.friend - 1], dir: hint.dir, makesWay: hint.makesWay, ask });
    const slide = slidesFrom(level, board).find((s) => s.friend === hint.friend)!;
    board = applySlide(board, slide);
  }
  return out;
}

describe('the rules', () => {
  const level = byId('picnic');

  it('only a friend next to the empty spot can slide', () => {
    // 4 1 2 / 5 3 _: the empty spot is bottom right, with Fox (2) above it and Bear (3) to its left.
    const round = newRound(level);
    expect(slidesFrom(level, boardOf(round)).map((s) => [s.friend, s.dir])).toEqual([
      [2, 'down'],
      [3, 'right'],
    ]);
    expect(tap(round, num(level, 'frog')).result).toEqual({ kind: 'cantJump', friend: 4, firstTime: true });
    const slid = tap(round, num(level, 'bear')).result;
    expect(slid.kind).toBe('slid');
  });

  it('“Can’t jump!” opens the first time only, per level', () => {
    let round = newRound(level);
    const first = tap(round, 4);
    expect(first.result).toMatchObject({ kind: 'cantJump', firstTime: true });
    round = first.round;
    expect(tap(round, 1).result).toMatchObject({ kind: 'cantJump', firstTime: false });
    // Restarting the level keeps it shown; another level starts fresh.
    expect(tap(newRound(level, round.oopsShown), 1).result).toMatchObject({ firstTime: false });
    expect(tap(newRound(byId('makeway')), 1).result).toMatchObject({ firstTime: true });
  });

  it('the arrow keys slide the friend on that side of the empty spot toward it', () => {
    const round = newRound(level);
    expect(arrow(round, 'right')!.result).toMatchObject({ kind: 'slid', slide: { friend: 3, dir: 'right' } });
    expect(arrow(round, 'down')!.result).toMatchObject({ kind: 'slid', slide: { friend: 2, dir: 'down' } });
    expect(arrow(round, 'left')).toBeNull();
    expect(arrow(round, 'up')).toBeNull();
  });

  it('taps during and after the photo are ignored', () => {
    const route = bestRoute(level);
    let round = newRound(level);
    for (const slide of route) round = slideRound(round, slide).round;
    expect(isDone(level, boardOf(round))).toBe(true);
    for (let friend = 1; friend <= 5; friend += 1) expect(tap(round, friend).result).toEqual({ kind: 'ignored' });
    expect(arrow(round, 'up')?.result.kind ?? 'ignored').toBe('ignored');
  });

  it('a tap says when a friend gets home and when everyone is in place', () => {
    let round = play(level, ['bear', 'duck', 'frog', 'bunny', 'fox']);
    const last = tap(round, num(level, 'bear'));
    expect(last.result).toMatchObject({ kind: 'slid', home: true, done: true, slide: { change: -1, dir: 'up' } });
    round = undoRound(last.round);
    expect(round.slides).toHaveLength(5);
  });
});

describe('the endings and stars, on level 3', () => {
  const level = byId('makeway');

  it('the hint’s route wins in 6 with 3 stars', () => {
    let round = newRound(level);
    for (const slide of bestRoute(level)) round = slideRound(round, slide).round;
    expect(round.slides).toHaveLength(6);
    expect(endingFor(level, boardOf(round), 6, quickest(level))).toBe('win');
    expect(starsFor(6, quickest(level))).toBe(3);
  });

  it('Duck down, Duck up, then the quickest takes 8: “Even better?”, 2 away, 2 fewer, 2 stars; Hint steps back to the start', () => {
    let round = play(level, ['duck', 'duck']);
    for (const slide of bestRoute(level, boardOf(round))) round = slideRound(round, slide).round;
    const used = round.slides.length;
    expect(used).toBe(8);
    expect(endingFor(level, boardOf(round), used, quickest(level))).toBe('evenBetter');
    expect(awaySlides(round.slides)).toBe(2);
    expect((used - footprints(level, startBoard(level))) / 2).toBe(2);
    expect(used - quickest(level)).toBe(2);
    expect(starsFor(used, quickest(level))).toBe(2);
    expect(round.slides.map((s) => (s.change < 0 ? '−' : '+')).join(' ')).toBe('+ − + − − − − −');
    expect(rewindCount(round)).toBe(0);
  });

  it('a finished game took the starting footprints plus 2 for every slide that added one', () => {
    let round = play(level, ['frog', 'pig', 'pig', 'frog']);
    for (const slide of bestRoute(level, boardOf(round))) round = slideRound(round, slide).round;
    expect(round.slides.length).toBe(footprints(level, startBoard(level)) + 2 * awaySlides(round.slides));
  });
});

describe('stars on any level', () => {
  it('2 stars up to 4 slides over, 1 star from 6 over', () => {
    for (const level of LEVELS) {
      const q = quickest(level);
      expect(starsFor(q, q)).toBe(3);
      expect(starsFor(q + 2, q)).toBe(2);
      expect(starsFor(q + 4, q)).toBe(2);
      expect(starsFor(q + 6, q)).toBe(1);
      expect(starsFor(q + 20, q)).toBe(1);
    }
  });
});

describe('hints', () => {
  it('from every way to stand on 2×2 and 2×3, and a sample of 3×3, the second ask is one slide nearer the photo', () => {
    for (const level of [byId('three'), byId('picnic')]) {
      for (const [key, d] of smallDistances(level)) {
        if (d === 0) continue;
        const board = key.split('').map(Number);
        const hint = secondAsk(level, board)!;
        const slide = slidesFrom(level, board).find((s) => s.friend === hint.friend)!;
        expect(distance(level, applySlide(board, slide))).toBe(d - 1);
      }
    }
    const nine = byId('class');
    const { table } = tableFor(nine);
    for (let rank = 17; rank < table.length; rank += 997) {
      if (table[rank] === UNREACHABLE || table[rank] === 0) continue;
      const board = boardOfRank(rank, 9);
      const hint = secondAsk(nine, board)!;
      const slide = slidesFrom(nine, board).find((s) => s.friend === hint.friend)!;
      expect(distance(nine, applySlide(board, slide))).toBe(table[rank] - 1);
    }
  });

  const ROUTES: Record<Level['id'], [FriendId, Dir, boolean?, FirstAsk?][]> = {
    three: [
      ['bear', 'down'],
      ['fox', 'right'],
      ['bunny', 'up'],
      ['bear', 'left'],
    ],
    picnic: [
      ['bear', 'right'],
      ['duck', 'right'],
      ['frog', 'down'],
      ['bunny', 'left'],
      ['fox', 'left'],
      ['bear', 'up'],
    ],
    makeway: [
      ['frog', 'right', true, 'stuck'],
      ['pig', 'right'],
      ['penguin', 'down'],
      ['cat', 'left'],
      ['pig', 'up'],
      ['frog', 'left'],
    ],
    pond: [
      ['penguin', 'right'],
      ['bear', 'right'],
      ['duck', 'down', true, 'stuck'],
      ['fox', 'left'],
      ['frog', 'left'],
      ['penguin', 'up'],
      ['bear', 'right', true, 'stuck'],
      ['duck', 'right'],
      ['fox', 'down'],
      ['frog', 'left'],
      ['duck', 'up'],
      ['bear', 'left'],
    ],
    class: [
      ['cat', 'down', true, 'stuck'],
      ['bear', 'right'],
      ['duck', 'right'],
      ['penguin', 'down'],
      ['bunny', 'left'],
      ['fox', 'left'],
      ['bear', 'up'],
      ['duck', 'right', true, 'trap'],
      ['penguin', 'right'],
      ['frog', 'up'],
      ['pig', 'left'],
      ['penguin', 'down'],
      ['duck', 'left'],
      ['cat', 'up'],
    ],
  };

  for (const level of LEVELS) {
    it(`${level.id}: following the second ask gives the brief’s route, with “make way” and the first asks where it says`, () => {
      const route = hintRoute(level);
      expect(route.map((r) => [r.name, r.dir])).toEqual(ROUTES[level.id].map(([name, dir]) => [name, dir]));
      expect(route.map((r) => r.makesWay)).toEqual(ROUTES[level.id].map(([, , mw]) => Boolean(mw)));
      expect(route.map((r) => r.ask)).toEqual(ROUTES[level.id].map(([, , , ask]) => ask ?? 'look'));
      expect(route).toHaveLength(quickest(level));
    });
  }

  it('the first ask pictures every friend who can slide with the change their slide would make', () => {
    const level = byId('makeway');
    const ask = firstAsk(level, startBoard(level));
    expect(ask.question).toBe('stuck');
    expect(ask.options).toEqual([
      { friend: num(level, 'duck'), change: 1 },
      { friend: num(level, 'frog'), change: 1 },
    ]);
  });

  it('a quickest route follows the child’s route for as long as that stays quickest', () => {
    // Level 5 has two quickest plans: following the other one keeps to it all the way.
    const level = byId('class');
    const plans: number[][] = [];
    const walk = (board: readonly number[], so: number[]) => {
      if (isDone(level, board)) return void plans.push(so);
      for (const slide of quickestSlides(level, board)) walk(applySlide(board, slide), [...so, slide.friend]);
    };
    walk(startBoard(level), []);
    expect(plans).toHaveLength(2);
    const hint = bestRoute(level).map((s) => s.friend);
    const other = plans.find((plan) => plan.join() !== hint.join())!;
    expect(routeFollowing(level, other).map((s) => s.friend)).toEqual(other);
    // A route that leaves the quickest way at once gets the hint's route.
    const pig = num(level, 'pig');
    expect(routeFollowing(level, [pig]).map((s) => s.friend)).toEqual(hint);
    // Level 3: Duck down, Duck up wanders off at the first slide.
    expect(routeFollowing(byId('makeway'), [3, 3]).map((s) => s.friend)).toEqual(bestRoute(byId('makeway')).map((s) => s.friend));
  });
});
