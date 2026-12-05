/**
 * The rules of the blocks world, told as a toy crane on a building site.
 *
 * Blocks stand in stacks on the ground. There is one spot per block, and each
 * spot holds a stack (bottom first), possibly empty. The crane moves one
 * block at a time: a block with nothing on top of it, onto another spot.
 *
 * The picture only cares what sits on what, never which spot a stack stands
 * on, so the search and the map think in arrangements: the set of stacks with
 * the spots forgotten. The child's taps think in spots.
 */

export type Block = 'R' | 'G' | 'B' | 'P';
/** The colour order: red, green, blue, purple. Tiles and lists stand in this order. */
export const BLOCKS: readonly Block[] = ['R', 'G', 'B', 'P'];

/** A stack of blocks, bottom first. */
export type Stack = readonly Block[];
/** One stack per spot, in spot order; empty stacks allowed. */
export type Spots = readonly Stack[];
/** The non-empty stacks, spots ignored, in a fixed order (see `arrangementOf`). */
export type Arrangement = readonly Stack[];
/** What a block sits on. */
export type Support = Block | 'ground';

/** A move as the child makes it: from one spot to another. */
export interface Move {
  readonly block: Block;
  readonly from: number;
  readonly to: number;
}

/** A move as the search and the map think of it: what the block ends up on. */
export interface Step {
  readonly block: Block;
  readonly onto: Support;
}

const stackKey = (stack: Stack): string => stack.join('');

/** The arrangement of some stacks: the empty ones dropped, the rest in a fixed order. */
export function arrangementOf(stacks: readonly Stack[]): Arrangement {
  return stacks
    .filter((stack) => stack.length > 0)
    .map((stack) => stack.slice())
    .sort((a, b) => (stackKey(a) < stackKey(b) ? -1 : stackKey(a) > stackKey(b) ? 1 : 0));
}

/** A name for an arrangement: two lots of stacks with the same key are the same picture. */
export function keyOf(stacks: readonly Stack[]): string {
  return arrangementOf(stacks).map(stackKey).join('|');
}

export function fromKey(key: string): Arrangement {
  return key ? key.split('|').map((stack) => stack.split('') as Block[]) : [];
}

/** Every block in some stacks, in colour order. */
export function blocksIn(stacks: readonly Stack[]): Block[] {
  const present = new Set(stacks.flat());
  return BLOCKS.filter((block) => present.has(block));
}

/** What each block sits on. */
export function supportsOf(stacks: readonly Stack[]): Map<Block, Support> {
  const supports = new Map<Block, Support>();
  for (const stack of stacks) stack.forEach((block, at) => supports.set(block, at === 0 ? 'ground' : stack[at - 1]));
  return supports;
}

/** The spot (or stack index) a block is in, or −1. */
export function spotOf(stacks: readonly Stack[], block: Block): number {
  return stacks.findIndex((stack) => stack.includes(block));
}

export function topOf(stack: Stack): Block | null {
  return stack.length ? stack[stack.length - 1] : null;
}

/** The block directly on top of `block`, or `null` when nothing is on it. */
export function onTopOf(stacks: readonly Stack[], block: Block): Block | null {
  const stack = stacks[spotOf(stacks, block)];
  if (!stack) return null;
  return stack[stack.indexOf(block) + 1] ?? null;
}

/** What `block` sits on. */
export function underOf(stacks: readonly Stack[], block: Block): Support {
  return supportsOf(stacks).get(block) ?? 'ground';
}

/** Each block's ✓: it sits on the same thing as in the picture. */
export function ticks(stacks: readonly Stack[], picture: Arrangement): Map<Block, boolean> {
  const wanted = supportsOf(picture);
  const now = supportsOf(stacks);
  const result = new Map<Block, boolean>();
  for (const block of blocksIn(picture)) result.set(block, wanted.get(block) === now.get(block));
  return result;
}

export function tickCount(stacks: readonly Stack[], picture: Arrangement): number {
  let count = 0;
  for (const ticked of ticks(stacks, picture).values()) if (ticked) count += 1;
  return count;
}

/** Whether some stacks build the picture, on whatever spots. */
export function isMatch(stacks: readonly Stack[], picture: Arrangement): boolean {
  return keyOf(stacks) === keyOf(picture);
}

/** The first empty spot that isn't `skip`: where "the ground" is for a block lifted from `skip`. */
export function groundSpot(spots: Spots, skip: number): number {
  return spots.findIndex((stack, spot) => stack.length === 0 && spot !== skip);
}

// ------------------------------------------------------------------ trying moves

export type Lift = { readonly ok: true; readonly from: number } | { readonly ok: false; readonly onTop: Block };

