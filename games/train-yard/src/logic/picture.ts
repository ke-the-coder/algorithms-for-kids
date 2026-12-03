/**
 * Which pictures can be made, and why one can't.
 *
 * A picture can't be made exactly when it has three carriages a, b and c
 * that the picture wants in that order, but that arrived in the order b, c,
 * a. For a to go out first, b and c must both be waiting in the siding, with
 * c in front of b (it went in last), so b can never leave before c. Those
 * three carriages are the reason.
 */
import { applyMove, type Car, type Move, type Yard, startYard } from './rules';

export interface Reason {
  /** Has to go out first of the three. */
  readonly a: Car;
  /** Waits in the siding, behind c. */
  readonly b: Car;
  /** Went in after b, so it is always in front of it. */
  readonly c: Car;
}

/** The reason a picture can't be made, or `null` when it can. The first such three, in picture order. */
export function reasonFor(cars: readonly Car[], picture: readonly Car[]): Reason | null {
  const rank = new Map(cars.map((car, at) => [car, at] as const));
  const r = (car: Car) => rank.get(car) ?? -1;
  for (let i = 0; i < picture.length; i += 1) {
    for (let j = i + 1; j < picture.length; j += 1) {
      for (let k = j + 1; k < picture.length; k += 1) {
        const [a, b, c] = [picture[i], picture[j], picture[k]];
        if (r(b) < r(c) && r(c) < r(a)) return { a, b, c };
      }
    }
  }
  return null;
}

/**
 * Every order the carriages could be wanted in, from the engine back. They
 * come in dictionary order of arrival: for red, yellow, blue, green arriving,
 * red-yellow-blue-green first and green-blue-yellow-red last.
 */
export function allPictures(cars: readonly Car[]): Car[][] {
  if (cars.length <= 1) return [cars.slice()];
  const out: Car[][] = [];
  cars.forEach((car, at) => {
    for (const rest of allPictures([...cars.slice(0, at), ...cars.slice(at + 1)])) out.push([car, ...rest]);
  });
  return out;
}

/**
 * The moves a picture would need if carriages could leave the siding in any
 * order: for each carriage it wants, bring carriages in until that one is in
 * the siding, then send it out. For a picture that can be made, these are
 * exactly the moves that make it.
 */
export function movesNeeded(cars: readonly Car[], picture: readonly Car[]): Move[] {
  const moves: Move[] = [];
  const waiting = cars.slice();
  const inSiding = new Set<Car>();
  for (const car of picture) {
    while (!inSiding.has(car)) {
      const next = waiting.shift();
      if (next === undefined) throw new Error(`${car} never arrives`);
      moves.push({ kind: 'in', car: next });
      inSiding.add(next);
    }
    moves.push({ kind: 'out', car });
    inSiding.delete(car);
  }
  return moves;
}

/** Plays `moves` from the start, ignoring the picture, and says whether every one of them was possible. */
export function playable(cars: readonly Car[], moves: readonly Move[]): Yard | null {
  let yard = startYard(cars);
  try {
    for (const move of moves) yard = applyMove(yard, move);
  } catch {
    return null;
  }
  return yard;
}
