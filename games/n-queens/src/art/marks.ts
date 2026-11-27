/**
 * The small drawings that carry the lesson: cave mouths, ✗ marks,
 * footprints, the "!" badge, the little boards on the map and the shelf, and
 * a ledge as a strip of caves for the stuck card.
 */
import { seers, type Placement } from '../logic/rules';
import { DRAGONS, INK } from './dragon';

export const q = (value: number): number => Math.round(value * 10) / 10;

/** A cave mouth: an arch standing on the ledge at `lip`, for caves `cell` wide. `grow` makes it bigger all round. */
export function archPath(cx: number, lip: number, cell: number, grow = 0): string {
  const w = cell * 0.35 + grow;
  const h = cell * 0.7 + grow;
  return `M${q(cx - w)},${q(lip)}V${q(lip - h + w)}A${q(w)},${q(w)} 0 0 1 ${q(cx + w)},${q(lip - h + w)}V${q(lip)}Z`;
}

/** A ✗ in a dragon's colour, with a white edge so it shows on the dark cave. */
export function xMark(colour: string, arm: number, width: number): string {
  const d = `M${-arm},${-arm}L${arm},${arm}M${arm},${-arm}L${-arm},${arm}`;
  return (
    `<path d="${d}" stroke="#fff" stroke-width="${q(width * 1.7)}" stroke-linecap="round" opacity=".95"/>` +
    `<path d="${d}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`
  );
}

/** One footprint: a pad and three toes. */
export function footprint(colour: string, opacity = 0.95): string {
  return (
    `<g fill="${colour}" opacity="${opacity}"><ellipse cy="2" rx="8" ry="6.5"/>` +
    '<ellipse cx="-8" cy="-8" rx="3.2" ry="4.6" transform="rotate(-25 -8 -8)"/><ellipse cy="-11" rx="3.2" ry="4.6"/>' +
    '<ellipse cx="8" cy="-8" rx="3.2" ry="4.6" transform="rotate(25 8 -8)"/></g>'
  );
}

/** Two footprints walking out of a cave: a dragon tried it and had to come back out. */
export function prints(colour: string, scale: number): string {
  return (
    `<g transform="translate(-9,4) scale(${scale}) rotate(-12)">${footprint(colour)}</g>` +
    `<g transform="translate(9,-10) scale(${scale}) rotate(12)">${footprint(colour)}</g>`
  );
}

/** The coral "!" badge, so a warning never relies on colour alone. */
export function bang(radius: number): string {
  const r = q(radius);
  return (
    `<circle r="${r}" fill="#EC5A43" stroke="#fff" stroke-width="${q(r * 0.2)}"/>` +
    `<rect x="${q(-r * 0.19)}" y="${q(-r * 0.6)}" width="${q(r * 0.38)}" height="${q(r * 0.7)}" rx="${q(r * 0.19)}" fill="#fff"/>` +
    `<circle cy="${q(r * 0.44)}" r="${q(r * 0.2)}" fill="#fff"/>`
  );
}

export const STAR_PATH = 'M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z';

export const SPARKLE_PATH = 'M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z';

/** The hint's pointer: a bouncing yellow arrow pointing down. */
export const POINTER = `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;

export interface MiniOptions {
  /** Size of one cell. */
  readonly cell?: number;
  /** The ledge that ran out of caves, outlined in coral. */
  readonly dead?: number | null;
}

/**
 * A little board: a coloured dot for each dragon, and the cells some dragon
 * can see shaded. Used on the map, the "ways found" shelf and the legend.
 */
export function miniBoard(size: number, placed: Placement, options: MiniOptions = {}): { svg: string; width: number } {
  const cell = options.cell ?? 14;
  const pad = 4;
  const width = size * cell + pad * 2;
  let s = `<rect width="${width}" height="${width}" rx="${q(cell * 0.55)}" fill="#CFC8E6"/>`;
  for (let ledge = 0; ledge < size; ledge += 1) {
    for (let cave = 0; cave < size; cave += 1) {
      const x = pad + cave * cell;
      const y = pad + ledge * cell;
      const has = placed[ledge] === cave;
      const seen = !has && seers(placed, ledge, cave).length > 0;
      s += `<rect x="${x + 1}" y="${y + 1}" width="${cell - 2}" height="${cell - 2}" rx="${q(cell * 0.22)}" fill="${seen ? '#A79ECB' : '#fff'}"/>`;
      if (has) {
        const { c, d } = DRAGONS[ledge];
        s += `<circle cx="${q(x + cell / 2)}" cy="${q(y + cell / 2)}" r="${q(cell * 0.36)}" fill="${c}" stroke="${d}" stroke-width="${q(cell * 0.09)}"/>`;
      }
    }
  }
  if (options.dead !== null && options.dead !== undefined) {
    s += `<rect x="${pad - 1.5}" y="${q(pad + options.dead * cell - 0.5)}" width="${size * cell + 3}" height="${cell + 1}" rx="${q(cell * 0.3)}" fill="rgba(236,90,67,.25)" stroke="#EC5A43" stroke-width="2.5"/>`;
  }
  return { svg: s, width };
}

/** A little board with a "?" on it: a way still to find. */
export function mysteryBoard(size: number, cell: number): { svg: string; width: number } {
  const board = miniBoard(size, [], { cell });
  const mid = board.width / 2;
  return {
    svg: `${board.svg}<text x="${mid}" y="${q(mid + 13)}" text-anchor="middle" font-size="38" font-weight="900" fill="#6F6696">?</text>`,
    width: board.width,
  };
}

/**
 * One ledge as a strip of caves, for the stuck card: each cave with its ✗
 * (in the colour of the topmost dragon that sees it) or its footprints.
 */
export function ledgeStrip(size: number, placed: Placement, ledge: number, tried: readonly number[]): string {
  const cell = 22;
  const width = size * cell + 8;
  let s = `<rect x="0" y="16" width="${width}" height="8" rx="4" fill="#9A90C0"/>`;
  for (let cave = 0; cave < size; cave += 1) {
    const cx = 4 + cave * cell + cell / 2;
    s += `<path d="${archPath(cx, 17, cell * 1.15)}" fill="#3A3157"/>`;
    const who = seers(placed, ledge, cave);
    if (who.length) s += `<g transform="translate(${q(cx)},8)">${xMark(DRAGONS[who[0]].c, 4.5, 2.6)}</g>`;
    else if (tried.includes(cave)) s += `<g transform="translate(${q(cx)},10) scale(.45)">${footprint(DRAGONS[ledge].c)}</g>`;
  }
  return `<svg class="ledge" viewBox="0 -2 ${width} 28" aria-hidden="true" focusable="false">${s}</svg>`;
}
