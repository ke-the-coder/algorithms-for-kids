/**
 * Everything on the pond that isn't a chick: the fish and their bucket, rocks,
 * the hole in the ice, the seal, the seagull, signposts, and the small marks
 * (bump stars, arrows). SVG strings, from the mock.
 */
import type { Dir } from '../logic/rules';

export const INK = '#2B2850';

/** Rounds to one decimal place, to keep the markup short. */
export const q = (v: number): number => Math.round(v * 10) / 10;

/** A fish, centred, pointing right, about 44 long. */
export function fishShape(c: string, d: string): string {
  return (
    `<path d="M-16,0L-26,-9-24,0-26,9Z" fill="${c}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M-18,0C-10,-11 10,-11 17,0C10,11 -10,11 -18,0Z" fill="${c}" stroke="${d}" stroke-width="2"/>` +
    `<path d="M3,-6Q6,0 3,6" stroke="${d}" stroke-width="1.6" fill="none"/><circle cx="10" cy="-2" r="2" fill="${INK}"/>`
  );
}

export const FISH_BLUE = fishShape('#8FD0EA', '#3E8DBA');
export const FISH_ORANGE = fishShape('#F7B267', '#C97A3D');

/** The red bucket of fish, tails sticking out. Origin: the middle of its base. */
export function bucket(): string {
  return (
    `<ellipse cy="2" rx="34" ry="7" fill="${INK}" opacity=".16"/>` +
    `<g transform="translate(-11,-50) rotate(78)">${FISH_BLUE}</g>` +
    `<g transform="translate(11,-52) rotate(102)">${FISH_ORANGE}</g>` +
    `<g transform="translate(1,-47) rotate(92)">${fishShape('#A7DCEE', '#3E8DBA')}</g>` +
    `<path d="M-27,-41L27,-41 22,-1Q0,4 -22,-1Z" fill="#EC5A43" stroke="#B8402D" stroke-width="3" stroke-linejoin="round"/>` +
    `<ellipse cy="-41" rx="27" ry="6" fill="none" stroke="#B8402D" stroke-width="3"/><path d="M-25,-28Q0,-23 25,-28M-23,-12Q0,-7 23,-12" stroke="#F07A62" stroke-width="3" fill="none"/>` +
    `<path d="M-26,-40C-30,-74 30,-74 26,-40" fill="none" stroke="#8D87A8" stroke-width="3" stroke-linecap="round"/>`
  );
}

/** A grey boulder with a snow cap. Origin: the middle of its base, about 112 wide. */
export function rock(): string {
  return (
    `<ellipse cy="2" rx="56" ry="10" fill="${INK}" opacity=".14"/>` +
    `<path d="M-52,0C-60,-26 -44,-52 -18,-58C2,-70 30,-62 44,-44C58,-30 58,-10 52,0Z" fill="#9AA6B8" stroke="#6F7C91" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M-30,-10C-24,-26 -8,-30 6,-26M18,-14C24,-24 34,-26 42,-20" stroke="#7E8BA0" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-38,-48C-28,-62 -6,-70 12,-66C28,-64 42,-54 46,-42C34,-48 22,-41 12,-46C2,-52 -10,-43 -22,-48C-30,-50 -34,-44 -38,-48Z" fill="#fff" stroke="#D6E4F0" stroke-width="2"/>`
  );
}

/** A ragged closed outline: the edge of the ice. */
export function jag(rx: number, ry: number, n: number, amp: number, seed = 7): string {
  let s = '';
  let v = seed;
  const rnd = () => {
    v = (v * 16807) % 2147483647;
    return v / 2147483647;
  };
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (i % 2 ? amp : -amp * 0.5) * (0.6 + rnd() * 0.7);
    s += `${i ? 'L' : 'M'}${q(Math.cos(a) * rx * k)},${q(Math.sin(a) * ry * k)}`;
  }
  return `${s}Z`;
}

