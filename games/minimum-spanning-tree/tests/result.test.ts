import { describe, expect, test } from 'vitest';
import { choiceMarks, lastStep, mapFrame } from '../src/logic/map';
import { replay } from '../src/logic/play';
import { playRule } from '../src/logic/rules';
import { cheapestWay, resultOf, starsFor, visitWalk } from '../src/logic/solver';
import { ALL, L1, L2, L4, choicesOf, ropeName } from './helpers';

describe('results', () => {
  test('stars at the boundaries: the cheapest, 3 over, 4 over', () => {
    for (const level of ALL) {
      const best = cheapestWay(level).cost;
      expect(starsFor(level, best)).toBe(3);
      expect(starsFor(level, best + 3)).toBe(2);
      expect(starsFor(level, best + 4)).toBe(1);
    }
  });

  test('the cheapest game names no rope', () => {
    const r = resultOf(replay(L2, choicesOf('build, no, build, no, build, no, build, no, build')));
    expect(r).toEqual({ spent: 23, best: 23, stars: 3, extra: null });
  });

  test("level 2's \"build unless it closes a loop\" game names Mushroom–Lighthouse Rock (10)", () => {
    const r = resultOf(replay(L2, playRule(L2, { kind: 'loop' }).choices));
    expect(r.spent).toBe(26);
    expect(r.stars).toBe(2);
    expect(ropeName(L2, r.extra as number)).toBe('M–L 10');
  });

  test("the mock's map game spends 26 and names Pine–Flower (7)", () => {
    const r = resultOf(replay(L2, choicesOf('build, no, build, no, build, no, build, build')));
    expect(r.spent).toBe(26);
    expect(ropeName(L2, r.extra as number)).toBe('P–F 7');
  });

  test('the visit: depth first along the bridges from Harbour, every island once', () => {
    const p = replay(L2, choicesOf('build, no, build, no, build, no, build, no, build'));
    const walk = visitWalk(p);
    expect(walk.islands[0]).toBe('harbour');
    expect(new Set(walk.islands).size).toBe(L2.islands.length);
    // Each hop leaves from where the last one ended.
    walk.hops.forEach((hop, k) => expect(hop.from).toBe(k === 0 ? 'harbour' : walk.hops[k - 1].to));
    expect(walk.hops[walk.hops.length - 1].to).toBe(walk.islands[walk.islands.length - 1]);
  });
});

describe('the map', () => {
  const mapGame = choicesOf('build, no, build, no, build, no, build, build');

  test("the choice pills for the mock's map game", () => {
    const marks = choiceMarks(L2, mapGame);
    const byName = Object.fromEntries(L2.ropes.map((_, i) => [ropeName(L2, i), marks[i]]));
    expect(byName['H–C 4']).toEqual({ choice: null, matched: null });
    expect(byName['P–F 7']).toEqual({ choice: 'build', matched: false });
    for (const [name, mark] of Object.entries(byName)) {
      if (name === 'H–C 4' || name === 'P–F 7') continue;
      expect(mark.matched).toBe(true);
    }
  });

  test('Cheapest first, at every step: statuses, colours and the rope looked at', () => {
    const frames = Array.from({ length: lastStep(L2, 'cheapest') + 1 }, (_, k) => mapFrame(L2, 'cheapest', k));
    expect(frames[0]).toMatchObject({ step: 0, current: null, status: {} });
    expect(Object.values(frames[0].colours)).toEqual(['orange', 'green', 'purple', 'pink', 'blue', 'teal']);
    const at = (k: number) => Object.entries(frames[k].status).map(([i, s]) => `${ropeName(L2, Number(i))}:${s}`).sort();
    expect(at(1)).toEqual(['C–F 2:take']);
    expect(frames[1].colours).toMatchObject({ carrot: 'purple', flower: 'purple' });
    expect(frames[2].colours).toMatchObject({ harbour: 'orange', pine: 'orange' });
    expect(at(5)).toContain('P–C 6:loop');
    expect(frames[5].took).toBe(false);
    expect(ropeName(L2, frames[9].current as number)).toBe('M–L 10');
    expect(Object.values(frames[9].status).filter((s) => s === 'take')).toHaveLength(5);
    expect(new Set(Object.values(frames[9].colours)).size).toBe(1);
    expect(frames[9].last).toBe(9);
  });

  test('Grow from Harbour, at every step: the islands reached, the frontier and the step numbers', () => {
    const f0 = mapFrame(L2, 'grow', 0);
    expect(f0.colours).toEqual({ harbour: 'orange', pine: null, carrot: null, flower: null, mushroom: null, lighthouse: null });
    expect(f0.frontier.map((i) => ropeName(L2, i)).sort()).toEqual(['H–C 4', 'H–P 3']);
    const f2 = mapFrame(L2, 'grow', 2);
    expect(f2.stepOf).toEqual({ 0: 1, 1: 2 });
    expect(f2.colours).toMatchObject({ harbour: 'orange', pine: 'orange', carrot: 'orange', flower: null });
    expect(f2.frontier.map((i) => ropeName(L2, i)).sort()).toEqual(['C–F 2', 'C–M 8', 'P–F 7']);
    const end = mapFrame(L2, 'grow', 99);
    expect(end.step).toBe(5);
    expect(end.frontier).toEqual([]);
    // At the end every rope not taken is marked as one that would close a loop.
    expect(Object.values(end.status).filter((s) => s === 'loop')).toHaveLength(4);
    expect(Object.values(end.colours).every((c) => c === 'orange')).toBe(true);
  });

  test('both views end with the same ropes on every level', () => {
    for (const level of ALL) {
      const k = mapFrame(level, 'cheapest', 99);
      const p = mapFrame(level, 'grow', 99);
      const taken = (f: typeof k) => Object.entries(f.status).filter(([, s]) => s === 'take').map(([i]) => Number(i)).sort();
      expect(taken(k)).toEqual(taken(p));
      expect(taken(k)).toEqual([...cheapestWay(level).ropes].sort());
    }
  });

  test('level 1 and level 4 sizes: 5 and 11 rows', () => {
    expect(lastStep(L1, 'cheapest')).toBe(5);
    expect(lastStep(L4, 'cheapest')).toBe(11);
    expect(lastStep(L4, 'grow')).toBe(6);
  });
});
