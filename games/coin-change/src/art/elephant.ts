/**
 * The elephant shopkeeper, from the mock: lavender-grey, big pink-lined
 * ears, a striped apron with a coin in its pocket, a pencil by its ear (it
 * writes the jar labels) and its front feet on the counter.
 *
 * The parts that move have their own groups, each drawn around the point it
 * turns on: the ears, the trunk (from where it leaves the face), the eyes
 * (they blink, and glance at the mat when a coin lands), the body (breathes)
 * and the whole elephant (hops when happy).
 */
import { coin, INK, q } from './coins';

export type Mood = 'idle' | 'think' | 'happy' | 'worried';

const EL = { b: '#A9B4D9', d: '#8C97C2', d2: '#6F7AA8', l: '#D3DAF0', ear: '#F6BACB' };

/** Trunk shapes, drawn from where the trunk leaves the face (0, −120). */
const TRUNK: Record<Mood, string> = {
  idle: 'M0,0 C0,36 -4,58 10,70 C22,80 36,72 32,58',
  think: 'M0,0 C0,24 18,36 36,28 C50,22 50,6 38,0',
  happy: 'M0,4 C22,10 56,0 62,-32 C67,-56 54,-70 44,-61',
  worried: 'M0,0 C0,30 -4,48 -20,54 C-34,58 -40,42 -28,35',
};
const TIP: Record<Mood, [number, number]> = { idle: [32, 58], think: [38, 0], happy: [44, -61], worried: [-28, 35] };

function dotEye(x: number, y: number): string {
  return `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="5" ry="6.3" fill="${INK}"/><circle cx="1.7" cy="-2.2" r="1.8" fill="#fff"/></g></g>`;
}

function bigEye(x: number, y: number, r: number, px: number, py: number, pr: number): string {
  return `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="${r}" ry="${q(r * 1.14)}" fill="#fff"/><circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/><circle cx="${q(px + pr * 0.35)}" cy="${q(py - pr * 0.4)}" r="${q(pr * 0.34)}" fill="#fff"/></g></g>`;
}

