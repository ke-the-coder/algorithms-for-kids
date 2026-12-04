/**
 * The characters, drawn as SVG strings from the approved mock: the five
 * friends, the Moon in its nightcap and its cloud, and the lantern.
 *
 * Each friend's origin is between its feet, facing right (toward home). The
 * parts that move have their own groups so the stylesheet can animate them:
 * `.legs` step while walking, `.blink` closes the eyes now and then, the
 * snail's `.stalks` sway, the sloth's `.arms` swing, the bunny's `.scarf`
 * flies. Moods: idle, happy, worried and sleepy.
 */
import type { FriendId } from '../logic/levels';

export type Mood = 'idle' | 'happy' | 'worried' | 'sleepy';
export type MoonMood = 'idle' | 'think' | 'worried' | 'happy';

export const INK = '#2B2850';
const q = (v: number) => Math.round(v * 10) / 10;

function dotEye(x: number, y: number, s = 1): string {
  return `<g transform="translate(${x},${y}) scale(${s})"><g class="blink"><ellipse rx="4.4" ry="5.5" fill="${INK}"/><circle cx="1.5" cy="-1.9" r="1.6" fill="#fff"/></g></g>`;
}
function bigEye(x: number, y: number, r: number, px: number, py: number, pr: number): string {
  return `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="${r}" ry="${q(r * 1.14)}" fill="#fff"/><circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/><circle cx="${q(px + pr * 0.35)}" cy="${q(py - pr * 0.4)}" r="${q(pr * 0.34)}" fill="#fff"/></g></g>`;
}
function arcEye(x: number, y: number, w: number, c = INK): string {
  return `<path d="M${x - w} ${y + 2}Q${x} ${y - w - 1} ${x + w} ${y + 2}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
}
function shutEye(x: number, y: number, w: number, c = INK): string {
  return `<path d="M${x - w} ${y - 1}Q${x} ${y + w} ${x + w} ${y - 1}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;
}
function eyes(m: Mood, xl: number, xr: number, y: number): string {
  if (m === 'happy') return arcEye(xl, y, 6) + arcEye(xr, y, 6);
  if (m === 'sleepy') return shutEye(xl, y, 5.5) + shutEye(xr, y, 5.5);
  if (m === 'worried') return bigEye(xl, y, 7, 1.5, 0.5, 3.2) + bigEye(xr, y, 7, 1.5, 0.5, 3.2);
  return dotEye(xl, y) + dotEye(xr, y);
}
function mouth(m: Mood, x: number, y: number, s: number): string {
  if (m === 'happy')
    return `<path d="M${q(x - 8 * s)} ${y - 1}Q${x} ${q(y + 13 * s)} ${q(x + 8 * s)} ${y - 1}Z" fill="#8C2F2F" stroke="#8C2F2F" stroke-width="2" stroke-linejoin="round"/>`;
  if (m === 'sleepy') return `<ellipse cx="${x}" cy="${y + 2}" rx="${q(3.2 * s)}" ry="${q(4.2 * s)}" fill="#8C2F2F"/>`;
  if (m === 'worried')
    return `<path d="M${q(x - 7 * s)} ${y + 2}q${q(2.4 * s)} -3 ${q(4.7 * s)} 0t${q(4.7 * s)} 0 ${q(4.7 * s)} 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  return `<path d="M${q(x - 6 * s)} ${y}Q${x} ${q(y + 6 * s)} ${q(x + 6 * s)} ${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
}
const shadow = (rx: number) => `<ellipse cx="0" cy="2" rx="${rx}" ry="9" fill="#0B0D2A" opacity=".35"/>`;
function cheeks(a: number, b: number, y: number): string {
  return `<circle cx="${a}" cy="${y}" r="6" fill="#F58A8A" opacity=".45"/><circle cx="${b}" cy="${y}" r="6" fill="#F58A8A" opacity=".45"/>`;
}

