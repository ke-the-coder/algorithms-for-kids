/**
 * The pond: a slab of ice inside a soft snowy bank, cut into square tiles with
 * highlights and a few cracks; rocks; the water, as a hole in the ice or open
 * water along the bottom edge; the bucket of fish; the igloo by the start; and
 * the seagull's post on the bank.
 *
 * The pond keeps the same footprint in the scene whatever its size (600 × 336,
 * from (120, 190)); the tiles shrink to fit, and everything on them scales with
 * the tiles: `scale` is 1 for a 5 × 4 pond's 120-wide tiles.
 */
import type { Level } from '../logic/levels';
import { cellOf, type Square } from '../logic/rules';
import { INK, bucket, holeArt, q, rock, starPath } from './props';
import { igloo } from './scenery';

export const POND_X = 120;
export const POND_Y = 190;
export const POND_W = 600;
export const POND_H = 336;
/** The right edge of the snowy bank: the side column starts just past it. */
export const BANK_RIGHT = 790;
/** Where wet chicks stand and shiver, on the bank below the pond. */
export const BANK_Y = 576;

export interface Geometry {
  readonly cols: number;
  readonly rows: number;
  readonly tw: number;
  readonly th: number;
  /** Art scale: 1 on a 5 × 4 pond. */
  readonly scale: number;
  /** Ice rows: all of them with a hole, all but the last with open water. */
  readonly iceRows: number;
}

export function geometry(level: Level): Geometry {
  const { cols, rows } = level.pond;
  const tw = POND_W / cols;
  return { cols, rows, tw, th: POND_H / rows, scale: tw / 120, iceRows: level.water === 'open' ? rows - 1 : rows };
}

/** The middle of a square. */
export function centre(g: Geometry, sq: Square): [number, number] {
  return [POND_X + sq[0] * g.tw + g.tw / 2, POND_Y + sq[1] * g.th + g.th / 2];
}

/** The top-left corner of a square. */
export function corner(g: Geometry, sq: Square): [number, number] {
  return [POND_X + sq[0] * g.tw, POND_Y + sq[1] * g.th];
}

const BANK =
  'M96,168C150,146 300,154 420,150C560,144 690,152 750,170C780,206 774,300 772,384C770,470 780,540 752,568C640,588 480,582 380,584C260,586 150,588 96,568C70,540 74,440 76,360C78,270 68,200 96,168Z';

