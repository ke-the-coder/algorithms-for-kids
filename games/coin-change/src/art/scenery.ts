/**
 * The shop, from the mock: sky and bunting, the striped awning, the back
 * wall, the wooden counter, the teal counter front with the painted sign,
 * the child's purse, the coin jars, and the effects (the overpay ring, the
 * hint pointer, confetti).
 *
 * Everything is drawn in the scene's 1200-wide space. The counter's back
 * edge is at y = 296. The scenery bleeds far past the edges so no window
 * shape shows bars.
 */
import { coin, INK, q } from './coins';

/** The awning's top edge: lower in the upright-phone layout, which puts a high shelf above it. */
export function backdrop(awningY: number, sign: readonly [number, number] | null): string {
  const ay = awningY;
  let s =
    `<defs><linearGradient id="cc-sky" gradientUnits="userSpaceOnUse" x1="0" y1="${ay - 700}" x2="0" y2="${ay}"><stop offset="0" stop-color="#A6DCF2"/><stop offset="1" stop-color="#E6F6F8"/></linearGradient>` +
    '<pattern id="cc-wall" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="#FFE6C4"/><rect width="22" height="56" fill="#FFDDB4"/><circle cx="39" cy="18" r="3" fill="#FFD1A1"/><circle cx="39" cy="46" r="3" fill="#FFD1A1"/></pattern>' +
    '<pattern id="cc-front" width="74" height="74" patternUnits="userSpaceOnUse"><rect width="74" height="74" fill="#5FB9B4"/><rect width="4" height="74" fill="#4FA6A1"/><rect x="4" width="3" height="74" fill="#79CBC6"/></pattern>' +
    '<linearGradient id="cc-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D49A"/><stop offset="1" stop-color="#E7B573"/></linearGradient>' +
    '<g id="cc-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g></defs>';
  // Sky, clouds and bunting above the awning (seen when the window has room above the scene).
  s += `<rect x="-1400" y="-2400" width="4000" height="${2400 + ay}" fill="url(#cc-sky)"/>`;
  const cloud = (x: number, y: number, k: number, delay: number) =>
    `<g transform="translate(${x},${y}) scale(${k})"><g class="cloud" style="animation-delay:${delay}s"><use href="#cc-cloud"/></g></g>`;
  s += `<g opacity=".95">${cloud(180, ay - 120, 0.8, 0)}${cloud(860, ay - 170, 1, -14)}${cloud(-260, ay - 90, 1, -7)}${cloud(1420, ay - 110, 0.9, -22)}${cloud(520, ay - 260, 0.7, -30)}</g>`;
  const flags = ['#FF8F3F', '#FFD24A', '#3DB37A', '#4474D9', '#F7A8C4', '#EC5A43'];
  const by = ay - 46;
  s += `<path d="M-1400 ${by}Q-700 ${by + 26} 0 ${by}T1400 ${by}T2800 ${by}" fill="none" stroke="#8A5A3A" stroke-width="2.5"/>`;
  for (let x = -1380, i = 0; x < 2600; x += 58, i += 1) {
    const yy = by + Math.sin(((x + 1400) / 1400) * Math.PI * 2) * -13 + 6;
    s += `<g transform="translate(${x},${q(yy - 4)})"><path class="flag" style="animation-delay:${-((i * 0.37) % 1.6).toFixed(2)}s" d="M0 0l22 0-11 26Z" fill="${flags[i % flags.length]}"/></g>`;
  }
  // The back wall.
  s += `<rect x="-1400" y="${ay - 14}" width="4000" height="${310 - ay + 14}" fill="url(#cc-wall)"/>`;
  // The awning: stripes with a scalloped edge.
  s += `<rect x="-1400" y="${ay - 22}" width="4000" height="16" fill="#B9472A"/>`;
  for (let x = -1408, i = 0; x < 2600; x += 64, i += 1) {
    s += `<path d="M${x} ${ay - 8}H${x + 64}V${ay + 50}A32 18 0 0 1 ${x} ${ay + 50}Z" fill="${i % 2 ? '#FFF8E6' : '#FF8F3F'}"/>`;
  }
  s += `<rect x="-1400" y="${ay + 56}" width="4000" height="26" fill="${INK}" opacity=".05"/>`;
  // Counter top, front edge and front panel.
  s += '<rect x="-1400" y="292" width="4000" height="94" fill="url(#cc-top)"/>';
  s += '<rect x="-1400" y="292" width="4000" height="6" fill="#FBE3B6"/>';
  s += '<rect x="-1400" y="382" width="4000" height="16" fill="#C98B4E"/><rect x="-1400" y="396" width="4000" height="5" fill="#A86F3A"/>';
  s += '<rect x="-1400" y="401" width="4000" height="1600" fill="url(#cc-front)"/>';
  s += '<path d="M-1400 401H2600" stroke="#FFF8E6" stroke-width="8"/>';
  for (let x = -1400; x < 2600; x += 48) s += `<circle cx="${x}" cy="420" r="5" fill="#FFF8E6" opacity=".55"/>`;
  // The shop's sign, painted on the front of the counter.
  if (sign) {
    s +=
      `<g transform="translate(${sign[0]},${sign[1]})"><circle r="66" fill="#FFF8E6" opacity=".92"/><circle r="66" fill="none" stroke="#FFD24A" stroke-width="7"/><circle r="56" fill="none" stroke="#FF8F3F" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round"/>` +
      '<use href="#cc-head-happy" x="-56" y="-52" width="112" height="88"/></g>';
  }
  return s;
}

