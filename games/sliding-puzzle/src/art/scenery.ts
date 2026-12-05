/**
 * Everything around the friends, from the approved mock: each level's photo
 * (its sky, sun, rainbow, clouds, grass and flowers), the meadow, the wooden
 * frame on its easel feet, the photo to take on its easel, the badges and
 * arrows on the friends, the ±1 pills, sparkles and confetti, and the logo.
 */
import type { Level } from '../logic/levels';
import { squares } from '../logic/levels';
import type { Board } from '../logic/rules';
import { INK, portrait, q } from './characters';

/** Picture units per square of a photo. */
export const CELL = 120;

const THEMES = [
  { s0: '#86CDEE', s1: '#DDF3FB', g: '#8CCB6E', g2: '#74B85A', sun: '#FFD24A' },
  { s0: '#7CC8EE', s1: '#D2F0FA', g: '#7CC66A', g2: '#62AE52', sun: '#FFD24A' },
  { s0: '#F6A99B', s1: '#FFE7BE', g: '#A2C86A', g2: '#86B052', sun: '#FF9A3F' },
  { s0: '#93D4E6', s1: '#E2F6F1', g: '#6FC0A8', g2: '#4FA88C', sun: '#FFE07A' },
];
const RAINBOW = ['#F26B6B', '#F7A54A', '#F7DC5A', '#7CCB6B', '#5DADE2', '#9C7BD8'];

/**
 * A level's photo, without anyone in it, in picture units (120 per square).
 * Each friend's square shows its own piece of it, so the rainbow is broken
 * while the friends are scattered and joins up as they get home.
 */
export function backdrop(level: Level): string {
  const W = level.cols * CELL;
  const H = level.rows * CELL;
  const th = THEMES[level.sky];
  const id = level.id;
  const cx = W / 2;
  const cy = H * 1.04;
  const r0 = Math.min(W * 0.47, H * 0.98);
  let s = `<linearGradient id="bdSky-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="${th.s0}"/><stop offset="1" stop-color="${th.s1}"/></linearGradient>`;
  s += `<rect width="${W}" height="${H}" fill="url(#bdSky-${id})"/>`;
  s += `<g transform="translate(26,26)"><circle r="17" fill="${th.sun}"/><g stroke="${th.sun}" stroke-width="4" stroke-linecap="round">`;
  for (let a = 0; a < 8; a += 1) {
    const an = (a * Math.PI) / 4;
    s += `<path d="M${q(Math.cos(an) * 24)} ${q(Math.sin(an) * 24)}L${q(Math.cos(an) * 31)} ${q(Math.sin(an) * 31)}"/>`;
  }
  s += '</g></g><g fill="none" stroke-width="11" opacity=".9">';
  RAINBOW.forEach((c, k) => {
    const r = r0 - k * 10.5;
    s += `<path d="M${q(cx - r)} ${q(cy)}A${q(r)} ${q(r)} 0 0 1 ${q(cx + r)} ${q(cy)}" stroke="${c}"/>`;
  });
  s += '</g>';
  const cloud = (x: number, y: number, sc: number) =>
    `<g transform="translate(${q(x)},${q(y)}) scale(${sc})" fill="#fff"><ellipse cx="0" cy="6" rx="34" ry="12"/><circle cx="-14" cy="0" r="12"/><circle cx="6" cy="-4" r="15"/><circle cx="22" cy="3" r="10"/></g>`;
  s += cloud(W - 40, 30, 0.8) + cloud(W * 0.42, H * 0.2, 0.55);
  s += `<path d="M0 ${H - 34}C${q(W * 0.25)} ${H - 46} ${q(W * 0.5)} ${H - 24} ${q(W * 0.75)} ${H - 38}S${W} ${H - 30} ${W} ${H - 36}V${H}H0Z" fill="${th.g}"/>`;
  s += `<path d="M0 ${H - 12}C${q(W * 0.3)} ${H - 20} ${q(W * 0.6)} ${H - 6} ${W} ${H - 14}V${H}H0Z" fill="${th.g2}"/>`;
  const fl = ['#FFFFFF', '#FFD24A', '#F7A8C4'];
  for (let i = 0; i < level.cols * 3; i += 1) {
    const fx = 18 + (i * (W - 36)) / (level.cols * 3 - 1);
    const fy = H - 18 + ((i * 7) % 9) - 4;
    s += `<g transform="translate(${q(fx)},${q(fy)})"><circle r="4.2" fill="${fl[i % 3]}"/><circle r="1.8" fill="#F5A524"/></g>`;
  }
  return `<g id="bd-${id}">${s}</g>`;
}

