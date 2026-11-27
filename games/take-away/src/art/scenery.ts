/**
 * The two backdrops, from the mock: 1024×768 for tablets and laptops (and
 * phones held sideways, cropped), 390×844 for phones held upright.
 *
 * Both are drawn well past the edges of their box (the SVG lets them
 * overflow), so a window wider or taller than the scene shows more sky and
 * grass instead of bars.
 */
import { acornParts } from './items';

const FAR = 2400;

const svg = (w: number, h: number, body: string) =>
  `<svg class="scenery" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" overflow="visible" aria-hidden="true" focusable="false">${body}</svg>`;

function tufts(points: number[][]): string {
  const d = points.map(([x, y]) => `M${x} ${y} q3 -12 6 0 q3 -14 6 0 q3 -11 6 0 `).join('');
  return `<path d="${d}" fill="none" stroke="#6DB84C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function flower(x: number, y: number): string {
  return `<g><circle cx="${x - 5}" cy="${y}" r="4.5" fill="#FFFFFF"/><circle cx="${x + 5}" cy="${y}" r="4.5" fill="#FFFFFF"/><circle cx="${x}" cy="${y - 5}" r="4.5" fill="#FFFFFF"/><circle cx="${x}" cy="${y + 5}" r="4.5" fill="#FFFFFF"/><circle cx="${x}" cy="${y}" r="3.5" fill="#FFC83D"/></g>`;
}

function cloud(x: number, y: number, scale: number, drift: string): string {
  return `<g class="cloud ${drift}"><g transform="translate(${x} ${y}) scale(${scale})" fill="#FFFFFF"><ellipse cx="0" cy="12" rx="56" ry="16"/><ellipse cx="-20" cy="1" rx="26" ry="18"/><ellipse cx="18" cy="-6" rx="30" ry="21"/></g></g>`;
}

export function landScenery(): string {
  const hanging = [[96, 196], [196, 206], [240, 150], [70, 128]]
    .map(([x, y]) => `<g transform="translate(${x} ${y}) scale(0.16)">${acornParts(false)}</g>`)
    .join('');
  const flowers = [[372, 470], [650, 404], [990, 560], [200, 720], [760, 744], [-120, 520], [1150, 650]]
    .map(([x, y]) => flower(x, y))
    .join('');
  return svg(
    1024,
    768,
    `<rect x="${-FAR}" y="${-FAR}" width="${1024 + 2 * FAR}" height="${768 + 2 * FAR}" fill="#C9ECF8"/>
<circle class="sun-glow" cx="580" cy="166" r="70" fill="#FFF3C2" opacity="0.7"/><circle cx="580" cy="166" r="44" fill="#FFD96A"/>
${cloud(400, 166, 1, 'drift-a')}${cloud(790, 118, 0.9, 'drift-b')}${cloud(958, 207, 0.7, 'drift-a')}
<path d="M${-FAR} 262 L0 270 C110 214 240 210 350 254 C460 206 590 200 700 250 C810 208 930 212 1024 252 L${1024 + FAR} 250 V350 H${-FAR} Z" fill="#B7E3BE"/>
<path d="M${-FAR} 300 L0 306 C150 262 310 270 440 302 C570 262 790 258 1024 298 L${1024 + FAR} 296 V370 H${-FAR} Z" fill="#9AD9A4"/>
<rect x="676" y="276" width="7" height="30" fill="#9A6B3F"/><circle cx="679.5" cy="266" r="20" fill="#5DB572"/><circle cx="673" cy="259" r="8" fill="#74C485"/>
<rect x="896" y="282" width="6" height="26" fill="#9A6B3F"/><circle cx="899" cy="274" r="15" fill="#5DB572"/>
<path d="M118 336 C132 300 134 250 126 196 L172 196 C164 250 168 300 186 336 Z" fill="#9A6B3F"/>
<path d="M134 236 C120 226 104 224 90 228" fill="none" stroke="#9A6B3F" stroke-width="10" stroke-linecap="round"/>
<ellipse cx="152" cy="262" rx="8" ry="11" fill="#6B4A32"/>
<g class="leaves"><g fill="#5DB572"><circle cx="150" cy="150" r="88"/><circle cx="74" cy="188" r="54"/><circle cx="232" cy="186" r="56"/><circle cx="94" cy="104" r="60"/><circle cx="212" cy="98" r="64"/><circle cx="150" cy="58" r="62"/><circle cx="270" cy="128" r="40"/></g>
<g fill="#74C485"><circle cx="116" cy="84" r="26"/><circle cx="196" cy="68" r="22"/><circle cx="88" cy="166" r="18"/><circle cx="214" cy="150" r="20"/><circle cx="268" cy="118" r="14"/></g>
${hanging}</g>
<path d="M${-FAR} 330 L0 330 C180 310 380 312 512 316 C660 310 860 308 1024 326 L${1024 + FAR} 326 V${768 + FAR} H${-FAR} Z" fill="#8FD46A"/>
<ellipse cx="560" cy="652" rx="470" ry="72" fill="#84CB5F"/>
<path d="M${-FAR} 712 L0 718 C220 706 420 716 620 710 C820 704 930 712 1024 706 L${1024 + FAR} 706 V${768 + FAR} H${-FAR} Z" fill="#7DC25A"/>
${tufts([[300, 420], [470, 380], [720, 400], [960, 470], [40, 640], [620, 730], [880, 720], [380, 740], [-90, 450], [1110, 420]])}
${flowers}
<rect x="990" y="686" width="10" height="18" rx="4" fill="#FBE9D0"/><path d="M978 690 Q995 664 1012 690 Z" fill="#E2574C"/><circle cx="990" cy="681" r="3" fill="#FFFFFF"/><circle cx="1000" cy="676" r="2.5" fill="#FFFFFF"/>`,
  );
}

export function portScenery(): string {
  return svg(
    390,
    844,
    `<rect x="${-FAR}" y="${-FAR}" width="${390 + 2 * FAR}" height="${844 + 2 * FAR}" fill="#C9ECF8"/>
<circle class="sun-glow" cx="76" cy="176" r="44" fill="#FFF3C2" opacity="0.7"/><circle cx="76" cy="176" r="28" fill="#FFD96A"/>
${cloud(180, 146, 0.72, 'drift-a')}
<path d="M${-FAR} 238 L0 238 C70 204 150 202 220 228 C280 204 350 206 390 224 L${390 + FAR} 224 V310 H${-FAR} Z" fill="#B7E3BE"/>
<path d="M${-FAR} 262 L0 262 C100 238 200 244 270 262 C320 250 360 252 390 258 L${390 + FAR} 258 V320 H${-FAR} Z" fill="#9AD9A4"/>
<rect x="46" y="234" width="7" height="30" fill="#9A6B3F"/><circle cx="49.5" cy="224" r="22" fill="#5DB572"/><circle cx="43" cy="217" r="9" fill="#74C485"/>
<path d="M${-FAR} 270 L0 270 C120 262 260 264 390 270 L${390 + FAR} 270 V${844 + FAR} H${-FAR} Z" fill="#8FD46A"/>
<ellipse cx="195" cy="530" rx="210" ry="150" fill="#84CB5F"/>
<path d="M${-FAR} 760 L0 760 C120 752 260 758 390 750 L${390 + FAR} 750 V${844 + FAR} H${-FAR} Z" fill="#7DC25A"/>
${tufts([[40, 330], [330, 360], [26, 600], [350, 560], [180, 740], [-60, 420], [420, 640]])}
${flower(360, 318)}${flower(22, 700)}`,
  );
}
