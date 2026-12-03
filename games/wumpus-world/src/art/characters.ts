/**
 * Pip and Rumbles, from the mock, regrouped so their parts can move: Pip's
 * eyes blink, his ears twitch, his tail sways and his top half breathes;
 * Rumbles' tummy rises and falls, and when woken one grumpy eye snaps open.
 */

export const INK = '#2B2850';

export type PipFace = '' | 'happy' | 'oops' | 'worried';
/** `fall`: arms out on the rim of the hole (clip it at the floor). `head`: for small pictures. */
export type PipPose = 'stand' | 'cheer' | 'fall' | 'head';

const FUR = '#CDB79D';
const FUR_D = '#8C7458';
const BELLY = '#F5E9D8';
const PINK = '#F4A7B6';
const HELMET = '#FFD24A';
const HELMET_D = '#D9A514';
const SCARF = '#EC5A43';

/** Pip, a mouse explorer with a helmet lamp. Origin: between the feet; about 104 tall. The lamp is at (0, -91). */
export function pip(face: PipFace, pose: PipPose): string {
  let s = '';
  if (pose !== 'head') {
    s += `<g transform="translate(14,-12)"><g class="p-tail"><path d="M0,0C28,4 34,-22 19,-32C10,-38 17,-50 26,-48" fill="none" stroke="${PINK}" stroke-width="4.5" stroke-linecap="round"/></g></g>`;
    for (const x of [-11, 11]) s += `<ellipse cx="${x}" cy="-4" rx="10" ry="5.5" fill="${PINK}" stroke="#C97D8C" stroke-width="2"/>`;
  }
  s += '<g class="p-up">';
  if (pose !== 'head') {
    s += `<ellipse cy="-29" rx="21" ry="25" fill="${FUR}" stroke="${FUR_D}" stroke-width="2.6"/><ellipse cy="-25" rx="13" ry="16" fill="${BELLY}"/>`;
    const arm = (x: number, y: number, a: number) =>
      `<ellipse cx="${x}" cy="${y}" rx="5.8" ry="11" transform="rotate(${a} ${x} ${y})" fill="${FUR}" stroke="${FUR_D}" stroke-width="2.4"/>`;
    if (pose === 'cheer') s += `<g class="p-arms">${arm(-25, -58, 38)}${arm(25, -58, -38)}</g>`;
    else if (pose === 'fall') s += arm(-30, -46, 64) + arm(30, -46, -64);
    else s += arm(-20, -30, 18) + arm(20, -30, -18);
    s +=
      `<path d="M-17,-52Q0,-43 17,-52L17,-45Q0,-36 -17,-45Z" fill="${SCARF}" stroke="#B8402D" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M7,-42 14,-30 20,-33 13,-44Z" fill="${SCARF}" stroke="#B8402D" stroke-width="1.8" stroke-linejoin="round"/>`;
  }
  for (const m of [-1, 1]) {
    s += `<g transform="translate(${m * 22},-84)"><g class="p-ear${m < 0 ? ' l' : ' r'}"><circle r="12.5" fill="${FUR}" stroke="${FUR_D}" stroke-width="2.6"/><circle r="7.5" fill="${PINK}"/></g></g>`;
  }
  s += `<circle cy="-71" r="23" fill="${FUR}" stroke="${FUR_D}" stroke-width="2.6"/>`;
  s +=
    `<path d="M-23.5,-77A23.5,23.5 0 0 1 23.5,-77Z" fill="${HELMET}" stroke="${HELMET_D}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<rect x="-27" y="-80" width="54" height="6.5" rx="3.2" fill="#F2B417" stroke="${HELMET_D}" stroke-width="2"/>` +
    '<path d="M-14,-90Q-8,-98 2,-99" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>';
  s +=
    '<circle class="p-glow" cy="-91" r="15" fill="#FFF3B0" opacity=".35"/>' +
    `<circle cy="-91" r="7.5" fill="#FFF8D2" stroke="${HELMET_D}" stroke-width="2.2"/><circle cx="-2" cy="-93" r="2.2" fill="#fff"/>`;
  const eyes = [-8.5, 8.5];
  if (face === 'happy') {
    s += eyes
      .map((x) => `<path d="M${x - 4},-67Q${x},-73 ${x + 4},-67" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`)
      .join('');
    s += '<path d="M-6,-58Q0,-50 6,-58Z" fill="#8C2F2F"/>';
  } else if (face === 'oops') {
    s += eyes
      .map((x) => `<circle cx="${x}" cy="-68" r="5" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="${x}" cy="-70" r="2.4" fill="${INK}"/>`)
      .join('');
    s += '<ellipse cy="-55" rx="3.2" ry="4" fill="#8C2F2F"/>';
  } else if (face === 'worried') {
    s += eyes
      .map((x) => `<ellipse cx="${x}" cy="-68" rx="3.4" ry="4.3" fill="${INK}"/><circle cx="${x + 1.2}" cy="-69.6" r="1.3" fill="#fff"/>`)
      .join('');
    s +=
      `<path d="M-13,-75-5,-77M5,-77 13,-75" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M-5,-56q2.5-2 5,0t5,0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else {
    s += `<g class="blink">${eyes
      .map((x) => `<ellipse cx="${x}" cy="-68" rx="3.4" ry="4.3" fill="${INK}"/><circle cx="${x + 1.2}" cy="-69.6" r="1.3" fill="#fff"/>`)
      .join('')}</g>`;
    s += `<path d="M-4.5,-57Q0,-53.5 4.5,-57" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  s += '<ellipse cy="-61" rx="3.4" ry="2.5" fill="#E86F86"/>';
  for (const m of [-1, 1]) {
    s +=
      `<circle cx="${m * 14}" cy="-61" r="3.6" fill="#F58A8A" opacity=".5"/>` +
      `<path d="M${m * 7},-61L${m * 21},-64M${m * 7},-59.5L${m * 21},-57" stroke="${FUR_D}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`;
  }
  s += '</g>';
  return s;
}

/** Where Pip's lamp is, relative to his feet, before scaling. */
export const PIP_LAMP = { x: 0, y: -91 } as const;
/** Pip's height before scaling, for fitting him into a room. */
export const PIP_HEIGHT = 106;

export type RumblesMode = 'sleep' | 'awake' | 'head';

/**
 * Rumbles: big, round, shaggy and sleepy, in a nightcap, with his pillow.
 * Origin: the middle of the floor under him (about 150 wide, 115 tall).
 * `awake`: one grumpy eye open, because you woke him. Never frightening.
 */
export function rumbles(mode: RumblesMode, shadow = true): string {
  const B = '#8E9CE6';
  const D = '#5866B8';
  const L = '#E3E7FB';
  const head = mode === 'head';
  let s = '';
  const bumps = head
    ? [
        [-30, -70, 13],
        [-12, -80, 14],
        [10, -80, 14],
        [29, -70, 13],
        [-38, -50, 12],
        [38, -50, 12],
      ]
    : [
        [-56, -58, 15],
        [-38, -76, 15],
        [-14, -86, 16],
        [12, -86, 16],
        [36, -77, 15],
        [55, -60, 15],
        [66, -38, 13],
        [-66, -38, 13],
      ];
  const bodyShape = head ? '<ellipse cy="-48" rx="40" ry="34"/>' : '<ellipse cy="-44" rx="66" ry="44"/>';
  const shapes = bodyShape + bumps.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  if (!head) {
    if (shadow) s += `<ellipse cy="-2" rx="74" ry="9" fill="${INK}" opacity=".16"/>`;
    s += '<rect x="-96" y="-40" width="52" height="34" rx="15" fill="#F7F3FF" stroke="#B9B2DA" stroke-width="2.4" transform="rotate(-8 -70 -23)"/>';
  }
  s += `<g class="r-body"><g fill="${D}" stroke="${D}" stroke-width="6">${shapes}</g><g fill="${B}">${shapes}</g>`;
  const fy = head ? -50 : -56;
  if (!head) {
    s += `<ellipse class="r-tummy" cx="4" cy="-26" rx="38" ry="22" fill="${L}"/>`;
    for (const m of [-1, 1]) {
      s +=
        `<ellipse cx="${m * 30}" cy="-5" rx="17" ry="8" fill="${B}" stroke="${D}" stroke-width="2.6"/>` +
        `<path d="M${m * 30 - 7},-3v-4M${m * 30},-2v-4M${m * 30 + 7},-3v-4" stroke="${D}" stroke-width="2" stroke-linecap="round"/>`;
    }
    s +=
      `<ellipse cx="-30" cy="-32" rx="10" ry="15" transform="rotate(50 -30 -32)" fill="${B}" stroke="${D}" stroke-width="2.6"/>` +
      `<ellipse cx="34" cy="-30" rx="10" ry="15" transform="rotate(-55 34 -30)" fill="${B}" stroke="${D}" stroke-width="2.6"/>`;
  }
  for (const m of [-1, 1]) {
    const x = m * (head ? 20 : 24);
    const y = head ? -76 : -84;
    s += `<path d="M${x - 6 * m},${y + 6}C${x - 6 * m},${y - 6} ${x + 2 * m},${y - 12} ${x + 8 * m},${y - 14}C${x + 6 * m},${y - 6} ${x + 8 * m},${y} ${x + 8 * m},${y + 6}Z" fill="#FFF3D6" stroke="#D9B77A" stroke-width="2" stroke-linejoin="round"/>`;
  }
  // The nightcap, flopping over to the right.
  const c = head ? -74 : -82;
  s +=
    `<path d="M-24,${c + 2}C-22,${c - 22} 20,${c - 30} 46,${c - 20}C58,${c - 14} 64,${c + 2} 62,${c + 12}C52,${c - 2} 34,${c - 6} 24,${c + 2}Z" fill="#FFD24A" stroke="#D9A514" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M-6,${c - 14}C0,${c - 6} 2,${c - 2} 2,${c + 2}M18,${c - 20}C22,${c - 12} 22,${c - 6} 22,${c}M38,${c - 20}C42,${c - 14} 44,${c - 10} 44,${c - 6}" stroke="#FF8F3F" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M-26,${c + 4}Q0,${c - 6} 26,${c + 4}" stroke="#FFF3D6" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    `<circle cx="63" cy="${c + 14}" r="8" fill="#fff" stroke="#D9D2F0" stroke-width="2"/>`;
  if (mode === 'awake') {
    s +=
      `<g transform="translate(-14,${fy})"><g class="r-eye"><circle r="7" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="1" cy="1" r="3.4" fill="${INK}"/></g></g>` +
      `<path d="M-22,${fy - 10}-7,${fy - 7}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M8,${fy}h12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M-8,${fy + 16}q8-4 16,0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else {
    s += [-14, 14]
      .map((x) => `<path d="M${x - 6},${fy}Q${x},${fy + 6} ${x + 6},${fy}" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`)
      .join('');
    s += `<ellipse cy="${fy + 16}" rx="5" ry="${head ? 4 : 5.5}" fill="#6B3550"/>`;
  }
  s += `<ellipse cy="${fy + 7}" rx="5" ry="3.4" fill="#F28AA8"/>`;
  for (const m of [-1, 1]) s += `<circle cx="${m * 26}" cy="${fy + 9}" r="5" fill="#F58A8A" opacity=".45"/>`;
  s += '</g>';
  return s;
}
