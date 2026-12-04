/**
 * Hints, from the table, so they are right from wherever the child is.
 *
 * The first ask is a question. The second is the move: what to put in or
 * pour if the mat can still become a fewest payment, what to take back if it
 * can't, or Pay when it already is one.
 */
import { groupValue, matCoins, matValue, takeBack, type Mat } from './rules';
import { canPour, hasJars, jarAt, priceOf, type Visit } from './shop';
import { bestNextCoin, canStillBeFewest, fewestPayments, type Coin, type Table } from './table';

export type FirstAsk =
  /** "Think: could just 2 coins fill all 6 dots?" */
  | { readonly kind: 'count'; readonly fewest: number; readonly price: number }
  /** "Think: the last coin is a 1, 3 or 4. Which jar holds the rest?" */
  | { readonly kind: 'jars'; readonly coins: readonly Coin[] };

export type Move =
  | { readonly kind: 'put'; readonly coin: Coin }
  | { readonly kind: 'pour'; readonly jar: number }
  /** Take a group back; `tryCoin` is the coin to put in after, when the group was one coin. */
  | { readonly kind: 'back'; readonly group: number; readonly value: number; readonly tryCoin: Coin | null }
  | { readonly kind: 'pay' };

export function firstAsk(visit: Visit, table: Table): FirstAsk {
  if (hasJars(visit.level)) return { kind: 'jars', coins: table.coins.slice().reverse() };
  const price = priceOf(visit);
  return { kind: 'count', fewest: table.fewest[price], price };
}

/** The second ask. Call it with the mat not over the price (an overpay is taken back first). */
export function nextMove(visit: Visit, table: Table, mat: Mat): Move {
  const price = priceOf(visit);
  const have = matCoins(mat);
  if (canStillBeFewest(table, price, have)) {
    const left = price - matValue(mat);
    if (left === 0) return { kind: 'pay' };
    // A jar that holds exactly the rest, in the fewest coins.
    const jar = jarAt(visit, left);
    if (jar?.coins && jar.coins.length === table.fewest[left] && canPour(visit, left, left)) return { kind: 'pour', jar: left };
    return { kind: 'put', coin: bestNextCoin(table, price, have)! };
  }
  // Off track: the latest group whose removal gets back on track.
  for (let i = mat.length - 1; i >= 0; i -= 1) {
    const rest = takeBack(mat, i);
    if (canStillBeFewest(table, price, matCoins(rest))) {
      const group = mat[i];
      const tryCoin = group.jar === undefined ? bestNextCoin(table, price, matCoins(rest)) : null;
      return { kind: 'back', group: i, value: groupValue(group), tryCoin };
    }
  }
  // Otherwise the biggest group that no fewest payment uses (the latest on a tie), or else the latest.
  const payments = fewestPayments(table, price);
  let pick = mat.length - 1;
  let pickValue = -1;
  mat.forEach((group, i) => {
    const used = payments.some((payment) => contains(payment, group.coins));
    const value = groupValue(group);
    if (!used && value >= pickValue) {
      pick = i;
      pickValue = value;
    }
  });
  return { kind: 'back', group: pick, value: groupValue(mat[pick]), tryCoin: null };
}

/** Whether a multiset holds all of another. */
function contains(whole: readonly Coin[], part: readonly Coin[]): boolean {
  const left = whole.slice();
  for (const c of part) {
    const i = left.indexOf(c);
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

