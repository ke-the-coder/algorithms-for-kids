/**
 * The puzzle map, behind "See the map" after a win: the search tree of
 * moving dragons in, top to bottom, with ✗ marks. Each board is one choice
 * and each row is the next dragon; ✗ marks the dead ends where the child went
 * back, and gold marks the ways that work. The child's own path is drawn in
 * thick orange and numbered; what they never tried is a dashed "?", so the
 * map shows the size of the search without giving away ways still to find.
 *
 * Everything drawn comes from logic/tree.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { getLang } from '@shared/i18n';
import { INK } from '../art/dragon';
import { STAR_PATH, miniBoard, q } from '../art/marks';
import { say, setText } from '../i18n';
import { keyOf, type Placement } from '../logic/rules';
import { childPath, searchTree, type SearchTree } from '../logic/tree';
import { setSvg } from './svg';

interface Look {
  /** Across, per leaf. */
  readonly unit: number;
  /** Down, per dragon. */
  readonly row: number;
  /** A board's size; 0 draws dots. */
  readonly tile: number;
  /** One cell of a board. */
  readonly cell: number;
  /** The smallest the map is drawn, in CSS pixels; the panel scrolls below that. */
  readonly minWidth: number;
  readonly minHeight: number;
}

const LOOKS: Readonly<Record<number, Look>> = {
  4: { unit: 192, row: 140, tile: 100, cell: 23, minWidth: 640, minHeight: 420 },
  5: { unit: 124, row: 132, tile: 96, cell: 17.6, minWidth: 1000, minHeight: 520 },
  6: { unit: 29, row: 84, tile: 0, cell: 0, minWidth: 900, minHeight: 440 },
};

