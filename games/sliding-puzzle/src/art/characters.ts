/**
 * The friends, Owl and the camera, as SVG markup, from the approved mock.
 *
 * Each friend is a head-and-shoulders portrait in a 120 × 120 box centred on
 * (0, 0), with a clear shape and colour so a child can find them at a
 * glance: long ears, pointed ears, round ears, eyes on top, a beak, stripes,
 * a snout, a white face. The parts that move are grouped so the stylesheet
 * can animate them: `.eyes` (with `.blink` inside each open eye), `.mouth`,
 * Owl's `.wing` and the camera's `.bulb`.
 */
import type { FriendId } from '../logic/levels';

export const INK = '#2B2850';

/** Rounds to one decimal place, to keep the markup short. */
export const q = (v: number): number => Math.round(v * 10) / 10;

export type Mood = 'idle' | 'home' | 'cheese' | 'worried';
export type OwlMood = Mood | 'think';
export type OwlBodyMood = 'idle' | 'think' | 'worried' | 'happy';
/** Which way the eyes turn: toward the friend's own spot. */
export type Look = readonly [number, number] | null;

/** Each friend's colour: their footprint pips, their badge ring and the ring of their head in sentences. */
export const COLOURS: Readonly<Record<FriendId | 'owl', string>> = {
  bunny: '#8E6BD1',
  fox: '#E8772E',
  bear: '#8A5A36',
  frog: '#3FA45B',
  duck: '#D9A400',
  cat: '#7A8794',
  pig: '#E86F92',
  penguin: '#2F6FA8',
  owl: '#E04F3F',
};

function bigEye(x: number, y: number, r: number, px: number, py: number, pr: number): string {
  return (
    `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="${r}" ry="${q(r * 1.12)}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` +
    `<circle cx="${q(px)}" cy="${q(py)}" r="${pr}" fill="${INK}"/><circle cx="${q(px + pr * 0.35)}" cy="${q(py - pr * 0.42)}" r="${q(pr * 0.36)}" fill="#fff"/></g></g>`
  );
}

function arcEye(x: number, y: number, w: number, c = INK): string {
  return `<path d="M${q(x - w)} ${q(y + 2)}Q${x} ${q(y - w - 1)} ${q(x + w)} ${q(y + 2)}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;
}

/** idle: looking toward their own spot; home and cheese: closed in a smile; worried: brows up. */
function eyes(m: Mood, xl: number, xr: number, y: number, look: Look, r = 7): string {
  if (m === 'home' || m === 'cheese') return `<g class="eyes">${arcEye(xl, y, r * 0.85)}${arcEye(xr, y, r * 0.85)}</g>`;
  let lx = look ? look[0] * r * 0.42 : 0;
  let ly = look ? look[1] * r * 0.42 : 0;
  if (m === 'worried') {
    lx = 0;
    ly = r * 0.2;
  }
  const brows =
    m === 'worried'
      ? `<path d="M${xl - r} ${y - r - 3}l${q(r * 1.5)} -4M${xr + r} ${y - r - 3}l-${q(r * 1.5)} -4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
      : '';
  return `<g class="eyes">${bigEye(xl, y, r, lx, ly, q(r * 0.55))}${bigEye(xr, y, r, lx, ly, q(r * 0.55))}${brows}</g>`;
}

function mouth(m: Mood, x: number, y: number, s = 1): string {
  let d: string;
  if (m === 'cheese')
    d =
      `<path d="M${q(x - 9 * s)} ${y - 1}Q${x} ${q(y + 15 * s)} ${q(x + 9 * s)} ${y - 1}Z" fill="#8C2F2F" stroke="#8C2F2F" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M${q(x - 4 * s)} ${q(y + 6 * s)}Q${x} ${q(y + 3 * s)} ${q(x + 4 * s)} ${q(y + 6 * s)}" fill="#F58A8A"/>`;
  else if (m === 'home') d = `<path d="M${q(x - 7 * s)} ${y}Q${x} ${q(y + 8 * s)} ${q(x + 7 * s)} ${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else if (m === 'worried')
    d = `<path d="M${q(x - 6 * s)} ${y + 3}q${q(2 * s)} -3 ${q(4 * s)} 0t${q(4 * s)} 0 ${q(4 * s)} 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  else d = `<path d="M${q(x - 4.5 * s)} ${y}Q${x} ${q(y + 4.5 * s)} ${q(x + 4.5 * s)} ${y}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  return `<g class="mouth">${d}</g>`;
}

