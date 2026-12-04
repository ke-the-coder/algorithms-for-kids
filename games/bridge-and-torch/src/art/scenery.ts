/**
 * The night scene from the mock: the sky with its stars, the hills with
 * village lights, the gorge and its stream, the two banks, the pines, the
 * house with lit windows, the log bridge with its posts and rope rails, the
 * lantern's stones and the grass. Then the confetti for a win.
 *
 * Scenery bleeds far past the 1200-wide drawing so any window shape is filled.
 */
import type { Geometry } from '../ui/layout';
import { stonePos } from '../ui/layout';

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function stars(g: Geometry): string {
  const r = seeded(7);
  let s = '';
  for (let i = 0; i < 110; i += 1) {
    const x = Math.round(-1400 + r() * 4000);
    const y = Math.round(-900 + r() * (g.by - 170 + 900));
    const rr = (0.9 + r() * 2.1).toFixed(1);
    const d = (-r() * 3).toFixed(1);
    s += `<circle class="twinkle" cx="${x}" cy="${y}" r="${rr}" fill="${i % 5 ? '#FFFFFF' : '#FFE9A8'}" style="animation-delay:${d}s"/>`;
  }
  [[170, 58], [430, 140], [760, 36], [1150, 210], [60, 240], [640, 190]].forEach(([x, y], k) => {
    s += `<path class="twinkle" style="animation-delay:-${k}s" transform="translate(${x},${y})" d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="#FFF3C4"/>`;
  });
  return s;
}

const pine = (x: number, y: number, sc: number, c: string) =>
  `<path transform="translate(${x},${y}) scale(${sc})" d="M0-120-26-62h13L-34-18h21L-40 0h80L13-18h21L13-62h13Z" fill="${c}"/>`;

function house(x: number, y: number, sc: number): string {
  return (
    `<g transform="translate(${x},${y}) scale(${sc})">` +
    '<circle cx="0" cy="-70" r="160" fill="url(#gWin)" opacity=".5"/>' +
    '<rect x="34" y="-178" width="20" height="48" rx="4" fill="#7A4E44"/>' +
    '<g fill="#C9C6E8"><circle class="smoke" cx="44" cy="-188" r="9"/><circle class="smoke" style="animation-delay:-1.3s" cx="44" cy="-188" r="11"/><circle class="smoke" style="animation-delay:-2.6s" cx="44" cy="-188" r="8"/></g>' +
    '<path d="M-76 0V-92C-76-146 76-146 76-92V0Z" fill="#A86B52"/>' +
    '<path d="M-92-88C-96-180 96-180 92-88C64-104-64-104-92-88Z" fill="#6E4F86"/>' +
    '<path d="M-88-96C-60-112 60-112 88-96M-70-136C-40-152 40-152 70-136" fill="none" stroke="#866AA0" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="-46" cy="-62" r="17" fill="#FFD98A"/><circle cx="46" cy="-62" r="17" fill="#FFD98A"/>' +
    '<path d="M-46-79V-45M-63-62H-29M46-79V-45M29-62H63" stroke="#A86B52" stroke-width="4"/>' +
    '<path d="M-20 0V-50A20 20 0 0 1 20-50V0Z" fill="#5A3A2E"/><path d="M6 0V-60A20 20 0 0 1 20-50V0Z" fill="#FFD98A" opacity=".85"/>' +
    '<circle cx="-10" cy="-26" r="3" fill="#FFD24A"/><path d="M-32 4h64" stroke="#EC5A43" stroke-width="6" stroke-linecap="round"/>' +
    '</g>'
  );
}

