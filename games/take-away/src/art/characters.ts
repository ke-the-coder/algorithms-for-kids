/**
 * The squirrel (the child's side) and Beep the robot, hand-drawn as inline
 * SVG in a 200×200 box with their feet near the bottom edge.
 *
 * Each animated drawing holds every pose it can take. Parts tagged
 * `m m-<mood>` are only shown while the root's `data-mood` matches, so a
 * character changes pose by changing one attribute. Parts that move on their
 * own (tail, eyes, antenna lights, arms) carry class names the stylesheet
 * animates. `headSvg` draws one pose, cropped to the head, for small pictures.
 */
import { acornParts, chestnutParts, faceParts, INK, shadow, type Face } from './items';

export type SquirrelMood = 'idle' | 'think' | 'cheer' | 'oops';
export type BeepMood = 'idle' | 'think' | 'happy' | 'worried' | 'clap' | 'win';
export type Mood = SquirrelMood | BeepMood;
/** What a cheering squirrel or a winning Beep holds up. */
export type Held = 'gold' | 'chestnut' | 'none';

const wrap = (body: string, className: string, viewBox = '0 0 200 200') =>
  `<svg class="art ${className}" viewBox="${viewBox}" overflow="visible" aria-hidden="true" focusable="false" data-mood="idle" data-held="gold">${body}</svg>`;

/** A group shown only in the given moods. */
const only = (moods: string[], body: string, extra = '') =>
  `<g class="m ${moods.map((mood) => `m-${mood}`).join(' ')}${extra ? ` ${extra}` : ''}">${body}</g>`;

/** Something held up, as the golden acorn or the chestnut, scaled into place. */
function heldItem(x: number, y: number, scale: number): string {
  return `<g class="held held-gold" transform="translate(${x} ${y}) scale(${scale})">${acornParts(true)}</g>
<g class="held held-chestnut" transform="translate(${x} ${y}) scale(${scale})">${chestnutParts()}</g>`;
}

const DROP = (x: number, y: number) =>
  `<path class="sweat" d="M${x} ${y} C${x - 6} ${y + 10} ${x - 6} ${y + 16} ${x} ${y + 16} C${x + 6} ${y + 16} ${x + 6} ${y + 10} ${x} ${y} Z" fill="#7FC8F0"/>`;

// -------------------------------------------------------------- squirrel --

const FUR = '#E58B3A';
const FUR_DARK = '#D27731';
const PAW = '#B5622A';
const CREAM = '#FCE6C4';
const PINK = '#F4A6AE';
const EYE = '#1E2330';

const limb = (d: string) => `<path d="${d}" fill="none" stroke="${FUR_DARK}" stroke-width="11" stroke-linecap="round"/>`;
const paw = (x: number, y: number, r = 7.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAW}"/>`;

const SQUIRREL_ARMS: Record<SquirrelMood, string> = {
  idle: limb('M100 120 Q108 132 120 134') + paw(123, 133) + limb('M152 124 Q150 134 140 135') + paw(137, 133),
  think: limb('M100 120 Q108 132 120 134') + paw(123, 133) + limb('M152 124 Q164 114 146 112') + paw(141, 111),
  cheer: limb('M100 120 Q78 98 72 62') + paw(72, 57, 8.5) + limb('M150 120 Q170 98 170 66') + paw(170, 61, 8.5),
  oops: limb('M100 120 Q104 114 110 112') + paw(112, 111) + limb('M152 122 Q150 114 142 112') + paw(139, 111),
};

const eyeLine = `fill="none" stroke="${EYE}" stroke-linecap="round"`;
const NOSE = `<ellipse cx="124" cy="89" rx="5.5" ry="4" fill="#5A3A2E"/>`;

