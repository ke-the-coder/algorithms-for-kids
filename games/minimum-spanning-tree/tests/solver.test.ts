import { describe, expect, test } from 'vitest';
import { kruskalSteps, primSteps } from '../src/logic/map';
import { replay } from '../src/logic/play';
import { cheapestFinish, cheapestWay, shouldBuild, wayRound } from '../src/logic/solver';
import { L1, L2, L3, L4, choicesOf, full, path, ropeName } from './helpers';

describe('the cheapest ways', () => {
  test.each([
    [L1, ['H–P 2', 'P–C 3', 'C–F 5'], 10],
    [L2, ['C–F 2', 'H–P 3', 'H–C 4', 'F–M 5', 'F–L 9'], 23],
    [L3, ['Harbour–Strawberry 2', 'Apple–Strawberry 3', 'Apple–Windmill 4', 'Windmill–Palm 5', 'Palm–Gull 9'], 23],
    [L4, ['C–W 2', 'H–P 3', 'H–C 4', 'P–A 6', 'C–M 7', 'W–L 10'], 32],
  ])('level %#', (level, ropes, cost) => {
    const way = cheapestWay(level);
    expect(way.ropes.map((i) => ropeName(level, i, level === L3))).toEqual(ropes);
    expect(way.cost).toBe(cost);
  });
});

describe("Kruskal's steps", () => {
  const steps = (level: typeof L1) => kruskalSteps(level).map((s) => `${ropeName(level, s.rope, level === L3)} ${s.taken ? '✓' : '○'}`);
  test('level 1', () => expect(steps(L1)).toEqual(['H–P 2 ✓', 'P–C 3 ✓', 'H–C 4 ○', 'C–F 5 ✓', 'P–F 6 ○']));
  test('level 2', () =>
    expect(steps(L2)).toEqual(['C–F 2 ✓', 'H–P 3 ✓', 'H–C 4 ✓', 'F–M 5 ✓', 'P–C 6 ○', 'P–F 7 ○', 'C–M 8 ○', 'F–L 9 ✓', 'M–L 10 ○']));
  test('level 3', () =>
    expect(steps(L3)).toEqual([
      'Harbour–Strawberry 2 ✓',
      'Apple–Strawberry 3 ✓',
      'Apple–Windmill 4 ✓',
      'Windmill–Palm 5 ✓',
      'Harbour–Apple 6 ○',
      'Windmill–Strawberry 8 ○',
      'Palm–Gull 9 ✓',
      'Strawberry–Palm 10 ○',
      'Windmill–Gull 11 ○',
    ]));
  test('level 4', () =>
    expect(steps(L4)).toEqual(['C–W 2 ✓', 'H–P 3 ✓', 'H–C 4 ✓', 'P–C 5 ○', 'P–A 6 ✓', 'C–M 7 ✓', 'A–W 8 ○', 'W–M 9 ○', 'W–L 10 ✓', 'M–L 11 ○', 'A–L 12 ○']));
});

describe("Prim's steps from Harbour", () => {
  const steps = (level: typeof L1) => primSteps(level).map((s) => ropeName(level, s.rope, true));
  test('level 1', () => expect(steps(L1)).toEqual(['Harbour–Pine 2', 'Pine–Carrot 3', 'Carrot–Flower 5']));
  test('level 2', () => expect(steps(L2)).toEqual(['Harbour–Pine 3', 'Harbour–Carrot 4', 'Carrot–Flower 2', 'Flower–Mushroom 5', 'Flower–Lighthouse Rock 9']));
  test('level 3', () => expect(steps(L3)).toEqual(['Harbour–Strawberry 2', 'Apple–Strawberry 3', 'Apple–Windmill 4', 'Windmill–Palm 5', 'Palm–Gull 9']));
  test('level 4', () =>
    expect(steps(L4)).toEqual(['Harbour–Pine 3', 'Harbour–Carrot 4', 'Carrot–Windmill 2', 'Pine–Apple 6', 'Carrot–Mushroom 7', 'Windmill–Lighthouse Rock 10']));
  test('the frontier is every rope from the joined islands to a new one, and Prim takes its cheapest', () => {
    for (const level of [L1, L2, L3, L4]) {
      for (const step of primSteps(level)) {
        expect(step.frontier).toContain(step.rope);
        for (const i of step.frontier) expect(level.ropes[i].price).toBeGreaterThanOrEqual(level.ropes[step.rope].price);
      }
    }
  });
});

