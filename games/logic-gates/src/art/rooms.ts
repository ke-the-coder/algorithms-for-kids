/**
 * The five rooms of Mimi's house, drawn in the scene's 1200 × 590 space: the
 * room above the floor line (y = 254), the wiring board under it.
 *
 * A room is drawn once per level. What changes with the switches (night
 * falling, doors swinging, Peanut in his cot, cheese on a plate, a lamp
 * lighting) is drawn in every state at once and shown or hidden by classes on
 * the scene: `i0`…`i2` when an input is on, `lit0`/`lit1` when a lamp is on,
 * `end` for the room's ending, `inbed` when Mimi is in bed. Elements marked
 * `show-…` appear with their class and `hide-…` ones disappear; the
 * stylesheet fades them, or moves them where the class says.
 */
import type { Level, Room } from '../logic/types';
import { grandpaArt, peanutArt, teddyArt } from './characters';
import { INK, bulbArt, cheese, deskLamp } from './parts';

/** The gradients and patterns every drawing uses. Lives once in the page, in a hidden SVG. */
export const PAGE_DEFS =
  '<pattern id="pWall" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#F6E1BE"/><circle cx="11" cy="11" r="3" fill="#F2C9A0"/><circle cx="33" cy="33" r="3" fill="#E9D3EE"/><path d="M33,8v6M30,11h6" stroke="#F2C9A0" stroke-width="2" stroke-linecap="round"/></pattern>' +
  '<pattern id="pBoard" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#F5EEDD"/><circle cx="13" cy="13" r="2.2" fill="#E0D2B4"/></pattern>' +
  '<pattern id="pTiles" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#F3F7FB"/><path d="M0,0.5H30M0.5,0V30" stroke="#D6E2EE" stroke-width="2"/></pattern>' +
  '<radialGradient id="gLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".9"/><stop offset=".45" stop-color="#FFE38A" stop-opacity=".45"/><stop offset="1" stop-color="#FFE38A" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="gCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".85"/><stop offset="1" stop-color="#FFF3B0" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3A78"/><stop offset="1" stop-color="#4C5FA8"/></linearGradient>' +
  '<linearGradient id="gDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FCDF0"/><stop offset="1" stop-color="#DDF1FB"/></linearGradient>' +
  '<linearGradient id="gDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B5FA8"/><stop offset=".6" stop-color="#E58FA0"/><stop offset="1" stop-color="#FFC98A"/></linearGradient>' +
  '<radialGradient id="gGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE27A" stop-opacity=".95"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>';

export interface RoomArt {
  /** Clip paths the room needs. */
  readonly defs: string;
  /** Behind Mimi. */
  readonly back: string;
  /** In front of Mimi (still under the darkness). */
  readonly front: string;
  /** The lamps, above the darkness: each drawn lit (`l-on`) and unlit (`l-off`). */
  readonly lamps: string;
  /** The lamps' light. */
  readonly glow: string;
  /** The highest point worth keeping in view when the scene is cropped. */
  readonly top: number;
}

/** Where Mimi stands, and where her bubble goes from there (scene units, from her feet). */
export interface MimiSpot {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  /** Seen through a window: clipped to it. */
  readonly clip?: string;
  readonly bubble: readonly [number, number];
}

// ------------------------------------------------------------------ pieces of rooms

const WALL = '<rect x="-1400" y="-1800" width="4000" height="2022" fill="url(#pWall)"/><rect x="-1400" y="-1800" width="4000" height="1806" fill="#E9CFA6"/><path d="M-1400,6H2600" stroke="#C9A57A" stroke-width="4"/>';

function floor(): string {
  let s = '<rect x="-1400" y="210" width="4000" height="12" fill="#E3CF9F"/><rect x="-1400" y="222" width="4000" height="32" fill="#B98256"/>';
  for (let x = -60; x < 900; x += 74) s += `<path d="M${x},222V254" stroke="#8E5E38" stroke-width="2"/>`;
  s += '<path d="M-1400,223H2600" stroke="#D6A274" stroke-width="2"/><path d="M-1400,253H2600" stroke="#6E4A30" stroke-width="3"/>';
  return s;
}

/** Porch boards: the floor without a skirting board. */
function deck(): string {
  let s = '<rect x="-1400" y="220" width="4000" height="34" fill="#B98256"/>';
  for (let x = -40; x < 900; x += 60) s += `<path d="M${x},222V254" stroke="#8E5E38" stroke-width="2"/>`;
  s += '<path d="M-1400,221H2600" stroke="#D6A274" stroke-width="3"/><path d="M-1400,236H2600" stroke="#A06E45" stroke-width="1.5" opacity=".6"/><path d="M-1400,253H2600" stroke="#6E4A30" stroke-width="3"/>';
  return s;
}

