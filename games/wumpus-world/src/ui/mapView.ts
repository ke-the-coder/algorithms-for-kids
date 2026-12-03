/**
 * The clue map, behind "See the map" after a win: a truth table drawn as
 * pictures. Columns are every way the cave could have been (one table for the
 * holes and, from level 2, one for Rumbles); rows are the rooms Pip entered,
 * in order; a coral ✗ marks the row whose clue ruled each column out, and the
 * columns that fit every clue run to the bottom in gold, where the real cave
 * is drawn with a star.
 *
 * A table with more than 12 columns draws each one as a thin bar with a small
 * ✗ dot, and pictures only for the survivors. Everything drawn comes from
 * logic/map.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { getLang, writePhrases } from '@shared/i18n';
import { miniCave } from '../art/cave';
import { INK } from '../art/characters';
import { STAR_PATH, q } from '../art/props';
import { roomKey } from '../logic/grid';
import type { Cave, Level } from '../logic/levels';
import { clueMap, type MapTable } from '../logic/map';
import type { Clue, Fact } from '../logic/notebook';
import { raw, say, type StringKey } from '../i18n';
import { setSvg } from './svg';

const CORAL = '#EC5A43';
const GREEN = '#3DB37A';
const GOLD = '#F2B417';
const LILAC = '#B4ACD3';

const HY = 24;
const DY = 76;
/** A picture column's width. */
const PW = 100;
/** Tables with more columns than this draw thin bars. */
const MAX_PICTURES = 12;

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A rough width for a label pill, in map units. */
function labelWidth(text: string, size: number): number {
  const wide = getLang() === 'zh' ? 1.02 : 0.54;
  return text.length * size * wide + 26;
}

function pill(x: number, y: number, text: string, anchor: 'middle' | 'start' = 'middle'): string {
  const width = labelWidth(text, 16);
  const left = anchor === 'middle' ? x - width / 2 : x;
  return `<rect x="${q(left)}" y="${y - 16}" width="${q(width)}" height="32" rx="16" fill="${INK}"/><text x="${q(left + width / 2)}" y="${y + 6}" text-anchor="middle" font-size="16" fill="#fff">${escapeText(text)}</text>`;
}

