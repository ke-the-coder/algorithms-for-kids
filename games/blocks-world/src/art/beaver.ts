/**
 * The beaver (小河狸), from the mock: in an orange hard hat, holding the
 * crane's remote on a strap. It is the child's companion, not a teacher.
 * Its moods: idle (blinking), happy (arms up, on a win), worried (paws on its
 * cheeks, sweat drops, on the oops) and think (eyes up, a paw on its chin,
 * dots rising, on "So close?" and on plan levels).
 *
 * The parts are grouped so they can move on their own: `.bv-tail` wags,
 * `.blink` closes the eyes, `.bv-arm` swings, and the whole figure breathes.
 * The origin is at its feet, bottom centre.
 */
import { INK } from './blocks';

export type Mood = 'idle' | 'happy' | 'worried' | 'think';

const FUR = '#B07445';
const FUR_DARK = '#7E4F2C';
const MUZZLE = '#F2D3A8';
const TAIL = '#6B4730';
const TAIL_LINES = '#563823';
const HAT = '#FF9F2E';
const HAT_DARK = '#D9741A';
const STRAP = '#4A4D66';
const q = (value: number): number => Math.round(value * 10) / 10;

const dotEye = (x: number, y: number) =>
  `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="4.4" ry="5.5" fill="${INK}"/><circle cx="1.5" cy="-1.9" r="1.6" fill="#fff"/></g></g>`;

const bigEye = (x: number, y: number, r: number, px: number, py: number, pr: number) =>
  `<g transform="translate(${x},${y})"><g class="blink"><ellipse rx="${r}" ry="${q(r * 1.14)}" fill="#fff"/><circle cx="${px}" cy="${py}" r="${pr}" fill="${INK}"/><circle cx="${q(px + pr * 0.35)}" cy="${q(py - pr * 0.4)}" r="${q(pr * 0.34)}" fill="#fff"/></g></g>`;

const arcEye = (x: number, y: number, w: number) =>
  `<path d="M${x - w} ${y + 2}Q${x} ${y - w - 1} ${x + w} ${y + 2}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;

/** The head and hard hat, in the full figure's coordinates (also used for the cards). */
export function beaverHead(mood: Mood): string {
  let eyes: string;
  let mouth: string;
  let brows = '';
  let extra = '';
  if (mood === 'happy') {
    eyes = arcEye(-13, -114, 6.5) + arcEye(13, -114, 6.5);
    mouth =
      '<path d="M-12-96Q0-78 12-96Z" fill="#8C2F2F" stroke="#8C2F2F" stroke-width="2" stroke-linejoin="round"/><rect x="-6" y="-96" width="12" height="7" rx="1.5" fill="#fff"/><path d="M0-96v7" stroke="#DCCFB8" stroke-width="1.2"/>';
  } else if (mood === 'worried') {
    eyes = bigEye(-13, -114, 7.5, 0, 1, 3.3) + bigEye(13, -114, 7.5, 0, 1, 3.3);
    brows = `<path d="M-21-126-7-131M7-131 21-126" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    mouth =
      `<path d="M-7-94q3.5-3 7 0t7 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
      '<rect x="-5.5" y="-92" width="11" height="8" rx="1.5" fill="#fff" stroke="#DCCFB8" stroke-width="1.2"/>';
    extra =
      '<g fill="#8FD8F5" stroke="#5DC1E0" stroke-width="1.2"><path class="drop" d="M-40-122q-6 9 0 12 6-3 0-12Z"/><path class="drop" style="animation-delay:-.6s" d="M42-128q-6 9 0 12 6-3 0-12Z"/></g>';
  } else if (mood === 'think') {
    eyes = bigEye(-13, -115, 7, -2.4, -2.6, 3.4) + bigEye(13, -115, 7, -2.4, -2.6, 3.4);
    brows = `<path d="M-21-128Q-14-133-6-130" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    mouth =
      `<path d="M-7-95Q1-93 8-97" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
      '<rect x="-6" y="-94" width="12" height="10" rx="1.5" fill="#fff" stroke="#DCCFB8" stroke-width="1.2"/><path d="M0-94v10" stroke="#DCCFB8" stroke-width="1.2"/>';
  } else {
    eyes = dotEye(-13, -114) + dotEye(13, -114);
    mouth =
      `<path d="M-8-96Q0-91 8-96" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
      '<rect x="-6" y="-94" width="12" height="11" rx="1.5" fill="#fff" stroke="#DCCFB8" stroke-width="1.2"/><path d="M0-94v11" stroke="#DCCFB8" stroke-width="1.2"/>';
  }
  return (
    `<circle cx="-30" cy="-124" r="9" fill="${FUR}"/><circle cx="-30" cy="-124" r="4.5" fill="${FUR_DARK}"/>` +
    `<circle cx="30" cy="-124" r="9" fill="${FUR}"/><circle cx="30" cy="-124" r="4.5" fill="${FUR_DARK}"/>` +
    `<circle cx="0" cy="-110" r="34" fill="${FUR}"/>` +
    `<ellipse cx="0" cy="-94" rx="20" ry="14" fill="${MUZZLE}"/>` +
    '<circle cx="-23" cy="-99" r="5.5" fill="#F58A8A" opacity=".55"/><circle cx="23" cy="-99" r="5.5" fill="#F58A8A" opacity=".55"/>' +
    eyes +
    brows +
    '<ellipse cx="0" cy="-103" rx="7.5" ry="5.5" fill="#3B2A22"/><ellipse cx="-2" cy="-105" rx="2.4" ry="1.4" fill="#fff" opacity=".7"/>' +
    mouth +
    extra +
    `<ellipse cx="0" cy="-132" rx="40" ry="7.5" fill="${HAT_DARK}"/>` +
    `<path d="M-29-132C-29-170 29-170 29-132Z" fill="${HAT}"/>` +
    `<path d="M0-162V-133" stroke="${HAT_DARK}" stroke-width="6" stroke-linecap="round" opacity=".55"/>` +
    '<path d="M-19-142Q-15-155-5-159" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".5"/>'
  );
}

