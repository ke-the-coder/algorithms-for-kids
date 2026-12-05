/**
 * The small drawings, from the mock: the pieces (pointing up: wires in at the
 * bottom, out at the top), wires, switches and their badges, bulbs, cheese,
 * Mimi's bubble and the confetti. Each returns SVG markup; the origin is the
 * thing's middle unless it says otherwise.
 */
import type { Badge, Piece } from '../logic/types';

export const INK = '#2B2850';

export const PIECE_COLOURS: Readonly<Record<Piece, readonly [string, string]>> = {
  AND: ['#5B7BE0', '#3F5BB8'],
  OR: ['#2BB3A8', '#1E8A81'],
  NOT: ['#B06BD6', '#8546AD'],
  XOR: ['#F2B417', '#B8860B'],
};

const OR_BODY = 'M-44,36 Q0,20 44,36 Q42,-10 0,-38 Q-42,-10 -44,36 Z';

export function gatePath(piece: Piece): string {
  if (piece === 'AND') return 'M-44,36 L-44,-2 A44,36 0 0 1 44,-2 L44,36 Z';
  if (piece === 'OR') return OR_BODY;
  if (piece === 'XOR') return 'M-40,28 Q0,13 40,28 Q38,-14 0,-38 Q-38,-14 -40,28 Z';
  return 'M-24,22 L24,22 L0,-14 Z';
}

/** XOR's second curved line, behind the OR shape: the real symbol. */
const XOR_BACK = 'M-40,38 Q0,23 40,38';

/**
 * A piece, pointing up. `label` is drawn on it (in ink on gold XOR, white on
 * the others). The glow is always there and shows when a parent has `.on`.
 */
export function pieceArt(piece: Piece, label: string, zh: boolean, withGlow = true): string {
  const [fill, edge] = PIECE_COLOURS[piece];
  let s = '';
  if (piece === 'NOT') {
    if (withGlow) s += '<circle class="glow" r="38" fill="url(#gGlow)"/>';
    s += `<circle r="27" fill="#F4EAFB" stroke="${edge}" stroke-width="3"/>`;
    s += `<path d="${gatePath(piece)}" fill="${fill}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/><circle cy="-19" r="5.5" fill="${fill}" stroke="${edge}" stroke-width="3"/>`;
    if (label) s += `<text y="${zh ? 16.5 : 15}" text-anchor="middle" font-size="${zh ? 15 : 10.5}" fill="#fff">${label}</text>`;
    return s;
  }
  const body = gatePath(piece);
  if (withGlow) {
    s += `<path class="glow" d="${body}" fill="none" stroke="#FFE27A" stroke-width="16" stroke-linejoin="round" opacity=".85"/>`;
    if (piece === 'XOR') s += `<path class="glow" d="${XOR_BACK}" fill="none" stroke="#FFE27A" stroke-width="14" stroke-linecap="round" opacity=".85"/>`;
  }
  if (piece === 'XOR') s += `<path d="${XOR_BACK}" fill="none" stroke="${edge}" stroke-width="5" stroke-linecap="round"/>`;
  s += `<path d="${body}" transform="translate(0,4)" fill="${edge}" opacity=".45"/>`;
  s += `<path d="${body}" fill="${fill}" stroke="${edge}" stroke-width="3.2" stroke-linejoin="round"/>`;
  s += `<path d="${piece === 'AND' ? 'M-34,-4A34,26 0 0 1 0,-30' : 'M-28,10Q-24,-10 -6,-26'}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>`;
  if (label) {
    const ink = piece === 'XOR';
    const size = zh ? (label.length > 1 ? 22 : 30) : label.length > 2 ? 18 : 21;
    s += `<text y="${zh ? (label.length > 1 ? 12 : 20) : piece === 'XOR' ? 12 : 17}" text-anchor="middle" font-size="${size}" fill="${ink ? INK : '#fff'}">${label}</text>`;
  }
  return s;
}

/** The view box that holds any piece: the toolbox, captions and the counter use it. */
export const PIECE_VIEWBOX = '-50 -42 100 84';

/** A piece on its own, for buttons and cards: NOT is scaled up to match the others. */
export function pieceIcon(piece: Piece): string {
  return piece === 'NOT' ? `<g transform="scale(1.45)">${pieceArt(piece, '', false, false)}</g>` : pieceArt(piece, '', false, false);
}

