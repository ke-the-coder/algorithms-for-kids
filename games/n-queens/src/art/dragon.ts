/**
 * The six baby dragons, drawn from the front as SVG markup: a round head
 * with two cream horns and ear frills, a snout, small bat wings, a striped
 * belly and a curled tail. Chubby and friendly, never fierce; no fire.
 *
 * Every drawing has the centre of the head at the origin (head radius 30,
 * feet at y ≈ 89). The parts are grouped and classed so the stylesheet can
 * move them: `.wing` (flaps), `.blink` (the eyes), `.d-paws`, `.d-mouth`,
 * `.d-tail`.
 */

export const INK = '#2B2850';
const MOUTH = '#8C2F2F';
const BLUSH = '#F58A8A';
const HORN = '#FFF3D6';
const HORN_D = '#D9B77A';

export interface DragonColours {
  /** Body. */
  readonly c: string;
  /** Outline. */
  readonly d: string;
  /** Belly. */
  readonly l: string;
  /** Wings. */
  readonly w: string;
}

/** One colour per dragon, top ledge first: red, green, blue, purple, yellow, pink. Colour is how the child names them. */
export const DRAGONS: readonly DragonColours[] = [
  { c: '#F2654F', d: '#B9402F', l: '#FFD9BF', w: '#FFA08A' },
  { c: '#4DBA6A', d: '#2B8547', l: '#E0F6C8', w: '#93DB98' },
  { c: '#4A8CEB', d: '#2A5FB8', l: '#D6E8FF', w: '#93BEF6' },
  { c: '#A47BE3', d: '#6F4DB3', l: '#EFE4FF', w: '#CBB1F3' },
  { c: '#F5B731', d: '#BF850A', l: '#FFF2C4', w: '#FFD77A' },
  { c: '#F07AAE', d: '#BC4C82', l: '#FFE3EF', w: '#F8AECF' },
];

/** `''` idle (blinking), `happy` on a win, `worried` with nowhere to go, `shy` (paws over its eyes) when seen. */
export type Face = '' | 'happy' | 'worried' | 'shy';
/**
 * `sit` and `fly` are the whole dragon (the wings flap when it flies), `cheer`
 * has its arms up, `peek` is head and chest (for caves, where the ledge hides
 * the rest), `head` is the head only (for small pictures).
 */
export type Pose = 'sit' | 'fly' | 'cheer' | 'peek' | 'head';

const SW = 2.6;

