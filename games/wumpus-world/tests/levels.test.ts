import { describe, expect, it } from 'vitest';
import { allRooms, sameRoom, type Room } from '../src/logic/grid';
import { isFair } from '../src/logic/hunt';
import { LEVELS, caveAt, deckOf, levelById, mirrorCave, nextLevel, sameCave, type Cave } from '../src/logic/levels';
import { hidingRooms } from '../src/logic/notebook';

describe('the levels', () => {
  it('has four levels: 3×3 with a hole, then 4×4, 4×4 with two holes, and the 5×5 bonus', () => {
    expect(LEVELS.map((level) => [level.size, level.holes, level.rumbles, level.crossOutByHand])).toEqual([
      [3, 1, false, true],
      [4, 1, true, false],
      [4, 2, true, false],
      [5, 2, true, false],
    ]);
    expect(nextLevel(levelById(3))!.id).toBe(4);
    expect(nextLevel(levelById(4))).toBeNull();
  });

  it('starts levels 1 and 2 with the mock’s caves', () => {
    expect(caveAt(levelById(1), 0)).toEqual({ holes: [[1, 1]], rumbles: null });
    expect(caveAt(levelById(2), 0)).toEqual({ holes: [[1, 2]], rumbles: [2, 0] });
  });

  it('keeps every hole and Rumbles out of the way in, the treasure room and each other', () => {
    for (const level of LEVELS) {
      const hiding = hidingRooms(level.size);
      for (const cave of deckOf(level)) {
        expect(cave.holes).toHaveLength(level.holes);
        expect(cave.rumbles !== null).toBe(level.rumbles);
        for (const room of [...cave.holes, ...(cave.rumbles ? [cave.rumbles] : [])]) {
          expect(hiding.some((spot) => sameRoom(spot, room))).toBe(true);
        }
        if (cave.rumbles) expect(cave.holes.some((hole) => sameRoom(hole, cave.rumbles))).toBe(false);
        if (cave.holes.length === 2) expect(sameRoom(cave.holes[0], cave.holes[1])).toBe(false);
      }
    }
  });

  it('plays each cave and then its mirror: 5 different caves on level 1, 6 on every other level', () => {
    expect(LEVELS.map((level) => deckOf(level).length)).toEqual([5, 6, 6, 6]);
    for (const level of LEVELS) {
      const deck = deckOf(level);
      for (let a = 0; a < deck.length; a += 1) {
        for (let b = a + 1; b < deck.length; b += 1) expect(sameCave(deck[a], deck[b])).toBe(false);
      }
      expect(caveAt(level, deck.length)).toEqual(deck[0]);
    }
    // Level 1 is every place the hole can go except the two rooms next to the way in.
    const level1Holes = deckOf(levelById(1)).map((cave) => String(cave.holes[0])).sort();
    expect(level1Holes).toEqual(['0,2', '1,1', '1,2', '2,0', '2,1']);
  });

  it('has no two hand-made caves on a level the same or mirrors of each other', () => {
    for (const level of LEVELS) {
      level.caves.forEach((a, i) =>
        level.caves.forEach((b, j) => {
          if (i >= j) return;
          expect(sameCave(a, b)).toBe(false);
          expect(sameCave(a, mirrorCave(b))).toBe(false);
        }),
      );
    }
  });
});

describe('fairness', () => {
  it('proves every cave in every level fair, and its mirror', () => {
    for (const level of LEVELS) {
      for (const cave of level.caves) {
        expect(isFair(level, cave), `level ${level.id}: ${JSON.stringify(cave)}`).toBe(true);
        expect(isFair(level, mirrorCave(cave)), `level ${level.id} mirrored: ${JSON.stringify(cave)}`).toBe(true);
      }
    }
  });

  it('finds the 3×3 cave with the hole next to the way in unfair', () => {
    expect(isFair(levelById(1), { holes: [[0, 1]], rumbles: null })).toBe(false);
    expect(isFair(levelById(1), { holes: [[1, 0]], rumbles: null })).toBe(false);
  });

  it('finds the 4×4 cave with holes at (0,3) and (2,1) and Rumbles at (3,1) unfair', () => {
    const cave: Cave = {
      holes: [
        [0, 3],
        [2, 1],
      ],
      rumbles: [3, 1],
    };
    expect(isFair(levelById(3), cave)).toBe(false);
  });

  it('finds 672 of the 1,092 possible 4×4 caves with two holes and Rumbles unfair', () => {
    const level = levelById(3);
    const hiding = hidingRooms(4);
    let total = 0;
    let unfair = 0;
    for (let a = 0; a < hiding.length; a += 1) {
      for (let b = a + 1; b < hiding.length; b += 1) {
        for (const rumbles of hiding) {
          if (sameRoom(rumbles, hiding[a]) || sameRoom(rumbles, hiding[b])) continue;
          total += 1;
          if (!isFair(level, { holes: [hiding[a], hiding[b]], rumbles })) unfair += 1;
        }
      }
    }
    expect(total).toBe(1092);
    expect(unfair).toBe(672);
  });

  it('never calls a 3×3 cave fair when its hole is next to the way in', () => {
    const fair = allRooms(3)
      .filter((room) => !sameRoom(room, [0, 0]) && !sameRoom(room, [2, 2]))
      .filter((room: Room) => isFair(levelById(1), { holes: [room], rumbles: null }))
      .map(String);
    expect(fair.sort()).toEqual(['0,2', '1,1', '1,2', '2,0', '2,1']);
  });
});