/** The back shelf's plank and brackets. */
export function shelfPlank(x0: number, x1: number, y: number): string {
  return (
    `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="14" rx="4" fill="#C98B4E"/><rect x="${x0}" y="${y + 10}" width="${x1 - x0}" height="5" rx="2" fill="#A86F3A"/>` +
    `<path d="M${x0 + 30} ${y + 14}v16l20-16M${x1 - 30} ${y + 14}v16l-20-16" fill="#A86F3A" stroke="#A86F3A" stroke-width="5" stroke-linejoin="round"/>`
  );
}

/** The child's purse: an open pink kiss-lock purse. Origin = middle of its mouth; w = half its width. */
export function purseBack(w: number): string {
  return (
    `<path d="M${-w + 6},8C${-w + 20},-66 ${w - 20},-66 ${w - 6},8Z" fill="#C94F6C"/>` +
    `<path d="M${-w + 6},8C${-w + 20},-66 ${w - 20},-66 ${w - 6},8" fill="none" stroke="#E2A72E" stroke-width="10" stroke-linecap="round"/>` +
    '<circle cx="-12" cy="-48" r="10" fill="#F8CB4A" stroke="#C79215" stroke-width="2.5"/>'
  );
}

export function purseFront(w: number): string {
  let s = `<path d="M${-w},4C${-w - 6},70 ${-w + 30},126 ${-w + 80},130H${w - 80}C${w - 30},126 ${w + 6},70 ${w},4Z" fill="#F27D98"/>`;
  s += `<path d="M${-w + 16},70C${-w + 30},112 ${-w + 70},122 ${-w + 100},122H${w - 100}C${w - 70},122 ${w - 30},112 ${w - 16},70" fill="none" stroke="#D95F7C" stroke-width="8" stroke-linecap="round" opacity=".55"/>`;
  const dots: [number, number][] = [[-0.72, 40], [-0.4, 78], [-0.1, 46], [0.22, 92], [0.5, 50], [0.78, 84], [-0.62, 104], [0.04, 112]];
  for (const [fx, y] of dots) s += `<circle cx="${q(fx * w)}" cy="${y}" r="7" fill="#FFC2D0" opacity=".8"/>`;
  s += `<path d="M${-w - 2},6C${-w / 2},24 ${w / 2},24 ${w + 2},6" fill="none" stroke="#F4BF3A" stroke-width="11" stroke-linecap="round"/>`;
  s += '<g class="clasp"><circle cx="14" cy="21" r="10" fill="#F8CB4A" stroke="#C79215" stroke-width="2.5"/></g>';
  return s;
}

export const JAR_W = 62;
export const JAR_H = 86;

/** Where coins sit inside a jar, bottom row first. */
export function jarCoinSpots(count: number): [number, number][] {
  if (count <= 1) return [[0, -16]];
  if (count === 2) return [[-13, -16], [13, -16]];
  if (count === 3) return [[-13, -16], [13, -16], [0, -37]];
  const out: [number, number][] = [];
  for (let i = 0; i < count; i += 1) out.push([i % 2 ? 13 : -13, -16 - Math.floor(i / 2) * 21]);
  return out;
}

export interface JarOptions {
  /** The dashed "?" jar, still being worked out. */
  readonly target?: boolean;
  /** Empty and waiting for a later item (no lid, faint). */
  readonly later?: boolean;
  /** The label's colour (the map's price jar is orange). */
  readonly label?: string;
  /** Leave the lid off (it drops on when the jar is filled). */
  readonly noLid?: boolean;
}

