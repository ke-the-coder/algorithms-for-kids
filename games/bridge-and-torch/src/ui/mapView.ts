/**
 * The puzzle map panel and its legend: every position as a small picture
 * (two banks, the stream, a coloured dot with its minutes for each friend on
 * the side they are on, the lantern with its glow), the fewest minutes to get
 * there in a white pill, every crossing as a faint line, the child's route in
 * thick orange and the quickest in green. Everything it draws comes from
 * `buildMap` in logic/.
 */
import { el, fragment } from '@shared/dom';
import { CHARACTERS, INK } from '../art/characters';
import { minutes, say, setText } from '../i18n';
import { DOT, PICTURE, buildMap, type MapLeg, type MapNode, type PuzzleMap } from '../logic/map';
import type { Level } from '../logic/levels';
import type { Crossing } from '../logic/rules';
import { friendsVar, richHtml, tripsHtml } from './cards';
import { setSvg, svgEl } from './svg';

const ORANGE = '#FF8F3F';
const GREEN = '#3DB37A';
const FAINT = '#BDB4DA';
const q = (v: number) => Math.round(v * 10) / 10;

function pictureNode(level: Level, node: MapNode): string {
  const n = level.minutes.length;
  const { across, light } = node.position;
  const slots = n === 3 ? [[-11.5, -11], [11.5, -11], [0, 11]] : n === 4 ? [[-11.5, -11], [11.5, -11], [-11.5, 11], [11.5, 11]] : [[-15, -11], [0, -11], [15, -11], [-8, 11], [8, 11]];
  const r = n <= 4 ? 10.5 : 7.6;
  const far = light === 'far';
  let s = '';
  s += '<rect x="-62" y="-27" width="124" height="58" rx="14" fill="#2B2850" opacity=".16"/>';
  s += '<rect x="-62" y="-29" width="124" height="58" rx="14" fill="#2B3266"/>';
  s += '<path d="M-48-29H-11V29H-48A14 14 0 0 1-62 15V-15A14 14 0 0 1-48-29Z" fill="#3E7362"/><path d="M48-29H11V29H48A14 14 0 0 0 62 15V-15A14 14 0 0 0 48-29Z" fill="#3E7362"/>';
  s += '<rect x="-11" y="-29" width="22" height="58" fill="#2D4F8E"/><rect x="-15" y="-3" width="30" height="6" rx="3" fill="#A0673F"/>';
  s += `<circle cx="${far ? 36 : -36}" cy="0" r="34" fill="url(#gMapGlow)"/>`;
  for (let i = 0; i < n; i += 1) {
    const side = (across >> i) & 1;
    const cx = (side ? 36 : -36) + slots[i][0];
    const cy = slots[i][1];
    const ox = (side ? -36 : 36) + slots[i][0];
    const m = level.minutes[i];
    s += `<circle cx="${ox}" cy="${cy}" r="${q(r - 1.5)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" stroke-dasharray="3 3"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${CHARACTERS[level.friends[i]].colour}" stroke="#fff" stroke-width="1.8"/>`;
    s += `<text x="${cx}" y="${q(cy + r * 0.42)}" text-anchor="middle" font-size="${q(m > 9 ? r * 1.08 : r * 1.3)}" fill="#fff">${m}</text>`;
  }
  s += `<g transform="translate(${far ? 49 : -49},-29)"><circle r="10.5" fill="#FFD24A" stroke="#fff" stroke-width="2.5"/><use href="#i-lantern" x="-7.5" y="-7.5" width="15" height="15"/></g>`;
  const frame = node.mine ? ORANGE : node.best ? GREEN : '#fff';
  const marked = node.mine || node.best;
  s += `<rect x="-62" y="-29" width="124" height="58" rx="14" fill="none" stroke="${frame}" stroke-width="${marked ? 5 : 2.5}"/>`;
  if (node.mine && node.best) s += `<rect x="-57.5" y="-24.5" width="115" height="49" rx="10" fill="none" stroke="${GREEN}" stroke-width="3"/>`;
  s += `<g transform="translate(0,29)"><rect x="-17" y="-10.5" width="34" height="21" rx="10.5" fill="#fff" stroke="${marked ? frame : '#C9C4DE'}" stroke-width="2.2"/><text y="5.5" text-anchor="middle" font-size="14.5" fill="${INK}">${node.minutes}</text></g>`;
  return s;
}

