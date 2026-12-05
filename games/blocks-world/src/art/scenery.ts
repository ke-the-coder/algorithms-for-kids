/**
 * The building site, from the mock: sky, sun, clouds, hills, a low soft
 * fence, sand, pebbles, a sand pile and cones. It is drawn in the scene's
 * 1200 × 590 space and bleeds far past the edges, so no window shape shows
 * bars. Also here: the picture board and confetti.
 */
import { INK, blockArt, notYetBadge, q, tickBadge } from './blocks';
import { YELLOW_DARK } from './crane';
import type { Arrangement, Block } from '../logic/rules';

export const GROUND = 500;

export const sceneDefs =
  '<linearGradient id="bw-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2="430"><stop offset="0" stop-color="#A6DCF2"/><stop offset=".66" stop-color="#D3F0F4"/><stop offset="1" stop-color="#FFF1CC"/></linearGradient>' +
  '<linearGradient id="bw-sand" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="760"><stop offset="0" stop-color="#F3DCA8"/><stop offset="1" stop-color="#E4BC74"/></linearGradient>' +
  '<g id="bw-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>' +
  '<g id="bw-tree"><rect x="-6" y="-34" width="12" height="36" rx="4" fill="#8A5A3A"/><circle cx="0" cy="-58" r="30" fill="#4FAE5E"/><circle cx="-17" cy="-42" r="18" fill="#46A055"/><circle cx="15" cy="-44" r="17" fill="#46A055"/><circle cx="9" cy="-70" r="14" fill="#74C87A"/></g>' +
  `<g id="bw-cone"><ellipse cx="0" cy="0" rx="22" ry="6" fill="${INK}" opacity=".14"/><rect x="-21" y="-7" width="42" height="9" rx="3" fill="#E5652E"/><path d="M-14-7-5-54h10L14-7Z" fill="#FF8F3F" stroke="#FF8F3F" stroke-width="3" stroke-linejoin="round"/><path d="M-11.2-21h22.4l-1.6-9h-19.2ZM-8-38h16l-1.2-7H-6.8Z" fill="#FFF8E6"/></g>` +
  '<g id="bw-pebble"><ellipse cx="0" cy="0" rx="9" ry="5" fill="#D9B577"/><ellipse cx="-2" cy="-1.5" rx="4" ry="2" fill="#F6E2B5"/></g>';

const cloud = (x: number, y: number, scale: number, delay: number) =>
  `<g transform="translate(${x},${y}) scale(${scale})"><use href="#bw-cloud" class="cloud" style="animation-delay:${delay}s"/></g>`;

const fencePosts = Array.from({ length: 12 }, (_, k) => `<rect x="${-1180 + k * 280}" y="394" width="9" height="38" rx="3"/>`).join('');

export const backdrop =
  '<rect x="-1400" y="-1800" width="4000" height="2240" fill="url(#bw-sky)"/>' +
  '<circle class="sunglow" cx="128" cy="76" r="62" fill="#FFE9A8" opacity=".55"/><circle cx="128" cy="76" r="36" fill="#FFD45E"/>' +
  '<g opacity=".95">' +
  cloud(330, 50, 0.75, 0) +
  cloud(800, 22, 0.6, -14) +
  cloud(-240, 90, 1.1, -7) +
  cloud(1440, 80, 1, -22) +
  cloud(560, -160, 1.3, -30) +
  cloud(1020, -380, 1.5, -11) +
  cloud(200, -640, 1.6, -19) +
  '</g>' +
  // Hills.
  '<path d="M-1400,440 L-1400,360 C-1150,300 -900,312 -700,350 C-560,300 -420,292 -280,340 C-150,296 0,290 130,345 C260,300 400,310 520,352 C640,312 760,306 880,348 C1000,300 1140,296 1280,345 C1420,300 1600,296 1800,345 C2000,305 2300,310 2600,350 L2600,440Z" fill="#BFE5C6"/>' +
  '<path d="M-1400,440 L-1400,392 C-1150,366 -900,372 -760,392 C-600,366 -450,370 -300,394 C-180,374 -40,370 100,396 C220,378 360,380 470,400 C600,380 720,378 840,398 C960,374 1100,374 1240,396 C1400,372 1650,372 1800,396 C2000,376 2300,380 2600,398 L2600,440Z" fill="#93D39C"/>' +
  '<use href="#bw-tree" transform="translate(-380,404) scale(.9)"/><use href="#bw-tree" transform="translate(-150,410) scale(.75)"/>' +
  '<use href="#bw-tree" transform="translate(318,404) scale(.62)"/><use href="#bw-tree" transform="translate(1176,402) scale(.7)"/><use href="#bw-tree" transform="translate(1390,408) scale(.9)"/>' +
  // The site fence: low and soft, so it never competes with the blocks.
  '<g opacity=".75"><path d="M-1400,420 H2600" stroke="#F3E2BC" stroke-width="8"/><path d="M-1400,404 H2600" stroke="#F3E2BC" stroke-width="6"/>' +
  `<g fill="#E8D2A2">${fencePosts}</g></g>` +
  // The ground.
  '<rect x="-1400" y="428" width="4000" height="1600" fill="url(#bw-sand)"/>' +
  '<path d="M-1400,430 H2600" stroke="#E3C487" stroke-width="5" opacity=".7"/>' +
  '<g fill="none" stroke="#DDB672" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 12" opacity=".55">' +
  '<path d="M-300,640 C100,560 500,600 820,660 S1400,720 1700,640"/><path d="M-300,664 C100,584 500,624 820,684 S1400,744 1700,664"/></g>' +
  '<use href="#bw-pebble" transform="translate(360,470)"/><use href="#bw-pebble" transform="translate(690,456) scale(.7)"/><use href="#bw-pebble" transform="translate(880,476) scale(.8)"/>' +
  '<use href="#bw-pebble" transform="translate(-60,520) scale(1.2)"/><use href="#bw-pebble" transform="translate(1250,500)"/><use href="#bw-pebble" transform="translate(560,566) scale(1.1)"/>' +
  // A sand pile, front left, and cones.
  '<g transform="translate(-60,604)"><path d="M-120,0 C-90,-56 -30,-78 20,-78 C70,-78 120,-48 150,0Z" fill="#E7C27E"/><path d="M-60,-38 C-30,-62 10,-70 40,-66" stroke="#F6DFAE" stroke-width="7" fill="none" stroke-linecap="round"/></g>' +
  '<use href="#bw-cone" transform="translate(326,566) scale(.82)"/><use href="#bw-cone" transform="translate(1170,552)"/><use href="#bw-cone" transform="translate(-180,560) scale(.9)"/>';