/** The hole in the ice: a ragged white edge, dark water, slow ripples and a floating chip of ice. Origin: the middle of the water. */
export function holeArt(rx = 66, ry = 38): string {
  return (
    `<path d="${jag(rx, ry, 22, 0.09, 11)}" fill="#F4FBFF" stroke="#B9DCEE" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="${jag(rx * 0.82, ry * 0.76, 18, 0.06, 5)}" fill="url(#gWater)"/>` +
    `<path d="M${-rx * 0.76},-4C${-rx * 0.55},${-ry * 0.63} ${rx * 0.55},${-ry * 0.63} ${rx * 0.76},-4C${rx * 0.52},${-ry * 0.42} ${-rx * 0.52},${-ry * 0.42} ${-rx * 0.76},-4Z" fill="#0F2E4D" opacity=".5"/>` +
    `<g class="rip" fill="none" stroke="#7FC3E6" stroke-width="2.6" stroke-linecap="round"><path d="M-26,6q8,-5 16,0"/><path d="M6,12q8,-5 16,0"/><path d="M-6,-2q6,-4 12,0"/></g>` +
    `<g class="bob"><path d="M${q(rx * 0.42)},-8l11,-3 6,5 -9,5Z" fill="#E6F6FD" stroke="#A9D6EA" stroke-width="1.5"/></g>`
  );
}

/** The seal: grey, round-faced and kind, head and shoulders out of the water. Origin: the waterline. */
export function seal(withFish: boolean): string {
  let s =
    `<ellipse cy="2" rx="30" ry="7" fill="#9BD3EE" opacity=".5"/>` +
    `<path d="M-24,4C-26,-24 -18,-46 0,-48C18,-46 26,-24 24,4Z" fill="#8C96A8" stroke="#5D677A" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<ellipse cx="0" cy="-26" rx="13" ry="9" fill="#C9D0DB"/>` +
    `<circle cx="-8" cy="-36" r="3.4" fill="${INK}"/><circle cx="8" cy="-36" r="3.4" fill="${INK}"/><circle cx="-7" cy="-37.3" r="1.1" fill="#fff"/><circle cx="9" cy="-37.3" r="1.1" fill="#fff"/>` +
    `<ellipse cy="-29" rx="3.6" ry="2.6" fill="${INK}"/><path d="M-4,-24q4,3 8,0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<path d="M-6,-27h-14M-6,-25l-13,4M6,-27h14M6,-25l13,4" stroke="#5D677A" stroke-width="1.3" stroke-linecap="round"/>`;
  if (withFish) s += `<g transform="translate(20,-16) rotate(-20) scale(.8)">${FISH_ORANGE}</g>`;
  return s;
}

/** The seagull, standing on its post: white, grey wings, a yellow beak. Origin: the top of the post. */
export function gull(withFish: boolean): string {
  let s =
    `<path d="M-12,-10C-12,-36 6,-44 20,-34C30,-27 30,-10 18,-4C8,0 -12,2 -12,-10Z" fill="#fff" stroke="#9AA6B8" stroke-width="2.4"/>` +
    `<g class="wing back"><path d="M-14,-14C-26,-20 -36,-14 -40,-6C-28,-8 -18,-6 -10,-6Z" fill="#B9C3D1" stroke="#8C96A8" stroke-width="2" stroke-linejoin="round"/></g>` +
    `<g class="wing front"><path d="M-4,-18C4,-30 22,-28 24,-16C14,-20 4,-14 -4,-18Z" fill="#B9C3D1" stroke="#8C96A8" stroke-width="2" stroke-linejoin="round"/></g>` +
    `<circle cx="21" cy="-32" r="2.4" fill="${INK}"/><path d="M28,-31 40,-28 28,-25Z" fill="#FFB020" stroke="#C98300" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M2,0v6M10,0v6" stroke="#FFB020" stroke-width="3" stroke-linecap="round"/>`;
  if (withFish) s += `<g transform="translate(44,-24) rotate(80) scale(.7)">${FISH_BLUE}</g>`;
  return s;
}

