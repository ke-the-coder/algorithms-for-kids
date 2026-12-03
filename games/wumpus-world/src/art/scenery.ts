/**
 * The hill around the cave, from the mock: sky, sun, drifting clouds, far
 * hills, grass and trees on top, and warm soil cut away below with layer
 * lines, pebbles, roots and crystals. Drawn in the 1200 × 590 scene, with the
 * cave between y = 150 and y = 570 and the surface at about y = 118; the
 * scenery bleeds far past that so any window shape is filled.
 *
 * Also the small symbols the page reuses (the logo, the hole and Rumbles
 * icons, Pip in the hole, a gem), drawn once in a hidden <svg>.
 */
import { WAY_IN, type Room } from '../logic/grid';
import { BLOCK, ladderX, roomBox } from './cave';
import { chest, gem, ladder, pit, q } from './props';
import { pip, rumbles } from './characters';
import { WIND_PATHS, ZZZ_PATHS } from './icons';

export const sceneDefs =
  '<linearGradient id="tc-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2="120"><stop offset="0" stop-color="#A6DCF2"/><stop offset=".7" stop-color="#D3F0F4"/><stop offset="1" stop-color="#FFF1CC"/></linearGradient>' +
  '<linearGradient id="tc-soil" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="700"><stop offset="0" stop-color="#CC9461"/><stop offset=".55" stop-color="#B07646"/><stop offset="1" stop-color="#93603A"/></linearGradient>' +
  '<linearGradient id="tc-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1CF"/><stop offset="1" stop-color="#F6CF8C"/></linearGradient>' +
  '<linearGradient id="tc-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1F33"/><stop offset="1" stop-color="#3C2C40"/></linearGradient>' +
  '<radialGradient id="tc-door" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6C9" stop-opacity=".95"/><stop offset=".6" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>' +
  '<g id="tc-tree"><rect x="-6" y="-34" width="12" height="36" rx="4" fill="#8A5A3A"/><circle cx="0" cy="-58" r="30" fill="#4FAE5E"/><circle cx="-17" cy="-42" r="18" fill="#46A055"/><circle cx="15" cy="-44" r="17" fill="#46A055"/><circle cx="9" cy="-70" r="14" fill="#74C87A"/></g>' +
  '<g id="tc-pine"><rect x="-5" y="-22" width="10" height="24" rx="3" fill="#8A5A3A"/><path d="M0-104-27-52h54Z M0-80-33-18h66Z" fill="#3F9C63" stroke="#3F9C63" stroke-width="8" stroke-linejoin="round"/><path d="M0-104-16-72h32Z" fill="#59B37A" stroke="#59B37A" stroke-width="8" stroke-linejoin="round"/></g>' +
  '<g id="tc-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>' +
  '<g id="tc-flower"><path d="M0 0v-14" stroke="#4FA956" stroke-width="3"/><circle cy="-17" r="5" fill="#F7A8C4"/><circle cy="-17" r="2" fill="#FFD24A"/></g>' +
  '<g id="tc-tuft"><path d="M-9 0q1-10-3-15M0 0v-18M9 0q-1-10 3-15" fill="none" stroke="#4FA956" stroke-width="3.4" stroke-linecap="round"/></g>' +
  '<g id="tc-pebble"><ellipse rx="9" ry="6" fill="#D9AE7E"/><ellipse cx="-2" cy="-2" rx="4" ry="2" fill="#E8C79E"/></g>' +
  '<g id="tc-crystal"><path d="M-8 0-5-22 0-30 5-22 8 0Z" fill="#8FD3E8" stroke="#5BB0CC" stroke-width="2" stroke-linejoin="round"/><path d="M6 0 12-14 16-10 14 0Z" fill="#B7E6F2" stroke="#5BB0CC" stroke-width="2" stroke-linejoin="round"/><path d="M-3-20 0-26" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>';

const use = (id: string, x: number, y: number, scale = 1) =>
  `<use href="#${id}" transform="translate(${x},${y})${scale !== 1 ? ` scale(${scale})` : ''}"/>`;

const clouds = [
  [330, 30, 0.8, 0],
  [780, 56, 0.6, -14],
  [-220, 40, 1, -7],
  [1500, 50, 1, -22],
  [560, -180, 1.3, -30],
  [140, -420, 1.5, -11],
]
  .map(([x, y, s, delay]) => `<g transform="translate(${x},${y}) scale(${s})"><use href="#tc-cloud" class="cloud" style="animation-delay:${delay}s"/></g>`)
  .join('');

