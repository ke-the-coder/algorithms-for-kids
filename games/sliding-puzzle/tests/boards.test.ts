import { describe, expect, it } from 'vitest';
import { distancesToGoal } from '@shared/search';
import { LEVELS, type Level } from '../src/logic/levels';
import { applySlide, boardKey, footprints, isStuck, photoBoard, slidesFrom, startBoard, type Board } from '../src/logic/rules';
import { astarFrom, distance, problemFor, smallDistances, waysToStand } from '../src/logic/solver';
import { UNREACHABLE, boardOfRank, rankOf, tableFor } from '../src/logic/table';

const byId = (id: Level['id']) => LEVELS.find((level) => level.id === id)!;
const TWO = byId('three');
const SIX = byId('picnic');
const NINE = byId('class');

/** Every way to stand on a board, with its slides to the photo. */
function everyWay(level: Level): [Board, number][] {
  if (level.rows * level.cols <= 6) return [...smallDistances(level)].map(([key, d]) => [key.split('').map(Number), d]);
  const { table } = tableFor(level);
  const out: [Board, number][] = [];
  for (let rank = 0; rank < table.length; rank += 1) if (table[rank] !== UNREACHABLE) out.push([boardOfRank(rank, 9), table[rank]]);
  return out;
}

describe('the boards', () => {
  const cases: [Level, number, number][] = [
    [TWO, 12, 6],
    [SIX, 360, 21],
    [NINE, 181440, 31],
  ];
  for (const [level, ways, furthest] of cases) {
    it(`${level.rows}×${level.cols}: ${ways} ways to stand, the furthest ${furthest} slides from the photo`, () => {
      const all = everyWay(level);
      expect(all).toHaveLength(ways);
      expect(waysToStand(level)).toBe(ways);
      expect(all.reduce((m, [, d]) => Math.max(m, d), 0)).toBe(furthest);
    });
  }

  it('every level’s start can become the photo', () => {
    for (const level of LEVELS) expect(Number.isFinite(distance(level, startBoard(level)))).toBe(true);
  });

  it('ranks and boards turn into each other', () => {
    for (const rank of [0, 1, 5040, 181439, 362879, 123456]) expect(rankOf(boardOfRank(rank, 9))).toBe(rank);
    expect(tableFor(NINE).table[rankOf(photoBoard(NINE))]).toBe(0);
  });

  it('the 3×3 table agrees with A* on every level’s start and on a few hundred random positions', () => {
    expect(distance(NINE, startBoard(NINE))).toBe(astarFrom(NINE, startBoard(NINE))!.length);
    const { table } = tableFor(NINE);
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    let checked = 0;
    while (checked < 300) {
      const rank = Math.floor(random() * table.length);
      if (table[rank] === UNREACHABLE) continue;
      const board = boardOfRank(rank, 9);
      expect(astarFrom(NINE, board)!.length).toBe(table[rank]);
      checked += 1;
    }
  }, 60_000);

  it('the table is quick to build', () => {
    expect(tableFor(NINE).ms).toBeLessThan(2000);
  });
});

describe('footprints', () => {
  for (const level of [TWO, SIX, NINE]) {
    it(`${level.rows}×${level.cols}: every slide changes the total by exactly 1, and the footprints never overcount`, () => {
      const wrong: string[] = [];
      for (const [board, d] of everyWay(level)) {
        const f = footprints(level, board);
        if (f > d || (d - f) % 2 !== 0) wrong.push(`${boardKey(board)} overcounts`);
        for (const slide of slidesFrom(level, board)) {
          const after = footprints(level, applySlide(board, slide));
          if (after - f !== slide.change || Math.abs(after - f) !== 1) wrong.push(`${boardKey(board)} slide ${slide.friend}`);
        }
      }
      expect(wrong).toEqual([]);
    }, 60_000);
  }

  const counts: [Level, number, number][] = [
    [TWO, 0, 12],
    [SIX, 89, 63],
    [NINE, 44291, 2351],
  ];
  for (const [level, stuck, exact] of counts) {
    it(`${level.rows}×${level.cols}: ${stuck} stuck positions, ${exact} where the footprints equal the slides left`, () => {
      let s = 0;
      let e = 0;
      for (const [board, d] of everyWay(level)) {
        if (isStuck(level, board)) s += 1;
        if (footprints(level, board) === d) e += 1;
      }
      expect(s).toBe(stuck);
      expect(e).toBe(exact);
    }, 60_000);
  }
});

describe('A*', () => {
  it('with a guess of 0 agrees with the shared breadth-first distances on 2×3', () => {
    const shared = distancesToGoal(problemFor(SIX), photoBoard(SIX));
    let n = 0;
    for (const [key, d] of shared) {
      if (n++ % 3) continue;
      expect(astarFrom(SIX, key.split('').map(Number), 'none')!.length).toBe(d);
    }
    expect(boardKey(photoBoard(SIX))).toBe('123450');
  });
});
