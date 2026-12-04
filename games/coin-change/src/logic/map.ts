/**
 * The puzzle map: the table that dynamic programming fills in, drawn as a
 * row of jars. Each jar n has an arc back to the jar it is built from,
 * n − c where c is the coin put in last. Under the jars, the fewest coins for
 * each amount sits next to what biggest-first would use. The child's payment
 * is a run of hops from 0, one per coin, in the order they were put down.
 *
 * Everything the map draws comes from here; nothing is typed in.
 */
import { biggestFirstPay, fewestTable, jarCoins, type Coin } from './table';

export interface MapJar {
  readonly n: number;
  readonly coins: readonly Coin[];
  readonly fewest: number;
  /** The arc into this jar: from jar n − coin, with that coin. Null for jar 0. */
  readonly arc: { readonly from: number; readonly coin: Coin } | null;
  /** Biggest first's coins for n. */
  readonly greedy: readonly Coin[];
  /** Biggest first uses more coins than the fewest here. */
  readonly worse: boolean;
}

export interface Hop {
  readonly from: number;
  readonly to: number;
  readonly coin: Coin;
  /** The hop is jar `to`'s own arc. */
  readonly onArc: boolean;
}

export interface PuzzleMap {
  readonly coins: readonly Coin[];
  /** Jars 0 to this. */
  readonly limit: number;
  readonly price: number;
  readonly jars: readonly MapJar[];
  readonly hops: readonly Hop[];
  /** With these coins, biggest first is the fewest for every amount on the map. */
  readonly greedyAlwaysFewest: boolean;
}

/** `paid` is the child's coins in the order put down. */
export function puzzleMap(coins: readonly Coin[], price: number, paid: readonly Coin[]): PuzzleMap {
  const limit = Math.max(12, price);
  const table = fewestTable(coins, limit);
  const jars: MapJar[] = [];
  for (let n = 0; n <= limit; n += 1) {
    const greedy = biggestFirstPay(coins, n) ?? [];
    const last = table.last[n];
    jars.push({
      n,
      coins: jarCoins(table, n),
      fewest: table.fewest[n],
      arc: n === 0 ? null : { from: n - last, coin: last },
      greedy,
      worse: greedy.length > table.fewest[n],
    });
  }
  const hops: Hop[] = [];
  let at = 0;
  for (const coin of paid) {
    const to = at + coin;
    hops.push({ from: at, to, coin, onArc: to <= limit && table.last[to] === coin });
    at = to;
  }
  return { coins: table.coins, limit, price, jars, hops, greedyAlwaysFewest: jars.every((jar) => !jar.worse) };
}