describe('the flags', () => {
  test("level 2's cheapest game ends with every flag pink, coloured by union by size", () => {
    const right = choicesOf('build, no, build, no, build, no, build, no, build');
    const after = (n: number) => replay(L2, right.slice(0, n)).groups.colours();
    // Flower–Mushroom makes a pink pair.
    expect(after(1)).toMatchObject({ flower: 'pink', mushroom: 'pink' });
    // Carrot joins it.
    expect(after(3)).toMatchObject({ carrot: 'pink', flower: 'pink', mushroom: 'pink' });
    // Harbour–Pine is a tie, won by Harbour.
    expect(after(5)).toMatchObject({ harbour: 'orange', pine: 'orange' });
    // Lighthouse Rock joins the pink group.
    expect(after(7)).toMatchObject({ lighthouse: 'pink' });
    // Harbour–Carrot joins Harbour's pair to the bigger pink group.
    expect(Object.values(after(9))).toEqual(['pink', 'pink', 'pink', 'pink', 'pink', 'pink']);
  });

  test("Kruskal's steps colour the map the same way", () => {
    const steps = kruskalSteps(L2);
    expect(Object.values(steps[steps.length - 1].flags).every((f) => f === steps[steps.length - 1].flags.carrot)).toBe(true);
    // Harbour–Pine (step 2) is a tie won by Harbour: orange.
    expect(steps[1].flags.pine).toBe('orange');
  });
});

describe('the right calls, and the second ask along the way', () => {
  const cases: [typeof L1, string, Record<string, string>][] = [
    [L1, 'build, build, no, build', { 'H–C 4': 'built: Harbour → Pine → Carrot' }],
    [
      L2,
      'build, no, build, no, build, no, build, no, build',
      {
        'P–C 6': 'way: Pine → Harbour → Carrot',
        'M–L 10': 'way: Mushroom → Flower → Lighthouse Rock',
        'C–M 8': 'built: Carrot → Flower → Mushroom',
        'P–F 7': 'way: Pine → Harbour → Carrot → Flower',
      },
    ],
    [
      L3,
      'no, no, build, no, no, build, build, build, build',
      {
        'W–G 11': 'way: Windmill → Palm → Gull Rock',
        'S–P 10': 'way: Strawberry → Apple → Windmill → Palm',
        'W–S 8': 'way: Windmill → Apple → Strawberry',
        'H–A 6': 'way: Harbour → Strawberry → Apple',
      },
    ],
    [
      L4,
      'build, no, build, no, no, no, build, no, build, build, build',
      {
        'A–W 8': 'way: Apple → Pine → Harbour → Carrot → Windmill',
        'M–L 11': 'way: Mushroom → Carrot → Windmill → Lighthouse Rock',
        'P–C 5': 'way: Pine → Harbour → Carrot',
        'W–M 9': 'way: Windmill → Carrot → Mushroom',
        'A–L 12': 'way: Apple → Pine → Harbour → Carrot → Windmill → Lighthouse Rock',
      },
    ],
  ];

  test.each(cases)('level %#', (level, calls, answers) => {
    const right = choicesOf(calls);
    let position = replay(level, []);
    const seen: Record<string, string> = {};
    right.forEach((choice) => {
      expect(position.offer).not.toBeNull();
      const name = ropeName(level, position.offer as number);
      const way = wayRound(position);
      expect(shouldBuild(position)).toBe(choice === 'build');
      if (way.kind === 'none') expect(choice).toBe('build');
      else {
        expect(choice).toBe('pass');
        seen[name] = `${way.kind}: ${path(way.path.islands)}`;
      }
      position = replay(level, [...position.choices, choice]);
    });
    expect(position.joined).toBe(true);
    expect(position.spent).toBe(cheapestWay(level).cost);
    expect(seen).toEqual(answers);
  });

  test('from the start, the cheapest finish is the cheapest way', () => {
    for (const level of [L1, L2, L3, L4]) {
      const finish = cheapestFinish(replay(level, []));
      expect(finish.cost).toBe(cheapestWay(level).cost);
      expect([...finish.ropes].sort()).toEqual([...cheapestWay(level).ropes].sort());
    }
  });

  test("level 4's way round for Apple–Windmill doesn't go along Pine–Carrot, which will be let go", () => {
    const way = wayRound(replay(L4, choicesOf('build')));
    expect(way.kind).toBe('way');
    if (way.kind === 'way') expect(way.path.islands.map(full)).toEqual(['Apple', 'Pine', 'Harbour', 'Carrot', 'Windmill']);
  });
});