/** The quickest: a red scarf flying behind. */
function bunny(m: Mood): string {
  const B = '#FFF4E8';
  const S = '#EADBC8';
  const P = '#F7A8C4';
  return (
    shadow(38) +
    `<g class="legs"><ellipse class="leg a" cx="-12" cy="-6" rx="15" ry="8" fill="${S}"/><ellipse class="leg b" cx="18" cy="-6" rx="15" ry="8" fill="${S}"/></g>` +
    `<circle cx="-30" cy="-32" r="12" fill="#fff"/>` +
    `<ellipse cx="2" cy="-42" rx="31" ry="37" fill="${B}"/><ellipse cx="9" cy="-36" rx="19" ry="24" fill="#fff"/>` +
    `<ellipse cx="28" cy="-46" rx="8" ry="14" fill="${S}" transform="rotate(-25 28 -46)"/>` +
    `<g transform="rotate(-10 -6 -124)"><ellipse cx="-6" cy="-152" rx="12" ry="34" fill="${B}"/><ellipse cx="-6" cy="-150" rx="6" ry="25" fill="${P}"/></g>` +
    `<g transform="rotate(12 18 -124)"><ellipse cx="18" cy="-154" rx="12" ry="34" fill="${B}"/><ellipse cx="18" cy="-152" rx="6" ry="25" fill="${P}"/></g>` +
    `<circle cx="6" cy="-100" r="33" fill="${B}"/><ellipse cx="14" cy="-87" rx="15" ry="11" fill="#fff"/>` +
    cheeks(-13, 32, -90) +
    eyes(m, -4, 20, -106) +
    `<path d="M10-96h8l-4 4.5Z" fill="#F27D98" stroke="#F27D98" stroke-width="2.4" stroke-linejoin="round"/>` +
    mouth(m, 14, -86, 0.9) +
    `<g class="scarf"><path d="M-20-58C-36-58-50-66-64-60-56-49-38-47-20-51Z" fill="#D64A35"/></g>` +
    `<path d="M-24-66Q6-53 34-68L33-56Q6-42-24-54Z" fill="#EC5A43"/>`
  );
}

/** Light on its feet, with a big brush of a tail. */
function fox(m: Mood): string {
  const O = '#F08A3C';
  const W = '#FFF4E8';
  const K = '#6B4030';
  return (
    shadow(42) +
    `<path d="M-18-28C-58-22-82-56-66-96-58-76-42-62-12-58Z" fill="${O}"/>` +
    `<path d="M-66-96C-74-84-72-72-62-68-58-80-58-88-66-96Z" fill="${W}"/>` +
    `<g class="legs"><rect class="leg a" x="-20" y="-26" width="12" height="26" rx="6" fill="${K}"/><rect class="leg b" x="8" y="-26" width="12" height="26" rx="6" fill="${K}"/></g>` +
    `<ellipse cx="0" cy="-46" rx="29" ry="31" fill="${O}"/><ellipse cx="8" cy="-44" rx="17" ry="22" fill="${W}"/>` +
    `<path d="M-20-114-24-150-2-126Z" fill="${O}" stroke="${O}" stroke-width="7" stroke-linejoin="round"/><path d="M-20-128-22-144-11-131Z" fill="${K}"/>` +
    `<path d="M16-126 26-158 36-120Z" fill="${O}" stroke="${O}" stroke-width="7" stroke-linejoin="round"/><path d="M22-132 26-150 31-128Z" fill="${K}"/>` +
    `<path d="M-26-98C-26-122-6-132 8-132S40-124 42-102C46-92 54-86 58-82 48-72 22-70 6-72-12-72-26-82-26-98Z" fill="${O}"/>` +
    `<path d="M12-92C22-82 42-78 58-82 48-70 22-68 6-74Z" fill="${W}"/>` +
    `<circle cx="57" cy="-83" r="4.6" fill="${INK}"/>` +
    `<circle cx="-12" cy="-88" r="5.5" fill="#F58A8A" opacity=".4"/>` +
    eyes(m, 0, 24, -104) +
    mouth(m, 38, -76, 0.65)
  );
}

