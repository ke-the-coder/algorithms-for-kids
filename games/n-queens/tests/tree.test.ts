import { describe, expect, it } from 'vitest';
import { deadLedge, freeCaves, startCliff, stuckState } from '../src/logic/rules';
import { allWays } from '../src/logic/search';
import { childPath, nodeOf, searchTree } from '../src/logic/tree';

describe('the search tree', () => {
  it.each([
    [4, 17, 4, 2],
    [5, 54, 4, 10],
    [6, 131, 44, 4],
  ])('has the right size for %i dragons: %i boards, %i dead ends, %i ways', (size, boards, deadEnds, ways) => {
    const tree = searchTree(size);
    expect(tree.nodes.length).toBe(boards);
    expect(tree.nodes.filter((node) => node.dead !== null).length).toBe(deadEnds);
    expect(tree.nodes.filter((node) => node.way).length).toBe(ways);
    expect(tree.nodes.filter((node) => node.way).map((node) => node.placed)).toEqual(allWays(size));
  });

  it('on 6×6, 20 of the dead ends are dead ends ahead', () => {
    const tree = searchTree(6);
    const ahead = tree.nodes.filter((node) => node.dead !== null && node.dead > node.depth);
    expect(ahead.length).toBe(20);
    for (const node of ahead) {
      const cliff = { ...startCliff(6), placed: node.placed };
      expect(stuckState(cliff)).toEqual({ kind: 'ahead', ledge: node.dead });
    }
  });

  it('gives each board the caves without a ✗ on the next ledge as children, and is a dead end exactly when stuck', () => {
    for (const size of [4, 5, 6]) {
      const tree = searchTree(size);
      for (const node of tree.nodes) {
        const cliff = { ...startCliff(size), placed: node.placed };
        const stuck = stuckState(cliff);
        expect(node.dead !== null).toBe(stuck.kind !== 'none');
        expect(node.dead).toBe(deadLedge(node.placed, size));
        if (node.dead !== null || node.way) {
          expect(node.children).toEqual([]);
          continue;
        }
        const caves = node.children.map((id) => tree.nodes[id].placed[node.depth]);
        expect(caves).toEqual(freeCaves(node.placed, size, node.depth));
        for (const id of node.children) {
          expect(tree.nodes[id].parent).toBe(node.id);
          expect(tree.nodes[id].depth).toBe(node.depth + 1);
        }
      }
    }
  });

  it('lays out leaves in order and parents over their children, with no two boards overlapping on a row', () => {
    for (const size of [4, 5, 6]) {
      const tree = searchTree(size);
      expect(tree.leaves.map((id) => tree.nodes[id].x)).toEqual(tree.leaves.map((_, index) => index));
      for (const node of tree.nodes) {
        if (!node.children.length) continue;
        const first = tree.nodes[node.children[0]].x;
        const last = tree.nodes[node.children[node.children.length - 1]].x;
        expect(node.x).toBe((first + last) / 2);
      }
      for (let depth = 0; depth <= size; depth += 1) {
        const xs = tree.nodes
          .filter((node) => node.depth === depth)
          .map((node) => node.x)
          .sort((a, b) => a - b);
        for (let index = 1; index < xs.length; index += 1) expect(xs[index] - xs[index - 1]).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('the child’s path', () => {
  it('numbers boards in the order they were first reached', () => {
    const tree = searchTree(4);
    // The mock's route: red 1, green 3 (stuck), back, green 4, blue 2 (stuck), back ×3, then a way.
    const log = [[0], [0, 2], [0, 3], [0, 3, 1], [1], [1, 3], [1, 3, 0], [1, 3, 0, 2]];
    const path = childPath(tree, log);
    expect(path.order.size).toBe(8);
    log.forEach((placed, index) => expect(path.order.get(nodeOf(tree, placed))).toBe(index + 1));
    expect(path.reached.has(0)).toBe(true);
    expect(path.reached.size).toBe(9);
  });

  it('numbers a board reached twice only the first time, and leaves out cliffs past a dead end', () => {
    const tree = searchTree(6);
    const log = [[0], [0, 5], [0, 5, 1], [0, 5, 1, 4], [0, 5], [0, 5, 3]];
    const path = childPath(tree, log);
    expect(nodeOf(tree, [0, 5, 1, 4])).toBe(-1);
    expect([...path.order.values()]).toEqual([1, 2, 3, 4]);
    expect(path.order.get(nodeOf(tree, [0, 5, 3]))).toBe(4);
  });
});
