import { describe, expect, it } from 'vitest';
import { buildPuzzleMap } from '../src/logic/graph';
import { classicLevel as level } from '../src/logic/levels';
import type { Level } from '../src/logic/puzzle';
import { autoSlots, slotsFor } from '../src/ui/mapLayout';

const map = buildPuzzleMap(level);
const layout = slotsFor(level.id, map);
const ids = [...map.nodes.map((node) => node.key), ...map.deadEnds.map((deadEnd) => deadEnd.id)];

describe('the hand-tuned map positions', () => {
  it('place exactly the pictures the logic produces: none missing, none invented', () => {
    expect(Object.keys(layout.slots).sort()).toEqual([...ids].sort());
  });

  it('never put two pictures in the same cell', () => {
    const cells = Object.values(layout.slots).map((slot) => `${slot.col},${slot.row}`);
    expect(new Set(cells).size).toBe(cells.length);
  });

  it('keep every crossing between neighbouring cells, so no line runs through a picture', () => {
    const neighbours = (a: string, b: string) => {
      const from = layout.slots[a];
      const to = layout.slots[b];
      return Math.abs(from.col - to.col) + Math.abs(from.row - to.row) === 1;
    };
    for (const edge of map.edges) expect(neighbours(edge.a, edge.b), edge.id).toBe(true);
    for (const deadEnd of map.deadEnds) expect(neighbours(deadEnd.from, deadEnd.id), deadEnd.id).toBe(true);
  });

  it('run left to right from Start to Home', () => {
    const start = layout.slots[map.startKey];
    const home = layout.slots[map.goalKeys[0]];
    expect(start.col).toBeLessThan(home.col);
    expect(start.row).toBe(home.row);
    expect(layout.cols).toBe(7);
    expect(layout.rows).toBe(3);
  });
});

describe('the automatic arrangement', () => {
  it('gives every picture its own cell for a level nobody has tuned', () => {
    const variant: Level = { ...level, id: 'untuned', boatSeats: 3 };
    const variantMap = buildPuzzleMap(variant);
    const auto = slotsFor(variant.id, variantMap);
    const wanted = [...variantMap.nodes.map((node) => node.key), ...variantMap.deadEnds.map((deadEnd) => deadEnd.id)];
    expect(Object.keys(auto.slots).sort()).toEqual(wanted.sort());
    const cells = Object.values(auto.slots).map((slot) => `${slot.col},${slot.row}`);
    expect(new Set(cells).size).toBe(cells.length);
  });

  it('is what the classic level falls back to if its tuned positions ever stop matching', () => {
    const auto = autoSlots(map);
    expect(Object.keys(auto.slots)).toHaveLength(ids.length);
  });
});