const ORANGE = '#FF8F3F';
const CORAL = '#EC5A43';
const GOLD = '#F2B417';
const FAINT = '#B4ACD3';
const LEFT = 150;
const TOP = 104;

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
  private size = 4;
  private log: readonly Placement[] = [];
  private found: readonly Placement[] = [];
  private way: Placement | null = null;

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

  /**
   * `log`: the cliffs the child made this round, in order. `found`: every
   * way found on this level (earlier rounds' are drawn in full too). `way`:
   * the one found this round.
   */
  show(size: number, log: readonly Placement[], found: readonly Placement[], way: Placement | null): void {
    this.size = size;
    this.log = log;
    this.found = found;
    this.way = way;
    this.draw();
    // Where the panel scrolls (phones), start with the Start board in the middle.
    requestAnimationFrame(() => {
      this.scroller.scrollTop = 0;
      this.scroller.scrollLeft = Math.max(0, (this.scroller.scrollWidth - this.scroller.clientWidth) / 2);
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    const tree = searchTree(this.size);
    const look = LOOKS[this.size] ?? LOOKS[6];
    const path = childPath(tree, this.log);
    setText(this.title, 'mapTitle');
    setText(this.sub, look.tile ? 'mapSub' : 'mapSubDots');
    const dead = tree.nodes.filter((node) => node.dead !== null).length;
    const ways = tree.nodes.filter((node) => node.way).length;
    this.svg.setAttribute(
      'aria-label',
      say('mapAlt', { n: this.size, b: tree.nodes.length, d: dead, w: ways, r: path.order.size }),
    );
    this.svg.style.minWidth = `${look.minWidth}px`;
    this.svg.style.minHeight = `${look.minHeight}px`;
    const { markup, viewBox } = drawTree(tree, look, path.order, path.reached, this.found, this.way);
    this.svg.setAttribute('viewBox', viewBox);
    setSvg(this.svg, markup);
    this.drawLegend(look.tile === 0);
  }

  private drawLegend(dots: boolean): void {
    const chip = (picture: string, key: Parameters<typeof setText>[1]) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 48 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const words = el('span');
      setText(words, key);
      node.append(words);
      return node;
    };
    const board = miniBoard(4, [1, 3], { cell: 7 });
    const choice = dots
      ? `<circle cx="24" cy="17" r="9" fill="${ORANGE}" stroke="#fff" stroke-width="3"/>`
      : `<g transform="translate(10,1)">${board.svg}</g>`;
    const star = `<path fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" transform="translate(24,17) scale(1.15)" d="${STAR_PATH}"/>`;
    const yours =
      `<path d="M5 17h38" stroke="${ORANGE}" stroke-width="10" stroke-linecap="round"/><path d="M5 17h38" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/>` +
      `<circle cx="24" cy="17" r="10" fill="${ORANGE}" stroke="#fff" stroke-width="2.5"/><text x="24" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}">1</text>`;
    const deadEnd = `<circle cx="24" cy="17" r="13" fill="${CORAL}" stroke="#fff" stroke-width="3"/><path d="M19 12 29 22M29 12 19 22" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    const notYet = dots
      ? `<path d="M4 17h40" stroke="${FAINT}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9"/><circle cx="24" cy="17" r="8" fill="#fff" stroke="${FAINT}" stroke-width="2.5" stroke-dasharray="3 3"/>`
      : `<path d="M4 17h40" stroke="${FAINT}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9"/><rect x="13" y="4" width="22" height="26" rx="6" fill="#fff" stroke="${FAINT}" stroke-width="2.5" stroke-dasharray="4 4"/><text x="24" y="24" text-anchor="middle" font-size="16" font-weight="900" fill="#9D96C2">?</text>`;
    this.legend.replaceChildren(
      chip(choice, 'legChoice'),
      chip(yours, 'legPath'),
      chip(deadEnd, 'legDead'),
      chip(star, 'legWin'),
      chip(notYet, 'legNot'),
    );
  }
}

/** The whole tree as SVG markup, with the viewBox that fits it. */
function drawTree(
  tree: SearchTree,
  look: Look,
  order: ReadonlyMap<number, number>,
  reached: ReadonlySet<number>,
  found: readonly Placement[],
  way: Placement | null,
): { markup: string; viewBox: string } {
  const dots = look.tile === 0;
  const half = dots ? 12 : look.tile / 2;
  const left = dots ? 96 : LEFT;
  const at = (id: number) => ({ x: left + tree.nodes[id].x * look.unit, y: TOP + tree.nodes[id].depth * look.row });
  const foundKeys = new Set(found.map(keyOf));
  const wayKey = way ? keyOf(way) : '';
  let s = '';

  // Which dragon picks on each row.
  const head = dots ? 50 : 53;
  for (let depth = 1; depth <= tree.size; depth += 1) {
    s += `<use href="#nq-h${depth - 1}" x="${dots ? 16 : 0}" y="${TOP + depth * look.row - head * 0.42}" width="${head}" height="${q(head * 0.83)}"/>`;
  }

  // Lines: the child's thick and orange, the rest dashed.
  const bend = look.row * 0.33;
  for (const node of tree.nodes) {
    if (node.parent < 0) continue;
    const a = at(node.parent);
    const b = at(node.id);
    const d = `M${q(a.x)} ${q(a.y + half)}C${q(a.x)} ${q(a.y + half + bend)} ${q(b.x)} ${q(b.y - half - bend)} ${q(b.x)} ${q(b.y - half)}`;
    if (reached.has(node.id)) {
      s += `<path d="${d}" fill="none" stroke="${ORANGE}" stroke-width="${dots ? 7 : 12}" stroke-linecap="round"/>`;
      s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${dots ? 2.5 : 3.5}" stroke-linecap="round" stroke-dasharray="1 ${dots ? 8 : 11}"/>`;
    } else {
      s += `<path d="${d}" fill="none" stroke="${FAINT}" stroke-width="${dots ? 3 : 5}" stroke-linecap="round" stroke-dasharray="${dots ? '2 8' : '2 12'}"/>`;
    }
  }

  // Boards (or dots), then badges on top.
  let badges = '';
  for (const node of tree.nodes) {
    const p = at(node.id);
    const x = q(p.x - half);
    const y = q(p.y - half);
    const key = keyOf(node.placed);
    const earlier = node.way && foundKeys.has(key);
    const full = reached.has(node.id) || earlier;
    const thisWay = node.way && key === wayKey && reached.has(node.id);
    if (dots) {
      // A dot per choice; the child's carry their number inside.
      if (full) {
        const fill = node.way ? '#FFE27A' : node.dead !== null ? CORAL : ORANGE;
        s += `<circle cx="${q(p.x)}" cy="${q(p.y)}" r="${half}" fill="${fill}" stroke="${node.way ? GOLD : '#fff'}" stroke-width="3"/>`;
      } else {
        s += `<circle cx="${q(p.x)}" cy="${q(p.y)}" r="7.5" fill="#fff" fill-opacity=".7" stroke="${node.way ? '#E8C45A' : FAINT}" stroke-width="2.5" stroke-dasharray="3 3"/>`;
      }
    } else if (full) {
      const board = miniBoard(tree.size, node.placed, { cell: look.cell, dead: node.dead });
      const scale = look.tile / board.width;
      s += `<rect x="${x}" y="${q(p.y - half + 4)}" width="${look.tile}" height="${look.tile}" rx="13" fill="${INK}" opacity=".14"/>`;
      s += `<g transform="translate(${x},${y}) scale(${q(scale * 100) / 100})">${board.svg}</g>`;
      const frame = node.way ? GOLD : node.dead !== null ? CORAL : reached.has(node.id) ? ORANGE : FAINT;
      s += `<rect x="${x}" y="${y}" width="${look.tile}" height="${look.tile}" rx="13" fill="none" stroke="${frame}" stroke-width="${node.way ? 7 : 5}"/>`;
    } else {
      s += `<rect x="${x}" y="${y}" width="${look.tile}" height="${look.tile}" rx="13" fill="#fff" fill-opacity=".55" stroke="${node.way ? '#E8C45A' : FAINT}" stroke-width="3.5" stroke-dasharray="7 7"/>`;
      s += `<text x="${q(p.x)}" y="${q(p.y + look.tile * 0.15)}" text-anchor="middle" font-size="${q(look.tile * 0.42)}" fill="#9D96C2">?</text>`;
    }

    const corner = { x: p.x + half, y: p.y - half };
    const number = order.get(node.id);
    if (number !== undefined && dots) {
      const ink = node.dead !== null ? '#fff' : INK;
      badges += `<text x="${q(p.x)}" y="${q(p.y + 4.6)}" text-anchor="middle" font-size="${number > 99 ? 9.5 : 13}" fill="${ink}">${number}</text>`;
    } else if (number !== undefined) {
      badges += `<g transform="translate(${q(p.x - half - 19)},${q(p.y)})"><circle r="15" fill="${ORANGE}" stroke="#fff" stroke-width="3.5"/><text y="5.7" text-anchor="middle" font-size="17" fill="${INK}">${number}</text></g>`;
    }
    if (node.dead !== null && reached.has(node.id)) {
      const r = dots ? 7 : 17;
      badges += `<g transform="translate(${q(corner.x)},${q(corner.y)})"><circle r="${r}" fill="${CORAL}" stroke="#fff" stroke-width="${dots ? 2.5 : 3.5}"/><path d="M${-r * 0.35}${-r * 0.35} ${r * 0.35} ${r * 0.35}M${r * 0.35} ${-r * 0.35} ${-r * 0.35} ${r * 0.35}" stroke="#fff" stroke-width="${dots ? 3 : 4.5}" stroke-linecap="round"/></g>`;
    }
    if (node.way) {
      const scale = dots ? 0.85 : 1.9;
      if (full) {
        badges += `<path transform="translate(${q(corner.x)},${q(corner.y)}) scale(${scale})" fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="${STAR_PATH}"/>`;
        if (thisWay && !dots) {
          badges += `<rect x="${q(x - 7)}" y="${q(y - 7)}" width="${look.tile + 14}" height="${look.tile + 14}" rx="18" fill="none" stroke="#FFE27A" stroke-width="4" opacity=".9"/>`;
        }
      } else {
        badges += `<path transform="translate(${q(corner.x)},${q(corner.y)}) scale(${dots ? 0.8 : 1.6})" fill="#FFF3C4" stroke="#E8C45A" stroke-width="1.6" stroke-linejoin="round" stroke-dasharray="3 2" d="${STAR_PATH}"/>`;
      }
    }
    if (node.parent < 0) {
      const label = escapeText(say('startLbl'));
      const width = (getLang() === 'zh' ? label.length * 16 : label.length * 9) + 22;
      badges += `<g transform="translate(${q(p.x)},${q(p.y - half - 22)})"><rect x="${q(-width / 2)}" y="-14" width="${q(width)}" height="28" rx="14" fill="${INK}"/><text y="5.5" text-anchor="middle" font-size="15.5" fill="#fff">${label}</text></g>`;
    }
  }
  s += badges;

  const right = left + (tree.leaves.length - 1) * look.unit + half + 40;
  const top = TOP - half - 40;
  const bottom = TOP + tree.size * look.row + half + (dots ? 24 : 16);
  return { markup: s, viewBox: `0 ${top} ${Math.max(right, 640)} ${bottom - top}` };
}
