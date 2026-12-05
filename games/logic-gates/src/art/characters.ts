/**
 * Mimi the mouse, her baby brother Peanut, and Grandpa Hedgehog: generic
 * cartoon animals in the game's flat, outlined style. Each is split into
 * groups so its parts can move (ears, eyes, tail, arms).
 */
import { INK } from './parts';

export type Face = '' | 'happy' | 'oops' | 'sleep';
/** stand; cheer (both arms up); wave (one arm up); hold (arms round something in front). */
export type Pose = 'stand' | 'cheer' | 'wave' | 'hold';

const F = '#C2BCD3';
const D = '#8E87A3';
const P = '#F7A8B8';

function face(kind: Face, eyeY = -75, eyeX = 8.5): string {
  const E = [-eyeX, eyeX];
  let f = '';
  if (kind === 'happy')
    f +=
      E.map((x) => `<path d="M${x - 4},${eyeY + 2}Q${x},${eyeY - 4} ${x + 4},${eyeY + 2}" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('') +
      `<path d="M-5,${eyeY + 15}Q0,${eyeY + 21} 5,${eyeY + 15}Z" fill="#C2452E" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  else if (kind === 'oops')
    f +=
      E.map((x) => `<circle cx="${x}" cy="${eyeY}" r="5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="${eyeY - 0.5}" r="2.4" fill="${INK}"/>`).join('') +
      `<ellipse cy="${eyeY + 17.5}" rx="3" ry="3.4" fill="#C2452E" stroke="${INK}" stroke-width="1.3"/>`;
  else if (kind === 'sleep')
    f +=
      E.map((x) => `<path d="M${x - 4},${eyeY + 1}Q${x},${eyeY + 5} ${x + 4},${eyeY + 1}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('') +
      `<path d="M-3,${eyeY + 16.5}Q0,${eyeY + 18.5} 3,${eyeY + 16.5}" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  else
    f +=
      `<g class="blink">${E.map((x) => `<ellipse cx="${x}" cy="${eyeY}" rx="3" ry="3.8" fill="${INK}"/><circle cx="${x + 1}" cy="${eyeY - 1.5}" r="1.1" fill="#fff"/>`).join('')}</g>` +
      `<path d="M0,${eyeY + 14}v2.4M0,${eyeY + 16.4}q-3,2.6 -5.2,0M0,${eyeY + 16.4}q3,2.6 5.2,0" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  return f;
}

const arm = (x: number, y: number, rot: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="10.5" transform="rotate(${rot} ${x} ${y})" fill="${F}" stroke="${D}" stroke-width="2.2"/>`;

/**
 * Mimi. Origin = between her feet; she is about 112 tall. `held` is drawn in
 * front of her tummy, inside her arms (Peanut, or a teddy).
 */
export function mimiArt(kind: Face, pose: Pose, held = ''): string {
  let s = `<ellipse rx="26" ry="5.5" fill="${INK}" opacity=".16"/>`;
  let f = '';
  f += `<g class="m-tail"><path d="M16,-12C40,-8 46,-30 34,-40C28,-45 22,-40 26,-35" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/></g>`;
  f += `<ellipse cx="-10" cy="-3" rx="10" ry="5" fill="${F}" stroke="${D}" stroke-width="2.2"/><ellipse cx="10" cy="-3" rx="10" ry="5" fill="${F}" stroke="${D}" stroke-width="2.2"/>`;
  f += '<ellipse cy="-30" rx="22" ry="26" fill="#9FC8F0" stroke="#5E93C8" stroke-width="2.4"/>';
  f += '<circle cx="-8" cy="-38" r="2.6" fill="#fff"/><circle cx="7" cy="-28" r="2.6" fill="#fff"/><circle cx="-6" cy="-18" r="2.6" fill="#fff"/><circle cx="10" cy="-44" r="2.2" fill="#fff"/>';
  if (pose === 'cheer') f += `<g class="wavearm">${arm(-24, -56, -30)}</g>${arm(24, -56, 30)}`;
  else if (pose === 'wave') f += `${arm(-20, -32, 16)}<g class="wavearm r">${arm(24, -56, 30)}</g>`;
  else if (pose === 'hold') f += `${held}${arm(-13, -30, -62)}${arm(13, -30, 62)}`;
  else f += `${arm(-20, -32, 16)}${arm(20, -32, -16)}`;
  f += `<g class="m-ears"><circle cx="-21" cy="-92" r="15" fill="${F}" stroke="${D}" stroke-width="2.4"/><circle cx="-21" cy="-92" r="9" fill="${P}"/><circle cx="21" cy="-92" r="15" fill="${F}" stroke="${D}" stroke-width="2.4"/><circle cx="21" cy="-92" r="9" fill="${P}"/></g>`;
  f += `<ellipse cy="-72" rx="23" ry="21" fill="${F}" stroke="${D}" stroke-width="2.4"/><ellipse cy="-63" rx="12" ry="8" fill="#E4E0EE"/>`;
  f += face(kind);
  f += '<ellipse cy="-64" rx="4" ry="3" fill="#F27B98"/>';
  f += `<path d="M-9,-64H-26M-9,-62L-24,-57M9,-64H26M9,-62L24,-57" stroke="${D}" stroke-width="1.3" stroke-linecap="round"/>`;
  f += '<circle cx="-14" cy="-63" r="3.4" fill="#F58A8A" opacity=".45"/><circle cx="14" cy="-63" r="3.4" fill="#F58A8A" opacity=".45"/>';
  f +=
    '<path d="M-20,-84C-18,-104 6,-112 22,-100C14,-98 12,-92 20,-86Z" fill="#5B7BE0" stroke="#3F5BB8" stroke-width="2" stroke-linejoin="round"/><g class="pompom"><circle cx="25" cy="-101" r="5" fill="#FFD24A" stroke="#D9A514" stroke-width="1.5"/></g>';
  return `${s}<g class="breathe">${f}</g>`;
}

/** Mimi's head, for cards and the wish card (a 72 × 72 box: -36 -122 72 72). */
export function mimiHead(kind: Face = 'happy'): string {
  return mimiArt(kind, 'stand');
}

export const MIMI_HEAD_VIEWBOX = '-36 -122 72 72';

export type BabyFace = 'awake' | 'yawn' | 'sleep';

/** Peanut, lying down: in his cot or in Mimi's arms. Origin = his middle; about 64 × 34. */
export function peanutArt(kind: BabyFace): string {
  let s = '';
  s += `<g class="wriggle"><ellipse cx="9" cy="2" rx="23" ry="12.5" fill="#FFF1B0" stroke="#E0C760" stroke-width="2.2"/>`;
  s += '<ellipse cx="30" cy="5" rx="5" ry="4" fill="#FFF1B0" stroke="#E0C760" stroke-width="2"/>';
  s += `<path d="M28,8C36,12 38,4 34,1" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`;
  s += '<circle cx="2" cy="-1" r="2" fill="#fff" opacity=".8"/><circle cx="14" cy="5" r="2" fill="#fff" opacity=".8"/></g>';
  s += `<circle cx="-20" cy="-14" r="8" fill="${F}" stroke="${D}" stroke-width="2"/><circle cx="-20" cy="-14" r="4.6" fill="${P}"/>`;
  s += `<circle cx="-16" cy="-2" r="13" fill="${F}" stroke="${D}" stroke-width="2.2"/><ellipse cx="-14" cy="4" rx="7" ry="5" fill="#E4E0EE"/>`;
  s += '<ellipse cx="-13.5" cy="0" rx="2.4" ry="1.8" fill="#F27B98"/>';
  if (kind === 'awake')
    s += `<g class="blink"><circle cx="-20" cy="-4" r="2" fill="${INK}"/><circle cx="-10" cy="-4" r="2" fill="${INK}"/></g><path d="M-16,5q2,2 4,0" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  else {
    s += `<path d="M-22,-4q2,2.5 4,0M-12,-4q2,2.5 4,0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    if (kind === 'yawn') s += `<ellipse cx="-14" cy="6.5" rx="2.6" ry="3.2" fill="#C2452E" stroke="${INK}" stroke-width="1.1"/>`;
  }
  s += '<circle cx="-23" cy="2" r="2.4" fill="#F58A8A" opacity=".45"/>';
  return s;
}

/** Grandpa Hedgehog, facing right, leaning on his stick. Origin = between his feet; about 100 tall. */
export function grandpaArt(pose: 'stand' | 'wave'): string {
  const spines: string[] = [];
  const cx = -6;
  const cy = -50;
  for (let i = 0; i <= 22; i += 1) {
    const a = ((105 + (i / 22) * 200) * Math.PI) / 180;
    const r = i % 2 === 0 ? 40 : 50;
    spines.push(`${Math.round(cx + Math.cos(a) * r * 0.95)},${Math.round(cy - Math.sin(a) * r)}`);
  }
  let s = `<ellipse rx="28" ry="5.5" fill="${INK}" opacity=".16"/>`;
  let f = '';
  f += `<path d="M${spines.join(' L')} Z" fill="#8A5A2E" stroke="#5E3E27" stroke-width="2.4" stroke-linejoin="round"/>`;
  f += '<path d="M-22,-70 l-8,-6M-30,-48 l-9,-2M-24,-28 l-8,3" stroke="#B07A44" stroke-width="2.4" stroke-linecap="round"/>';
  f += '<ellipse cx="-8" cy="-3" rx="9" ry="4.5" fill="#6E4A30"/><ellipse cx="10" cy="-3" rx="9" ry="4.5" fill="#6E4A30"/>';
  f += '<ellipse cx="2" cy="-32" rx="19" ry="25" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2.4"/>';
  f += '<path d="M-14,-52Q2,-44 18,-52L16,-44Q2,-38 -12,-44Z" fill="#EC5A43" stroke="#B8402E" stroke-width="1.8" stroke-linejoin="round"/><path d="M10,-46l4,14 5,-2 -3,-12Z" fill="#EC5A43" stroke="#B8402E" stroke-width="1.6" stroke-linejoin="round"/>';
  // The head: a cream face with a pointy snout.
  f += '<path d="M-10,-72C-10,-88 8,-92 18,-82L36,-70Q38,-64 32,-63L14,-60C2,-58 -10,-62 -10,-72Z" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2.4" stroke-linejoin="round"/>';
  f += `<circle cx="35" cy="-67" r="3.6" fill="${INK}"/>`;
  f += '<circle cx="0" cy="-86" r="6" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2"/><circle cx="0" cy="-86" r="3" fill="#E9B8A8"/>';
  f += `<g class="blink"><circle cx="9" cy="-74" r="2" fill="${INK}"/><circle cx="21" cy="-73" r="2" fill="${INK}"/></g>`;
  f += `<circle cx="9" cy="-74" r="5.5" fill="none" stroke="${INK}" stroke-width="1.8"/><circle cx="21" cy="-73" r="5.5" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="M14.4,-74H15.6M3.5,-75L-3,-77" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  f += `<path d="M18,-64q4,3 8,0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="-64" r="3" fill="#F58A8A" opacity=".5"/>`;
  // The stick, and the arm that holds it.
  f += '<path d="M32,0V-46Q32,-56 24,-56Q18,-56 18,-50" fill="none" stroke="#6E4A30" stroke-width="4.5" stroke-linecap="round"/>';
  f += '<ellipse cx="25" cy="-36" rx="5" ry="10" transform="rotate(-30 25 -36)" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2"/>';
  if (pose === 'wave') f += '<g class="wavearm"><ellipse cx="-16" cy="-62" rx="5" ry="11" transform="rotate(-25 -16 -62)" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2"/></g>';
  else f += '<ellipse cx="-14" cy="-30" rx="5" ry="10" transform="rotate(20 -14 -30)" fill="#F6E1BE" stroke="#C9A57A" stroke-width="2"/>';
  return `${s}<g class="lean">${f}</g>`;
}

/** A teddy bear (Mimi's, in the toy cupboard). Origin = its middle; about 36 tall. */
export function teddyArt(): string {
  return (
    '<circle cx="-9" cy="-14" r="5" fill="#C98A4E" stroke="#8A5A2E" stroke-width="1.6"/><circle cx="9" cy="-14" r="5" fill="#C98A4E" stroke="#8A5A2E" stroke-width="1.6"/>' +
    '<ellipse cy="6" rx="12" ry="12" fill="#C98A4E" stroke="#8A5A2E" stroke-width="1.8"/><ellipse cy="8" rx="6.5" ry="6.5" fill="#E0AC72"/>' +
    '<circle cy="-8" r="10" fill="#C98A4E" stroke="#8A5A2E" stroke-width="1.8"/><ellipse cy="-5" rx="4.5" ry="3.5" fill="#E0AC72"/>' +
    `<circle cx="-3.5" cy="-10" r="1.4" fill="${INK}"/><circle cx="3.5" cy="-10" r="1.4" fill="${INK}"/><circle cy="-6" r="1.4" fill="${INK}"/>` +
    '<path d="M-6,1l-4,-2M6,1l4,-2" stroke="#8A5A2E" stroke-width="3" stroke-linecap="round"/><path d="M-5,-1h10l-2,3h-6Z" fill="#EC5A43"/>'
  );
}
