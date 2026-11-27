/**
 * The pond: sky, hills, water, the sunbeam, reeds, lily pads and the three
 * rocks. Drawn in a 1200-wide space with the action between y = 60 and 650;
 * the scenery bleeds far past that so any window shape is filled.
 */

/** Where each rock stands, and the height of its flat top. */
export const ROCK_X: readonly number[] = [250, 600, 950];
export const ROCK_TOP = 522;
/** Frog's lily pad, at the front of the pond. */
export const FROG_AT = { x: 425, y: 632 } as const;

export const sceneDefs = `
<linearGradient id="tt-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-320" x2="0" y2="178"><stop offset="0" stop-color="#A6DCF2"/><stop offset=".62" stop-color="#D3F0F4"/><stop offset="1" stop-color="#FFF1CC"/></linearGradient>
<linearGradient id="tt-water" gradientUnits="userSpaceOnUse" x1="0" y1="220" x2="0" y2="700"><stop offset="0" stop-color="#9BDDEC"/><stop offset=".4" stop-color="#5DC1E0"/><stop offset="1" stop-color="#3CA5D1"/></linearGradient>
<linearGradient id="tt-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity="0"/><stop offset=".4" stop-color="#FFE9A8" stop-opacity=".45"/><stop offset="1" stop-color="#FFE38A" stop-opacity=".6"/></linearGradient>
<g id="tt-tree"><rect x="-6" y="-34" width="12" height="36" rx="4" fill="#8A5A3A"/><circle cx="0" cy="-58" r="30" fill="#4FAE5E"/><circle cx="-17" cy="-42" r="18" fill="#46A055"/><circle cx="15" cy="-44" r="17" fill="#46A055"/><circle cx="9" cy="-70" r="14" fill="#74C87A"/></g>
<g id="tt-pine"><rect x="-5" y="-22" width="10" height="24" rx="3" fill="#8A5A3A"/><path d="M0-104-27-52h54Z M0-80-33-18h66Z" fill="#3F9C63" stroke="#3F9C63" stroke-width="8" stroke-linejoin="round"/><path d="M0-104-16-72h32Z" fill="#59B37A" stroke="#59B37A" stroke-width="8" stroke-linejoin="round"/></g>
<g id="tt-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>
<g id="tt-reeds"><path d="M0 0Q-3-50-1-92M12 0Q14-40 22-74M-12 0Q-20-34-28-54M22 0Q32-20 44-30" fill="none" stroke="#4FA956" stroke-width="5" stroke-linecap="round"/><rect x="-6" y="-120" width="10" height="30" rx="5" fill="#8A5A3A"/><rect x="17" y="-98" width="9" height="25" rx="4.5" fill="#8A5A3A" transform="rotate(14 21 -85)"/></g>
<g id="tt-pad"><path d="M0 0 52-7A56 19 0 1 1 45 10Z" fill="#58B58A" stroke="#3F9A70" stroke-width="3" stroke-linejoin="round"/><path d="M0 0-34-10M0 0-26 12M0 0 18 15" stroke="#3F9A70" stroke-width="2.5" opacity=".45"/></g>`;

const CLOUDS: readonly [number, number, number, number][] = [
  [210, 104, 1, 0],
  [700, 74, 0.7, -14],
  [-260, 70, 1.1, -7],
  [1560, 110, 1, -22],
  [520, -150, 1.3, -30],
  [980, -420, 1.5, -11],
  [240, -700, 1.6, -19],
];

const RIPPLES: readonly [number, number, number][] = [
  [300, 262, 0.45],
  [880, 270, 0.5],
  [480, 300, 0.6],
  [1080, 330, 0.65],
  [160, 360, 0.7],
  [720, 372, 0.75],
  [420, 420, 0.85],
  [1000, 450, 0.85],
  [90, 470, 0.9],
  [640, 470, 0.95],
  [300, 660, 1.2],
  [860, 660, 1.2],
  [560, 690, 1.3],
  [60, 700, 1.4],
  [1140, 700, 1.4],
  [-200, 420, 1],
  [1400, 440, 1],
];