/** Whether the crane can lift `block`: only when nothing is on it. Refusals name the block directly on top. */
export function tryLift(spots: Spots, block: Block): Lift {
  const onTop = onTopOf(spots, block);
  if (onTop) return { ok: false, onTop };
  return { ok: true, from: spotOf(spots, block) };
}

export type Attempt =
  /** The block is covered: the crane can't lift it. */
  | { readonly kind: 'covered'; readonly onTop: Block }
  /** Put back on its own spot: nothing changes, nothing is counted. */
  | { readonly kind: 'back' }
  /** A block alone on the ground moved to another empty spot: the picture can't tell, so it isn't a move. */
  | { readonly kind: 'tidy'; readonly spots: Spots }
  /** A real move. */
  | { readonly kind: 'move'; readonly move: Move; readonly spots: Spots };

/** Puts `block` onto spot `to`, or says why that isn't a move. */
export function tryMove(spots: Spots, block: Block, to: number): Attempt {
  const lift = tryLift(spots, block);
  if (!lift.ok) return { kind: 'covered', onTop: lift.onTop };
  const from = lift.from;
  if (to === from) return { kind: 'back' };
  const next = spots.map((stack) => stack.slice());
  next[from].pop();
  next[to].push(block);
  if (spots[from].length === 1 && spots[to].length === 0) return { kind: 'tidy', spots: next };
  return { kind: 'move', move: { block, from, to }, spots: next };
}

/** Applies a move that is known to be a real move; throws on anything else. */
export function applyMove(spots: Spots, move: Move): Spots {
  const attempt = tryMove(spots, move.block, move.to);
  if (attempt.kind !== 'move' || attempt.move.from !== move.from) {
    throw new Error(`Not a move (${attempt.kind}): ${JSON.stringify(move)} on ${JSON.stringify(spots)}`);
  }
  return attempt.spots;
}

/** Turns a search step into a move on these spots. "The ground" is the first empty spot that isn't the block's own. */
export function stepToMove(spots: Spots, step: Step): Move {
  const from = spotOf(spots, step.block);
  const to = step.onto === 'ground' ? groundSpot(spots, from) : spotOf(spots, step.onto);
  if (from < 0 || to < 0) throw new Error(`No room for ${JSON.stringify(step)} on ${JSON.stringify(spots)}`);
  return { block: step.block, from, to };
}

/** What a move does, as a step. */
export function moveToStep(spots: Spots, move: Move): Step {
  return { block: move.block, onto: topOf(spots[move.to]) ?? 'ground' };
}

/**
 * Every move out of an arrangement and where it leads: each top block onto
 * the ground (when it isn't already alone there) or onto another stack.
 */
export function stepsFrom(arrangement: Arrangement): { readonly step: Step; readonly next: Arrangement }[] {
  const out: { step: Step; next: Arrangement }[] = [];
  arrangement.forEach((stack, at) => {
    const block = stack[stack.length - 1];
    if (stack.length > 1) {
      const next = arrangement.map((other) => other.slice());
      next[at].pop();
      next.push([block]);
      out.push({ step: { block, onto: 'ground' }, next: arrangementOf(next) });
    }
    arrangement.forEach((other, to) => {
      if (to === at) return;
      const next = arrangement.map((s) => s.slice());
      next[at].pop();
      next[to].push(block);
      out.push({ step: { block, onto: other[other.length - 1] }, next: arrangementOf(next) });
    });
  });
  return out;
}

/** The block that moved between two arrangements one move apart (its support changed). */
export function movedBlock(before: readonly Stack[], after: readonly Stack[]): Block | null {
  const a = supportsOf(before);
  const b = supportsOf(after);
  for (const block of blocksIn(after)) if (a.get(block) !== b.get(block)) return block;
  return null;
}

// ------------------------------------------------------------------ "So close?"

export interface SoClose {
  /** The block just moved: it has its ✓. */
  readonly x: Block;
  /** The block directly under it. */
  readonly y: Block;
  /** The highest block under it that hasn't got its ✓. */
  readonly w: Block;
}

/**
 * "So close?": the block just moved earns its ✓, but some block anywhere
 * below it in its stack hasn't, so it will have to come off again.
 */
export function soClose(stacks: readonly Stack[], picture: Arrangement, moved: Block): SoClose | null {
  const ticked = ticks(stacks, picture);
  if (!ticked.get(moved)) return null;
  const stack = stacks[spotOf(stacks, moved)];
  const at = stack.indexOf(moved);
  for (let below = at - 1; below >= 0; below -= 1) {
    if (!ticked.get(stack[below])) return { x: moved, y: stack[at - 1], w: stack[below] };
  }
  return null;
}
