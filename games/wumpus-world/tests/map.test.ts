import { describe, expect, it } from 'vitest';
import { sameRoom, type Room } from '../src/logic/grid';
import { climbBack, crossAll, enter, hintFor, startHunt, type Hunt } from '../src/logic/hunt';
import { LEVELS, deckOf, levelById, type Cave } from '../src/logic/levels';
import { clueMap } from '../src/logic/map';
import { visitFact } from '../src/logic/notebook';

const level1 = levelById(1);
const mock1: Cave = { holes: [[1, 1]], rumbles: null };

function followHints(hunt: Hunt): Hunt {
  for (let guard = 0; !hunt.won && guard < 40; guard += 1) {
    const hint = hintFor(hunt);
    if (hint.phase === 'sort') {
      hunt = crossAll(hunt).hunt;
      continue;
    }
    const step = enter(hunt, hint.room!)!;
    hunt = step.outcome === 'fell' || step.outcome === 'woke' ? climbBack(step.hunt).hunt : step.hunt;
  }
  return hunt;
}

describe('the clue map', () => {
  it('draws the mock’s level-1 win: 7 columns in natural order, ruled out row by row, (1,1) left standing', () => {
    const route: Room[] = [
      [0, 0],
      [0, 1],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
    ];
    const map = clueMap(level1, mock1, route.map((room) => visitFact(mock1, 3, room)));
    expect(map.rows).toHaveLength(6);
    expect(map.tables).toHaveLength(1);
    const [table] = map.tables;
    expect(table.columns.map((column) => [String(column.picture.at[0]), column.out])).toEqual([
      ['0,1', 0],
      ['0,2', 2],
      ['1,0', 0],
      ['1,1', -1],
      ['1,2', 1],
      ['2,0', 1],
      ['2,1', 1],
    ]);
    expect(table.left).toEqual([5, 2, 1, 1, 1, 1]);
    expect(table.survivors).toHaveLength(1);
    expect(table.survivors[0].real).toBe(true);
  });

  it('gives rooms found the hard way their own row', () => {
    let hunt = crossAll(startHunt(level1, mock1)).hunt;
    hunt = enter(hunt, [0, 1])!.hunt;
    hunt = crossAll(hunt).hunt;
    const fell = enter(hunt, [1, 1])!;
    const map = clueMap(level1, mock1, fell.hunt.facts);
    expect(map.rows.map((row) => row.kind)).toEqual(['visit', 'visit', 'found']);
    const [table] = map.tables;
    expect(table.columns.find((column) => sameRoom(column.picture.at[0], [0, 2]))!.out).toBe(2);
    expect(table.left).toEqual([5, 2, 1]);
  });

  it('from level 2, draws one table for the holes and one for Rumbles, sorted into a staircase', () => {
    for (const level of LEVELS.filter((one) => one.id > 1)) {
      for (const cave of deckOf(level)) {
        const hunt = followHints(startHunt(level, cave));
        expect(hunt.won).toBe(true);
        const map = clueMap(level, cave, hunt.facts);
        expect(map.tables.map((table) => table.kind)).toEqual(['hole', 'rumbles']);
        for (const table of map.tables) {
          const outs = table.columns.map((column) => (column.out < 0 ? Infinity : column.out));
          expect(outs).toEqual(outs.slice().sort((a, b) => a - b));
          // Survivors come last, and the real cave is one of them.
          expect(table.survivors.length).toBeGreaterThan(0);
          expect(table.columns.slice(-table.survivors.length)).toEqual(table.survivors);
          expect(table.survivors.filter((column) => column.real)).toHaveLength(1);
          // The counts only ever go down, and end at the survivors.
          for (let row = 1; row < table.left.length; row += 1) expect(table.left[row]).toBeLessThanOrEqual(table.left[row - 1]);
          expect(table.left[table.left.length - 1]).toBe(table.survivors.length);
        }
      }
    }
  });

  it('can end with more than one picture standing: Pip didn’t need to know which one', () => {
    const level = levelById(4);
    const someLeft = deckOf(level).some((cave) => {
      const hunt = followHints(startHunt(level, cave));
      return clueMap(level, cave, hunt.facts).tables.some((table) => table.survivors.length > 1);
    });
    expect(someLeft).toBe(true);
  });
});