const SQUIRREL_FACES: Record<SquirrelMood, string> = {
  idle:
    `<g class="blink"><circle cx="107" cy="76" r="7" fill="${EYE}"/><circle cx="141" cy="76" r="7" fill="${EYE}"/><circle cx="109.5" cy="73.5" r="2.4" fill="#FFFFFF"/><circle cx="143.5" cy="73.5" r="2.4" fill="#FFFFFF"/></g>` +
    NOSE +
    `<rect x="120" y="97" width="8" height="6.5" rx="1.6" fill="#FFFFFF"/><path d="M115 95 Q119.5 99.5 124 95 Q128.5 99.5 133 95" ${eyeLine} stroke-width="2.4"/>`,
  think:
    `<g class="blink"><circle cx="109" cy="73" r="6.5" fill="${EYE}"/><circle cx="141" cy="73" r="6.5" fill="${EYE}"/><circle cx="111" cy="70.5" r="2.3" fill="#FFFFFF"/><circle cx="143" cy="70.5" r="2.3" fill="#FFFFFF"/></g>` +
    `<path d="M99 61 Q106 57 113 60 M133 59 Q140 56 147 60" ${eyeLine} stroke-width="3"/>` +
    NOSE +
    `<path d="M118 99 Q124 97 130 100" ${eyeLine} stroke-width="2.6"/>`,
  cheer:
    `<path d="M99 79 Q106 69 113 79 M133 79 Q140 69 147 79" ${eyeLine} stroke-width="3.4"/>` +
    NOSE +
    `<path d="M113 95 Q124 113 135 95 Z" fill="#7A2E2E"/><rect x="120" y="95" width="8" height="5" rx="1.5" fill="#FFFFFF"/>`,
  oops:
    `<g class="blink"><circle cx="107" cy="77" r="7.5" fill="${EYE}"/><circle cx="141" cy="77" r="7.5" fill="${EYE}"/><circle cx="109.5" cy="74" r="2.8" fill="#FFFFFF"/><circle cx="143.5" cy="74" r="2.8" fill="#FFFFFF"/></g>` +
    `<path d="M97 64 L111 59 M137 59 L151 64" ${eyeLine} stroke-width="3"/>` +
    NOSE +
    `<ellipse cx="124" cy="101" rx="4" ry="5" fill="#7A2E2E"/>`,
};

const SQUIRREL_MOODS: SquirrelMood[] = ['idle', 'think', 'cheer', 'oops'];

function squirrelBody(arms: string, face: string, extras: string): string {
  return `${shadow(110, 189, 56)}
<g class="sq-tail">
<path d="M92 180 C40 184 12 150 16 112 C20 80 42 70 38 46 C35 26 50 8 72 10 C94 12 100 38 88 54 C78 66 64 72 64 94 C64 120 84 138 100 152 Z" fill="${FUR_DARK}"/>
<path d="M84 170 C48 170 28 146 30 114 C32 90 50 80 50 56 C50 42 58 28 71 25" fill="none" stroke="#F2AA66" stroke-width="7" stroke-linecap="round"/>
</g>
<g class="sq-body">
<ellipse cx="102" cy="183" rx="18" ry="7.5" fill="${PAW}"/><ellipse cx="138" cy="183" rx="18" ry="7.5" fill="${PAW}"/>
<ellipse cx="118" cy="144" rx="38" ry="41" fill="${FUR}"/>
<ellipse cx="125" cy="150" rx="23" ry="29" fill="${CREAM}"/>
<ellipse cx="97" cy="165" rx="17" ry="19" fill="${FUR_DARK}"/>
${arms}
<g class="sq-head">
<path d="M86 58 C78 42 76 24 84 12 C96 18 106 30 110 44 Z" fill="${FUR}"/><path d="M90 50 C86 40 85 30 88 22 C95 27 100 34 103 42 Z" fill="${PINK}"/>
<path d="M128 44 C134 30 144 18 156 12 C162 26 160 42 154 58 Z" fill="${FUR}"/><path d="M134 43 C138 34 144 27 151 23 C154 31 153 40 150 49 Z" fill="${PINK}"/>
<path d="M84 13 l-5 -7 M84 13 l1 -9 M156 13 l-1 -9 M156 13 l5 -7" stroke="${PAW}" stroke-width="3" stroke-linecap="round"/>
<circle cx="120" cy="76" r="40" fill="${FUR}"/>
<ellipse cx="124" cy="95" rx="22" ry="15" fill="${CREAM}"/>
${face}
</g>
${extras}
</g>`;
}

