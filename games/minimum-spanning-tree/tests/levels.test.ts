import { describe, expect, test } from 'vitest';
import { ISLAND_NAMES } from '../src/i18n';
import { Groups } from '../src/logic/groups';
import {
  cropBox,
  islandShapes,
  labelShapes,
  labelSpot,
  labelWidth,
  overlaps,
  raftShapes,
  ropeCurves,
  tagShapes,
  type Shape,
} from '../src/logic/layout';
import { LEVELS, islandOf, offerOrder, type Island, type Level } from '../src/logic/levels';
import { ALL } from './helpers';

/** The widest an island's name label gets, in either language. */
const widest = (id: string) => Math.max(labelWidth(ISLAND_NAMES.en[id], false), labelWidth(ISLAND_NAMES.zh[id], true));
const labelOf = (island: Island) => labelShapes(island, widest(island.id));

type P = readonly [number, number];
function cross(a: P, b: P, c: P, d: P): boolean {
  const o = (p: P, q: P, r: P) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

/** How close a segment comes to an island's centre, measured in the island's radii plus a margin (1 = touching). */
function clearance(island: Island, a: P, b: P, margin: number): number {
  const sx = island.rx + margin;
  const sy = island.ry + margin;
  const A: P = [(a[0] - island.x) / sx, (a[1] - island.y) / sy];
  const B: P = [(b[0] - island.x) / sx, (b[1] - island.y) / sy];
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const t = Math.max(0, Math.min(1, -(A[0] * dx + A[1] * dy) / (dx * dx + dy * dy)));
  return Math.hypot(A[0] + dx * t, A[1] + dy * t);
}

describe('the level data', () => {
  test.each(ALL)('level $id: prices all different, and the ropes join every island', (level) => {
    const prices = level.ropes.map((r) => r.price);
    expect(new Set(prices).size).toBe(prices.length);
    const groups = new Groups(level);
    for (const r of level.ropes) groups.union(r.a, r.b);
    expect(groups.everyoneJoined()).toBe(true);
    expect(level.islands.some((i) => i.id === level.home)).toBe(true);
  });

  test.each(ALL)('level $id: the order uses each rope once', (level) => {
    expect([...offerOrder(level)].sort((x, y) => x - y)).toEqual(level.ropes.map((_, i) => i));
  });

  test('the orders are the brief’s', () => {
    expect(LEVELS.map((l) => l.order === 'cheapest-first' || l.order === 'most-expensive-first' ? l.order : 'list')).toEqual([
      'cheapest-first',
      'list',
      'most-expensive-first',
      'list',
    ]);
  });

  test.each(ALL)('level $id: no two ropes cross', (level) => {
    level.ropes.forEach((r, i) => {
      level.ropes.forEach((s, j) => {
        if (j <= i || r.a === s.a || r.a === s.b || r.b === s.a || r.b === s.b) return;
        const A = islandOf(level, r.a);
        const B = islandOf(level, r.b);
        const C = islandOf(level, s.a);
        const D = islandOf(level, s.b);
        expect(cross([A.x, A.y], [B.x, B.y], [C.x, C.y], [D.x, D.y]), `${r.a}–${r.b} crosses ${s.a}–${s.b}`).toBe(false);
      });
    });
  });

  test.each(ALL)('level $id: no rope passes over another island', (level) => {
    for (const r of level.ropes) {
      const A = islandOf(level, r.a);
      const B = islandOf(level, r.b);
      for (const island of level.islands) {
        if (island.id === r.a || island.id === r.b) continue;
        expect(clearance(island, [A.x, A.y], [B.x, B.y], 12), `${r.a}–${r.b} passes over ${island.id}`).toBeGreaterThan(1);
      }
    }
  });

  test.each(ALL)('level $id: islands keep apart, with room for their labels', (level) => {
    level.islands.forEach((a, i) => {
      level.islands.forEach((b, j) => {
        if (j <= i) return;
        expect(overlaps(islandShapes(a), islandShapes(b)), `${a.id} and ${b.id}`).toBe(false);
      });
      for (const b of level.islands) {
        if (b === a) continue;
        expect(overlaps(labelOf(a), islandShapes(b)), `${a.id}'s label covers ${b.id}`).toBe(false);
        expect(overlaps(labelOf(a), labelOf(b)), `${a.id}'s label covers ${b.id}'s`).toBe(false);
      }
      level.ropes.forEach((r, j) => {
        expect(overlaps(labelOf(a), tagShapes(level, j, 1.08)), `${a.id}'s label covers ${r.a}–${r.b}'s tag`).toBe(false);
      });
      // Labels stay in the picture.
      const [x, y] = labelSpot(a);
      expect(x - widest(a.id) / 2).toBeGreaterThan(0);
      expect(y - 14).toBeGreaterThan(0);
      expect(y + 14).toBeLessThan(590);
    });
  });

  test.each(ALL)('level $id: the big tag on offer keeps clear of every label (a hint can label any island)', (level) => {
    level.ropes.forEach((r, j) => {
      for (const island of level.islands) {
        expect(overlaps(labelOf(island), tagShapes(level, j, 1.32)), `${island.id}'s label covers ${r.a}–${r.b}'s offer tag`).toBe(false);
      }
    });
  });

  test.each(ALL)('level $id: price tags sit on open water', (level) => {
    level.ropes.forEach((r, i) => {
      for (const island of level.islands) {
        expect(overlaps(tagShapes(level, i, 1), islandShapes(island)), `${r.a}–${r.b}'s tag on ${island.id}`).toBe(false);
      }
      level.ropes.forEach((_, j) => {
        if (j !== i) expect(overlaps(tagShapes(level, i, 1.32), tagShapes(level, j, 1.08)), `tags ${i} and ${j}`).toBe(false);
      });
    });
  });
});

describe('the raft', () => {
  const obstacles = (level: Level, offer: number | null): { what: string; shapes: Shape[] }[] => [
    ...level.islands.map((island) => ({ what: island.id, shapes: islandShapes(island) })),
    ...level.islands.map((island) => ({ what: `${island.id}'s label`, shapes: labelOf(island) })),
    ...level.ropes.map((r, j) => ({ what: `${r.a}–${r.b}'s tag`, shapes: tagShapes(level, j, j === offer ? 1.32 : 1.08) })),
  ];

  test.each(ALL)('level $id: each spot is open water, clear of every island, label and price tag', (level) => {
    expect(level.raft).toHaveLength(level.ropes.length);
    level.raft.forEach((spot, i) => {
      const raft = raftShapes(spot);
      for (const o of obstacles(level, i)) expect(overlaps(raft, o.shapes), `raft for ${level.ropes[i].a}–${level.ropes[i].b} covers ${o.what}`).toBe(false);
      // In the lagoon: not over the far shore, not off the edges.
      expect(spot[0] - 64).toBeGreaterThan(0);
      expect(spot[0] + 54).toBeLessThan(812);
      expect(spot[1]).toBeGreaterThan(120);
      expect(spot[1] + 8).toBeLessThan(592);
    });
  });

  test.each(ALL)('level $id: each spot is beside its rope or one of its islands', (level) => {
    const curves = ropeCurves(level);
    level.raft.forEach((spot, i) => {
      const g = curves[i];
      const r = level.ropes[i];
      const near = [g.mid, g.p0, g.p2, ...[r.a, r.b].map((id) => [islandOf(level, id).x, islandOf(level, id).y] as const)];
      const d = Math.min(...near.map((p) => Math.hypot(p[0] - spot[0], p[1] - spot[1])));
      expect(d, `raft for ${r.a}–${r.b} is ${Math.round(d)} away`).toBeLessThan(190);
    });
  });

  test.each(ALL)('level $id: the end spot is clear too', (level) => {
    for (const o of obstacles(level, null)) expect(overlaps(raftShapes(level.raftHome), o.shapes), `raft home covers ${o.what}`).toBe(false);
  });
});

describe('the crop for phones', () => {
  test.each(ALL)('level $id: holds every island, label and raft spot', (level) => {
    const box = cropBox(level, widest);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.w).toBeLessThanOrEqual(860);
    expect(box.y + box.h).toBeLessThanOrEqual(590);
    expect(box.w).toBeGreaterThan(500);
  });

  test("level 2's crop is close to the mock's", () => {
    const box = cropBox(LEVELS[1], widest);
    expect(Math.abs(box.x - 22)).toBeLessThan(30);
    expect(Math.abs(box.x + box.w - 808)).toBeLessThan(30);
  });
});