function stone([x, y]: readonly [number, number]): string {
  return `<g transform="translate(${x},${y})"><ellipse cy="8" rx="36" ry="8" fill="#0B0D2A" opacity=".3"/><path d="M-33 6C-33-6-18-10 0-10S33-6 33 6C24 12-24 12-33 6Z" fill="#8790B4"/><path d="M-24-4C-14-8 10-9 22-5" stroke="#AAB2D0" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}

const tuft = (x: number, y: number) =>
  `<path transform="translate(${x},${y})" d="M-9 0q1-10-3-15M0 0v-18M9 0q-1-10 3-15" fill="none" stroke="#4F8E74" stroke-width="3.4" stroke-linecap="round"/>`;

/** Gradients the scene and the map share. */
export function sceneDefs(g: Geometry): string {
  const top = g.by - 28;
  return (
    '<defs>' +
    `<linearGradient id="gSky" gradientUnits="userSpaceOnUse" x1="0" y1="-700" x2="0" y2="${top}"><stop offset="0" stop-color="#11133A"/><stop offset=".62" stop-color="#232760"/><stop offset="1" stop-color="#3C3D80"/></linearGradient>` +
    `<linearGradient id="gBank" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${g.by + 250}"><stop offset="0" stop-color="#3F7563"/><stop offset="1" stop-color="#2A5249"/></linearGradient>` +
    `<linearGradient id="gGorge" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${g.by + 260}"><stop offset="0" stop-color="#262A5E"/><stop offset="1" stop-color="#171A3E"/></linearGradient>` +
    '<radialGradient id="gGlow"><stop offset="0" stop-color="#FFF6CF" stop-opacity=".62"/><stop offset=".3" stop-color="#FFD98A" stop-opacity=".34"/><stop offset=".6" stop-color="#FFC56A" stop-opacity=".14"/><stop offset="1" stop-color="#FFC56A" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="gWin"><stop offset="0" stop-color="#FFD98A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="gMoon"><stop offset="0" stop-color="#FFF6CF" stop-opacity=".45"/><stop offset="1" stop-color="#FFF6CF" stop-opacity="0"/></radialGradient>' +
    '</defs>'
  );
}

