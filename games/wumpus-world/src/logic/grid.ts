/**
 * The cave as a grid of rooms. Rooms are (row, column) from the top left, so
 * the way in is (0, 0) and the treasure is in the far corner. Two rooms are
 * next to each other when they share a side, never corner to corner.
 */

export type Room = readonly [row: number, col: number];

export const WAY_IN: Room = [0, 0];

export function treasureRoom(size: number): Room {
  return [size - 1, size - 1];
}

export function roomKey(room: Room): string {
  return `${room[0]},${room[1]}`;
}

export function roomFromKey(key: string): Room {
  const [row, col] = key.split(',').map(Number);
  return [row, col];
}

export function sameRoom(a: Room | null | undefined, b: Room | null | undefined): boolean {
  return Boolean(a && b && a[0] === b[0] && a[1] === b[1]);
}

export function hasRoom(list: readonly Room[], room: Room): boolean {
  return list.some((other) => sameRoom(other, room));
}

export function isNextTo(a: Room, b: Room): boolean {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
}

/** The rooms that share a side with `room`: up, down, left, right. */
export function neighbours(size: number, room: Room): Room[] {
  const out: Room[] = [];
  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    const row = room[0] + dr;
    const col = room[1] + dc;
    if (row >= 0 && col >= 0 && row < size && col < size) out.push([row, col]);
  }
  return out;
}

/** Every room, row by row from the top left. */
export function allRooms(size: number): Room[] {
  const out: Room[] = [];
  for (let row = 0; row < size; row += 1) for (let col = 0; col < size; col += 1) out.push([row, col]);
  return out;
}

/** Steps along the tunnels and ladders, ignoring what is in the way. */
export function distance(a: Room, b: Room): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

/** The room's mirror image across the diagonal from the way in to the treasure: rows and columns swap. */
export function mirrorRoom(room: Room): Room {
  return [room[1], room[0]];
}

/** Row-major order, for sorting rooms the same way every time. */
export function compareRooms(a: Room, b: Room): number {
  return a[0] - b[0] || a[1] - b[1];
}