function dotNode(node: MapNode): string {
  return `<circle r="${DOT.radius}" fill="#fff" stroke="#C9C4DE" stroke-width="2.4"/><text y="5.5" text-anchor="middle" font-size="15" fill="${INK}">${node.minutes}</text>`;
}

function half(node: MapNode): number {
  return node.kind === 'picture' ? PICTURE.width / 2 : DOT.radius;
}

export class MapView {
  readonly element = el('div', 'mapview', { hidden: true });
  readonly legend = el('div', 'legend');
  private readonly heading = el('h2', '', { id: 'mapH' });
  private readonly sub = el('p');
  private readonly svg = svgEl('svg', { class: 'map', preserveAspectRatio: 'xMidYMid meet', role: 'img' });
  private readonly svgTitle = svgEl('title');
  private readonly group = svgEl('g');
  private readonly routes = el('div', 'sr-only');
  private level: Level | null = null;
  private mine: readonly Crossing[] = [];

  constructor() {
    this.element.setAttribute('role', 'region');
    this.element.setAttribute('aria-labelledby', 'mapH');
    this.svgTitle.id = 'mapTitleSvg';
    this.svg.setAttribute('aria-labelledby', 'mapTitleSvg');
    const defs = svgEl('defs');
    setSvg(defs, '<radialGradient id="gMapGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>');
    this.svg.append(this.svgTitle, defs, this.group);
    const head = el('div', 'maphead', {}, [this.heading, this.sub]);
    const scroll = el('div', 'mapscroll', {}, [this.svg]);
    this.element.append(head, scroll, this.routes);
  }

  show(level: Level, mine: readonly Crossing[]): void {
    this.level = level;
    this.mine = mine;
    this.element.hidden = false;
    this.draw();
  }

  hide(): void {
    this.element.hidden = true;
  }

  /** Draws (or redraws, after a language change) the map for the level and route last shown. */
  draw(): void {
    const level = this.level;
    if (!level) return;
    const map = buildMap(level, this.mine);
    setText(this.heading, 'mapTitle');
    const { kind, mineCrossings: k, mineMinutes: u, bestCrossings: k2, bestMinutes: b } = map.sentence;
    this.sub.replaceChildren(fragment(richHtml(kind === 'best' ? 'mapSubBest' : kind === 'same' ? 'mapSubSame' : 'mapSubDiff', { k, k2, u, b })));
    this.svgTitle.textContent = say('mapAlt', { N: map.nodes.length, u, b });
    this.svg.setAttribute('viewBox', `0 0 ${map.width} ${map.height}`);
    this.element.dataset.friends = String(level.minutes.length);
    setSvg(this.group, this.markup(level, map));
    this.drawLegend(map);
    this.routes.replaceChildren(
      el('p', '', {}, [`${say('legYou')}: ${map.mine.map((leg) => this.legWords(level, leg)).join(', ')}.`]),
      el('p', '', {}, [`${say('legBest')}: ${map.best.map((leg) => this.legWords(level, leg)).join(', ')}.`]),
    );
  }

  private legWords(level: Level, leg: MapLeg): string {
    const who = friendsVar(level, leg.crossing.group).text;
    return say(leg.crossing.dir === 'over' ? 'mapOver' : 'mapBack', { who, mm: minutes(leg.crossing.minutes) });
  }

