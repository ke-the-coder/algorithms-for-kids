/**
 * The toy blocks, from the mock: chunky rounded squares seen from the front,
 * with a light bevel along the top and a cream shape in the middle. Each
 * block is named by its colour and also has its own shape, so the game reads
 * without colour vision: red star, green triangle, blue circle, purple heart.
 *
 * Every drawing here is a string of SVG markup, so the same art serves the
 * scene, the board, the plan strip, the cards and the map.
 */
import type { Block, Stack } from '../logic/rules';

export const INK = '#2B2850';
export const CREAM = '#FFF8E6';
export const THINK = '#7C67D0';
export const TICK_GREEN = '#3DB37A';

export interface BlockLook {
  readonly body: string;
  readonly outline: string;
  readonly bevel: string;
  readonly shape: 'star' | 'triangle' | 'circle' | 'heart';
}

export const BLOCK_LOOK: Readonly<Record<Block, BlockLook>> = {
  R: { body: '#E5533F', outline: '#B23B2A', bevel: '#F7A493', shape: 'star' },
  G: { body: '#3DAE5C', outline: '#287F42', bevel: '#A2E0B3', shape: 'triangle' },
  B: { body: '#3F7FE0', outline: '#2A5BB0', bevel: '#A8C8F6', shape: 'circle' },
  P: { body: '#9A6AD8', outline: '#6E46AE', bevel: '#D6C2F4', shape: 'heart' },
};

export const q = (value: number): number => Math.round(value * 10) / 10;

/** A block's shape, centred at (cx, cy) with "radius" r. */
export function shapeArt(shape: BlockLook['shape'], cx: number, cy: number, r: number, fill: string): string {
  if (shape === 'star') {
    const points: string[] = [];
    for (let k = 0; k < 10; k += 1) {
      const a = ((-90 + k * 36) * Math.PI) / 180;
      const rr = k % 2 ? r * 0.48 : r;
      points.push(`${q(cx + rr * Math.cos(a))},${q(cy + rr * Math.sin(a))}`);
    }
    return `<path d="M${points.join(' L')}Z" fill="${fill}" stroke="${fill}" stroke-width="${q(r * 0.22)}" stroke-linejoin="round"/>`;
  }
  if (shape === 'triangle') {
    return `<path d="M${q(cx)},${q(cy - r * 0.9)} L${q(cx + r * 0.96)},${q(cy + r * 0.72)} L${q(cx - r * 0.96)},${q(cy + r * 0.72)}Z" fill="${fill}" stroke="${fill}" stroke-width="${q(r * 0.3)}" stroke-linejoin="round"/>`;
  }
  if (shape === 'circle') return `<circle cx="${q(cx)}" cy="${q(cy)}" r="${q(r * 0.8)}" fill="${fill}"/>`;
  return `<path d="M${q(cx)},${q(cy + r * 0.86)} C${q(cx - r * 1.5)},${q(cy - r * 0.05)} ${q(cx - r * 0.62)},${q(cy - r * 1.12)} ${q(cx)},${q(cy - r * 0.36)} C${q(cx + r * 0.62)},${q(cy - r * 1.12)} ${q(cx + r * 1.5)},${q(cy - r * 0.05)} ${q(cx)},${q(cy + r * 0.86)}Z" fill="${fill}"/>`;
}

/** A toy block of size h, front view, with its origin at the bottom centre. */
export function blockArt(id: Block, h: number): string {
  const look = BLOCK_LOOK[id];
  const r = q(h * 0.17);
  const sw = q(Math.max(1.3, h * 0.034));
  const hw = q(h / 2);
  return (
    `<rect x="${-hw}" y="${-h}" width="${h}" height="${h}" rx="${r}" fill="${look.body}" stroke="${look.outline}" stroke-width="${sw}"/>` +
    `<path d="M${q(-hw + r * 0.9)},${q(-h * 0.88)} H${q(hw - r * 0.9)}" stroke="${look.bevel}" stroke-width="${q(h * 0.075)}" stroke-linecap="round"/>` +
    `<path d="M${q(-hw + r * 0.9)},${q(-h * 0.1)} H${q(hw - r * 0.9)}" stroke="${look.outline}" stroke-width="${q(h * 0.06)}" stroke-linecap="round" opacity=".3"/>` +
    shapeArt(look.shape, 0, q(-h * 0.5), q(h * 0.25), CREAM)
  );
}

