/**
 * The mat and paying. The price is a row of dots; a coin worth v covers v
 * dots, and coins lie from left to right in the order they are put down.
 * Paying more than the price is the one wrong move: the coin hangs past the
 * last dot, and it has to come back before anything else happens.
 */
import type { Coin, Table } from './table';

/** What is on the mat, left to right: one coin from the purse, or everything poured from one jar. */
export interface Group {
  readonly coins: readonly Coin[];
  /** The jar it was poured from. */
  readonly jar?: number;
}
export type Mat = readonly Group[];

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

export const coinGroup = (coin: Coin): Group => ({ coins: [coin] });
export const jarGroup = (jar: number, coins: readonly Coin[]): Group => ({ coins: coins.slice(), jar });

export function groupValue(group: Group): number {
  return sum(group.coins);
}

/** Every coin on the mat, in the order put down (a poured jar's coins in its order). */
export function matCoins(mat: Mat): Coin[] {
  return mat.flatMap((group) => group.coins);
}

export function matValue(mat: Mat): number {
  return sum(matCoins(mat));
}

export function coinCount(mat: Mat): number {
  return matCoins(mat).length;
}

/** The dots before a group starts. */
export function groupStart(mat: Mat, index: number): number {
  return matValue(mat.slice(0, index));
}

export type PutResult =
  | { readonly kind: 'ok'; readonly mat: Mat; readonly left: number }
  /** Too much: the group lies on the mat anyway, hanging past the end, until it is taken back. */
  | { readonly kind: 'over'; readonly mat: Mat; readonly before: number; readonly value: number; readonly total: number };

export function put(mat: Mat, group: Group, price: number): PutResult {
  const before = matValue(mat);
  const next = [...mat, group];
  const total = before + groupValue(group);
  if (total > price) return { kind: 'over', mat: next, before, value: groupValue(group), total };
  return { kind: 'ok', mat: next, left: price - total };
}

/** Takes a group back; the ones after it slide left. */
export function takeBack(mat: Mat, index: number): Mat {
  if (index < 0 || index >= mat.length) return mat;
  return [...mat.slice(0, index), ...mat.slice(index + 1)];
}

export function isOver(mat: Mat, price: number): boolean {
  return matValue(mat) > price;
}

export type PayResult =
  | { readonly kind: 'notFull'; readonly left: number }
  | { readonly kind: 'over' }
  | { readonly kind: 'fewest'; readonly count: number }
  | { readonly kind: 'more'; readonly count: number; readonly fewest: number };

export function pay(mat: Mat, price: number, table: Table): PayResult {
  const value = matValue(mat);
  if (value > price) return { kind: 'over' };
  if (value < price) return { kind: 'notFull', left: price - value };
  const count = coinCount(mat);
  const fewest = table.fewest[price];
  return count <= fewest ? { kind: 'fewest', count } : { kind: 'more', count, fewest };
}