/** Where each block's ✓ circle sits on the board, so the scene can pop and fade it. */
export interface BoardTick {
  readonly block: Block;
  readonly x: number;
  readonly y: number;
}

/**
 * The picture board: a wooden frame with paper taped in, showing the tower to
 * build with an empty circle beside each block. On the ground at the left,
 * on two legs; or, in portrait, mounted on top of the jib on two brackets.
 * The ✓ circles are left out: the scene adds them, so they can change.
 */
export function boardArt(picture: Arrangement, blockCount: number, onJib: boolean): { markup: string; ticks: BoardTick[] } {
  const size = blockCount >= 4 ? 40 : 52;
  let s = '';
  if (onJib) {
    s += `<rect x="96" y="430" width="14" height="22" rx="3" fill="${YELLOW_DARK}"/><rect x="210" y="430" width="14" height="22" rx="3" fill="${YELLOW_DARK}"/>`;
  } else {
    s +=
      '<rect x="74" y="400" width="12" height="110" rx="4" fill="#9A6A3F"/><rect x="234" y="400" width="12" height="110" rx="4" fill="#9A6A3F"/>' +
      `<ellipse cx="80" cy="510" rx="14" ry="4" fill="${INK}" opacity=".14"/><ellipse cx="240" cy="510" rx="14" ry="4" fill="${INK}" opacity=".14"/>`;
  }
  s += '<rect x="44" y="180" width="232" height="256" rx="18" fill="#C98B4E" stroke="#9A6A3F" stroke-width="4"/>';
  s += '<rect x="58" y="194" width="204" height="228" rx="10" fill="#FFFDF5"/>';
  s +=
    '<rect x="90" y="186" width="34" height="14" rx="3" fill="#FFE7A3" opacity=".9" transform="rotate(-8 107 193)"/>' +
    '<rect x="196" y="186" width="34" height="14" rx="3" fill="#FFE7A3" opacity=".9" transform="rotate(7 213 193)"/>';
  const gy = 402;
  const n = picture.length;
  const gap = size + 60;
  const x0 = 152 - ((n - 1) * gap) / 2;
  s += `<rect x="72" y="${gy}" width="176" height="9" rx="4.5" fill="#EBCB8B"/>`;
  const ticks: BoardTick[] = [];
  picture.forEach((stack, c) => {
    const x = q(x0 + c * gap - 14);
    stack.forEach((id, k) => {
      const y = gy - k * size;
      s += `<g transform="translate(${x},${y})">${blockArt(id, size)}</g>`;
      ticks.push({ block: id, x: q(x + size / 2 + 22), y: q(y - size / 2) });
    });
  });
  const shift = onJib ? { x: 300, y: -352 } : { x: 0, y: 0 };
  return {
    markup: s,
    ticks: ticks.map((tick) => ({ ...tick, x: tick.x + shift.x, y: tick.y + shift.y })),
  };
}

/** Where the board is drawn: its own place on the ground, or moved up onto the jib. */
export function boardTransform(onJib: boolean): string {
  return onJib ? 'translate(300,-352)' : '';
}

/** One ✓ circle on the board: the filled ✓ and the dashed "not yet", one of them showing. */
export function boardTickArt(): string {
  return `<g class="tk-no">${notYetBadge(12)}</g><g class="tk-ok">${tickBadge(13)}</g>`;
}

/** Confetti falling over the whole scene, the same every time. */
export function confetti(): string {
  let seed = 11;
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4474D9', '#F7A8C4', '#FFFDF5'];
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let s = '';
  for (let k = 0; k < 46; k += 1) {
    const x = Math.round(-260 + random() * 1720);
    const rest = Math.round(60 + random() * 560);
    const duration = (3.6 + random() * 3.4).toFixed(2);
    const delay = (-random() * 7).toFixed(2);
    const rot = Math.round(random() * 360);
    const colour = colours[k % colours.length];
    const style = `style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${duration}s;animation-delay:${delay}s"`;
    const shape =
      k % 3 === 0
        ? `<circle class="conf" r="7" cx="0" cy="0" fill="${colour}" ${style}/>`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${colour}" ${style}/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}