function cheeks(a: number, b: number, y: number): string {
  return `<circle cx="${a}" cy="${y}" r="5.5" fill="#F58A8A" opacity=".45"/><circle cx="${b}" cy="${y}" r="5.5" fill="#F58A8A" opacity=".45"/>`;
}

function shoulders(c: string, w = 46): string {
  return `<path d="M-${w} 64C-${w} 40-${w - 20} 30 0 30S${w} 40 ${w} 64Z" fill="${c}"/>`;
}

function bunny(m: Mood, lk: Look): string {
  const B = '#FFF4E8';
  const S = '#EADBC8';
  const P = '#F7A8C4';
  return (
    shoulders(B, 44) +
    '<path d="M-24 32Q0 44 24 32L22 42Q0 54-22 42Z" fill="#8E6BD1"/>' +
    `<g transform="rotate(-12 -12 -20)"><ellipse cx="-12" cy="-34" rx="9.5" ry="22" fill="${B}" stroke="${S}" stroke-width="1.5"/><ellipse cx="-12" cy="-32" rx="4.6" ry="15" fill="${P}"/></g>` +
    `<g transform="rotate(12 12 -20)"><ellipse cx="12" cy="-34" rx="9.5" ry="22" fill="${B}" stroke="${S}" stroke-width="1.5"/><ellipse cx="12" cy="-32" rx="4.6" ry="15" fill="${P}"/></g>` +
    `<ellipse cx="0" cy="8" rx="29" ry="26" fill="${B}" stroke="${S}" stroke-width="1.5"/><ellipse cx="0" cy="19" rx="12" ry="8" fill="#fff"/>` +
    cheeks(-18, 18, 15) +
    eyes(m, -11, 11, 3, lk) +
    '<path d="M-3.5 13h7l-3.5 4Z" fill="#F27D98" stroke="#F27D98" stroke-width="2" stroke-linejoin="round"/>' +
    mouth(m, 0, 21, 0.8)
  );
}

function fox(m: Mood, lk: Look): string {
  const O = '#F08A3C';
  const W = '#FFF4E8';
  const K = '#6B4030';
  return (
    shoulders(O, 44) +
    `<path d="M-14 32Q0 50 14 32Z" fill="${W}"/>` +
    `<path d="M-29-2-25-44-6-24Z" fill="${O}" stroke="${O}" stroke-width="6" stroke-linejoin="round"/><path d="M-23-12-21-34-12-24Z" fill="${K}"/>` +
    `<path d="M29-2 25-44 6-24Z" fill="${O}" stroke="${O}" stroke-width="6" stroke-linejoin="round"/><path d="M23-12 21-34 12-24Z" fill="${K}"/>` +
    `<path d="M-31 6C-31-16-16-25 0-25S31-16 31 6C31 22 14 34 0 36-14 34-31 22-31 6Z" fill="${O}"/>` +
    `<path d="M-27 13C-16 14-8 19 0 21 8 19 16 14 27 13 23 27 10 35 0 35-10 35-23 27-27 13Z" fill="${W}"/>` +
    eyes(m, -12, 12, 3, lk) +
    `<ellipse cx="0" cy="20" rx="4.6" ry="3.4" fill="${INK}"/>` +
    mouth(m, 0, 27, 0.7)
  );
}

