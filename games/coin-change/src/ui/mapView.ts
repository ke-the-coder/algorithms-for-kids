/**
 * The puzzle map, behind "See the map" after a win: the table that dynamic
 * programming fills in. One jar for every amount from 0 to 12 in a row, each
 * with an arc from the smaller jar it is built from; the child's payment in
 * thick orange hops from 0; and under the jars, the fewest coins for each
 * amount next to what biggest first would use, coral where it uses more.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { el, fragment } from '@shared/dom';
import { getLang, plain, writePhrases } from '@shared/i18n';
import { coin, INK, q } from '../art/coins';
import { jarArt } from '../art/scenery';
import { list, raw, say, setText, sumText } from '../i18n';
import { puzzleMap, type PuzzleMap } from '../logic/map';
import { setSvg } from './svg';

const ORANGE = '#FF8F3F';
const EDGE = '#8FB6CC';
const CORAL = '#EC5A43';

const X = (n: number) => 232 + n * 82;
const TOP = 292;
const JAR_BASE = 400;

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg: SVGSVGElement;
  private coins: readonly number[] = [];
  private price = 0;
  private paid: readonly number[] = [];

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

  show(coins: readonly number[], price: number, paid: readonly number[]): void {
    this.coins = coins;
    this.price = price;
    this.paid = paid;
    this.draw();
    requestAnimationFrame(() => {
      this.scroller.scrollLeft = 0;
      this.scroller.scrollTop = 0;
    });
  }

  /** Redraws in the current language. */
  draw(): void {
    if (!this.coins.length) return;
    const map = puzzleMap(this.coins, this.price, this.paid);
    setText(this.title, 'mapTitle');
    const lead = raw('mapSub');
    const tail = map.greedyAlwaysFewest ? raw('mapSubEveryday') : '';
    if (getLang() === 'en') this.sub.textContent = plain(tail ? `${lead} ${tail}` : lead);
    else writePhrases(this.sub, tail ? `${lead}|${tail}` : lead);
    const sorted = map.coins.slice().reverse();
    const worse = map.jars.filter((jar) => jar.worse).map((jar) => jar.n);
    const alt = [
      say('mapAlt', { list: list(sorted), m: map.limit }),
      worse.length ? say('mapAltWorse', { list: list(worse) }) : say('mapAltNone'),
      say('mapAltYou', { p: this.price, list: sumText(this.paid) }),
    ].join(' ');
    this.svg.setAttribute('aria-label', alt);
    // Tall enough for the longest arc and the coin on top of it, and for the biggest-first bubbles below.
    const longest = Math.max(...map.jars.map((jar) => (jar.arc ? jar.n - jar.arc.from : 0)), ...map.hops.map((hop) => hop.to - hop.from));
    const top = Math.min(132, TOP - arcHeight(longest) - 34);
    this.svg.setAttribute('viewBox', `92 ${top} ${X(map.limit) + 60 - 92} ${536 - top}`);
    setSvg(this.svg, drawMap(map));
    this.drawLegend(map);
  }

  private drawLegend(map: PuzzleMap): void {
    const chip = (picture: string, words: string) => {
      const node = el('span', 'chip');
      node.append(fragment(`<svg viewBox="0 0 52 34" aria-hidden="true" focusable="false">${picture}</svg>`));
      const label = el('span');
      label.textContent = words;
      node.append(label);
      return node;
    };
    const arc = 'M8 28Q26 -10 44 28';
    const jar = `<g transform="translate(26,33) scale(.31)">${jarArt(5, [4, 1])}</g>`;
    const one = `<path d="${arc}" fill="none" stroke="${EDGE}" stroke-width="4" stroke-linecap="round"/><path d="M44 28l-7.5-4.5 6.5-2.5" fill="none" stroke="${EDGE}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(26,9)">${coin(3, 8)}</g>`;
    const yours = `<path d="${arc}" fill="none" stroke="${ORANGE}" stroke-width="8" stroke-linecap="round"/><path d="${arc}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 7"/><g transform="translate(26,9)">${coin(this.paid[0] ?? 3, 8)}</g>`;
    const greedy = `<rect x="9" y="6" width="34" height="22" rx="11" fill="${CORAL}" stroke="#fff" stroke-width="2.5"/><text x="26" y="22.5" text-anchor="middle" font-size="15" font-weight="900" fill="#fff">3</text>`;
    const chips = [chip(jar, say('legJar')), chip(one, say('legArc')), chip(yours, say('legPath', { p: this.price, list: sumText(this.paid) }))];
    if (!map.greedyAlwaysFewest) chips.push(chip(greedy, say('legGreedy')));
    this.legend.replaceChildren(...chips);
  }
}