/** Everything behind the rocks. */
export const backdrop = `
<rect x="-1400" y="-1800" width="4000" height="1990" fill="url(#tt-sky)"/>
<g class="sun"><circle cx="1085" cy="84" r="78" fill="#FFE9A8" opacity=".55"/><circle cx="1085" cy="84" r="44" fill="#FFD45E"/></g>
<g opacity=".95">${CLOUDS.map(
  ([x, y, s, delay]) =>
    `<g transform="translate(${x},${y}) scale(${s})"><use href="#tt-cloud" class="cloud" style="animation-delay:${delay}s"/></g>`,
).join('')}</g>
<path d="M-1400,190 L-1400,120 C-1150,55 -900,70 -700,115 C-560,60 -420,50 -280,105 C-150,55 0,50 130,110 C260,60 400,70 520,125 C600,95 700,90 780,125 C900,60 1040,55 1180,110 C1300,60 1450,55 1600,110 C1750,60 2100,70 2600,120 L2600,190Z" fill="#BFE5C6"/>
<path d="M-1400,200 L-1400,150 C-1150,118 -900,125 -760,150 C-600,115 -450,120 -300,150 C-180,125 -40,120 100,152 C220,128 360,130 470,160 C560,140 640,138 720,156 C800,128 920,130 1040,150 C1180,122 1320,120 1460,150 C1650,120 2000,125 2600,150 L2600,200Z" fill="#93D39C"/>
<rect x="-1400" y="170" width="4000" height="80" fill="#86CB7E"/>
<use href="#tt-tree" transform="translate(-420,232) scale(1.1)"/><use href="#tt-pine" transform="translate(-300,226)"/><use href="#tt-tree" transform="translate(-120,228) scale(.9)"/>
<use href="#tt-tree" transform="translate(60,232) scale(.7)"/><use href="#tt-pine" transform="translate(120,226) scale(.55)"/>
<use href="#tt-pine" transform="translate(420,222) scale(.45)"/><use href="#tt-tree" transform="translate(468,230) scale(.55)"/>
<use href="#tt-tree" transform="translate(1110,232) scale(.7)"/><use href="#tt-pine" transform="translate(1170,226) scale(.6)"/>
<use href="#tt-tree" transform="translate(1340,232)"/><use href="#tt-pine" transform="translate(1460,224) scale(.9)"/><use href="#tt-tree" transform="translate(1620,230) scale(1.1)"/>
<path d="M-1400,240 C-900,230 -300,244 300,236 S900,230 1500,240 S2200,234 2600,240 V1700 H-1400Z" fill="url(#tt-water)"/>
<path class="shorefoam" d="M-1400,240 C-900,230 -300,244 300,236 S900,230 1500,240 S2200,234 2600,240" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="3 17" opacity=".8"/>
<path d="M600 250C560 330 690 400 610 490S520 620 640 760" fill="none" stroke="#fff" stroke-width="46" stroke-linecap="round" opacity=".08"/>
<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round">${RIPPLES.map(
  ([x, y, s], k) =>
    `<g transform="translate(${x},${y}) scale(${s})"><path class="ripple" style="animation-delay:-${((k * 0.7) % 4.5).toFixed(1)}s" d="M-27 0q9-7 18 0t18 0 18 0"/></g>`,
).join('')}</g>
<path class="beam" d="M1040,150 L1120,150 L1110,545 L790,545 Z" fill="url(#tt-beam)"/>
<use href="#tt-reeds" transform="translate(-10,640)"/><use href="#tt-reeds" transform="translate(30,620) scale(.8)"/>
<use href="#tt-reeds" transform="translate(1210,640) scale(-1,1)"/><use href="#tt-reeds" transform="translate(1170,624) scale(-.8,.8)"/>
<use href="#tt-reeds" transform="translate(-320,520) scale(1.2)"/><use href="#tt-reeds" transform="translate(1520,520) scale(-1.2,1.2)"/>
<use href="#tt-pad" transform="translate(760,640) scale(.9)"/><use href="#tt-pad" transform="translate(1100,300) scale(.5) rotate(170)"/><use href="#tt-pad" transform="translate(140,300) scale(.55)"/>
<use href="#tt-pad" transform="translate(-200,600) scale(1.2)"/><use href="#tt-pad" transform="translate(1400,620) scale(1.1) rotate(160)"/>
<circle cx="155" cy="296" r="4" fill="#F7A8C4"/>`;