/** The finished photo: the backdrop, everyone happy in their spot, Owl in the last one. `w`: drawn width. */
export function photo(level: Level, w: number, lines: boolean): string {
  const sc = w / (level.cols * CELL);
  const n = squares(level);
  let s = `<g transform="scale(${Math.round(sc * 1000) / 1000})"><use href="#bd-${level.id}"/>`;
  for (let i = 0; i < n; i += 1) {
    const id = i < n - 1 ? level.friends[i] : 'owl';
    s += `<g transform="translate(${(i % level.cols) * CELL + 60},${Math.floor(i / level.cols) * CELL + 64})">${portrait(id, 'home')}</g>`;
  }
  if (lines) {
    s += '<g stroke="#fff" stroke-width="3" opacity=".55">';
    for (let c = 1; c < level.cols; c += 1) s += `<path d="M${c * CELL} 0V${level.rows * CELL}"/>`;
    for (let r = 1; r < level.rows; r += 1) s += `<path d="M0 ${r * CELL}H${level.cols * CELL}"/>`;
    s += '</g>';
  }
  return `${s}</g>`;
}

let clips = 0;

/** A stand-alone photo for cards and the album, with its own clip so it can sit anywhere; `frame` makes it a polaroid. */
export function photoSvg(level: Level, w: number, frame: boolean): string {
  const H = (w * level.rows) / level.cols;
  const id = `pc${clips++}`;
  if (!frame)
    return `<svg viewBox="0 0 ${q(w)} ${q(H)}" aria-hidden="true"><clipPath id="${id}"><rect width="${q(w)}" height="${q(H)}" rx="10"/></clipPath><g clip-path="url(#${id})">${photo(level, w, true)}</g></svg>`;
  const p = 8;
  const PW = w + 2 * p;
  const PH = H + p + 30;
  return (
    `<svg viewBox="0 0 ${q(PW)} ${q(PH)}" aria-hidden="true"><rect width="${q(PW)}" height="${q(PH)}" rx="5" fill="#fff"/><clipPath id="${id}"><rect width="${q(w)}" height="${q(H)}"/></clipPath>` +
    `<g transform="translate(${p},${p})" clip-path="url(#${id})">${photo(level, w, false)}</g>` +
    `<path d="M${q(PW / 2 - 30)} ${q(PH - 15)}q15-8 30 0t30 0" fill="none" stroke="#C9C4DE" stroke-width="3" stroke-linecap="round"/></svg>`
  );
}

/** A little picture of the frame for the map: each friend's head, on light green when they are in their spot. */
export function miniBoard(level: Level, board: Board, w: number, ring: string | null): string {
  const c = w / level.cols;
  const h = c * level.rows;
  let o = `<rect x="${q(-w / 2 - 3)}" y="${q(-h / 2 - 3)}" width="${q(w + 6)}" height="${q(h + 6)}" rx="8" fill="#5B4033"/>`;
  board.forEach((k, i) => {
    const x = -w / 2 + (i % level.cols) * c;
    const y = -h / 2 + Math.floor(i / level.cols) * c;
    if (!k) {
      o += `<rect x="${q(x + 2)}" y="${q(y + 2)}" width="${q(c - 4)}" height="${q(c - 4)}" rx="4" fill="#4A3329"/>`;
      return;
    }
    const home = k === i + 1;
    o += `<rect x="${q(x + 1.5)}" y="${q(y + 1.5)}" width="${q(c - 3)}" height="${q(c - 3)}" rx="4" fill="${home ? '#D8F2C9' : '#DDF1FA'}"/>`;
    o += `<svg x="${q(x + 1.5)}" y="${q(y + 1.5)}" width="${q(c - 3)}" height="${q(c - 3)}" viewBox="-60 -56 120 120"><use href="#m-${level.friends[k - 1]}"/></svg>`;
  });
  if (ring) o += `<rect x="${q(-w / 2 - 6)}" y="${q(-h / 2 - 6)}" width="${q(w + 12)}" height="${q(h + 12)}" rx="10" fill="none" stroke="${ring}" stroke-width="5"/>`;
  return o;
}