/** Heavy and kind. On level 3 he carries the picnic basket, which is why he is slower that night. */
function bear(m: Mood, basket = false): string {
  const B = '#A9744C';
  const D = '#8A5A36';
  const Lt = '#DDAE80';
  const M = '#EBC79D';
  let s = shadow(50);
  if (basket)
    s +=
      '<g transform="translate(-40,-92) rotate(-14)"><path d="M-24 0h48l-7 36h-34Z" fill="#D9A55B"/><path d="M-18 0C-18-26 18-26 18 0" fill="none" stroke="#B98343" stroke-width="5"/><circle cx="-9" cy="-3" r="7" fill="#EC5A43"/><circle cx="7" cy="-4" r="6" fill="#3DB37A"/><path d="M-24 0h48" stroke="#B98343" stroke-width="5" stroke-linecap="round"/><path d="M-20 13h40M-18 25h36" stroke="#B98343" stroke-width="3"/></g>';
  return (
    s +
    `<g class="legs"><ellipse class="leg a" cx="-20" cy="-10" rx="17" ry="13" fill="${D}"/><ellipse class="leg b" cx="22" cy="-10" rx="17" ry="13" fill="${D}"/></g>` +
    `<ellipse cx="0" cy="-54" rx="43" ry="45" fill="${B}"/><ellipse cx="5" cy="-48" rx="28" ry="30" fill="${Lt}"/>` +
    `<ellipse cx="-38" cy="-58" rx="12" ry="21" fill="${D}" transform="rotate(18 -38 -58)"/><ellipse cx="42" cy="-60" rx="12" ry="21" fill="${D}" transform="rotate(-18 42 -60)"/>` +
    `<circle cx="-22" cy="-142" r="14" fill="${B}"/><circle cx="-22" cy="-142" r="7" fill="${Lt}"/><circle cx="32" cy="-142" r="14" fill="${B}"/><circle cx="32" cy="-142" r="7" fill="${Lt}"/>` +
    `<circle cx="5" cy="-112" r="36" fill="${B}"/><ellipse cx="14" cy="-99" rx="18" ry="13" fill="${M}"/>` +
    `<ellipse cx="16" cy="-106" rx="7" ry="5" fill="${INK}"/>` +
    cheeks(-16, 38, -100) +
    eyes(m, -6, 26, -118) +
    mouth(m, 15, -95, 0.8)
  );
}

/** Carries its house: a purple shell. Its eyes are on stalks. */
function snail(m: Mood): string {
  const Bd = '#CFE6A0';
  const Bd2 = '#B2CF7A';
  let e: string;
  if (m === 'happy') e = arcEye(52, -114, 6) + arcEye(80, -112, 6);
  else if (m === 'sleepy') e = shutEye(52, -116, 5) + shutEye(80, -114, 5);
  else if (m === 'worried') e = bigEye(52, -116, 6.5, 0, 0.5, 3) + bigEye(80, -114, 6.5, 0, 0.5, 3);
  else e = dotEye(52, -116, 0.85) + dotEye(80, -114, 0.85);
  return (
    shadow(66) +
    `<path class="trail" d="M-124-1H-68" stroke="#BFE3F2" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11" opacity=".55"/>` +
    `<path d="M-68 0C-68-12-52-16-22-16H34C40-36 40-62 50-76 58-88 80-88 84-70 88-50 80-20 76 0Z" fill="${Bd}"/>` +
    `<path d="M-60-5H70" stroke="${Bd2}" stroke-width="4" stroke-linecap="round"/>` +
    `<g class="stalks"><path d="M58-82 52-112M72-82 80-110" stroke="${Bd}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="52" cy="-116" r="10" fill="${Bd}"/><circle cx="80" cy="-114" r="10" fill="${Bd}"/>${e}</g>` +
    `<circle cx="85" cy="-60" r="5" fill="#F58A8A" opacity=".5"/>` +
    mouth(m, 72, -56, 0.7) +
    `<circle cx="-6" cy="-58" r="46" fill="#9C7BD8"/>` +
    `<path d="M-6-104A46 46 0 0 1 40-58" fill="none" stroke="#BBA3F0" stroke-width="6" stroke-linecap="round" opacity=".85"/>` +
    `<circle cx="-6" cy="-58" r="32" fill="none" stroke="#7C5DC0" stroke-width="4" opacity=".55"/>`
  );
}