/** How high an arc rises over a span of jars: longer spans rise higher, so their coins don't sit on each other. */
const arcHeight = (span: number) => 24 + 28 * span;

function arcPath(from: number, to: number): { d: string; apex: [number, number]; angle: number } {
  const H = arcHeight(to - from);
  const x1 = X(from);
  const x2 = X(to);
  const mx = (x1 + x2) / 2;
  return {
    d: `M${x1} ${TOP}Q${mx} ${TOP - 2 * H} ${x2} ${TOP}`,
    apex: [mx, TOP - H],
    angle: (Math.atan2(2 * H, (x2 - x1) / 2) * 180) / Math.PI,
  };
}

function drawArc(from: number, to: number, colour: string, width: number, dashed: boolean): string {
  const a = arcPath(from, to);
  let s = `<path d="${a.d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;
  if (dashed) s += `<path d="${a.d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/>`;
  s += `<path transform="translate(${X(to)},${TOP}) rotate(${q(a.angle)})" d="M-13-8 0 0-13 8" fill="none" stroke="${colour}" stroke-width="${width > 6 ? 5 : 4}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s;
}

function chipAt(from: number, to: number, value: number, r: number): string {
  const [x, y] = arcPath(from, to).apex;
  return `<g transform="translate(${q(x)},${q(y)})">${coin(value, r)}</g>`;
}

function drawMap(map: PuzzleMap): string {
  // A jar's own arc is drawn orange when the child hopped along it.
  const mine = new Set(map.hops.filter((hop) => hop.onArc).map((hop) => hop.to));
  let others = '';
  let otherCoins = '';
  let yours = '';
  let yourCoins = '';
  for (const jar of map.jars) {
    if (!jar.arc || mine.has(jar.n)) continue;
    others += drawArc(jar.arc.from, jar.n, EDGE, 5, false);
    otherCoins += chipAt(jar.arc.from, jar.n, jar.arc.coin, 14);
  }
  // The child's hops, in thick orange: their own arcs where they took one, new arcs where they didn't.
  for (const hop of map.hops) {
    yours += drawArc(hop.from, hop.to, ORANGE, 9, true);
    yourCoins += chipAt(hop.from, hop.to, hop.coin, 16);
  }
  // Arcs first, the coins on them after (yours last), so no coin hides under a line.
  let s = others + yours + otherCoins + yourCoins;
  s += `<rect x="${X(map.price) - 41}" y="276" width="82" height="170" rx="20" fill="rgba(255,143,63,.12)" stroke="${ORANGE}" stroke-width="5"/>`;
  s += `<text x="178" y="434" text-anchor="end" font-size="17" fill="${INK}">${escapeText(say('rowFew'))}</text>`;
  const greedyLines = raw('rowGreedy').split('|');
  greedyLines.forEach((line, k) => {
    s += `<text x="178" y="${478 - (greedyLines.length - 1) * 10 + k * 20}" text-anchor="end" font-size="16" fill="#5E5A82">${escapeText(line)}</text>`;
  });
  for (const jar of map.jars) {
    const x = X(jar.n);
    s += `<g transform="translate(${x},${JAR_BASE})">${jarArt(jar.n, jar.coins, { label: jar.n === map.price ? '#D9651C' : INK })}</g>`;
    s += `<g transform="translate(${x},428)"><rect x="-19" y="-13" width="38" height="26" rx="13" fill="#3DB37A" stroke="#fff" stroke-width="2.5"/><text y="6" text-anchor="middle" font-size="16" fill="#fff">${jar.fewest}</text></g>`;
    s += `<g transform="translate(${x},472)"><rect x="-19" y="-13" width="38" height="26" rx="13" fill="${jar.worse ? CORAL : '#C9C4DE'}" stroke="#fff" stroke-width="2.5"/><text y="6" text-anchor="middle" font-size="16" fill="#fff">${jar.greedy.length}</text></g>`;
    if (jar.worse) {
      const n = jar.greedy.length;
      const gx = x - (n - 1) * 12;
      s += `<rect x="${gx - 17}" y="494" width="${(n - 1) * 24 + 34}" height="32" rx="16" fill="#FDE7E2" stroke="${CORAL}" stroke-width="2" stroke-dasharray="5 4"/>`;
      jar.greedy.forEach((v, i) => {
        s += `<g transform="translate(${gx + i * 24},510)">${coin(v, 11)}</g>`;
      });
    }
  }
  return s;
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
