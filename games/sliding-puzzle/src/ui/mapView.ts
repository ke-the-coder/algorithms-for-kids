/**
 * The puzzle map panel, its comparison of Owl's looks, and its legend. The
 * ways to stand are drawn in columns by slides to the photo, with the photo
 * on the right: little pictures on 2×2, dots on 2×3 and 3×3. Every slide
 * between drawn ways is a faint line; the child's route is orange, the
 * quickest green, and the ways Owl looked at purple. Everything it draws
 * comes from `buildMap` in logic/; this only scales it to the screen.
 */
import { el, fragment } from '@shared/dom';
import { INK, q } from '../art/characters';
import { miniBoard } from '../art/scenery';
import { getLang, num, say, setText } from '../i18n';
import { buildMap, type MapLeg, type PuzzleMap } from '../logic/map';
import type { Level } from '../logic/levels';
import { photoBoard, startBoard, type Slide } from '../logic/rules';
import { richHtml, trailHtml } from './cards';
import { setSvg, svgEl } from './svg';

const ORANGE = '#FF8F3F';
const GREEN = '#3DB37A';
const PLUM = '#7C67D0';
const DOT = '#B9B0DA';
const FAINT = '#C9C2E3';

function tag(x: number, y: number, label: string): string {
  const w = (getLang() === 'zh' ? label.length * 15 : label.length * 8.8) + 24;
  return `<g transform="translate(${q(x)},${q(y)})"><rect x="${q(-w / 2)}" y="-13" width="${q(w)}" height="26" rx="13" fill="${INK}"/><text y="5" text-anchor="middle" font-size="14.5" fill="#fff">${label}</text></g>`;
}

export class MapView {
  readonly element = el('div', 'mapview', { hidden: true, role: 'region', 'aria-labelledby': 'mapH' });
  readonly legend = el('div', 'legend');
  private readonly heading = el('h2', '', { id: 'mapH' });
  private readonly sub = el('p');
  private readonly compare = el('div', 'srch');
  private readonly scroll = el('div', 'mapscroll');
  private readonly svg = svgEl('svg', { class: 'map', preserveAspectRatio: 'xMidYMid meet', role: 'img' });
  private readonly svgTitle = svgEl('title');
  private readonly group = svgEl('g');
  private level: Level | null = null;
  private route: readonly Slide[] = [];

  constructor() {
    this.svgTitle.id = 'mapTitleSvg';
    this.svg.setAttribute('aria-labelledby', 'mapTitleSvg');
    this.svg.append(this.svgTitle, this.group);
    this.scroll.append(this.svg);
    const head = el('div', 'maphead', {}, [el('div', 'maptext', {}, [this.heading, this.sub]), this.compare]);
    this.element.append(head, this.scroll);
  }

  show(level: Level, route: readonly Slide[]): void {
    this.level = level;
    this.route = route;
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
    const map = buildMap(level, this.route);
    setText(this.heading, 'mapTitle');
    const { footprints: f, used: u, quickest: b } = map.sentence;
    const first =
      map.kind === 'pics'
        ? richHtml('mapSubPic', { N: num(map.total) })
        : map.kind === 'big'
          ? richHtml('mapSubBig', { N: num(map.total) })
          : map.kind === 'some'
            ? richHtml('mapSubSome', { n: num(map.nodes.length), N: num(map.total) })
            : richHtml('mapSubDot', { N: num(map.total) });
    this.sub.replaceChildren(fragment(`${first} ${richHtml(u === b ? 'mapSubBest' : 'mapSubDiff', { f, u, b })}`));
    this.svgTitle.textContent = say('mapAlt', { u, b });
    this.drawCompare(map);
    this.drawMap(level, map);
    this.drawLegend(map);
  }

