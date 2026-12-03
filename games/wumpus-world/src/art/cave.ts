/**
 * The cave's geometry and its small pictures.
 *
 * The cave is a fixed 560 × 420 block in the 1200 × 590 scene; the rooms
 * shrink as the grid grows. `miniCave` draws one way the cave could be, for
 * the notebook, the map and the legend.
 */
import { roomKey, sameRoom, treasureRoom, type Room } from '../logic/grid';
import type { Clue } from '../logic/notebook';
import { INK, PIP_HEIGHT } from './characters';
import { q } from './props';

export const BLOCK = { x: 110, y: 150, w: 560, h: 420 } as const;

export interface RoomBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly cx: number;
  /** The floor line. */
  readonly fy: number;
  /** Scale of things drawn in the room, 1 for a 112-tall room. */
  readonly s: number;
}

export function cellOf(size: number): { w: number; h: number } {
  return { w: BLOCK.w / size, h: BLOCK.h / size };
}

export function roomBox(size: number, room: Room): RoomBox {
  const { w: cw, h: ch } = cellOf(size);
  const x = BLOCK.x + room[1] * cw + cw * 0.07;
  const y = BLOCK.y + room[0] * ch + ch * 0.08;
  const w = cw * 0.86;
  const h = ch * 0.8;
  return { x, y, w, h, cx: x + w / 2, fy: y + h * 0.86, s: h / 112 };
}

export function pipScale(box: RoomBox): number {
  return (box.h * 0.7) / PIP_HEIGHT;
}

/** Where the ladder down to the next room stands. */
export function ladderX(box: RoomBox): number {
  return box.x + box.w * 0.18;
}

/** A room's outline: rounded at the top like a dug-out chamber, nearly square at the floor. `grow` pushes it out. */
export function roomPath(box: RoomBox, grow = 0): string {
  const x = box.x - grow;
  const y = box.y - grow;
  const w = box.w + 2 * grow;
  const h = box.h + 2 * grow;
  const rt = Math.min(w, h) * 0.38;
  const rb = Math.min(w, h) * 0.1;
  return (
    `M${q(x)},${q(y + h - rb)}V${q(y + rt)}Q${q(x)},${q(y)} ${q(x + rt)},${q(y)}H${q(x + w - rt)}Q${q(x + w)},${q(y)} ${q(x + w)},${q(y + rt)}` +
    `V${q(y + h - rb)}Q${q(x + w)},${q(y + h)} ${q(x + w - rb)},${q(y + h)}H${q(x + rb)}Q${q(x)},${q(y + h)} ${q(x)},${q(y + h - rb)}Z`
  );
}

export type MiniKind = 'hole' | 'rumbles' | 'both';

export interface MiniOptions {
  readonly kind: MiniKind;
  /** Visited rooms and their clues. Rooms not in it are drawn dark. */
  readonly clues?: ReadonlyMap<string, Clue>;
  /** Where this picture puts the hole(s). */
  readonly holes?: readonly Room[];
  /** Where this picture puts Rumbles. */
  readonly rumbles?: Room | null;
  /** The room being checked: ringed green with a ✓ if empty here, red if not. */
  readonly check?: Room | null;
  /** The clue this picture breaks: a dashed coral ring. */
  readonly bad?: Room | null;
  /** The room just entered (the map's rows): an orange ring. */
  readonly current?: Room | null;
  /** One cell's size. */
  readonly cell?: number;
}

function breezeMark(x: number, y: number, w: number, cs: number): string {
  return `<path d="M${q(x + w * 0.18)},${q(y + w * 0.42)}h${q(w * 0.42)}a${q(w * 0.13)},${q(w * 0.13)} 0 1 0-${q(w * 0.13)}-${q(w * 0.13)}M${q(x + w * 0.18)},${q(y + w * 0.66)}h${q(w * 0.55)}" fill="none" stroke="#3E8DBA" stroke-width="${q(cs * 0.09)}" stroke-linecap="round"/>`;
}