/** The slowest, on the bonus level: long arms that hang about. */
function sloth(m: Mood): string {
  const F = '#A89B88';
  const D = '#8C7C68';
  const Lt = '#EEE2CC';
  const P = '#5E5148';
  let e: string;
  if (m === 'happy') e = arcEye(-5, -110, 5.5, Lt) + arcEye(21, -110, 5.5, Lt);
  else if (m === 'sleepy') e = shutEye(-5, -113, 5, Lt) + shutEye(21, -113, 5, Lt);
  else if (m === 'worried') e = bigEye(-5, -112, 5.5, 0, 0.5, 2.6) + bigEye(21, -112, 5.5, 0, 0.5, 2.6);
  else
    e = `<g class="blink" style="transform-origin:0 -112px"><circle cx="-4" cy="-112" r="3.8" fill="#fff"/><circle cx="-3.2" cy="-111.6" r="2.3" fill="${INK}"/><circle cx="22" cy="-112" r="3.8" fill="#fff"/><circle cx="22.8" cy="-111.6" r="2.3" fill="${INK}"/></g>`;
  return (
    shadow(46) +
    `<g class="legs"><ellipse class="leg a" cx="-16" cy="-8" rx="14" ry="10" fill="${D}"/><ellipse class="leg b" cx="18" cy="-8" rx="14" ry="10" fill="${D}"/></g>` +
    `<ellipse cx="0" cy="-56" rx="37" ry="47" fill="${F}"/><ellipse cx="5" cy="-50" rx="23" ry="31" fill="#C9BBA4"/>` +
    `<g class="arms"><g class="arm a"><path d="M-28-86C-50-70-52-42-44-24" fill="none" stroke="${D}" stroke-width="15" stroke-linecap="round"/>` +
    `<path d="M-49-21l-3 8M-44-19l-1 9M-39-21l2 8" stroke="${Lt}" stroke-width="3" stroke-linecap="round"/></g>` +
    `<g class="arm b"><path d="M30-86C52-70 54-42 46-24" fill="none" stroke="${D}" stroke-width="15" stroke-linecap="round"/>` +
    `<path d="M42-21l-2 8M47-19l1 9M52-21l3 8" stroke="${Lt}" stroke-width="3" stroke-linecap="round"/></g></g>` +
    `<circle cx="4" cy="-114" r="34" fill="${F}"/>` +
    `<path d="M-14-146q4-8 10-4M2-149q4-8 9-2M16-146q5-6 9 0" fill="none" stroke="${D}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<ellipse cx="8" cy="-109" rx="28" ry="23" fill="${Lt}"/>` +
    `<ellipse cx="-5" cy="-112" rx="10.5" ry="7" fill="${P}" transform="rotate(-18 -5 -112)"/><ellipse cx="21" cy="-112" rx="10.5" ry="7" fill="${P}" transform="rotate(18 21 -112)"/>` +
    e +
    `<ellipse cx="8" cy="-101" rx="6" ry="4.5" fill="#4A3E36"/>` +
    mouth(m, 8, -93, 0.7)
  );
}

const ART: Record<FriendId, (m: Mood, basket?: boolean) => string> = { bunny, fox, bear, snail, sloth };

export function friendArt(id: FriendId, mood: Mood, basket = false): string {
  return ART[id](mood, basket);
}

