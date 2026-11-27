/**
 * The puzzle map, behind "See the map" after a win: every situation as a
 * small picture (or a dot, at 5 turtles), every move as a line, the three
 * regions where the biggest turtle sits, and the child's own path.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { setSvg } from './svg';
import { getLang } from '@shared/i18n';
import { INK, barStack } from '../art/characters';
import { raw, say, setText } from '../i18n';
import { pathOf, puzzleMap, shortestPath, type Point, type PuzzleMap } from '../logic/map';
import { fewestMoves, type Move } from '../logic/rules';

interface Look {
  /** Scene units per move. */
  readonly unit: number;
  /** Size of a situation's picture; 0 draws dots. */
  readonly tile: number;
  /** Text and marker size. */
  readonly text: number;
  /** The smallest the map is drawn, in CSS pixels; the panel scrolls below that. */
  readonly minWidth: number;
  readonly minHeight: number;
}

const LOOKS: Readonly<Record<number, Look>> = {
  1: { unit: 170, tile: 1.2, text: 1, minWidth: 320, minHeight: 240 },
  2: { unit: 160, tile: 1.2, text: 1, minWidth: 340, minHeight: 250 },
  3: { unit: 122, tile: 1, text: 1, minWidth: 640, minHeight: 440 },
  4: { unit: 118, tile: 1, text: 1.55, minWidth: 960, minHeight: 740 },
  5: { unit: 46, tile: 0, text: 2, minWidth: 700, minHeight: 500 },
};

const TINTS = ['#E6DCF8', '#D6F0DA', '#FFEFB8'];
const TINT_TEXT = ['#6F52B5', '#2F7D3A', '#9A6A00'];
const ORANGE = '#FF8F3F';
const EDGE = '#8FB6CC';

const q = (value: number): number => Math.round(value * 10) / 10;

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg: SVGSVGElement;
  private turtles = 3;
  private moves: readonly Move[] = [];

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

  show(turtles: number, moves: readonly Move[]): void {
    this.turtles = turtles;
    this.moves = moves;
    this.draw();
    // Start at the bottom, where the start, the finish and the path are.
    requestAnimationFrame(() => {
      this.scroller.scrollTop = this.scroller.scrollHeight;
      this.scroller.scrollLeft = 0;
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    const map = puzzleMap(this.turtles);
    const look = LOOKS[this.turtles] ?? LOOKS[5];
    const path = pathOf(map, this.moves);
    const best = shortestPath(map);
    const taken = path.length - 1;
    const fewest = fewestMoves(this.turtles);

    setText(this.title, 'mapTitle');
    setText(this.sub, 'mapSub');
    const alt = say('mapAlt', { s: map.states.length, n: this.turtles, f: fewest, m: taken });
    this.svg.setAttribute('aria-label', alt);
    this.svg.style.minWidth = `${look.minWidth}px`;
    this.svg.style.minHeight = `${look.minHeight}px`;

    const { markup, viewBox } = drawMap(map, look, path, taken > fewest ? best : null);
    this.svg.setAttribute('viewBox', viewBox);
    setSvg(this.svg, markup);
    this.drawLegend(taken, taken > fewest ? fewest : null);
  }

  private drawLegend(taken: number, fewest: number | null): void {
    const chip = (picture: string, key: Parameters<typeof setText>[1], vars?: Record<string, number>) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 52 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const words = el('span');
      setText(words, key, vars);
      node.append(words);
      return node;
    };
    const tile =
      `<rect x="3" y="3" width="46" height="28" rx="8" fill="#BFE8F3" stroke="#fff" stroke-width="3"/>` +
      barStack([2], 3, 14, 23, 0.85, false) +
      barStack([1], 3, 26, 23, 0.85, false) +
      barStack([0], 3, 38, 23, 0.85, true);
    const yours =
      `<path d="M5 17h42" stroke="${ORANGE}" stroke-width="10" stroke-linecap="round"/><path d="M5 17h42" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/>` +
      `<circle cx="26" cy="17" r="10" fill="${ORANGE}" stroke="#fff" stroke-width="2.5"/><text x="26" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}">1</text>`;
    const other = `<path d="M5 17h42" stroke="${EDGE}" stroke-width="7" stroke-linecap="round"/>`;
    const shortest = `<path d="M5 17h42" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/>`;
    const region =
      '<path d="M10 28 26 6 42 28Z" fill="#E6DCF8" stroke="#E6DCF8" stroke-width="7" stroke-linejoin="round"/><path d="M19 28 26 18 33 28Z" fill="#FFEFB8" stroke="#FFEFB8" stroke-width="4" stroke-linejoin="round"/>';
    const chips = [
      this.turtles <= 4 ? chip(tile, 'legState') : chip('<circle cx="26" cy="17" r="8" fill="#fff" stroke="#5E5A82" stroke-width="3"/>', 'legState'),
      chip(yours, 'legPath', { m: taken }),
    ];
    if (fewest !== null) chips.push(chip(shortest, 'legShort', { f: fewest }));
    chips.push(chip(other, 'legOther'), chip(region, 'legRegion'));
    this.legend.replaceChildren(...chips);
  }
}

