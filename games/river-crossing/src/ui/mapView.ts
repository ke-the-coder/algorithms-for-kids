/**
 * The puzzle map: the whole puzzle drawn as a small maze, with the player's
 * path and the shortest path laid over it.
 *
 * Which pictures exist, which are dead ends and how they join comes from
 * `buildPuzzleMap`; both paths come from the game history and the solver.
 * This file only draws.
 */
import { characterSvg } from '../art/characters';
import { icons } from '../art/icons';
import { itemName, say, setText } from '../i18n';
import { buildPuzzleMap, edgeId, shortestRouteNear, walkEdges, type PuzzleMap } from '../logic/graph';
import { itemsOn, type Bank, type Level, type State, type Trouble } from '../logic/puzzle';
import { button, el, fragment, round } from '@shared/dom';
import { slotsFor, type MapSlots, type Slot } from './mapLayout';
import type { Skin } from './skin';

const NODE_W = 100;
const NODE_H = 64;
const BANK_W = 45;
const ICON = 20;
const ROW_H = 22;

const ORANGE = '#D9480F';
const INK = '#22324A';
const GREY = '#7F95A8';

interface Geometry {
  readonly tall: boolean;
  readonly originX: number;
  readonly originY: number;
  /** Distance between neighbouring pictures along and across the main line. */
  readonly along: number;
  readonly across: number;
}

const WIDE: Geometry = { tall: false, originX: 18, originY: 44, along: 140, across: 160 };
const TALL: Geometry = { tall: true, originX: 18, originY: 24, along: 126, across: 140 };

interface Box {
  readonly x: number;
  readonly y: number;
}

interface Line {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  /** Unit vector across the line, used to set lanes side by side. */
  readonly nx: number;
  readonly ny: number;
}

function boxAt(slot: Slot, geometry: Geometry): Box {
  return geometry.tall
    ? { x: geometry.originX + slot.row * geometry.across, y: geometry.originY + slot.col * geometry.along }
    : { x: geometry.originX + slot.col * geometry.along, y: geometry.originY + slot.row * geometry.across };
}

/** The gap between two pictures, as a line from the edge of one to the edge of the other. */
function gapBetween(a: Box, b: Box): Line {
  if (Math.abs(a.y - b.y) < 1) {
    const [left, right] = a.x < b.x ? [a, b] : [b, a];
    const y = left.y + NODE_H / 2;
    return { x1: left.x + NODE_W, y1: y, x2: right.x, y2: y, nx: 0, ny: 1 };
  }
  if (Math.abs(a.x - b.x) < 1) {
    const [top, bottom] = a.y < b.y ? [a, b] : [b, a];
    const x = top.x + NODE_W / 2;
    return { x1: x, y1: top.y + NODE_H, x2: x, y2: bottom.y, nx: 1, ny: 0 };
  }
  // Not neighbours on the grid (only happens with the automatic arrangement): join the centres.
  const ax = a.x + NODE_W / 2;
  const ay = a.y + NODE_H / 2;
  const bx = b.x + NODE_W / 2;
  const by = b.y + NODE_H / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const reach = Math.min(NODE_W / 2 / Math.abs(dx), NODE_H / 2 / Math.abs(dy));
  const length = Math.hypot(dx, dy);
  return {
    x1: ax + dx * reach,
    y1: ay + dy * reach,
    x2: bx - dx * reach,
    y2: by - dy * reach,
    nx: -dy / length,
    ny: dx / length,
  };
}

/** Makes a string safe to put inside a double-quoted attribute. */
function attr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function shifted(line: Line, offset: number): string {
  const x1 = round(line.x1 + line.nx * offset);
  const y1 = round(line.y1 + line.ny * offset);
  const x2 = round(line.x2 + line.nx * offset);
  const y2 = round(line.y2 + line.ny * offset);
  return `M${x1} ${y1} L${x2} ${y2}`;
}

export interface MapHandlers {
  onBack(): void;
}

