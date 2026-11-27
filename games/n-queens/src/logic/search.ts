/**
 * This game's search: depth first, moving dragons in top to bottom and
 * crossing out what each one can see. (Not the shared breadth-first search,
 * which looks for a shortest route to a goal; this one looks for any way to
 * fill the cliff, which is what the child does by hand.)
 */
import { freeCaves, glowingLedge, isTried, keyOf, stuckState, type Cliff, type Placement } from './rules';

/** Every way to fill a cliff of `size`, in left-to-right order of the top dragon's cave, then the next. */
export function allWays(size: number): number[][] {
  const out: number[][] = [];
  const placed: number[] = [];
  const walk = () => {
    if (placed.length === size) {
      out.push(placed.slice());
      return;
    }
    for (const cave of freeCaves(placed, size, placed.length)) {
      placed.push(cave);
      walk();
      placed.pop();
    }
  };
  walk();
  return out;
}

/**
 * A way that can still be finished from here: the caves for the glowing
 * ledge and every ledge below it. Footprints on the glowing ledge are
 * skipped (that choice is used up). A way the child hasn't found yet is
 * preferred; if only found ones are left, the first of those. Null when no
 * way can be finished from here.
 */
export function finishFrom(cliff: Cliff, found: readonly Placement[] = []): number[] | null {
  const { size } = cliff;
  const base = glowingLedge(cliff);
  if (base >= size) return null;
  const known = new Set(found.map(keyOf));
  const placed = cliff.placed.slice();
  let fallback: number[] | null = null;
  const walk = (): boolean => {
    const ledge = placed.length;
    if (ledge === size) {
      if (!known.has(keyOf(placed))) return true;
      if (!fallback) fallback = placed.slice(base);
      return false;
    }
    for (const cave of freeCaves(placed, size, ledge)) {
      if (ledge === base && isTried(cliff, ledge, cave)) continue;
      placed.push(cave);
      if (walk()) return true;
      placed.pop();
    }
    return false;
  };
  if (walk()) return placed.slice(base);
  return fallback;
}

/** The first ask: a question. `look` asks the child to look ahead; `stuck` asks which choice they made last. */
export type HintAsk = 'look' | 'stuck';

export type HintMove =
  /** Put `dragon` (the flying one) in `cave`. */
  | { readonly kind: 'move'; readonly dragon: number; readonly cave: number }
  /** Go back: `dragon` (the last to move in) should fly out. */
  | { readonly kind: 'back'; readonly dragon: number };

export interface Hint {
  readonly ask: HintAsk;
  /** The second ask. `stuck` says whether the child was stuck (the words differ). */
  readonly move: HintMove;
  readonly stuck: boolean;
}

/** The hint from wherever the child is. Null once the cliff is full. */
export function hintFor(cliff: Cliff, found: readonly Placement[] = []): Hint | null {
  const ledge = glowingLedge(cliff);
  if (ledge >= cliff.size) return null;
  const last = ledge - 1;
  if (stuckState(cliff).kind !== 'none') {
    return last >= 0 ? { ask: 'stuck', move: { kind: 'back', dragon: last }, stuck: true } : null;
  }
  const rest = finishFrom(cliff, found);
  if (rest) return { ask: 'look', move: { kind: 'move', dragon: ledge, cave: rest[0] }, stuck: false };
  return last >= 0 ? { ask: 'look', move: { kind: 'back', dragon: last }, stuck: false } : null;
}