/** Everything behind the cave. */
export const backdrop =
  '<rect x="-1400" y="-1800" width="4000" height="1930" fill="url(#tc-sky)"/>' +
  '<circle cx="1040" cy="40" r="70" fill="#FFE9A8" opacity=".55"/><circle class="sun" cx="1040" cy="40" r="40" fill="#FFD45E"/>' +
  `<g opacity=".95">${clouds}</g>` +
  '<path d="M-1400,130 L-1400,80 C-1100,40 -800,50 -600,82 C-420,40 -260,36 -120,78 C20,46 160,44 300,84 C420,56 560,58 680,86 C820,50 980,46 1120,82 C1300,44 1500,46 1700,80 C1900,50 2200,56 2600,84 L2600,130Z" fill="#BFE5C6"/>' +
  // The hill: grass on top, soil cut away below.
  '<path d="M-1400,124 C-1000,112 -600,126 -200,116 C60,110 260,122 520,114 C760,108 980,122 1240,112 C1700,106 2200,120 2600,114 L2600,1600 L-1400,1600Z" fill="url(#tc-soil)"/>' +
  '<path d="M-1400,124 C-1000,112 -600,126 -200,116 C60,110 260,122 520,114 C760,108 980,122 1240,112 C1700,106 2200,120 2600,114" fill="none" stroke="#7CC66A" stroke-width="22"/>' +
  '<path d="M-1400,131 C-1000,119 -600,133 -200,123 C60,117 260,129 520,121 C760,115 980,129 1240,119 C1700,113 2200,127 2600,121" fill="none" stroke="#5DAE55" stroke-width="5" opacity=".7"/>' +
  '<g fill="none" stroke-linecap="round">' +
  '<path d="M-1400,300 C-900,286 -400,312 100,296 S900,288 1400,302 S2200,292 2600,300" stroke="#A86F42" stroke-width="6" opacity=".45"/>' +
  '<path d="M-1400,470 C-900,458 -400,484 100,466 S900,458 1400,474 S2200,462 2600,470" stroke="#8E5C36" stroke-width="6" opacity=".4"/>' +
  '<path d="M-1400,640 C-900,628 -400,652 100,636 S900,628 1400,644 S2200,632 2600,640" stroke="#7E5030" stroke-width="6" opacity=".4"/>' +
  '</g>' +
  '<g>' +
  use('tc-pebble', 40, 210) +
  use('tc-pebble', 70, 380, 1.3) +
  use('tc-pebble', 28, 520) +
  use('tc-pebble', -160, 260, 1.2) +
  use('tc-pebble', -300, 430) +
  use('tc-pebble', -120, 560, 1.4) +
  use('tc-pebble', 735, 240) +
  use('tc-pebble', 760, 420, 1.2) +
  use('tc-pebble', 1180, 300) +
  use('tc-pebble', 1360, 460, 1.3) +
  use('tc-pebble', 1500, 250) +
  use('tc-pebble', 980, 620) +
  '</g>' +
  '<g fill="none" stroke="#7A4E2E" stroke-width="4" stroke-linecap="round" opacity=".55">' +
  '<path d="M760,124 C756,150 770,168 762,196 M762,160 C776,170 786,166 796,178"/>' +
  '<path d="M-60,126 C-56,150 -70,170 -60,200 M-62,170 C-76,178 -84,176 -92,190"/>' +
  '</g>' +
  use('tc-crystal', 52, 586, 1.1) +
  use('tc-crystal', -220, 600, 1.3) +
  use('tc-crystal', 735, 578) +
  use('tc-crystal', 1320, 600, 1.3) +
  // On the surface: trees, flowers, tufts.
  use('tc-pine', -60, 122, 0.8) +
  use('tc-tree', 18, 124, 0.7) +
  use('tc-pine', -200, 124) +
  use('tc-tree', 770, 118, 0.8) +
  use('tc-pine', 850, 116, 0.7) +
  use('tc-tree', 1290, 114) +
  use('tc-pine', 1420, 116, 0.9) +
  use('tc-flower', 600, 118) +
  use('tc-flower', 640, 116, 0.8) +
  use('tc-flower', 320, 120, 0.9) +
  use('tc-flower', -120, 122) +
  use('tc-tuft', 470, 118) +
  use('tc-tuft', 700, 114) +
  use('tc-tuft', 90, 122) +
  use('tc-tuft', 1000, 120);

/** The cave's right edge in scene units, plus a margin: the side column starts past it. */
export const CAVE_RIGHT = BLOCK.x + BLOCK.w + 30;

/**
 * The way in from the surface, and the tunnels and ladder shafts between the
 * rooms (behind the rooms). A passage is lit when both its rooms are.
 */
