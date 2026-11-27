/**
 * The two backdrops and the boat, as inline SVG.
 *
 * Both backdrops are drawn well past the edges of their design box (the SVG
 * lets them overflow), so a window that is wider or taller than the scene
 * shows more sky, grass and water instead of bars.
 */
import type { SceneLayout } from '../ui/layouts';

const GRASS = '#8FD46A';
const PATCH = '#7DC75C';
const TUFT = '#6FBF4E';
const SAND = '#F0DCA4';
const WATER = '#58B7E8';
const WATER_LIGHT = '#6BC3EE';
const RIPPLE = '#A6E0F8';
const WOOD = '#9A6B3F';

/** The soft patch under each passenger's own spot, so an empty spot still reads as a place. */
function patches(layout: SceneLayout): string {
  const marks: string[] = [];
  for (const bank of ['left', 'right'] as const) {
    for (const spot of Object.values(layout.spots[bank])) {
      const cx = spot.x + spot.size / 2;
      const cy = spot.y + spot.size * 0.935;
      marks.push(
        `<ellipse cx="${cx}" cy="${cy}" rx="${(spot.size * 0.44).toFixed(1)}" ry="${(spot.size * 0.1).toFixed(1)}"/>`,
      );
    }
  }
  return `<g fill="${PATCH}">${marks.join('')}</g>`;
}

function tuft(x: number, y: number): string {
  return `<path d="M${x} ${y} l-5 -12 M${x + 2} ${y} l1 -15 M${x + 4} ${y} l6 -11"/>`;
}

function flower(x: number, y: number, r = 5): string {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF"/><circle cx="${x}" cy="${y}" r="${(r * 0.44).toFixed(1)}" fill="#FFD96A"/>`;
}

function wave(x: number, y: number): string {
  return `<path d="M${x} ${y} q9 -7 18 0 t18 0"/>`;
}

function glint(x: number, y: number): string {
  return `<path d="M${x} ${y} q7 -5 14 0"/>`;
}

function tree(x: number, y: number, r: number): string {
  const trunk = Math.round(r * 0.3);
  return `<rect x="${x - trunk / 2}" y="${y}" width="${trunk}" height="${Math.round(r * 1.4)}" fill="${WOOD}"/>
<circle cx="${x}" cy="${y - r * 0.5}" r="${r}" fill="#5DB572"/>
<circle cx="${x - r * 0.32}" cy="${y - r * 0.82}" r="${(r * 0.4).toFixed(1)}" fill="#74C485"/>`;
}

function cloud(x: number, y: number, scale: number, className: string): string {
  return `<g class="cloud ${className}"><g transform="translate(${x} ${y}) scale(${scale})" fill="#FFFFFF">
<ellipse cx="0" cy="20" rx="60" ry="18"/><ellipse cx="-22" cy="8" rx="28" ry="20"/><ellipse cx="20" cy="0" rx="34" ry="24"/>
</g></g>`;
}

function flag(x: number, top: number, height: number, scale: number): string {
  const s = scale;
  return `<g class="flag">
<ellipse cx="${x}" cy="${top + height}" rx="${13 * s}" ry="${4 * s}" fill="#22324A" opacity="0.15"/>
<rect x="${x - 3 * s}" y="${top}" width="${6 * s}" height="${height}" rx="${3 * s}" fill="${WOOD}"/>
<circle cx="${x}" cy="${top - 2 * s}" r="${6 * s}" fill="#FFD96A"/>
<g class="flag-cloth" style="transform-origin: ${x}px ${top + 22 * s}px">
<path d="M${x + 3 * s} ${top + 6 * s} L${x + 46 * s} ${top + 21 * s} L${x + 3 * s} ${top + 38 * s} Z" fill="#F0705A"/>
<path transform="translate(${x + 17 * s} ${top + 21.500 * s}) scale(${s})" d="M0 -7.500 L2 -2.250 L7.610 -1.970 L3.230 1.550 L4.700 6.970 L0 3.900 L-4.700 6.970 L-3.230 1.550 L-7.610 -1.970 L-2 -2.250 Z" fill="#FFF8E6"/>
</g>
</g>`;
}