/** Gradients the scene uses, for a ground line at `gy`. */
export function sceneDefs(gy: number, tile: number): string {
  return (
    `<linearGradient id="gSky" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2="${gy}"><stop offset="0" stop-color="#6EC2EA"/><stop offset=".7" stop-color="#A8DDF4"/><stop offset="1" stop-color="#DDF2FA"/></linearGradient>` +
    `<linearGradient id="gGrass" gradientUnits="userSpaceOnUse" x1="0" y1="${gy}" x2="0" y2="${gy + 300}"><stop offset="0" stop-color="#8CCB6E"/><stop offset="1" stop-color="#6FB45A"/></linearGradient>` +
    '<linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0A86C"/><stop offset="1" stop-color="#B97A45"/></linearGradient>' +
    '<radialGradient id="gFlash"><stop offset="0" stop-color="#FFFBE0" stop-opacity=".95"/><stop offset="1" stop-color="#FFFBE0" stop-opacity="0"/></radialGradient>' +
    `<clipPath id="tclip"><rect width="${tile}" height="${tile}" rx="${q(tile * 0.1)}"/></clipPath>`
  );
}

/** The meadow: sky, a slowly turning sun, drifting clouds, hills, round trees, grass and flowers. It bleeds far past the edges. */
export function meadow(gy: number, sun: readonly [number, number]): string {
  let s = `<rect x="-1500" y="-2000" width="4200" height="${2000 + gy + 30}" fill="url(#gSky)"/>`;
  s += `<g transform="translate(${sun[0]},${sun[1]})"><circle r="80" fill="#FFF3C4" opacity=".55"/><g class="spin"><g stroke="#FFD24A" stroke-width="7" stroke-linecap="round">`;
  for (let i = 0; i < 12; i += 1) {
    const an = (i * Math.PI) / 6;
    s += `<path d="M${q(Math.cos(an) * 54)} ${q(Math.sin(an) * 54)}L${q(Math.cos(an) * 68)} ${q(Math.sin(an) * 68)}"/>`;
  }
  s += '</g></g><circle r="42" fill="#FFD24A"/></g>';
  const cloud = (x: number, y: number, sc: number, d: number) =>
    `<g transform="translate(${x},${y}) scale(${sc})"><g class="drift" style="animation-delay:-${d}s" fill="#fff" opacity=".95"><ellipse cx="0" cy="10" rx="70" ry="20"/><circle cx="-30" cy="0" r="24"/><circle cx="8" cy="-10" r="32"/><circle cx="42" cy="4" r="20"/></g></g>`;
  s += cloud(-120, 110, 1, 0) + cloud(330, 70, 0.75, 4) + cloud(820, 120, 0.9, 8) + cloud(1340, 90, 1, 2) + cloud(560, -80, 1.1, 6);
  s += `<path d="M-1500 ${gy + 10}V${gy - 40}C-900 ${gy - 110} -500 ${gy - 90} -200 ${gy - 50}C100 ${gy - 120} 380 ${gy - 110} 620 ${gy - 56}C860 ${gy - 120} 1100 ${gy - 118} 1360 ${gy - 50}C1700 ${gy - 110} 2100 ${gy - 90} 2700 ${gy - 40}V${gy + 10}Z" fill="#A8D98C"/>`;
  const tree = (x: number, y: number, sc: number) =>
    `<g transform="translate(${x},${y}) scale(${sc})"><rect x="-7" y="-40" width="14" height="44" rx="5" fill="#8A5A36"/><circle cx="0" cy="-62" r="34" fill="#5FAE5A"/><circle cx="-22" cy="-46" r="22" fill="#5FAE5A"/><circle cx="22" cy="-48" r="22" fill="#5FAE5A"/><circle cx="-8" cy="-74" r="14" fill="#7CC66A"/></g>`;
  s += tree(-260, gy - 30, 1.1) + tree(-40, gy - 10, 0.8) + tree(1250, gy - 24, 1) + tree(1420, gy - 8, 0.85) + tree(850, gy - 50, 0.55) + tree(420, gy - 56, 0.5);
  s += `<rect x="-1500" y="${gy}" width="4200" height="1600" fill="url(#gGrass)"/>`;
  s += `<path d="M-1500 ${gy}C-800 ${gy - 14} 0 ${gy + 10} 600 ${gy - 6}S2000 ${gy + 8} 2700 ${gy - 4}" fill="none" stroke="#A5DB8A" stroke-width="6"/>`;
  const fl = ['#FFFFFF', '#FFD24A', '#F7A8C4', '#BBA3F0'];
  for (let i = 0; i < 40; i += 1) {
    const x = -600 + ((i * 197) % 2400);
    const y = gy + 24 + ((i * 61) % 170);
    s += `<g transform="translate(${x},${y})"><circle r="5" fill="${fl[i % 4]}"/><circle r="2.2" fill="#F5A524"/></g>`;
  }
  for (let i = 0; i < 26; i += 1) {
    const tx = -500 + ((i * 263) % 2200);
    const ty = gy + 40 + ((i * 89) % 150);
    s += `<path transform="translate(${tx},${ty})" d="M-8 0q1-9-3-14M0 0v-16M8 0q-1-9 3-14" fill="none" stroke="#5FA64E" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  return s;
}

export interface FrameBox {
  readonly x0: number;
  readonly y0: number;
  readonly width: number;
  readonly height: number;
  readonly pad: number;
  readonly tile: number;
}

/** The wooden frame on its easel feet, the dark board, and a faint square under every spot. */
export function frameArt(box: FrameBox, cells: readonly (readonly [number, number])[]): string {
  const { x0, y0, width: BW, height: BH, pad, tile } = box;
  let s = `<g fill="#8A5A36"><path d="M${q(x0 + BW * 0.18)} ${q(y0 + BH - 6)}l-16 34h22l12-34Z"/><path d="M${q(x0 + BW * 0.82)} ${q(y0 + BH - 6)}l16 34h-22l-12-34Z"/></g>`;
  s += `<ellipse cx="${q(x0 + BW / 2)}" cy="${q(y0 + BH + 28)}" rx="${q(BW * 0.5)}" ry="10" fill="#2E5A2A" opacity=".16"/>`;
  s += `<rect x="${q(x0)}" y="${q(y0)}" width="${q(BW)}" height="${q(BH)}" rx="22" fill="url(#gWood)"/>`;
  s += `<rect x="${q(x0 + 5)}" y="${q(y0 + 5)}" width="${q(BW - 10)}" height="${q(BH - 10)}" rx="18" fill="none" stroke="#F2C48E" stroke-width="3" opacity=".8"/>`;
  s += `<rect x="${q(x0 + pad - 8)}" y="${q(y0 + pad - 8)}" width="${q(BW - 2 * pad + 16)}" height="${q(BH - 2 * pad + 16)}" rx="14" fill="#5B4033"/>`;
  for (const [x, y] of cells) s += `<rect x="${q(x)}" y="${q(y)}" width="${tile}" height="${tile}" rx="${q(tile * 0.1)}" fill="#4A3329"/>`;
  for (const [x, y] of [
    [x0 + 14, y0 + 14],
    [x0 + BW - 14, y0 + 14],
    [x0 + 14, y0 + BH - 14],
    [x0 + BW - 14, y0 + BH - 14],
  ])
    s += `<circle cx="${q(x)}" cy="${q(y)}" r="4" fill="#8A5A36"/>`;
  return s;
}

/** The photo to take, as a polaroid on its easel, with its name on the border. `at`: x, y, scale, tilt. */
export function easelArt(level: Level, at: readonly [number, number, number, number], gy: number, name: string): string {
  const w = level.cols === level.rows ? 150 : 180;
  const H = (w * level.rows) / level.cols;
  const pad = 9;
  const PW = w + 2 * pad;
  const PH = H + pad + 34;
  const legY = (gy + 60 - at[1]) / at[2];
  let s = `<g transform="translate(${at[0]},${at[1]}) scale(${at[2]})">`;
  s += `<g stroke="#8A5A36" stroke-width="8" stroke-linecap="round"><path d="M-6 ${q(-PH / 2 - 26)}L-62 ${q(legY)}"/><path d="M6 ${q(-PH / 2 - 26)}L62 ${q(legY)}"/><path d="M0 ${q(-PH / 2 - 18)}L4 ${q(legY - 10)}" opacity=".7"/></g>`;
  s += `<g transform="rotate(${at[3]})">`;
  s += `<rect x="${q(-PW / 2 + 5)}" y="${q(-PH / 2 + 7)}" width="${q(PW)}" height="${q(PH)}" rx="4" fill="#2B2850" opacity=".18"/>`;
  s += `<rect x="${q(-PW / 2)}" y="${q(-PH / 2)}" width="${q(PW)}" height="${q(PH)}" rx="4" fill="#fff"/>`;
  s += `<svg x="${q(-PW / 2 + pad)}" y="${q(-PH / 2 + pad)}" width="${w}" height="${q(H)}" viewBox="0 0 ${w} ${q(H)}" overflow="hidden">${photo(level, w, true)}</svg>`;
  s += `<text x="0" y="${q(PH / 2 - 11)}" text-anchor="middle" font-size="17" fill="${INK}">${escapeText(name)}</text>`;
  s += `<rect x="-26" y="${q(-PH / 2 - 12)}" width="52" height="22" rx="3" fill="#FFE9A8" opacity=".85" transform="rotate(-4)"/>`;
  s += '</g>';
  s += `<rect x="${q(-PW / 2 - 14)}" y="${q(PH / 2 - 2)}" width="${q(PW + 28)}" height="12" rx="5" fill="#8A5A36"/>`;
  return `${s}</g>`;
}

function escapeText(text: string): string {
  return text.replace(/[&<>]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'));
}

/** The footprints badge in a friend's corner: a paw and their steps from their spot; a green tick when they're home. */
export function badgeArt(tile: number, steps: number, colour: string): string {
  const u = tile / 140;
  const head = `<g transform="translate(${q(7 * u)},${q(tile - 31 * u)}) scale(${Math.round(u * 100) / 100})">`;
  if (!steps)
    return `${head}<circle cx="12" cy="12" r="12" fill="#3DB37A" stroke="#fff" stroke-width="3"/><path d="M6.5 12.5l3.8 3.8 7.4-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return `${head}<rect x="0" y="0" width="46" height="24" rx="12" fill="#FFF8E6" stroke="${colour}" stroke-width="2.6"/><use href="#i-foot" x="4" y="2.5" width="19" height="19" style="color:${colour}"/><text x="34" y="18.5" text-anchor="middle" font-size="18" fill="${INK}">${steps}</text></g>`;
}

const ANGLE = { right: 0, down: 90, left: 180, up: 270 } as const;

/** The soft white arrow on the edge of a friend who can slide, pointing into the empty spot. */
export function chevronArt(tile: number, dir: keyof typeof ANGLE): string {
  const u = tile / 140;
  const p = { right: [tile - 15 * u, tile / 2], left: [15 * u, tile / 2], down: [tile / 2, tile - 15 * u], up: [tile / 2, 15 * u] }[dir];
  return (
    `<g transform="translate(${q(p[0])},${q(p[1])}) rotate(${ANGLE[dir]}) scale(${Math.round(u * 100) / 100})"><g class="nudge">` +
    `<path d="M-7-11 5 0-7 11" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/>` +
    '<path d="M-7-11 5 0-7 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>'
  );
}

/** The hint's yellow arrow in the empty spot, pointing the way the friend slides in. */
export function hintArrowArt(cx: number, cy: number, tile: number, dir: keyof typeof ANGLE): string {
  const u = tile / 140;
  return (
    `<g transform="translate(${q(cx)},${q(cy)}) rotate(${ANGLE[dir]}) scale(${Math.round(u * 100) / 100})"><g class="hintarr">` +
    `<path d="M-30-14H4V-30L32 0 4 30V14H-30Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g></g>`
  );
}

/** The pill that floats up from the friend who slid: green −1 with a paw for a step closer, plum +1 for a step away. */
export function pillArt(change: 1 | -1): string {
  const col = change < 0 ? '#3DB37A' : '#7C67D0';
  return (
    `<g class="fl"><rect x="-38" y="-19" width="76" height="38" rx="19" fill="${col}" stroke="#fff" stroke-width="3"/>` +
    `<text x="-12" y="9" text-anchor="middle" font-size="25" fill="#fff">${change < 0 ? '−1' : '+1'}</text><use href="#i-foot" x="6" y="-12" width="24" height="24" style="color:#fff"/></g>`
  );
}

/** Sparkles round a friend who got home. */
export function sparklesArt(tile: number): string {
  let s = '';
  for (let j = 0; j < 6; j += 1) {
    const an = (j * Math.PI) / 3;
    const r = tile * 0.42;
    s += `<g transform="translate(${q(Math.cos(an) * r)},${q(Math.sin(an) * r + tile * 0.32)})"><path class="spark" style="animation-delay:${j * 0.04}s" d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" fill="#FFD24A" stroke="#fff" stroke-width="1.5"/></g>`;
  }
  return s;
}

/** Confetti for a win: falls forever, or rests in place when motion is reduced. */
export function confetti(): string {
  let seed = 11;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const cols = ['#FFD24A', '#FF8F3F', '#F7A8C4', '#A8E6CF', '#7CC8EE', '#BBA3F0', '#FFFDF5'];
  let s = '';
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round(-260 + r() * 1720);
    const rest = Math.round(60 + r() * 560);
    const dur = (3.6 + r() * 3.4).toFixed(2);
    const del = (-r() * 7).toFixed(2);
    const rot = Math.round(r() * 360);
    const c = cols[i % cols.length];
    const style = `style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${del}s"`;
    const shape = i % 3 === 0 ? `<circle class="conf" r="7" fill="${c}" ${style}/>` : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}" ${style}/>`;
    s += `<g transform="translate(${x},-60)">${shape}</g>`;
  }
  return s;
}

