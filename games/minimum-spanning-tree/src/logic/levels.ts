/**
 * The four lagoons. Levels are data: islands (with Harbour, Hoppy's home),
 * ropes with their prices in shells, and the order Captain Otter brings them.
 * Within a level every price is different, so there is exactly one cheapest
 * way to join every island.
 *
 * Positions are in the scene's 1200 × 590 space: an island's centre and its
 * radii. Each rope has a spot where the raft waits while it is on offer, in
 * open water beside the rope or one of its islands (tests check it covers no
 * island, price tag or label).
 */

export type IslandId = string;

export type Kind =
  | 'harbour'
  | 'pine'
  | 'carrot'
  | 'flower'
  | 'mushroom'
  | 'lighthouse'
  | 'apple'
  | 'windmill'
  | 'strawberry'
  | 'palm'
  | 'gull';

export type Flag = 'orange' | 'green' | 'purple' | 'pink' | 'blue' | 'teal' | 'gold';

export interface Island {
  readonly id: IslandId;
  readonly kind: Kind;
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  readonly flag: Flag;
  /** The bunny's fur and its outline. */
  readonly fur: readonly [string, string];
  /** Where the name label sits; by default above islands in the top half, below the rest. */
  readonly label?: 'above' | 'below';
  /** Moves the label sideways, where a price tag is close on one side. */
  readonly labelDx?: number;
}

export interface Rope {
  readonly a: IslandId;
  readonly b: IslandId;
  readonly price: number;
}

/** Indexes into the level's ropes, or one of the two price orders. */
export type Order = 'cheapest-first' | 'most-expensive-first' | readonly number[];

export interface Level {
  readonly id: number;
  readonly bonus: boolean;
  readonly home: IslandId;
  readonly islands: readonly Island[];
  readonly ropes: readonly Rope[];
  readonly order: Order;
  /** Where the raft waits while each rope is on offer, one spot per rope (by rope index). */
  readonly raft: readonly (readonly [number, number])[];
  /** Where Captain Otter waits at the end, at the front of the lagoon. */
  readonly raftHome: readonly [number, number];
}

export type Choice = 'build' | 'pass';

/** Fur colours: Hoppy is always white. */
const FUR = {
  white: ['#FFFFFF', '#C9B9A6'],
  tan: ['#E8C9A2', '#B08A5E'],
  grey: ['#DCD8E8', '#9C97B3'],
  peach: ['#F7DCC6', '#C99B7A'],
  brown: ['#D9B48E', '#A07A55'],
  snow: ['#F4F4F6', '#B5B5C0'],
} as const;

function island(
  id: IslandId,
  kind: Kind,
  x: number,
  y: number,
  rx: number,
  ry: number,
  flag: Flag,
  fur: readonly [string, string],
  label?: 'above' | 'below',
  labelDx?: number,
): Island {
  const base: Island = label ? { id, kind, x, y, rx, ry, flag, fur, label } : { id, kind, x, y, rx, ry, flag, fur };
  return labelDx ? { ...base, labelDx } : base;
}

function rope(a: IslandId, b: IslandId, price: number): Rope {
  return { a, b, price };
}