function bear(m: Mood, lk: Look): string {
  const B = '#A9744C';
  const L = '#DDAE80';
  const M = '#EBC79D';
  return (
    shoulders(B, 46) +
    `<circle cx="-23" cy="-17" r="11" fill="${B}"/><circle cx="-23" cy="-17" r="5" fill="${L}"/><circle cx="23" cy="-17" r="11" fill="${B}"/><circle cx="23" cy="-17" r="5" fill="${L}"/>` +
    `<circle cx="0" cy="7" r="30" fill="${B}"/><ellipse cx="0" cy="19" rx="13" ry="10" fill="${M}"/>` +
    cheeks(-19, 19, 15) +
    eyes(m, -12, 12, 1, lk) +
    `<ellipse cx="0" cy="14" rx="5" ry="3.6" fill="${INK}"/>` +
    mouth(m, 0, 23, 0.75)
  );
}

function frog(m: Mood, lk: Look): string {
  const G = '#7CCB6B';
  const Bl = '#DDF2C9';
  const smile =
    m === 'cheese'
      ? mouth(m, 0, 14, 1.3)
      : `<g class="mouth"><path d="M-16 14Q0 ${m === 'worried' ? '10' : '24'} 16 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
  return (
    shoulders(G, 46) +
    `<ellipse cx="0" cy="44" rx="20" ry="10" fill="${Bl}"/>` +
    `<circle cx="-15" cy="-8" r="13" fill="${G}"/><circle cx="15" cy="-8" r="13" fill="${G}"/>` +
    `<ellipse cx="0" cy="12" rx="34" ry="23" fill="${G}"/><ellipse cx="0" cy="23" rx="22" ry="9" fill="${Bl}"/>` +
    cheeks(-24, 24, 14) +
    eyes(m, -15, 15, -8, lk, 8) +
    smile
  );
}

function duck(m: Mood, lk: Look): string {
  const Y = '#FFD54A';
  const Bk = '#F08A3C';
  const beak =
    m === 'cheese'
      ? `<path d="M-15 13Q0 7 15 13Q8 17 0 17-8 17-15 13Z" fill="${Bk}"/><path d="M-11 18Q0 32 11 18Z" fill="#8C2F2F"/><path d="M-12 18Q0 22 12 18" fill="none" stroke="${Bk}" stroke-width="4" stroke-linecap="round"/>`
      : `<ellipse cx="0" cy="16" rx="15" ry="7" fill="${Bk}"/><path d="M-12 16Q0 19 12 16" fill="none" stroke="#C86A1E" stroke-width="1.8" stroke-linecap="round"/>`;
  return (
    shoulders(Y, 44) +
    '<path d="M-10 32 0 40 10 32 8 46 0 41-8 46Z" fill="#5B79D9"/>' +
    `<path d="M-2-24C-8-36 0-42 4-34 6-42 14-38 10-28Z" fill="${Y}"/>` +
    `<circle cx="0" cy="5" r="29" fill="${Y}"/>` +
    cheeks(-19, 19, 14) +
    eyes(m, -11, 11, 0, lk) +
    `<g class="mouth">${beak}</g>`
  );
}

function cat(m: Mood, lk: Look): string {
  const Gy = '#B8C1CC';
  const Gd = '#8E99A6';
  const P = '#F7A8C4';
  return (
    shoulders(Gy, 44) +
    `<path d="M-30 46q6-4 12 0M18 46q6-4 12 0" stroke="${Gd}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-29 2-24-42-5-22Z" fill="${Gy}" stroke="${Gy}" stroke-width="6" stroke-linejoin="round"/><path d="M-23-8-21-32-11-21Z" fill="${P}"/>` +
    `<path d="M29 2 24-42 5-22Z" fill="${Gy}" stroke="${Gy}" stroke-width="6" stroke-linejoin="round"/><path d="M23-8 21-32 11-21Z" fill="${P}"/>` +
    `<ellipse cx="0" cy="7" rx="31" ry="28" fill="${Gy}"/>` +
    `<path d="M-7-20v8M0-21v9M7-20v8" stroke="${Gd}" stroke-width="3.2" stroke-linecap="round"/>` +
    '<ellipse cx="-6" cy="19" rx="8" ry="6" fill="#fff"/><ellipse cx="6" cy="19" rx="8" ry="6" fill="#fff"/>' +
    `<path d="M-14 17h-13M-14 21l-12 3M14 17h13M14 21l12 3" stroke="${Gd}" stroke-width="1.6" stroke-linecap="round"/>` +
    cheeks(-20, 20, 13) +
    eyes(m, -12, 12, 2, lk) +
    '<path d="M-3.5 13h7l-3.5 4Z" fill="#F27D98" stroke="#F27D98" stroke-width="2" stroke-linejoin="round"/>' +
    mouth(m, 0, 24, 0.7)
  );
}

function pig(m: Mood, lk: Look): string {
  const Pk = '#F7B3C2';
  const Pd = '#EE8FA6';
  return (
    shoulders(Pk, 46) +
    `<path d="M-30-6-27-34-8-22Z" fill="${Pd}" stroke="${Pd}" stroke-width="5" stroke-linejoin="round"/><path d="M30-6 27-34 8-22Z" fill="${Pd}" stroke="${Pd}" stroke-width="5" stroke-linejoin="round"/>` +
    `<circle cx="0" cy="7" r="30" fill="${Pk}"/>` +
    cheeks(-20, 20, 12) +
    eyes(m, -12, 12, -1, lk) +
    `<ellipse cx="0" cy="16" rx="12.5" ry="8.5" fill="${Pd}"/><ellipse cx="-4.4" cy="16" rx="2.2" ry="3.2" fill="#B5546E"/><ellipse cx="4.4" cy="16" rx="2.2" ry="3.2" fill="#B5546E"/>` +
    mouth(m, 0, 28, 0.7)
  );
}

function penguin(m: Mood, lk: Look): string {
  const Nv = '#2E3A4E';
  const Bk = '#F5A524';
  const beak =
    m === 'cheese'
      ? `<path d="M-7 15h14l-7 5Z" fill="${Bk}"/><path d="M-6 21h12l-6 6Z" fill="#D9821A"/>`
      : `<path d="M-7 15h14l-7 9Z" fill="${Bk}" stroke="${Bk}" stroke-width="2" stroke-linejoin="round"/>`;
  return (
    shoulders(Nv, 46) +
    '<path d="M-22 64C-22 42-12 34 0 34S22 42 22 64Z" fill="#fff"/>' +
    `<circle cx="0" cy="5" r="31" fill="${Nv}"/>` +
    '<path d="M0-3C-6-16-27-14-27 5-27 22-12 33 0 33 12 33 27 22 27 5 27-14 6-16 0-3Z" fill="#fff"/>' +
    cheeks(-18, 18, 17) +
    eyes(m, -11, 11, 6, lk) +
    `<g class="mouth">${beak}</g>`
  );
}

/** Owl's portrait: the last square of the photo, and the cards. */
export function owl(m: OwlMood, lk: Look = null): string {
  const O = '#9C7B5B';
  const D = '#7A5A3E';
  const L = '#E9D6B5';
  const Bk = '#F5A524';
  const Be = '#E04F3F';
  const e =
    m === 'cheese' || m === 'home'
      ? `<g class="eyes">${arcEye(-14, 4, 7)}${arcEye(14, 4, 7)}</g>`
      : m === 'think'
        ? `<g class="eyes">${bigEye(-14, 4, 8.5, -2, -3.5, 4.6)}${bigEye(14, 4, 8.5, -2, -3.5, 4.6)}</g>`
        : eyes(m, -14, 14, 4, lk, 8.5);
  const beak =
    m === 'cheese'
      ? `<path d="M-5 16h10l-5 9Z" fill="${Bk}"/><path d="M-4 18h8" stroke="#8C2F2F" stroke-width="2"/>`
      : `<path d="M-5 16h10l-5 8Z" fill="${Bk}" stroke="${Bk}" stroke-width="2" stroke-linejoin="round"/>`;
  return (
    shoulders(O, 48) +
    `<path d="M-16 40q4 5 8 0M-4 44q4 5 8 0M8 40q4 5 8 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-30-12-37-38-14-24Z" fill="${D}"/><path d="M30-12 37-38 14-24Z" fill="${D}"/>` +
    `<ellipse cx="0" cy="6" rx="34" ry="31" fill="${O}"/>` +
    `<circle cx="-14" cy="4" r="14" fill="${L}"/><circle cx="14" cy="4" r="14" fill="${L}"/>` +
    e +
    `<g class="mouth">${beak}</g>` +
    `<path d="M-30-20C-28-44 26-48 34-26 24-18-20-16-30-20Z" fill="${Be}"/><circle cx="4" cy="-42" r="3.6" fill="${Be}"/>`
  );
}

const ART: Readonly<Record<FriendId, (m: Mood, lk: Look) => string>> = { bunny, fox, bear, frog, duck, cat, pig, penguin };

export function portrait(id: FriendId | 'owl', mood: Mood, look: Look = null): string {
  return id === 'owl' ? owl(mood, look) : ART[id](mood, look);
}

/** Owl, full figure, standing by the camera. Origin: between the feet. The right wing waves at the photo. */
export function owlBody(m: OwlBodyMood): string {
  const O = '#9C7B5B';
  const D = '#7A5A3E';
  const L = '#E9D6B5';
  const Bk = '#F5A524';
  const Be = '#E04F3F';
  let e: string;
  if (m === 'happy') e = arcEye(-17, -124, 8) + arcEye(19, -124, 8);
  else if (m === 'think') e = bigEye(-17, -124, 11, -3, -5, 5.6) + bigEye(19, -124, 11, -3, -5, 5.6);
  else if (m === 'worried')
    e = bigEye(-17, -124, 11, 0, 2, 5.6) + bigEye(19, -124, 11, 0, 2, 5.6) + `<path d="M-30-140l12-5M32-140l-12-5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else e = bigEye(-17, -124, 11, 4, 0, 5.6) + bigEye(19, -124, 11, 4, 0, 5.6);
  const wing =
    m === 'happy'
      ? `<path d="M48-100C70-112 84-132 80-150 66-136 56-124 46-116Z" fill="${D}"/>`
      : `<path d="M48-100C66-84 64-42 44-26 42-52 42-78 48-100Z" fill="${D}"/>`;
  const beak =
    m === 'happy'
      ? `<path d="M-5-108h14l-7 13Z" fill="${Bk}"/><path d="M-3-104h10" stroke="#8C2F2F" stroke-width="2.4"/>`
      : `<path d="M-5-108h14l-7 12Z" fill="${Bk}" stroke="${Bk}" stroke-width="2" stroke-linejoin="round"/>`;
  return (
    '<ellipse cx="0" cy="3" rx="48" ry="9" fill="#2E5A2A" opacity=".2"/>' +
    `<path d="M-20 0q-3-9 1-13M-13 0v-13M-6 0q4-9 0-13M8 0q-3-9 1-13M15 0v-13M22 0q4-9 0-13" stroke="${Bk}" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<path d="M-50-62C-52-122-30-164 2-164S54-122 50-62C48-22 28-6 2-6S-48-22-50-62Z" fill="${O}"/>` +
    `<ellipse cx="2" cy="-54" rx="31" ry="40" fill="${L}"/>` +
    `<path d="M-14-70q5 6 10 0M4-70q5 6 10 0M-6-52q5 6 10 0M12-52q5 6 10 0M-14-34q5 6 10 0M4-34q5 6 10 0" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-46-100C-66-84-64-42-42-26-38-52-38-78-46-100Z" fill="${D}"/>` +
    `<g class="wing${m === 'happy' ? ' wave' : ''}">${wing}</g>` +
    `<path d="M-36-146-44-182-14-160Z" fill="${D}"/><path d="M40-146 48-182 18-160Z" fill="${D}"/>` +
    `<circle cx="-17" cy="-124" r="21" fill="${L}"/><circle cx="19" cy="-124" r="21" fill="${L}"/>` +
    `<g class="eyes">${e}</g>` +
    `<g class="mouth">${beak}</g>` +
    `<path d="M-40-160C-38-188 34-194 46-166 32-156-26-152-40-160Z" fill="${Be}"/><circle cx="4" cy="-187" r="5" fill="${Be}"/>` +
    '<path d="M-30-160C-14-166 20-168 38-162" stroke="#F0786A" stroke-width="4" fill="none" stroke-linecap="round"/>'
  );
}

