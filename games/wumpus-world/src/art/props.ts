/**
 * The things in the cave, from the mock: the treasure chest, Pip's candle,
 * a hole in the floor, floating Z's, gems, ladders, sparkles, the "!" badge,
 * the hint pointer and confetti. Each returns SVG markup around its own origin.
 */
import { INK } from './characters';

export const q = (value: number): number => Math.round(value * 10) / 10;

export const SPARKLE_PATH = 'M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z';
export const STAR_PATH = 'M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z';

/** The closed lid on its own, so it can fly off on a win. */
export function chestLid(): string {
  return (
    '<path d="M-32,-33C-32,-55 32,-55 32,-33Z" fill="#D98A4A" stroke="#7A4219" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M-22,-33V-47M15,-33V-48.5" stroke="#FFD24A" stroke-width="7"/><path d="M-22,-33V-47M15,-33V-48.5" stroke="#D9A514" stroke-width="1.5" opacity=".5"/>'
  );
}

/** The treasure chest; origin: the floor under its middle; 64 wide. */
export function chest(open: boolean, shadow = true): string {
  let s = shadow ? `<ellipse cy="1" rx="36" ry="5" fill="${INK}" opacity=".16"/>` : '';
  if (open) {
    s +=
      '<g class="c-open"><path d="M-30,-34-26,-64Q0,-72 26,-64L30,-34Z" fill="#A85F2B" stroke="#7A4219" stroke-width="3" stroke-linejoin="round"/><path d="M-27,-60Q0,-67 27,-60" stroke="#FFD24A" stroke-width="4" fill="none"/>' +
      '<g fill="#FFD24A" stroke="#D9A514" stroke-width="2"><circle cx="-16" cy="-37" r="8"/><circle cx="0" cy="-42" r="9"/><circle cx="15" cy="-38" r="8"/><circle cx="-6" cy="-34" r="7"/><circle cx="9" cy="-33" r="7"/></g>' +
      '<path d="M3,-50 8,-56 13,-50 8,-42Z" fill="#5BC0EB" stroke="#2F8FB8" stroke-width="1.8" stroke-linejoin="round"/></g>';
  }
  s +=
    '<rect x="-31" y="-34" width="62" height="34" rx="5" fill="#C97A3D" stroke="#7A4219" stroke-width="3"/>' +
    '<rect x="-22" y="-34" width="7" height="34" fill="#FFD24A" stroke="#D9A514" stroke-width="1.5"/><rect x="15" y="-34" width="7" height="34" fill="#FFD24A" stroke="#D9A514" stroke-width="1.5"/>';
  if (!open) s += `<g class="c-lid">${chestLid()}</g>`;
  const lockY = open ? 30 : 38;
  s += `<rect x="-6.5" y="-${lockY}" width="13" height="14" rx="3.5" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/><circle cy="-${lockY - 5.5}" r="2.2" fill="#7A4219"/>`;
  return s;
}

/** Pip leaves a candle in every room he has been in. Its flame flickers, and leans when there's a breeze. */
export function candle(breeze: boolean): string {
  return (
    '<ellipse cy="0" rx="11" ry="4" fill="#B7B2C9" stroke="#8F89A8" stroke-width="1.6"/><rect x="-4.5" y="-19" width="9" height="18" rx="2.5" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="1.6"/>' +
    '<circle cy="-27" r="15" fill="#FFE9A8" opacity=".45" class="glow"/>' +
    `<g transform="translate(0,-20)"><g class="${breeze ? 'flick' : 'flame'}"><path d="M0,-14C5,-7 5,-1 0,0-5,-1-5,-7 0,-14Z" fill="#FFB938"/><path d="M0,-8C2,-4 2,-1 0,0-2,-1-2,-4 0,-8Z" fill="#FFF0A0"/></g></g>`
  );
}

/** A hole in a room's floor; origin: the floor at its middle; `w` is half its width. `front` draws only the near rim. */
export function pit(w: number, front = false): string {
  const h = q(w * 0.3);
  if (front) return `<path d="M${-w},0A${w},${h} 0 0 0 ${w},0" fill="none" stroke="#B88A5C" stroke-width="${q(w * 0.12)}" stroke-linecap="round"/>`;
  return (
    `<ellipse rx="${w}" ry="${h}" fill="#8E5C36"/>` +
    `<ellipse cy="${q(h * 0.12)}" rx="${q(w * 0.86)}" ry="${q(h * 0.74)}" fill="#1A1224"/>` +
    `<ellipse cy="${q(-h * 0.2)}" rx="${q(w * 0.6)}" ry="${q(h * 0.32)}" fill="#2E2238"/>`
  );
}

