/**
 * The rules of the cliff. Dragon i lives on ledge i, counting from the top,
 * and dragons move in one at a time, top ledge first. Two dragons see each
 * other along a ledge, up and down a column, or along a slant; no dragon may
 * move into a cave another dragon can see.
 *
 * A cliff in progress is the cave of each dragon that has moved in (top
 * ledge first) and the footprints on each ledge: caves a dragon left when the
 * child was stuck, so that choice is used up.
 */

/** The cave (column, 0 = left) of each dragon that has moved in, top ledge first. */
export type Placement = readonly number[];
/** The footprints on each ledge. */
export type Tried = readonly (readonly number[])[];

export interface Cliff {
  /** Dragons, ledges, and caves on each ledge. */
  readonly size: number;
  readonly placed: Placement;
  readonly tried: Tried;
}

export function startCliff(size: number): Cliff {
  return { size, placed: [], tried: emptyTried(size) };
}

function emptyTried(size: number): number[][] {
  return Array.from({ length: size }, () => []);
}

/** Two caves see each other when they share a ledge, a column or a slant. */
export function sees(ledgeA: number, caveA: number, ledgeB: number, caveB: number): boolean {
  return ledgeA === ledgeB || caveA === caveB || Math.abs(ledgeA - ledgeB) === Math.abs(caveA - caveB);
}

/** The dragons (other than the one on `ledge`) that can see a cave, top ledge first. */
export function seers(placed: Placement, ledge: number, cave: number): number[] {
  const out: number[] = [];
  for (let dragon = 0; dragon < placed.length; dragon += 1) {
    if (dragon !== ledge && sees(dragon, placed[dragon], ledge, cave)) out.push(dragon);
  }
  return out;
}

/** The caves on `ledge` that no dragon can see. */
export function freeCaves(placed: Placement, size: number, ledge: number): number[] {
  const out: number[] = [];
  for (let cave = 0; cave < size; cave += 1) if (seers(placed, ledge, cave).length === 0) out.push(cave);
  return out;
}

/**
 * The ✗ marks: for every cave on the ledges still to fill, the dragon whose
 * colour its ✗ takes (the topmost one that sees it), or null for no ✗.
 * Ledges already filled have no marks.
 */
export function crosses(cliff: Cliff): (number | null)[][] {
  const { size, placed } = cliff;
  const out: (number | null)[][] = [];
  for (let ledge = 0; ledge < size; ledge += 1) {
    const row: (number | null)[] = [];
    for (let cave = 0; cave < size; cave += 1) {
      const who = ledge >= placed.length ? seers(placed, ledge, cave) : [];
      row.push(who.length ? who[0] : null);
    }
    out.push(row);
  }
  return out;
}

export function isTried(cliff: Cliff, ledge: number, cave: number): boolean {
  return cliff.tried[ledge]?.includes(cave) ?? false;
}

/** The ledge that is glowing: the next dragon's. Equal to `size` once every dragon has a cave. */
export function glowingLedge(cliff: Cliff): number {
  return cliff.placed.length;
}

/** Caves on the glowing ledge with no ✗ and no footprints. */
export function usableCaves(cliff: Cliff): number[] {
  const ledge = glowingLedge(cliff);
  if (ledge >= cliff.size) return [];
  return freeCaves(cliff.placed, cliff.size, ledge).filter((cave) => !isTried(cliff, ledge, cave));
}

export function isWon(cliff: Cliff): boolean {
  return cliff.placed.length === cliff.size && isWay(cliff.size, cliff.placed);
}

/** A full cliff where nobody can see anybody. */
export function isWay(size: number, placed: Placement): boolean {
  if (placed.length !== size) return false;
  for (let ledge = 0; ledge < size; ledge += 1) {
    const cave = placed[ledge];
    if (!Number.isInteger(cave) || cave < 0 || cave >= size) return false;
    if (seers(placed.slice(0, ledge), ledge, cave).length) return false;
  }
  return true;
}