/** The wide scene: banks left and right, the river running away between them. */
export function landScenery(layout: SceneLayout): string {
  return `<svg class="scenery" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" overflow="visible" aria-hidden="true" focusable="false">
<circle class="sun-glow" cx="770" cy="176" r="72" fill="#FFF3C2" opacity="0.7"/>
<circle cx="770" cy="176" r="46" fill="#FFD96A"/>
${cloud(150, 150, 1, 'cloud-a')}
${cloud(470, 134, 0.86, 'cloud-b')}
${cloud(950, 118, 0.76, 'cloud-c')}
${cloud(-330, 140, 0.9, 'cloud-b')}
${cloud(1390, 156, 0.95, 'cloud-a')}
<path d="M-1040 252 C-950 196 -830 194 -710 250 C-610 200 -480 190 -360 246 C-250 200 -110 204 0 262 C90 200 210 194 330 250 C430 200 560 190 680 246 C790 200 930 204 1024 248 C1114 196 1234 194 1354 250 C1454 200 1584 190 1704 246 C1814 200 1954 204 2064 248 V360 H-1040 Z" fill="#B7E3BE"/>
<path d="M-1024 296 C-880 250 -720 262 -590 300 C-460 256 -240 252 0 304 C140 252 300 262 430 300 C560 256 780 252 1024 296 C1164 250 1324 262 1454 300 C1584 256 1804 252 2048 296 V380 H-1024 Z" fill="#9AD9A4"/>
${tree(70, 274, 25)}${tree(239.500, 264, 19)}${tree(599.500, 264, 20)}${tree(719, 260, 15)}
${tree(-150, 270, 22)}${tree(-420, 266, 18)}${tree(-640, 276, 24)}${tree(1150, 268, 21)}${tree(1330, 272, 17)}${tree(1600, 266, 23)}
<path d="M-1100 318 C-700 302 -300 330 0 322 C180 302 380 304 512 308 C660 302 860 300 1024 318 C1300 334 1800 302 2124 318 V2000 H-1100 Z" fill="${GRASS}"/>
<g class="house">
<rect x="872" y="268" width="92" height="60" fill="#E2574C"/>
<path d="M862 272 L918 230 L974 272 Z" fill="#B8433A"/>
<circle cx="918" cy="258" r="7" fill="#FBE9D0"/>
<rect x="904" y="292" width="28" height="36" rx="3" fill="#FBE9D0"/>
<path d="M904 292 L932 328 M932 292 L904 328" fill="none" stroke="#E2574C" stroke-width="3"/>
</g>
<path d="M346 308 C340 430 304 600 262 768 L-21 1900 H1045 L762 768 C720 600 684 430 678 308 Z" fill="${SAND}"/>
<path d="M362 308 C356 430 322 600 280 768 L-3 1900 H1027 L744 768 C702 600 668 430 662 308 Z" fill="${WATER}"/>
<path d="M470 308 C468 430 452 600 436 768 L328 1900 H696 L588 768 C572 600 556 430 554 308 Z" fill="${WATER_LIGHT}" opacity="0.7"/>
<g class="waves waves-a" fill="none" stroke="${RIPPLE}" stroke-width="5" stroke-linecap="round">
${wave(410, 372)}${wave(486, 428)}${wave(600, 470)}${wave(452, 548)}${wave(350, 566)}${wave(508, 724)}${wave(420, 840)}${wave(640, 930)}
</g>
<g class="waves waves-b" fill="none" stroke="${RIPPLE}" stroke-width="5" stroke-linecap="round">
${wave(566, 356)}${wave(392, 478)}${wave(640, 566)}${wave(372, 738)}${wave(650, 742)}${wave(300, 880)}${wave(520, 990)}
</g>
<g class="waves waves-c" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.75">
${glint(520, 388)}${glint(430, 440)}${glint(574, 520)}${glint(412, 610)}${glint(560, 800)}
</g>
<ellipse cx="326" cy="524" rx="10" ry="6" fill="#B9C4CC"/>
<ellipse cx="698" cy="524" rx="10" ry="6" fill="#B9C4CC"/>
<ellipse cx="342" cy="388" rx="8" ry="5" fill="#B9C4CC"/>
<g class="reeds" fill="none" stroke="#5DA24A" stroke-width="3" stroke-linecap="round">
<path d="M350 440 l-3 -36 M360 446 l2 -30"/>
<path d="M674 440 l3 -36 M664 446 l-2 -30"/>
</g>
<rect x="343.500" y="392" width="7" height="16" rx="3.5" fill="#8A5A33"/>
<rect x="358.500" y="404" width="7" height="15" rx="3.5" fill="#8A5A33"/>
<rect x="673.500" y="392" width="7" height="16" rx="3.5" fill="#8A5A33"/>
<rect x="658.500" y="404" width="7" height="15" rx="3.5" fill="#8A5A33"/>
${patches(layout)}
<rect x="272" y="572" width="14" height="36" rx="5" fill="${WOOD}"/>
<ellipse cx="279" cy="574" rx="7" ry="3.5" fill="#C08A55"/>
<rect x="738" y="572" width="14" height="36" rx="5" fill="${WOOD}"/>
<ellipse cx="745" cy="574" rx="7" ry="3.5" fill="#C08A55"/>
<g fill="none" stroke="${TUFT}" stroke-width="3" stroke-linecap="round">
${tuft(36, 696)}${tuft(238, 716)}${tuft(286, 372)}${tuft(30, 520)}${tuft(986, 700)}${tuft(782, 718)}${tuft(736, 372)}${tuft(996, 524)}
${tuft(-140, 470)}${tuft(-320, 640)}${tuft(-560, 420)}${tuft(-90, 730)}${tuft(1150, 480)}${tuft(1360, 650)}${tuft(1580, 430)}${tuft(1110, 740)}
${tuft(120, 900)}${tuft(-200, 1000)}${tuft(900, 880)}${tuft(1250, 980)}
</g>
${flower(58, 734)}${flower(252, 668)}${flower(968, 742)}${flower(772, 672)}${flower(22, 610)}${flower(1002, 612)}
${flower(-220, 560)}${flower(-460, 720)}${flower(1230, 590)}${flower(1470, 740)}${flower(60, 950)}${flower(980, 930)}
${flag(764, 496, 110, 1)}
</svg>`;
}