const star = (x: number, y: number, r: number, delay: number, cls = '') =>
  `<path class="twinkle ${cls}" style="animation-delay:${delay}s" d="M${x},${y - r}l${r * 0.24},${r * 0.76} ${r * 0.76},${r * 0.24} ${-r * 0.76},${r * 0.24} ${-r * 0.24},${r * 0.76} ${-r * 0.24},${-r * 0.76} ${-r * 0.76},${-r * 0.24} ${r * 0.76},${-r * 0.24}Z" fill="#fff"/>`;

const moon = (x: number, y: number, r: number) => `<path d="M${x},${y - r}a${r},${r} 0 1 0 ${r * 0.72},${r * 1.72}a${r * 0.8},${r * 0.8} 0 1 1 ${-r * 0.72},${-r * 1.72}Z" fill="#FFF3B0"/>`;

const sun = (x: number, y: number, r: number) => {
  let s = '';
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const c = Math.cos(a);
    const d = Math.sin(a);
    s += `M${(x + c * (r + 5)).toFixed(1)},${(y + d * (r + 5)).toFixed(1)}L${(x + c * (r + 12)).toFixed(1)},${(y + d * (r + 12)).toFixed(1)}`;
  }
  return `<g class="spin-slow" style="transform-origin:${x}px ${y}px"><path d="${s}" stroke="#FFC23D" stroke-width="4" stroke-linecap="round"/></g><circle cx="${x}" cy="${y}" r="${r}" fill="#FFD24A" stroke="#F2B417" stroke-width="3"/>`;
};

/** A window with a wooden frame and pink curtains. `sky` fills the glass. */
function windowArt(x: number, y: number, w: number, h: number, sky: string, bars = true): string {
  let s = `<g transform="translate(${x},${y})"><rect x="-6" y="-6" width="${w + 12}" height="${h + 12}" rx="10" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect width="${w}" height="${h}" rx="5" fill="#2B3A78"/>`;
  s += `<svg width="${w}" height="${h}" overflow="hidden">${sky}</svg>`;
  if (bars) s += `<path d="M${w / 2},0V${h}M0,${h / 2}H${w}" stroke="#C98A4E" stroke-width="5"/>`;
  s += `<path d="M-14,-10Q4,${h * 0.4} -8,${h + 12}L-20,${h + 12}V-10Z" fill="#F27BA8" stroke="#C2457A" stroke-width="2"/><path d="M${w + 14},-10Q${w - 4},${h * 0.4} ${w + 8},${h + 12}L${w + 20},${h + 12}V-10Z" fill="#F27BA8" stroke="#C2457A" stroke-width="2"/></g>`;
  return s;
}

function nightSky(w: number, h: number, seed = 7): string {
  let n = seed;
  const rnd = () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
  let s = `<rect width="${w}" height="${h}" fill="url(#gNight)"/>${moon(w * 0.7, h * 0.3, 13)}`;
  for (let i = 0; i < 6; i += 1) s += star(Math.round(8 + rnd() * w * 0.5), Math.round(10 + rnd() * (h - 20)), 5, -Number((rnd() * 1.4).toFixed(1)));
  return s;
}

/** A floor rug. */
const rug = (x: number, w: number, fill: string) =>
  `<ellipse cx="${x}" cy="236" rx="${w}" ry="12" fill="${fill}" opacity=".55"/><ellipse cx="${x}" cy="236" rx="${w - 18}" ry="8" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" opacity=".6"/>`;

/** A lamp's light: a warm circle, shown while lamp k is lit. */
const lampLight = (k: number, x: number, y: number, r: number, opacity = 0.75) =>
  `<circle class="show-lit${k}" cx="${x}" cy="${y}" r="${r}" fill="url(#gLamp)" style="--o:${opacity}"/>`;

/** Something drawn lit and unlit, for lamp k. */
const litOrNot = (k: number, on: string, off: string) => `<g class="lamp" data-lamp="${k}"><g class="l-off">${off}</g><g class="l-on">${on}</g></g>`;

// ------------------------------------------------------------------ 1 · the porch