export function dragon(index: number, face: Face = '', pose: Pose = 'sit'): string {
  const { c, d, l, w } = DRAGONS[index % DRAGONS.length];
  const full = pose !== 'head' && pose !== 'peek';
  let s = '';
  if (full) {
    s +=
      `<g class="d-tail"><path d="M12,76C40,92 68,78 61,52" fill="none" stroke="${d}" stroke-width="15" stroke-linecap="round"/>` +
      `<path d="M12,76C40,92 68,78 61,52" fill="none" stroke="${c}" stroke-width="9.5" stroke-linecap="round"/>` +
      `<path d="M61,35l9,14-9,8-9-8z" fill="${d}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/></g>`;
    const wing =
      `<path d="M0,0C6-20 26-36 48-36C44-28 46-21 51-15C43-15 39-9 41-1C33-5 25-1 23,7Z" fill="${w}" stroke="${d}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M5-3 43-31M13 2 44-14" stroke="${d}" stroke-width="2" opacity=".4" stroke-linecap="round"/>`;
    s += `<g transform="translate(15,40)"><g class="wing">${wing}</g></g><g transform="translate(-15,40) scale(-1,1)"><g class="wing">${wing}</g></g>`;
    s +=
      `<ellipse cy="54" rx="27" ry="30" fill="${c}" stroke="${d}" stroke-width="${SW}"/><ellipse cy="58" rx="17" ry="22" fill="${l}"/>` +
      `<path d="M-11 47H11M-15 57H15M-13 67H13" stroke="${d}" stroke-width="2" opacity=".22" stroke-linecap="round"/>`;
    for (const x of [-14, 14]) {
      s +=
        `<ellipse cx="${x}" cy="83" rx="11" ry="6.5" fill="${c}" stroke="${d}" stroke-width="${SW}"/>` +
        `<path d="M${x - 5} 86v-3M${x} 87v-3M${x + 5} 86v-3" stroke="${d}" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    if (pose === 'cheer') {
      s += '<g class="d-paws up">';
      for (const m of [-1, 1]) {
        s += `<ellipse cx="${m * 31}" cy="28" rx="7" ry="12" transform="rotate(${m * 40} ${m * 31} 28)" fill="${c}" stroke="${d}" stroke-width="${SW}"/>`;
      }
      s += '</g>';
    } else if (face !== 'shy') {
      s += '<g class="d-paws">';
      for (const m of [-1, 1]) {
        s += `<ellipse cx="${m * 23}" cy="52" rx="7" ry="11.5" transform="rotate(${m * -18} ${m * 23} 52)" fill="${c}" stroke="${d}" stroke-width="${SW}"/>`;
      }
      s += '</g>';
    }
  } else if (pose === 'peek') {
    s += `<ellipse cy="52" rx="27" ry="30" fill="${c}" stroke="${d}" stroke-width="${SW}"/><ellipse cy="56" rx="17" ry="22" fill="${l}"/>`;
  }
  const fin = `<path d="M-26-6-45-16-39-3-47 7-26 6Z" fill="${w}" stroke="${d}" stroke-width="2.2" stroke-linejoin="round"/>`;
  const horn = `<path d="M-18-19C-22-30-20-38-13-44C-11-36-7-31-4-26Z" fill="${HORN}" stroke="${HORN_D}" stroke-width="2.2" stroke-linejoin="round"/>`;
  s += `<g class="d-head">${fin}<g transform="scale(-1,1)">${fin}</g>${horn}<g transform="scale(-1,1)">${horn}</g>`;
  s += `<circle r="30" fill="${c}" stroke="${d}" stroke-width="${SW}"/><path d="M-21-12Q-15-23-3-25" stroke="#fff" stroke-width="3.5" opacity=".4" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cy="13" rx="18" ry="12" fill="${l}" stroke="${d}" stroke-width="2"/><ellipse cx="-6" cy="9.5" rx="2.4" ry="1.7" fill="${d}"/><ellipse cx="6" cy="9.5" rx="2.4" ry="1.7" fill="${d}"/>`;
  const eyes = [-12.5, 12.5];
  if (face === 'happy') {
    s += eyes
      .map((x) => `<path d="M${x - 5.5},-4Q${x},-12 ${x + 5.5},-4" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`)
      .join('');
    s += `<g class="d-mouth"><path d="M-9,15Q0,30 9,15Z" fill="${MOUTH}"/><path d="M-4,22Q0,25 4,22" stroke="${BLUSH}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  } else if (face === 'worried') {
    s += eyes
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="-6" rx="6" ry="7.2" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="${x - 1}" cy="-4" r="3.4" fill="${INK}"/>`,
      )
      .join('');
    s += `<path d="M-19-14-8-19M8-19 19-14" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><g class="d-mouth"><ellipse cy="19.5" rx="3" ry="3.6" fill="${MOUTH}"/></g>`;
  } else if (face === 'shy') {
    s += `<g class="d-mouth"><path d="M-6,19q1.5-2 3,0t3,0 3,0 3,0" stroke="${MOUTH}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`;
  } else {
    s +=
      '<g class="blink">' +
      eyes.map((x) => `<ellipse cx="${x}" cy="-6" rx="5" ry="6.4" fill="${INK}"/><circle cx="${x + 1.8}" cy="-8.4" r="1.9" fill="#fff"/>`).join('') +
      '</g>';
    s += `<g class="d-mouth"><path d="M-6,17Q0,21.5 6,17" stroke="${MOUTH}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
  }
  const blushR = face === 'shy' ? 7 : 4.5;
  const blushO = face === 'shy' ? 0.85 : 0.55;
  s += `<circle cx="-21" cy="7" r="${blushR}" fill="${BLUSH}" opacity="${blushO}"/><circle cx="21" cy="7" r="${blushR}" fill="${BLUSH}" opacity="${blushO}"/>`;
  if (face === 'shy') {
    s += '<g class="d-paws over">';
    for (const x of eyes) {
      s +=
        `<ellipse cx="${x}" cy="-5" rx="10" ry="8.5" fill="${c}" stroke="${d}" stroke-width="${SW}"/>` +
        `<path d="M${x - 4},-12v4M${x},-13v4M${x + 4},-12v4" stroke="${d}" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    s += '</g>';
  }
  return s + '</g>';
}

/** The frame used for heads in small pictures (HUD pips, cards, the map, Go back). */
export const HEAD_BOX = '-48 -47 96 80';

/** The symbols a small picture can `<use>`: every dragon's head in every face. */
export function headSymbols(): string {
  let out = '';
  for (let index = 0; index < DRAGONS.length; index += 1) {
    for (const face of ['', 'happy', 'shy', 'worried'] as Face[]) {
      out += `<symbol id="nq-h${index}${face}" viewBox="${HEAD_BOX}">${dragon(index, face, 'head')}</symbol>`;
    }
  }
  return out;
}

/** A small head picture, drawn from the symbols. */
export function headPic(index: number, face: Face = '', className = ''): string {
  return `<svg${className ? ` class="${className}"` : ''} viewBox="0 0 96 80" aria-hidden="true" focusable="false"><use href="#nq-h${index}${face}"/></svg>`;
}
