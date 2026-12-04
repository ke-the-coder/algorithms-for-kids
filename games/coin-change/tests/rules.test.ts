import { describe, expect, it } from 'vitest';
import { levelById, tableLimit } from '../src/logic/levels';
import { coinGroup, jarGroup, matCoins, pay, put, takeBack, type Mat } from '../src/logic/rules';
import { afterFewest, canKeepMore, canPour, jarAt, jarLook, priceOf, startVisit, type Visit } from '../src/logic/shop';
import { fewestTable } from '../src/logic/table';

const tableFor = (id: number) => {
  const level = levelById(id);
  return fewestTable(level.coins, tableLimit(level));
};

function mat(...groups: (number | [number, number[]])[]): Mat {
  return groups.map((g) => (typeof g === 'number' ? coinGroup(g) : jarGroup(g[0], g[1])));
}

describe('putting down, taking back and paying', () => {
  it('accepts a coin that fits, and reports one that goes past the last dot as over', () => {
    const ok = put(mat(4), coinGroup(1), 6);
    expect(ok).toEqual({ kind: 'ok', mat: mat(4, 1), left: 1 });
    const over = put(mat(4), coinGroup(3), 6);
    expect(over).toEqual({ kind: 'over', mat: mat(4, 3), before: 4, value: 3, total: 7 });
  });

  it('reports a jar that goes past the last dot as over, with the jar’s value', () => {
    const over = put(mat(4), jarGroup(7, [4, 3]), 10);
    expect(over).toMatchObject({ kind: 'over', before: 4, value: 7, total: 11 });
  });

  it('takes a group back from the middle, and the ones after it slide left', () => {
    expect(takeBack(mat(4, [3, [3]], 1), 1)).toEqual(mat(4, 1));
    expect(matCoins(takeBack(mat(3, [7, [4, 3]]), 0))).toEqual([4, 3]);
    expect(takeBack(mat(4), 3)).toEqual(mat(4));
  });

  it('pays: not full with the dots left, fewest, or more with the fewest count', () => {
    const table = tableFor(2);
    expect(pay(mat(4, 1), 6, table)).toEqual({ kind: 'notFull', left: 1 });
    expect(pay(mat(3, 3), 6, table)).toEqual({ kind: 'fewest', count: 2 });
    expect(pay(mat(4, 1, 1), 6, table)).toEqual({ kind: 'more', count: 3, fewest: 2 });
    expect(pay(mat(4, 3), 6, table)).toEqual({ kind: 'over' });
  });
});

describe('the jars', () => {
  it('level 4 starts with jars 1 to 9 filled by the elephant and jar 10 as the "?" jar', () => {
    const table = tableFor(4);
    const visit = startVisit(levelById(4), table);
    expect(visit.jars.map((jar) => jar.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(visit.jars.slice(0, 9).every((jar) => jar.by === 'elephant' && jar.coins!.length === table.fewest[jar.n])).toBe(true);
    expect(jarAt(visit, 9)!.coins).toEqual([4, 4, 1]);
    expect(jarAt(visit, 10)!.coins).toBeNull();
  });

  it('with a 3 on the mat, jar 7 fits, jars 8 and 9 are too big, and jar 10 is the current one', () => {
    const visit = startVisit(levelById(4), tableFor(4));
    const left = 7;
    const look = (n: number) => jarLook(visit, jarAt(visit, n)!, left);
    expect(look(7)).toBe('fits');
    expect(look(6)).toBe('pour');
    expect(look(8)).toBe('tooBig');
    expect(look(9)).toBe('tooBig');
    expect(look(10)).toBe('target');
    expect(canPour(visit, 7, left)).toBe(true);
    expect(canPour(visit, 8, left)).toBe(false);
    expect(canPour(visit, 10, 10)).toBe(false);
  });

  it('a jar bigger than the dots left can’t be poured; one that fits goes down as one group', () => {
    const visit = startVisit(levelById(4), tableFor(4));
    expect(canPour(visit, 9, 6)).toBe(false);
    const result = put(mat(3), jarGroup(7, jarAt(visit, 7)!.coins!), 10);
    expect(result.kind).toBe('ok');
    expect(matCoins(result.mat)).toEqual([3, 4, 3]);
  });

  it('on jar levels Even fewer? has no Keep it, so a jar only ever gets a fewest payment', () => {
    expect(canKeepMore(levelById(1))).toBe(true);
    expect(canKeepMore(levelById(2))).toBe(true);
    expect(canKeepMore(levelById(3))).toBe(true);
    expect(canKeepMore(levelById(4))).toBe(false);
    expect(canKeepMore(levelById(5))).toBe(false);
  });

  it('level 4: a fewest payment fills jar 10 with the child’s coins, and the level ends', () => {
    const visit = startVisit(levelById(4), tableFor(4));
    const paid = mat(3, [7, [4, 3]]);
    const after = afterFewest(visit, paid);
    expect(after.filledJar).toBe(10);
    expect(jarAt(after.visit, 10)).toEqual({ n: 10, coins: [3, 4, 3], by: 'child' });
    expect(after.next).toBeNull();
    // Once filled, the price's jar is no longer the dashed "?" jar.
    expect(jarLook(after.visit, jarAt(after.visit, 10)!, 10)).not.toBe('target');
  });

  it('level 5 runs through its five items in order, each fewest payment fills its jar, and filled jars can be poured later', () => {
    const level = levelById(5);
    const table = tableFor(5);
    let visit: Visit = startVisit(level, table);
    expect(visit.jars.map((jar) => (jar.coins ? jar.coins.length : null))).toEqual([1, 2, 3, null, null, null, null, null]);
    const payments: Mat[] = [mat(4), mat(5), mat(5, 1), mat(5, [2, [1, 1]]), mat(4, [4, [4]])];
    const prices: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const price = priceOf(visit);
      prices.push(price);
      const paid = payments[i];
      // The jars the child filled earlier can be poured now.
      for (const group of paid) if (group.jar) expect(canPour(visit, group.jar, price)).toBe(true);
      expect(pay(paid, price, table)).toEqual({ kind: 'fewest', count: table.fewest[price] });
      const after = afterFewest(visit, paid);
      expect(after.filledJar).toBe(price);
      expect(jarAt(after.visit, price)!.by).toBe('child');
      expect(jarAt(after.visit, price)!.coins).toEqual(matCoins(paid));
      if (i < 4) {
        expect(after.next).not.toBeNull();
        visit = after.next!;
      } else {
        expect(after.next).toBeNull();
        expect(after.visit.filled).toEqual([4, 5, 6, 7, 8]);
      }
    }
    expect(prices).toEqual([4, 5, 6, 7, 8]);
  });

  it('level 5’s last item: jar 3 and jar 4 show both ways to pay 8', () => {
    const level = levelById(5);
    const table = tableFor(5);
    let visit = startVisit(level, table);
    for (const paid of [mat(4), mat(5), mat(5, 1), mat(5, 1, 1)]) visit = afterFewest(visit, paid).next!;
    expect(priceOf(visit)).toBe(8);
    expect(pay(mat(5, [3, [1, 1, 1]]), 8, table)).toEqual({ kind: 'more', count: 4, fewest: 2 });
    expect(pay(mat(4, [4, [4]]), 8, table)).toEqual({ kind: 'fewest', count: 2 });
  });
});
