/**
 * The sunny lagoon, drawn once in the 1200 × 590 space: a pale sky with a sun
 * and drifting clouds, a low green shore far off, and a sea that deepens
 * towards the bottom, with paler shallows behind the islands, ripples and
 * twinkles. The sky and sea reach far past the edges so no window shape shows
 * bars. Also the confetti (with shells in it) and the game's logo.
 */
import { HOPPY_SCARF, bunny, shellShape } from './characters';

export const sceneDefs =
  '<linearGradient id="gSky" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2="100"><stop offset="0" stop-color="#9FD8F0"/><stop offset=".75" stop-color="#CDEDF9"/><stop offset="1" stop-color="#EEF9FF"/></linearGradient>' +
  '<linearGradient id="gSea" gradientUnits="userSpaceOnUse" x1="0" y1="98" x2="0" y2="640"><stop offset="0" stop-color="#A6E6F3"/><stop offset=".45" stop-color="#7ED0E9"/><stop offset="1" stop-color="#4FAFD6"/></linearGradient>' +
  '<radialGradient id="gGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".95"/><stop offset="1" stop-color="#FFF3B0" stop-opacity="0"/></radialGradient>' +
  '<g id="cloudShape"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>';

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function backdrop(): string {
  const rnd = seeded(5);
  let s = '<rect x="-1400" y="-1800" width="4000" height="1900" fill="url(#gSky)"/>';
  s += '<circle cx="1090" cy="40" r="62" fill="#FFF6CC" opacity=".6"/><circle cx="1090" cy="40" r="34" fill="#FFE27A"/>';
  for (const [x, y, sc, delay] of [
    [330, 34, 0.7, 0],
    [880, 56, 0.55, -14],
    [-220, 44, 1, -7],
    [1500, 50, 1, -22],
    [600, -150, 1.3, -30],
  ])
    s += `<g transform="translate(${x},${y}) scale(${sc})"><use href="#cloudShape" class="cloud" style="animation-delay:${delay}s"/></g>`;
  s +=
    '<path d="M-1400,100 C-1100,84 -900,98 -600,90 C-300,82 -100,98 120,92 C200,74 240,74 280,92 C500,98 700,86 900,92 C960,76 1000,76 1040,92 C1300,98 1600,86 2600,96 L2600,104 L-1400,104Z" fill="#8CCFC0"/>';
  s += '<rect x="-1400" y="98" width="4000" height="1700" fill="url(#gSea)"/><path d="M-1400,99H2600" stroke="#E6FAFF" stroke-width="3" opacity=".8"/>';
  // The lagoon's shallows behind the islands.
  s +=
    '<path d="M64,200C120,130 300,140 470,160C600,108 760,92 806,150C846,240 812,330 800,420C790,520 730,584 560,584C400,588 220,588 86,574C26,544 16,440 26,360C34,280 22,248 64,200Z" fill="#B5ECF5" opacity=".5"/>';
  for (let i = 0; i < 44; i += 1) {
    const x = Math.round(-300 + rnd() * 1800);
    const y = Math.round(120 + rnd() * 470);
    const delay = (-rnd() * 3).toFixed(1);
    s += `<path class="rip" style="animation-delay:${delay}s" d="M${x},${y}q7,-5 14,0t14,0" stroke="#E6FAFF" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/>`;
  }
  for (let j = 0; j < 7; j += 1) {
    const sx = Math.round(-100 + rnd() * 1400);
    const sy = Math.round(130 + rnd() * 440);
    s += `<path class="twinkle" style="animation-delay:${(-rnd() * 1.4).toFixed(1)}s" d="M${sx},${sy - 7}l1.6,5.4 5.4,1.6 -5.4,1.6 -1.6,5.4 -1.6,-5.4 -5.4,-1.6 5.4,-1.6Z" fill="#fff"/>`;
  }
  return s;
}

export function confetti(): string {
  const rnd = seeded(11);
  const cols = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4AA8DC', '#F7A8C4', '#FFFFFF'];
  let s = '';
  for (let i = 0; i < 40; i += 1) {
    const x = Math.round(-260 + rnd() * 1720);
    const rest = Math.round(60 + rnd() * 520);
    const dur = (3.6 + rnd() * 3.4).toFixed(2);
    const delay = (-rnd() * 7).toFixed(2);
    const rot = Math.round(rnd() * 360);
    const c = cols[i % cols.length];
    const st = ` style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${delay}s"`;
    const shape =
      i % 5 === 0
        ? `<g class="conf"${st}><g transform="scale(.6)">${shellShape()}</g></g>`
        : i % 3 === 0
          ? `<circle class="conf" r="7" fill="${c}"${st}/>`
          : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}"${st}/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}

/** The logo: two islands joined by a rope bridge, and Hoppy. 48 × 48. */
export function logo(): string {
  return (
    '<rect width="48" height="48" fill="#86D5EC"/><rect width="48" height="13" fill="#CDEDF9"/><path d="M0,13H48" stroke="#E6FAFF" stroke-width="1.5"/>' +
    '<ellipse cx="12" cy="36" rx="11" ry="6.5" fill="#F7E0A8" stroke="#E2C07A" stroke-width="1.3"/><ellipse cx="12" cy="34.5" rx="8" ry="4" fill="#93D46F"/>' +
    '<ellipse cx="38" cy="27" rx="9" ry="5.5" fill="#F7E0A8" stroke="#E2C07A" stroke-width="1.3"/><ellipse cx="38" cy="25.8" rx="6.4" ry="3.4" fill="#93D46F"/>' +
    '<path d="M21,33.5Q27,34 31,27.5" stroke="#7E5434" stroke-width="5" fill="none"/><path d="M21,33.5Q27,34 31,27.5" stroke="#D9A06A" stroke-width="3.8" stroke-dasharray="2 1.1" fill="none"/>' +
    `<g transform="translate(11,35) scale(.2)">${bunny(['#FFFFFF', '#C9B9A6'], 'happy', 'stand', HOPPY_SCARF).replace(' class="breathe"', '')}</g>`
  );
}
