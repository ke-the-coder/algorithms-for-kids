import { describe, expect, it } from 'vitest';
import { allRooms, type Room } from '../src/logic/grid';
import { LEVELS, levelById, type Cave } from '../src/logic/levels';
import {
  clueIn,
  firstBreak,
  picturesFor,
  standingPictures,
  verdictFor,
  visitFact,
  type Fact,
} from '../src/logic/notebook';

const level1 = levelById(1);
const mockCave: Cave = { holes: [[1, 1]], rumbles: null };

describe('clues', () => {
  it('has a breeze exactly when a hole is next door, never from a corner', () => {
    const cave: Cave = { holes: [[1, 1]], rumbles: null };
    const breezy = allRooms(3).filter((room) => clueIn(cave, 3, room).breeze);
    expect(breezy).toEqual([
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
    ]);
    // Corners touch (1,1) only diagonally.
    for (const corner of [[0, 0], [0, 2], [2, 0], [2, 2]] as Room[]) expect(clueIn(cave, 3, corner).breeze).toBe(false);
    // The hole's own room has no breeze from itself.
    expect(clueIn(cave, 3, [1, 1]).breeze).toBe(false);
  });

  it('snores exactly when Rumbles is next door, and only Rumbles snores', () => {
    const cave: Cave = { holes: [[1, 2]], rumbles: [2, 0] };
    const snoring = allRooms(4).filter((room) => clueIn(cave, 4, room).snore);
    expect(snoring).toEqual([
      [1, 0],
      [2, 1],
      [3, 0],
    ]);
    expect(clueIn(cave, 4, [1, 1])).toEqual({ breeze: true, snore: false });
    expect(clueIn(cave, 4, [3, 1])).toEqual({ breeze: false, snore: false });
    expect(clueIn(cave, 4, [1, 0])).toEqual({ breeze: false, snore: true });
  });

  it('counts two holes as one breeze', () => {
    const cave: Cave = {
      holes: [
        [1, 2],
        [2, 1],
      ],
      rumbles: null,
    };
    expect(clueIn(cave, 4, [1, 1])).toEqual({ breeze: true, snore: false });
  });
});

describe('the pictures before any clue', () => {
  it('has 7 for level 1, 14 + 14 for level 2, 91 + 14 for level 3 and 253 + 23 for the bonus level', () => {
    const counts = LEVELS.map((level) => {
      const all = picturesFor(level);
      return [all.filter((p) => p.kind === 'hole').length, all.filter((p) => p.kind === 'rumbles').length];
    });
    expect(counts).toEqual([
      [7, 0],
      [14, 14],
      [91, 14],
      [253, 23],
    ]);
  });

  it('never puts anything in the way in or the treasure room, and numbers the pictures in order', () => {
    for (const level of LEVELS) {
      const all = picturesFor(level);
      all.forEach((picture, index) => {
        expect(picture.id).toBe(index);
        for (const room of picture.at) {
          expect(room).not.toEqual([0, 0]);
          expect(room).not.toEqual([level.size - 1, level.size - 1]);
        }
        if (picture.kind === 'hole') expect(new Set(picture.at.map(String)).size).toBe(level.holes);
      });
    }
  });
});

describe('the mock’s level 1', () => {
  const visits = (rooms: Room[]): Fact[] => rooms.map((room) => visitFact(mockCave, 3, room));
  const holesOf = (facts: Fact[]) => standingPictures(level1, facts).map((picture) => picture.at[0]);

  it('goes 7, 5, 2, 1 as the clues come in', () => {
    expect(picturesFor(level1)).toHaveLength(7);
    expect(holesOf(visits([[0, 0]]))).toEqual([
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
    ]);
    expect(holesOf(visits([[0, 0], [0, 1]]))).toEqual([
      [0, 2],
      [1, 1],
    ]);
    expect(holesOf(visits([[0, 0], [0, 1], [1, 0]]))).toEqual([[1, 1]]);
  });

  it('at two pictures, calls (1,1) a hole in 1 of 2 and (1,0) sure safe', () => {
    const facts = visits([[0, 0], [0, 1]]);
    expect(verdictFor(level1, facts, [1, 1])).toMatchObject({ kind: 'maybe', about: 'hole', hole: { count: 1, of: 2 } });
    expect(verdictFor(level1, facts, [1, 0])).toMatchObject({ kind: 'safe', hole: { count: 0, of: 2 } });
    expect(verdictFor(level1, facts, [0, 2])).toMatchObject({ kind: 'maybe', hole: { count: 1, of: 2 } });
  });

  it('calls the hole a sure hole once one picture is left', () => {
    const facts = visits([[0, 0], [0, 1], [1, 0]]);
    expect(verdictFor(level1, facts, [1, 1]).kind).toBe('sureHole');
    expect(verdictFor(level1, facts, [0, 2]).kind).toBe('safe');
  });

  it('says which clue a picture breaks first, and why', () => {
    const facts = visits([[0, 0], [0, 1]]);
    const at = (room: Room) => picturesFor(level1).find((picture) => String(picture.at[0]) === String(room))!;
    // Next to the calm way in.
    expect(firstBreak(at([0, 1]), facts)).toEqual({ index: 0, room: [0, 0], why: 'extra' });
    // Not next to the breeze at (0,1).
    expect(firstBreak(at([2, 0]), facts)).toEqual({ index: 1, room: [0, 1], why: 'missing' });
    expect(firstBreak(at([1, 1]), facts)).toBeNull();
  });
});

describe('found the hard way', () => {
  const level2 = levelById(2);
  const cave: Cave = { holes: [[1, 2]], rumbles: [2, 0] };

  it('keeps only the pictures that agree, and a hole never shares a room with Rumbles', () => {
    const facts: Fact[] = [visitFact(cave, 4, [0, 0]), { kind: 'found', room: [2, 0], what: 'rumbles' }];
    const standing = standingPictures(level2, facts);
    const rumbles = standing.filter((picture) => picture.kind === 'rumbles');
    expect(rumbles.map((picture) => picture.at[0])).toEqual([[2, 0]]);
    // No hole picture puts the hole where Rumbles was found.
    expect(standing.some((picture) => picture.kind === 'hole' && String(picture.at[0]) === '2,0')).toBe(false);
    expect(verdictFor(level2, facts, [2, 0]).kind).toBe('sureRumbles');
  });

  it('calls a room a maybe because of Rumbles alone (the mock’s snoring screen)', () => {
    const facts: Fact[] = [visitFact(cave, 4, [0, 0]), visitFact(cave, 4, [1, 0])];
    // (1,0) snores but has no breeze: (1,1) can't hold the hole, but could hold Rumbles.
    const verdict = verdictFor(level2, facts, [1, 1]);
    expect(verdict).toMatchObject({ kind: 'maybe', about: 'rumbles', hole: { count: 0 }, rumbles: { count: 1, of: 2 } });
  });

  it('names the hole when a room is a maybe for both', () => {
    const both: Cave = { holes: [[1, 1]], rumbles: [0, 2] };
    const facts: Fact[] = [visitFact(both, 4, [0, 0]), visitFact(both, 4, [0, 1])];
    // (0,1) has a breeze and snoring; the hole and Rumbles are each in (0,2) or (1,1).
    const verdict = verdictFor(level2, facts, [1, 1]);
    expect(verdict).toMatchObject({ kind: 'maybe', about: 'hole', hole: { count: 1, of: 2 }, rumbles: { count: 1, of: 2 } });
  });
});
