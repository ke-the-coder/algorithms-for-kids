import { describe, expect, test } from 'vitest';
import { crossing, pathEnd, pathStart, runHitsBox, runsOf, spotBox, wireEnd, wireStart } from '../src/logic/geometry';
import { evaluate, fits, inputIndex, lampNumber, ways } from '../src/logic/rules';
import type { Level } from '../src/logic/types';
import { L1, L2, L3, L4, L5, LEVELS, way } from './helpers';

const bits = (w: readonly boolean[]) => w.map((v) => (v ? '1' : '0')).join('');

describe('the level data', () => {
  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: spots take wires from inputs or lower spots', (_, level) => {
    const seen = new Set(level.inputs.map((i) => i.id));
    for (const spot of level.spots) {
      for (const from of spot.from) expect(seen.has(from), `${spot.id} ← ${from}`).toBe(true);
      expect(spot.from.length).toBe(spot.shape === 'square' ? 2 : 1);
      seen.add(spot.id);
    }
    for (const lamp of level.lamps) expect(level.spots.some((s) => s.id === lamp.from)).toBe(true);
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: the toolbox fits the spots', (_, level) => {
    for (const piece of level.pieces) expect(level.spots.some((s) => fits(s, piece)), piece).toBe(true);
    for (const spot of level.spots.filter((s) => s.shape === 'square')) expect(level.pieces.some((p) => fits(spot, p))).toBe(true);
    expect(level.pieces.includes('NOT')).toBe(level.spots.some((s) => s.shape === 'round'));
    for (const id of level.hintOrder) expect(level.spots.some((s) => s.id === id)).toBe(true);
    expect([...level.hintOrder].sort()).toEqual(level.spots.map((s) => s.id).sort());
    expect(level.wish.length).toBe(2 ** level.inputs.length);
    for (const w of level.wish) expect(w.length).toBe(level.lamps.length);
  });

  test('the toolboxes', () => {
    expect(LEVELS.map((l) => l.pieces.join(' '))).toEqual(['AND OR', 'AND OR', 'AND OR NOT', 'AND OR NOT', 'AND OR XOR']);
  });
});

describe('the wiring', () => {
  const check = (level: Level) => {
    // Every spot input and every lamp has exactly one wire, starting and ending where it should.
    for (const spot of level.spots) {
      for (const from of spot.from) expect(level.wires.filter((w) => w.to === spot.id && w.from === from), `${from} → ${spot.id}`).toHaveLength(1);
    }
    for (const lamp of level.lamps) expect(level.wires.filter((w) => w.to === lamp.id && w.from === lamp.from)).toHaveLength(1);
    for (const wire of level.wires) {
      expect(pathStart(wire.path), `${wire.from} → ${wire.to} starts`).toEqual(wireStart(level, wire));
      expect(pathEnd(wire.path), `${wire.from} → ${wire.to} ends`).toEqual(wireEnd(level, wire));
      for (const run of runsOf(wire.path)) expect(run.slanted, wire.path).toBe(false);
      expect(runsOf(wire.path).some((r) => r.hop)).toBe(!!wire.hop);
    }
  };

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: every wire goes where it should, with square corners', (_, level) => check(level));

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: no wire passes under a spot it does not feed', (_, level) => {
    for (const wire of level.wires) {
      for (const spot of level.spots) {
        if (spot.id === wire.from || spot.id === wire.to) continue;
        for (const run of runsOf(wire.path)) expect(runHitsBox(run, spotBox(spot, 6)), `${wire.from} → ${wire.to} under ${spot.id}`).toBe(false);
      }
    }
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: no spots overlap', (_, level) => {
    level.spots.forEach((a, i) =>
      level.spots.slice(i + 1).forEach((b) => {
        const [l1, t1, r1, b1] = spotBox(a, 4);
        const [l2, t2, r2, b2] = spotBox(b, 4);
        expect(r1 <= l2 || r2 <= l1 || b1 <= t2 || b2 <= t1, `${a.id} and ${b.id}`).toBe(true);
      }),
    );
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: wires only cross at a hop, and there is at most one', (_, level) => {
    const hops = level.wires.flatMap((w) => runsOf(w.path).filter((r) => r.hop).map((r) => ({ wire: w, run: r })));
    expect(hops.length).toBeLessThanOrEqual(1);
    for (const a of level.wires) {
      for (const b of level.wires) {
        if (a.from === b.from) continue;
        for (const ra of runsOf(a.path).filter((r) => !r.hop)) {
          for (const rb of runsOf(b.path).filter((r) => !r.hop)) expect(crossing(ra, rb), `${a.from}→${a.to} × ${b.from}→${b.to}`).toBeNull();
        }
      }
    }
    // The hop bridges a wire that really is there.
    for (const { wire, run } of hops) {
      const bridged = level.wires.some((other) => other.from !== wire.from && runsOf(other.path).some((r) => !r.hop && crossing(run, r)));
      expect(bridged).toBe(true);
    }
  });

  test.each(LEVELS.map((l) => [l.id, l] as const))('level %i: branch dots sit on both branches', (_, level) => {
    for (const join of level.joins) {
      const through = level.wires.filter(
        (w) => w.from === join.from && runsOf(w.path).some((r) => !r.hop && runHitsBox(r, [join.x - 1, join.y - 1, join.x + 1, join.y + 1])),
      );
      expect(through.length).toBe(2);
    }
  });

  test('level 4 is the mock’s board, with one hop', () => {
    expect(L4.spots.map((s) => [s.id, s.shape, s.x, s.y])).toEqual([
      ['s1', 'square', 395, 486],
      ['s2', 'square', 615, 486],
      ['s3', 'round', 615, 408],
      ['s4', 'square', 505, 318],
    ]);
    expect(L4.wires.filter((w) => w.hop)).toHaveLength(1);
  });
});

