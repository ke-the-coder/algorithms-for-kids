import { describe, expect, it } from 'vitest';
import { allRooms, isNextTo, sameRoom, treasureRoom, type Room } from '../src/logic/grid';
import {
  canLook,
  climbBack,
  crossAll,
  crossOut,
  enter,
  fitting,
  foundIn,
  frontier,
  gemsFor,
  hintFor,
  isVisited,
  pending,
  routeTo,
  sortingRound,
  startHunt,
  verdictOf,
  walkBack,
  type Hunt,
} from '../src/logic/hunt';
import { LEVELS, deckOf, levelById, type Cave } from '../src/logic/levels';
import { holdsIn, isReal, picturesFor } from '../src/logic/notebook';

const level1 = levelById(1);
const level2 = levelById(2);
const mock1: Cave = { holes: [[1, 1]], rumbles: null };
const mock2: Cave = { holes: [[1, 2]], rumbles: [2, 0] };

/** A small seeded random generator, so failures can be replayed. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays a step and does whatever the child or the notebook would do next: sorting by hand, climbing back. */
function play(hunt: Hunt, room: Room) {
  const step = enter(hunt, room);
  if (!step) throw new Error(`can't enter ${room}`);
  let after = step.hunt;
  if (step.outcome === 'fell' || step.outcome === 'woke') after = climbBack(after).hunt;
  else if (after.level.crossOutByHand && !after.won) after = crossAll(after).hunt;
  return { step, hunt: after };
}

function holeAt(level: typeof level1, room: Room) {
  return picturesFor(level).find((picture) => picture.kind === 'hole' && sameRoom(picture.at[0], room))!;
}

describe('soundness, over every cave in every level and its mirror', () => {
  it('keeps the real cave standing and never gets a sure verdict wrong, whatever order Pip goes in', () => {
    let games = 0;
    let maybeSteps = 0;
    for (const level of LEVELS) {
      for (const [index, cave] of deckOf(level).entries()) {
        for (let game = 0; game < 25; game += 1) {
          const next = random(level.id * 1000 + index * 100 + game);
          let hunt = crossAll(startHunt(level, cave)).hunt;
          for (let guard = 0; !hunt.won && guard < 80; guard += 1) {
            const standing = fitting(hunt);
            expect(standing.some((picture) => picture.kind === 'hole' && isReal(picture, cave))).toBe(true);
            if (level.rumbles) expect(standing.some((picture) => picture.kind === 'rumbles' && isReal(picture, cave))).toBe(true);
            for (const room of allRooms(level.size)) {
              const verdict = verdictOf(hunt, room);
              const what = holdsIn(cave, room);
              if (verdict.kind === 'safe') expect(what, `${room} called safe`).toBeNull();
              if (verdict.kind === 'sureHole') expect(what).toBe('hole');
              if (verdict.kind === 'sureRumbles') expect(what).toBe('rumbles');
            }
            // The hint always has a sure-safe room to point at, and it is never a maybe.
            const hint = hintFor(hunt);
            expect(hint.phase).toBe('room');
            if (hint.phase === 'room') {
              expect(hint.room).not.toBeNull();
              expect(verdictOf(hunt, hint.room!).kind).toBe('safe');
            }
            // Any room next to a lit one, maybe rooms included.
            const choices = frontier(hunt);
            const room = choices[Math.floor(next() * choices.length)];
            const played = play(hunt, room);
            if (played.step.maybe) maybeSteps += 1;
            hunt = played.hunt;
          }
          expect(hunt.won).toBe(true);
          games += 1;
        }
      }
    }
    expect(games).toBe(23 * 25);
    // The random play really did take plenty of maybe steps.
    expect(maybeSteps).toBeGreaterThan(500);
  });
});

describe('the hint', () => {
  it('reaches the treasure from the way in on every cave using only sure steps', () => {
    for (const level of LEVELS) {
      for (const cave of deckOf(level)) {
        let hunt = startHunt(level, cave);
        if (level.crossOutByHand) hunt = crossAll(hunt).hunt;
        for (let guard = 0; !hunt.won && guard < 30; guard += 1) {
          const hint = hintFor(hunt);
          if (hint.phase !== 'room' || !hint.room) throw new Error(`no sure room on level ${level.id}`);
          const played = play(hunt, hint.room);
          expect(played.step.maybe).toBe(false);
          expect(played.step.outcome === 'clue' || played.step.outcome === 'treasure').toBe(true);
          hunt = played.hunt;
        }
        expect(hunt.won).toBe(true);
        expect(hunt.maybe).toBe(0);
        expect(gemsFor(hunt.maybe)).toBe(3);
      }
    }
  });

  it('points at the sure-safe room nearest the treasure, even with a maybe room in mind', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    hunt = play(hunt, [0, 1]).hunt;
    // Two pictures left: (1,0) is sure safe; (0,2) and (1,1) are maybes.
    expect(hintFor(hunt)).toEqual({ phase: 'room', room: [1, 0] });
  });

  it('while sorting, glows a picture that doesn’t fit, with the clue it breaks', () => {
    const hunt = startHunt(level1, mock1);
    const hint = hintFor(hunt);
    expect(hint).toMatchObject({ phase: 'sort', room: [0, 0], why: 'extra', breeze: false });
    const after = play(crossAll(hunt).hunt, [0, 1]).step.hunt;
    const sorting = hintFor(after);
    expect(sorting).toMatchObject({ phase: 'sort', room: [0, 1], why: 'missing', breeze: true });
  });
});