function porch(): RoomArt {
  const defs = '<clipPath id="clipWin"><rect x="384" y="72" width="76" height="76" rx="5"/></clipPath>';
  let b = '';
  // The sky over the garden: day, and night on top of it when it's dark.
  b += '<rect x="-1400" y="-1800" width="1760" height="2022" fill="url(#gDay)"/>';
  b += `<g class="hide-i0">${sun(76, 60, 20)}<path d="M200,40q10,-12 24,-6q8,-10 20,-2q12,0 10,10h-54Z" fill="#fff" opacity=".9"/></g>`;
  b += '<g class="show-i0"><rect x="-1400" y="-1800" width="1760" height="2022" fill="url(#gNight)"/>';
  b += moon(80, 56, 18);
  [
    [36, 116, 5],
    [118, 30, 6],
    [232, 52, 5],
    [300, 24, 4],
    [268, 120, 5],
    [40, 26, 4],
    [214, 150, 4],
  ].forEach(([x, y, r], i) => (b += star(x, y, r, -i * 0.37)));
  b += '</g>';
  // The garden: grass, two bushes, and the post that holds the dark switch.
  b += '<path d="M-1400,196Q-200,186 0,194Q150,184 360,196V222H-1400Z" fill="#8FCB6B" stroke="#6FA94E" stroke-width="3"/>';
  b += '<g><circle cx="38" cy="196" r="22" fill="#6FB257" stroke="#4E8F3C" stroke-width="3"/><circle cx="62" cy="202" r="17" fill="#7DBE62" stroke="#4E8F3C" stroke-width="3"/><circle cx="44" cy="190" r="4" fill="#F27BA8"/><circle cx="62" cy="200" r="3.5" fill="#FFD24A"/></g>';
  b += '<g><circle cx="318" cy="204" r="18" fill="#6FB257" stroke="#4E8F3C" stroke-width="3"/><circle cx="300" cy="208" r="12" fill="#7DBE62" stroke="#4E8F3C" stroke-width="3"/><circle cx="322" cy="198" r="3.5" fill="#F27BA8"/></g>';
  b += '<rect x="156" y="62" width="18" height="160" rx="4" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><path d="M150,64h30l-15,-12Z" fill="#B07A44" stroke="#8A5A2E" stroke-width="2.5" stroke-linejoin="round"/>';
  // The house: a clapboard wall with an eave at the top.
  b += '<rect x="352" y="-1800" width="2600" height="2022" fill="#EFD3A8"/>';
  for (let y = 40; y < 216; y += 20) b += `<path d="M352,${y}H2600" stroke="#DDBB8C" stroke-width="2"/>`;
  b += '<rect x="346" y="-1800" width="14" height="2022" fill="#E3CF9F" stroke="#C9A57A" stroke-width="2"/>';
  b += '<rect x="330" y="-1800" width="2600" height="1826" fill="#8A5A2E"/><path d="M330,26H2600" stroke="#6E4A30" stroke-width="4"/>';
  for (let x = 330; x < 900; x += 24) b += `<path d="M${x},18q12,10 24,0" fill="none" stroke="#6E4A30" stroke-width="2.5"/>`;
  // Mimi's window, lit from inside.
  b += '<rect x="378" y="66" width="88" height="88" rx="8" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect x="384" y="72" width="76" height="76" rx="5" fill="#FFE9A8"/>';
  b += '<path d="M384,72h18q-4,30 4,76h-22Z" fill="#9FC8F0" opacity=".9"/><path d="M460,72h-18q4,30 -4,76h22Z" fill="#9FC8F0" opacity=".9"/>';
  b += '<rect x="372" y="152" width="100" height="9" rx="4" fill="#B07A44" stroke="#8A5A2E" stroke-width="2"/>';
  // The front door, its doorbell, the doormat, and a pot of flowers.
  b += '<rect x="539" y="60" width="102" height="162" rx="6" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/>';
  b += '<rect x="545" y="66" width="90" height="156" fill="#3B2E4A"/><rect class="show-end" x="545" y="66" width="90" height="156" fill="#FFE9A8"/>';
  b += '<g class="leaf"><rect x="545" y="66" width="90" height="156" rx="3" fill="#4F86C6" stroke="#355E94" stroke-width="2.5"/>';
  b += '<circle cx="590" cy="100" r="15" fill="#FFE9A8" stroke="#355E94" stroke-width="3"/><path d="M590,85V115M575,100H605" stroke="#355E94" stroke-width="2.5"/>';
  b += '<rect x="558" y="130" width="64" height="74" rx="5" fill="none" stroke="#355E94" stroke-width="3"/><circle cx="624" cy="148" r="5" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/></g>';
  b += '<circle cx="656" cy="142" r="7" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2"/><circle cx="656" cy="142" r="3.2" fill="#EC5A43"/>';
  b += deck();
  b += '<rect x="548" y="219" width="86" height="11" rx="3" fill="#B07A44" stroke="#8A5A2E" stroke-width="2"/><path d="M556,224.5H626" stroke="#E0AC72" stroke-width="2" stroke-dasharray="5 4"/>';
  b += '<g transform="translate(688,222)"><path d="M-14,0L-17,-24H17L14,0Z" fill="#EC8A5A" stroke="#B85B30" stroke-width="2.5" stroke-linejoin="round"/><path d="M0,-24V-40M0,-30L-9,-38M0,-32L8,-42" stroke="#4E8F3C" stroke-width="2.5" stroke-linecap="round"/><circle cx="-9" cy="-40" r="5" fill="#F27BA8"/><circle cx="8" cy="-44" r="5" fill="#FFD24A"/><circle cx="0" cy="-44" r="5" fill="#B06BD6"/></g>';

  // Grandpa Hedgehog, in front of Mimi: off the mat in the garden, or on it.
  const f = `<g class="gp"><g transform="scale(.9)"><g class="hide-end">${grandpaArt('stand')}</g><g class="show-end">${grandpaArt('wave')}</g></g></g>`;

  const lantern = (on: boolean) =>
    `<path d="M505,82L489,96H521Z" fill="#4A4668" stroke="#2E2C4E" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="491" y="96" width="28" height="32" rx="4" fill="${on ? '#FFE27A' : '#D9D5E4'}" stroke="#4A4668" stroke-width="3"/>` +
    `<path d="M505,96V128M491,112H519" stroke="#4A4668" stroke-width="2" opacity=".55"/>` +
    (on ? '<circle cx="505" cy="112" r="7" fill="#FFF9DC"/>' : '') +
    '<rect x="495" y="128" width="20" height="9" rx="2.5" fill="#4A4668"/>';
  const lamps = litOrNot(0, lantern(true), lantern(false));
  const glow = lampLight(0, 505, 112, 230, 0.85);
  return { defs, back: b, front: f, lamps, glow, top: 18 };
}