/** A wire, drawn plain: grey when off, yellow with sparks when on. For the map and the legend. */
export function cable(d: string, on: boolean): string {
  if (on)
    return (
      `<path d="${d}" fill="none" stroke="#C98A0E" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="#FFD24A" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path class="spark" d="${d}" fill="none" stroke="#FFF9DC" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 16"/>`
    );
  return (
    `<path d="${d}" fill="none" stroke="#4A4668" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#9C97BC" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

/** A wire in the scene: its colours come from the stylesheet, so it can light up in place (`.wire.on`). */
export function liveCable(d: string): string {
  return `<path class="w-ol" d="${d}"/><path class="w-core" d="${d}"/><path class="w-spark" d="${d}"/>`;
}

export function plug(on: boolean): string {
  return `<circle r="7" fill="${on ? '#FFD24A' : '#9C97BC'}" stroke="${on ? '#C98A0E' : '#4A4668'}" stroke-width="2.5"/>`;
}

// ------------------------------------------------------------------ badges

const BADGE_ICONS: Readonly<Record<Badge, string>> = {
  door: '<rect x="-8" y="-11" width="16" height="22" rx="2" fill="#C98A4E" stroke="#8A5A2E" stroke-width="2"/><rect x="-5" y="-8" width="10" height="7" rx="1" fill="#E0AC72"/><circle cx="4.5" cy="2.5" r="1.8" fill="#FFD24A"/>',
  bed: '<path d="M-12,8V-8M12,8V0" stroke="#8A5A2E" stroke-width="2.6" stroke-linecap="round"/><rect x="-12" y="-1" width="24" height="6" rx="2" fill="#F27BA8" stroke="#C2457A" stroke-width="1.6"/><rect x="-10" y="-6" width="8" height="5" rx="2" fill="#fff" stroke="#C9B48E" stroke-width="1.4"/>',
  moon: '<path d="M3,-12a12,12 0 1 0 9,19a10,10 0 1 1 -9,-19Z" fill="#FFD24A" stroke="#D9A514" stroke-width="1.6" stroke-linejoin="round"/><path d="M9,-9l1,3 3,1 -3,1 -1,3 -1,-3 -3,-1 3,-1Z" fill="#5B7BE0"/>',
  mat: '<rect x="-13" y="-6" width="26" height="13" rx="3" fill="#B07A44" stroke="#8A5A2E" stroke-width="1.8"/><path d="M-9,-2.5h18M-9,1h18M-9,4.5h18" stroke="#E0AC72" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="-4" cy="-10" rx="2.6" ry="3.4" fill="#8A5A2E"/><ellipse cx="4" cy="-12" rx="2.6" ry="3.4" fill="#8A5A2E"/>',
  doorL: cupboardBadge(0),
  doorM: cupboardBadge(1),
  doorR: cupboardBadge(2),
  bigLight:
    '<path d="M0,-14V-7" stroke="#8D87A8" stroke-width="2.2" stroke-linecap="round"/><path d="M-12,3Q-12,-8 0,-8Q12,-8 12,3Z" fill="#F27BA8" stroke="#C2457A" stroke-width="1.8" stroke-linejoin="round"/><circle cy="6" r="4.5" fill="#FFE27A" stroke="#D9A514" stroke-width="1.5"/><path d="M-9,11l-3,3M9,11l3,3M0,13v4" stroke="#E0A812" stroke-width="1.8" stroke-linecap="round"/>',
  cot: '<rect x="-12" y="-6" width="24" height="15" rx="2" fill="#E9D3EE" stroke="#8A5A2E" stroke-width="1.8"/><path d="M-12,-8V12M12,-8V12M-6,-6V7M0,-6V7M6,-6V7" stroke="#8A5A2E" stroke-width="2" stroke-linecap="round"/><rect x="-11" y="4" width="22" height="4" rx="1.5" fill="#FFF1B0"/>',
  plateL: plateBadge(0),
  plateR: plateBadge(1),
};

function cupboardBadge(which: number): string {
  let s = '<rect x="-12" y="-12" width="24" height="21" rx="2.5" fill="#C98A4E" stroke="#8A5A2E" stroke-width="1.8"/>';
  for (let i = 0; i < 3; i += 1) {
    const x = -10.5 + i * 7;
    s +=
      i === which
        ? `<rect x="${x}" y="-10.5" width="7" height="13" fill="#FFE27A"/><path d="M${x},-10.5 l-3,1.5 v12 l3,-1.5Z" fill="#E0AC72" stroke="#8A5A2E" stroke-width="1"/>`
        : `<rect x="${x + 0.5}" y="-10.5" width="6" height="13" rx="1" fill="#E0AC72" stroke="#A8743E" stroke-width="1"/>`;
  }
  const ax = -7 + which * 7;
  s += `<path d="M${ax},15.5V10.5M${ax - 3},13l3,-3 3,3" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s;
}

function plateBadge(which: number): string {
  let s = '';
  for (let i = 0; i < 2; i += 1) {
    const x = i === 0 ? -6.5 : 6.5;
    const mine = i === which;
    s += `<ellipse cx="${x}" cy="3" rx="${mine ? 8.5 : 6}" ry="${mine ? 4.6 : 3.3}" fill="${mine ? '#fff' : '#ECE7F3'}" stroke="${mine ? '#8D87A8' : '#C9C3DD'}" stroke-width="1.6"/>`;
    if (mine) s += `<g transform="translate(${x},-3) scale(.42)">${cheese()}</g>`;
  }
  return s;
}

/** An input's round badge (paper disc with its picture). */
export function badgeArt(badge: Badge): string {
  return `<circle r="17" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="3"/>${BADGE_ICONS[badge]}`;
}

export function badgeIcon(badge: Badge): string {
  return BADGE_ICONS[badge];
}

// ------------------------------------------------------------------ switches, bulbs and lamps

/**
 * A light switch on the wall. Origin = the middle of its plate. The knob
 * slides up when its parent has `.on` (see the stylesheet); the badge above
 * says what it is.
 */
export function switchArt(badge: Badge): string {
  let s = '<rect x="-26" y="-36" width="52" height="72" rx="11" fill="#FFF8E6" stroke="#C9B48E" stroke-width="3"/>';
  s += '<rect x="-26" y="-36" width="52" height="72" rx="11" fill="none" stroke="#fff" stroke-width="1.5" transform="translate(0,-2)" opacity=".7"/>';
  s += '<rect x="-10" y="-24" width="20" height="48" rx="10" fill="#4A4668"/>';
  s += '<circle class="sw-glow" cy="-12" r="16" fill="url(#gGlow)"/>';
  s += '<g class="knob"><circle cy="12" r="10.5" class="knob-ball" stroke-width="2.5"/><circle cx="-3" cy="9" r="3" fill="#fff" opacity=".55"/></g>';
  s += `<g transform="translate(0,-56) scale(.9)">${badgeArt(badge)}</g>`;
  return s;
}

/** A switch drawn as it is (for the map). */
export function switchStill(on: boolean, badge: Badge): string {
  let s = '<rect x="-26" y="-36" width="52" height="72" rx="11" fill="#FFF8E6" stroke="#C9B48E" stroke-width="3"/>';
  s += '<rect x="-10" y="-24" width="20" height="48" rx="10" fill="#4A4668"/>';
  if (on) s += '<circle cy="-12" r="16" fill="url(#gGlow)"/>';
  s += `<circle cy="${on ? -12 : 12}" r="10.5" fill="${on ? '#FFD24A' : '#E8E4F0'}" stroke="${on ? '#C98A0E' : '#9C97BC'}" stroke-width="2.5"/>`;
  s += `<g transform="translate(0,-56) scale(.9)">${badgeArt(badge)}</g>`;
  return s;
}

export function miniSwitch(on: boolean): string {
  return `<svg class="sw" viewBox="0 0 24 34" aria-hidden="true" focusable="false"><rect x="2" y="2" width="20" height="30" rx="6" fill="#FFF8E6" stroke="#C9B48E" stroke-width="2"/><rect x="8" y="7" width="8" height="20" rx="4" fill="#4A4668"/><circle cx="12" cy="${on ? 12 : 22}" r="5.2" fill="${on ? '#FFD24A' : '#E8E4F0'}" stroke="${on ? '#C98A0E' : '#9C97BC'}" stroke-width="1.8"/></svg>`;
}

/** A bulb in a 32 × 32 box. */
export function bulbArt(on: boolean): string {
  let s = '';
  if (on)
    s +=
      '<circle cx="16" cy="13" r="14" fill="url(#gGlow)"/><path d="M16,0.5v2.6M4.5,5l2,2M27.5,5l-2,2M1.5,15h2.6M28,15h2.6" stroke="#E0A812" stroke-width="2" stroke-linecap="round"/>';
  s += `<path d="M16,5.5a8,8 0 0 0-4.8,14.4c.9.7 1.4 1.5 1.4 2.6h6.8c0-1.1.5-1.9 1.4-2.6A8,8 0 0 0 16,5.5Z" fill="${on ? '#FFE27A' : '#D9D5E4'}" stroke="${on ? '#C98A0E' : '#8D87A8'}" stroke-width="1.8"/>`;
  s += '<rect x="12.4" y="23.5" width="7.2" height="5.5" rx="1.6" fill="#8D87A8"/>';
  return s;
}

export function miniBulb(on: boolean, cls = 'bl'): string {
  return `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${bulbArt(on)}</svg>`;
}

/** The desk lamp. Origin = the middle of its base. */
export function deskLamp(on: boolean): string {
  let s = '<ellipse cy="0" rx="22" ry="6" fill="#6E5A8A" stroke="#4E3F66" stroke-width="2"/><path d="M0,-2V-34" stroke="#6E5A8A" stroke-width="5" stroke-linecap="round"/>';
  s += `<circle cy="-34" r="7.5" fill="${on ? '#FFF3B0' : '#B9B4C9'}" stroke="${on ? '#E0A812' : '#8D87A8'}" stroke-width="2"/>`;
  s += `<path d="M-27,-36 L27,-36 L17,-64 L-17,-64Z" fill="${on ? '#FFE58A' : '#8FD3C8'}" stroke="${on ? '#D9A514' : '#4E9E92'}" stroke-width="2.8" stroke-linejoin="round"/>`;
  s += '<path d="M-20,-42 L20,-42" stroke="#fff" stroke-width="2.5" opacity=".5" stroke-linecap="round"/>';
  return s;
}

export function cheese(): string {
  return '<path d="M-14,8 L14,8 L14,-4 L-14,-8Z" fill="#FFD24A" stroke="#D9A514" stroke-width="2.2" stroke-linejoin="round"/><path d="M-14,-8 L8,-14 L14,-4Z" fill="#FFE58A" stroke="#D9A514" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-5" cy="1" r="2.6" fill="#E8B21C"/><circle cx="6" cy="3" r="1.8" fill="#E8B21C"/>';
}

/** Mimi's bubble: a lit bulb (too bright), a dark "?" (too dark), or a number with a "?" (level 5). */
export function bubbleArt(kind: 'bright' | 'dark' | 'num', text = ''): string {
  let s =
    '<path d="M-6,22 L-14,36 L6,24Z" fill="#fff" stroke="#C9C5DA" stroke-width="2" stroke-linejoin="round"/><circle r="25" fill="#fff" stroke="#C9C5DA" stroke-width="2.5"/>';
  if (kind === 'bright') s += `<g transform="translate(-16,-16)">${bulbArt(true)}</g>`;
  else if (kind === 'dark') s += '<circle r="17" fill="#2E3466"/><text y="8" text-anchor="middle" font-size="24" fill="#fff">?</text>';
  else s += `<text y="9" text-anchor="middle" font-size="24" fill="#EC5A43">${text}?</text>`;
  return s;
}

/** Confetti with little bulbs in it. */
export function confetti(): string {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const cols = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#5B7BE0', '#2BB3A8', '#B06BD6', '#FFFFFF'];
  let s = '';
  for (let i = 0; i < 40; i += 1) {
    const x = Math.round(-160 + rnd() * 1100);
    const rest = Math.round(60 + rnd() * 500);
    const dur = (3.6 + rnd() * 3.4).toFixed(2);
    const del = (-rnd() * 7).toFixed(2);
    const rot = Math.round(rnd() * 360);
    const c = cols[i % cols.length];
    const st = ` style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${del}s"`;
    const shape =
      i % 5 === 0
        ? `<g class="conf"${st}><g transform="translate(-10,-10) scale(.65)">${bulbArt(true)}</g></g>`
        : i % 3 === 0
          ? `<circle class="conf" r="7" fill="${c}"${st}/>`
          : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}"${st}/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}

/** The game's logo: a lit desk lamp at night. In a 48 × 48 box. */
export function logoArt(): string {
  return (
    '<rect width="48" height="48" fill="#2E3466"/><circle cx="24" cy="22" r="20" fill="url(#gGlow)"/><path d="M14,40 L34,40" stroke="#E3CF9F" stroke-width="3" stroke-linecap="round"/>' +
    `<g transform="translate(24,39) scale(.52)">${deskLamp(true)}</g><circle cx="9" cy="10" r="1.6" fill="#fff"/><circle cx="40" cy="8" r="1.3" fill="#fff"/><circle cx="38" cy="18" r="1" fill="#fff"/>`
  );
}
