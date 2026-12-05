/**
 * The five rooms of Mimi's house, as data. Positions are in the scene's
 * 1200 × 590 space: the room above the floor line (y = 254), the wiring board
 * below it (x 22 to 792, y 262 to 584).
 *
 * A wire from an input starts under its switch plate (y + 34) and comes down
 * the wall into the board. A square spot's wires come in at (x ∓ 22, y + 37)
 * and go out at (x, y − 37); a round spot's at (x, y + 25) and (x, y − 25).
 * A wire to a lamp ends where the lamp plugs in. See geometry.ts.
 */
import type { Level } from './types';

/** Reads a wish card written as in the brief: "0 0 1 0", or "00 01 10 01" for two lamps. */
export function wishes(text: string): boolean[][] {
  return text
    .trim()
    .split(/\s+/)
    .map((way) => [...way].map((ch) => ch === '1'));
}

/** Level 4's two bottom spots and their wires, shared with level 5: the right-hand wire hops over the left-hand one. */
const bottomPair = (a: string, aTop: number, b: string, bTop: number) =>
  [
    { from: a, to: 's1', path: `M165,${aTop}V552H373V523` },
    { from: a, to: 's2', path: `M165,${aTop}V552H593V523` },
    { from: b, to: 's2', path: `M745,${bTop}V570H637V523` },
    { from: b, to: 's1', path: `M745,${bTop}V570H417V561A9,9 0 0 1 417,543V523`, hop: true },
  ] as const;

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    room: 'porch',
    inputs: [
      { id: 'dark', badge: 'moon', x: 165, y: 112 },
      { id: 'mat', badge: 'mat', x: 745, y: 112 },
    ],
    spots: [{ id: 's1', shape: 'square', from: ['dark', 'mat'], x: 505, y: 430 }],
    lamps: [{ id: 'porch', from: 's1', x: 505, y: 138 }],
    wires: [
      { from: 'dark', to: 's1', path: 'M165,146V500H483V467' },
      { from: 'mat', to: 's1', path: 'M745,146V500H527V467' },
      { from: 's1', to: 'porch', path: 'M505,393V138' },
    ],
    joins: [],
    pieces: ['AND', 'OR'],
    wish: wishes('0 0 1 0'),
    hintOrder: ['s1'],
    happyWay: 2,
    tryPace: 0.9,
  },
  {
    id: 2,
    room: 'cupboard',
    inputs: [
      { id: 'left', badge: 'doorL', x: 165, y: 112 },
      { id: 'middle', badge: 'doorM', x: 420, y: 112 },
      { id: 'right', badge: 'doorR', x: 745, y: 112 },
    ],
    spots: [
      { id: 's1', shape: 'square', from: ['left', 'middle'], x: 310, y: 470 },
      { id: 's2', shape: 'square', from: ['s1', 'right'], x: 505, y: 330 },
    ],
    lamps: [{ id: 'cupboard', from: 's2', x: 505, y: 220 }],
    wires: [
      { from: 'left', to: 's1', path: 'M165,146V540H288V507' },
      // The middle door's wire has to cross the bottom spot's: it hops over it.
      { from: 'middle', to: 's1', path: 'M420,146V391A9,9 0 0 0 420,409V560H332V507', hop: true },
      { from: 's1', to: 's2', path: 'M310,433V400H483V367' },
      { from: 'right', to: 's2', path: 'M745,146V420H527V367' },
      { from: 's2', to: 'cupboard', path: 'M505,293V220' },
    ],
    joins: [],
    pieces: ['AND', 'OR'],
    wish: wishes('0 1 1 1 1 1 1 1'),
    hintOrder: ['s1', 's2'],
    happyWay: 5,
    tryPace: 0.6,
  },
  {
    id: 3,
    room: 'nursery',
    inputs: [
      { id: 'big', badge: 'bigLight', x: 165, y: 112 },
      { id: 'cot', badge: 'cot', x: 745, y: 112 },
    ],
    spots: [
      { id: 'r1', shape: 'round', from: ['big'], x: 300, y: 480 },
      { id: 'r2', shape: 'round', from: ['cot'], x: 710, y: 480 },
      { id: 's1', shape: 'square', from: ['r1', 'r2'], x: 505, y: 340 },
    ],
    lamps: [{ id: 'nightLight', from: 's1', x: 505, y: 176 }],
    wires: [
      { from: 'big', to: 'r1', path: 'M165,146V540H300V505' },
      { from: 'cot', to: 'r2', path: 'M745,146V540H710V505' },
      { from: 'r1', to: 's1', path: 'M300,455V410H483V377' },
      { from: 'r2', to: 's1', path: 'M710,455V410H527V377' },
      { from: 's1', to: 'nightLight', path: 'M505,303V176' },
    ],
    joins: [],
    pieces: ['AND', 'OR', 'NOT'],
    wish: wishes('0 0 0 1'),
    hintOrder: ['r1', 'r2', 's1'],
    happyWay: 3,
    tryPace: 0.9,
  },
  {
    id: 4,
    room: 'bedroom',
    inputs: [
      { id: 'door', badge: 'door', x: 165, y: 118 },
      { id: 'bed', badge: 'bed', x: 745, y: 100 },
    ],
    spots: [
      { id: 's1', shape: 'square', from: ['door', 'bed'], x: 395, y: 486 },
      { id: 's2', shape: 'square', from: ['door', 'bed'], x: 615, y: 486 },
      { id: 's3', shape: 'round', from: ['s2'], x: 615, y: 408 },
      { id: 's4', shape: 'square', from: ['s1', 's3'], x: 505, y: 318 },
    ],
    lamps: [{ id: 'desk', from: 's4', x: 695, y: 172 }],
    wires: [
      ...bottomPair('door', 152, 'bed', 134),
      { from: 's1', to: 's4', path: 'M395,449V368H483V355' },
      { from: 's2', to: 's3', path: 'M615,449V433' },
      { from: 's3', to: 's4', path: 'M615,383V368H527V355' },
      { from: 's4', to: 'desk', path: 'M505,281V270H695V172' },
    ],
    joins: [
      { from: 'door', x: 373, y: 552 },
      { from: 'bed', x: 637, y: 570 },
    ],
    pieces: ['AND', 'OR', 'NOT'],
    wish: wishes('0 1 0 1'),
    hintOrder: ['s1', 's2', 's3', 's4'],
    happyWay: 2,
    tryPace: 0.9,
  },
  {
    id: 5,
    room: 'kitchen',
    inputs: [
      { id: 'leftPlate', badge: 'plateL', x: 165, y: 112 },
      { id: 'rightPlate', badge: 'plateR', x: 745, y: 112 },
    ],
    spots: [
      { id: 's1', shape: 'square', from: ['leftPlate', 'rightPlate'], x: 395, y: 486 },
      { id: 's2', shape: 'square', from: ['leftPlate', 'rightPlate'], x: 615, y: 486 },
    ],
    lamps: [
      { id: 'twos', from: 's1', worth: 2, x: 395, y: 100 },
      { id: 'ones', from: 's2', worth: 1, x: 615, y: 100 },
    ],
    wires: [
      ...bottomPair('leftPlate', 146, 'rightPlate', 146),
      { from: 's1', to: 'twos', path: 'M395,449V100' },
      { from: 's2', to: 'ones', path: 'M615,449V100' },
    ],
    joins: [
      { from: 'leftPlate', x: 373, y: 552 },
      { from: 'rightPlate', x: 637, y: 570 },
    ],
    pieces: ['AND', 'OR', 'XOR'],
    wish: wishes('00 01 10 01'),
    hintOrder: ['s1', 's2'],
    happyWay: 2,
    tryPace: 0.9,
  },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}

export const LAST_LEVEL = LEVELS[LEVELS.length - 1].id;