// ------------------------------------------------------------------ 2 · the toy cupboard

const COMPARTMENT_X = [476, 550, 624];

function cupboard(): RoomArt {
  let b = WALL;
  b += windowArt(214, 34, 100, 100, '<rect width="100" height="100" fill="url(#gDusk)"/><circle cx="30" cy="80" r="12" fill="#FFE0A0" opacity=".9"/>');
  b += floor();
  b += rug(300, 74, '#5B7BE0');
  // A toy box by the wall, and a ball on the rug.
  b += '<g transform="translate(64,222)"><rect x="-44" y="-46" width="88" height="46" rx="6" fill="#EC5A43" stroke="#B8402E" stroke-width="3"/><path d="M-44,-34H44" stroke="#B8402E" stroke-width="3"/><circle cy="-20" r="7" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/><path d="M-30,-46l6,-12 8,10M18,-46l10,-8 4,8" fill="#2BB3A8" stroke="#1E8A81" stroke-width="2" stroke-linejoin="round"/></g>';
  b += '<g transform="translate(352,224)"><circle r="12" fill="#FFD24A" stroke="#D9A514" stroke-width="2.5"/><path d="M-12,0Q0,-8 12,0M0,-12Q-6,0 0,12" fill="none" stroke="#EC5A43" stroke-width="2.5"/></g>';
  // The cupboard.
  b += '<rect x="462" y="4" width="246" height="14" rx="4" fill="#B07A44" stroke="#8A5A2E" stroke-width="3"/>';
  b += '<rect x="468" y="16" width="234" height="196" rx="6" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/>';
  COMPARTMENT_X.forEach((x) => {
    b += `<rect x="${x}" y="24" width="70" height="102" rx="3" fill="#3B2E4A"/><rect class="show-lit0" x="${x}" y="24" width="70" height="102" rx="3" fill="#FFE9A8"/>`;
    b += `<rect x="${x}" y="76" width="70" height="5" fill="#8A5A2E"/>`;
    b += `<g class="cup-bulb"><circle cx="${x + 35}" cy="31" r="4" fill="#B9B4C9"/><circle class="show-lit0" cx="${x + 35}" cy="31" r="4.5" fill="#FFF3B0" stroke="#E0A812" stroke-width="1.5"/></g>`;
  });
  // The toys: a teddy (Mimi's, taken out at the end), blocks, a ball, a duck and a car.
  b += `<g class="hide-end"><g transform="translate(511,58)"><g class="peek">${teddyArt()}</g></g></g>`;
  b += '<g transform="translate(511,112)"><rect x="-22" y="-12" width="14" height="14" rx="2" fill="#EC5A43"/><rect x="-6" y="-12" width="14" height="14" rx="2" fill="#5B7BE0"/><rect x="-14" y="-26" width="14" height="14" rx="2" fill="#FFD24A"/><rect x="10" y="-12" width="12" height="14" rx="2" fill="#3DB37A"/></g>';
  b += '<g transform="translate(585,60)"><circle r="14" fill="#2BB3A8" stroke="#1E8A81" stroke-width="2.5"/><path d="M-14,0Q0,-9 14,0" fill="none" stroke="#fff" stroke-width="3"/></g>';
  b += '<g transform="translate(585,112)"><rect x="-24" y="-8" width="48" height="10" rx="2" fill="#B06BD6"/><rect x="-20" y="-18" width="40" height="10" rx="2" fill="#FF8F3F"/><rect x="-22" y="-28" width="44" height="10" rx="2" fill="#5B7BE0"/></g>';
  b += '<g transform="translate(659,64)"><g class="peek" style="animation-delay:-1.4s"><ellipse cy="4" rx="16" ry="10" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/><circle cx="9" cy="-8" r="8" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/><path d="M16,-8l7,2 -7,2Z" fill="#FF8F3F"/><circle cx="11" cy="-10" r="1.6" fill="#2B2850"/></g></g>';
  b += '<g transform="translate(659,112)"><rect x="-20" y="-14" width="40" height="12" rx="4" fill="#EC5A43" stroke="#B8402E" stroke-width="2"/><rect x="-10" y="-22" width="20" height="9" rx="3" fill="#9FC8F0" stroke="#B8402E" stroke-width="2"/><circle cx="-11" cy="-1" r="5" fill="#2B2850"/><circle cx="11" cy="-1" r="5" fill="#2B2850"/></g>';
  // In the dark the toys are hard to see.
  COMPARTMENT_X.forEach((x) => (b += `<rect class="hide-lit0" x="${x}" y="24" width="70" height="102" rx="3" fill="#1E1830" opacity=".62"/>`));
  // The doors: each swings open on its hinge (the middle one hinged left, like the left one).
  COMPARTMENT_X.forEach((x, i) => {
    const knob = i === 2 ? x + 10 : x + 60;
    b += `<g class="leaf leaf${i}"><rect x="${x}" y="24" width="70" height="102" rx="3" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/><rect x="${x + 9}" y="34" width="52" height="82" rx="4" fill="none" stroke="#C98A4E" stroke-width="3"/><circle cx="${knob}" cy="76" r="4.5" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/><rect class="shade" x="${x}" y="24" width="70" height="102" rx="3" fill="#8A5A2E"/></g>`;
  });
  b += '<rect x="476" y="134" width="218" height="34" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/><rect x="476" y="172" width="218" height="34" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/>';
  b += '<rect x="565" y="147" width="40" height="8" rx="4" fill="#A8743E"/><rect x="565" y="185" width="40" height="8" rx="4" fill="#A8743E"/>';
  b += '<rect x="474" y="210" width="16" height="12" rx="3" fill="#8A5A2E"/><rect x="680" y="210" width="16" height="12" rx="3" fill="#8A5A2E"/>';

  const socket = '<rect x="496" y="211" width="18" height="10" rx="3" fill="#8E5E38" stroke="#5E3E27" stroke-width="2"/>';
  const lamps = litOrNot(0, socket, socket);
  let glow = lampLight(0, 585, 76, 190, 0.6);
  glow += '<rect class="show-lit0 glowline" x="472" y="20" width="226" height="110" rx="8" fill="none" stroke="#FFE27A" stroke-width="5"/>';
  return { defs: '', back: b, front: '', lamps, glow, top: 4 };
}