function snoreMark(x: number, y: number, w: number, cs: number): string {
  return `<path d="M${q(x + w * 0.28)},${q(y + w * 0.3)}h${q(w * 0.44)}l-${q(w * 0.44)},${q(w * 0.42)}h${q(w * 0.44)}" fill="none" stroke="#7B5FD0" stroke-width="${q(cs * 0.1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** One way the cave could be, as a little picture. Returns the markup and its width (it is square). */
export function miniCave(size: number, o: MiniOptions): { svg: string; w: number } {
  const cs = o.cell ?? (size === 3 ? 22 : size === 4 ? 17 : 14);
  const pad = 4;
  const W = size * cs + pad * 2;
  const treasure = treasureRoom(size);
  const holes = o.holes ?? [];
  let s = `<rect width="${q(W)}" height="${q(W)}" rx="${q(cs * 0.42)}" fill="#B98150"/>`;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const room: Room = [r, c];
      const x = pad + c * cs + 1.2;
      const y = pad + r * cs + 1.2;
      const w = cs - 2.4;
      const cx = q(x + w / 2);
      const cy = q(y + w / 2);
      const clue = o.clues?.get(roomKey(room));
      s += `<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(w)}" rx="${q(cs * 0.22)}" fill="${clue ? '#FFD978' : '#E8DEEC'}"/>`;
      if (clue) {
        if (o.kind === 'both' && clue.breeze && clue.snore) {
          s += `<g transform="translate(${q(x)},${q(y)}) scale(.55)">${breezeMark(0, 0, w, cs)}</g>`;
          s += `<g transform="translate(${q(x + w * 0.45)},${q(y + w * 0.45)}) scale(.55)">${snoreMark(0, 0, w, cs)}</g>`;
        } else {
          if (o.kind !== 'rumbles' && clue.breeze) s += breezeMark(x, y, w, cs);
          if (o.kind !== 'hole' && clue.snore) s += snoreMark(x, y, w, cs);
        }
      }
      if (sameRoom(room, treasure)) {
        s +=
          `<rect x="${q(cx - w * 0.26)}" y="${q(cy - w * 0.14)}" width="${q(w * 0.52)}" height="${q(w * 0.36)}" rx="${q(w * 0.06)}" fill="#F2B417" stroke="#A86A1F" stroke-width="1.2"/>` +
          `<path d="M${q(cx - w * 0.26)},${q(cy - w * 0.02)}h${q(w * 0.52)}" stroke="#A86A1F" stroke-width="1.2"/>`;
      }
      const hasHole = o.kind !== 'rumbles' && holes.some((hole) => sameRoom(hole, room));
      const hasRumbles = o.kind !== 'hole' && sameRoom(o.rumbles, room);
      if (hasHole) {
        s +=
          `<ellipse cx="${cx}" cy="${q(cy + w * 0.06)}" rx="${q(w * 0.36)}" ry="${q(w * 0.25)}" fill="#8E5C36"/>` +
          `<ellipse cx="${cx}" cy="${q(cy + w * 0.08)}" rx="${q(w * 0.3)}" ry="${q(w * 0.19)}" fill="#1A1224"/>`;
      }
      if (hasRumbles) {
        s +=
          `<circle cx="${cx}" cy="${q(cy + w * 0.06)}" r="${q(w * 0.32)}" fill="#8E9CE6" stroke="#5866B8" stroke-width="1.4"/>` +
          `<path d="M${q(cx - w * 0.3)},${q(cy - w * 0.06)}Q${cx},${q(cy - w * 0.42)} ${q(cx + w * 0.36)},${q(cy - w * 0.2)}Z" fill="#FFD24A" stroke="#D9A514" stroke-width="1"/>` +
          `<path d="M${q(cx - w * 0.14)},${q(cy + w * 0.08)}h${q(w * 0.08)}M${q(cx + w * 0.06)},${q(cy + w * 0.08)}h${q(w * 0.08)}" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`;
      }
      if (sameRoom(o.bad, room)) {
        s += `<rect x="${q(x - 1)}" y="${q(y - 1)}" width="${q(w + 2)}" height="${q(w + 2)}" rx="${q(cs * 0.26)}" fill="none" stroke="#EC5A43" stroke-width="${q(cs * 0.11)}" stroke-dasharray="${q(cs * 0.18)} ${q(cs * 0.12)}"/>`;
      }
      if (sameRoom(o.current, room)) {
        s += `<rect x="${q(x - 1.2)}" y="${q(y - 1.2)}" width="${q(w + 2.4)}" height="${q(w + 2.4)}" rx="${q(cs * 0.26)}" fill="none" stroke="#FF8F3F" stroke-width="${q(cs * 0.16)}"/>`;
      }
      if (sameRoom(o.check, room)) {
        const bad = hasHole || hasRumbles;
        s += `<rect x="${q(x - 1.5)}" y="${q(y - 1.5)}" width="${q(w + 3)}" height="${q(w + 3)}" rx="${q(cs * 0.28)}" fill="none" stroke="${bad ? '#EC5A43' : '#3DB37A'}" stroke-width="${q(cs * 0.15)}"/>`;
        if (!bad) {
          s += `<path d="M${q(cx - w * 0.2)},${q(cy + w * 0.02)}l${q(w * 0.14)},${q(w * 0.14)} ${q(w * 0.26)}-${q(w * 0.28)}" fill="none" stroke="#3DB37A" stroke-width="${q(cs * 0.12)}" stroke-linecap="round" stroke-linejoin="round"/>`;
        }
      }
    }
  }
  return { svg: s, w: W };
}