/**
 * A coin jar: glass, a paper label with its number, its coins, and an orange
 * lid. Origin = bottom centre. The lid and label are their own groups so they
 * can be animated.
 */
export function jarArt(n: number, coins: readonly number[], o: JarOptions = {}): string {
  const w = JAR_W;
  const h = JAR_H;
  const empty = o.target || o.later;
  let s = `<ellipse cx="0" cy="2" rx="${w / 2 + 4}" ry="5" fill="${INK}" opacity=".14"/>`;
  s += `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="15" fill="${empty ? '#FFFFFF' : '#E3F3F8'}" fill-opacity="${empty ? '.55' : '.9'}" stroke="${o.target ? '#7C67D0' : '#9CC6D4'}" stroke-width="3"${empty ? ' stroke-dasharray="7 6"' : ''}/>`;
  s += '<g class="jcoins">';
  jarCoinSpots(coins.length).forEach(([x, y], i) => {
    if (i < coins.length) s += `<g transform="translate(${x},${y})">${coin(coins[i], 10)}</g>`;
  });
  s += '</g>';
  if (o.target) s += '<text class="jq" y="-24" text-anchor="middle" font-size="30" fill="#7C67D0">?</text>';
  s += `<path d="M${-w / 2 + 8},${-h + 28}V-12" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
  s += `<g class="jlabel"><rect x="-21" y="${-h + 6}" width="42" height="24" rx="6" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="2"/>`;
  s += `<text y="${-h + 25}" text-anchor="middle" font-size="${n > 9 ? 17 : 19}" fill="${o.label ?? INK}">${n}</text></g>`;
  if (!empty && !o.noLid) s += jarLid();
  return s;
}

export function jarLid(): string {
  return `<g class="jlid"><rect x="${-JAR_W / 2 + 5}" y="${-JAR_H - 13}" width="${JAR_W - 10}" height="16" rx="6" fill="#FF8F3F"/><rect x="${-JAR_W / 2 + 5}" y="${-JAR_H - 13}" width="${JAR_W - 10}" height="6" rx="3" fill="#FFB27A"/></g>`;
}

/** The little lavender tag over a poured jar's coins on the mat. Origin = middle of the group's top. */
export function jarTag(n: number, width: number): string {
  return (
    `<path d="M${q(-width / 2 + 10)} 4V0H${q(width / 2 - 10)}V4" fill="none" stroke="#7C67D0" stroke-width="3" stroke-linecap="round"/>` +
    '<rect x="-22" y="-12" width="44" height="22" rx="11" fill="#F1ECFF" stroke="#7C67D0" stroke-width="2.5"/><path d="M-13-6h9v12h-9Z" fill="#E3F3F8" stroke="#7C67D0" stroke-width="1.8"/>' +
    `<text x="7" y="5" text-anchor="middle" font-size="14" fill="#5B47AE">${n}</text>`
  );
}

/** The hint's bouncing pointer. Origin = its tip. */
export const pointerArt = `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;

/** The wobbling "!" by an overpay. */
export const bangArt =
  '<g class="bang"><circle r="24" fill="#EC5A43" stroke="#fff" stroke-width="5"/><rect x="-4.5" y="-14" width="9" height="17" rx="4.5" fill="#fff"/><circle cy="10.5" r="4.8" fill="#fff"/></g>';

/** The elephant's pencil, writing a jar label. Origin = its tip. */
export const pencilArt =
  `<g transform="rotate(-35)"><rect x="-5" y="-52" width="10" height="40" rx="2" fill="#FFD24A"/><rect x="-5" y="-52" width="10" height="8" rx="2" fill="#F7A8C4"/><path d="M-5-12 0 0 5-12Z" fill="#F3D9A8"/><path d="M-1.7-4 0 0 1.7-4Z" fill="${INK}"/></g>`;

/** Confetti for a win: a fixed pattern, so it looks the same every time. */
export function confetti(): string {
  let seed = 11;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4474D9', '#F7A8C4', '#FFFDF5'];
  let s = '';
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round(-260 + r() * 1720);
    const rest = Math.round(60 + r() * 560);
    const dur = (3.6 + r() * 3.4).toFixed(2);
    const delay = (-r() * 7).toFixed(2);
    const rot = Math.round(r() * 360);
    const c = colours[i % colours.length];
    const style = `style="--rest:${rest}px;--rot:${rot}deg;animation-duration:${dur}s;animation-delay:${delay}s"`;
    const shape =
      i % 3 === 0
        ? `<circle class="conf" r="7" fill="${c}" ${style}/>`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${c}" ${style}/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}