// ------------------------------------------------------------------ 3 · the nursery

function nursery(): RoomArt {
  let b = WALL;
  b += windowArt(222, 30, 92, 92, nightSky(92, 92, 3));
  b += floor();
  b += rug(330, 80, '#F27BA8');
  // The big light, hanging from the ceiling, and its light.
  b += '<circle class="show-i0" cx="380" cy="100" r="300" fill="url(#gLamp)" style="--o:.8"/>';
  b += '<path d="M380,-60V42" stroke="#8D87A8" stroke-width="3"/>';
  b += '<g class="hide-i0"><circle cx="380" cy="68" r="8" fill="#E8E4F0" stroke="#9C97BC" stroke-width="2"/></g><g class="show-i0"><circle cx="380" cy="68" r="9" fill="#FFF3B0" stroke="#E0A812" stroke-width="2"/></g>';
  b += '<path d="M350,66Q350,40 380,40Q410,40 410,66Z" fill="#F27BA8" stroke="#C2457A" stroke-width="3" stroke-linejoin="round"/><path d="M362,52Q370,46 380,46" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>';
  // A little shelf with a toy rabbit.
  b += '<rect x="44" y="140" width="80" height="8" rx="3" fill="#B07A44" stroke="#8A5A2E" stroke-width="2"/><g transform="translate(84,140)"><ellipse cy="-12" rx="11" ry="12" fill="#fff" stroke="#C9C3DD" stroke-width="2"/><ellipse cx="-5" cy="-30" rx="3.5" ry="9" fill="#fff" stroke="#C9C3DD" stroke-width="2"/><ellipse cx="5" cy="-30" rx="3.5" ry="9" fill="#fff" stroke="#C9C3DD" stroke-width="2"/><circle cx="-3" cy="-14" r="1.5" fill="#2B2850"/><circle cx="3" cy="-14" r="1.5" fill="#2B2850"/></g>';
  // The cot: posts, rails, a mattress, Peanut (when he's in), then the bars in front of him.
  b += '<rect x="556" y="116" width="12" height="106" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/><rect x="692" y="116" width="12" height="106" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/>';
  b += '<rect x="566" y="180" width="128" height="16" rx="5" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2"/>';
  b += '<g class="show-i1"><g transform="translate(626,170)"><g class="pn-awake">' + peanutArt('awake') + '</g><g class="pn-yawn">' + peanutArt('yawn') + '</g><g class="pn-sleep">' + peanutArt('sleep') + '</g></g>';
  b += '<path d="M612,168Q640,158 676,166L684,184H604Z" fill="#B6D7F2" stroke="#7FA9CF" stroke-width="2" stroke-linejoin="round"/></g>';
  b += '<rect x="560" y="128" width="140" height="9" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/><rect x="560" y="196" width="140" height="8" rx="3" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/>';
  for (let x = 580; x <= 682; x += 17) b += `<path d="M${x},137V196" stroke="#C98A4E" stroke-width="3.5" stroke-linecap="round"/>`;
  b += '<g class="show-end"><text class="zzz" x="660" y="130" font-size="20" fill="#5E5A82">z</text><text class="zzz" style="animation-delay:-1.2s" x="672" y="118" font-size="26" fill="#5E5A82">Z</text></g>';

  const moonLamp = (on: boolean) =>
    `<circle cx="505" cy="150" r="21" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2.5"/>` +
    `<path d="M509,133a17,17 0 1 0 8,30a13,13 0 1 1 -8,-30Z" fill="${on ? '#FFE27A' : '#D9D5E4'}" stroke="${on ? '#D9A514' : '#9C97BC'}" stroke-width="2" stroke-linejoin="round"/>` +
    (on ? '<circle cx="497" cy="146" r="2" fill="#fff"/>' : '') +
    '<rect x="499" y="170" width="12" height="7" rx="2" fill="#C9B48E"/>';
  const lamps = litOrNot(0, moonLamp(true), moonLamp(false));
  const glow = lampLight(0, 505, 150, 170, 0.8);
  return { defs: '', back: b, front: '', lamps, glow, top: 34 };
}

