import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/logic/levels';
import { DOT, PICTURE, buildMap, type MapNode } from '../src/logic/map';
import { keyOf } from '../src/logic/rules';
import { planOf, solve } from '../src/logic/solver';

const [three, classic, , , five] = LEVELS;
const obvious = planOf(classic, [[0, 1], [0], [0, 2], [0], [0, 3]]);
const quickest = planOf(classic, [[0, 1], [0], [2, 3], [1], [0, 1]]);

function box(node: MapNode) {
  if (node.kind === 'dot') return { x0: node.x - DOT.radius, x1: node.x + DOT.radius, y0: node.y - DOT.radius, y1: node.y + DOT.radius };
  // The picture and the minutes pill hanging under it.
  return { x0: node.x - PICTURE.width / 2, x1: node.x + PICTURE.width / 2, y0: node.y - PICTURE.height / 2, y1: node.y + PICTURE.height / 2 + 10.5 };
}

describe('the puzzle map', () => {
  it('has the column sizes for 3, 4 and 5 friends', () => {
    expect(buildMap(three, planOf(three, [[0, 1], [0], [0, 2]])).columns).toEqual([3, 1, 3, 3, 1, 3]);
    expect(buildMap(classic, quickest).columns).toEqual([4, 1, 6, 4, 4, 6, 1, 4]);
    expect(buildMap(five, []).columns).toEqual([5, 1, 10, 5, 10, 10, 5, 10, 1, 5]);
  });

  it('joins only neighbouring columns, with every crossing once', () => {
    for (const level of LEVELS) {
      const map = buildMap(level, []);
      const column = new Map(map.nodes.map((node) => [node.key, node.column]));
      for (const line of map.lines) expect(Math.abs(column.get(line.from)! - column.get(line.to)!)).toBe(1);
      const pairs = new Set(map.lines.map((line) => `${line.from}|${line.to}`));
      expect(pairs.size).toBe(map.lines.length);
    }
  });

  it('lays out the same way every time, with no two positions overlapping', () => {
    for (const level of LEVELS) {
      const map = buildMap(level, level === classic ? obvious : []);
      expect(buildMap(level, level === classic ? obvious : [])).toEqual(map);
      const boxes = map.nodes.map(box);
      for (let i = 0; i < boxes.length; i += 1) {
        expect(boxes[i].x0).toBeGreaterThanOrEqual(0);
        expect(boxes[i].x1).toBeLessThanOrEqual(map.width);
        expect(boxes[i].y1).toBeLessThanOrEqual(map.height);
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i];
          const b = boxes[j];
          const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
          expect(overlap, `${map.nodes[i].key} and ${map.nodes[j].key}`).toBe(false);
        }
      }
    }
  });

  it('on level 2, after the obvious plan, the green route follows the child’s first two crossings', () => {
    const map = buildMap(classic, obvious);
    expect(map.best.map((leg) => leg.crossing.group)).toEqual([[0, 1], [0], [2, 3], [1], [0, 1]]);
    expect(map.best.map((leg) => leg.shared)).toEqual([true, true, false, false, false]);
    expect(map.mine.map((leg) => leg.crossing.minutes)).toEqual([2, 1, 5, 1, 10]);
    expect(map.identical).toBe(false);
    expect(map.sentence).toEqual({ kind: 'same', mineCrossings: 5, mineMinutes: 19, bestCrossings: 5, bestMinutes: 17 });
  });

  it('says so when the child’s way is the quickest', () => {
    const map = buildMap(classic, quickest);
    expect(map.identical).toBe(true);
    expect(map.sentence.kind).toBe('best');
  });

  it('compares crossings too when the routes differ in length', () => {
    // Snail over and back first, then the quickest plan: 7 crossings, 37 minutes.
    const long = planOf(classic, [[3], [3], [0, 1], [0], [2, 3], [1], [0, 1]]);
    expect(buildMap(classic, long).sentence).toEqual({ kind: 'diff', mineCrossings: 7, mineMinutes: 37, bestCrossings: 5, bestMinutes: 17 });
  });

  it('gives every position its fewest minutes from the search', () => {
    for (const level of LEVELS) {
      const { fromStart } = solve(level);
      for (const node of buildMap(level, []).nodes) expect(node.minutes).toBe(fromStart.get(keyOf(node.position)));
    }
  });

  it('fades only the end columns off the routes, and on five friends draws dots off the routes', () => {
    const map = buildMap(classic, obvious);
    const last = Math.max(...map.nodes.map((node) => node.column));
    for (const node of map.nodes) expect(node.faded).toBe((node.column === 0 || node.column === last) && !node.mine && !node.best);
    const big = buildMap(five, planOf(five, [[0, 1], [0], [0, 2], [0], [3, 4], [1], [0, 1]]));
    for (const node of big.nodes) expect(node.kind).toBe(node.mine || node.best || node.start || node.home ? 'picture' : 'dot');
    expect(big.nodes.filter((node) => node.kind === 'picture')).toHaveLength(8);
    for (const node of buildMap(classic, []).nodes) expect(node.kind).toBe('picture');
  });
});