/** Arm curves (shoulder to paw) and paw centres for each mood: left, then right. */
const ARMS: Readonly<Record<Mood, readonly [string, string, readonly [number, number], readonly [number, number]]>> = {
  happy: ['M-27-70Q-46-82-44-110', 'M27-70Q46-82 44-110', [-44, -113], [44, -113]],
  worried: ['M-27-70Q-46-80-31-95', 'M27-70Q46-80 31-95', [-29, -97], [29, -97]],
  think: ['M-27-68Q-36-50-17-46', 'M27-68Q36-82 15-82', [-17, -46], [15, -82]],
  idle: ['M-27-68Q-36-50-17-46', 'M27-68Q36-50 17-46', [-17, -46], [17, -46]],
};

const arm = (side: 'l' | 'r', d: string, paw: readonly [number, number]) =>
  `<g class="bv-arm bv-arm-${side}"><path d="${d}" fill="none" stroke="${FUR}" stroke-width="13" stroke-linecap="round"/>` +
  `<circle cx="${paw[0]}" cy="${paw[1]}" r="7.5" fill="${FUR}" stroke="${FUR_DARK}" stroke-width="1.5"/></g>`;

/** The whole beaver for a mood. Its shadow is drawn separately, so it stays put when the beaver jumps. */
export function beaverArt(mood: Mood): string {
  const [leftArm, rightArm, leftPaw, rightPaw] = ARMS[mood];
  let s =
    // The tail, behind: flat and cross-hatched, pivoting where it meets the body.
    `<g class="bv-tail"><g transform="translate(22,-14) rotate(64)"><rect x="-17" y="-66" width="34" height="68" rx="17" fill="${TAIL}"/>` +
    `<path d="M-11-54 11-34M-11-38 11-18M-11-22 9-4M11-54-11-34M11-38-11-18" stroke="${TAIL_LINES}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/></g></g>` +
    `<ellipse cx="-18" cy="-3" rx="15" ry="7" fill="${FUR_DARK}"/><ellipse cx="18" cy="-3" rx="15" ry="7" fill="${FUR_DARK}"/>` +
    `<g class="bv-body"><path d="M-33-6C-42-44-30-84 0-84C30-84 42-44 33-6Q0 5-33-6Z" fill="${FUR}"/>` +
    `<ellipse cx="0" cy="-36" rx="21" ry="26" fill="${MUZZLE}"/>` +
    // The remote on its strap, with a coral and a blue button and a little aerial.
    `<path d="M-12-80-9-58M12-80 9-58" stroke="${STRAP}" stroke-width="2.5" stroke-linecap="round"/>` +
    '<rect x="-16" y="-60" width="32" height="24" rx="6" fill="#FFD24A" stroke="#C98F0F" stroke-width="2.5"/>' +
    '<circle cx="-7" cy="-48" r="4.2" fill="#EC5A43"/><circle cx="7" cy="-48" r="4.2" fill="#4C86E0"/>' +
    `<path d="M11-60 17-77" stroke="${STRAP}" stroke-width="3" stroke-linecap="round"/><circle class="bv-aerial" cx="17" cy="-79" r="4.5" fill="#EC5A43"/></g>` +
    `<g class="bv-head">${beaverHead(mood)}</g>` +
    arm('l', leftArm, leftPaw) +
    arm('r', rightArm, rightPaw);
  if (mood === 'think') {
    s +=
      '<g fill="#fff" stroke="#CFC3F2" stroke-width="2"><circle class="tdot" cx="-34" cy="-172" r="5"/>' +
      '<circle class="tdot" style="animation-delay:-.3s" cx="-52" cy="-190" r="7"/>' +
      '<circle class="tdot" style="animation-delay:-.6s" cx="-74" cy="-210" r="9.5"/></g>';
  }
  return s;
}

/** The beaver's head on its own, for the cards: a viewBox that frames it. */
export const HEAD_VIEWBOX = '-46 -172 92 100';