const check = (x: number, y: number, r = 14) =>
  `<g transform="translate(${q(x)},${q(y)})"><circle r="${r}" fill="${GREEN}" stroke="#fff" stroke-width="3"/><path d="m${q(-r * 0.43)} ${q(r * 0.04)} ${q(r * 0.29)} ${q(r * 0.29)} ${q(r * 0.57)}-${q(r * 0.6)}" fill="none" stroke="#fff" stroke-width="${q(r * 0.26)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

const cross = (x: number, y: number, r = 19) =>
  `<g transform="translate(${q(x)},${q(y)})"><circle r="${r}" fill="${CORAL}" stroke="#fff" stroke-width="${r > 10 ? 3.5 : q(Math.min(2, r * 0.35))}"/><path d="M${q(-r * 0.37)} ${q(-r * 0.37)} ${q(r * 0.37)} ${q(r * 0.37)}M${q(r * 0.37)} ${q(-r * 0.37)} ${q(-r * 0.37)} ${q(r * 0.37)}" stroke="#fff" stroke-width="${q(Math.max(2, r * 0.24))}" stroke-linecap="round"/></g>`;

const star = (x: number, y: number, scale: number) =>
  `<path transform="translate(${q(x)},${q(y)}) scale(${scale})" fill="#FFD24A" stroke="#D9A514" stroke-width="1.4" stroke-linejoin="round" d="${STAR_PATH}"/>`;

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg: SVGSVGElement;
  private level: Level | null = null;
  private cave: Cave | null = null;
  private facts: readonly Fact[] = [];
  private size = { w: 1000, h: 700 };

  constructor() {
    const head = el('div', 'maphead');
    head.append(this.title, this.sub);
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('id', 'map');
    this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMin meet');
    this.scroller.append(this.svg);
    this.element.append(head, this.scroller);
  }

  show(level: Level, cave: Cave, facts: readonly Fact[]): void {
    this.level = level;
    this.cave = cave;
    this.facts = facts;
    this.draw();
    requestAnimationFrame(() => {
      this.fit();
      this.scroller.scrollTop = 0;
      this.scroller.scrollLeft = 0;
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    const { level, cave } = this;
    if (!level || !cave) return;
    const map = clueMap(level, cave, this.facts);
    const many = map.tables.some((table) => table.columns.length > MAX_PICTURES);
    writePhrases(this.title, raw('mapTitle'));
    writePhrases(this.sub, raw(many ? 'mapSubMany' : 'mapSub'));
    const columns = map.tables.reduce((sum, table) => sum + table.columns.length, 0);
    const left = map.tables.reduce((sum, table) => sum + table.survivors.length, 0);
    this.svg.setAttribute('aria-label', say('mapAlt', { cols: columns, rows: map.rows.length, left }));
    const { markup, width, height } = drawMap(level, map.rows, map.tables);
    this.size = { w: width, h: height };
    this.svg.setAttribute('viewBox', `0 0 ${q(width)} ${q(height)}`);
    setSvg(this.svg, markup);
    this.drawLegend();
    this.fit();
  }

  /** Scales the map to fit the panel where it can, and lets the panel scroll where it can't. */
  fit(): void {
    const box = this.scroller.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const fitScale = Math.min(box.width / this.size.w, box.height / this.size.h);
    const scale = Math.min(1.1, Math.max(0.56, fitScale));
    this.svg.style.width = `${Math.round(this.size.w * scale)}px`;
    this.svg.style.height = `${Math.round(this.size.h * scale)}px`;
  }

  private drawLegend(): void {
    const chip = (picture: string, key: StringKey) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 48 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const words = el('span');
      writePhrases(words, raw(key));
      node.append(words);
      return node;
    };
    const mini = miniCave(3, { kind: 'hole', holes: [[1, 1]], cell: 9 });
    this.legend.replaceChildren(
      chip(`<g transform="translate(10,3)">${mini.svg}</g>`, 'legCave'),
      chip(check(24, 17, 12), 'legFit'),
      chip(cross(24, 17, 13), 'legOut'),
      chip(star(24, 18, 1.15), 'legReal'),
    );
  }
}

interface Laid {
  readonly table: MapTable;
  /** Each column's x, in drawing order. */
  readonly xs: number[];
  readonly thin: boolean;
  /** The gap between two thin columns. */
  readonly step: number;
  readonly left: number;
  readonly right: number;
}

function drawMap(level: Level, rows: readonly Fact[], tables: readonly MapTable[]): { markup: string; width: number; height: number } {
  const size = level.size;
  const headCell = size === 3 ? 26 : size === 4 ? 19 : 15;
  const headW = size * headCell + 8;
  const rowCell = size === 3 ? 15 : size === 4 ? 12 : 10;
  const bigCell = size === 3 ? 30 : size === 4 ? 23 : 18;
  const Y0 = HY + headW + 66;
  const bottom = Y0 + (rows.length - 1) * DY;

  // Lay the tables out left to right after the row labels.
  const laid: Laid[] = [];
  let x = 300;
  for (const table of tables) {
    const thin = table.columns.length > MAX_PICTURES;
    // Thin columns share about 1,100 units, so even 253 of them leave the survivors in view.
    const thinCount = table.columns.length - table.survivors.length;
    const step = Math.max(3.5, Math.min(13, 1100 / Math.max(1, thinCount)));
    const xs: number[] = [];
    let cursor = x;
    table.columns.forEach((column, index) => {
      const wide = !thin || column.out < 0;
      const previousWide = index > 0 && (!thin || table.columns[index - 1].out < 0);
      let gap = PW;
      if (thin && !wide && !previousWide) gap = step;
      else if (thin && wide !== previousWide) gap = PW / 2 + 13;
      if (index > 0) cursor += gap;
      xs.push(cursor);
    });
    const right = xs[xs.length - 1];
    laid.push({ table, xs, thin, step, left: x, right });
    x = right + 190;
  }
  const width = laid[laid.length - 1].right + 110;

  const clues = new Map<string, Clue>();
  let s = '';
  // Row bands.
  for (let index = 0; index < rows.length; index += 1) {
    s += `<rect x="12" y="${Y0 + index * DY - DY / 2 + 5}" width="${q(width - 24)}" height="${DY - 10}" rx="22" fill="${index % 2 ? '#fff' : '#FFF2D6'}" opacity=".8"/>`;
  }

  for (const { table, xs, thin, step, right } of laid) {
    const first = xs[0];
    const label =
      table.kind === 'rumbles'
        ? say('mapMonTable', { m: table.columns.length })
        : tables.length === 1
          ? say('mapCaves', { m: table.columns.length })
          : say(level.holes > 1 ? 'mapHolesTable' : 'mapHoleTable', { m: table.columns.length });
    // Column lines: lilac down to the ✗, gold all the way for a column that fits every clue.
    table.columns.forEach((column, index) => {
      const cx = xs[index];
      const y1 = thin && column.out >= 0 ? HY + headW * 0.45 : HY + headW + 6;
      const y2 = column.out < 0 ? bottom + 46 : Y0 + column.out * DY;
      if (column.out < 0) {
        s += `<path d="M${q(cx)},${q(y1)}V${q(y2)}" stroke="${GOLD}" stroke-width="12" stroke-linecap="round"/><path d="M${q(cx)},${q(y1)}V${q(y2)}" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 11"/>`;
      } else {
        s += `<path d="M${q(cx)},${q(y1)}V${q(y2)}" stroke="${LILAC}" stroke-width="${thin ? q(Math.min(3.5, step * 0.55)) : 6}" stroke-linecap="round"/>`;
      }
    });
    // Header: one picture per way the cave could be (only the survivors, for thin tables), and the table's label.
    if (thin) {
      const thinCount = table.columns.length - table.survivors.length;
      const thinRight = thinCount ? xs[thinCount - 1] : first;
      s += pill(Math.max(first, (first + thinRight) / 2), HY + 12, label);
    } else {
      s += pill(tables.length === 1 ? 150 : first + (right - first) / 2, tables.length === 1 ? HY + 44 : HY - 4, label);
    }
    table.columns.forEach((column, index) => {
      if (thin && column.out >= 0) return;
      const picture = column.picture;
      const mini = miniCave(size, {
        kind: picture.kind,
        holes: picture.kind === 'hole' ? picture.at : [],
        rumbles: picture.kind === 'rumbles' ? picture.at[0] : null,
        cell: headCell,
      });
      const px = xs[index] - mini.w / 2;
      const top = tables.length === 1 ? HY : HY + 22;
      s +=
        `<rect x="${q(px)}" y="${top + 4}" width="${q(mini.w)}" height="${q(mini.w)}" rx="12" fill="${INK}" opacity=".14"/><g transform="translate(${q(px)},${top})">${mini.svg}</g>` +
        `<rect x="${q(px)}" y="${top}" width="${q(mini.w)}" height="${q(mini.w)}" rx="11" fill="none" stroke="${column.out < 0 ? GOLD : '#fff'}" stroke-width="${column.out < 0 ? 5 : 3}"/>`;
    });
  }

  // Rows: the room Pip walked into, its clue, and what it did to each column.
  rows.forEach((fact, index) => {
    const y = Y0 + index * DY;
    if (fact.kind === 'visit') clues.set(roomKey(fact.room), fact.clue);
    const mini = miniCave(size, {
      kind: level.rumbles ? 'both' : 'hole',
      clues,
      holes: fact.kind === 'found' && fact.what === 'hole' ? [fact.room] : [],
      rumbles: fact.kind === 'found' && fact.what === 'rumbles' ? fact.room : null,
      current: fact.room,
      cell: rowCell,
    });
    s += `<g transform="translate(40,${y})"><circle r="17" fill="#FF8F3F" stroke="#fff" stroke-width="3.5"/><text y="6.5" text-anchor="middle" font-size="18" fill="${INK}">${index + 1}</text></g>`;
    s += `<g transform="translate(68,${q(y - mini.w / 2)})">${mini.svg}</g>`;
    const tx = 68 + mini.w + 10;
    let words: StringKey;
    let colour = '#8C7458';
    const marks: string[] = [];
    if (fact.kind === 'found') {
      words = fact.what === 'hole' ? 'mapFell' : 'mapWoke';
      colour = CORAL;
    } else if (fact.clue.breeze && fact.clue.snore) {
      words = 'mapBoth';
      marks.push('tc-wind:#3E8DBA', 'tc-zzz:#7B5FD0');
      colour = '#2F7FA8';
    } else if (fact.clue.breeze) {
      words = 'mapBreeze';
      marks.push('tc-wind:#3E8DBA');
      colour = '#2F7FA8';
    } else if (fact.clue.snore) {
      words = 'mapSnore';
      marks.push('tc-zzz:#7B5FD0');
      colour = '#6A4FC0';
    } else {
      words = level.rumbles ? 'mapQuiet' : 'mapCalm';
    }
    let ix = tx;
    for (const mark of marks) {
      const [id, tint] = mark.split(':');
      s += `<use href="#${id}" x="${ix}" y="${y - (index ? 11 : 19)}" width="22" height="22" style="color:${tint}"/>`;
      ix += 24;
    }
    const label = say(words);
    const fontSize = label.length > 12 && getLang() === 'en' ? 14 : 16;
    s += `<text x="${ix + 2}" y="${y + (index ? 6 : -2)}" font-size="${fontSize}" fill="${colour}">${escapeText(label)}</text>`;
    if (index === 0) s += `<text x="${tx}" y="${y + 19}" font-size="14" fill="#8D87A8">${escapeText(say('mapStart'))}</text>`;

    for (const { table, xs, thin, step, right } of laid) {
      let left = 0;
      table.columns.forEach((column, j) => {
        if (column.out === index) s += thin ? cross(xs[j], y, Math.max(3, Math.min(6.5, step * 0.62))) : cross(xs[j], y);
        else if (column.out < 0 || column.out > index) {
          left += 1;
          if (!thin || column.out < 0) s += check(xs[j], y);
        }
      });
      s += `<text x="${q(right + 30)}" y="${y + 6}" font-size="17" fill="${left === 1 ? '#B8860B' : INK}">${escapeText(say('mapLeft', { m: left }))}</text>`;
    }
  });

  // At the bottom: the columns that made it, with all their clues. The real cave gets the gold frame and the star.
  let height = bottom + 50;
  for (const { table, xs } of laid) {
    const survivors = table.columns.map((column, index) => ({ column, x: xs[index] })).filter(({ column }) => column.out < 0);
    const ry = bottom + 50;
    let lowest = ry;
    survivors.forEach(({ column, x: cx }) => {
      const picture = column.picture;
      const mini = miniCave(size, {
        kind: picture.kind,
        clues,
        holes: picture.kind === 'hole' ? picture.at : [],
        rumbles: picture.kind === 'rumbles' ? picture.at[0] : null,
        cell: survivors.length > 1 ? headCell : bigCell,
      });
      const rx = cx - mini.w / 2;
      if (column.real) {
        s += `<rect x="${q(rx - 6)}" y="${ry - 6}" width="${q(mini.w + 12)}" height="${q(mini.w + 12)}" rx="16" fill="#FFF3C4" stroke="${GOLD}" stroke-width="6"/>`;
      } else {
        s += `<rect x="${q(rx - 4)}" y="${ry - 4}" width="${q(mini.w + 8)}" height="${q(mini.w + 8)}" rx="14" fill="#fff" stroke="#E8D9A8" stroke-width="3"/>`;
      }
      s += `<g transform="translate(${q(rx)},${ry})">${mini.svg}</g>`;
      if (column.real) {
        s += star(rx + mini.w + 4, ry - 4, 1.9);
        if (survivors.length === 1) s += `<text x="${q(rx + mini.w + 30)}" y="${q(ry + mini.w / 2 + 6)}" font-size="19" fill="#B8860B">${escapeText(say('mapReal'))}</text>`;
      }
      lowest = Math.max(lowest, ry + mini.w + 12);
    });
    if (survivors.length > 1) {
      const labelX = survivors[survivors.length - 1].x + 70;
      s += `<text x="${q(labelX)}" y="${ry + 22}" font-size="18" fill="#B8860B">${escapeText(say('mapReal'))} ★</text>`;
      s += `<text x="${q(survivors[0].x - 40)}" y="${q(lowest + 28)}" font-size="17" fill="${INK}">${escapeText(say('mapNotNeeded'))}</text>`;
      lowest += 40;
    }
    height = Math.max(height, lowest + 30);
  }
  // Room on the right for the last table's "The real cave" label.
  const lastTable = laid[laid.length - 1];
  const lastX = lastTable.xs[lastTable.xs.length - 1];
  const labelEnd = lastX + (lastTable.table.survivors.length > 1 ? 70 : bigCell * size / 2 + 34) + labelWidth(say('mapReal'), 19);
  return { markup: s, width: Math.max(width, labelEnd), height };
}