export class MapView {
  readonly root = el('div', 'mapview', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'map-title' });

  private readonly map: PuzzleMap;
  private readonly slots: MapSlots;
  private readonly title = el('h1', '', { id: 'map-title' });
  private readonly sub = el('p', 'map-sub');
  private readonly back = button('btn btn-white', 'map-back');
  private readonly backLabel = el('span');
  private readonly canvas = el('div', 'map-canvas');
  private readonly legendYours = el('span');
  private readonly legendShortest = el('span');
  private readonly legendUnsafe = el('span');

  private walked: string[] = [];
  private shortest: string[] = [];
  private tall = false;

  constructor(
    private readonly level: Level,
    private readonly skin: Skin,
    handlers: MapHandlers,
  ) {
    this.map = buildPuzzleMap(level);
    this.slots = slotsFor(level.id, this.map);

    const backIcon = el('span', 'btn-icon', { 'aria-hidden': 'true' });
    backIcon.append(fragment(icons.arrowLeft));
    this.back.append(backIcon, this.backLabel);
    this.back.addEventListener('click', () => handlers.onBack());

    const swatch = (className: string, content = '') =>
      el('span', `swatch ${className}`, { 'aria-hidden': 'true' }, content ? [el('span', '', {}, [content])] : []);
    const legend = el('div', 'map-legend', {}, [
      el('div', 'legend-item', {}, [swatch('swatch-yours', '1'), this.legendYours]),
      el('div', 'legend-item', {}, [swatch('swatch-shortest'), this.legendShortest]),
      el('div', 'legend-item', {}, [swatch('swatch-unsafe'), swatch('swatch-bang', '!'), this.legendUnsafe]),
    ]);

    this.root.append(
      el('div', 'map-page', {}, [
        el('header', 'map-header', {}, [el('div', 'map-heading', {}, [this.title, this.sub]), this.back]),
        this.canvas,
        legend,
      ]),
    );
    this.root.hidden = true;
    this.root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') handlers.onBack();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Opens the map for a finished game. `walked` is every state the player passed through, as keys. */
  open(walked: readonly string[]): void {
    this.walked = [...walked];
    this.shortest = shortestRouteNear(this.level, this.walked);
    this.root.hidden = false;
    this.root.scrollTop = 0;
    this.refresh();
    this.back.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
    this.canvas.replaceChildren();
  }

  /** Redraws for the current language and window shape. */
  refresh(): void {
    if (!this.isOpen) return;
    this.tall = window.innerWidth < 600 && window.innerHeight > window.innerWidth;
    this.root.classList.toggle('is-tall', this.tall);
    setText(this.title, 'mapTitle');
    setText(this.sub, 'mapSub');
    this.backLabel.textContent = say('back');
    setText(this.legendYours, 'yourPath', { n: this.walked.length - 1 });
    setText(this.legendShortest, 'shortest', { n: this.shortest.length - 1 });
    setText(this.legendUnsafe, 'notSafe');
    this.draw();
  }

  // ------------------------------------------------------------- drawing --

  private draw(): void {
    const geometry = this.tall ? TALL : WIDE;
    const { cols, rows } = this.slots;
    const [spanX, spanY] = geometry.tall
      ? [(rows - 1) * geometry.across, (cols - 1) * geometry.along]
      : [(cols - 1) * geometry.along, (rows - 1) * geometry.across];
    const width = geometry.originX + spanX + NODE_W + 18;
    const height = geometry.originY + spanY + NODE_H + 14;

    const box = (id: string): Box => boxAt(this.slots.slots[id], geometry);
    const visited = new Set(this.walked);

    // Which steps of the player's walk used each edge, and whether the shortest path uses it.
    const steps = new Map<string, number[]>();
    walkEdges(this.walked).forEach((id, index) => {
      steps.set(id, [...(steps.get(id) ?? []), index + 1]);
    });
    const shortestEdges = new Set(walkEdges(this.shortest));

    const lines: string[] = [];
    const badges: string[] = [];

    for (const deadEnd of this.map.deadEnds) {
      const line = gapBetween(box(deadEnd.from), box(deadEnd.id));
      lines.push(
        `<path d="${shifted(line, 0)}" stroke="${GREY}" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>`,
      );
    }

    for (const edge of this.map.edges) {
      const line = gapBetween(box(edge.a), box(edge.b));
      const mine = steps.get(edgeId(edge.a, edge.b)) ?? [];
      const onShortest = shortestEdges.has(edge.id);
      if (mine.length === 0 && !onShortest) {
        lines.push(`<path d="${shifted(line, 0)}" stroke="${GREY}" stroke-width="4" stroke-linecap="round"/>`);
        continue;
      }

      // A leg walked more than once gets one lane per walk; past five they share the last lane.
      const shown: (number | string)[] = mine.length > 5 ? [...mine.slice(0, 4), `+${mine.length - 4}`] : mine;
      const lanes = shown.length + (onShortest ? 1 : 0);
      const pitch = lanes <= 4 ? 16 : 56 / (lanes - 1);
      const offsetOf = (lane: number) => (lane - (lanes - 1) / 2) * pitch;
      const length = Math.hypot(line.x2 - line.x1, line.y2 - line.y1);
      const stagger = shown.length > 1 ? Math.min(20, Math.max(0, (length - 22) / 2)) : 0;

      shown.forEach((label, lane) => {
        const offset = offsetOf(lane);
        lines.push(`<path d="${shifted(line, offset)}" stroke="${ORANGE}" stroke-width="6" stroke-linecap="round"/>`);
        // Step numbers zigzag along the leg so neighbours don't sit on top of each other.
        const slide = (lane % 2 === 0 ? -1 : 1) * stagger;
        const ux = (line.x2 - line.x1) / length;
        const uy = (line.y2 - line.y1) / length;
        const cx = round((line.x1 + line.x2) / 2 + line.nx * offset + ux * slide);
        const cy = round((line.y1 + line.y2) / 2 + line.ny * offset + uy * slide);
        const small = String(label).length > 1;
        badges.push(
          `<g class="map-step"><circle cx="${cx}" cy="${cy}" r="10.5" fill="#FFFFFF" stroke="${ORANGE}" stroke-width="3"/>` +
            `<text x="${cx}" y="${cy}" font-size="${small ? 10.5 : 13}" text-anchor="middle" dominant-baseline="central">${label}</text></g>`,
        );
      });
      if (onShortest) {
        lines.push(
          `<path d="${shifted(line, offsetOf(lanes - 1))}" stroke="${INK}" stroke-width="4" stroke-dasharray="6 7" stroke-linecap="round"/>`,
        );
      }
    }

    const pictures: string[] = [];
    const labels: string[] = [];
    for (const node of this.map.nodes) {
      const at = box(node.key);
      const walkedHere = visited.has(node.key);
      pictures.push(this.picture(at, node.state, walkedHere ? 'visited' : 'safe', [], node.isStart, node.isGoal));
      if (node.isStart) labels.push(this.label(at, say('start'), geometry));
      if (node.isGoal) {
        labels.push(this.label(at, say('home'), geometry));
        labels.push(
          `<g transform="translate(${at.x + NODE_W - 18} ${at.y - 16}) scale(1.25)"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" fill="#FFC83D" stroke="#D4941A" stroke-width="1.6" stroke-linejoin="round"/></g>`,
        );
      }
    }
    for (const deadEnd of this.map.deadEnds) {
      pictures.push(this.picture(box(deadEnd.id), deadEnd.state, 'unsafe', deadEnd.trouble, false, false));
    }

    const summary = say('mapSummary', { n: this.walked.length - 1, best: this.shortest.length - 1 });
    this.canvas.replaceChildren(
      fragment(
        `<svg class="map-svg" viewBox="0 0 ${width} ${height}" style="max-width:${width}px" role="group" aria-label="${attr(summary)}" focusable="false">` +
          `<g fill="none" aria-hidden="true">${lines.join('')}</g>` +
          pictures.join('') +
          `<g aria-hidden="true">${badges.join('')}${labels.join('')}</g>` +
          `</svg>`,
      ),
    );
    this.fitLabels();
  }

  /** One situation: left bank, river, right bank, everyone in their own fixed seat. */
  private picture(
    at: Box,
    state: State,
    kind: 'visited' | 'safe' | 'unsafe',
    trouble: readonly Trouble[],
    isStart: boolean,
    isGoal: boolean,
  ): string {
    const unsafe = kind === 'unsafe';
    const bankX = (bank: Bank) => (bank === 'left' ? 0 : NODE_W - BANK_W);
    const cell = (item: string) => {
      const [col, row] = this.skin[item].mapSeat;
      const pad = (BANK_W - 2 * ICON) / 2;
      const top = (NODE_H - 2 * ROW_H) / 2;
      return { x: bankX(state.where[item]) + pad + col * ICON, y: top + row * ROW_H };
    };

    const rings = trouble
      .map(({ threat, victim }) => {
        const a = cell(threat);
        const b = cell(victim);
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        const w = Math.max(a.x, b.x) + ICON - x;
        const h = Math.max(a.y, b.y) + ROW_H - y;
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="rgba(217,72,15,0.22)" stroke="${ORANGE}" stroke-width="2" stroke-dasharray="4 3"/>`;
      })
      .join('');

    const faces = this.level.items
      .map((item) => {
        const { x, y } = cell(item);
        return characterSvg(this.skin[item].drawing, 'neutral', `x="${x}" y="${y + (ROW_H - ICON) / 2}" width="${ICON}" height="${ICON}"`);
      })
      .join('');

    const frame = unsafe
      ? `<rect x="1.5" y="1.5" width="${NODE_W - 3}" height="${NODE_H - 3}" rx="14.5" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="7 5"/>`
      : `<rect x="2" y="2" width="${NODE_W - 4}" height="${NODE_H - 4}" rx="14" fill="none" stroke="${kind === 'visited' ? ORANGE : '#FFFFFF'}" stroke-width="4"/>`;

    const bang = unsafe
      ? `<circle cx="${NODE_W - 1}" cy="0" r="13" fill="${ORANGE}"/><text x="${NODE_W - 1}" y="0.5" font-size="18" font-weight="900" fill="#FFFFFF" text-anchor="middle" dominant-baseline="central">!</text>`
      : '';

    const names = (bank: Bank) => {
      const here = itemsOn(this.level, state, bank).map((item) => itemName(item));
      return here.length > 0 ? here.join(say('listJoin')) : say('nodeEmpty');
    };
    const spoken = [
      isStart ? `${say('start')}.` : '',
      isGoal ? `${say('home')}.` : '',
      unsafe ? say('nodeUnsafe') : '',
      kind === 'visited' ? say('nodeVisited') : '',
      say('nodeBanks', { left: names('left'), right: names('right') }),
    ]
      .filter(Boolean)
      .join(' ');

    return (
      `<g class="map-node map-node-${kind}" role="img" aria-label="${attr(spoken)}" transform="translate(${at.x} ${at.y})">` +
      (unsafe ? '' : `<rect y="4" width="${NODE_W}" height="${NODE_H}" rx="16" fill="rgba(34,50,74,0.22)"/>`) +
      `<rect width="${NODE_W}" height="${NODE_H}" rx="16" fill="${unsafe ? '#D5DDE3' : '#A5DD86'}"/>` +
      `<rect x="${BANK_W}" y="2" width="${NODE_W - 2 * BANK_W}" height="${NODE_H - 4}" fill="${unsafe ? '#9FB3C2' : '#58B7E8'}"/>` +
      rings +
      faces +
      frame +
      bang +
      `</g>`
    );
  }

  private label(at: Box, text: string, geometry: Geometry): string {
    // Wide: a tag above the left corner, clear of the line coming down from above.
    // Tall: there is no room beside the picture, so the tag sits on its top edge.
    const anchor = geometry.tall ? 'middle' : 'start';
    const x = geometry.tall ? at.x + NODE_W / 2 : at.x - 14;
    const y = geometry.tall ? at.y - 3 : at.y - 18;
    return `<g class="map-label" data-anchor="${anchor}"><rect x="${x}" y="${y - 12}" width="60" height="24" rx="12" fill="${INK}"/><text x="${x}" y="${y}" font-size="13" font-weight="800" fill="#FFFFFF" text-anchor="${anchor}" dominant-baseline="central">${attr(text)}</text></g>`;
  }

  /** Sizes each tag's pill to its text, which differs between languages. */
  private fitLabels(): void {
    for (const label of this.canvas.querySelectorAll<SVGGElement>('.map-label')) {
      const text = label.querySelector('text');
      const rect = label.querySelector('rect');
      if (!text || !rect) continue;
      let textWidth = 0;
      try {
        textWidth = text.getComputedTextLength();
      } catch {
        textWidth = 0;
      }
      if (!textWidth) textWidth = (text.textContent ?? '').length * 9;
      const width = textWidth + 20;
      const x = Number(text.getAttribute('x'));
      if (label.dataset.anchor === 'middle') {
        rect.setAttribute('x', String(round(x - width / 2)));
      } else {
        rect.setAttribute('x', String(round(x)));
        text.setAttribute('x', String(round(x + 10)));
      }
      rect.setAttribute('width', String(round(width)));
    }
  }
}
