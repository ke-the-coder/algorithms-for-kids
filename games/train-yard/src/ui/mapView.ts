/**
 * The yard map, behind "See the map" after a win or a correct claim: every
 * way to shunt the carriages, as a tree. From the start on the left, each
 * move branches out to the right, and every branch ends in a finished train.
 * The trains that can't be made sit apart, and no line leads to them.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { getLang, plain, writePhrases } from '@shared/i18n';
import { INK, q } from '../art/characters';
import { trainTile, yardTile } from '../art/mini';
import { capital, colourName, raw, say, setText } from '../i18n';
import type { Level } from '../logic/levels';
import { trainWidth, yardMap, type Point, type YardMap } from '../logic/map';
import type { Move } from '../logic/rules';
import { setSvg } from './svg';

const ORANGE = '#FF8F3F';
const EDGE = '#8FB6CC';
const CORAL = '#EC5A43';

/** The smallest the map is drawn, in CSS pixels, by carriages; the panel scrolls below that. */
const MIN: Readonly<Record<number, { readonly w: number; readonly h: number }>> = {
  2: { w: 520, h: 260 },
  3: { w: 700, h: 380 },
  // Tall: it fits the panel's height, and scrolls sideways on narrow screens.
  4: { w: 980, h: 0 },
};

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
  private level: Level | null = null;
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

  show(level: Level, moves: readonly Move[]): void {
    this.level = level;
    this.moves = moves;
    this.draw();
    // Where the panel scrolls (phones), start at the start.
    requestAnimationFrame(() => {
      this.scroller.scrollLeft = 0;
      this.scroller.scrollTop = 0;
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    if (!this.level) return;
    const map = yardMap(this.level, this.moves);
    const n = this.level.cars.length;
    const cant = map.orders - map.made;
    setText(this.title, 'mapTitle');
    const tail = cant === 0 ? raw('mapAll', { n }) : cant === 1 ? raw('mapOne', { n, k: map.made, t: map.orders }) : raw('mapMany', { n, k: map.made, t: map.orders });
    const lead = raw('mapHead');
    if (getLang() === 'en') this.sub.textContent = `${lead} ${plain(tail)}`;
    else writePhrases(this.sub, `${lead}|${tail}`);
    let alt = say('mapAlt', { n, s: map.tree.moments.length, k: map.made, m: this.moves.length });
    if (cant) alt += ` ${say('mapAltCant', { x: cant })}`;
    this.svg.setAttribute('aria-label', alt);
    const min = MIN[n] ?? MIN[4];
    this.svg.style.minWidth = `${min.w}px`;
    this.svg.style.minHeight = `${min.h}px`;
    const { x, y, w, h } = map.bounds;
    this.svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    setSvg(this.svg, drawMap(map));
    this.drawLegend(this.moves.length, cant > 0);
  }

  private drawLegend(taken: number, ghosts: boolean): void {
    const chip = (picture: string, words: string) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 52 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const label = el('span');
      label.textContent = words;
      node.append(label);
      return node;
    };
    const tile =
      '<rect x="3" y="3" width="46" height="28" rx="8" fill="#E6F5DA" stroke="#fff" stroke-width="3"/><path d="M8 19h12c4 0 4-8 8-8h16M20 19c4 0 4 6 8 6h16" fill="none" stroke="#A68A6A" stroke-width="1.6"/><rect x="9" y="13.5" width="8" height="5.5" rx="1.5" fill="#EC5A43"/><rect x="30" y="19.5" width="8" height="5.5" rx="1.5" fill="#FFC93C"/><rect x="36" y="5.5" width="8" height="5.5" rx="1.5" fill="#4C86E0"/>';
    const yours = `<path d="M5 17h42" stroke="${ORANGE}" stroke-width="10" stroke-linecap="round"/><path d="M5 17h42" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><circle cx="26" cy="17" r="10" fill="${ORANGE}" stroke="#fff" stroke-width="2.5"/><text x="26" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}">1</text>`;
    const other = `<path d="M5 17h42" stroke="${EDGE}" stroke-width="7" stroke-linecap="round"/>`;
    const no = `<rect x="4" y="5" width="44" height="24" rx="8" fill="#FBEFEC" stroke="${CORAL}" stroke-width="2.5" stroke-dasharray="4 4"/><circle cx="26" cy="17" r="7.5" fill="${CORAL}"/><rect x="21" y="15.3" width="10" height="3.4" rx="1.4" fill="#fff"/>`;
    const chips = [
      chip(tile, say('legState')),
      chip(yours, taken === 1 ? say('legPathOne') : say('legPath', { m: taken })),
      chip(other, say('legOther')),
    ];
    if (ghosts) chips.push(chip(no, say('legNo')));
    this.legend.replaceChildren(...chips);
  }
}