/** The logo: three smiling squares in the friends' colours in a 2×2 frame, the fourth empty and dashed. */
export function logoSymbol(): string {
  return (
    '<g id="m-logo"><rect x="3" y="3" width="42" height="42" rx="9" fill="#5B4033"/>' +
    '<rect x="6" y="6" width="17" height="17" rx="4" fill="#8E6BD1"/><rect x="25" y="6" width="17" height="17" rx="4" fill="#E8772E"/><rect x="6" y="25" width="17" height="17" rx="4" fill="#3FA45B"/>' +
    '<rect x="26.5" y="26.5" width="14" height="14" rx="3" fill="none" stroke="#C9A07E" stroke-width="1.6" stroke-dasharray="3 2.4"/>' +
    '<circle cx="12" cy="13" r="1.6" fill="#fff"/><circle cx="17" cy="13" r="1.6" fill="#fff"/><circle cx="31" cy="13" r="1.6" fill="#fff"/><circle cx="36" cy="13" r="1.6" fill="#fff"/><circle cx="12" cy="32" r="1.6" fill="#fff"/><circle cx="17" cy="32" r="1.6" fill="#fff"/>' +
    '<path d="M12 17.5q2.5 2 5 0M31 17.5q2.5 2 5 0M12 36.5q2.5 2 5 0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></g>'
  );
}