describe('crossing out by hand (level 1)', () => {
  it('only crosses out pictures that don’t fit', () => {
    let hunt = startHunt(level1, mock1);
    expect(pending(hunt).map((picture) => picture.at[0])).toEqual([
      [0, 1],
      [1, 0],
    ]);
    expect(sortingRound(hunt)).toEqual({ total: 2, left: 2 });
    const keep = crossOut(hunt, holeAt(level1, [1, 1]).id);
    expect(keep.result).toBe('fits');
    expect(keep.hunt).toBe(hunt);
    const first = crossOut(hunt, holeAt(level1, [0, 1]).id);
    expect(first.result).toBe('crossed');
    hunt = first.hunt;
    expect(sortingRound(hunt)).toEqual({ total: 2, left: 1 });
    expect(crossOut(hunt, holeAt(level1, [0, 1]).id).result).toBe('already');
    hunt = crossOut(hunt, holeAt(level1, [1, 0]).id).hunt;
    expect(pending(hunt)).toHaveLength(0);
    expect(sortingRound(hunt)).toEqual({ total: 2, left: 0 });
  });

  it('won’t let Pip look or move while a picture is left to cross out', () => {
    let hunt = startHunt(level1, mock1);
    expect(canLook(hunt, [0, 1])).toBe('sorting');
    expect(enter(hunt, [0, 1])).toBeNull();
    hunt = crossAll(hunt).hunt;
    expect(canLook(hunt, [0, 1])).toBe('ok');
    const step = enter(hunt, [0, 1])!;
    // Level 1 leaves the new round of crossing out to the child.
    expect(step.crossed).toEqual([]);
    expect(pending(step.hunt)).toHaveLength(3);
    expect(canLook(step.hunt, [1, 1])).toBe('sorting');
    expect(canLook(step.hunt, [2, 2])).toBe('far');
  });

  it('keeps crossed-out pictures in the list, and crosses out by itself from level 2', () => {
    const hunt = startHunt(level2, mock2);
    expect(pending(hunt)).toHaveLength(0);
    const step = enter(hunt, [0, 1])!;
    expect(step.crossed.length).toBeGreaterThan(0);
    expect(pending(step.hunt)).toHaveLength(0);
    for (const id of step.crossed) expect(step.hunt.crossed[id]).toBe(true);
  });
});

describe('the wrong step', () => {
  it('leaves Pip in the room he came from after a fall, marks the room found and crosses out what disagrees', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    hunt = play(hunt, [0, 1]).hunt;
    const step = enter(hunt, [1, 1])!;
    expect(step.outcome).toBe('fell');
    expect(step.maybe).toBe(true);
    expect(step.verdict).toMatchObject({ kind: 'maybe', hole: { count: 1, of: 2 } });
    expect(step.route).toEqual([
      [0, 1],
      [1, 1],
    ]);
    expect(step.hunt.at).toEqual([0, 1]);
    expect(foundIn(step.hunt, [1, 1])).toBe('hole');
    expect(isVisited(step.hunt, [1, 1])).toBe(false);
    expect(canLook(step.hunt, [1, 1])).toBe('found');
    // Even on level 1, the notebook crosses out by itself when Pip climbs back.
    const back = climbBack(step.hunt);
    expect(back.ids).toEqual([holeAt(level1, [0, 2]).id]);
    expect(pending(back.hunt)).toHaveLength(0);
    expect(verdictOf(back.hunt, [1, 1]).kind).toBe('sureHole');
  });

  it('says when the room was already a sure hole', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    hunt = play(hunt, [0, 1]).hunt;
    hunt = play(hunt, [1, 0]).hunt;
    const step = enter(hunt, [1, 1])!;
    expect(step.outcome).toBe('fell');
    expect(step.verdict).toMatchObject({ kind: 'sureHole', hole: { count: 1, of: 1 } });
    expect(step.maybe).toBe(true);
  });

  it('wakes Rumbles: Pip tiptoes back and the notebook knows where he is', () => {
    let hunt = startHunt(level2, mock2);
    hunt = play(hunt, [1, 0]).hunt;
    const step = enter(hunt, [2, 0])!;
    expect(step.outcome).toBe('woke');
    expect(step.verdict).toMatchObject({ kind: 'maybe', about: 'rumbles' });
    expect(step.hunt.at).toEqual([1, 0]);
    const back = climbBack(step.hunt).hunt;
    expect(fitting(back).filter((picture) => picture.kind === 'rumbles').map((picture) => picture.at[0])).toEqual([[2, 0]]);
    expect(verdictOf(back, [2, 0]).kind).toBe('sureRumbles');
    expect(verdictOf(back, [1, 1]).kind).toBe('safe');
  });
});