const SQUIRREL_CHEEKS = `<circle cx="97" cy="92" r="6.5" fill="${PINK}" opacity="0.65"/><circle cx="151" cy="90" r="6.5" fill="${PINK}" opacity="0.65"/>`;

/** The squirrel with every pose, for the scene. */
export function squirrelSvg(): string {
  const arms = SQUIRREL_MOODS.map((mood) => only([mood], SQUIRREL_ARMS[mood], `sq-arms-${mood}`)).join('');
  const face =
    only(['idle', 'think', 'cheer'], SQUIRREL_CHEEKS) + SQUIRREL_MOODS.map((mood) => only([mood], SQUIRREL_FACES[mood])).join('');
  const extras = only(['cheer'], heldItem(149, 18, 0.42), 'sq-held') + only(['oops'], DROP(166, 38));
  return wrap(squirrelBody(arms, face, extras), 'squirrel');
}

/** One pose, as a plain drawing. */
function squirrelPose(mood: SquirrelMood): string {
  const cheeks = mood === 'oops' ? '' : SQUIRREL_CHEEKS;
  return squirrelBody(SQUIRREL_ARMS[mood], cheeks + SQUIRREL_FACES[mood], '');
}

// ------------------------------------------------------------------ Beep --

const TEAL = '#5CC6BA';
const TEAL_DARK = '#3C9A90';
const TEAL_LIGHT = '#A6E8DF';

const arm = (d: string) => `<path d="${d}" fill="none" stroke="${TEAL_DARK}" stroke-width="10" stroke-linecap="round"/>`;
const hand = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${TEAL_DARK}"/>`;
const ARM_L = arm('M64 126 C50 132 46 144 48 154') + hand(48, 157);
const ARM_R = arm('M136 126 C150 132 154 144 152 154') + hand(152, 157);

const BEEP_ARMS: Record<BeepMood, string> = {
  idle: ARM_L + ARM_R,
  happy: ARM_L + ARM_R,
  worried: ARM_L + ARM_R,
  think: ARM_L + `<g class="beep-chin">${arm('M136 126 C158 124 162 110 152 104')}${hand(148, 104)}</g>`,
  clap:
    `<g class="beep-clap">${arm('M64 128 C64 142 78 150 90 150')}${hand(93, 148)}${arm('M136 128 C136 142 122 150 110 150')}${hand(107, 148)}</g>` +
    `<path class="clap-spark" d="M80 134 l-8 -5 M78 160 l-8 4 M120 134 l8 -5 M122 160 l8 4" stroke="#FFC83D" stroke-width="3.4" stroke-linecap="round"/>`,
  win: ARM_L + `<g class="beep-lift">${heldItem(147, 6, 0.44)}${arm('M136 124 C158 112 170 82 168 54')}${hand(168, 50)}</g>`,
};

const BEEP_FACE: Record<BeepMood, Face> = {
  idle: 'idle',
  think: 'think',
  happy: 'happy',
  worried: 'worried',
  clap: 'happy',
  win: 'happy',
};

const BEEP_MOODS: BeepMood[] = ['idle', 'think', 'happy', 'worried', 'clap', 'win'];