/** The index of the rope between two islands, for writing orders and raft spots by name. */
export function ropeIndex(ropes: readonly Rope[], a: IslandId, b: IslandId): number {
  const i = ropes.findIndex((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  if (i < 0) throw new Error(`No rope ${a}–${b}`);
  return i;
}

/** Writes per-rope data by rope name ("harbour-pine") so the level reads like the brief. */
function byRope<T>(ropes: readonly Rope[], table: Readonly<Record<string, T>>): T[] {
  const out: T[] = new Array(ropes.length);
  for (const [name, value] of Object.entries(table)) {
    const [a, b] = name.split('-');
    out[ropeIndex(ropes, a, b)] = value;
  }
  if (out.some((v) => v === undefined)) throw new Error('Every rope needs an entry');
  return out;
}

function orderOf(ropes: readonly Rope[], names: readonly string[]): number[] {
  return names.map((name) => {
    const [a, b] = name.split('-');
    return ropeIndex(ropes, a, b);
  });
}

// ------------------------------------------------------------------ level 1 · Harbour Bay

const ROPES_1 = [rope('harbour', 'pine', 2), rope('pine', 'carrot', 3), rope('harbour', 'carrot', 4), rope('carrot', 'flower', 5), rope('pine', 'flower', 6)];

const LEVEL_1: Level = {
  id: 1,
  bonus: false,
  home: 'harbour',
  islands: [
    island('harbour', 'harbour', 170, 455, 76, 40, 'orange', FUR.white),
    island('pine', 'pine', 250, 245, 72, 38, 'green', FUR.tan),
    island('carrot', 'carrot', 520, 455, 72, 38, 'purple', FUR.grey),
    island('flower', 'flower', 610, 250, 72, 38, 'pink', FUR.peach),
  ],
  ropes: ROPES_1,
  order: 'cheapest-first',
  raft: byRope<readonly [number, number]>(ROPES_1, {
    'harbour-pine': [80, 362],
    'pine-carrot': [402, 320],
    'harbour-carrot': [346, 578],
    'carrot-flower': [700, 404],
    'pine-flower': [430, 176],
  }),
  raftHome: [430, 574],
};

// ------------------------------------------------------------------ level 2 · Lighthouse Rock (the mock's level)

const ROPES_2 = [
  rope('harbour', 'pine', 3),
  rope('harbour', 'carrot', 4),
  rope('pine', 'carrot', 6),
  rope('pine', 'flower', 7),
  rope('carrot', 'flower', 2),
  rope('carrot', 'mushroom', 8),
  rope('flower', 'mushroom', 5),
  rope('flower', 'lighthouse', 9),
  rope('mushroom', 'lighthouse', 10),
];

const LEVEL_2: Level = {
  id: 2,
  bonus: false,
  home: 'harbour',
  islands: [
    island('harbour', 'harbour', 140, 460, 76, 40, 'orange', FUR.white),
    island('pine', 'pine', 190, 270, 72, 38, 'green', FUR.tan),
    island('carrot', 'carrot', 360, 440, 72, 38, 'purple', FUR.grey),
    island('flower', 'flower', 445, 285, 72, 38, 'pink', FUR.peach),
    island('mushroom', 'mushroom', 620, 440, 72, 38, 'blue', FUR.brown),
    island('lighthouse', 'lighthouse', 700, 150, 52, 28, 'teal', FUR.snow),
  ],
  ropes: ROPES_2,
  order: orderOf(ROPES_2, [
    'flower-mushroom',
    'pine-carrot',
    'carrot-flower',
    'mushroom-lighthouse',
    'harbour-pine',
    'carrot-mushroom',
    'flower-lighthouse',
    'pine-flower',
    'harbour-carrot',
  ]),
  raft: byRope<readonly [number, number]>(ROPES_2, {
    'harbour-pine': [72, 372],
    'harbour-carrot': [262, 566],
    'pine-carrot': [72, 372],
    'pine-flower': [330, 236],
    'carrot-flower': [470, 552],
    'carrot-mushroom': [490, 572],
    'flower-mushroom': [582, 334],
    'flower-lighthouse': [535, 158],
    'mushroom-lighthouse': [750, 348],
  }),
  raftHome: [492, 574],
};

// ------------------------------------------------------------------ level 3 · Windmill Isle

const ROPES_3 = [
  rope('harbour', 'apple', 6),
  rope('harbour', 'strawberry', 2),
  rope('apple', 'windmill', 4),
  rope('apple', 'strawberry', 3),
  rope('windmill', 'strawberry', 8),
  rope('strawberry', 'palm', 10),
  rope('windmill', 'palm', 5),
  rope('windmill', 'gull', 11),
  rope('palm', 'gull', 9),
];

const LEVEL_3: Level = {
  id: 3,
  bonus: false,
  home: 'harbour',
  islands: [
    island('harbour', 'harbour', 150, 470, 76, 40, 'orange', FUR.white),
    island('apple', 'apple', 180, 270, 72, 38, 'gold', FUR.tan),
    island('windmill', 'windmill', 400, 185, 72, 38, 'purple', FUR.grey),
    island('strawberry', 'strawberry', 400, 440, 72, 38, 'pink', FUR.peach),
    island('palm', 'palm', 620, 330, 72, 38, 'green', FUR.brown, 'below'),
    island('gull', 'gull', 720, 140, 52, 28, 'teal', FUR.snow),
  ],
  ropes: ROPES_3,
  order: 'most-expensive-first',
  raft: byRope<readonly [number, number]>(ROPES_3, {
    'harbour-apple': [72, 386],
    'harbour-strawberry': [282, 576],
    'apple-windmill': [210, 144],
    'apple-strawberry': [470, 364],
    'windmill-strawberry': [490, 368],
    'strawberry-palm': [560, 516],
    'windmill-palm': [550, 148],
    'windmill-gull': [580, 128],
    'palm-gull': [752, 300],
  }),
  raftHome: [520, 574],
};

// ------------------------------------------------------------------ level 4 · The whole bay (bonus)

const ROPES_4 = [
  rope('harbour', 'pine', 3),
  rope('harbour', 'carrot', 4),
  rope('pine', 'apple', 6),
  rope('pine', 'carrot', 5),
  rope('apple', 'windmill', 8),
  rope('carrot', 'windmill', 2),
  rope('carrot', 'mushroom', 7),
  rope('windmill', 'mushroom', 9),
  rope('apple', 'lighthouse', 12),
  rope('windmill', 'lighthouse', 10),
  rope('mushroom', 'lighthouse', 11),
];

const LEVEL_4: Level = {
  id: 4,
  bonus: true,
  home: 'harbour',
  islands: [
    island('harbour', 'harbour', 130, 480, 72, 38, 'orange', FUR.white),
    island('pine', 'pine', 150, 270, 68, 36, 'green', FUR.tan),
    island('apple', 'apple', 330, 150, 68, 36, 'gold', FUR.peach),
    island('carrot', 'carrot', 340, 400, 68, 36, 'purple', FUR.grey),
    island('windmill', 'windmill', 530, 270, 68, 36, 'pink', FUR.brown, 'below', 10),
    island('mushroom', 'mushroom', 560, 480, 68, 36, 'blue', FUR.tan),
    island('lighthouse', 'lighthouse', 730, 140, 52, 28, 'teal', FUR.snow),
  ],
  ropes: ROPES_4,
  order: orderOf(ROPES_4, [
    'carrot-windmill',
    'apple-windmill',
    'harbour-pine',
    'mushroom-lighthouse',
    'pine-carrot',
    'windmill-mushroom',
    'windmill-lighthouse',
    'apple-lighthouse',
    'harbour-carrot',
    'carrot-mushroom',
    'pine-apple',
  ]),
  raft: byRope<readonly [number, number]>(ROPES_4, {
    'harbour-pine': [70, 348],
    'harbour-carrot': [250, 566],
    'pine-apple': [178, 144],
    'pine-carrot': [306, 308],
    'apple-windmill': [388, 276],
    'carrot-windmill': [406, 312],
    'carrot-mushroom': [446, 564],
    'windmill-mushroom': [672, 424],
    'apple-lighthouse': [558, 130],
    'windmill-lighthouse': [734, 292],
    'mushroom-lighthouse': [748, 420],
  }),
  raftHome: [440, 576],
};

export const LEVELS: readonly Level[] = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  const i = LEVELS.indexOf(level);
  return i >= 0 && i < LEVELS.length - 1 ? LEVELS[i + 1] : null;
}

export function islandOf(level: Level, id: IslandId): Island {
  const found = level.islands.find((i) => i.id === id);
  if (!found) throw new Error(`No island ${id}`);
  return found;
}

/** The order Captain Otter brings the ropes in, as rope indexes. */
export function offerOrder(level: Level): number[] {
  const all = level.ropes.map((_, i) => i);
  if (level.order === 'cheapest-first') return all.sort((x, y) => level.ropes[x].price - level.ropes[y].price);
  if (level.order === 'most-expensive-first') return all.sort((x, y) => level.ropes[y].price - level.ropes[x].price);
  return [...level.order];
}

/** Every rope, cheapest first: the map's list. */
export function byPrice(level: Level): number[] {
  return level.ropes.map((_, i) => i).sort((x, y) => level.ropes[x].price - level.ropes[y].price);
}

export function otherEnd(rope: Rope, id: IslandId): IslandId | null {
  return rope.a === id ? rope.b : rope.b === id ? rope.a : null;
}