/** Everything behind the friends. */
export function background(g: Geometry): string {
  const { bx0: b0, bx1: b1, by } = g;
  const top = by - 28;
  let s = sceneDefs(g);
  s += `<rect x="-1400" y="-2000" width="4000" height="${2000 + top + 40}" fill="url(#gSky)"/>` + stars(g);
  // Far hills, with a few village windows.
  s += `<path d="M-1400 ${top + 30}V${top - 70}C-1100 ${top - 130} -800 ${top - 120} -560 ${top - 80}C-380 ${top - 140} -120 ${top - 150} 120 ${top - 90}C300 ${top - 130} 480 ${top - 130} 640 ${top - 85}C820 ${top - 140} 1040 ${top - 140} 1240 ${top - 90}C1500 ${top - 140} 1900 ${top - 130} 2600 ${top - 80}V${top + 30}Z" fill="#2A2F68"/>`;
  s += `<path d="M-1400 ${top + 30}V${top - 30}C-1000 ${top - 70} -600 ${top - 60} -300 ${top - 34}C-100 ${top - 64} 200 ${top - 70} 420 ${top - 36}C640 ${top - 66} 900 ${top - 70} 1120 ${top - 36}C1400 ${top - 70} 1900 ${top - 60} 2600 ${top - 30}V${top + 30}Z" fill="#232860"/>`;
  s +=
    '<g fill="#FFD98A" opacity=".8">' +
    [[-260, -64], [-232, -60], [170, -80], [520, -96], [548, -92], [760, -58], [1350, -70], [1380, -66]]
      .map(([x, y]) => `<rect x="${x}" y="${top + y}" width="7" height="6" rx="1.5"/>`)
      .join('') +
    '</g>';
  // The gorge and the stream far below.
  s += `<rect x="${b0 - 60}" y="${top - 4}" width="${b1 - b0 + 120}" height="900" fill="url(#gGorge)"/>`;
  s += `<path d="M${b0} ${by + 150}Q600 ${by + 128} ${b1} ${by + 150}V${by + 700}H${b0}Z" fill="#244F92"/>`;
  s += '<g fill="none" stroke="#7FA7E0" stroke-width="4" stroke-linecap="round">';
  [[560, by + 170, 1], [650, by + 190, 1.2], [600, by + 215, 1.4], [520, by + 236, 1.5], [690, by + 248, 1.5]].forEach(([x, y, sc], k) => {
    s += `<g transform="translate(${x},${y}) scale(${sc})"><path class="ripple" style="animation-delay:-${(k * 0.9).toFixed(1)}s" d="M-27 0q9-7 18 0t18 0 18 0"/></g>`;
  });
  s += '</g>';
  // The banks: flat on top, a cliff dropping into the gorge at each bridge head.
  const near = `M-1400 ${top}H${b0 - 34}Q${b0 + 6} ${top + 2} ${b0 + 12} ${by + 8}C${b0 + 24} ${by + 90} ${b0 + 44} ${by + 160} ${b0 + 74} ${by + 900}H-1400Z`;
  const far = `M2600 ${top}H${b1 + 34}Q${b1 - 6} ${top + 2} ${b1 - 12} ${by + 8}C${b1 - 24} ${by + 90} ${b1 - 44} ${by + 160} ${b1 - 74} ${by + 900}H2600Z`;
  s += `<path d="${near}" fill="url(#gBank)"/><path d="${far}" fill="url(#gBank)"/>`;
  s += `<path d="M${b0 + 12} ${by + 8}C${b0 + 24} ${by + 90} ${b0 + 44} ${by + 160} ${b0 + 74} ${by + 900}" fill="none" stroke="#24433E" stroke-width="16"/>`;
  s += `<path d="M${b1 - 12} ${by + 8}C${b1 - 24} ${by + 90} ${b1 - 44} ${by + 160} ${b1 - 74} ${by + 900}" fill="none" stroke="#24433E" stroke-width="16"/>`;
  s += `<path d="M-1400 ${top}H${b0 - 34}M${b1 + 34} ${top}H2600" stroke="#5C9A7E" stroke-width="6" stroke-linecap="round"/>`;
  // Trees behind the banks.
  [[-420, 1.2], [-300, 0.9], [-150, 1.1], [-30, 0.8], [60, 1], [150, 0.75]].forEach(([x, sc]) => (s += pine(x, top + 4, sc, '#1C3A46')));
  [[1300, 1.1], [1420, 0.9], [1560, 1.2], [1240, 0.7]].forEach(([x, sc]) => (s += pine(x, top + 4, sc, '#1C3A46')));
  [[-240, 0.7], [30, 0.6], [300, 0.55], [880, 0.5], [1350, 0.75]].forEach(([x, sc]) => (s += pine(x, top + 4, sc, '#24485A')));
  // Home.
  s += house(g.house[0], g.house[1], g.house[2]);
  // The bridge: posts and rope rails behind, then the log.
  s +=
    '<g stroke-linecap="round">' +
    `<path d="M${b0 - 6} ${by - 76}Q600 ${by - 34} ${b1 + 6} ${by - 76}" fill="none" stroke="#D9B77E" stroke-width="5"/>` +
    `<path d="M${b0 - 6} ${by - 48}Q600 ${by - 14} ${b1 + 6} ${by - 48}" fill="none" stroke="#C9A46A" stroke-width="4"/>` +
    `<rect x="${b0 - 12}" y="${by - 86}" width="12" height="96" rx="5" fill="#7A5236"/><rect x="${b1}" y="${by - 86}" width="12" height="96" rx="5" fill="#7A5236"/>` +
    '</g>';
  const L0 = b0 - 16;
  const L1 = b1 + 16;
  s += `<rect x="${L0}" y="${by - 1}" width="${L1 - L0}" height="24" rx="12" fill="#9C6440"/>`;
  s += `<path d="M${L0 + 10} ${by + 4}H${L1 - 10}" stroke="#C48A5A" stroke-width="4" stroke-linecap="round"/>`;
  s += '<g stroke="#7E4E30" stroke-width="3" stroke-linecap="round">';
  for (let x = L0 + 40; x < L1 - 30; x += 46) s += `<path d="M${x} ${by + 12}h${14 + (x % 3) * 6}"/>`;
  s += '</g>';
  s += `<ellipse cx="${L0}" cy="${by + 11}" rx="7" ry="12" fill="#E3B57A"/><ellipse cx="${L1}" cy="${by + 11}" rx="7" ry="12" fill="#E3B57A"/>`;
  s += `<ellipse cx="${L0}" cy="${by + 11}" rx="3" ry="6" fill="none" stroke="#B98343" stroke-width="1.6"/><ellipse cx="${L1}" cy="${by + 11}" rx="3" ry="6" fill="none" stroke="#B98343" stroke-width="1.6"/>`;
  // The stones the lantern rests on, and some grass.
  s += stone(stonePos(g, 'near')) + stone(stonePos(g, 'far'));
  [[30, by + 40], [300, by + 120], [-120, by + 90], [150, by + 150], [1170, by + 40], [900, by + 120], [1320, by + 90], [1050, by + 150], [420, by + 170], [780, by + 170]].forEach(
    ([x, y]) => (s += tuft(x, y)),
  );
  return s;
}

/** Confetti for a win: falling in a loop, or resting where it landed when motion is reduced. */
export function confetti(): string {
  const r = seeded(11);
  const cols = ['#FFD24A', '#FF8F3F', '#F7A8C4', '#A8E6CF', '#FFF3B0', '#BBA3F0', '#FFFDF5'];
  let s = '';
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round(-260 + r() * 1720);
    const rest = Math.round(60 + r() * 560);
    const dur = (3.6 + r() * 3.4).toFixed(2);
    const del = (-r() * 7).toFixed(2);
    const rot = Math.round(r() * 360);
    const c = cols[i % cols.length];
    const shape = i % 3 === 0 ? `<circle class="conf" r="7" cx="0" cy="0" fill="${c}"` : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}"`;
    s += `<g transform="translate(${x},-40)">${shape} style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${del}s"/></g>`;
  }
  return s;
}