export interface CharacterInfo {
  /** Badge colour. */
  readonly colour: string;
  /** Height of the head above the feet. */
  readonly tall: number;
  /** The badge on the body: x, y, radius. */
  readonly badge: readonly [number, number, number];
  /** Where the lantern's handle hangs, facing right. */
  readonly hold: readonly [number, number];
  /** The view box of the little head used in cards. */
  readonly head: string;
}

export const CHARACTERS: Record<FriendId, CharacterInfo> = {
  bunny: { colour: '#D9547A', tall: 186, badge: [9, -38, 18], hold: [48, -78], head: '-34 -148 84 84' },
  fox: { colour: '#D2621B', tall: 158, badge: [8, -42, 18], hold: [48, -72], head: '-30 -150 90 90' },
  bear: { colour: '#8A5A36', tall: 160, badge: [5, -46, 21], hold: [52, -90], head: '-42 -160 92 92' },
  snail: { colour: '#6E52BE', tall: 130, badge: [-6, -58, 21], hold: [-6, -166], head: '-2 -132 100 100' },
  sloth: { colour: '#557369', tall: 152, badge: [5, -48, 20], hold: [48, -80], head: '-36 -154 84 84' },
};

/** The minute badge: a paper disc ringed in the friend's colour, with the number big. */
export function badge(id: FriendId, minutes: number, x: number, y: number, r: number): string {
  const fs = minutes > 9 ? r * 0.95 : r * 1.15;
  return `<g transform="translate(${q(x)},${q(y)})"><circle r="${r}" fill="#FFF8E6" stroke="${CHARACTERS[id].colour}" stroke-width="${q(r * 0.24)}"/><text y="${q(fs * 0.36)}" text-anchor="middle" font-size="${q(fs)}" fill="${INK}">${minutes}</text></g>`;
}

