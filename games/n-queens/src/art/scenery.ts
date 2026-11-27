/**
 * The world around the cliff, from the mock: sky, sun, drifting clouds, far
 * mountains, hills, the mesa with its waterfall and pond, trees, the nest's
 * rock and the cliff face itself. Drawn in a 1200-wide space with the action
 * between y = 60 and y = 650 (the scene shifts it up by 60); the scenery
 * bleeds far past that so any window shape is filled.
 */
import { archPath } from './marks';
import { DRAGONS, dragon } from './dragon';

/** The cliff face: a fixed square; the caves get smaller as the levels grow. */
export const BOARD = { x: 250, y: 146, size: 440 } as const;
/** The nest, bottom left. */
export const NEST = { x: 86, y: 600 } as const;

export const sceneDefs =
  '<linearGradient id="nq-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-320" x2="0" y2="360"><stop offset="0" stop-color="#A6DCF2"/><stop offset=".62" stop-color="#D3F0F4"/><stop offset="1" stop-color="#FFF1CC"/></linearGradient>' +
  '<linearGradient id="nq-cliff" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="660"><stop offset="0" stop-color="#D3CCEA"/><stop offset=".5" stop-color="#BDB5D8"/><stop offset="1" stop-color="#A69DCB"/></linearGradient>' +
  '<linearGradient id="nq-water" gradientUnits="userSpaceOnUse" x1="0" y1="580" x2="0" y2="660"><stop offset="0" stop-color="#9BDDEC"/><stop offset="1" stop-color="#4DB6D8"/></linearGradient>' +
  '<linearGradient id="nq-mesa" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="620"><stop offset="0" stop-color="#DCD6EE"/><stop offset="1" stop-color="#C3BCDD"/></linearGradient>' +
  '<g id="nq-tree"><rect x="-6" y="-34" width="12" height="36" rx="4" fill="#8A5A3A"/><circle cx="0" cy="-58" r="30" fill="#4FAE5E"/><circle cx="-17" cy="-42" r="18" fill="#46A055"/><circle cx="15" cy="-44" r="17" fill="#46A055"/><circle cx="9" cy="-70" r="14" fill="#74C87A"/></g>' +
  '<g id="nq-pine"><rect x="-5" y="-22" width="10" height="24" rx="3" fill="#8A5A3A"/><path d="M0-104-27-52h54Z M0-80-33-18h66Z" fill="#3F9C63" stroke="#3F9C63" stroke-width="8" stroke-linejoin="round"/><path d="M0-104-16-72h32Z" fill="#59B37A" stroke="#59B37A" stroke-width="8" stroke-linejoin="round"/></g>' +
  '<g id="nq-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>' +
  '<g id="nq-bush"><circle cx="-18" cy="-12" r="16" fill="#58B35F"/><circle cx="14" cy="-14" r="18" fill="#4FA956"/><circle cx="0" cy="-22" r="18" fill="#66BF6B"/></g>' +
  '<g id="nq-flower"><path d="M0 0v-14" stroke="#4FA956" stroke-width="3"/><circle cy="-17" r="5" fill="#F7A8C4"/><circle cy="-17" r="2" fill="#FFD24A"/></g>';

const clouds = [
  [120, 150, 1, 0],
  [860, 104, 0.7, -14],
  [-260, 100, 1.1, -7],
  [1560, 140, 1, -22],
  [520, -130, 1.3, -30],
  [980, -400, 1.5, -11],
  [240, -680, 1.6, -19],
]
  .map(
    ([x, y, s, delay]) =>
      `<g transform="translate(${x},${y}) scale(${s})"><use href="#nq-cloud" class="cloud" style="animation-delay:${delay}s"/></g>`,
  )
  .join('');