describe('the ways', () => {
  test('4, 8, 4, 4 and 4 of them, each one flip from the next', () => {
    expect(LEVELS.map((l) => ways(l).length)).toEqual([4, 8, 4, 4, 4]);
    for (const level of LEVELS) {
      const all = ways(level);
      expect(new Set(all.map(bits)).size).toBe(all.length);
      for (let i = 1; i < all.length; i += 1) expect(all[i].filter((v, k) => v !== all[i - 1][k])).toHaveLength(1);
    }
  });

  test('in card order', () => {
    expect(ways(L1).map(bits)).toEqual(['00', '10', '11', '01']);
    expect(ways(L2).map(bits)).toEqual(['000', '100', '110', '010', '011', '111', '101', '001']);
  });

  test('the happy ways', () => {
    expect(bits(ways(L1)[L1.happyWay])).toBe('11');
    expect(bits(ways(L2)[L2.happyWay])).toBe('111');
    expect(bits(ways(L3)[L3.happyWay])).toBe('01');
    expect(bits(ways(L4)[L4.happyWay])).toBe('11');
    expect(bits(ways(L5)[L5.happyWay])).toBe('11');
  });
});

describe('the wishes match the stories', () => {
  const on = (level: Level, i: number) => level.wish[i][0];
  const at = (level: Level, w: readonly boolean[], id: string) => w[inputIndex(level, id)];

  test('level 1: dark and Grandpa', () => {
    ways(L1).forEach((w, i) => expect(on(L1, i)).toBe(at(L1, w, 'dark') && at(L1, w, 'mat')));
  });
  test('level 2: any door', () => {
    ways(L2).forEach((w, i) => expect(on(L2, i)).toBe(w.some(Boolean)));
  });
  test('level 3: big light off and Peanut in', () => {
    ways(L3).forEach((w, i) => expect(on(L3, i)).toBe(!at(L3, w, 'big') && at(L3, w, 'cot')));
  });
  test('level 4: just one switch', () => {
    ways(L4).forEach((w, i) => expect(on(L4, i)).toBe(w[0] !== w[1]));
  });
  test('level 5: the lamps count the cheese', () => {
    ways(L5).forEach((w, i) => expect(lampNumber(L5, L5.wish[i])).toBe(w.filter(Boolean).length));
    expect(L5.lamps.map((l) => l.worth)).toEqual([2, 1]);
  });
});

describe('evaluating a board', () => {
  test('an empty square spot passes nothing on; an empty round spot passes its wire through', () => {
    const p = evaluate(L4, { s1: 'OR', s2: null, s3: null, s4: 'AND' }, way('10'));
    expect(p.at.s1).toBe(true);
    expect(p.at.s2).toBeNull();
    expect(p.at.s3).toBeNull();
    expect(p.at.s4).toBeNull();
    expect(p.lamps).toEqual([null]);
    const q = evaluate(L3, { r1: null, r2: 'NOT', s1: 'AND' }, way('10'));
    expect(q.at.r1).toBe(true);
    expect(q.at.r2).toBe(true);
    expect(q.lamps).toEqual([true]);
  });

  test('XOR is on when just one wire is on', () => {
    expect(ways(L5).map((w) => evaluate(L5, { s1: 'AND', s2: 'XOR' }, w).lamps.map(Number).join(''))).toEqual(['00', '01', '10', '01']);
  });
});
