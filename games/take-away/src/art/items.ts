/**
 * The small drawings: acorns, the golden acorn, the prickly chestnut, the
 * basket, the log, Beep's screen faces and look-ahead lights, and stars.
 * All inline SVG, drawn from the approved mock.
 */

export const INK = '#22324A';

const svg = (w: number, h: number, body: string, extra = '') =>
  `<svg class="art-item" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" overflow="visible" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

export const shadow = (cx: number, cy: number, rx: number, ry = 8) =>
  `<ellipse class="art-shadow" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity="0.15"/>`;

export const sparkle = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="#FFF6C8" stroke="#E9A923" stroke-width="1.4" stroke-linejoin="round"/>`;

/** An acorn in a 100×100 box, without its shadow. */
export function acornParts(gold: boolean): string {
  const c = gold
    ? { nut: '#FFC83D', shade: '#EFA62A', hi: '#FFEBA0', cap: '#C98A2E', dot: '#E6B24C', stem: '#8F6234' }
    : { nut: '#C98A4B', shade: '#AE7135', hi: '#E4B37A', cap: '#7A5230', dot: '#95693F', stem: '#6B4A32' };
  const dots = [[29, 41], [40, 38], [50, 37], [60, 38], [71, 41], [34, 31], [45, 28], [55, 28], [66, 31]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c.dot}"/>`)
    .join('');
  return `<path d="M26 44 C26 70 40 88 50 93 C60 88 74 70 74 44 Z" fill="${c.nut}"/>
<path d="M61 46 C64 66 60 80 50 93 C60 88 74 70 74 44 Z" fill="${c.shade}"/>
<ellipse cx="38" cy="61" rx="5" ry="11" transform="rotate(-12 38 61)" fill="${c.hi}"/>
<path d="M19 46 C19 28 33 19 50 19 C67 19 81 28 81 46 C70 52 30 52 19 46 Z" fill="${c.cap}"/>
${dots}
<path d="M50 21 C50 14 52 9 57 5" fill="none" stroke="${c.stem}" stroke-width="5" stroke-linecap="round"/>`;
}

/** The prickly chestnut in a 100×100 box, without its shadow. */
export function chestnutParts(): string {
  let spikes = '';
  for (let angle = 0; angle < 360; angle += 15) {
    const r = (angle * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    spikes += `M${(50 + 26 * c).toFixed(1)} ${(56 + 26 * s).toFixed(1)} L${(50 + 41 * c).toFixed(1)} ${(56 + 41 * s).toFixed(1)} `;
  }
  const inner = [[36, 62], [50, 70], [63, 58], [42, 78], [58, 80], [30, 50], [68, 46]]
    .map(([x, y]) => `M${x} ${y} l3 -6 l3 6 `)
    .join('');
  return `<path d="${spikes}" stroke="#4F8A2C" stroke-width="3" stroke-linecap="round"/>
<circle cx="50" cy="56" r="30" fill="#7DBA4A"/>
<path d="${inner}" fill="none" stroke="#5E9A34" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M36 40 Q50 28 64 40 Q50 50 36 40 Z" fill="#8A4F24"/>
<ellipse cx="46" cy="38" rx="5" ry="2.2" fill="#B0703A"/>`;
}

export type Nut = 'acorn' | 'gold' | 'chestnut';

/** One nut in a 100×100 box. The golden acorn twinkles. */
export function nutSvg(kind: Nut, withShadow = true): string {
  if (kind === 'chestnut') return svg(100, 100, (withShadow ? shadow(50, 96, 26, 3.5) : '') + chestnutParts());
  if (kind === 'gold') {
    return svg(
      100,
      100,
      (withShadow ? shadow(50, 95, 20, 3.5) : '') +
        acornParts(true) +
        `<g class="twinkle">${sparkle(14, 30, 8)}${sparkle(88, 62, 6)}${sparkle(84, 16, 5)}</g>`,
    );
  }
  return svg(100, 100, (withShadow ? shadow(50, 95, 20, 3.5) : '') + acornParts(false));
}

/** A row of small acorns, for "take 2" and the like. */
export function minis(count: number, last: Nut | null = null): string {
  const list: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const kind = last && index === count - 1 ? last : 'acorn';
    list.push(`<span class="mini">${nutSvg(kind, false)}</span>`);
  }
  return `<span class="minis" aria-hidden="true">${list.join('')}</span>`;
}

/** The basket, in a 120×80 box. Its rim is a separate drawing, laid over the acorns inside. */
export function basketSvg(): string {
  return svg(
    120,
    80,
    `<ellipse cx="60" cy="76" rx="48" ry="4" fill="${INK}" opacity="0.15"/>
<path d="M12 30 H108 L97 69 Q95 76 88 76 H32 Q25 76 23 69 Z" fill="#C98A4B"/>
<path d="M15 44 H105 M19 58 H101 M36 32 L39 76 M60 32 V76 M84 32 L81 76" stroke="#A8743F" stroke-width="3" fill="none"/>
<rect x="6" y="22" width="108" height="14" rx="7" fill="#A8743F"/>`,
  );
}

