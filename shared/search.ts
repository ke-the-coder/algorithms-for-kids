/**
 * Breadth-first search over any small puzzle: every state that can be
 * reached, how far each one is from the goal, and the shortest routes there.
 *
 * A puzzle only has to say three things through `Problem`: a key that names
 * a state, the steps that lead out of a state, and whether a state is the
 * goal. The search never looks inside a state, so the rules stay in the game.
 */

export interface Step<State, Move> {
  readonly move: Move;
  readonly next: State;
}

export interface Problem<State, Move> {
  /** A name for the state; two states with the same key are the same state. */
  key(state: State): string;
  /** The moves that can be made from `state`, and where each one leads. */
  steps(state: State): readonly Step<State, Move>[];
  isGoal(state: State): boolean;
}

export interface Route<State, Move> {
  /** The states passed through, starting with the one the search began at. */
  readonly states: readonly State[];
  /** The moves between them: `moves[i]` leads from `states[i]` to `states[i + 1]`. */
  readonly moves: readonly Move[];
}

/** Every state that can be reached from `from` (itself included), in the order the search finds them. */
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

/**
 * How many moves each state reachable from `from` is from the goal, by key.
 * States that can't reach the goal at all are left out.
 *
 * It searches backwards from the goal states along the reversed moves, so it
 * is right even for puzzles whose moves can't be undone.
 */
export function distancesToGoal<State, Move>(problem: Problem<State, Move>, from: State): Map<string, number> {
  const states = reachable(problem, from);
  const into = new Map<string, State[]>();
  for (const state of states) {
    for (const { next } of problem.steps(state)) {
      const key = problem.key(next);
      const list = into.get(key);
      if (list) list.push(state);
      else into.set(key, [state]);
    }
  }
  const distances = new Map<string, number>();
  let frontier = states.filter((state) => problem.isGoal(state));
  for (const state of frontier) distances.set(problem.key(state), 0);
  for (let depth = 1; frontier.length > 0; depth += 1) {
    const nextFrontier: State[] = [];
    for (const state of frontier) {
      for (const before of into.get(problem.key(state)) ?? []) {
        const key = problem.key(before);
        if (distances.has(key)) continue;
        distances.set(key, depth);
        nextFrontier.push(before);
      }
    }
    frontier = nextFrontier;
  }
  return distances;
}

/**
 * Every shortest route from `from` to the goal (there can be several of the
 * same length), up to `limit` of them, in the order the moves are listed.
 * `distances` can be passed in when it is already known.
 */
export function shortestRoutes<State, Move>(
  problem: Problem<State, Move>,
  from: State,
  limit = 64,
  distances: ReadonlyMap<string, number> = distancesToGoal(problem, from),
): Route<State, Move>[] {
  if (!distances.has(problem.key(from))) return [];
  const routes: Route<State, Move>[] = [];
  const walk = (state: State, states: State[], moves: Move[]) => {
    if (routes.length >= limit) return;
    const remaining = distances.get(problem.key(state)) ?? Infinity;
    if (remaining === 0) {
      routes.push({ states: [...states], moves: [...moves] });
      return;
    }
    for (const { move, next } of problem.steps(state)) {
      if (distances.get(problem.key(next)) !== remaining - 1) continue;
      states.push(next);
      moves.push(move);
      walk(next, states, moves);
      states.pop();
      moves.pop();
    }
  };
  walk(from, [from], []);
  return routes;
}

/** A shortest route from `from` to the goal, or `null` if there isn't one. */
export function shortestRoute<State, Move>(
  problem: Problem<State, Move>,
  from: State,
  distances?: ReadonlyMap<string, number>,
): Route<State, Move> | null {
  return shortestRoutes(problem, from, 1, distances)[0] ?? null;
}
