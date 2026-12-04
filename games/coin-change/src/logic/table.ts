/**
 * The fewest-coins table: dynamic programming, filled from small amounts to
 * big ones. It is the source of truth for the jars, the hints, the "Even
 * fewer?" count and the map.
 *
 *   fewest(0) = 0
 *   fewest(n) = 1 + the smallest fewest(n − c) over the coins c ≤ n
 *
 * Alongside each amount it keeps the coin to put in last: the biggest coin
 * that still gives the fewest. So jar n is that coin plus jar n − that coin.
 *
 * Every coin set in the game has a 1, so every amount can be paid; amounts
 * that can't (a set without a 1) come out as Infinity and are never asked for.
 */

export type Coin = number;

export interface Table {
  /** The coin values, biggest first. */
  readonly coins: readonly Coin[];
  /** fewest[n]: the fewest coins that make n. */
  readonly fewest: readonly number[];
  /** last[n]: the biggest coin that can go in last and still give the fewest (0 for n = 0). */
  readonly last: readonly Coin[];
}

const biggestFirst = (coins: readonly Coin[]): Coin[] => [...new Set(coins)].sort((a, b) => b - a);

export function fewestTable(coins: readonly Coin[], limit: number): Table {
  const sorted = biggestFirst(coins);
  const fewest: number[] = [0];
  const last: Coin[] = [0];
  for (let n = 1; n <= limit; n += 1) {
    let best = Infinity;
    let pick = 0;
    for (const c of sorted) {
      // Strictly fewer, so on a tie the bigger coin (seen first) is kept.
      if (c <= n && fewest[n - c] + 1 < best) {
        best = fewest[n - c] + 1;
        pick = c;
      }
    }
    fewest[n] = best;
    last[n] = pick;
  }
  return { coins: sorted, fewest, last };
}

/** What the elephant puts in jar n: its last coin first, then the rest of jar n − that coin. */
export function jarCoins(table: Table, n: number): Coin[] {
  const out: Coin[] = [];
  let left = n;
  while (left > 0 && table.last[left]) {
    out.push(table.last[left]);
    left -= table.last[left];
  }
  return out;
}

/** Biggest first: the biggest coin that still fits, again and again. Null if it gets stuck. */
export function biggestFirstPay(coins: readonly Coin[], n: number): Coin[] | null {
  const out: Coin[] = [];
  let left = n;
  for (const c of biggestFirst(coins)) {
    while (left >= c) {
      out.push(c);
      left -= c;
    }
  }
  return left === 0 ? out : null;
}

/** Every fewest payment for n, each as a list biggest first (a multiset: order doesn't matter on the mat). */
export function fewestPayments(table: Table, n: number): Coin[][] {
  const out: Coin[][] = [];
  const k = table.fewest[n];
  if (!Number.isFinite(k)) return out;
  const acc: Coin[] = [];
  const walk = (from: number, left: number, count: number) => {
    if (count === 0) {
      if (left === 0) out.push(acc.slice());
      return;
    }
    for (let i = from; i < table.coins.length; i += 1) {
      const c = table.coins[i];
      if (c > left) continue;
      acc.push(c);
      walk(i, left - c, count - 1);
      acc.pop();
    }
  };
  walk(0, n, k);
  return out;
}

/**
 * Whether coins already on the mat can still be part of a fewest payment for
 * the price. They can exactly when they plus the fewest for what is left make
 * the fewest for the price.
 */
export function canStillBeFewest(table: Table, price: number, have: readonly Coin[]): boolean {
  const paid = have.reduce((a, b) => a + b, 0);
  if (paid > price) return false;
  return have.length + table.fewest[price - paid] === table.fewest[price];
}

/** What is still missing from a fewest payment (biggest first), or null if the mat can't become one. */
export function stillMissing(table: Table, price: number, have: readonly Coin[]): Coin[] | null {
  if (!canStillBeFewest(table, price, have)) return null;
  const paid = have.reduce((a, b) => a + b, 0);
  return jarCoins(table, price - paid);
}

/** The biggest coin that can go down next and still lead to a fewest payment, or null if none can. */
export function bestNextCoin(table: Table, price: number, have: readonly Coin[]): Coin | null {
  const paid = have.reduce((a, b) => a + b, 0);
  if (!canStillBeFewest(table, price, have) || paid >= price) return null;
  for (const c of table.coins) {
    if (c <= price - paid && canStillBeFewest(table, price, [...have, c])) return c;
  }
  return null;
}