/** A pill label: Start, Finish, "Can't be made". */
function pill(x: number, y: number, label: string, colour: string, size = 14.5): string {
  const text = escapeText(label);
  const w = (getLang() === 'zh' ? label.length * size * 1.05 : label.length * size * 0.58) + size * 1.5;
  const h = size * 1.8;
  return `<g transform="translate(${q(x)},${q(y)})"><rect x="${q(-w / 2)}" y="${q(-h / 2)}" width="${q(w)}" height="${q(h)}" rx="${q(h / 2)}" fill="${colour}"/><text y="${q(size * 0.35)}" text-anchor="middle" font-size="${size}" fill="#fff">${text}</text></g>`;
}

function curve(a: Point, b: Point): string {
  const bend = Math.min(40, (b.x - a.x) * 0.45);
  return `M${q(a.x)} ${q(a.y)} C${q(a.x + bend)} ${q(a.y)} ${q(b.x - bend)} ${q(b.y)} ${q(b.x)} ${q(b.y)}`;
}

/** A line through corners, with the corners rounded. */
function rounded(points: readonly Point[], radius = 26): string {
  let d = `M${q(points[0].x)} ${q(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [p, c, n] = [points[i - 1], points[i], points[i + 1]];
    const r = Math.min(radius, Math.hypot(c.x - p.x, c.y - p.y) / 2, Math.hypot(n.x - c.x, n.y - c.y) / 2);
    const into = { x: c.x - (Math.sign(c.x - p.x) * r || 0), y: c.y - (Math.sign(c.y - p.y) * r || 0) };
    const out = { x: c.x + (Math.sign(n.x - c.x) * r || 0), y: c.y + (Math.sign(n.y - c.y) * r || 0) };
    d += ` L${q(into.x)} ${q(into.y)} Q${q(c.x)} ${q(c.y)} ${q(out.x)} ${q(out.y)}`;
  }
  const last = points[points.length - 1];
  return `${d} L${q(last.x)} ${q(last.y)}`;
}

/** The whole map as SVG markup. */
function drawMap(map: YardMap): string {
  const n = map.level.cars.length;
  const big = n >= 4;
  // The 4-carriage map is drawn smaller, so its words and numbers are drawn bigger.
  const T = big ? 1.7 : 1;
  const tw = trainWidth(n);
  const onPath = new Set(map.path);
  const pathLegs = new Set(map.path.slice(1));
  const end = map.path[map.path.length - 1];
  let s = '';

  // Every other move.
  s += `<g fill="none" stroke="${EDGE}" stroke-width="${big ? 4.5 : 6}" stroke-linecap="round">`;
  for (const line of map.lines) if (!pathLegs.has(line.id)) s += `<path d="${curve(line.from, line.to)}"/>`;
  s += '</g>';

  // The child's way, thick and orange.
  const legs = map.lines.filter((line) => pathLegs.has(line.id));
  const pd = legs.map((line) => curve(line.from, line.to)).join(' ');
  if (pd) {
    s += `<path d="${pd}" fill="none" stroke="${ORANGE}" stroke-width="12" stroke-linecap="round"/>`;
    s += `<path d="${pd}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 11"/>`;
  }

  // The dead-end line, dotted coral, to the train that can't be made.
  const dead = map.deadLine;
  if (dead) {
    s += `<path d="${rounded(dead.points)}" fill="none" stroke="${CORAL}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 11"/>`;
  }

  // The moments.
  map.spots.forEach((spot, id) => {
    const moment = map.tree.moments[id];
    const on = onPath.has(id);
    let g = '';
    if (spot.kind === 'dot') {
      g = `<circle r="7" fill="#fff" stroke="#5E5A82" stroke-width="2.5"/>`;
    } else if (spot.kind === 'train') {
      g = trainTile(moment.yard.train, tw, { on, finish: map.finished && id === end });
    } else {
      g = yardTile(moment.yard, n, on);
      // The moment the dead-end line starts from gets a dashed coral frame (unless the child's way already frames it).
      if (id === dead?.from && !on) {
        g += `<rect x="-56" y="-38" width="112" height="72" rx="15" fill="none" stroke="${CORAL}" stroke-width="4" stroke-dasharray="6 5"/>`;
      }
    }
    s += `<g transform="translate(${spot.x},${spot.y})">${g}</g>`;
  });

  // A claim ends the child's way partway: a dashed orange ring where they stopped.
  if (!map.finished) {
    const spot = map.spots[end];
    s += `<rect x="${q(spot.x - spot.w / 2 - 9)}" y="${q(spot.y - spot.h / 2 - 9)}" width="${spot.w + 18}" height="${spot.h + 18}" rx="22" fill="none" stroke="${ORANGE}" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/>`;
  }

  // The trains that can't be made, faded.
  map.ghosts.forEach((ghost) => {
    s += `<g transform="translate(${ghost.x},${ghost.y}) scale(${ghost.scale})">${trainTile(ghost.picture, tw, { ghost: true, mine: ghost.mine && (map.ghosts.length === 1 || Boolean(dead)) })}</g>`;
  });

  // The ✗ and the note on the dead-end line.
  if (dead) {
    s += `<g transform="translate(${dead.mark.x},${dead.mark.y})"><circle r="15" fill="#fff" stroke="${CORAL}" stroke-width="4"/><path d="M-6-6 6 6M6-6-6 6" stroke="${CORAL}" stroke-width="4.5" stroke-linecap="round"/></g>`;
    const lines = raw('mapStuck', {
      b: colourName(dead.stuck),
      B: capital(colourName(dead.stuck)),
      c: colourName(dead.behind),
    }).split('|');
    const order = dead.noteUp ? [...lines].reverse() : lines;
    order.forEach((line, k) => {
      const size = big ? 24 : 17;
      const y = dead.noteUp ? dead.note.y + 22 - k * size * 1.2 : dead.note.y + k * 21;
      s += `<text x="${dead.note.x}" y="${q(y)}" text-anchor="middle" font-size="${size}" fill="#C8432F" stroke="#FFF8E6" stroke-width="6" paint-order="stroke">${escapeText(line.trim())}</text>`;
    });
  }

  // Step numbers along the child's way.
  legs.forEach((line, k) => {
    const x = (line.from.x + line.to.x) / 2;
    const y = (line.from.y + line.to.y) / 2;
    const r = big ? 19 : 14.5;
    s += `<g transform="translate(${q(x)},${q(y)})"><circle r="${r}" fill="${ORANGE}" stroke="#fff" stroke-width="3.5"/><text y="${q(r * 0.39)}" text-anchor="middle" font-size="${q(r * 1.1)}" fill="${INK}">${k + 1}</text></g>`;
  });

  // Pills.
  const start = map.spots[0];
  s += pill(start.x, start.y - start.h / 2 - 18 * T, say('startLbl'), INK, 14.5 * T);
  if (map.finished) {
    const finish = map.spots[end];
    s += pill(finish.x - 14, finish.y - finish.h / 2 - 16 * T, say('finishLbl'), INK, 14.5 * T);
  }
  if (map.ghostPill) {
    const label = map.ghosts.length === 1 ? say('noLbl') : say('noMany', { x: map.ghosts.length });
    s += pill(map.ghostPill.x, map.ghostPill.y - (T - 1) * 10, label, CORAL, 14.5 * T);
  }
  return s;
}