/** A log, with its cut end at the left. */
export function logParts(x: number, y: number, w: number, h: number): string {
  const r = h / 2;
  const ex = x + h * 0.32;
  return `<ellipse cx="${x + w / 2}" cy="${y + h + 4}" rx="${w / 2}" ry="${h * 0.16}" fill="${INK}" opacity="0.13"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#A8743F"/>
<path d="M${x + r} ${y + h * 0.13} H${x + w - r}" stroke="#C69259" stroke-width="${h * 0.16}" stroke-linecap="round"/>
<ellipse cx="${ex}" cy="${y + r}" rx="${h * 0.3}" ry="${r - 1}" fill="#E8C48A"/>
<ellipse cx="${ex}" cy="${y + r}" rx="${h * 0.17}" ry="${r * 0.56}" fill="none" stroke="#C9965A" stroke-width="2.4"/>
<circle cx="${ex}" cy="${y + r}" r="${h * 0.05}" fill="#C9965A"/>`;
}

// ------------------------------------------------------------ Beep's face --

export type Face = 'idle' | 'happy' | 'worried' | 'think' | 'unknown';

const GLOW = '#8FF5E6';
const BLUSH = '#F4A6AE';

/** Beep's face, drawn on its screen (x 56–144, y 46–104 of the 200×200 box). */
export function faceParts(kind: Face): string {
  const cheeks = `<ellipse cx="68" cy="91" rx="5.5" ry="3.6" fill="${BLUSH}" opacity="0.85"/><ellipse cx="132" cy="91" rx="5.5" ry="3.6" fill="${BLUSH}" opacity="0.85"/>`;
  const line = `fill="none" stroke="${GLOW}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case 'happy':
      return `${cheeks}<path d="M74 75 Q83 63 92 75 M108 75 Q117 63 126 75" ${line} stroke-width="4.4"/><path d="M87 84 Q100 100 113 84 Z" fill="${GLOW}"/>`;
    case 'worried':
      return `<path d="M73 63 L90 57 M110 57 L127 63" ${line} stroke-width="3.4"/><g class="blink"><ellipse cx="84" cy="75" rx="6.5" ry="8.5" fill="${GLOW}"/><ellipse cx="116" cy="75" rx="6.5" ry="8.5" fill="${GLOW}"/></g><path d="M84 93 q4 -4.5 8 0 t8 0 t8 0 t8 0" ${line} stroke-width="3.4"/>`;
    case 'think':
      return `${cheeks}<g class="blink think-eyes"><ellipse cx="80" cy="68" rx="6.5" ry="9" fill="${GLOW}"/><ellipse cx="112" cy="68" rx="6.5" ry="9" fill="${GLOW}"/></g><path d="M93 90 L109 87" ${line} stroke-width="3.6"/>`;
    case 'unknown':
      return `<path d="M88 66 Q88 56 100 56 Q112 56 112 66 Q112 73 103 77 Q100 79 100 84" ${line} stroke-width="5.5"/><circle cx="100" cy="94" r="3.6" fill="${GLOW}"/>`;
    default:
      return `${cheeks}<g class="blink"><ellipse cx="84" cy="71" rx="7.5" ry="10" fill="${GLOW}"/><ellipse cx="116" cy="71" rx="7.5" ry="10" fill="${GLOW}"/></g><path d="M90 87 Q100 95 110 87" ${line} stroke-width="3.8"/>`;
  }
}

/** Beep's screen face as a small icon: happy (good for Beep), worried (bad for Beep), or "?" (can't see). */
export function faceIcon(kind: Face): string {
  return `<svg class="face-icon" viewBox="54 44 92 62" aria-hidden="true" focusable="false"><rect x="54" y="44" width="92" height="62" rx="20" fill="${INK}"/>${faceParts(kind)}</svg>`;
}

/** The face that goes with a score: +1 happy, −1 worried, 0 "?". */
export function faceForScore(score: number): Face {
  return score > 0 ? 'happy' : score < 0 ? 'worried' : 'unknown';
}

/** Beep's three look-ahead lights, as a small meter. */
export function lightsMeter(lit: number): string {
  const r = 7;
  const w = 6 * r + 16;
  let body = '';
  for (let index = 0; index < 3; index += 1) {
    const cx = r + 2 + index * (2 * r + 6);
    body +=
      index < lit
        ? `<circle cx="${cx}" cy="${r + 2}" r="${r}" fill="#FFC83D" stroke="#D4941A" stroke-width="2"/>`
        : `<circle cx="${cx}" cy="${r + 2}" r="${r - 1}" fill="#FFFFFF" stroke="#9FB3C2" stroke-width="2"/>`;
  }
  return `<svg class="meter" viewBox="0 0 ${w} ${2 * r + 4}" aria-hidden="true" focusable="false">${body}</svg>`;
}

export const STAR_PATH = 'M12 2.6l2.85 5.95 6.55.85-4.8 4.55 1.2 6.5L12 17.3l-5.8 3.15 1.2-6.5-4.8-4.55 6.55-.85z';

export function starSvg(): string {
  return `<svg class="star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${STAR_PATH}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