/** One rock in the pond, with the water lapping at its foot. The sunny rock is warm sandstone. */
export function rockArt(index: number): string {
  const x = ROCK_X[index];
  const sunny = index === 2;
  const c = sunny ? '#E9CF96' : '#B8BCCF';
  const d = sunny ? '#C4A363' : '#8F93AC';
  const l = sunny ? '#F7E6BD' : '#DADDEA';
  return (
    `<ellipse cx="${x}" cy="604" rx="160" ry="20" fill="#fff" opacity=".28"/>` +
    `<path d="M${x - 130},612 C${x - 140},562 ${x - 112},516 ${x - 56},512 L${x + 56},512 C${x + 112},516 ${x + 140},562 ${x + 130},612Z" fill="${c}" stroke="${d}" stroke-width="4"/>` +
    `<path d="M${x - 124},590 C${x - 90},600 ${x + 90},600 ${x + 124},590 L${x + 130},612 L${x - 130},612Z" fill="${d}" opacity=".45"/>` +
    `<path d="M${x - 92},524 C${x - 60},514 ${x + 60},514 ${x + 92},524" stroke="${l}" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    (sunny
      ? ''
      : `<ellipse cx="${x - 92}" cy="566" rx="14" ry="7" fill="#8CBF6A" opacity=".85"/><ellipse cx="${x + 80}" cy="578" rx="10" ry="5" fill="#8CBF6A" opacity=".85"/>`) +
    `<path d="M${x - 160},602 q20-9 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V640 H${x - 160}Z" fill="url(#tt-water)"/>` +
    `<path d="M${x - 140},602 q16-7 32 0 M${x - 40},602 q20-9 40 0 M${x + 76},602 q16-7 32 0" stroke="#fff" stroke-width="4" fill="none" opacity=".75" stroke-linecap="round"/>`
  );
}

/** Confetti for a win: the same pieces every time, so it looks tidy. */
export function confetti(): string {
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4474D9', '#F7A8C4', '#FFFDF5'];
  let markup = '';
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round(-260 + random() * 1720);
    const rest = Math.round(60 + random() * 560);
    const duration = (3.6 + random() * 3.4).toFixed(2);
    const delay = (-random() * 7).toFixed(2);
    const turn = Math.round(random() * 360);
    const colour = colours[i % colours.length];
    const style = `--rest:${rest}px;--rot:${turn}deg;animation-duration:${duration}s;animation-delay:${delay}s`;
    const shape =
      i % 3 === 0
        ? `<circle class="conf" r="7" cx="0" cy="0" fill="${colour}" style="${style}"/>`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${colour}" style="${style}"/>`;
    markup += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return markup;
}

/** The little sunny rock with its sun, for "→ the sunny rock" in the hint card. */
export const sunRock =
  '<g stroke="#FFC23D" stroke-width="2.4" stroke-linecap="round"><path d="M28 3.5v3.5M36.5 12h-3.5M34 6l-2.5 2.5M22 6l2.5 2.5"/></g><circle cx="28" cy="13" r="5" fill="#FFD45E"/>' +
  '<path d="M3 36C2 27 8 22 15 22H26C33 22 38 27 37 36Z" fill="#E9CF96" stroke="#C4A363" stroke-width="2"/><path d="M9 26Q20 23 31 26" stroke="#F7E6BD" stroke-width="2.5" fill="none" stroke-linecap="round"/>';

/** A plain grey rock, for "→ the left/middle rock" in the hint card. */
export const greyRock =
  '<path d="M3 36C2 27 8 22 15 22H26C33 22 38 27 37 36Z" fill="#B8BCCF" stroke="#8F93AC" stroke-width="2"/><path d="M9 26Q20 23 31 26" stroke="#DADDEA" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
