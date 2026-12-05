/**
 * Bobo and his nine brothers and sisters: penguin chicks with a navy body, a
 * white heart-shaped face and belly, an orange beak and feet, rosy cheeks, a
 * bobble hat and a yellow scarf with orange stripes. They are told apart by
 * the colour of their hats; Bobo is always chick 0, in red.
 *
 * Drawings are SVG strings. The origin is between the feet; a standing chick
 * is about 120 tall. The parts that move have their own groups: `.eyes`
 * (blinking), `.pompom` (bobbing), `.flip` (flippers), `.body` (breathing).
 */
import { INK, fishShape } from './props';

export { INK };

const BODY = '#34446E';
const BODY_D = '#1F2A48';
const FACE = '#FFFDF7';
const BEAK = '#FF9F2E';
const BEAK_D = '#D9741C';

/** The bobble hats: Bobo's red, then blue, green, purple, yellow, pink, teal, orange, lime and slate. */
export const HATS: readonly (readonly [string, string])[] = [
  ['#EC5A43', '#B8402D'],
  ['#4AA8DC', '#2F7FAF'],
  ['#3DB37A', '#2A8A5B'],
  ['#9B6BD6', '#7449AE'],
  ['#FFB020', '#C98300'],
  ['#F27BA8', '#C9527E'],
  ['#2BB3A8', '#1C857D'],
  ['#FF8F3F', '#D9651C'],
  ['#8CC63F', '#679A27'],
  ['#5C7FA6', '#3F5F84'],
];

export type Face = '' | 'happy' | 'oops' | 'dizzy';
export type Pose = 'stand' | 'cheer' | 'swim' | 'head' | 'slide';

const EYES = [-8, 8];

