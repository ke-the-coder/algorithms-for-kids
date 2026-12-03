/**
 * The levels, as data. Each level has a few hand-made caves, used in turn;
 * each cave's mirror image (rows and columns swapped, which keeps the way in
 * and the treasure where they are) is a free extra cave.
 *
 * Every cave here is fair: from the way in, stepping only into rooms the
 * notebook calls sure safe, Pip can reach the treasure. The tests prove it
 * for every cave and its mirror. Most possible caves are not fair, so never
 * add one without that check.
 */
import { compareRooms, hasRoom, mirrorRoom, sameRoom, type Room } from './grid';

export interface Cave {
  readonly holes: readonly Room[];
  readonly rumbles: Room | null;
}

export interface Level {
  readonly id: number;
  readonly size: 3 | 4 | 5;
  readonly holes: 1 | 2;
  readonly rumbles: boolean;
  /** Level 1 only: the child crosses out the pictures that no longer fit. */
  readonly crossOutByHand: boolean;
  /** Used in turn, each also mirrored. */
  readonly caves: readonly Cave[];
}

const cave = (holes: Room[], rumbles: Room | null = null): Cave => ({ holes, rumbles });

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    size: 3,
    holes: 1,
    rumbles: false,
    crossOutByHand: true,
    caves: [cave([[1, 1]]), cave([[0, 2]]), cave([[1, 2]])],
  },
  {
    id: 2,
    size: 4,
    holes: 1,
    rumbles: true,
    crossOutByHand: false,
    caves: [cave([[1, 2]], [2, 0]), cave([[0, 3]], [3, 2]), cave([[2, 2]], [0, 3])],
  },
  {
    id: 3,
    size: 4,
    holes: 2,
    rumbles: true,
    crossOutByHand: false,
    caves: [
      cave(
        [
          [1, 2],
          [2, 0],
        ],
        [3, 1],
      ),
      cave(
        [
          [0, 2],
          [3, 1],
        ],
        [2, 0],
      ),
      cave(
        [
          [1, 3],
          [2, 1],
        ],
        [3, 0],
      ),
    ],
  },
  {
    id: 4,
    size: 5,
    holes: 2,
    rumbles: true,
    crossOutByHand: false,
    caves: [
      cave(
        [
          [0, 2],
          [3, 2],
        ],
        [2, 0],
      ),
      cave(
        [
          [2, 2],
          [1, 4],
        ],
        [4, 1],
      ),
      cave(
        [
          [1, 3],
          [3, 0],
        ],
        [3, 3],
      ),
    ],
  },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}

export function mirrorCave(original: Cave): Cave {
  return {
    holes: original.holes.map(mirrorRoom).sort(compareRooms),
    rumbles: original.rumbles ? mirrorRoom(original.rumbles) : null,
  };
}

export function sameCave(a: Cave, b: Cave): boolean {
  if (a.holes.length !== b.holes.length) return false;
  if (!a.holes.every((room) => hasRoom(b.holes, room))) return false;
  if (!a.rumbles || !b.rumbles) return a.rumbles === b.rumbles;
  return sameRoom(a.rumbles, b.rumbles);
}

/**
 * The caves a level plays, in turn: the hand-made ones, then their mirror
 * images, leaving out a mirror that is the same as a cave already in the list
 * (level 1's hole in the middle is its own mirror).
 */
export function deckOf(level: Level): Cave[] {
  const out: Cave[] = level.caves.map((one) => ({ holes: one.holes.slice().sort(compareRooms), rumbles: one.rumbles }));
  for (const one of level.caves) {
    const mirrored = mirrorCave(one);
    if (!out.some((other) => sameCave(other, mirrored))) out.push(mirrored);
  }
  return out;
}

export function caveAt(level: Level, index: number): Cave {
  const deck = deckOf(level);
  return deck[((index % deck.length) + deck.length) % deck.length];
}
