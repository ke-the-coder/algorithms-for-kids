/**
 * A* search: always look next at the way to stand with the smallest "slides
 * so far + guess of slides left". When the guess never overcounts (here: the
 * footprints, since each slide moves one friend one step), the first time it
 * takes the goal off the heap it has a quickest way, having looked at far
 * fewer states than a blind search.
 *
 * It has the shape of the breadth-first search in `@shared/search`: a key for
 * a state, the steps out of a state, and whether a state is the goal, plus
 * the guess `h`. With a guess of 0 it is a uniform-cost search with every
 * step costing 1 (a test checks it against the shared distances). It lives
 * in this game until a second game needs it.
 *
 * Ties are broken the same way every time, because the "Owl looks" numbers
 * depend on it: the smallest slides-so-far + guess first, then the smallest
 * guess, then the first added. A state counts as looked at when it is first
 * taken off the heap, the goal included.
 */
import type { Problem, Step } from '@shared/search';

export interface GuessProblem<State, Move> extends Problem<State, Move> {
  /** A guess of the steps left from `state`. Never more than the real number, for a quickest answer. */
  h(state: State): number;
}

export interface AStarResult<State, Move> {
  /** The fewest steps from the start to the goal. */
  readonly length: number;
  /** How many states were taken off the heap (looked at), the goal included. */
  readonly looks: number;
  /** The states looked at, by key, in the order they were looked at. */
  readonly looked: ReadonlyMap<string, State>;
  /** A quickest route: the moves, and the states from the start to the goal. */
  readonly moves: readonly Move[];
  readonly states: readonly State[];
}

interface Node<State, Move> {
  readonly state: State;
  readonly key: string;
  readonly g: number;
  readonly h: number;
  readonly f: number;
  /** The order it was added, for the last tie-break. */
  readonly n: number;
  readonly parent: Node<State, Move> | null;
  readonly move: Move | null;
}

/** A binary heap that hands back the entry `less` puts first. */
export class Heap<T> {
  private readonly items: T[] = [];

  constructor(private readonly less: (a: T, b: T) => boolean) {}

  get size(): number {
    return this.items.length;
  }

  push(item: T): void {
    const a = this.items;
    let i = a.length;
    a.push(item);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop(): T | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length && last !== undefined) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

function lessNode<State, Move>(x: Node<State, Move>, y: Node<State, Move>): boolean {
  if (x.f !== y.f) return x.f < y.f;
  if (x.h !== y.h) return x.h < y.h;
  return x.n < y.n;
}

/** A quickest route from `from` to the goal, and what it took to find it; null when the goal can't be reached. */
export function astar<State, Move>(problem: GuessProblem<State, Move>, from: State): AStarResult<State, Move> | null {
  const heap = new Heap<Node<State, Move>>(lessNode);
  const best = new Map<string, number>();
  const looked = new Map<string, State>();
  let added = 0;
  const h0 = problem.h(from);
  const k0 = problem.key(from);
  heap.push({ state: from, key: k0, g: 0, h: h0, f: h0, n: added++, parent: null, move: null });
  best.set(k0, 0);
  for (let node = heap.pop(); node; node = heap.pop()) {
    if (looked.has(node.key)) continue;
    looked.set(node.key, node.state);
    if (problem.isGoal(node.state)) {
      const moves: Move[] = [];
      const states: State[] = [];
      for (let y: Node<State, Move> | null = node; y; y = y.parent) {
        states.unshift(y.state);
        if (y.move !== null) moves.unshift(y.move);
      }
      return { length: node.g, looks: looked.size, looked, moves, states };
    }
    const steps: readonly Step<State, Move>[] = problem.steps(node.state);
    for (const { move, next } of steps) {
      const key = problem.key(next);
      const g = node.g + 1;
      if (looked.has(key)) continue;
      const known = best.get(key);
      if (known !== undefined && known <= g) continue;
      best.set(key, g);
      const h = problem.h(next);
      heap.push({ state: next, key, g, h, f: g + h, n: added++, parent: node, move });
    }
  }
  return null;
}

/**
 * The blind search, for comparison: breadth-first from `from`, counting the
 * states taken off the queue up to and including the first goal.
 */
export function breadthFirstLooks<State, Move>(problem: Problem<State, Move>, from: State): number {
  const seen = new Set<string>([problem.key(from)]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    if (problem.isGoal(queue[head])) return head + 1;
    for (const { next } of problem.steps(queue[head])) {
      const key = problem.key(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return queue.length;
}