/** The camera on its tripod, lens to the right. Origin: the ground under the tripod. `.bulb` lights for the flash. */
export function cameraArt(): string {
  let s = '<ellipse cx="4" cy="4" rx="56" ry="8" fill="#2E5A2A" opacity=".18"/>';
  s += '<g stroke="#8A5A36" stroke-width="7" stroke-linecap="round"><path d="M0-152-42 0"/><path d="M0-152 44 0"/><path d="M0-152 4 3"/></g>';
  s += '<path d="M-22-70h44" stroke="#8A5A36" stroke-width="4" stroke-linecap="round"/>';
  s += '<rect x="-24" y="-164" width="48" height="13" rx="4" fill="#6B4A3A"/>';
  s += '<rect x="-60" y="-244" width="52" height="82" rx="10" fill="#4A4470"/><rect x="-52" y="-234" width="36" height="18" rx="5" fill="#2B2850"/><circle cx="-34" cy="-190" r="7" fill="#6E63A6"/>';
  s += '<path d="M-10-236 40-228V-176L-10-168Z" fill="#2B2850"/><path d="M2-234v64M14-232v60M26-230v56" stroke="#4A4470" stroke-width="3"/>';
  s += '<rect x="36" y="-242" width="24" height="78" rx="6" fill="#6E63A6"/>';
  s += '<circle cx="66" cy="-203" r="25" fill="#2B2850"/><circle cx="66" cy="-203" r="17" fill="#5B79D9"/><circle cx="66" cy="-203" r="8" fill="#1F2A5A"/><circle cx="59" cy="-210" r="4.5" fill="#CFE0FF"/>';
  s += '<path d="M-34-244v-14" stroke="#9A93BF" stroke-width="4"/><path d="M-56-262Q-34-288-12-262Z" fill="#E6E2F5" stroke="#9A93BF" stroke-width="2.5" stroke-linejoin="round"/>';
  s += '<g class="bulb"><circle cx="-34" cy="-266" r="7" fill="#FFFDF5"/><circle class="lit" cx="-34" cy="-266" r="7" fill="#FFF6C8"/><circle class="glow" cx="-34" cy="-266" r="70" fill="url(#gFlash)"/></g>';
  return s;
}

/** Symbols the cards, the map and the album point into with `<use>`: each head, and Owl's faces on a sky disc. */
export function symbols(): string {
  let d = '';
  for (const id of Object.keys(ART) as FriendId[]) d += `<g id="m-${id}">${ART[id]('idle', null)}</g>`;
  d += `<g id="m-owl">${owl('idle', null)}</g>`;
  for (const m of ['idle', 'think', 'happy'] as const)
    d += `<g id="m-owl-${m}"><circle cx="0" cy="4" r="64" fill="#CDEBF7"/><g transform="translate(0,6)">${owl(m === 'happy' ? 'cheese' : m, [0, 0])}</g></g>`;
  return d;
}
