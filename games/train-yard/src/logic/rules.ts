/**
 * The rules of the train yard: carriages wait on a track, a dead-end siding
 * runs off to one side, and the train is built behind the engine.
 *
 * There are two moves. "In": the front waiting carriage rolls into the
 * siding, in front of any already there. "Out": the siding's carriage nearest
 * the way out rolls out and couples onto the back of the train. Nothing goes
 * back to the waiting track and nothing comes off the train. The siding is a
 * stack: the last carriage in is the first one out.
 *
 * Out is only allowed for the carriage the dotted picture wants next, so the
 * train is always the start of the picture.
 */

/** Red, yellow, blue and green. Each has its passenger: fox, chick, bunny, bear. */
export type Car = 'R' | 'Y' | 'B' | 'G';
export const CARS: readonly Car[] = ['R', 'Y', 'B', 'G'];

export interface Yard {
  /** Front first. */
  readonly waiting: readonly Car[];
  /** Buffer stop first; the last one is nearest the way out. */
  readonly siding: readonly Car[];
  /** From the engine back. */
  readonly train: readonly Car[];
}

export interface Move {
  readonly kind: 'in' | 'out';
  readonly car: Car;
}

export type TapResult =
  /** The carriage moved. */
  | { readonly kind: 'move'; readonly move: Move; readonly yard: Yard }
  /** It is nearest the way out, but the picture wants `next` first. Nothing is counted. */
  | { readonly kind: 'notYet'; readonly car: Car; readonly next: Car }
  /** It can't move from where it is: `inFront` is the carriage that can. */
  | { readonly kind: 'blocked'; readonly car: Car; readonly inFront: Car }
  /** It is already on the train. */
  | { readonly kind: 'onTrain'; readonly car: Car };

export function startYard(cars: readonly Car[]): Yard {
  return { waiting: cars.slice(), siding: [], train: [] };
}

export function yardKey(yard: Yard): string {
  return `${yard.waiting.join('')}|${yard.siding.join('')}|${yard.train.join('')}`;
}

/** The front waiting carriage: the only one that can go in. */
export function frontOfLine(yard: Yard): Car | null {
  return yard.waiting[0] ?? null;
}

/** The siding's carriage nearest the way out: the only one that can go out. */
export function nearestWayOut(yard: Yard): Car | null {
  return yard.siding[yard.siding.length - 1] ?? null;
}

/** The carriage the dotted picture wants next, or `null` when the train is finished. */
export function nextNeeded(yard: Yard, picture: readonly Car[]): Car | null {
  return picture[yard.train.length] ?? null;
}

export function isMade(yard: Yard, picture: readonly Car[]): boolean {
  return yard.train.length === picture.length && yard.train.every((car, at) => car === picture[at]);
}

export type Track = 'waiting' | 'siding' | 'train';

/** Which track a carriage is on, and where along it (front first, buffer stop first, engine first). */
export function whereIs(yard: Yard, car: Car): { readonly track: Track; readonly index: number } {
  for (const track of ['waiting', 'siding', 'train'] as const) {
    const index = yard[track].indexOf(car);
    if (index >= 0) return { track, index };
  }
  throw new Error(`Carriage ${car} is not in the yard`);
}

/** "In": the front waiting carriage into the siding. `null` when nothing is waiting. */
export function moveIn(yard: Yard): { readonly move: Move; readonly yard: Yard } | null {
  const car = frontOfLine(yard);
  if (car === null) return null;
  return {
    move: { kind: 'in', car },
    yard: { waiting: yard.waiting.slice(1), siding: [...yard.siding, car], train: yard.train },
  };
}

/**
 * "Out", whatever the picture says: the carriage nearest the way out onto the
 * train. The map uses this, since it shows every way to shunt.
 */
export function moveOutAnyway(yard: Yard): { readonly move: Move; readonly yard: Yard } | null {
  const car = nearestWayOut(yard);
  if (car === null) return null;
  return {
    move: { kind: 'out', car },
    yard: { waiting: yard.waiting, siding: yard.siding.slice(0, -1), train: [...yard.train, car] },
  };
}

/** The moves allowed by the picture from `yard`: in, then out (only for the carriage it wants next). */
export function legalMoves(yard: Yard, picture: readonly Car[]): { readonly move: Move; readonly yard: Yard }[] {
  const steps: { move: Move; yard: Yard }[] = [];
  const inStep = moveIn(yard);
  if (inStep) steps.push(inStep);
  const outStep = moveOutAnyway(yard);
  if (outStep && outStep.move.car === nextNeeded(yard, picture)) steps.push(outStep);
  return steps;
}

/** What a tap on a carriage does. */
export function tap(yard: Yard, car: Car, picture: readonly Car[]): TapResult {
  const { track, index } = whereIs(yard, car);
  if (track === 'train') return { kind: 'onTrain', car };
  if (track === 'waiting') {
    if (index === 0) return asMove(moveIn(yard)!);
    return { kind: 'blocked', car, inFront: yard.waiting[0] };
  }
  const top = yard.siding.length - 1;
  if (index < top) return { kind: 'blocked', car, inFront: yard.siding[top] };
  const next = nextNeeded(yard, picture);
  if (next !== car) return { kind: 'notYet', car, next: next ?? car };
  return asMove(moveOutAnyway(yard)!);
}

/** ←: the front waiting carriage in. `null` when nothing is waiting. */
export function arrowIn(yard: Yard): TapResult | null {
  const step = moveIn(yard);
  return step ? asMove(step) : null;
}

/** →: the siding's carriage nearest the way out, out (or "Not yet!"). `null` when the siding is empty. */
export function arrowOut(yard: Yard, picture: readonly Car[]): TapResult | null {
  const car = nearestWayOut(yard);
  return car === null ? null : tap(yard, car, picture);
}

function asMove(step: { readonly move: Move; readonly yard: Yard }): TapResult {
  return { kind: 'move', move: step.move, yard: step.yard };
}

/** Applies a move that is known to be possible (ignoring the picture); throws on one that isn't. */
export function applyMove(yard: Yard, move: Move): Yard {
  const step = move.kind === 'in' ? moveIn(yard) : moveOutAnyway(yard);
  if (!step || step.move.car !== move.car) throw new Error(`Can't move ${move.car} ${move.kind} from ${yardKey(yard)}`);
  return step.yard;
}

/** The yards a list of moves passes through, starting with `from`. */
export function yardsAlong(from: Yard, moves: readonly Move[]): Yard[] {
  const yards = [from];
  let yard = from;
  for (const move of moves) {
    yard = applyMove(yard, move);
    yards.push(yard);
  }
  return yards;
}

export interface Stuck {
  /** The carriage the train needs next. */
  readonly need: Car;
  /** The siding's carriage nearest the way out, in front of it. */
  readonly front: Car;
}

/**
 * Stuck: the carriage the train needs is in the siding, but not nearest the
 * way out. Only that one can leave, and the picture doesn't want it yet, so
 * the needed carriage can never get out.
 */
export function stuck(yard: Yard, picture: readonly Car[]): Stuck | null {
  const need = nextNeeded(yard, picture);
  if (need === null) return null;
  const at = yard.siding.indexOf(need);
  const top = yard.siding.length - 1;
  if (at < 0 || at === top) return null;
  return { need, front: yard.siding[top] };
}