function arcEye(x: number, y: number, w: number): string {
  return `<path d="M${x - w} ${y + 2}Q${x} ${y - w - 1} ${x + w} ${y + 2}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
}

function ear(side: -1 | 1, mood: Mood): string {
  const tilt = mood === 'happy' ? 14 : mood === 'worried' ? -9 : 3;
  const cls = mood === 'happy' ? 'ear wig fast' : `ear flap${side < 0 ? ' late' : ''}`;
  return (
    `<g transform="translate(${side * 70},-134) rotate(${side * tilt})"><g class="${cls}">` +
    `<path d="M0,-58C${side * 70},-80 ${side * 100},-22 ${side * 84},28C${side * 70},70 ${side * 22},74 0,54Z" fill="${EL.b}"/>` +
    `<path d="M${side * 10},-38C${side * 58},-54 ${side * 78},-12 ${side * 66},24C${side * 56},50 ${side * 24},52 ${side * 10},38Z" fill="${EL.ear}"/></g></g>`
  );
}

/** The head with its ears and trunk. Also used on its own in the cards (as a symbol). */
export function elephantHead(mood: Mood): string {
  let s = ear(-1, mood) + ear(1, mood);
  s += `<ellipse cy="-132" rx="70" ry="66" fill="${EL.b}"/>`;
  s += `<ellipse cx="-22" cy="-172" rx="24" ry="10" fill="${EL.l}" opacity=".6"/>`;
  s += `<path d="M-7-196q-4-12-12-15M0-197q0-14 4-20M7-196q6-10 14-11" fill="none" stroke="${EL.d2}" stroke-width="3.5" stroke-linecap="round"/>`;
  s += '<circle cx="-46" cy="-110" r="11" fill="#F58A8A" opacity=".5"/><circle cx="46" cy="-110" r="11" fill="#F58A8A" opacity=".5"/>';
  // The mouth sits under the trunk, so it goes first.
  if (mood === 'happy') {
    s += '<path d="M-30-104Q0-58 30-104Z" fill="#8C2F2F" stroke="#8C2F2F" stroke-width="3" stroke-linejoin="round"/><path d="M-14-80Q0-70 14-80Q0-88-14-80Z" fill="#F58A8A"/>';
  } else if (mood === 'worried') {
    s += `<path d="M-22-92q5.5-5 11 0t11 0 11 0 11 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  } else if (mood === 'think') {
    s += `<path d="M-24-98Q-12-92-2-97" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
  } else {
    s += `<path d="M-30-102Q0-78 30-102" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  }
  // Eyes and brows.
  s += '<g class="eyes">';
  if (mood === 'happy') s += arcEye(-26, -140, 8) + arcEye(26, -140, 8);
  else if (mood === 'worried')
    s += `${bigEye(-26, -140, 9, 0, 1.5, 4)}${bigEye(26, -140, 9, 0, 1.5, 4)}<path d="M-38-158-16-164M16-164 38-158" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  else if (mood === 'think')
    s += `${bigEye(-26, -142, 8.5, 2.5, -3, 4)}${bigEye(26, -142, 8.5, 2.5, -3, 4)}<path d="M14-162Q26-170 38-163" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  else s += dotEye(-26, -140) + dotEye(26, -140);
  s += '</g>';
  // The trunk: a thick round stroke, with short dashes of a darker stroke for its wrinkles.
  const d = TRUNK[mood];
  const [tx, ty] = TIP[mood];
  s += `<g transform="translate(0,-120)"><g class="trunk${mood === 'idle' ? ' sway' : ''}">`;
  s += `<path d="${d}" fill="none" stroke="${EL.b}" stroke-width="30" stroke-linecap="round"/>`;
  s += `<path d="${d}" fill="none" stroke="${EL.d}" stroke-width="22" stroke-dasharray="2.5 13" stroke-dashoffset="-20" opacity=".55"/>`;
  s += `<circle cx="${tx}" cy="${ty}" r="8" fill="${EL.d}"/><circle cx="${tx - 3}" cy="${ty}" r="2.3" fill="${EL.d2}"/><circle cx="${tx + 3}" cy="${ty}" r="2.3" fill="${EL.d2}"/>`;
  s += '</g></g>';
  // The pencil it writes the jar labels with.
  s += `<g transform="translate(58,-184) rotate(40)"><rect x="-5" y="-30" width="10" height="50" rx="2" fill="#FFD24A"/><rect x="-5" y="-30" width="10" height="9" rx="2" fill="#F7A8C4"/><path d="M-5 20 0 32 5 20Z" fill="#F3D9A8"/><path d="M-1.7 28 0 32 1.7 28Z" fill="${INK}"/></g>`;
  if (mood === 'worried') {
    s += '<g fill="#8FD8F5" stroke="#5DC1E0" stroke-width="1.4"><path class="drop" d="M-84-176q-7 10 0 14 7-4 0-14Z"/><path class="drop" style="animation-delay:-.6s" d="M92-184q-7 10 0 14 7-4 0-14Z"/></g>';
  }
  if (mood === 'think') {
    s += '<g fill="#fff" stroke="#CFC3F2" stroke-width="2"><circle class="tdot" cx="-78" cy="-214" r="6"/><circle class="tdot" style="animation-delay:-.3s" cx="-98" cy="-234" r="8.5"/><circle class="tdot" style="animation-delay:-.6s" cx="-124" cy="-256" r="11"/></g>';
  }
  return s;
}

/** The whole shopkeeper behind the counter. Origin = middle of the counter's back edge; only the top half shows. */
export function elephant(mood: Mood): string {
  let s = '<g class="breathe">';
  s += `<path d="M-84,6C-86-40-64-76 0-76S86-40 84,6Z" fill="${EL.b}"/>`;
  s += '<path d="M-40-62-58-86M40-62 58-86" stroke="#FFF8E6" stroke-width="11" stroke-linecap="round"/>';
  s += '<path d="M-46-64H46L56,6H-56Z" fill="#FFF8E6"/>';
  s += '<g fill="#FFD0A0"><rect x="-36" y="-64" width="12" height="70"/><rect x="-6" y="-64" width="12" height="70"/><rect x="24" y="-64" width="12" height="70"/></g>';
  s += `<g transform="translate(0,-40)">${coin(4, 10)}</g><rect x="-17" y="-38" width="34" height="26" rx="7" fill="#FF8F3F"/><path d="M-17-30h34" stroke="#D9651C" stroke-width="2.5"/>`;
  s += elephantHead(mood);
  s += '</g>';
  // Front feet resting on the counter.
  for (const x of [-62, 62]) {
    s += `<g transform="translate(${x},2)"><rect x="-27" y="-32" width="54" height="34" rx="16" fill="${EL.b}"/><path d="M-27-14h54" stroke="${EL.d}" stroke-width="2" opacity=".4"/>`;
    s += '<g fill="#FFF5E2"><ellipse cx="-14" cy="-3" rx="6.5" ry="5"/><ellipse cx="0" cy="-2" rx="6.5" ry="5"/><ellipse cx="14" cy="-3" rx="6.5" ry="5"/></g></g>';
  }
  return s;
}

/** The elephant's head as a symbol for the cards and the counter sign. */
export const HEAD_VIEWBOX = '-160 -262 320 250';
