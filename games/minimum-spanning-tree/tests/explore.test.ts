import { describe, expect, test } from 'vitest';
import { replay } from '../src/logic/play';
import { cheapestFinish, starsFor, wayRound } from '../src/logic/solver';
import { ALL, bestFinishByBruteForce, explore } from './helpers';

const games = ALL.map((level) => ({ level, ...explore(level) }));

describe('every way to finish', () => {
  test('counts the games that join every island without cutting one off, any loop kept', () => {
    expect(games.map((g) => g.leaves.length)).toEqual([10, 97, 102, 365]);
  });

  test('and the stars they earn (3 / 2 / 1)', () => {
    const spread = games.map(({ level, leaves }) => [3, 2, 1].map((s) => leaves.filter((leaf) => starsFor(level, leaf.spent) === s).length));
    expect(spread).toEqual([
      [1, 6, 3],
      [1, 6, 90],
      [1, 2, 99],
      [1, 13, 351],
    ]);
  });

  test('keeping a loop always ends at 1 star', () => {
    const cheapestWithLoop = games.map(({ leaves }) => Math.min(...leaves.filter((leaf) => leaf.loops > 0).map((leaf) => leaf.spent)));
    expect(cheapestWithLoop).toEqual([14, 31, 31, 37]);
    for (const { level, leaves } of games) {
      for (const leaf of leaves.filter((l) => l.loops > 0)) expect(starsFor(level, leaf.spent)).toBe(1);
    }
  });
});

describe('hints', () => {
  test('there are 19, 237, 211 and 878 positions with a rope on offer', () => {
    expect(games.map((g) => g.positions.length)).toEqual([19, 237, 211, 878]);
  });

  test('from every one, following the second ask reaches the cheapest finish from there', () => {
    for (const { positions } of games) {
      for (const position of positions) expect(cheapestFinish(position).cost).toBe(bestFinishByBruteForce(position));
    }
  });

  test('every rope on a way round is built or cheaper than the offer, and is built by that cheapest finish', () => {
    let ways = 0;
    for (const { level, positions } of games) {
      for (const position of positions) {
        const way = wayRound(position);
        const offer = position.offer as number;
        const rope = level.ropes[offer];
        if (way.kind === 'none') continue;
        // The path runs between the offer's two islands, and never along the offer itself.
        expect([way.path.islands[0], way.path.islands[way.path.islands.length - 1]]).toEqual([rope.a, rope.b]);
        expect(way.path.ropes).not.toContain(offer);
        if (way.kind === 'built') {
          for (const i of way.path.ropes) expect(position.built).toContain(i);
          continue;
        }
        ways += 1;
        const finish = cheapestFinish(position);
        for (const i of way.path.ropes) {
          if (position.built.includes(i)) continue;
          expect(level.ropes[i].price).toBeLessThan(rope.price);
          expect(finish.ropes).toContain(i);
        }
      }
    }
    expect(ways).toBeGreaterThan(100);
  });

  test('the second ask says build exactly when the rope is in the cheapest finish', () => {
    for (const { positions } of games) {
      for (const position of positions) {
        const finish = cheapestFinish(position);
        expect(wayRound(position).kind === 'none').toBe(finish.choices[0] === 'build');
        expect(replay(position.level, [...position.choices, ...finish.choices]).joined).toBe(true);
      }
    }
  });
});