/** "Z" letters floating up. */
export function zzz(x: number, y: number, scale: number, delay = 0): string {
  return [
    [0, 0, 1],
    [12, -14, 0.8],
    [22, -30, 0.62],
  ]
    .map(
      ([dx, dy, size], index) =>
        `<text class="zz" style="animation-delay:${(delay + index * 0.7).toFixed(1)}s" x="${q(x + dx * scale)}" y="${q(y + dy * scale)}" font-size="${q(22 * scale * size)}" font-weight="900" fill="#8D74E0" stroke="#fff" stroke-width="${q(3 * scale)}" paint-order="stroke">Z</text>`,
    )
    .join('');
}

/** A gem in a 24 × 24 box. */
export function gem(colour = '#5BC0EB', edge = '#2F7FA8'): string {
  return (
    `<path d="M12 2.5 21 9.5 12 22 3 9.5Z" fill="${colour}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M3 9.5h18M8 9.5 12 22l4-12.5M8 9.5 12 2.5l4 7" fill="none" stroke="${edge}" stroke-width="1" opacity=".55"/>` +
    '<path d="M7 7 10 4.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>'
  );
}

/** A wooden ladder from y1 down to y2, centred on x. */
export function ladder(x: number, y1: number, y2: number, s: number, opacity = 1): string {
  const w = 9 * s;
  let out = `<g opacity="${opacity}"><path d="M${q(x - w)},${q(y1)}V${q(y2)}M${q(x + w)},${q(y1)}V${q(y2)}" stroke="#8A5A3A" stroke-width="${q(4.2 * s)}" stroke-linecap="round"/>`;
  for (let y = y2 - 9 * s; y > y1 + 5 * s; y -= 14 * s) {
    out += `<path d="M${q(x - w)},${q(y)}H${q(x + w)}" stroke="#B07A44" stroke-width="${q(3.6 * s)}" stroke-linecap="round"/>`;
  }
  return `${out}</g>`;
}

/** Four sparkles that twinkle around a point. */
export function sparkles(x: number, y: number, s: number, seed = 0, colour = '#FFE27A'): string {
  return [
    [-34, -46, 0],
    [30, -58, 0.4],
    [40, -18, 0.8],
    [-26, -8, 1.2],
  ]
    .map(
      ([dx, dy, delay], index) =>
        `<path class="twinkle" style="animation-delay:${(delay + seed * 0.3).toFixed(1)}s" transform="translate(${q(x + dx * s)},${q(y + dy * s)}) scale(${q(s * (index % 2 ? 0.8 : 1.1))})" d="${SPARKLE_PATH}" fill="${colour}" stroke="#fff" stroke-width="1.4"/>`,
    )
    .join('');
}

/** The coral "!" badge. */
export function bang(r: number): string {
  const R = q(r);
  return (
    `<circle r="${R}" fill="#EC5A43" stroke="#fff" stroke-width="${q(R * 0.2)}"/>` +
    `<rect x="${q(-R * 0.19)}" y="${q(-R * 0.6)}" width="${q(R * 0.38)}" height="${q(R * 0.7)}" rx="${q(R * 0.19)}" fill="#fff"/>` +
    `<circle cy="${q(R * 0.44)}" r="${q(R * 0.2)}" fill="#fff"/>`
  );
}

/** The bouncing hint pointer; its tip is at the origin. */
export const POINTER = `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;

/** Rumbles' "Shh!" speech bubble; its tail points down-left at the origin. */
export function shhBubble(word: string): string {
  return (
    '<g class="pop"><path d="M-34,-18H34Q42,-18 42,-10V8Q42,16 34,16H6L-6,28-4,16H-34Q-42,16-42,8V-10Q-42,-18-34,-18Z" fill="#fff" stroke="#5866B8" stroke-width="3" stroke-linejoin="round"/>' +
    `<text y="7" text-anchor="middle" font-size="21" font-weight="900" fill="#5866B8">${word}</text></g>`
  );
}

/** Confetti for a win: the same pieces every time. */
export function confetti(): string {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#5BC0EB', '#A47BE3', '#FFFDF5'];
  let s = '';
  for (let index = 0; index < 46; index += 1) {
    const x = Math.round(-260 + rnd() * 1720);
    const rest = Math.round(60 + rnd() * 560);
    const duration = (3.6 + rnd() * 3.4).toFixed(2);
    const delay = (-rnd() * 7).toFixed(2);
    const rotation = Math.round(rnd() * 360);
    const colour = colours[index % colours.length];
    const shape =
      index % 3 === 0
        ? `<circle class="conf" r="7" fill="${colour}"`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${colour}"`;
    s += `<g transform="translate(${x},-40)">${shape} style="--rest:${rest}px;--rot:${rotation}deg;animation-duration:${duration}s;animation-delay:${delay}s"/></g>`;
  }
  return s;
}