// ------------------------------------------------------------------ 4 · the bedroom (the mock's)

function bedroom(): RoomArt {
  let b = WALL;
  b += windowArt(270, 34, 100, 100, nightSky(100, 100, 7));
  b += `<g transform="translate(470,64)"><rect x="-30" y="-24" width="60" height="48" rx="5" fill="#FFF8E6" stroke="#C98A4E" stroke-width="4"/><g transform="scale(1.3)">${cheese()}</g></g>`;
  b += floor();
  b += '<g transform="translate(40,70)"><rect x="-6" y="-6" width="102" height="158" rx="6" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect width="90" height="152" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2.5"/>';
  b += '<rect x="12" y="14" width="66" height="52" rx="5" fill="none" stroke="#C98A4E" stroke-width="3"/><rect x="12" y="80" width="66" height="58" rx="5" fill="none" stroke="#C98A4E" stroke-width="3"/><circle cx="76" cy="78" r="5.5" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/></g>';
  b += '<g transform="translate(660,168)"><rect width="70" height="54" rx="6" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect x="8" y="10" width="54" height="18" rx="4" fill="#E0AC72" stroke="#A8743E" stroke-width="2"/><circle cx="35" cy="19" r="3" fill="#8A5A2E"/>';
  b += '<rect x="-4" y="-5" width="78" height="8" rx="4" fill="#B07A44" stroke="#8A5A2E" stroke-width="2"/></g>';
  b += rug(300, 80, '#B06BD6');
  // The bed: headboard, foot, mattress and pillow.
  b += '<g transform="translate(420,120)"><rect x="198" y="0" width="24" height="102" rx="8" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect x="-4" y="54" width="14" height="48" rx="5" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/>';
  b += '<rect x="0" y="56" width="214" height="26" rx="8" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2.5"/><rect x="0" y="80" width="214" height="10" rx="3" fill="#B07A44"/>';
  b += '<path d="M168,40Q186,30 206,40Q212,52 204,60Q186,64 166,58Q160,50 168,40Z" fill="#fff" stroke="#C9B48E" stroke-width="2.5"/></g>';

  // The blanket: flat on an empty bed, over Mimi when she's in it.
  let f = '<g class="hide-inbed"><path d="M424,176Q520,168 614,176L614,206Q520,214 424,206Z" fill="#F27BA8" stroke="#C2457A" stroke-width="2.6" stroke-linejoin="round"/><path d="M440,188h20M480,194h20M520,188h20M560,194h20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/></g>';
  f += '<g class="show-inbed"><path d="M424,172Q500,160 572,168Q590,176 600,170Q618,176 614,200L614,206Q520,214 424,206Z" fill="#F27BA8" stroke="#C2457A" stroke-width="2.6" stroke-linejoin="round"/><path d="M440,184h20M480,190h20M520,184h20M560,190h20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/></g>';

  const lamps = litOrNot(0, `<g transform="translate(695,168)">${deskLamp(true)}</g>`, `<g transform="translate(695,168)">${deskLamp(false)}</g>`);
  const glow =
    lampLight(0, 695, 120, 330, 0.75) + '<path class="show-lit0" d="M669,132 L721,132 L747,164 L643,164Z" fill="url(#gCone)" style="--o:1"/>';
  return { defs: '', back: b, front: f, lamps, glow, top: 28 };
}