/**
 * A band of the sideways river with gently waving edges, drawn as one shape
 * that runs well past both sides of the scene (so wide windows show more
 * river, and there are no seams).
 */
function riverBand(top: number, bottom: number, wave: number, fill: string, opacity = 1): string {
  const tile = 390;
  const first = -3;
  const last = 4;
  let d = `M${first * tile} ${top}`;
  for (let n = first; n < last; n += 1) {
    const x = n * tile;
    d += ` C${x + 65} ${top - wave} ${x + 130} ${top + wave} ${x + 195} ${top} C${x + 260} ${top - wave} ${x + 325} ${top + wave} ${x + tile} ${top}`;
  }
  d += ` V${bottom}`;
  for (let n = last - 1; n >= first; n -= 1) {
    const x = n * tile;
    d += ` C${x + 325} ${bottom + wave} ${x + 260} ${bottom - wave} ${x + 195} ${bottom} C${x + 130} ${bottom + wave} ${x + 65} ${bottom - wave} ${x} ${bottom}`;
  }
  return `<path d="${d} Z" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}

/** The tall scene: start bank at the bottom, far bank at the top, river across the middle. */
export function portScenery(layout: SceneLayout): string {
  const river =
    riverBand(354, 580, 8, SAND) + riverBand(368, 566, 8, WATER) + riverBand(430, 504, 6, WATER_LIGHT, 0.7);
  return `<svg class="scenery" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" overflow="visible" aria-hidden="true" focusable="false">
<circle class="sun-glow" cx="70" cy="128" r="46" fill="#FFF3C2" opacity="0.7"/>
<circle cx="70" cy="128" r="30" fill="#FFD96A"/>
${cloud(236, 96, 0.66, 'cloud-a')}
${cloud(-190, 80, 0.7, 'cloud-b')}
${cloud(600, 110, 0.7, 'cloud-c')}
<path d="M-780 152 C-720 122 -650 122 -590 154 C-520 120 -450 122 -390 152 C-330 124 -260 122 -200 154 C-130 120 -60 122 0 162 C60 120 130 122 200 154 C260 124 330 122 390 152 C450 122 520 122 580 154 C650 120 720 122 780 152 C840 124 910 122 970 154 C1040 120 1110 122 1170 152 V240 H-780 Z" fill="#B7E3BE"/>
${tree(45, 178, 17)}${tree(-120, 176, 15)}${tree(-300, 180, 18)}${tree(520, 178, 16)}${tree(700, 176, 18)}
<path d="M-1200 192 H0 C100 174 290 174 390 192 H1600 V2000 H-1200 Z" fill="${GRASS}"/>
<g class="house">
<rect x="300" y="166" width="56" height="38" fill="#E2574C"/>
<path d="M294 169 L328 144 L362 169 Z" fill="#B8433A"/>
<rect x="319" y="182" width="18" height="22" rx="2" fill="#FBE9D0"/>
</g>
${river}
<g class="waves waves-a" fill="none" stroke="${RIPPLE}" stroke-width="5" stroke-linecap="round">
${wave(24, 396)}${wave(150, 392)}${wave(330, 536)}${wave(-170, 400)}${wave(470, 398)}${wave(-90, 530)}
</g>
<g class="waves waves-b" fill="none" stroke="${RIPPLE}" stroke-width="5" stroke-linecap="round">
${wave(300, 404)}${wave(30, 520)}${wave(-260, 520)}${wave(560, 530)}${wave(430, 470)}
</g>
<g class="waves waves-c" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.75">
${glint(90, 452)}${glint(240, 420)}${glint(330, 470)}${glint(-120, 460)}${glint(500, 440)}
</g>
${patches(layout)}
<g fill="none" stroke="${TUFT}" stroke-width="3" stroke-linecap="round">
${tuft(22, 240)}${tuft(352, 246)}${tuft(24, 730)}${tuft(350, 720)}${tuft(-90, 300)}${tuft(-240, 700)}${tuft(470, 290)}${tuft(600, 710)}${tuft(120, 900)}${tuft(300, 980)}
</g>
${flower(136, 226, 4.5)}${flower(262, 724, 4.5)}${flower(130, 736, 4.5)}${flower(-150, 640, 4.5)}${flower(520, 660, 4.5)}${flower(-60, 250, 4.5)}${flower(60, 930, 4.5)}
${flag(200, 192, 54, 0.78)}
</svg>`;
}

/** The front of the hull. Whoever is aboard is drawn behind it, so they look seated. */
export function hullSvg(): string {
  return `<svg class="hull-art" viewBox="0 0 300 120" aria-hidden="true" focusable="false">
<ellipse class="hull-water" cx="150" cy="108" rx="142" ry="10" fill="${RIPPLE}" opacity="0.9"/>
<path d="M12 30 H288 C280 76 250 106 206 106 H94 C50 106 20 76 12 30 Z" fill="#C97B3F"/>
<path d="M24 58 C62 64 238 64 276 58" fill="none" stroke="#A8602C" stroke-width="4" stroke-linecap="round"/>
<path d="M44 83 C82 89 218 89 256 83" fill="none" stroke="#A8602C" stroke-width="4" stroke-linecap="round"/>
<rect x="4" y="20" width="292" height="18" rx="9" fill="#E5A261"/>
<path class="hull-ripples" d="M28 112 q12 -7 24 0 M138 115 q12 -7 24 0 M246 112 q12 -7 24 0" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.9"/>
</svg>`;
}

/** Foam trailing behind the boat while it moves. */
export function wakeSvg(): string {
  return `<svg class="wake-art" viewBox="0 0 120 60" aria-hidden="true" focusable="false">
<g fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.9">
<path d="M112 14 q-14 -9 -28 0 t-28 0"/>
<path d="M100 32 q-14 -9 -28 0 t-28 0 t-28 0"/>
<path d="M112 50 q-14 -9 -28 0 t-28 0"/>
</g>
</svg>`;
}