const ANGLE: Readonly<Record<Dir, number>> = { up: 0, right: 90, down: 180, left: -90 };

/** A chunky arrow, centred on (x, y), `size` tall, pointing `dir`. */
export function glyph(dir: Dir, x: number, y: number, size: number, fill: string, extra = ''): string {
  return `<path transform="translate(${q(x)},${q(y)}) rotate(${ANGLE[dir]}) scale(${q(size / 24 * 100) / 100})" d="M0,-11 10,0 4.5,0 4.5,11 -4.5,11 -4.5,0 -10,0Z" fill="${fill}" stroke-linejoin="round"${extra}/>`;
}

/** A small wooden post with a round sign and an orange arrow. Origin: where the post meets the ice. */
export function signpost(dir: Dir, picked: boolean): string {
  return (
    `<ellipse cy="2" rx="12" ry="3.5" fill="${INK}" opacity=".18"/><rect x="-3" y="-30" width="6" height="32" rx="2.5" fill="#B07A4F" stroke="#7E5434" stroke-width="1.6"/>` +
    `<circle cy="-38" r="17" fill="${picked ? '#FFF3C4' : '#FFF8E6'}" stroke="${picked ? '#D9A514' : '#7E5434'}" stroke-width="${picked ? 3.4 : 2.4}"/>` +
    glyph(dir, 0, -38, 24, '#FF8F3F', ' stroke="#D9651C" stroke-width="1"')
  );
}

/** A bump: a little yellow burst. */
export function burst(x: number, y: number, scale = 1): string {
  return `<path transform="translate(${q(x)},${q(y)}) scale(${scale})" d="M0,-12 3,-4 12,-5 5,1 9,10 0,5 -9,10 -5,1 -12,-5 -3,-4Z" fill="#FFE27A" stroke="#D9A514" stroke-width="2" stroke-linejoin="round"/>`;
}

export function starPath(x: number, y: number, scale: number, fill = '#FFD24A'): string {
  return `<path transform="translate(${q(x)},${q(y)}) scale(${scale})" fill="${fill}" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z"/>`;
}

/** Dizzy stars circling above a chick's head (the head is at about y = −100 when standing). */
export function dizzyStars(y = -130): string {
  return `<g transform="translate(0,${y}) scale(1,.42)"><g class="orbit">${starPath(26, 0, 0.9)}${starPath(-13, 22, 0.75)}${starPath(-13, -22, 0.75)}</g></g>`;
}

/** The water-drop badge used wherever the water is meant: the fan, the legend, the wheel. */
export function dropBadge(x: number, y: number, r = 12): string {
  const k = r / 12;
  return `<g transform="translate(${q(x)},${q(y)}) scale(${q(k * 100) / 100})"><circle r="12" fill="#EC5A43" stroke="#fff" stroke-width="2.5"/><path d="M0,-6.5c-3,3.8-5,6.5-5,9a5,5 0 0 0 10,0c0-2.5-2-5.2-5-9Z" fill="#fff"/></g>`;
}

/** Confetti with little fish in it, for 3 stars. */
export function confetti(): string {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const cols = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4AA8DC', '#F7A8C4', '#FFFFFF'];
  let s = '';
  for (let i = 0; i < 44; i += 1) {
    const x = Math.round(-260 + rnd() * 1720);
    const rest = Math.round(60 + rnd() * 520);
    const dur = (3.6 + rnd() * 3.4).toFixed(2);
    const del = (-rnd() * 7).toFixed(2);
    const rot = Math.round(rnd() * 360);
    const c = cols[i % cols.length];
    const st = ` style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${del}s"`;
    const shape =
      i % 5 === 0
        ? `<g class="conf"${st}><g transform="scale(.6)">${FISH_BLUE}</g></g>`
        : i % 3 === 0
          ? `<circle class="conf" r="7" fill="${c}"${st}/>`
          : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}"${st}/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}
