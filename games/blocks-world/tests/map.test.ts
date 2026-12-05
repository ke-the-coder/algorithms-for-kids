import { describe, expect, it } from 'vitest';
import { levelById } from '../src/logic/levels';
import { INNER, OUTER, mapPath, pairAngles, picturesOverlap, puzzleMap, type PuzzleMap } from '../src/logic/map';
import { applyMove, keyOf, type Move, type Spots, type Stack } from '../src/logic/rules';

// The classic Sussman anomaly start (C on A, B alone, as blue on red with green alone). Level 4 now starts one step into its trap.
const SUSSMAN: Spots = [['R', 'B'], ['G'], []];

const mapFor = (id: number) => {
  const level = levelById(id);
  return puzzleMap(level.blocks, level.start, level.picture);
};

const at = (map: PuzzleMap, stacks: readonly Stack[]) => map.index.get(keyOf(stacks))!;
/** The angle round the flower's ellipse (its parametric angle, as the pair rule gives it), in degrees. */
const angleOf = (map: PuzzleMap, stacks: readonly Stack[]) => {
  const p = map.positions[at(map, stacks)];
  const radius = stacks.some((stack) => stack.length === 3) ? OUTER : INNER;
  return Math.round(((Math.atan2(p.y / radius.y, p.x / radius.x) * 180) / Math.PI + 360) % 360);
};

function along(start: Spots, moves: Move[]): Spots[] {
  const out = [start];
  for (const move of moves) out.push(applyMove(out[out.length - 1], move));
  return out;
}

describe('the flower', () => {
  const map = mapFor(4);

  it('has every arrangement and move: 13 and 15 for 3 blocks, 3 and 2 for 2', () => {
    expect(map.states).toHaveLength(13);
    expect(map.edges).toHaveLength(15);
    expect(mapFor(1).states).toHaveLength(3);
    expect(mapFor(1).edges).toHaveLength(2);
  });

  it('puts everything on the ground in the middle', () => {
    expect(map.positions[map.ground]).toEqual({ x: 0, y: 0 });
  });

  it('on level 4, puts green on blue at 0° with the finish outside it, the Sussman start at 180° and red on green (where level 4 starts) at 240°', () => {
    expect(angleOf(map, [['B', 'G'], ['R']])).toBe(0);
    expect(angleOf(map, [['B', 'G', 'R']])).toBe(0);
    expect(map.positions[map.finish].x).toBeGreaterThan(map.positions[at(map, [['B', 'G'], ['R']])].x);
    expect(angleOf(map, SUSSMAN)).toBe(180);
    expect(angleOf(map, levelById(4).start)).toBe(240);
    expect(angleOf(map, [['G', 'R'], ['B']])).toBe(240);
  });

  it('follows the pair rule', () => {
    const angles = pairAngles([['B', 'G', 'R']], ['R', 'G', 'B']);
    expect(Object.fromEntries(angles)).toEqual({ 'G/B': 0, 'G/R': 60, 'B/G': 120, 'B/R': 180, 'R/G': 240, 'R/B': 300 });
  });

  it('stands every tower straight outside the pair it grows from', () => {
    for (const mapId of [2, 3, 4]) {
      const m = mapFor(mapId);
      m.states.forEach((state, index) => {
        if (state.length !== 1) return;
        const tower = state[0];
        const pair: Stack[] = [[tower[0], tower[1]], [tower[2]]];
        expect(angleOf(m, state)).toBe(angleOf(m, pair));
        const p = m.positions[index];
        const q = m.positions[at(m, pair)];
        expect(Math.hypot(p.x, p.y)).toBeGreaterThan(Math.hypot(q.x, q.y));
      });
    }
  });

  it('turns with the picture on level 3, so its finish is at the right too', () => {
    const m = mapFor(3);
    expect(angleOf(m, [['R', 'G', 'B']])).toBe(0);
  });

  it('puts the 2-block picture at 0° and the other pair at 180°', () => {
    const m = mapFor(1);
    expect(angleOf(m, [['B', 'R']])).toBe(0);
    expect(angleOf(m, [['R', 'B']])).toBe(180);
  });

  it('never overlaps two pictures', () => {
    for (const id of [1, 2, 3, 4]) {
      const m = mapFor(id);
      m.positions.forEach((a, i) => m.positions.forEach((b, j) => i < j && expect(picturesOverlap(m, a, b)).toBe(false)));
    }
  });

  it('carries each arrangement\'s ✓ count', () => {
    expect(map.ticks[map.start]).toBe(2);
    expect(map.ticks[at(map, SUSSMAN)]).toBe(0);
    expect(map.ticks[map.finish]).toBe(3);
    expect(map.ticks[at(map, [['G', 'R'], ['B']])]).toBe(2);
  });
});