/** A green ✓ in a white-rimmed circle, centred at the origin. */
export function tickBadge(r = 13): string {
  const s = r / 13;
  return `<circle r="${r}" fill="${TICK_GREEN}" stroke="#fff" stroke-width="${q(3 * s)}"/><path d="M${q(-6 * s)} ${q(0.3 * s)}l${q(4.2 * s)} ${q(4.2 * s)} ${q(7.8 * s)}-${q(8 * s)}" fill="none" stroke="#fff" stroke-width="${q(3.4 * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** "Not yet": a white circle with a dashed rim. Not coral: it isn't an error. */
export function notYetBadge(r = 12): string {
  return `<circle r="${r}" fill="#fff" stroke="#CFC6AE" stroke-width="${q(r * 0.22)}" stroke-dasharray="${q(r / 3)} ${q(r / 3.75)}"/>`;
}

/** A coral "!" badge, centred at the origin. */
export function bangBadge(r = 10): string {
  const s = r / 10;
  return `<circle r="${r}" fill="#EC5A43" stroke="#fff" stroke-width="${q(2.5 * s)}"/><rect x="${q(-1.9 * s)}" y="${q(-6 * s)}" width="${q(3.8 * s)}" height="${q(7.5 * s)}" rx="${q(1.9 * s)}" fill="#fff"/><circle cy="${q(4.4 * s)}" r="${q(2.1 * s)}" fill="#fff"/>`;
}

export interface TileOptions {
  /** Show the spots as little white lines on the sand. */
  readonly spots?: boolean;
  /** Outline this block (the one a planned move moved). */
  readonly mark?: Block | null;
  /** Gap between stacks' centres. */
  readonly gap?: number;
  readonly sky?: string;
}

/**
 * A small picture of some stacks (an arrangement, or spots), centred at the
 * origin: sky above, sand below, the stacks standing on it. Used on the map
 * and in the plan strip.
 */
export function tileArt(stacks: readonly Stack[], w: number, h: number, size: number, options: TileOptions = {}): string {
  const r = 14;
  const groundHeight = Math.round(h * 0.16);
  const gy = h / 2 - groundHeight;
  const n = stacks.length;
  const gap = options.gap ?? size + 10;
  const x0 = (-(n - 1) * gap) / 2;
  let s = `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="#EFD29A"/>`;
  s += `<path d="M${-w / 2},${q(gy)} V${-h / 2 + r} A${r} ${r} 0 0 1 ${-w / 2 + r},${-h / 2} H${w / 2 - r} A${r} ${r} 0 0 1 ${w / 2},${-h / 2 + r} V${q(gy)}Z" fill="${options.sky ?? '#DDF1FA'}"/>`;
  stacks.forEach((stack, c) => {
    const x = q(x0 + c * gap);
    if (options.spots) s += `<rect x="${q(x - size / 2 - 2)}" y="${q(gy - 1)}" width="${size + 4}" height="4" rx="2" fill="#fff" opacity=".7"/>`;
    stack.forEach((id, k) => {
      const y = q(gy - k * size);
      if (options.mark === id) {
        s += `<rect x="${q(x - size / 2 - 3)}" y="${q(y - size - 3)}" width="${size + 6}" height="${size + 6}" rx="${q(size * 0.3)}" fill="#fff" stroke="${THINK}" stroke-width="2"/>`;
      }
      s += `<g transform="translate(${x},${y})">${blockArt(id, size)}</g>`;
    });
  });
  return s;
}

export interface MiniOptions {
  /** A coral "!" beside this block. */
  readonly bang?: Block;
  /** A green ✓ beside this block. */
  readonly tick?: Block;
  /** A dashed ring round this block. */
  readonly ring?: Block;
  readonly ringColour?: string;
  /** A "?" beside the ringed block. */
  readonly ringQuestion?: boolean;
}

/** A stack (bottom first) as a little picture for the cards, with its own viewBox. */
export function miniStack(ids: Stack, options: MiniOptions = {}): { markup: string; width: number; height: number } {
  const size = 30;
  const pad = 6;
  const side = options.bang || options.tick || options.ring ? 24 : 0;
  const width = size + pad * 2 + side * 2;
  const height = Math.max(1, ids.length) * size + 14;
  const gy = height - 6;
  const ringColour = options.ringColour ?? THINK;
  let s = `<rect x="2" y="${gy}" width="${width - 4}" height="5" rx="2.5" fill="#E2C486"/>`;
  ids.forEach((id, k) => {
    const y = gy - k * size;
    const cx = width / 2;
    s += `<g transform="translate(${cx},${y})">${blockArt(id, size)}</g>`;
    const bx = cx + size / 2 + 12;
    const by = y - size / 2;
    if (options.bang === id) s += `<g transform="translate(${bx},${by})">${bangBadge(10)}</g>`;
    if (options.tick === id) s += `<g transform="translate(${bx},${by})">${tickBadge(10)}</g>`;
    if (options.ring === id) {
      s += `<rect x="${cx - size / 2 - 4}" y="${y - size - 4}" width="${size + 8}" height="${size + 8}" rx="10" fill="none" stroke="${ringColour}" stroke-width="2.6" stroke-dasharray="4 4"/>`;
      if (options.ringQuestion) {
        s += `<text x="${bx}" y="${by + 7}" text-anchor="middle" font-size="20" font-weight="900" fill="${ringColour}">?</text>`;
      }
    }
  });
  return { markup: s, width, height };
}