/** The head, centred at (0, −80), with its hat. */
export function headArt(face: Face, hat: number): string {
  const [hatC, hatD] = HATS[hat % HATS.length];
  let s = `<circle cy="-80" r="25" fill="${BODY}" stroke="${BODY_D}" stroke-width="2.6"/>`;
  s += `<path d="M0,-86C-5,-95 -21,-93 -20,-79C-19,-68 -9,-62 0,-60C9,-62 19,-68 20,-79C21,-93 5,-95 0,-86Z" fill="${FACE}"/>`;
  const beak = `<path d="M-6.2,-71Q0,-74 6.2,-71L0,-63Z" fill="${BEAK}" stroke="${BEAK_D}" stroke-width="1.6" stroke-linejoin="round"/>`;
  if (face === 'happy') {
    s += EYES.map((x) => `<path d="M${x - 4},-76Q${x},-82 ${x + 4},-76" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`).join('');
    s += `<path d="M-6.5,-71Q0,-74 6.5,-71L0,-66.5Z" fill="${BEAK}" stroke="${BEAK_D}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-5,-66Q0,-59 5,-66Z" fill="#C2452E" stroke="${BEAK_D}" stroke-width="1.4" stroke-linejoin="round"/>`;
  } else if (face === 'oops') {
    s += EYES.map((x) => `<circle cx="${x}" cy="-77" r="5.2" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="-78" r="2.5" fill="${INK}"/>`).join('');
    s += `<path d="M-6,-71Q0,-74 6,-71L0,-68Z" fill="${BEAK}" stroke="${BEAK_D}" stroke-width="1.6" stroke-linejoin="round"/><ellipse cy="-64.5" rx="3.6" ry="4" fill="#C2452E" stroke="${BEAK_D}" stroke-width="1.4"/>`;
  } else if (face === 'dizzy') {
    s += EYES.map((x) => `<path d="M${x - 4},-77a4,4 0 1,1 4,4a2.6,2.6 0 1,1 -2.4,-2.8" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('');
    s += beak;
  } else {
    s += `<g class="eyes">${EYES.map((x) => `<ellipse cx="${x}" cy="-77" rx="3.6" ry="4.6" fill="${INK}"/><circle cx="${x + 1.3}" cy="-78.8" r="1.4" fill="#fff"/>`).join('')}</g>`;
    s += beak;
  }
  s += `<circle cx="-14" cy="-69" r="3.8" fill="#F58A8A" opacity=".55"/><circle cx="14" cy="-69" r="3.8" fill="#F58A8A" opacity=".55"/>`;
  s +=
    `<g transform="rotate(-7 0 -92)"><path d="M-24,-89C-25,-112 25,-112 24,-89Z" fill="${hatC}" stroke="${hatD}" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="M-11,-104-9,-93M0,-107V-93M11,-104 9,-93" stroke="${hatD}" stroke-width="2" stroke-linecap="round" opacity=".7"/>` +
    `<rect x="-26.5" y="-96" width="53" height="9" rx="4.5" fill="#FFF8E6" stroke="#D9C9A8" stroke-width="1.8"/>` +
    `<g class="pompom"><circle cy="-113" r="8" fill="#FFF8E6" stroke="#D9C9A8" stroke-width="1.8"/></g></g>`;
  return s;
}

const flipper = (x: number, y: number, a: number, cls: string) =>
  `<g class="flip ${cls}" style="transform-origin:${x}px ${y - 14}px"><ellipse cx="${x}" cy="${y}" rx="7.5" ry="19" transform="rotate(${a} ${x} ${y})" fill="${BODY}" stroke="${BODY_D}" stroke-width="2.4"/></g>`;

/** The whole chick, upright (or cheering), without its shadow. */
function figure(face: Face, hat: number, cheer: boolean): string {
  let fig = `<ellipse cx="-12" cy="-3" rx="11" ry="5" fill="${BEAK}" stroke="${BEAK_D}" stroke-width="2"/><ellipse cx="12" cy="-3" rx="11" ry="5" fill="${BEAK}" stroke="${BEAK_D}" stroke-width="2"/>`;
  fig += `<ellipse cy="-40" rx="31" ry="37" fill="${BODY}" stroke="${BODY_D}" stroke-width="2.6"/><ellipse cy="-34" rx="22" ry="28" fill="${FACE}"/>`;
  fig += cheer ? flipper(-33, -66, -38, 'l') + flipper(33, -66, 38, 'r') : flipper(-30, -40, 18, 'l') + flipper(30, -40, -18, 'r');
  fig += headArt(face, hat);
  fig +=
    `<path d="M-22,-61Q0,-51 22,-61L22,-54Q0,-44 -22,-54Z" fill="#FFD24A" stroke="#D9A514" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M8,-53 13,-37 20,-39 16,-55Z" fill="#FFD24A" stroke="#D9A514" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.5,-46 17.5,-48M12,-41 19,-43" stroke="#FF8F3F" stroke-width="2.2"/>`;
  if (cheer) fig += `<g transform="translate(47,-98) rotate(-30)">${fishShape('#8FD0EA', '#3E8DBA')}</g>`;
  return fig;
}

/**
 * A chick. `hat` picks the bobble hat (0 is Bobo's red one).
 * - stand: upright, breathing.
 * - cheer: flippers up, holding a fish.
 * - slide: a belly-slide, head first to the left, with speed lines (mirror it for the right).
 * - swim: just the head and flippers out of the water (clip it at y = 0).
 * - head: the head alone.
 */
export function chickArt(face: Face, pose: Pose, hat = 0): string {
  if (pose === 'head') return headArt(face, hat);
  if (pose === 'swim') {
    return (
      `<ellipse cx="0" cy="-2" rx="34" ry="9" fill="#9BD3EE" opacity=".45"/>` +
      `<ellipse cx="-30" cy="-8" rx="7.5" ry="19" transform="rotate(-62 -30 -8)" fill="${BODY}" stroke="${BODY_D}" stroke-width="2.4"/>` +
      `<ellipse cx="30" cy="-8" rx="7.5" ry="19" transform="rotate(62 30 -8)" fill="${BODY}" stroke="${BODY_D}" stroke-width="2.4"/>` +
      `<g transform="translate(0,46)">${headArt(face, hat)}</g>`
    );
  }
  if (pose === 'slide') {
    return (
      `<ellipse cy="0" rx="58" ry="7" fill="${INK}" opacity=".16"/>` +
      `<g class="speed"><path d="M44,-34h30M50,-20h24M40,-48h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="58" cy="-6" r="7" fill="#fff"/><circle cx="70" cy="-10" r="5" fill="#fff"/></g>` +
      `<g transform="translate(22,-26) rotate(-80)">${figure(face, hat, false)}</g>`
    );
  }
  return `<ellipse cy="0" rx="30" ry="6.5" fill="${INK}" opacity=".16"/><g class="body">${figure(face, hat, pose === 'cheer')}</g>`;
}

/** A chick's head for the HUD counter and cards: viewBox "-30 -124 60 66". */
export const HEAD_VIEWBOX = '-30 -124 60 66';
