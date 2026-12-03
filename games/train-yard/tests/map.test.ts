import { describe, expect, it } from 'vitest';
import { levelById } from '../src/logic/levels';
import {
  columnCounts,
  deadEndFor,
  overlap,
  pathOf,
  shuntTree,
  trainsThatCantBeMade,
  yardMap,
  type Box,
} from '../src/logic/map';
import { allPictures } from '../src/logic/picture';
import { moveIn, moveOutAnyway, startYard, yardKey, type Car, type Move, type Yard } from '../src/logic/rules';
import { furthestStart, solution } from '../src/logic/solver';

const ALL: Car[] = ['R', 'Y', 'B', 'G'];

const m = (text: string): Move[] =>
  text
    .split(' ')
    .filter(Boolean)
    .map((word) => ({ kind: word[0] === '+' ? 'in' : 'out', car: word[1] as Move['car'] }));

describe('the yard map', () => {
  it.each([
    [2, 8, [1, 1, 2, 2, 2]],
    [3, 22, [1, 1, 2, 3, 5, 5, 5]],
    [4, 64, [1, 1, 2, 3, 6, 9, 14, 14, 14]],
  ])('has, for %i carriages, %i moments in columns of %j', (n, total, columns) => {
    const tree = shuntTree(ALL.slice(0, n));
    expect(tree.moments).toHaveLength(total);
    expect(columnCounts(tree)).toEqual(columns);
  });

  it.each([2, 3, 4])('is a tree: every moment but the start can be reached in exactly one way (%i carriages)', (n) => {
    const cars = ALL.slice(0, n);
    // Search every way to shunt, as a graph, and count the ways into each yard.
    const into = new Map<string, number>();
    const seen = new Set<string>([yardKey(startYard(cars))]);
    const queue: Yard[] = [startYard(cars)];
    for (let head = 0; head < queue.length; head += 1) {
      for (const step of [moveIn(queue[head]), moveOutAnyway(queue[head])]) {
        if (!step) continue;
        const key = yardKey(step.yard);
        into.set(key, (into.get(key) ?? 0) + 1);
        if (!seen.has(key)) {
          seen.add(key);
          queue.push(step.yard);
        }
      }
    }
    const tree = shuntTree(cars);
    expect(seen.size).toBe(tree.moments.length);
    for (const moment of tree.moments) {
      expect(into.get(yardKey(moment.yard)) ?? 0).toBe(moment.parent < 0 ? 0 : 1);
      if (moment.parent >= 0) expect(tree.moments[moment.parent].children).toContain(moment.id);
    }
  });

  it('ends in the trains that can be made, and in nothing else', () => {
    for (const n of [2, 3, 4]) {
      const tree = shuntTree(ALL.slice(0, n));
      const made = tree.leaves.map((leaf) => tree.moments[leaf].yard.train);
      expect(made.length + trainsThatCantBeMade(tree).length).toBe(allPictures(ALL.slice(0, n)).length);
      for (const leaf of tree.leaves) expect(tree.moments[leaf].depth).toBe(2 * n);
    }
  });

  it('puts the trains in the order a search finds them, trying in before out', () => {
    const tree = shuntTree(['R', 'Y', 'B']);
    expect(tree.leaves.map((leaf) => tree.moments[leaf].yard.train.join(''))).toEqual(['BYR', 'YBR', 'YRB', 'RBY', 'RYB']);
    // Each moment sits level with the middle of the ones after it.
    for (const moment of tree.moments) {
      if (!moment.children.length) continue;
      const rows = moment.children.map((child) => tree.moments[child].row);
      expect(moment.row).toBeCloseTo(rows.reduce((a, b) => a + b, 0) / rows.length);
    }
  });

  it('draws level 4’s path as the mock’s 6 steps', () => {
    const level = levelById(4);
    const map = yardMap(level, solution(level)!);
    expect(map.path).toHaveLength(7);
    expect(map.finished).toBe(true);
    expect(map.path.map((id) => map.tree.moments[id].move)).toEqual([null, ...m('+R +Y -Y -R +B -B')]);
    expect(map.tree.moments[map.path[6]].yard.train).toEqual(['Y', 'R', 'B']);
  });

  it('shows the 6th train for 3 carriages apart, with its dead end: red stuck behind yellow', () => {
    const map = yardMap(levelById(4), solution(levelById(4))!);
    expect(map.ghosts.map((ghost) => ghost.picture)).toEqual([['B', 'R', 'Y']]);
    expect(map.deadLine).not.toBeNull();
    const from = map.tree.moments[map.deadLine!.from].yard;
    expect(from).toEqual({ waiting: [], siding: ['R', 'Y'], train: ['B'] });
    expect([map.deadLine!.stuck, map.deadLine!.behind]).toEqual(['R', 'Y']);
  });

  it('has no ghost for 2 carriages', () => {
    const map = yardMap(levelById(2), solution(levelById(2))!);
    expect(map.ghosts).toEqual([]);
    expect(map.deadLine).toBeNull();
    expect(map.made).toBe(2);
  });

  it('draws the path after a claim up to the claim, even with no moves', () => {
    const level = levelById(5);
    const none = yardMap(level, []);
    expect(none.path).toEqual([0]);
    expect(none.finished).toBe(false);
    const far = yardMap(level, furthestStart(level).moves);
    expect(far.path).toHaveLength(5);
    expect(far.finished).toBe(false);
    expect(far.ghosts[0].mine).toBe(true);
  });

  it('starts level 7’s dead-end line at yellow and green on the train, red and blue in the siding', () => {
    const level = levelById(7);
    const map = yardMap(level, []);
    expect(map.ghosts).toHaveLength(10);
    expect(map.ghosts.filter((ghost) => ghost.mine).map((ghost) => ghost.picture)).toEqual([level.picture]);
    expect(map.deadLine).not.toBeNull();
    expect(map.tree.moments[map.deadLine!.from].yard).toEqual({ waiting: [], siding: ['R', 'B'], train: ['Y', 'G'] });
    expect([map.deadLine!.stuck, map.deadLine!.behind]).toEqual(['R', 'B']);
    expect(map.ghosts[map.deadLine!.ghost].picture).toEqual(level.picture);
    expect(deadEndFor(map.tree, level.picture)?.moment).toBe(map.deadLine!.from);
  });

  it('has no dead-end line on level 6, whose train can be made', () => {
    const map = yardMap(levelById(6), solution(levelById(6))!);
    expect(map.ghosts).toHaveLength(10);
    expect(map.deadLine).toBeNull();
  });

  it('lays out 4 carriages the same way every time, with no two pictures overlapping, whatever path is drawn', () => {
    const tree = shuntTree(ALL);
    // Every way to the end, and every place a claim could stop.
    const paths: Move[][] = tree.moments.map((moment) => {
      const moves: Move[] = [];
      for (let at = moment; at.move; at = tree.moments[at.parent]) moves.unshift(at.move);
      return moves;
    });
    for (const level of [levelById(6), levelById(7)]) {
      for (const moves of paths) {
        const map = yardMap(level, moves);
        expect(yardMap(level, moves)).toEqual(map);
        const pictures: Box[] = [...map.spots.filter((spot) => spot.kind !== 'dot'), ...map.ghosts];
        for (let i = 0; i < pictures.length; i += 1) {
          for (let j = i + 1; j < pictures.length; j += 1) expect(overlap(pictures[i], pictures[j])).toBe(false);
        }
        // Dots don't sit on pictures either.
        for (const dot of map.spots.filter((spot) => spot.kind === 'dot')) {
          for (const picture of pictures) expect(overlap(dot, picture)).toBe(false);
        }
        expect(pathOf(map.tree, moves)).toEqual(map.path);
      }
    }
  });

  it('lays out 2 and 3 carriages with no two pictures overlapping', () => {
    for (const id of [1, 4, 5]) {
      const level = levelById(id);
      const map = yardMap(level, solution(level) ?? []);
      const pictures: Box[] = [...map.spots, ...map.ghosts];
      for (let i = 0; i < pictures.length; i += 1) {
        for (let j = i + 1; j < pictures.length; j += 1) expect(overlap(pictures[i], pictures[j])).toBe(false);
      }
    }
  });
});
