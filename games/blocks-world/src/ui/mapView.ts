/**
 * The puzzle map, behind "See the map" after a win: every way the blocks can
 * stand as a small picture (or a dot, at 4 blocks, away from the path), every
 * crane move as a line, each picture's ✓ count, and the child's own path.
 * A leg walked there and straight back is a loop; if the far end was a
 * "So close?", an orange note says so.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { getLang } from '@shared/i18n';
import { BLOCKS, type Spots } from '../logic/rules';
import { INK, q, tileArt } from '../art/blocks';
import { capital, colourName, raw, say, setText } from '../i18n';
import type { Level } from '../logic/levels';
import { mapPath, puzzleMap, type MapPath, type Point, type PuzzleMap } from '../logic/map';
import { setSvg } from './svg';

const ORANGE = '#FF8F3F';
const ORANGE_DARK = '#D9651C';
const EDGE = '#8FB6CC';
const GREEN = '#3DB37A';

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Roughly how wide a label is, for the pills behind it. */
function textWidth(text: string, size: number): number {
  let width = 0;
  for (const ch of text) width += /[　-鿿＀-￯]/.test(ch) ? size * 1.02 : size * 0.58;
  return width;
}

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg: SVGSVGElement;
  private level: Level | null = null;
  private along: readonly Spots[] = [];

  constructor() {
    const head = el('div', 'maphead');
    head.append(this.title, this.sub);
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('id', 'map');
    this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    this.scroller.append(this.svg);
    this.element.append(head, this.scroller);
  }

  /** `along`: the spots the child passed through, from the start (on a plan level, the winning plan's). */
  show(level: Level, along: readonly Spots[]): void {
    this.level = level;
    this.along = along;
    this.draw();
    requestAnimationFrame(() => {
      // Start with the middle in view when the map is bigger than the panel.
      this.scroller.scrollLeft = (this.scroller.scrollWidth - this.scroller.clientWidth) / 2;
      this.scroller.scrollTop = (this.scroller.scrollHeight - this.scroller.clientHeight) / 2;
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    const level = this.level;
    if (!level) return;
    const map = puzzleMap(level.blocks, level.start, level.picture);
    const path = mapPath(map, level.picture, this.along);
    const taken = path.legs.length;

    setText(this.title, 'mapTitle');
    const lang = getLang();
    const note = level.mapNote ? `|${level.mapNote[lang]}` : '';
    this.sub.textContent = '';
    // The level's own line goes after the general one; both keep their phrases whole.
    for (const chunk of `${raw('mapSub')}${note}`.split('|')) {
      const span = el('span', 'phrase');
      span.textContent = chunk;
      this.sub.append(span, lang === 'en' ? ' ' : '');
    }
    this.svg.setAttribute(
      'aria-label',
      say('mapAlt', { s: map.states.length, n: level.blocks.length, m: taken, f: level.fewest }),
    );
    const big = map.layout === 'rings';
    this.svg.style.minWidth = big ? '1080px' : level.blocks.length <= 2 ? '360px' : '700px';
    this.svg.style.minHeight = big ? '760px' : level.blocks.length <= 2 ? '300px' : '420px';
    const { markup, viewBox } = drawMap(map, path);
    this.svg.setAttribute('viewBox', viewBox);
    setSvg(this.svg, markup);
    this.drawLegend(map, taken);
  }

  private drawLegend(map: PuzzleMap, taken: number): void {
    const chip = (picture: string, text: string) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 52 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const words = el('span');
      words.textContent = text;
      node.append(words);
      return node;
    };
    const sample: Spots = map.blocks.length >= 3 ? [['B'], ['G', 'R']] : [['B', 'R']];
    const tile = `<g transform="translate(26,17)">${tileArt(sample, 46, 30, 9, { gap: 14 })}</g>`;
    const yours =
      `<path d="M5 17h42" stroke="${ORANGE}" stroke-width="10" stroke-linecap="round"/><path d="M5 17h42" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/>` +
      `<circle cx="26" cy="17" r="10" fill="${ORANGE}" stroke="#fff" stroke-width="2.5"/><text x="26" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}">1</text>`;
    const loop =
      `<path d="M6 17Q26 -1 46 17Q26 35 6 17" fill="none" stroke="${ORANGE}" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M40 9.5l6 7.5-8.5 3" fill="none" stroke="${ORANGE_DARK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="17" r="5" fill="#fff" stroke="${ORANGE}" stroke-width="3"/>`;
    const other = `<path d="M5 17h42" stroke="${EDGE}" stroke-width="7" stroke-linecap="round"/>`;
    const ticks =
      `<rect x="7" y="7" width="38" height="20" rx="10" fill="${GREEN}" stroke="#fff" stroke-width="2.5"/>` +
      '<path d="M13.5 17.2l3.4 3.4 6.6-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="34" y="22.2" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">2</text>';
    this.legend.replaceChildren(
      chip(tile, say('legState')),
      chip(yours, taken === 1 ? say('legPathOne') : say('legPath', { m: taken })),
      chip(loop, say('legLoop')),
      chip(other, say('legOther')),
      chip(ticks, say('legTick')),
    );
  }
}