// ------------------------------------------------------------------ 5 · the kitchen

function kitchen(): RoomArt {
  let b = WALL;
  b += windowArt(214, 40, 96, 96, `<rect width="96" height="96" fill="url(#gDay)"/>${sun(30, 30, 13)}<path d="M50,70q8,-10 20,-5q7,-8 16,-1q10,0 8,8h-44Z" fill="#fff"/>`);
  b += floor();
  // The fridge, with a drawing stuck on it.
  b += '<g transform="translate(30,62)"><rect width="92" height="160" rx="12" fill="#DDE9F6" stroke="#8FAFD0" stroke-width="3"/><path d="M0,58H92" stroke="#8FAFD0" stroke-width="3"/><rect x="76" y="18" width="6" height="26" rx="3" fill="#8FAFD0"/><rect x="76" y="72" width="6" height="40" rx="3" fill="#8FAFD0"/>';
  b += '<rect x="14" y="76" width="40" height="34" rx="2" fill="#fff" stroke="#E3CF9F" stroke-width="2" transform="rotate(-5 34 93)"/><circle cx="26" cy="90" r="6" fill="#FFD24A"/><path d="M18,104l10,-8 8,6 10,-10" fill="none" stroke="#3DB37A" stroke-width="2.5" stroke-linecap="round"/><circle cx="34" cy="74" r="3.5" fill="#EC5A43"/></g>';
  // The sign: two lamps, "2" and "1".
  b += '<rect x="330" y="12" width="372" height="90" rx="16" fill="#FFF8E6" stroke="#C98A4E" stroke-width="4"/><rect x="330" y="12" width="372" height="90" rx="16" fill="none" stroke="#fff" stroke-width="2" opacity=".7" transform="translate(0,3)"/>';
  b += `<text x="452" y="78" text-anchor="middle" font-size="54" fill="${INK}">2</text><text x="672" y="78" text-anchor="middle" font-size="54" fill="${INK}">1</text>`;
  // The table, with its plates, and Mimi's chair behind it.
  b += '<rect x="476" y="118" width="58" height="60" rx="10" fill="#C98A4E" stroke="#8A5A2E" stroke-width="3"/><rect x="486" y="128" width="38" height="12" rx="4" fill="#E0AC72"/>';

  let f = '<rect x="404" y="160" width="202" height="14" rx="5" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2.5"/>';
  f += '<path d="M406,172H604L598,188H412Z" fill="#9FC8F0" stroke="#5E93C8" stroke-width="2.5" stroke-linejoin="round"/>';
  for (let x = 420; x < 600; x += 22) f += `<circle cx="${x}" cy="180" r="2.6" fill="#fff"/>`;
  f += '<rect x="416" y="186" width="12" height="36" rx="4" fill="#C98A4E" stroke="#8A5A2E" stroke-width="2.5"/><rect x="582" y="186" width="12" height="36" rx="4" fill="#C98A4E" stroke="#8A5A2E" stroke-width="2.5"/>';
  [455, 555].forEach((x, i) => {
    f += `<ellipse cx="${x}" cy="160" rx="32" ry="8" fill="#fff" stroke="#C9C3DD" stroke-width="2.5"/><ellipse cx="${x}" cy="159" rx="20" ry="4.5" fill="none" stroke="#E3E0EC" stroke-width="2"/>`;
    f += `<g class="cheese-on cheese${i}"><g class="show-i${i}"><g transform="translate(${x},148) scale(1.05)">${cheese()}</g></g></g>`;
  });

  const bulb = (x: number, on: boolean) => `<g transform="translate(${x - 38.4},30) scale(2.4)">${bulbArt(on)}</g>`;
  const lamps = litOrNot(0, bulb(395, true), bulb(395, false)) + litOrNot(1, bulb(615, true), bulb(615, false));
  const glow = lampLight(0, 395, 62, 110, 0.85) + lampLight(1, 615, 62, 110, 0.85);
  return { defs: '', back: b, front: f, lamps, glow, top: 12 };
}