  private drawCompare(map: PuzzleMap): void {
    const { footprints: a, notInPlace: b, none: c } = map.looks;
    const most = Math.max(a, b, c);
    const row = (key: 'srchFoot' | 'srchHome' | 'srchNone', n: number, on: boolean) =>
      `<div class="srow${on ? ' on' : ''}"><span>${on ? '<i class="sdot"></i>' : ''}${say(key)}</span><s style="width:${Math.max(3, Math.round((100 * n) / most))}%"></s><b>${num(n)}</b></div>`;
    this.compare.replaceChildren(fragment(`<h3>${say('srchT')}</h3>${row('srchFoot', a, true)}${row('srchHome', b, false)}${row('srchNone', c, false)}`));
  }

  private drawMap(level: Level, map: PuzzleMap): void {
    const pics = map.kind === 'pics';
    const dmax = map.columns - 1;
    const DX = pics ? 118 : dmax > 11 ? 58 : 84;
    const DY = pics ? 96 : map.tallest > 24 ? 12 : map.tallest > 12 ? 19 : 26;
    const R0 = pics ? 0 : Math.max(3.4, Math.min(6.5, DY * 0.3));
    const mw = pics ? 60 : level.rows === 3 ? 54 : 60;
    const mh = (mw * level.rows) / level.cols;
    const PAD = pics ? 70 : 40;
    const pos = new Map<string, { x: number; y: number }>();
    for (const node of map.nodes) pos.set(node.key, { x: PAD + (dmax - node.column) * DX, y: node.row * DY });

    let s = `<g stroke="${FAINT}" stroke-width="${pics ? 3 : DY < 14 ? 1.3 : 2}" stroke-linecap="round" fill="none">`;
    for (const line of map.lines) {
      const a = pos.get(line.from)!;
      const b = pos.get(line.to)!;
      s += `<path d="M${q(a.x)} ${q(a.y)}L${q(b.x)} ${q(b.y)}"/>`;
    }
    s += '</g>';
    // The quickest (green) under yours (orange); a shared slide runs side by side.
    const seg = (leg: MapLeg, colour: string, offset: number) => {
      const A = pos.get(leg.from)!;
      const B = pos.get(leg.to)!;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * offset;
      const ny = (dx / len) * offset;
      return `<path d="M${q(A.x + nx)} ${q(A.y + ny)}L${q(B.x + nx)} ${q(B.y + ny)}" stroke="${colour}" stroke-width="${pics ? 7 : colour === ORANGE ? 6 : 5}" stroke-linecap="round"/>`;
    };
    const side = pics ? 4.5 : 3.2;
    let lines = '';
    for (const leg of map.best) lines += seg(leg, GREEN, leg.shared ? side : 0);
    for (const leg of map.mine) lines += seg(leg, ORANGE, leg.shared ? -side : 0);
    s += `<g fill="none">${lines}</g>`;

    for (const node of map.nodes) {
      const p = pos.get(node.key)!;
      const onRoute = node.mine || node.best;
      if (pics) {
        s += `<g transform="translate(${q(p.x)},${q(p.y)})">${miniBoard(level, node.board, mw, node.mine ? ORANGE : node.best ? GREEN : null)}`;
        if (node.looked) s += `<circle cx="34" cy="-34" r="9" fill="${PLUM}" stroke="#fff" stroke-width="2.5"/>`;
        s += '</g>';
      } else {
        const r = onRoute ? R0 + 2 : node.looked ? R0 + 1 : R0;
        const fill = node.looked ? PLUM : onRoute ? '#fff' : DOT;
        const stroke = onRoute ? (node.mine ? ORANGE : GREEN) : '#fff';
        s += `<circle cx="${q(p.x)}" cy="${q(p.y)}" r="${q(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${onRoute ? 2.6 : 1}"/>`;
      }
    }

    // Start and the photo: tags, and off 2×2 a little picture each, set just outside the cloud of dots.
    const startNode = map.nodes.find((node) => node.start)!;
    const photoNode = map.nodes.find((node) => node.photo)!;
    const ps = pos.get(startNode.key)!;
    const pg = pos.get(photoNode.key)!;
    let top = 0;
    let bottom = 0;
    for (const p of pos.values()) {
      top = Math.min(top, p.y);
      bottom = Math.max(bottom, p.y);
    }
    let right: number;
    let tagLow = 0;
    if (pics) {
      const above = (p: { x: number; y: number }) => [...pos.values()].some((o) => o !== p && Math.abs(o.x - p.x) < 1 && o.y < p.y);
      for (const [p, key] of [
        [ps, 'startLbl'],
        [pg, 'photoLbl'],
      ] as const) {
        const low = above(p);
        const ty = p.y + (low ? 1 : -1) * (mh / 2 + 28);
        s += tag(p.x, ty, say(key));
        if (low) tagLow = Math.max(tagLow, ty + 16);
      }
      top = Math.min(top - mh / 2 - 44, ps.y - mh / 2 - 44);
      right = pg.x + mw / 2 + 20;
    } else {
      const columnTop = -((map.nodes.filter((node) => node.column === startNode.column).length - 1) / 2) * DY;
      const sy = columnTop - 26 - mh / 2;
      const gx = pg.x + R0 + 30 + mw / 2;
      s += `<path d="M${q(ps.x)} ${q(sy + mh / 2 + 6)}L${q(ps.x)} ${q(ps.y - R0 - 3)}" stroke="${ORANGE}" stroke-width="2.5" stroke-dasharray="4 4"/>`;
      s += `<g transform="translate(${q(ps.x)},${q(sy)})">${miniBoard(level, startBoard(level), mw, ORANGE)}</g>${tag(ps.x, sy - mh / 2 - 22, say('startLbl'))}`;
      s += `<path d="M${q(pg.x + R0 + 3)} ${q(pg.y)}H${q(gx - mw / 2 - 8)}" stroke="${GREEN}" stroke-width="2.5" stroke-dasharray="4 4"/>`;
      s += `<g transform="translate(${q(gx)},${q(pg.y)})">${miniBoard(level, photoBoard(level), mw, GREEN)}</g>${tag(gx, pg.y - mh / 2 - 22, say('photoLbl'))}`;
      top = Math.min(top - R0, sy - mh / 2 - 40);
      right = gx + mw / 2 + 16;
    }
    bottom += pics ? mh / 2 + 20 : R0 + 20;
    bottom = Math.max(bottom, tagLow + 12);
    setSvg(this.group, s);
    const VW = right;
    const VH = bottom - top;
    this.svg.setAttribute('viewBox', `0 ${q(top)} ${q(VW)} ${q(VH)}`);
    this.svg.style.setProperty('--mapw', `${q(Math.max(560, VW * (pics ? 0.95 : 0.9)))}px`);
    this.svg.style.setProperty('--maph', `${q(Math.max(260, VH * (pics ? 0.95 : 0.9)))}px`);
    // On a short screen the map scrolls: open it with the photo's row, where the routes run, in view.
    const at = (pg.y - top) / VH;
    requestAnimationFrame(() => {
      const sc = this.scroll;
      sc.scrollTop = Math.max(0, at * sc.scrollHeight - sc.clientHeight / 2);
      sc.scrollLeft = sc.scrollWidth;
    });
  }

  private drawLegend(map: PuzzleMap): void {
    const lineChip = (colours: string[]) =>
      `<svg viewBox="0 0 52 34" aria-hidden="true">${colours.map((c, j) => `<path d="M6 ${colours.length > 1 ? 13 + j * 9 : 17}H46" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/>`).join('')}</svg>`;
    const mine = map.mine.map((leg) => leg.slide);
    const best = map.best.map((leg) => leg.slide);
    const sum = (list: Slide[], good: boolean) => `<span class="sum">${trailHtml(list, true)}<i class="eq">=</i><span class="tot${good ? ' good' : ''}">${list.length}</span></span>`;
    let markup = '';
    if (map.identical) markup = `<span class="chip">${lineChip([ORANGE, GREEN])}<span>${say('legBoth')}</span>${sum(mine, true)}</span>`;
    else
      markup =
        `<span class="chip">${lineChip([ORANGE])}<span>${say('legYou')}</span>${sum(mine, mine.length === map.sentence.quickest)}</span>` +
        `<span class="chip">${lineChip([GREEN])}<span>${say('legBest')}</span>${sum(best, true)}</span>`;
    this.legend.replaceChildren(fragment(markup));
  }
}