/** Behind the cliff: sky to the far mountains and hills. The rainbow sits in here, shown on a win. */
export const backdropBack =
  '<rect x="-1400" y="-1800" width="4000" height="2200" fill="url(#nq-sky)"/>' +
  '<circle cx="1090" cy="120" r="78" fill="#FFE9A8" opacity=".55"/><circle class="sun" cx="1090" cy="120" r="44" fill="#FFD45E"/>' +
  `<g opacity=".95">${clouds}</g>` +
  '<g class="rainbow" fill="none" stroke-width="16">' +
  '<circle cx="470" cy="720" r="640" stroke="#EC5A43"/><circle cx="470" cy="720" r="624" stroke="#FF8F3F"/><circle cx="470" cy="720" r="608" stroke="#FFD24A"/>' +
  '<circle cx="470" cy="720" r="592" stroke="#3DB37A"/><circle cx="470" cy="720" r="576" stroke="#4A8CEB"/><circle cx="470" cy="720" r="560" stroke="#A47BE3"/>' +
  '</g>' +
  '<path d="M-1400,400 L-1400,300 L-1180,220 L-1020,300 L-840,200 L-660,300 L-480,230 L-320,320 L-150,215 L20,320 L180,240 L330,330 L520,250 L700,330 L860,232 L1010,320 L1180,226 L1360,320 L1560,230 L1760,320 L2000,240 L2600,320 L2600,400Z" fill="#CBC5E8" stroke="#CBC5E8" stroke-width="18" stroke-linejoin="round"/>' +
  '<g fill="#fff" opacity=".9"><path d="M-150,215 L-126,240 L-138,236 L-150,246 L-162,236 L-174,240Z"/><path d="M180,240 L200,262 L190,258 L180,266 L170,258 L160,262Z"/><path d="M860,232 L882,256 L870,252 L860,262 L850,252 L838,256Z"/><path d="M1180,226 L1202,250 L1190,246 L1180,256 L1170,246 L1158,250Z"/><path d="M1560,230 L1582,254 L1570,250 L1560,260 L1550,250 L1538,254Z"/></g>' +
  '<path d="M-1400,440 L-1400,360 C-1150,330 -900,340 -700,370 C-520,330 -380,330 -230,372 C-80,335 80,338 220,374 C380,340 560,345 700,380 C840,342 980,340 1120,372 C1300,336 1500,340 1700,372 C1900,340 2200,345 2600,370 L2600,440Z" fill="#BFE5C6"/>' +
  '<path d="M-1400,470 L-1400,410 C-1150,385 -900,392 -760,415 C-600,388 -450,392 -300,418 C-160,396 -20,394 120,420 C260,398 400,400 540,424 C680,402 820,400 960,422 C1120,398 1280,398 1440,420 C1650,396 2000,400 2600,418 L2600,470Z" fill="#93D39C"/>' +
  // The far mesa and its waterfall (right side, behind the message card).
  '<path d="M860,640 C850,560 872,470 896,410 C914,368 950,352 1000,356 C1060,346 1120,356 1160,392 C1200,430 1214,520 1240,640Z" fill="url(#nq-mesa)" stroke="#B3ABD2" stroke-width="4"/>' +
  '<path d="M900,420 C960,400 1060,398 1150,416" stroke="#E9E5F6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>' +
  '<path d="M1000,362 C996,420 1002,520 996,612" stroke="#BFE9F5" stroke-width="40" fill="none"/>' +
  '<path class="fall" d="M992,362 C988,420 994,520 988,612M1008,362 C1004,420 1010,520 1004,612" stroke="#fff" stroke-width="5" fill="none" stroke-dasharray="26 14" stroke-linecap="round" opacity=".9"/>' +
  // The ground, the pond, trees and flowers.
  '<rect x="-1400" y="455" width="4000" height="1300" fill="#86CB7E"/>' +
  '<path d="M-1400,470 C-1000,462 -600,476 -200,468 S600,474 1000,466 S1900,472 2600,468" stroke="#9AD48F" stroke-width="10" fill="none"/>' +
  '<ellipse cx="1000" cy="622" rx="160" ry="26" fill="url(#nq-water)"/>' +
  '<path class="ripple" d="M900,620 q14-6 28 0 M1020,628 q16-7 32 0 M1080,614 q12-5 24 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"/>' +
  '<use href="#nq-pine" transform="translate(-60,470) scale(.8)"/><use href="#nq-tree" transform="translate(30,474) scale(.7)"/><use href="#nq-pine" transform="translate(-200,478)"/>' +
  '<use href="#nq-pine" transform="translate(800,476) scale(.75)"/><use href="#nq-tree" transform="translate(1170,640) scale(.9)"/><use href="#nq-pine" transform="translate(1260,630)"/><use href="#nq-pine" transform="translate(1400,600) scale(1.2)"/>' +
  '<use href="#nq-tree" transform="translate(-320,640) scale(1.1)"/><use href="#nq-pine" transform="translate(-450,610) scale(1.2)"/>' +
  '<use href="#nq-bush" transform="translate(780,660) scale(1.2)"/><use href="#nq-bush" transform="translate(860,676)"/><use href="#nq-bush" transform="translate(-100,668) scale(1.1)"/>' +
  '<use href="#nq-flower" transform="translate(760,628)"/><use href="#nq-flower" transform="translate(842,640) scale(.8)"/><use href="#nq-flower" transform="translate(1110,650)"/><use href="#nq-flower" transform="translate(186,640) scale(.9)"/>' +
  // The nest's rock.
  '<path d="M-6,660 C-4,630 20,612 86,612 C152,612 176,630 178,660Z" fill="#AFA7CF" stroke="#8F86B6" stroke-width="4"/>' +
  // The cliff of caves, with moss and a little tree on top and a bush at its foot.
  '<path d="M206,672 C198,560 214,430 208,310 C204,226 212,158 236,126 C262,98 298,108 330,100 C378,90 420,104 462,96 C520,86 566,102 612,96 C664,90 700,104 718,128 C738,156 730,244 734,326 C738,446 728,566 740,672Z" fill="url(#nq-cliff)" stroke="#8F86B6" stroke-width="5" stroke-linejoin="round"/>' +
  '<path d="M222,170 C224,140 244,122 270,118" stroke="#E5E0F4" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>' +
  '<path d="M720,300 C726,400 722,500 728,620" stroke="#A097C7" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>' +
  '<path d="M244,122 C270,104 300,112 330,104 C378,94 420,106 462,100 C520,92 566,106 612,100 C664,94 696,106 712,124 C690,116 660,112 620,116 C560,120 520,110 470,116 C410,122 360,110 320,118 C290,124 262,120 244,122Z" fill="#7CC66A"/>' +
  '<use href="#nq-tree" transform="translate(676,108) scale(.55)"/><use href="#nq-bush" transform="translate(286,112) scale(.6)"/>' +
  '<path d="M200,660 C260,640 320,656 380,646 C460,634 540,652 620,642 C680,636 720,648 748,660 L748,680 L200,680Z" fill="#7CC66A"/>';

