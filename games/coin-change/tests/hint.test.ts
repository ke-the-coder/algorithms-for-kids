import { describe, expect, it } from 'vitest';
import { firstAsk, nextMove, type Move } from '../src/logic/hint';
import { LEVELS, levelById, tableLimit, type Level } from '../src/logic/levels';
import { coinCount, coinGroup, isOver, jarGroup, matValue, pay, put, takeBack, type Mat } from '../src/logic/rules';
import { canPour, jarAt, priceOf, startVisit, type Visit } from '../src/logic/shop';
import { fewestTable, type Table } from '../src/logic/table';

const setup = (level: Level) => {
  const table = fewestTable(level.coins, tableLimit(level));
  return { table, visit: startVisit(level, table) };
};

const key = (mat: Mat) => mat.map((g) => (g.jar ? `j${g.jar}` : `${g.coins[0]}`)).join(',');

/** Every mat the child can make in up to `depth` moves: put a coin, pour a jar, take a group back. */
function reachable(visit: Visit, depth: number): Mat[] {
  const price = priceOf(visit);
  const seen = new Map<string, Mat>([['', []]]);
  let frontier: Mat[] = [[]];
  for (let d = 0; d < depth; d += 1) {
    const next: Mat[] = [];
    const add = (mat: Mat) => {
      const k = key(mat);
      if (!seen.has(k)) {
        seen.set(k, mat);
        next.push(mat);
      }
    };
    for (const mat of frontier) {
      if (isOver(mat, price)) {
        // An overpay must come back before anything else happens.
        add(takeBack(mat, mat.length - 1));
        continue;
      }
      const left = price - matValue(mat);
      for (const c of visit.level.coins) add(put(mat, coinGroup(c), price).mat);
      for (const jar of visit.jars) {
        if (jar.coins && canPour(visit, jar.n, left)) add(put(mat, jarGroup(jar.n, jar.coins), price).mat);
      }
      mat.forEach((_, i) => add(takeBack(mat, i)));
    }
    frontier = next;
  }
  return [...seen.values()];
}

function apply(visit: Visit, mat: Mat, move: Move): Mat {
  const price = priceOf(visit);
  if (move.kind === 'put') {
    const result = put(mat, coinGroup(move.coin), price);
    expect(result.kind, `put ${move.coin} on ${key(mat)}`).toBe('ok');
    return result.mat;
  }
  if (move.kind === 'pour') {
    const left = price - matValue(mat);
    expect(canPour(visit, move.jar, left)).toBe(true);
    const result = put(mat, jarGroup(move.jar, jarAt(visit, move.jar)!.coins!), price);
    expect(result.kind).toBe('ok');
    return result.mat;
  }
  if (move.kind === 'back') return takeBack(mat, move.group);
  return mat;
}

function follow(visit: Visit, table: Table, start: Mat): Mat {
  let mat = start;
  if (isOver(mat, priceOf(visit))) mat = takeBack(mat, mat.length - 1);
  for (let step = 0; step < 30; step += 1) {
    const move = nextMove(visit, table, mat);
    if (move.kind === 'pay') return mat;
    mat = apply(visit, mat, move);
  }
  throw new Error(`hints went round in circles from ${key(start)}`);
}

describe('hints', () => {
  it('from every mat reachable on levels 1 to 4 within six moves, following the second ask reaches a fewest payment', () => {
    for (const level of LEVELS.filter((l) => l.id <= 4)) {
      const { table, visit } = setup(level);
      const mats = reachable(visit, 6);
      expect(mats.length).toBeGreaterThan(20);
      for (const start of mats) {
        const end = follow(visit, table, start);
        expect(pay(end, priceOf(visit), table), `level ${level.id} from ${key(start)}`).toEqual({
          kind: 'fewest',
          count: table.fewest[priceOf(visit)],
        });
      }
    }
  });

  it('never says to put down a coin that goes over', () => {
    for (const level of LEVELS) {
      const { table, visit } = setup(level);
      const price = priceOf(visit);
      for (const mat of reachable(visit, 6)) {
        if (isOver(mat, price)) continue;
        const move = nextMove(visit, table, mat);
        if (move.kind === 'put') expect(matValue(mat) + move.coin).toBeLessThanOrEqual(price);
      }
    }
  });

  it('asks the right first question', () => {
    const two = setup(levelById(2));
    expect(firstAsk(two.visit, two.table)).toEqual({ kind: 'count', fewest: 2, price: 6 });
    const four = setup(levelById(4));
    expect(firstAsk(four.visit, four.table)).toEqual({ kind: 'jars', coins: [1, 3, 4] });
  });

  it('level 2: puts in a 3 from an empty mat, says Pay when filled the best way', () => {
    const { table, visit } = setup(levelById(2));
    expect(nextMove(visit, table, [])).toEqual({ kind: 'put', coin: 3 });
    expect(nextMove(visit, table, [coinGroup(3)])).toEqual({ kind: 'put', coin: 3 });
    expect(nextMove(visit, table, [coinGroup(3), coinGroup(3)])).toEqual({ kind: 'pay' });
  });

  it('level 2, 4 then 1: no single removal gets back on track, so take the 4 back (no fewest payment uses it)', () => {
    const { table, visit } = setup(levelById(2));
    expect(nextMove(visit, table, [coinGroup(4), coinGroup(1)])).toEqual({ kind: 'back', group: 0, value: 4, tryCoin: null });
  });

  it('level 4, a 1 first: take the 1 back and try a 4', () => {
    const { table, visit } = setup(levelById(4));
    expect(nextMove(visit, table, [coinGroup(1)])).toEqual({ kind: 'back', group: 0, value: 1, tryCoin: 4 });
  });

  it('level 4: after a 3, pour jar 7, which holds the other 7', () => {
    const { table, visit } = setup(levelById(4));
    expect(nextMove(visit, table, [])).toEqual({ kind: 'put', coin: 4 });
    expect(nextMove(visit, table, [coinGroup(3)])).toEqual({ kind: 'pour', jar: 7 });
    expect(nextMove(visit, table, [coinGroup(4)])).toEqual({ kind: 'pour', jar: 6 });
  });

  it('level 4: a poured jar that is off track comes back as one group, with no "try a"', () => {
    const { table, visit } = setup(levelById(4));
    const mat = [jarGroup(9, [4, 4, 1])];
    expect(nextMove(visit, table, mat)).toEqual({ kind: 'back', group: 0, value: 9, tryCoin: null });
    expect(coinCount(mat)).toBe(3);
  });
});