/** The whole map as SVG markup, with the viewBox that fits it. */
function drawMap(map: PuzzleMap, look: Look, path: readonly number[], best: readonly number[] | null): { markup: string; viewBox: string } {
  const { unit } = look;
  const at = (index: number): Point => ({ x: q(map.positions[index].x * unit), y: q(map.positions[index].y * unit) });
  const corner = (p: Point): Point => ({ x: q(p.x * unit), y: q(p.y * unit) });
  const width = map.side * unit;
  const height = (map.side * unit * Math.sqrt(3)) / 2;
  const centre = { x: width / 2, y: -height / 3 };
  const dots = look.tile === 0;
  const halfTile = dots ? 12 : 54 * look.tile;
  const font = 24 * look.text;
  const labelWidth = 7.2 * font * (getLang() === 'zh' ? 1.1 : 1.6);
  const padSide = halfTile + 40 + labelWidth;
  const padTop = halfTile + 50 * look.text;
  const padBottom = halfTile + (path.length - 1 <= 15 ? 70 : 30) * Math.max(1, look.text * 0.8);
  const viewBox = `${q(-padSide)} ${q(-height - padTop)} ${q(width + padSide * 2)} ${q(height + padTop + padBottom)}`;
  let svg = '';

  // The three copies, one for each rock the biggest turtle can be on.
  map.regionCorners.forEach((corners, region) => {
    const points = corners.map((p) => `${corner(p).x},${corner(p).y}`).join(' ');
    svg += `<polygon points="${points}" fill="${TINTS[region]}" stroke="${TINTS[region]}" stroke-width="${q(halfTile * 2.2)}" stroke-linejoin="round"/>`;
  });

  // Every other move.
  const legs = new Set<string>();
  for (let step = 1; step < path.length; step += 1) legs.add(legKey(path[step - 1], path[step]));
  svg += `<g stroke="${EDGE}" stroke-width="${dots ? 3.5 : 6}" stroke-linecap="round">`;
  for (const edge of map.edges) {
    if (legs.has(legKey(edge.a, edge.b))) continue;
    const a = at(edge.a);
    const b = at(edge.b);
    svg += `<path d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
  }
  svg += '</g>';

  // A shortest path, dashed alongside the child's when theirs was longer.
  if (best) {
    const shifted = best.map((index) => away(at(index), centre, dots ? 8 : 16));
    svg += `<path d="M${shifted.map((p) => `${p.x} ${p.y}`).join('L')}" fill="none" stroke="${INK}" stroke-width="${dots ? 3 : 4.5}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dots ? '6 6' : '10 9'}"/>`;
  }

  // The child's path. A leg walked twice is drawn twice, side by side.
  const walked = new Map<string, number>();
  const numbers: string[] = [];
  const thick = dots ? 7 : 13;
  for (let step = 1; step < path.length; step += 1) {
    const a = at(path[step - 1]);
    const b = at(path[step]);
    const key = legKey(path[step - 1], path[step]);
    const times = walked.get(key) ?? 0;
    walked.set(key, times + 1);
    const shift = (times % 2 === 0 ? 1 : -1) * Math.ceil(times / 2) * (thick * 0.9);
    const normal = unitNormal(a, b);
    const s = { x: normal.x * shift, y: normal.y * shift };
    const d = `M${q(a.x + s.x)} ${q(a.y + s.y)}L${q(b.x + s.x)} ${q(b.y + s.y)}`;
    svg += `<path d="${d}" fill="none" stroke="${ORANGE}" stroke-width="${thick}" stroke-linecap="round"/>`;
    svg += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${dots ? 2 : 3.5}" stroke-linecap="round" stroke-dasharray="1 ${dots ? 7 : 11}"/>`;
    if (path.length - 1 <= 15) {
      const r = 14.5 * look.text;
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const spread = (times % 2 === 0 ? 1 : -1) * Math.ceil(times / 2) * (2 * r + 4);
      let spot: Point;
      if (Math.abs(a.y - b.y) < 1) {
        // Below a level leg there is always open space: outside the triangle, or one of its holes.
        spot = { x: middle.x + spread, y: middle.y + halfTile * 0.7 + r + 4 };
      } else {
        // On a sloping leg, the middle is clear of the pictures at both ends.
        spot = { x: middle.x + s.x + normal.x * spread, y: middle.y + s.y + normal.y * spread };
      }
      numbers.push(
        `<g transform="translate(${q(spot.x)},${q(spot.y)})"><circle r="${q(r)}" fill="${ORANGE}" stroke="#fff" stroke-width="3.5"/><text y="${q(r * 0.38)}" text-anchor="middle" font-size="${q(16 * look.text)}" fill="${INK}">${step}</text></g>`,
      );
    }
  }

  // The situations.
  const onPath = new Set(path);
  const pills: string[] = [];
  map.states.forEach((state, index) => {
    const p = at(index);
    let g = '';
    if (dots) {
      const on = onPath.has(index);
      g += `<circle r="${on ? 9 : 7}" fill="${on ? ORANGE : '#fff'}" stroke="${on ? '#fff' : '#5E5A82'}" stroke-width="${on ? 3 : 2.5}"/>`;
    } else {
      const s = look.tile;
      g += `<g transform="scale(${s})">`;
      g += `<rect x="-50" y="-30" width="100" height="68" rx="16" fill="${INK}" opacity=".16"/>`;
      g += `<rect x="-50" y="-34" width="100" height="68" rx="16" fill="#BFE8F3"/>`;
      g += `<path d="M-40 -14q5-4 10 0t10 0M14 -20q5-4 10 0t10 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`;
      for (const rock of [0, 1, 2]) {
        const sizes: number[] = [];
        for (let turtle = state.length - 1; turtle >= 0; turtle -= 1) if (state[turtle] === rock) sizes.push(turtle);
        g += barStack(sizes, Math.max(3, map.turtles), (rock - 1) * 30, 20, 1, rock === 2);
      }
      const on = onPath.has(index);
      g += `<rect x="-50" y="-34" width="100" height="68" rx="16" fill="none" stroke="${on ? ORANGE : '#fff'}" stroke-width="${on ? 6 : 4}"/>`;
      g += '</g>';
    }
    let pill = '';
    if (index === map.start || index === map.goal) {
      const label = escapeText(say(index === map.start ? 'startLbl' : 'finishLbl'));
      const size = 14.5 * look.text;
      const w = (getLang() === 'zh' ? label.length * size * 1.05 : label.length * size * 0.6) + 20 * look.text;
      const y = -(dots ? 22 : 34 * look.tile) - 2;
      pill += `<g transform="translate(0,${q(y)})"><rect x="${q(-w / 2)}" y="${q(-size * 0.9)}" width="${q(w)}" height="${q(size * 1.8)}" rx="${q(size * 0.9)}" fill="${INK}"/><text y="${q(size * 0.35)}" text-anchor="middle" font-size="${q(size)}" fill="#fff">${label}</text></g>`;
      if (index === map.goal) {
        pill += `<path transform="translate(${q(w / 2 + 14 * look.text)},${q(y)}) scale(${q(1.4 * look.text)})" fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="M0-12l3.5 7.3 8 1.1-5.8 5.6 1.4 8L0 6.2-7.1 10l1.4-8-5.8-5.6 8-1.1z"/>`;
      }
    }
    svg += `<g transform="translate(${p.x},${p.y})">${g}</g>`;
    if (pill) pills.push(`<g transform="translate(${p.x},${p.y})">${pill}</g>`);
  });
  svg += numbers.join('') + pills.join('');

  // Region labels, outside the big triangle beside their third.
  const label = (region: number, x: number, y: number, anchor: 'start' | 'end') =>
    raw(`region${region}` as 'region0')
      .split('|')
      .map(
        (line, k) =>
          `<text x="${q(x)}" y="${q(y + k * font * 1.25)}" text-anchor="${anchor}" font-size="${q(font)}" fill="${TINT_TEXT[region]}" stroke="#FFF8E6" stroke-width="7" paint-order="stroke">${escapeText(line)}</text>`,
      )
      .join('');
  const gap = halfTile + 26;
  svg += label(0, -gap + width * 0.06, -height * 0.32, 'end');
  svg += label(2, width + gap - width * 0.06, -height * 0.32, 'start');
  svg += label(1, width * 0.5 + width * 0.22 + gap * 0.6, -height * 0.84, 'start');

  return { markup: svg, viewBox };
}

function legKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function unitAlong(a: Point, b: Point): Point {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}

function unitNormal(a: Point, b: Point): Point {
  // Always the same side for a pair, whichever way it is walked.
  const [p, r] = a.x < b.x || (a.x === b.x && a.y < b.y) ? [a, b] : [b, a];
  const along = unitAlong(p, r);
  return { x: -along.y, y: along.x };
}

/** A point moved `distance` further from `centre`. */
function away(p: Point, centre: Point, distance: number): Point {
  const dx = p.x - centre.x;
  const dy = p.y - centre.y;
  const length = Math.hypot(dx, dy) || 1;
  // Along the bottom edge, straight down reads best.
  if (Math.abs(p.y) < 1) return { x: q(p.x), y: q(p.y + distance) };
  return { x: q(p.x + (dx / length) * distance), y: q(p.y + (dy / length) * distance) };
}