/** The stacks of an arrangement in colour order of their bottom block, so every picture stands the same way. */
function inColourOrder(state: PuzzleMap['states'][number]): PuzzleMap['states'][number] {
  return state.slice().sort((a, b) => BLOCKS.indexOf(a[0]) - BLOCKS.indexOf(b[0]));
}

/** The whole map as SVG markup, with the viewBox that fits it. */
function drawMap(map: PuzzleMap, path: MapPath): { markup: string; viewBox: string } {
  const rings = map.layout === 'rings';
  const tw = map.tile.w;
  const th = map.tile.h;
  const at = (index: number): Point => map.positions[index];
  const onPath = new Set(path.states);
  const pictured = (index: number) => !rings || onPath.has(index) || index === map.start || index === map.finish || index === map.ground;

  // Bounds: every position, with room for a picture and its labels.
  const xs = map.positions.map((p) => p.x);
  const ys = map.positions.map((p) => p.y);
  const padX = tw / 2 + 150;
  const padY = th / 2 + 40;
  let minX = Math.min(...xs) - padX;
  let maxX = Math.max(...xs) + padX;
  // The notes beside "So close?" loops, measured, so the bounds can take them in.
  const notes = path.loops
    .filter((loop) => loop.soClose)
    .map((loop) => {
      const p = at(loop.far);
      const left = p.x <= 0;
      const lines = raw('loopNote', { x: capital(colourName(loop.block)) }).split('|');
      const x = left ? p.x - tw / 2 - 18 : p.x + tw / 2 + 18;
      const width = Math.max(...lines.map((line) => textWidth(line, 20))) + 12;
      if (left) minX = Math.min(minX, x - width);
      else maxX = Math.max(maxX, x + width);
      return { p, left, lines, x };
    });
  const minY = Math.min(...ys) - padY;
  const maxY = Math.max(...ys) + padY;
  const viewBox = `${q(minX)} ${q(minY)} ${q(maxX - minX)} ${q(maxY - minY)}`;

  let svg = '';
  // Every other move.
  const walked = new Set(path.legs.map((leg) => (leg.from < leg.to ? `${leg.from}-${leg.to}` : `${leg.to}-${leg.from}`)));
  svg += `<g stroke="${EDGE}" stroke-width="${rings ? 4 : 6}" stroke-linecap="round" opacity="${rings ? 0.7 : 1}">`;
  for (const edge of map.edges) {
    if (walked.has(`${edge.a}-${edge.b}`)) continue;
    const a = at(edge.a);
    const b = at(edge.b);
    svg += `<path d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
  }
  svg += '</g>';

  // The child's path: straight legs (repeats side by side) and loops (out on one side, back on the other).
  const segments: string[] = [];
  const badges: string[] = [];
  const badge = (p: Point, n: number) =>
    `<g transform="translate(${q(p.x)},${q(p.y)})"><circle r="14.5" fill="${ORANGE}" stroke="#fff" stroke-width="3.5"/><text y="5.6" text-anchor="middle" font-size="16" fill="${INK}">${n}</text></g>`;
  for (const leg of path.legs) {
    const a = at(leg.from);
    const b = at(leg.to);
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // The same side for a pair of ends, whichever way it is walked.
    const [p, r] = leg.from < leg.to ? [a, b] : [b, a];
    const normal = { x: -(r.y - p.y) / length, y: (r.x - p.x) / length };
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (leg.loop) {
      const bulge = (leg.loop === 'out' ? 1 : -1) * 46;
      const c = { x: mid.x + normal.x * bulge, y: mid.y + normal.y * bulge };
      segments.push(`<path d="M${q(a.x)} ${q(a.y)}Q${q(c.x)} ${q(c.y)} ${q(b.x)} ${q(b.y)}"/>`);
      badges.push(badge({ x: mid.x + (normal.x * bulge) / 2, y: mid.y + (normal.y * bulge) / 2 }, leg.step));
    } else {
      const shift = (leg.repeat % 2 === 1 ? 1 : -1) * Math.ceil(leg.repeat / 2) * 13;
      const s = { x: normal.x * shift, y: normal.y * shift };
      segments.push(`<path d="M${q(a.x + s.x)} ${q(a.y + s.y)}L${q(b.x + s.x)} ${q(b.y + s.y)}"/>`);
      badges.push(badge({ x: mid.x + s.x * 2, y: mid.y + s.y * 2 }, leg.step));
    }
  }
  const legs = segments.join('');
  svg += `<g fill="none" stroke="${ORANGE}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${legs}</g>`;
  svg += `<g fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 11">${legs}</g>`;

  // The arrangements: pictures, or dots away from the path at 4 blocks.
  const pills: string[] = [];
  const pill = (p: Point, dy: number, label: string, dark: boolean) => {
    const size = 14.5;
    const w = textWidth(label, size) + 24;
    return `<g transform="translate(${q(p.x)},${q(p.y + dy)})"><rect x="${q(-w / 2)}" y="-13" width="${q(w)}" height="26" rx="13" fill="${dark ? INK : '#fff'}"${dark ? '' : ` stroke="${INK}" stroke-width="2.5"`}/><text y="5" text-anchor="middle" font-size="${size}" fill="${dark ? '#fff' : INK}">${escapeText(label)}</text></g>`;
  };
  map.states.forEach((state, index) => {
    const p = at(index);
    let g = '';
    if (pictured(index)) {
      const on = onPath.has(index);
      const size = rings ? 16 : 22;
      const gap = rings ? 20 : size + 10;
      g += `<rect x="${-tw / 2}" y="${-th / 2 + 4}" width="${tw}" height="${th}" rx="16" fill="${INK}" opacity=".16"/>`;
      g += tileArt(inColourOrder(state), tw, th, size, { gap });
      g += `<rect x="${-tw / 2}" y="${-th / 2}" width="${tw}" height="${th}" rx="14" fill="none" stroke="${on ? ORANGE : '#fff'}" stroke-width="${on ? 6 : 4}"/>`;
      const ticks = map.ticks[index];
      if (ticks) {
        g +=
          `<g transform="translate(${tw / 2},${-th / 2 + 20})"><rect x="-19" y="-11" width="38" height="22" rx="11" fill="${GREEN}" stroke="#fff" stroke-width="2.5"/>` +
          `<path d="M-12.5 0.4l3 3 5.6-6" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><text x="7" y="5.6" text-anchor="middle" font-size="15" fill="#fff">${ticks}</text></g>`;
      }
      if (index === map.finish) {
        g += `<path transform="translate(${-tw / 2 + 4},${-th / 2 + 2}) scale(1.35)" fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z"/>`;
      }
    } else {
      g += `<circle r="7" fill="#fff" stroke="#5E5A82" stroke-width="2.5"/>`;
    }
    svg += `<g transform="translate(${p.x},${p.y})">${g}</g>`;
    if (index === map.start) pills.push(pill(p, -th / 2, say('startLbl'), true));
    if (index === map.finish) pills.push(pill(p, -th / 2, say('finishLbl'), true));
    if (index === map.ground && index !== map.start) pills.push(pill(p, th / 2, say('groundLbl'), false));
  });
  svg += badges.join('') + pills.join('');

  // The note beside a "So close?" loop's far end, on the side away from the middle.
  for (const { p, left, lines, x } of notes) {
    const top = p.y - ((lines.length - 1) * 26) / 2 + 6;
    svg += lines
      .map(
        (line, k) =>
          `<text x="${q(x)}" y="${q(top + k * 26)}" text-anchor="${left ? 'end' : 'start'}" font-size="20" fill="${ORANGE_DARK}" stroke="#FFF8E6" stroke-width="6" paint-order="stroke">${escapeText(line)}</text>`,
      )
      .join('');
  }
  return { markup: svg, viewBox };
}