  private markup(level: Level, map: PuzzleMap): string {
    const nodes = new Map(map.nodes.map((node) => [node.key, node]));
    const ends = (a: string, b: string): [number, number, number, number] => {
      const A = nodes.get(a)!;
      const B = nodes.get(b)!;
      const sg = B.x > A.x ? 1 : -1;
      return [A.x + sg * half(A), A.y, B.x - sg * half(B), B.y];
    };
    let s = `<g stroke="${FAINT}" stroke-width="2.2" stroke-linecap="round" fill="none">`;
    for (const line of map.lines) {
      const e = ends(line.from, line.to);
      s += `<path d="M${q(e[0])} ${q(e[1])}L${q(e[2])} ${q(e[3])}"/>`;
    }
    s += '</g>';
    for (const node of map.nodes) {
      s += `<g transform="translate(${q(node.x)},${q(node.y)})"${node.faded ? ' opacity=".45"' : ''}>${node.kind === 'picture' ? pictureNode(level, node) : dotNode(node)}</g>`;
    }
    const seg = (leg: MapLeg, colour: string, offset: number, width: number): { line: string; label: string } => {
      const e = ends(leg.from, leg.to);
      const dx = e[2] - e[0];
      const dy = e[3] - e[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * offset;
      const ny = (dx / len) * offset;
      const x1 = e[0] + nx;
      const y1 = e[1] + ny;
      const x2 = e[2] + nx;
      const y2 = e[3] + ny;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const line =
        `<path d="M${q(x1)} ${q(y1)}L${q(x2)} ${q(y2)}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>` +
        `<path transform="translate(${q(x2)},${q(y2)}) rotate(${q(angle)})" d="M-11-8 1 0-11 8" fill="none" stroke="${colour}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      const m = leg.crossing.minutes;
      const w = m > 9 ? 30 : 24;
      const label = `<g transform="translate(${q((e[0] + e[2]) / 2)},${q((e[1] + e[3]) / 2)})"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11" fill="#fff" stroke="${colour}" stroke-width="3"/><text y="5.5" text-anchor="middle" font-size="15" fill="${INK}">${m}</text></g>`;
      return { line, label };
    };
    let lines = '';
    let labels = '';
    // The quickest (green) under yours (orange); a shared crossing is drawn side by side, labelled once.
    for (const leg of map.best) {
      const part = seg(leg, GREEN, leg.shared ? 4.5 : 0, 5.5);
      lines += part.line;
      if (!leg.shared) labels += part.label;
    }
    for (const leg of map.mine) {
      const part = seg(leg, ORANGE, leg.shared ? -4.5 : 0, 7.5);
      lines += part.line;
      labels += part.label;
    }
    s += `<g fill="none">${lines}</g>${labels}`;
    for (const node of map.nodes) {
      if (!node.start && !node.home) continue;
      const label = say(node.start ? 'startLbl' : 'homeLbl');
      const w = (/[一-鿿]/.test(label) ? label.length * 15 : label.length * 8.6) + 22;
      s += `<g transform="translate(${q(node.x)},${q(node.y - PICTURE.height / 2 - 14)})"><rect x="${q(-w / 2)}" y="-13" width="${q(w)}" height="26" rx="13" fill="${INK}"/><text y="5" text-anchor="middle" font-size="14.5" fill="#fff">${label}</text></g>`;
    }
    return s;
  }

  private drawLegend(map: PuzzleMap): void {
    const lineChip = (colours: string[]) =>
      `<svg viewBox="0 0 52 34" aria-hidden="true">${colours
        .map((c, j) => {
          const y = colours.length > 1 ? 13 + j * 9 : 17;
          const w = c === ORANGE ? 7.5 : 5.5;
          return `<path d="M6 ${y}H40" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M38 ${y - 6}l7 6-7 6" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
        })
        .join('')}</svg>`;
    const mine = map.mine.map((leg) => leg.crossing);
    const best = map.best.map((leg) => leg.crossing);
    let markup = '';
    if (map.identical) {
      markup += `<span class="chip">${lineChip([ORANGE, GREEN])}<span>${say('legBoth')}</span>${tripsHtml(mine, true)}<i class="eq">=</i><span class="tot good">${map.sentence.mineMinutes}</span></span>`;
    } else {
      markup += `<span class="chip">${lineChip([ORANGE])}<span>${say('legYou')}</span>${tripsHtml(mine, true)}<i class="eq">=</i><span class="tot">${map.sentence.mineMinutes}</span></span>`;
      markup += `<span class="chip">${lineChip([GREEN])}<span>${say('legBest')}</span>${tripsHtml(best, true)}<i class="eq">=</i><span class="tot good">${map.sentence.bestMinutes}</span></span>`;
    }
    markup += `<span class="chip"><svg viewBox="0 0 52 34" aria-hidden="true"><rect x="9" y="7" width="34" height="20" rx="10" fill="#fff" stroke="#C9C4DE" stroke-width="2.2"/><text x="26" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="${INK}">3</text></svg><span>${richHtml('legNum')}</span></span>`;
    this.legend.replaceChildren(fragment(markup));
  }
}
