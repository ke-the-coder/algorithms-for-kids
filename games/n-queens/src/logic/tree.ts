/**
 * The puzzle map: the whole search drawn as a tree. The root is the empty
 * cliff; a board's children are the caves without a ✗ on the next ledge,
 * left to right. A board is a dead end when a ledge still to fill is all ✗
 * (exactly when the game would say stuck, not counting footprints). Dead ends
 * and ways are the leaves.
 *
 * The layout is tidy: leaves one unit apart, left to right in that order;
 * each parent centred over its first and last child; one row per dragon.
 */
import { deadLedge, freeCaves, keyOf, type Placement } from './rules';

export interface TreeNode {
  readonly id: number;
  readonly placed: readonly number[];
  /** -1 for the root. */
  readonly parent: number;
  readonly children: readonly number[];
  /** How many dragons have moved in: the row. */
  readonly depth: number;
  /** For a dead end, the ledge that ran out of caves; otherwise null. */
  readonly dead: number | null;
  readonly way: boolean;
  /** Across, in units: leaves are one apart. */
  readonly x: number;
}

export interface SearchTree {
  readonly size: number;
  readonly nodes: readonly TreeNode[];
  /** Leaves (dead ends and ways), left to right. */
  readonly leaves: readonly number[];
  readonly byKey: ReadonlyMap<string, number>;
}

interface Draft {
  id: number;
  placed: number[];
  parent: number;
  children: number[];
  depth: number;
  dead: number | null;
  way: boolean;
  x: number;
}

const cache = new Map<number, SearchTree>();

export function searchTree(size: number): SearchTree {
  const hit = cache.get(size);
  if (hit) return hit;
  const nodes: Draft[] = [];
  const walk = (placed: number[], parent: number): number => {
    const node: Draft = {
      id: nodes.length,
      placed,
      parent,
      children: [],
      depth: placed.length,
      dead: null,
      way: placed.length === size,
      x: 0,
    };
    nodes.push(node);
    if (node.way) return node.id;
    node.dead = deadLedge(placed, size);
    if (node.dead !== null) return node.id;
    for (const cave of freeCaves(placed, size, placed.length)) node.children.push(walk([...placed, cave], node.id));
    return node.id;
  };
  walk([], -1);

  const leaves: number[] = [];
  const place = (id: number): void => {
    const node = nodes[id];
    if (node.children.length === 0) {
      node.x = leaves.length;
      leaves.push(id);
      return;
    }
    node.children.forEach(place);
    node.x = (nodes[node.children[0]].x + nodes[node.children[node.children.length - 1]].x) / 2;
  };
  place(0);

  const byKey = new Map<string, number>();
  for (const node of nodes) byKey.set(keyOf(node.placed), node.id);
  const tree: SearchTree = { size, nodes, leaves, byKey };
  cache.set(size, tree);
  return tree;
}

export function nodeOf(tree: SearchTree, placed: Placement): number {
  return tree.byKey.get(keyOf(placed)) ?? -1;
}

export interface ChildPath {
  /** Each board the child reached, numbered 1, 2, 3… in the order they first got there. The root is not numbered. */
  readonly order: ReadonlyMap<number, number>;
  /** Boards reached, the root included. A line is walked when the board at its lower end was reached. */
  readonly reached: ReadonlySet<number>;
}

/**
 * The child's path, from the cliffs they made in this round, in order (one
 * after every move in). A cliff past a dead end (a dragon moved in after the
 * dead end showed) is not on the map and is left out.
 */
export function childPath(tree: SearchTree, log: readonly Placement[]): ChildPath {
  const order = new Map<number, number>();
  const reached = new Set<number>([0]);
  for (const placed of log) {
    const id = nodeOf(tree, placed);
    if (id <= 0 || order.has(id)) continue;
    order.set(id, order.size + 1);
    reached.add(id);
  }
  return { order, reached };
}