function antenna(lit: number | null): string {
  let lights = '';
  for (let index = 0; index < 3; index += 1) {
    const cx = 80 + index * 20;
    const on = `<g class="on"><circle class="halo" cx="${cx}" cy="17" r="9.5" fill="#FFF3C2"/><circle cx="${cx}" cy="17" r="6.5" fill="#FFC83D"/></g>`;
    const off = `<circle class="off" cx="${cx}" cy="17" r="6" fill="#2A5F59" stroke="${TEAL_LIGHT}" stroke-width="1.6"/>`;
    if (lit === null) lights += `<g class="light l${index + 1}" style="--n:${index}">${on}${off}</g>`;
    else lights += index < lit ? on : off;
  }
  return `<rect x="96" y="22" width="8" height="16" rx="3" fill="${TEAL_DARK}"/><rect x="64" y="5" width="72" height="24" rx="12" fill="${TEAL_DARK}"/><g class="lights">${lights}</g>`;
}

function beepBody(lit: number | null, face: string, arms: string, extras: string): string {
  return `${shadow(100, 189, 50)}
<g class="beep-bob">
${antenna(lit)}
<rect x="68" y="170" width="28" height="16" rx="8" fill="${TEAL_DARK}"/><rect x="104" y="170" width="28" height="16" rx="8" fill="${TEAL_DARK}"/>
<rect x="60" y="108" width="80" height="68" rx="26" fill="${TEAL}"/>
<rect x="76" y="124" width="48" height="32" rx="11" fill="#E9FBF8"/><circle cx="90" cy="140" r="5.5" fill="#FFC83D"/><circle cx="110" cy="140" r="5.5" fill="#F0705A"/>
<circle cx="42" cy="74" r="11" fill="${TEAL_DARK}"/><circle cx="158" cy="74" r="11" fill="${TEAL_DARK}"/>
<rect x="44" y="34" width="112" height="80" rx="32" fill="${TEAL}"/>
<path d="M64 41 Q74 38 90 38" fill="none" stroke="${TEAL_LIGHT}" stroke-width="4" stroke-linecap="round"/>
<rect x="56" y="46" width="88" height="58" rx="22" fill="${INK}"/>
<g class="beep-face">${face}</g>
${arms}
${extras}
</g>`;
}

/** Beep with every pose, for the scene. Which antenna lights are on is set with `setLights`. */
export function beepSvg(): string {
  const faces = (['idle', 'think', 'happy', 'worried'] as Face[])
    .map((face) => only(BEEP_MOODS.filter((mood) => BEEP_FACE[mood] === face), faceParts(face)))
    .join('');
  const arms = BEEP_MOODS.map((mood) => only([mood], BEEP_ARMS[mood])).join('');
  return wrap(beepBody(null, faces, arms, only(['worried'], DROP(168, 36))), 'beep');
}

function beepPose(mood: BeepMood, lit: number): string {
  return beepBody(lit, faceParts(BEEP_FACE[mood]), BEEP_ARMS[mood], mood === 'worried' ? DROP(168, 36) : '');
}

/** Lights the first `lit` of Beep's three antenna lights. */
export function setLights(art: Element, lit: number): void {
  art.querySelectorAll('.light').forEach((light, index) => light.classList.toggle('is-lit', index < lit));
  art.setAttribute('data-lights', String(lit));
}

export function setMood(art: Element, mood: Mood): void {
  art.setAttribute('data-mood', mood);
}

export function setHeld(art: Element, held: Held): void {
  art.setAttribute('data-held', held);
}

// ------------------------------------------------------------------ heads --

/** Just the head of a character, for the turn pill, the cards and the bubbles. */
export function headSvg(who: 'squirrel' | 'beep', lit = 3): string {
  // Each head is cropped to a circle around it.
  if (who === 'beep') {
    return `<svg class="head-art" viewBox="40 2 120 120" aria-hidden="true" focusable="false">${beepPose('idle', lit)}</svg>`;
  }
  return `<svg class="head-art" viewBox="65 10 112 112" aria-hidden="true" focusable="false">${squirrelPose('idle')}</svg>`;
}