const ROOMS: Readonly<Record<Room, () => RoomArt>> = { porch, cupboard, nursery, bedroom, kitchen };

export function roomArt(level: Level): RoomArt {
  return ROOMS[level.room]();
}

// ------------------------------------------------------------------ the dark, and where Mimi stands

/** How dark the room is (the overlay's opacity), with the inputs and lamps as they are. */
export function darkness(level: Level, way: readonly boolean[], lamps: readonly (boolean | null)[]): number {
  const lit = !!lamps[0];
  switch (level.room) {
    case 'porch':
      return way[0] ? (lit ? 0.3 : 0.55) : 0;
    case 'nursery':
      return way[0] ? 0 : lit ? 0.3 : 0.5;
    case 'bedroom':
      return lit ? 0 : 0.55;
    default:
      return 0;
  }
}

/** Mimi's places in each room. */
const SPOTS: Readonly<Record<Room, Readonly<Record<string, MimiSpot>>>> = {
  porch: {
    window: { x: 422, y: 182, s: 0.62, clip: 'clipWin', bubble: [-56, -62] },
    door: { x: 616, y: 222, s: 0.8, bubble: [34, -110] },
  },
  cupboard: {
    d0: { x: 512, y: 222, s: 0.86, bubble: [-40, -104] },
    d1: { x: 585, y: 222, s: 0.86, bubble: [-40, -104] },
    d2: { x: 657, y: 222, s: 0.86, bubble: [-40, -104] },
  },
  nursery: {
    big: { x: 262, y: 222, s: 0.86, bubble: [38, -112] },
    mid: { x: 330, y: 222, s: 0.86, bubble: [38, -112] },
    cot: { x: 432, y: 222, s: 0.86, bubble: [-38, -112] },
  },
  bedroom: {
    door: { x: 228, y: 222, s: 0.86, bubble: [30, -118] },
    bed: { x: 598, y: 198, s: 0.78, bubble: [-34, -96] },
  },
  kitchen: {
    table: { x: 505, y: 200, s: 0.86, bubble: [-62, -84] },
  },
};

/** Where Mimi is for each way when a whole way is set at once (level 4: where that way happens in her evening). */
const ROW_AT: Readonly<Partial<Record<Room, readonly string[]>>> = {
  bedroom: ['door', 'door', 'bed', 'bed'],
};

/**
 * Where Mimi stands: where the last change happened. `last` is the input
 * flipped last (null at the start); `byWay` says a whole way was set at once.
 */
export function mimiPlace(level: Level, last: number | null, way: number, byWay: boolean, end: boolean): string {
  switch (level.room) {
    case 'porch':
      return end ? 'door' : 'window';
    case 'cupboard':
      return end ? 'd1' : `d${last ?? 1}`;
    case 'nursery':
      return end ? 'cot' : last === null ? 'mid' : last === 0 ? 'big' : 'cot';
    case 'bedroom': {
      const rows = ROW_AT.bedroom as readonly string[];
      if (byWay) return rows[way] ?? 'door';
      return last === 1 ? 'bed' : 'door';
    }
    default:
      return 'table';
  }
}

export function mimiSpot(level: Level, place: string): MimiSpot {
  const spots = SPOTS[level.room];
  return spots[place] ?? Object.values(spots)[0];
}
