/**
 * A visit to the shop: which item is on the counter, and the coin jars on
 * the shelf. Most levels have one item; level 5's come one after another,
 * and each fewest payment fills that item's jar.
 *
 * A jar only ever holds the fewest coins that make its number: the elephant
 * fills it from the table, or the child fills it with a fewest payment.
 */
import type { Item, Level } from './levels';
import { topPrice } from './levels';
import { matCoins, type Mat } from './rules';
import { jarCoins, type Coin, type Table } from './table';

export interface Jar {
  readonly n: number;
  /** Its coins, or null while it is still empty. */
  readonly coins: readonly Coin[] | null;
  /** Who filled it. */
  readonly by: 'elephant' | 'child' | null;
}

export interface Visit {
  readonly level: Level;
  /** Which of the level's items is on the counter. */
  readonly item: number;
  /** Jars 1 to the level's top price (empty when the level has no jars). */
  readonly jars: readonly Jar[];
  /** The jars the child has filled, in order. */
  readonly filled: readonly number[];
}

export function hasJars(level: Level): boolean {
  return level.jars !== 'none';
}

export function startVisit(level: Level, table: Table): Visit {
  const jars: Jar[] = [];
  if (hasJars(level)) {
    const top = topPrice(level);
    const ready = level.jars === 'ready' ? level.prices[0] - 1 : (level.filledUpTo ?? 0);
    for (let n = 1; n <= top; n += 1) {
      jars.push(n <= ready ? { n, coins: jarCoins(table, n), by: 'elephant' } : { n, coins: null, by: null });
    }
  }
  return { level, item: 0, jars, filled: [] };
}

export function priceOf(visit: Visit): number {
  return visit.level.prices[visit.item];
}

export function itemOf(visit: Visit): Item {
  return visit.level.items[visit.item];
}

export function isLastItem(visit: Visit): boolean {
  return visit.item >= visit.level.prices.length - 1;
}

export function jarAt(visit: Visit, n: number): Jar | null {
  return visit.jars[n - 1] ?? null;
}

/** "Even fewer?" offers Keep it only where there are no jars: a jar must only ever hold the fewest. */
export function canKeepMore(level: Level): boolean {
  return !hasJars(level);
}

/**
 * After a fewest payment: on a jar level the coins go into the price's jar.
 * Returns the visit with that jar filled, and the next item's visit if there is one.
 */
export function afterFewest(visit: Visit, mat: Mat): { readonly visit: Visit; readonly next: Visit | null; readonly filledJar: number | null } {
  if (!hasJars(visit.level)) return { visit, next: null, filledJar: null };
  const n = priceOf(visit);
  const jars = visit.jars.map((jar) => (jar.n === n ? { n, coins: matCoins(mat), by: 'child' as const } : jar));
  const filledVisit: Visit = { ...visit, jars, filled: [...visit.filled, n] };
  const next = isLastItem(visit) ? null : { ...filledVisit, item: visit.item + 1 };
  return { visit: filledVisit, next, filledJar: n };
}

export type JarLook =
  /** The jar for the current price, still empty: the dashed "?" jar. It can't be poured. */
  | 'target'
  /** Holds exactly what is left: it glows and bobs. */
  | 'fits'
  /** Can be poured: no bigger than what is left. */
  | 'pour'
  /** Bigger than what is left: faded. */
  | 'tooBig'
  /** Still empty, for a later item (level 5). */
  | 'later';

export function jarLook(visit: Visit, jar: Jar, left: number): JarLook {
  if (!jar.coins) return jar.n === priceOf(visit) ? 'target' : 'later';
  if (jar.n > left) return 'tooBig';
  return jar.n === left ? 'fits' : 'pour';
}

/** Whether a jar can be poured with this many dots left. */
export function canPour(visit: Visit, n: number, left: number): boolean {
  const jar = jarAt(visit, n);
  if (!jar) return false;
  const look = jarLook(visit, jar, left);
  return look === 'fits' || look === 'pour';
}