/** The nest's bowl, drawn in front of the waiting dragons. */
export function nestFront(): string {
  const { x: NX, y: NY } = NEST;
  return (
    `<path d="M${NX - 86},${NY}Q${NX},${NY + 56} ${NX + 86},${NY}Q${NX + 78},${NY + 34} ${NX},${NY + 38}Q${NX - 78},${NY + 34} ${NX - 86},${NY}Z" fill="#B17A4B" stroke="#7A4E30" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M${NX - 70},${NY + 10}q30,14 60,6M${NX - 20},${NY + 20}q34,4 70,-12M${NX - 60},${NY + 22}q40,10 90,2" stroke="#7A4E30" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>` +
    `<path d="M${NX - 80},${NY + 2}q20,8 34,4M${NX + 50},${NY + 8}q20,-2 32,-8" stroke="#E0B07E" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M${NX - 84},${NY - 1}l-14-8M${NX - 80},${NY + 5}l-15,1M${NX + 84},${NY - 1}l13-10M${NX + 80},${NY + 6}l15-2M${NX - 34},${NY + 34}l-7,11M${NX + 30},${NY + 35}l8,10" stroke="#8A5A3A" stroke-width="4" stroke-linecap="round"/>`
  );
}

export function nestBack(): string {
  return `<ellipse cx="${NEST.x}" cy="${NEST.y}" rx="80" ry="20" fill="#7A4E30"/>`;
}

/** Confetti for a win, from a fixed seed so it looks the same every time. */
export function confetti(): string {
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4A8CEB', '#F07AAE', '#FFFDF5'];
  let s = '';
  for (let index = 0; index < 46; index += 1) {
    const x = Math.round(-260 + random() * 1720);
    const rest = Math.round(60 + random() * 560);
    const duration = (3.6 + random() * 3.4).toFixed(2);
    const delay = (-random() * 7).toFixed(2);
    const rot = Math.round(random() * 360);
    const colour = colours[index % colours.length];
    const shape =
      index % 3 === 0
        ? `<circle class="conf" r="7" cx="0" cy="0" fill="${colour}"`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${colour}"`;
    s += `<g transform="translate(${x},-40)">${shape} style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${duration}s;animation-delay:${delay}s"/></g>`;
  }
  return s;
}

/** The logo: the red dragon peeking out of its cave. */
export function logoSymbol(): string {
  return (
    '<linearGradient id="nq-cave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2346"/><stop offset="1" stop-color="#4C4172"/></linearGradient>' +
    '<symbol id="nq-logo" viewBox="0 0 48 48"><rect width="48" height="48" fill="#CFC8E6"/>' +
    `<path d="${archPath(24, 40, 40)}" fill="url(#nq-cave)"/>` +
    `<g transform="translate(24,29) scale(.36)">${dragon(0, '', 'peek')}</g>` +
    '<rect x="0" y="38" width="48" height="10" fill="#9A90C0"/><rect x="0" y="38" width="48" height="2.5" fill="#E2DCF3"/>' +
    `<ellipse cx="18" cy="38.5" rx="3.2" ry="2.3" fill="${DRAGONS[0].c}" stroke="${DRAGONS[0].d}" stroke-width="1"/>` +
    `<ellipse cx="30" cy="38.5" rx="3.2" ry="2.3" fill="${DRAGONS[0].c}" stroke="${DRAGONS[0].d}" stroke-width="1"/></symbol>`
  );
}
