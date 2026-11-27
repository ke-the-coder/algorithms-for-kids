/**
 * How Beep thinks: minimax, cut off at the level's look-ahead.
 *
 * Scores are from Beep's side. A finished game is +1 if Beep won and −1 if
 * the child did. A position past Beep's horizon scores 0, which the child
 * sees as "?". Beep is MAX (it takes the highest score); on the child's turn
 * it expects the child's best reply, the lowest score (MIN).
 *
 * Beep plays with `alphaBeta`. The adults' tree view runs the very same
 * function with a recorder attached, so what it draws (scores, pruned
 * branches, the cut-off) is what Beep actually did. Plain `minimax` is kept
 * as the reference the tests hold alpha-beta to.
 */
import { legalTakes, type Level } from './rules';

export type Score = -1 | 0 | 1;

/** How many moves ahead a look-ahead setting reaches. */
export function depthOf(lookAhead: number | 'end'): number {
  return lookAhead === 'end' ? Infinity : lookAhead;
}

/** The score of a finished game (pile 0), given whose turn it would be. */
function endScore(level: Level, maxToMove: boolean): Score {
  // At 0, the player to move is the one who did not take the last one.
  const beepTookLast = !maxToMove;
  return beepTookLast === level.lastWins ? 1 : -1;
}

/** Plain minimax: every move, every reply, down to the game's end or the cut-off. */
export function minimax(level: Level, pile: number, depth: number, maxToMove: boolean): Score {
  if (pile === 0) return endScore(level, maxToMove);
  if (depth <= 0) return 0;
  const scores = legalTakes(level, pile).map((count) => minimax(level, pile - count, depth - 1, !maxToMove));
  return (maxToMove ? Math.max(...scores) : Math.min(...scores)) as Score;
}

/** One position in a recorded search, for drawing. */
export interface SearchNode {
  readonly pile: number;
  /** Beep to move (MAX), or the child (MIN). */
  readonly max: boolean;
  /** The take that led here from the parent; null at the root. */
  readonly take: number | null;
  /** Moves from the root. */
  readonly depth: number;
  /**
   * - `end`: the game is over here.
   * - `searched`: Beep looked at this position and scored it.
   * - `cutoff`: past Beep's look-ahead; scored 0 ("?").
   * - `pruned`: skipped by alpha-beta; never scored.
   */
  status: 'end' | 'searched' | 'cutoff' | 'pruned';
  /** The score the search returned here; null where it never looked. */
  score: Score | null;
  /** Index of the child the search settled on (MAX's highest, MIN's lowest). */
  best: number | null;
  readonly children: SearchNode[];
}

function makeNode(pile: number, max: boolean, take: number | null, depth: number): SearchNode {
  return { pile, max, take, depth, status: 'searched', score: null, best: null, children: [] };
}

/** The positions alpha-beta skipped, laid out to the same horizon so the drawing can show them greyed. */
function skipped(level: Level, pile: number, depthLeft: number, max: boolean, take: number, depth: number): SearchNode {
  const node = makeNode(pile, max, take, depth);
  node.status = 'pruned';
  if (pile > 0 && depthLeft > 0) {
    for (const count of legalTakes(level, pile)) {
      node.children.push(skipped(level, pile - count, depthLeft - 1, !max, count, depth + 1));
    }
  }
  return node;
}

/**
 * Minimax with alpha-beta pruning. Smaller takes are tried first. Every score
 * lies between −1 and +1, so the window starts there; a search that finds a
 * score at the edge of its window can stop looking at the rest.
 *
 * Pass `node` to record what the search visited into it.
 */
