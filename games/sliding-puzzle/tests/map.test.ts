import { describe, expect, it } from 'vitest';
import { LEVELS, type FriendId, type Level } from '../src/logic/levels';
import { buildMap, type PuzzleMap } from '../src/logic/map';
import { applySlide, boardsAlong, slidesAlong, startBoard, type Slide } from '../src/logic/rules';
import { bestRoute, owlSearch } from '../src/logic/solver';

const byId = (id: Level['id']) => LEVELS.find((level) => level.id === id)!;
const num = (level: Level, id: FriendId) => level.friends.indexOf(id) + 1;

function check(map: PuzzleMap) {
  const byKey = new Map(map.nodes.map((node) => [node.key, node]));
  for (const line of map.lines) expect(Math.abs(byKey.get(line.from)!.column - byKey.get(line.to)!.column)).toBe(1);
  for (const leg of [...map.mine, ...map.best]) expect(Math.abs(byKey.get(leg.from)!.column - byKey.get(leg.to)!.column)).toBe(1);
  const places = new Set(map.nodes.map((node) => `${node.column}:${node.row}`));
  expect(places.size).toBe(map.nodes.length);
  expect(map.nodes.filter((node) => node.start)).toHaveLength(1);
  expect(map.nodes.filter((node) => node.photo)).toHaveLength(1);
  expect(map.nodes.find((node) => node.photo)!.column).toBe(0);
}

/** Level 3: Duck down, Duck up, then the quickest from there. */
function longWay(): Slide[] {
  const level = byId('makeway');
  const first = slidesAlong(level, [3, 3]);
  const back = boardsAlong(startBoard(level), first);
  return [...first, ...bestRoute(level, back[back.length - 1])];
}

describe('the map', () => {
  it('2×2 draws all 12 ways as pictures', () => {
    const level = byId('three');
    const map = buildMap(level, bestRoute(level));
    check(map);
    expect(map.kind).toBe('pics');
    expect(map.nodes).toHaveLength(12);
    expect(map.identical).toBe(true);
    expect(map.looks).toEqual({ footprints: 5, notInPlace: 5, none: 8 });
  });

  it('level 3 after Duck down, Duck up and the quickest draws 58 ways, the green route being the hint’s route', () => {
    const level = byId('makeway');
    const route = longWay();
    expect(route).toHaveLength(8);
    const map = buildMap(level, route);
    check(map);
    expect(map.kind).toBe('some');
    expect(map.nodes).toHaveLength(58);
    expect(map.total).toBe(360);
    expect(map.best.map((leg) => leg.slide.friend)).toEqual(bestRoute(level).map((s) => s.friend));
    expect(map.identical).toBe(false);
    expect(map.sentence).toEqual({ footprints: 4, used: 8, quickest: 6 });
    expect(map.looks).toEqual({ footprints: 8, notInPlace: 10, none: 33 });
    expect(map.nodes.filter((node) => node.looked)).toHaveLength(8);
    // Duck down and back up is the same position twice: no shared slide with the green until the last six.
    expect(map.mine.filter((leg) => leg.shared)).toHaveLength(6);
  });

  it('is laid out the same way every time', () => {
    const level = byId('makeway');
    expect(JSON.stringify(buildMap(level, longWay()))).toBe(JSON.stringify(buildMap(level, longWay())));
  });

  it('every level’s map holds its lines between neighbouring columns, with no two ways on top of each other', () => {
    for (const level of LEVELS) check(buildMap(level, bestRoute(level)));
  });

  it('level 5 draws exactly Owl’s 20 looks, after the hint’s route or after Pig right and the quickest', () => {
    const level = byId('class');
    const a = buildMap(level, bestRoute(level));
    check(a);
    expect(a.kind).toBe('big');
    expect(a.nodes).toHaveLength(20);
    expect(a.total).toBe(181440);
    const pig = slidesAlong(level, [num(level, 'pig')]);
    const after = applySlide(startBoard(level), pig[0]);
    const b = buildMap(level, [...pig, ...bestRoute(level, after)]);
    check(b);
    expect(b.nodes).toHaveLength(20);
    expect(b.nodes.every((node) => node.looked)).toBe(true);
    expect(owlSearch(level).looked.size).toBe(20);
  });
});