export function caveWorks(size: number, isLit: (room: Room) => boolean): string {
  let s = '';
  const S = roomBox(size, WAY_IN);
  const sx = ladderX(S);
  s += `<rect x="${q(sx - 20 * S.s)}" y="100" width="${q(40 * S.s)}" height="${q(S.y + 30 - 100)}" rx="${q(12 * S.s)}" fill="#F2CF94" stroke="#7A4E2E" stroke-width="3"/>`;
  s += `<path d="M${q(sx - 34 * S.s)},114Q${q(sx)},96 ${q(sx + 34 * S.s)},114" fill="none" stroke="#9C9AB0" stroke-width="${q(11 * S.s)}" stroke-linecap="round" stroke-dasharray="1 ${q(15 * S.s)}"/>`;
  s += ladder(sx, 92, S.y + 40, S.s);
  // The sign by the way in: a chest and an arrow pointing down into the hill.
  s +=
    `<g transform="translate(${q(sx + 60)},114)"><rect x="-3" y="-44" width="6" height="44" rx="3" fill="#8A5A3A"/><rect x="-26" y="-58" width="52" height="24" rx="6" fill="#FFF8E6" stroke="#C99B55" stroke-width="3"/>` +
    `<g transform="translate(-12,-46) scale(.34)">${chest(false, false)}</g><path d="M4,-46h14M12,-52l6,6-6,6" stroke="#D9651C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const A = roomBox(size, [r, c]);
      if (c < size - 1) {
        const B = roomBox(size, [r, c + 1]);
        const lit = isLit([r, c]) && isLit([r, c + 1]);
        const y1 = A.fy - A.h * 0.42;
        const y2 = A.fy + A.h * 0.07;
        s += `<rect x="${q(A.x + A.w - 10)}" y="${q(y1)}" width="${q(B.x - A.x - A.w + 20)}" height="${q(y2 - y1)}" rx="${q(A.h * 0.14)}" fill="${lit ? '#F2CF94' : '#35283A'}" stroke="#7A4E2E" stroke-width="3"/>`;
        if (lit) s += `<rect x="${q(A.x + A.w - 10)}" y="${q(A.fy)}" width="${q(B.x - A.x - A.w + 20)}" height="${q(y2 - A.fy - 1.5)}" fill="#DDA86C"/>`;
      }
      if (r < size - 1) {
        const D = roomBox(size, [r + 1, c]);
        const lit = isLit([r, c]) && isLit([r + 1, c]);
        const lx = ladderX(A);
        s += `<rect x="${q(lx - 17 * A.s)}" y="${q(A.fy - 6)}" width="${q(34 * A.s)}" height="${q(D.y + D.h * 0.3 - A.fy + 6)}" rx="${q(10 * A.s)}" fill="${lit ? '#F2CF94' : '#35283A'}" stroke="#7A4E2E" stroke-width="3"/>`;
        s += ladder(lx, A.fy - 2, D.y + D.h * 0.3, A.s, lit ? 1 : 0.45);
      }
    }
  }
  return s;
}

/** The logo: the hill cut away, the dark cave mouth, the chest twinkling inside. */
function logo(): string {
  const star = 'M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z';
  return (
    '<rect width="48" height="48" fill="#B98150"/><rect width="48" height="9" fill="#A6DCF2"/><rect y="8" width="48" height="4" fill="#7CC66A"/>' +
    `<path d="M8,44V27A16,13 0 0 1 40,27V44Z" fill="#3C2C40"/><g transform="translate(24,42) scale(.42)">${chest(false, false)}</g>` +
    `<path transform="translate(35,23) scale(.5)" d="${star}" fill="#FFE27A"/><path transform="translate(13,30) scale(.32)" d="${star}" fill="#FFE27A"/>`
  );
}

/** Symbols drawn once and reused by the HUD, the notebook, the cards and the map. */
export function pageSymbols(): string {
  const breeze = '<path d="M-8-6q4-6 0-12M2-8q4-6 0-12M11-6q4-6 0-12" stroke="#7FC8E8" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  return (
    `<symbol id="tc-logo" viewBox="0 0 48 48">${logo()}</symbol>` +
    `<symbol id="tc-hole" viewBox="-30 -22 60 40"><g transform="translate(0,2)">${pit(26)}</g>${breeze}</symbol>` +
    `<symbol id="tc-rum" viewBox="-62 -112 124 100">${rumbles('head')}</symbol>` +
    `<symbol id="tc-rumawake" viewBox="-70 -120 140 112">${rumbles('awake', false)}</symbol>` +
    '<symbol id="tc-pipfall" viewBox="-44 -112 88 112"><defs><clipPath id="tc-cpfall"><rect x="-60" y="-140" width="120" height="122"/></clipPath></defs>' +
    `<g transform="translate(0,-14)">${pit(40)}</g><g clip-path="url(#tc-cpfall)"><g transform="translate(0,34)">${pip('oops', 'fall')}</g></g><g transform="translate(0,-14)">${pit(40, true)}</g></symbol>` +
    `<symbol id="tc-gem" viewBox="0 0 24 24">${gem()}</symbol>` +
    `<symbol id="tc-wind" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">${WIND_PATHS}</g></symbol>` +
    `<symbol id="tc-zzz" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ZZZ_PATHS}</g></symbol>`
  );
}

/** A symbol as a small picture. */
export function symbolPic(id: 'tc-hole' | 'tc-rum' | 'tc-rumawake' | 'tc-pipfall' | 'tc-gem' | 'tc-logo', className = ''): string {
  const box: Record<string, string> = {
    'tc-hole': '0 0 60 40',
    'tc-rum': '0 0 124 100',
    'tc-rumawake': '0 0 140 112',
    'tc-pipfall': '0 0 88 112',
    'tc-gem': '0 0 24 24',
    'tc-logo': '0 0 48 48',
  };
  return `<svg${className ? ` class="${className}"` : ''} viewBox="${box[id]}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}