/** The bank, the ice, the tiles and the water: drawn once per level. */
export function pondArt(level: Level): string {
  const g = geometry(level);
  const thin = level.ice.aim < 8;
  const bottom = POND_Y + g.rows * g.th;
  let s = `<path d="${BANK}" fill="#FFFFFF" stroke="#D3E3F1" stroke-width="3"/>`;
  if (level.water === 'open') {
    // One stretch of open water along the bottom edge, with a ragged ice edge above it.
    const top = POND_Y + g.iceRows * g.th;
    s += `<path d="M104,${top - 6}H736V${bottom + 2}Q736,${bottom + 22} 716,${bottom + 22}H124Q104,${bottom + 22} 104,${bottom + 2}Z" fill="url(#gOpen)"/>`;
    s += `<g class="rip" fill="none" stroke="#7FC3E6" stroke-width="2.6" stroke-linecap="round"><path d="M160,${top + 58}q10,-6 20,0"/><path d="M300,${top + 78}q10,-6 20,0"/><path d="M430,${top + 52}q10,-6 20,0"/><path d="M560,${top + 74}q10,-6 20,0"/><path d="M660,${top + 56}q10,-6 20,0"/></g>`;
    s += `<g class="bob"><path d="M196,${top + 34}l12,-3 7,5 -10,5Z M512,${top + 28}l10,-3 6,4 -9,4Z" fill="#E6F6FD" stroke="#A9D6EA" stroke-width="1.5"/></g>`;
    s += `<rect x="108" y="178" width="624" height="${top - 178 + 2}" rx="22" fill="url(#${thin ? 'gThin' : 'gIce'})"/>`;
    let edge = `M108,${top - 12}`;
    for (let x = 108; x <= 732; x += 24) edge += `L${x},${top + 2 + ((x / 24) % 2 ? 7 : 0)}`;
    s += `<path d="${edge}L732,${top - 12}Z" fill="#79B7D8"/>`;
  } else {
    s += `<path d="M108,${bottom + 22}Q420,${bottom + 44} 732,${bottom + 22}L732,${bottom + 34}Q420,${bottom + 56} 108,${bottom + 34}Z" fill="#E1EDF7"/>`;
    s += `<rect x="108" y="178" width="624" height="${bottom - 178 + 14}" rx="22" fill="url(#${thin ? 'gThin' : 'gIce'})"/>`;
    s += `<path d="M108,${bottom - 6}L732,${bottom - 6} 732,${bottom + 12}Q732,${bottom + 30} 712,${bottom + 30}L128,${bottom + 30}Q108,${bottom + 30} 108,${bottom + 12}Z" fill="#79B7D8"/>`;
    s += `<path d="M140,${bottom + 30}v8M260,${bottom + 30}v12M400,${bottom + 30}v7M530,${bottom + 30}v10M660,${bottom + 30}v8" stroke="#BFE3F5" stroke-width="5" stroke-linecap="round"/>`;
  }
  const r = Math.min(13, 12 * g.scale);
  for (let row = 0; row < g.iceRows; row += 1) {
    for (let col = 0; col < g.cols; col += 1) {
      const [x, y] = corner(g, [col, row]);
      const odd = (col + row) % 2;
      const k = g.scale;
      s += `<rect x="${q(x + 4)}" y="${q(y + 4)}" width="${q(g.tw - 8)}" height="${q(g.th - 8)}" rx="${q(r)}" fill="url(#${thin ? 'gTileThin' : 'gTile'})" stroke="${thin ? '#86C2E2' : '#9FD0E8'}" stroke-width="2"/>`;
      s += `<path d="M${q(x + (odd ? 18 : 70) * k)},${q(y + g.th - 18 * k)}l${q((odd ? 22 : 18) * k)},-${q((odd ? 22 : 18) * k)}M${q(x + (odd ? 30 : 82) * k)},${q(y + g.th - 13 * k)}l${q(11 * k)},-${q(11 * k)}" stroke="#fff" stroke-width="${q(4.5 * k)}" stroke-linecap="round" opacity=".7"/>`;
      if ((col * 3 + row) % 4 === 1 || (thin && (col + row * 2) % 3 === 0)) {
        s += `<path d="M${q(x + g.tw - 28 * k)},${q(y + 16 * k)}l${q(-9 * k)},${q(12 * k)} ${q(5 * k)},${q(5 * k)} ${q(-7 * k)},${q(10 * k)}" stroke="${thin ? '#6FAFD3' : '#A9D6EA'}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if (thin && (col + row) % 2 === 0) {
        s += `<path d="M${q(x + 14 * k)},${q(y + 22 * k)}l${q(16 * k)},${q(6 * k)} ${q(6 * k)},${q(14 * k)}M${q(x + 30 * k)},${q(y + 28 * k)}l${q(14 * k)},${q(-4 * k)}" stroke="#7DB9DB" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`;
      }
    }
  }
  if (level.water === 'hole') {
    for (const sq of level.pond.water) {
      const [cx, cy] = centre(g, sq);
      s += `<g transform="translate(${q(cx)},${q(cy + 4 * g.scale)})">${holeArt(53 * g.scale, 30 * g.scale)}</g>`;
    }
  }
  return s;
}

/** The rocks, the bucket of fish (twinkling from the start), the igloo, and the seagull's post (on the signpost levels). */
export function propsArt(level: Level): string {
  const g = geometry(level);
  const k = g.scale;
  let s = '';
  const [sx, sy] = centre(g, level.pond.start);
  s += `<g transform="translate(${q(POND_X - 124)},${q(sy + 28 * k)})">${igloo}</g>`;
  level.pond.rocks.forEach((sq, i) => {
    const [cx, cy] = centre(g, sq);
    s += `<g transform="translate(${q(cx + ((i % 3) - 1) * 4)},${q(cy + 28 * k)}) scale(${q(0.74 * k * 100) / 100})">${rock()}</g>`;
  });
  const [fx, fy] = centre(g, level.pond.fish);
  s += `<g transform="translate(${q(fx + 30 * k)},${q(fy + 30 * k)}) scale(${q(0.8 * k * 100) / 100})"><circle cy="-40" r="46" fill="url(#gGlow)" class="twinkle" style="animation-duration:2.4s"/>${bucket()}</g>`;
  s += `<g transform="translate(${q(fx + 54 * k)},${q(fy - 30 * k)})"><g class="twinkle">${starPath(0, 0, 0.6 * k, '#FFE27A')}</g></g>`;
  s += `<g transform="translate(${q(fx - 18 * k)},${q(fy - 34 * k)})"><g class="twinkle" style="animation-delay:-.6s">${starPath(0, 0, 0.4 * k, '#FFE27A')}</g></g>`;
  void sx;
  return s;
}

/** The seagull's post on the bank above the fish. The gull itself is drawn on top by the scene. */
export const GULL_POST: [number, number] = [746, 168];

export function gullPostArt(): string {
  return `<rect x="-6" y="0" width="12" height="44" rx="3" fill="#B07A4F" stroke="#7E5434" stroke-width="2"/><ellipse cy="1" rx="9" ry="3" fill="#fff"/><ellipse cy="46" rx="14" ry="4" fill="${INK}" opacity=".1"/>`;
}

/** Whether a square is the water (for drawing a splash there). */
export const isWaterSquare = (level: Level, sq: Square): boolean => cellOf(level.pond, sq) === 'water';
