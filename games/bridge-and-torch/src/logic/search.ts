/**
 * Uniform-cost search over any small puzzle whose steps cost different
 * amounts: the cheapest way to every state, and the cheapest way from every
 * state to the goal.
 *
 * It has the shape of the breadth-first search in `@shared/search`: a puzzle
 * says what a state is called, the steps out of it, and whether it is the
 * goal. The only difference is that each step carries its cost. The search
 * always grows the cheapest plan found so far, so the first time it reaches a
 * state, it has reached it the cheapest way. With every step costing 1 it
 * gives the same answers as the breadth-first search (a test checks this).
 *
 * It lives in this game until a second game needs it; then it can move to
 * shared/ as it is.
 */

export interface Step<State, Move> {
  readonly move: Move;
  readonly next: State;
  /** What the step costs: here, minutes. Never negative. */
  readonly cost: number;
}

export interface Problem<State, Move> {
  /** A name for the state; two states with the same key are the same state. */
  key(state: State): string;
  /** The moves that can be made from `state`, where each one leads and what it costs. */
  steps(state: State): readonly Step<State, Move>[];
  isGoal(state: State): boolean;
}

interface Entry<State> {
  readonly cost: number;
  readonly state: State;
}

/**
 * A queue that always hands back its cheapest entry. Puzzles here have at
 * most a few dozen states, so a plain array kept sorted is plenty.
 */
class CheapestFirst<State> {
  private readonly entries: Entry<State>[] = [];

  get size(): number {
    return this.entries.length;
  }

  push(entry: Entry<State>): void {
    // Insert after every entry that costs the same or less, so ties come out in the order they went in.
    let index = this.entries.length;
    while (index > 0 && this.entries[index - 1].cost > entry.cost) index -= 1;
    this.entries.splice(index, 0, entry);
  }

  pop(): Entry<State> {
    return this.entries.shift()!;
  }
}

/** Every state that can be reached from `from` (itself included), in the order a breadth-first walk finds them. */
export function reachable<State, Move>(problem: Problem<State, Move>, from: State): State[] {
  const seen = new Map<string, State>([[problem.key(from), from]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    for (const { next } of problem.steps(queue[head])) {
      const key = problem.key(next);
      if (seen.has(key)) continue;
      seen.set(key, next);
      queue.push(next);
    }
  }
  return [...seen.values()];
}

/** The search itself, from a set of starting states, along `stepsOf`. */
function grow<State>(
  key: (state: State) => string,
  starts: readonly State[],
  stepsOf: (state: State) => readonly { readonly next: State; readonly cost: number }[],
): Map<string, number> {
  const best = new Map<string, number>();
  const settled = new Set<string>();
  const queue = new CheapestFirst<State>();
  for (const state of starts) {
    best.set(key(state), 0);
    queue.push({ cost: 0, state });
  }
  while (queue.size > 0) {
    // Always grow the cheapest plan so far: the first time a state comes out, its cost is final.
    const { cost, state } = queue.pop();
    const here = key(state);
    if (settled.has(here)) continue;
    settled.add(here);
    for (const step of stepsOf(state)) {
      const there = key(step.next);
      const total = cost + step.cost;
      const known = best.get(there);
      if (known === undefined || total < known) {
        best.set(there, total);
        queue.push({ cost: total, state: step.next });
      }
    }
  }
  return best;
}

/** The cheapest cost from `from` to every state it can reach, by key. */
export function cheapestFrom<State, Move>(problem: Problem<State, Move>, from: State): Map<string, number> {
  return grow((state) => problem.key(state), [from], (state) => problem.steps(state));
}

/**
 * The cheapest cost from every state reachable from `from` to the goal, by key.
 * States that can't reach the goal at all are left out.
 *
 * It searches backwards from the goal states along the reversed steps, so it
 * is right even for puzzles whose steps can't be undone, or cost a different
 * amount in each direction.
 */
export function cheapestToGoal<State, Move>(problem: Problem<State, Move>, from: State): Map<string, number> {
  const states = reachable(problem, from);
  const into = new Map<string, { next: State; cost: number }[]>();
  for (const state of states) {
    for (const step of problem.steps(state)) {
      const key = problem.key(step.next);
      const list = into.get(key) ?? [];
      list.push({ next: state, cost: step.cost });
      into.set(key, list);
    }
  }
  return grow(
    (state) => problem.key(state),
    states.filter((state) => problem.isGoal(state)),
    (state) => into.get(problem.key(state)) ?? [],
  );
}