describe('walking', () => {
  it('walks through lit rooms only, by a shortest route', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    for (const room of [[0, 1], [1, 0], [2, 0], [2, 1]] as Room[]) hunt = play(hunt, room).hunt;
    expect(hunt.at).toEqual([2, 1]);
    // Back to (0,1): up through (2,0) and (1,0), never through the dark (1,1).
    expect(routeTo(hunt, [0, 1])).toEqual([
      [2, 1],
      [2, 0],
      [1, 0],
      [0, 0],
      [0, 1],
    ]);
    const route = routeTo(hunt, [0, 1])!;
    for (let index = 1; index < route.length; index += 1) expect(isNextTo(route[index - 1], route[index])).toBe(true);
  });

  it('walking back costs nothing and isn’t a step', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    hunt = play(hunt, [0, 1]).hunt;
    const back = walkBack(hunt, [0, 0])!;
    expect(back.hunt.at).toEqual([0, 0]);
    expect(back.hunt.steps).toBe(hunt.steps);
    expect(back.hunt.facts).toBe(hunt.facts);
    expect(walkBack(back.hunt, [0, 0])).toBeNull();
    expect(walkBack(back.hunt, [1, 1])).toBeNull();
  });

  it('steps into a new room from the nearest lit room next to it', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    for (const room of [[0, 1], [1, 0], [2, 0]] as Room[]) hunt = play(hunt, room).hunt;
    hunt = walkBack(hunt, [0, 1])!.hunt;
    const step = enter(hunt, [2, 1])!;
    expect(step.route[0]).toEqual([0, 1]);
    expect(step.route[step.route.length - 2]).toEqual([2, 0]);
  });
});

describe('steps and gems', () => {
  it('counts falls, wake-ups and lucky maybe steps as maybe steps; walking back doesn’t count', () => {
    let hunt = crossAll(startHunt(level1, { holes: [[1, 2]], rumbles: null })).hunt;
    // (0,1) and (1,0) are sure safe from the calm way in.
    hunt = play(hunt, [0, 1]).hunt;
    expect([hunt.steps, hunt.maybe]).toEqual([1, 0]);
    // (0,1) is calm too, so (1,1) and (0,2) are sure safe. Walk back first: it isn't a step.
    hunt = walkBack(hunt, [0, 0])!.hunt;
    expect([hunt.steps, hunt.maybe]).toEqual([1, 0]);
    hunt = play(hunt, [1, 0]).hunt;
    hunt = play(hunt, [1, 1]).hunt;
    // (1,1) has a breeze: (2,1) could hold the hole.
    expect(verdictOf(hunt, [2, 1]).kind).toBe('maybe');
    const lucky = play(hunt, [2, 1]);
    expect(lucky.step.outcome).toBe('clue');
    expect(lucky.step.maybe).toBe(true);
    hunt = lucky.hunt;
    expect([hunt.steps, hunt.maybe]).toEqual([4, 1]);

    let level2Hunt = startHunt(level2, mock2);
    level2Hunt = play(level2Hunt, [1, 0]).hunt;
    const woke = play(level2Hunt, [2, 0]);
    expect(woke.step.outcome).toBe('woke');
    expect([woke.hunt.steps, woke.hunt.maybe]).toEqual([2, 1]);
  });

  it('gives 3, 2 and 1 gems for 0, 1 and more maybe steps', () => {
    expect([0, 1, 2, 5].map(gemsFor)).toEqual([3, 2, 1, 1]);
  });

  it('counts the treasure room as a step and wins there', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    for (const room of [[0, 1], [1, 0], [2, 0], [2, 1]] as Room[]) hunt = play(hunt, room).hunt;
    const step = enter(hunt, treasureRoom(3))!;
    expect(step.outcome).toBe('treasure');
    expect(step.hunt.won).toBe(true);
    expect([step.hunt.steps, step.hunt.maybe]).toEqual([5, 0]);
    expect(canLook(step.hunt, [1, 1])).toBe('won');
  });
});