export type MoveResult =
  | { readonly ok: true; readonly cliff: Cliff }
  /** Not the glowing ledge (or the cliff is full). */
  | { readonly ok: false; readonly reason: 'ledge' }
  /** The cave has footprints: that choice is used up. */
  | { readonly ok: false; readonly reason: 'tried' }
  /** A dragon can see the cave. `seenBy` lists every dragon that can, top first. */
  | { readonly ok: false; readonly reason: 'seen'; readonly seenBy: readonly number[] };

/**
 * The next dragon moves into a cave on its ledge. When it does, the ledge
 * below starts fresh: footprints there belonged to a choice that has changed.
 */
export function moveIn(cliff: Cliff, ledge: number, cave: number): MoveResult {
  if (ledge !== glowingLedge(cliff) || ledge >= cliff.size || cave < 0 || cave >= cliff.size) {
    return { ok: false, reason: 'ledge' };
  }
  if (isTried(cliff, ledge, cave)) return { ok: false, reason: 'tried' };
  const seenBy = seers(cliff.placed, ledge, cave);
  if (seenBy.length) return { ok: false, reason: 'seen', seenBy };
  const tried = cliff.tried.map((caves) => caves.slice());
  if (ledge + 1 < cliff.size) tried[ledge + 1] = [];
  return { ok: true, cliff: { size: cliff.size, placed: [...cliff.placed, cave], tried } };
}

export type StuckKind = 'nowhere' | 'tried' | 'ahead';

export type Stuck =
  | { readonly kind: 'none' }
  /**
   * `nowhere`: every cave on the glowing ledge has a ✗.
   * `tried`: every cave there has a ✗ or footprints, and some have footprints.
   * `ahead`: the glowing ledge still has a cave, but `ledge`, further down, is all ✗.
   */
  | { readonly kind: StuckKind; readonly ledge: number };

/** The first ledge still to fill that is all ✗, or null. This is a dead end, not counting footprints. */
export function deadLedge(placed: Placement, size: number): number | null {
  for (let ledge = placed.length; ledge < size; ledge += 1) {
    if (freeCaves(placed, size, ledge).length === 0) return ledge;
  }
  return null;
}

export function stuckState(cliff: Cliff): Stuck {
  const ledge = glowingLedge(cliff);
  if (ledge >= cliff.size) return { kind: 'none' };
  const free = freeCaves(cliff.placed, cliff.size, ledge);
  const usable = free.filter((cave) => !isTried(cliff, ledge, cave));
  if (usable.length === 0) return { kind: free.length ? 'tried' : 'nowhere', ledge };
  const dead = deadLedge(cliff.placed, cliff.size);
  if (dead !== null) return { kind: 'ahead', ledge: dead };
  return { kind: 'none' };
}

export interface WentBack {
  readonly cliff: Cliff;
  /** The dragon that flew out (also its ledge, now the glowing one). */
  readonly dragon: number;
  /** The cave it left. */
  readonly cave: number;
  /** The child was stuck, so the cave got footprints. */
  readonly footprints: boolean;
}

/**
 * Go back: the last dragon to move in flies out. If the child was stuck, the
 * cave it left gets footprints, because that choice is used up; if not, they
 * were just changing their mind. The ledge below (the flying dragon's, which
 * goes back to the nest) loses its footprints, so footprints only ever sit on
 * the glowing ledge and the ledges above it.
 */
export function goBack(cliff: Cliff): WentBack | null {
  if (cliff.placed.length === 0) return null;
  const footprints = stuckState(cliff).kind !== 'none';
  const dragon = cliff.placed.length - 1;
  const cave = cliff.placed[dragon];
  const tried = cliff.tried.map((caves) => caves.slice());
  if (dragon + 1 < cliff.size) tried[dragon + 1] = [];
  if (footprints && !tried[dragon].includes(cave)) tried[dragon].push(cave);
  return {
    cliff: { size: cliff.size, placed: cliff.placed.slice(0, dragon), tried },
    dragon,
    cave,
    footprints,
  };
}

/** The same cliff seen in a mirror: every cave swaps sides. */
export function mirror(size: number, placed: Placement): number[] {
  return placed.map((cave) => size - 1 - cave);
}

export const keyOf = (placed: Placement): string => placed.join(',');