export function alphaBeta(
  level: Level,
  pile: number,
  depth: number,
  maxToMove: boolean,
  alpha: number = -1,
  beta: number = 1,
  node?: SearchNode,
): Score {
  if (pile === 0) {
    const score = endScore(level, maxToMove);
    if (node) Object.assign(node, { status: 'end', score });
    return score;
  }
  if (depth <= 0) {
    if (node) Object.assign(node, { status: 'cutoff', score: 0 });
    return 0;
  }
  const takes = legalTakes(level, pile);
  let best: number = maxToMove ? -Infinity : Infinity;
  for (let index = 0; index < takes.length; index += 1) {
    const count = takes[index];
    const child = node ? makeNode(pile - count, !maxToMove, count, node.depth + 1) : undefined;
    if (node && child) node.children.push(child);
    const score = alphaBeta(level, pile - count, depth - 1, !maxToMove, alpha, beta, child);
    if (maxToMove ? score > best : score < best) {
      best = score;
      if (node) node.best = index;
    }
    if (maxToMove) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) {
      // The rest can't change the choice above: record them as skipped.
      if (node) {
        for (const rest of takes.slice(index + 1)) {
          node.children.push(skipped(level, pile - rest, depth - 1, !maxToMove, rest, node.depth + 1));
        }
      }
      break;
    }
  }
  if (node) node.score = best as Score;
  return best as Score;
}

/**
 * Beep's search from a position where it is Beep's turn, recorded for the
 * adults' view: the same `alphaBeta` that Beep plays with.
 */
export function searchTree(level: Level, pile: number, lookAhead: number | 'end'): SearchNode {
  const root = makeNode(pile, true, null, 0);
  alphaBeta(level, pile, depthOf(lookAhead), true, -1, 1, root);
  return root;
}

/** The path the search settled on, from the root: each node's chosen child. */
export function chosenPath(root: SearchNode): SearchNode[] {
  const path = [root];
  let node = root;
  while (node.best !== null && node.children[node.best]) {
    node = node.children[node.best];
    path.push(node);
  }
  return path;
}

export function countNodes(node: SearchNode): number {
  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);
}

/** How deep a recorded tree goes, in moves. */
export function treeDepth(node: SearchNode): number {
  return node.children.length === 0 ? 0 : 1 + Math.max(...node.children.map(treeDepth));
}

/** Leaves of a recorded tree: the columns a drawing needs. */
export function countLeaves(node: SearchNode): number {
  return node.children.length === 0 ? 1 : node.children.reduce((sum, child) => sum + countLeaves(child), 0);
}

// ---------------------------------------------------------- Beep's turn --

/** One move Beep could make, as it sees it. */
export interface Option {
  readonly take: number;
  readonly left: number;
  /** +1: Beep sees a win. −1: Beep sees a loss. 0: past its horizon ("?"). */
  readonly score: Score;
}

/**
 * Each move Beep could make from `pile`, scored as far as it can see. Each
 * move is searched with the full window, so every score is exact.
 */
export function beepOptions(level: Level, pile: number): Option[] {
  const depth = depthOf(level.lookAhead);
  return legalTakes(level, pile).map((take) => ({
    take,
    left: pile - take,
    score: alphaBeta(level, pile - take, depth - 1, false, -1, 1),
  }));
}

/** A random number in [0, 1). Injected so tests can repeat a game exactly. */
export type Random = () => number;

/** Beep takes the highest score. Ties are broken at random, so a Beep that can't see far enough varies its play. */
export function chooseOption(options: readonly Option[], random: Random = Math.random): Option {
  if (options.length === 0) throw new Error('Beep has no move: the game is over.');
  const top = Math.max(...options.map((option) => option.score));
  const tied = options.filter((option) => option.score === top);
  const index = Math.min(tied.length - 1, Math.floor(random() * tied.length));
  return tied[index];
}

/**
 * What Beep says about what it found:
 * - `canWin`: a forced win.
 * - `allBad`: every move loses (the child left a magic pile).
 * - `cantSee`: some moves are past its horizon; it looks 2 moves ahead.
 * - `seeOwn`: the same, for a Beep that only sees its own move.
 */
export type Verdict = 'canWin' | 'allBad' | 'cantSee' | 'seeOwn';

export function verdictOf(level: Level, options: readonly Option[]): Verdict {
  if (options.some((option) => option.score === 1)) return 'canWin';
  if (options.every((option) => option.score === -1)) return 'allBad';
  return level.lookAhead === 1 ? 'seeOwn' : 'cantSee';
}