describe('the path', () => {
  const four = { ...levelById(4), start: SUSSMAN };
  const map = mapFor(4);
  // The mock's sample route: blue to the ground, red onto green, red to the ground, green onto blue, red onto green.
  const route: Move[] = [
    { block: 'B', from: 0, to: 2 },
    { block: 'R', from: 0, to: 1 },
    { block: 'R', from: 1, to: 0 },
    { block: 'G', from: 1, to: 2 },
    { block: 'R', from: 0, to: 2 },
  ];

  it('makes the mock\'s 5-move route one loop, between all on the ground and red on green, naming red', () => {
    const path = mapPath(map, four.picture, along(four.start, route));
    expect(path.legs).toHaveLength(5);
    expect(path.legs.map((leg) => leg.loop)).toEqual([null, 'out', 'back', null, null]);
    expect(path.loops).toEqual([{ near: map.ground, far: at(map, [['G', 'R'], ['B']]), block: 'R', soClose: true }]);
    expect(path.states[path.states.length - 1]).toBe(map.finish);
  });

  it('draws a shortest win with no loops', () => {
    const path = mapPath(map, four.picture, along(four.start, [route[0], route[3], route[4]]));
    expect(path.loops).toHaveLength(0);
    expect(path.legs.every((leg) => leg.loop === null && leg.repeat === 0)).toBe(true);
  });

  it('draws other legs walked twice side by side', () => {
    // Blue down, blue back, and down again: one loop, then the same leg a second time.
    const moves: Move[] = [
      { block: 'B', from: 0, to: 2 },
      { block: 'B', from: 2, to: 0 },
      { block: 'B', from: 0, to: 2 },
    ];
    const path = mapPath(map, four.picture, along(four.start, moves));
    expect(path.legs.map((leg) => [leg.loop, leg.repeat])).toEqual([
      ['out', 0],
      ['back', 0],
      [null, 0],
    ]);
    expect(path.loops[0].soClose).toBe(false);
    // Round a triangle (ground, red on green, red on blue, ground) and along its first leg again: a repeat, not a loop.
    const longer: Move[] = [
      { block: 'B', from: 0, to: 2 },
      { block: 'R', from: 0, to: 1 },
      { block: 'R', from: 1, to: 2 },
      { block: 'R', from: 2, to: 0 },
      { block: 'R', from: 0, to: 1 },
    ];
    const walk = mapPath(map, four.picture, along(four.start, longer));
    expect(walk.loops).toHaveLength(0);
    expect(walk.legs.map((leg) => leg.repeat)).toEqual([0, 0, 0, 0, 1]);
  });
});

describe('the rings, for 4 blocks', () => {
  const map = mapFor(5);

  it('has 73 arrangements in rings of 1, 12, 36 and 24, and 120 moves', () => {
    expect(map.states).toHaveLength(73);
    expect(map.edges).toHaveLength(120);
    const counts = [0, 1, 2, 3].map((ring) => map.rings.filter((r) => r === ring).length);
    expect(counts).toEqual([1, 12, 36, 24]);
  });

  it('puts the finish at the right', () => {
    const p = map.positions[map.finish];
    expect(p.y).toBeCloseTo(0, 6);
    expect(p.x).toBeGreaterThan(0);
    const six = mapFor(6);
    expect(six.positions[six.finish].y).toBeCloseTo(0, 6);
  });

  it('is deterministic', () => {
    const level = levelById(5);
    // A fresh map, not the cached one: same picture, built again from a different start.
    const again = puzzleMap(level.blocks, [['R'], ['G'], ['B'], ['P']], level.picture);
    expect(again.positions).toEqual(map.positions);
  });

  it('never overlaps two pictures, even if every arrangement were drawn as one', () => {
    for (const m of [map, mapFor(6)]) {
      m.positions.forEach((a, i) => m.positions.forEach((b, j) => i < j && expect(picturesOverlap(m, a, b), `${m.keys[i]} ${m.keys[j]}`).toBe(false)));
    }
  });
});
