import { describe, expect, test } from 'vitest';
import { decide, flagChanges, mistakeOf, replay } from '../src/logic/play';
import { L1, L2, L3, choicesOf, full, path, ropeName } from './helpers';

describe('replaying the choices', () => {
  test('the start of level 2: the first offer, everything still on the raft', () => {
    const p = replay(L2, []);
    expect(ropeName(L2, p.offer as number)).toBe('F–M 5');
    expect(p.coming).toHaveLength(9);
    expect(p.later).toHaveLength(8);
    expect(p.spent).toBe(0);
    expect(p.joined).toBe(false);
  });

  test("the mock's tab 2: four bridges, 19 shells, Pine–Flower on offer and only Harbour–Carrot after it", () => {
    const p = replay(L2, choicesOf('build, no, build, no, build, no, build'));
    expect(p.built.map((i) => ropeName(L2, i))).toEqual(['F–M 5', 'C–F 2', 'H–P 3', 'F–L 9']);
    expect(p.spent).toBe(19);
    expect(ropeName(L2, p.offer as number)).toBe('P–F 7');
    expect(p.later.map((i) => ropeName(L2, i))).toEqual(['H–C 4']);
    expect(p.groups.same('pine', 'flower')).toBe(false);
  });

  test('as soon as every island is joined, the level ends and the rest never came', () => {
    const p = replay(L1, choicesOf('build, build, no, build'));
    expect(p.joined).toBe(true);
    expect(p.offer).toBeNull();
    expect(p.coming).toEqual([]);
    expect(() => replay(L1, choicesOf('build, build, no, build, build'))).toThrow();
  });
});

describe('mistakes', () => {
  test("the mock's tab 3 stops on a loop at Carrot–Mushroom, with the way Carrot → Flower → Mushroom", () => {
    const choices = choicesOf('build, no, build, no, build, build');
    const m = mistakeOf(L2, choices);
    expect(m?.kind).toBe('loop');
    if (m?.kind === 'loop') {
      expect(ropeName(L2, m.rope)).toBe('C–M 8');
      expect(path(m.path.islands)).toBe('Carrot → Flower → Mushroom');
      expect(m.path.ropes.map((i) => ropeName(L2, i))).toEqual(['C–F 2', 'F–M 5']);
    }
  });

  test("the mock's tab 4 cuts off Lighthouse Rock at Flower–Lighthouse", () => {
    const m = mistakeOf(L2, choicesOf('build, no, build, no, build, no, no'));
    expect(m).toEqual({ kind: 'strand', rope: 7, islands: ['lighthouse'] });
  });

  test('on level 3, no, no, build, no, no, no cuts off Palm and Gull Rock together at Windmill–Palm', () => {
    const m = mistakeOf(L3, choicesOf('no, no, build, no, no, no'));
    expect(m?.kind).toBe('strand');
    if (m?.kind === 'strand') {
      expect(ropeName(L3, m.rope, true)).toBe('Windmill–Palm 5');
      expect(m.islands.map(full)).toEqual(['Palm', 'Gull Rock']);
    }
  });

  test('level 1: Harbour–Carrot is the first loop on offer', () => {
    expect(mistakeOf(L1, choicesOf('build, build, build'))?.kind).toBe('loop');
    expect(mistakeOf(L1, choicesOf('build, build, no'))).toBeNull();
  });

  test('a good choice is not a mistake', () => {
    expect(mistakeOf(L2, [])).toBeNull();
    expect(mistakeOf(L2, choicesOf('build, no, build'))).toBeNull();
  });

  test('Take it back restores the exact position before', () => {
    const before = choicesOf('build, no, build, no, build');
    const d = decide(L2, before, 'build');
    expect(d.mistake?.kind).toBe('loop');
    const back = replay(L2, d.position.choices.slice(0, -1));
    const was = replay(L2, before);
    expect(back.built).toEqual(was.built);
    expect(back.spent).toBe(was.spent);
    expect(back.offer).toBe(was.offer);
    expect(back.groups.colours()).toEqual(was.groups.colours());
  });

  test('Keep it carries on with the shells spent', () => {
    const kept = replay(L2, choicesOf('build, no, build, no, build, build'));
    expect(kept.spent).toBe(5 + 2 + 3 + 8);
    expect(kept.loops.map((i) => ropeName(L2, i))).toEqual(['C–M 8']);
    expect(ropeName(L2, kept.offer as number)).toBe('F–L 9');
    // The game goes on from there: the loop stays, coral, and its shells stay spent.
    const after = replay(L2, [...kept.choices, 'build']);
    expect(after.spent).toBe(kept.spent + 9);
    expect(after.loops).toEqual(kept.loops);
  });
});

describe('the flags flip outwards along the bridges', () => {
  test('Harbour–Carrot on level 2 flips Harbour, then Pine', () => {
    const before = replay(L2, choicesOf('build, no, build, no, build, no, build, no'));
    const d = decide(L2, before.choices, 'build');
    expect(d.flips).toEqual(['harbour', 'pine']);
    expect(flagChanges(before, d.position, before.offer as number)).toEqual(['harbour', 'pine']);
  });

  test('a loop flips nothing, and neither does a no thanks', () => {
    expect(decide(L2, choicesOf('build, no, build, no, build'), 'build').flips).toEqual([]);
    expect(decide(L2, [], 'pass').flips).toEqual([]);
  });
});
