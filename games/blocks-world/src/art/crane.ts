/**
 * The yellow tower crane, from the mock: a lattice mast on a concrete base at
 * the right, the cab and turntable at its top, a jib reaching left over the
 * spots and a counter-jib with a concrete weight. A trolley runs along the
 * underside of the jib, and two cables drop to the grabber: a hook block, a
 * bar and two fingers that close on the sides of a block's top.
 *
 * Everything is in the scene's 1200 × 590 space; the ground is y = 500.
 */
export const YELLOW = '#FFC531';
export const YELLOW_DARK = '#D99A12';
export const STEEL = '#6E7394';
export const STEEL_DARK = '#4A4D66';
export const HOOK = '#5D6280';
export const CABLE = '#3E4160';

/** Where the cables hang from: the trolley's underside. */
export const TROLLEY_Y = 154;
/** Where the trolley parks when the crane rests, by its mast. */
export const PARK_X = 880;

/** The mast, jib, counter-jib, apex and cab: everything that never moves. */
export function craneBack(): string {
  let s = '';
  let bracing = '';
  for (let y = 150; y < 494; y += 34) bracing += `M992,${y} L1028,${y + 17} L992,${y + 34}`;
  s += '<rect x="960" y="494" width="100" height="26" rx="7" fill="#B6B9CC" stroke="#8E92AA" stroke-width="3"/>';
  s += `<path d="${bracing}" fill="none" stroke="${YELLOW_DARK}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<rect x="985" y="140" width="9" height="358" rx="3" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  s += `<rect x="1026" y="140" width="9" height="358" rx="3" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  // The counter-jib and its weight.
  let counter = 'M1040,134';
  for (let x = 1040; x < 1160; x += 30) counter += ` L${x + 15},110 L${x + 30},134`;
  s += `<path d="${counter}" fill="none" stroke="${YELLOW_DARK}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<rect x="1036" y="106" width="134" height="8" rx="4" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  s += `<rect x="1036" y="132" width="134" height="8" rx="4" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  s += '<rect x="1112" y="140" width="56" height="62" rx="6" fill="#B6B9CC" stroke="#8E92AA" stroke-width="3"/>';
  s += '<path d="M1114 161h52M1114 181h52" stroke="#8E92AA" stroke-width="3"/>';
  // The jib.
  let jib = 'M338,136';
  for (let x = 338; x < 978; x += 32) jib += ` L${x + 16},104 L${x + 32},136`;
  s += `<path d="${jib}" fill="none" stroke="${YELLOW_DARK}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<rect x="330" y="100" width="680" height="8" rx="4" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  s += `<rect x="330" y="132" width="680" height="8" rx="4" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2"/>`;
  s += `<rect x="322" y="97" width="14" height="46" rx="5" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2.5"/>`;
  // The apex and its ties, the turntable and the cab.
  s += `<path d="M1010,42 L520,102 M1010,42 L1160,107" stroke="${HOOK}" stroke-width="2.4" stroke-linecap="round"/>`;
  s += `<path d="M990,102 L1010,40 L1030,102" fill="none" stroke="${YELLOW_DARK}" stroke-width="7" stroke-linejoin="round"/>`;
  s += `<path d="M996,82 H1024" stroke="${YELLOW_DARK}" stroke-width="4"/>`;
  s += '<circle cx="1010" cy="40" r="9" fill="#EC5A43" opacity=".25" class="beacon-glow"/><circle cx="1010" cy="40" r="6" fill="#EC5A43" class="beacon"/>';
  s += `<rect x="976" y="138" width="68" height="16" rx="4" fill="${HOOK}"/>`;
  s += `<rect x="940" y="146" width="48" height="44" rx="9" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="3"/>`;
  s += '<rect x="946" y="152" width="32" height="24" rx="5" fill="#BFE8F3"/>';
  s += '<path d="M952 170l10-12" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>';
  return s;
}

/** The trolley, centred on x = 0, riding the jib's lower chord. Its wheels can turn. */
export function trolleyArt(): string {
  const wheel = (cx: number) =>
    `<g transform="translate(${cx},137)"><g class="wheel"><circle r="5" fill="${HOOK}"/><path d="M-3.4 0H3.4" stroke="#B6B9CC" stroke-width="1.6" stroke-linecap="round"/></g></g>`;
  return (
    `<rect x="-26" y="${TROLLEY_Y - 16}" width="52" height="16" rx="5" fill="${YELLOW}" stroke="${YELLOW_DARK}" stroke-width="2.5"/>` +
    wheel(-14) +
    wheel(14)
  );
}

/** The two cables, one unit long, hanging from (0, 0): the scene stretches them. */
export function cableArt(): string {
  return `<rect x="-8" y="0" width="2.6" height="1" fill="${CABLE}"/><rect x="5.4" y="0" width="2.6" height="1" fill="${CABLE}"/>`;
}

/**
 * The grabber for blocks of height h, with its origin at the top of the block
 * it holds. Each finger is its own group, so it can open and close.
 */
export function clawArt(h: number): string {
  const fx = Math.round((h / 2 + 2) * 10) / 10;
  return (
    `<rect x="-15" y="-30" width="30" height="18" rx="5" fill="${HOOK}"/><rect x="-15" y="-25" width="30" height="5" fill="${YELLOW}"/>` +
    `<rect x="${-fx - 12}" y="-14" width="${2 * fx + 24}" height="12" rx="6" fill="${STEEL}" stroke="${STEEL_DARK}" stroke-width="2.5"/>` +
    `<g class="fing fl"><rect x="${-fx - 9}" y="-8" width="9" height="34" rx="4.5" fill="${STEEL}" stroke="${STEEL_DARK}" stroke-width="2.5"/><rect x="${-fx - 3}" y="17" width="11" height="8" rx="4" fill="${STEEL_DARK}"/></g>` +
    `<g class="fing fr"><rect x="${fx}" y="-8" width="9" height="34" rx="4.5" fill="${STEEL}" stroke="${STEEL_DARK}" stroke-width="2.5"/><rect x="${fx - 8}" y="17" width="11" height="8" rx="4" fill="${STEEL_DARK}"/></g>`
  );
}