/** The Moon: the host, in its nightcap. Hides behind a cloud while the child plays. */
export function moonArt(m: MoonMood): string {
  let s =
    '<circle r="46" fill="#FFF1B8"/>' +
    '<circle cx="-20" cy="-16" r="7" fill="#F2DC8A"/><circle cx="20" cy="-24" r="4.5" fill="#F2DC8A"/><circle cx="-28" cy="18" r="4" fill="#F2DC8A"/><circle cx="27" cy="24" r="5" fill="#F2DC8A"/>' +
    '<circle cx="-25" cy="9" r="7" fill="#F7A8A8" opacity=".55"/><circle cx="25" cy="9" r="7" fill="#F7A8A8" opacity=".55"/>';
  if (m === 'happy')
    s += arcEye(-14, -2, 7) + arcEye(14, -2, 7) + '<path d="M-11 10Q0 27 11 10Z" fill="#8C2F2F" stroke="#8C2F2F" stroke-width="2" stroke-linejoin="round"/>';
  else if (m === 'think')
    s +=
      bigEye(-14, -1, 7.5, -2.5, 2.5, 3.6) +
      bigEye(14, -1, 7.5, -2.5, 2.5, 3.6) +
      `<path d="M6-15Q14-21 22-14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-7 16Q1 20 8 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else if (m === 'worried')
    s +=
      bigEye(-14, -1, 7.5, 0, 1.5, 3.6) +
      bigEye(14, -1, 7.5, 0, 1.5, 3.6) +
      `<path d="M-8 17q2.7-3 5.3 0t5.3 0 5.3 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else
    s += `<path d="M-21-1Q-14 5-7-1M7-1Q14 5 21-1" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M-7 13Q0 19 7 13" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  s +=
    '<path d="M-44-12C-46-50-14-66 16-58 34-52 52-34 62-4 52-16 40-24 30-26 14-34-18-34-44-12Z" fill="#4474D9"/>' +
    '<path d="M-46-10C-24-28 14-32 36-22" fill="none" stroke="#FFF8E6" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="62" cy="-2" r="9" fill="#FFD24A"/>' +
    '<path transform="translate(-2,-46) scale(.45)" fill="#FFD24A" d="M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z"/>';
  return s;
}

export function nightCloud(): string {
  return (
    '<g fill="#454A8E"><ellipse cx="4" cy="40" rx="78" ry="22"/><circle cx="-30" cy="28" r="24"/><circle cx="8" cy="22" r="30"/><circle cx="44" cy="32" r="20"/></g>' +
    '<path d="M-52 20C-44 4-22 2-12 12-4-4 26-6 36 14" fill="none" stroke="#6367AE" stroke-width="5" stroke-linecap="round"/>'
  );
}

/** The lantern's height, from the top of its handle to its base. */
export const LANTERN_HEIGHT = 58;

/** The lantern. Origin: the top of its handle. `frac`: how much candle is left. `out`: grey, with a wisp of smoke. */
export function lanternArt(frac: number, out: boolean): string {
  const ch = q(5 + 21 * Math.max(0, Math.min(1, frac)));
  const top = q(48 - ch);
  let s = '<path d="M-8 9C-8-2 8-2 8 9" fill="none" stroke="#4A3A5A" stroke-width="3.5" stroke-linecap="round"/>';
  s += `<rect x="-16" y="17" width="32" height="32" rx="4" fill="${out ? '#3C3A68' : '#FFE7A3'}"/>`;
  if (!out) s += `<ellipse cx="0" cy="${q(top - 4)}" rx="12" ry="14" fill="#FFF6D2" opacity=".8"/>`;
  s += `<rect x="-5" y="${top}" width="10" height="${ch}" rx="2" fill="#FFF8E6"/>`;
  if (out)
    s += `<path class="wisp" d="M0 ${q(top - 3)}q-4-5 0-9t0-9" fill="none" stroke="#C9C6E8" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  else
    s += `<g transform="translate(0,${q(top - 1)})"><g class="flame"><path class="flick" d="M0-12C4-6 5-2 0 1-5-2-4-6 0-12Z" fill="#FF9B2E"/><path d="M0-7C2-4 2-2 0 0-2-2-2-4 0-7Z" fill="#FFF3B0"/></g></g>`;
  s += '<rect x="-18" y="15" width="4.5" height="35" rx="2" fill="#4A3A5A"/><rect x="13.5" y="15" width="4.5" height="35" rx="2" fill="#4A3A5A"/>';
  s += '<path d="M-21 18 0 6 21 18Z" fill="#4A3A5A" stroke="#4A3A5A" stroke-width="3" stroke-linejoin="round"/>';
  s += '<rect x="-21" y="48" width="42" height="9" rx="3.5" fill="#6B4A3A"/>';
  return s;
}

/**
 * Symbols the cards point into with `<use>`: each friend's head (`#m-bunny`…),
 * the Moon's faces on a night disc (`#m-moon-think`…) and the game's logo.
 */
export function symbols(): string {
  let d = '';
  for (const id of Object.keys(ART) as FriendId[]) d += `<g id="m-${id}">${ART[id]('idle').replace(/ class="[^"]*"/g, '')}</g>`;
  for (const m of ['idle', 'think', 'worried', 'happy'] as MoonMood[]) d += `<g id="m-moon-${m}"><circle r="70" fill="#2B2F66"/>${moonArt(m)}</g>`;
  d +=
    '<g id="m-logo"><circle cx="35" cy="11" r="7.5" fill="#FFD24A"/><circle cx="31.5" cy="8.5" r="6.5" fill="#FFF8E6"/>' +
    '<path d="M3 30Q24 24 45 30" fill="none" stroke="#C9A46A" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="3" y="35" width="42" height="7" rx="3.5" fill="#9C6440"/><ellipse cx="4" cy="38.5" rx="2.4" ry="3.5" fill="#E3B57A"/>' +
    `<g transform="translate(20,9) scale(.42)">${lanternArt(1, false).replace(/ class="[^"]*"/g, '')}</g></g>`;
  return d;
}
