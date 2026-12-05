/**
 * The map, behind "See the map" on a result card: how good each square is at
 * each round of value iteration, the best signpost on each, the long-way
 * squares once the numbers settle, the child's own signposts in circles, and
 * "How is 34 worked out?" for the picked square.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { button, el, fragment } from '@shared/dom';
import { getLang } from '@shared/i18n';
import { icons } from '../art/icons';
import { FISH_BLUE, INK, glyph, q, rock } from '../art/props';
import { raw, say, setText, signed, type StringKey } from '../i18n';
import type { Signs } from '../logic/evaluate';
import type { Level } from '../logic/levels';
import { defaultSquare, mapAt, startGoesLong, sumFor } from '../logic/map';
import { STEP, same, type Square } from '../logic/rules';
import { TONE, toneOf } from './outcome';
import { setSvg, svgEl } from './svg';

const MX = 24;
const MY = 24;
const MW = 136;
const MH = 96;
const BOX = 260;

/** Cold blue, through cream, to warm orange: `u` is a value from 0 to 1. */
export function heat(u: number): string {
  const stops: [number, number[]][] = [
    [0, [214, 233, 247]],
    [0.5, [255, 241, 200]],
    [1, [255, 190, 92]],
  ];
  const x = Math.max(0, Math.min(1, u));
  const [a, b] = x > 0.5 ? [stops[1], stops[2]] : [stops[0], stops[1]];
  const f = (x - a[0]) / (b[0] - a[0]);
  return `rgb(${[0, 1, 2].map((i) => Math.round(a[1][i] + (b[1][i] - a[1][i]) * f)).join(',')})`;
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function textWidth(text: string, size: number): number {
  let width = 0;
  for (const ch of text) width += /[　-鿿＀-￯]/.test(ch) ? size * 1.02 : size * 0.56;
  return width;
}

/** Breaks a string into lines no wider than `max`, only between phrases (Chinese) or words (English). */
function wrap(key: StringKey, vars: Record<string, string | number> | undefined, size: number, max: number): string[] {
  const text = raw(key, vars);
  const pieces = text.includes('|') ? text.split('|') : text.split(' ').map((w, i, all) => (i < all.length - 1 ? `${w} ` : w));
  const lines: string[] = [];
  let line = '';
  for (const piece of pieces) {
    if (line && textWidth((line + piece).trimEnd(), size) > max) {
      lines.push(line.trimEnd());
      line = piece.trimStart();
    } else line += piece;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

function textBlock(x: number, y: number, lines: string[], size: number, fill: string, lineHeight = size * 1.3): string {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lineHeight : 0}">${escapeText(l)}</tspan>`).join('')}</text>`;
}

export interface MapHandlers {
  plink(): void;
}

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg = svgEl('svg', { class: 'mapsvg', preserveAspectRatio: 'xMidYMid meet', role: 'group' });
  private readonly prev = button('toy rnd', 'roundPrev');
  private readonly next = button('toy rnd', 'roundNext');
  private readonly play = button('toy pill', 'roundPlay');
  private readonly roundLabel = el('span', 'rlbl', { 'aria-live': 'polite' });
  private readonly note = el('p', 'rnote');
  private level: Level | null = null;
  private signs: Signs = new Map();
  private round = 0;
  private picked: Square = [0, 0];
  private timer: number | null = null;

  constructor(private readonly on: MapHandlers) {
    const head = el('div', 'maphead');
    head.append(this.title, this.sub);
    this.scroller.append(this.svg);
    const rounds = el('div', 'rounds');
    this.prev.append(fragment(icons.prev1));
    this.next.append(fragment(icons.next1));
    this.play.append(fragment(icons.play), el('span'));
    rounds.append(this.prev, this.roundLabel, this.next, this.play);
    const foot = el('div', 'mapfoot');
    foot.append(rounds, this.note);
    this.element.append(head, this.scroller, foot);
    this.prev.addEventListener('click', () => {
      this.stop();
      this.setRound(this.round - 1);
    });
    this.next.addEventListener('click', () => {
      this.stop();
      this.setRound(this.round + 1);
    });
    this.play.addEventListener('click', () => this.playAll());
    this.svg.addEventListener('click', (event) => {
      const node = (event.target as Element).closest('.mt');
      if (node) this.pick([Number(node.getAttribute('data-c')), Number(node.getAttribute('data-r'))], false);
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const node = (event.target as Element).closest?.('.mt');
      if (!node) return;
      event.preventDefault();
      event.stopPropagation();
      this.pick([Number(node.getAttribute('data-c')), Number(node.getAttribute('data-r'))], true);
    });
  }

  show(level: Level, signs: Signs): void {
    this.stop();
    this.level = level;
    this.signs = new Map(signs);
    this.round = mapAt(level, signs, Number.MAX_SAFE_INTEGER).settle;
    this.picked = defaultSquare(level);
    this.draw();
  }

  hide(): void {
    this.stop();
  }

  focusFirst(): void {
    (this.svg.querySelector('.mt') as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  private pick(sq: Square, keepFocus: boolean): void {
    this.picked = sq;
    this.draw();
    if (keepFocus) (this.svg.querySelector(`.mt[data-c="${sq[0]}"][data-r="${sq[1]}"]`) as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  private setRound(k: number): void {
    if (!this.level) return;
    const settle = mapAt(this.level, this.signs, 0).settle;
    const next = Math.max(0, Math.min(settle, k));
    if (next !== this.round) this.on.plink();
    this.round = next;
    this.draw();
  }

  /** Runs every round from 0, in about 8 seconds. */
  private playAll(): void {
    const level = this.level;
    if (!level) return;
    this.stop();
    const settle = mapAt(level, this.signs, 0).settle;
    if (document.documentElement.classList.contains('calm')) {
      this.setRound(settle);
      return;
    }
    this.round = 0;
    this.draw();
    const every = Math.max(120, Math.round(8000 / settle));
    this.timer = window.setInterval(() => {
      if (this.round >= settle) {
        this.stop();
        return;
      }
      this.setRound(this.round + 1);
    }, every);
  }

  private stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  /** Redraws in the current language. */
  draw(): void {
    const level = this.level;
    this.drawLegend();
    setText(this.title, 'mapTitle');
    setText(this.sub, 'mapSub');
    this.prev.setAttribute('aria-label', say('prevRound'));
    this.next.setAttribute('aria-label', say('nextRound'));
    (this.play.querySelector('span') as HTMLElement).textContent = say('play');
    if (!level) return;
    const map = mapAt(level, this.signs, this.round);
    const k = map.round;
    const zh = getLang() === 'zh';
    this.svg.setAttribute('aria-label', say('mapAlt'));
    let s = '';
    for (const square of map.squares) {
      const [c, r] = square.sq;
      const x = MX + c * MW;
      const y = MY + r * MH;
      const cx = x + MW / 2;
      const cy = y + MH / 2;
      const sel = same(square.sq, this.picked);
      const fill =
        square.cell === 'rock' ? '#C9D3DF' : square.cell === 'fish' ? '#FFD978' : square.cell === 'water' ? '#3B78A8' : k === 0 ? '#E4EEF6' : heat(square.value / 100);
      let g = `<rect x="${x + 5}" y="${y + 9}" width="${MW - 10}" height="${MH - 10}" rx="16" fill="${INK}" opacity=".12"/>`;
      g += `<rect x="${x + 5}" y="${y + 5}" width="${MW - 10}" height="${MH - 10}" rx="16" fill="${fill}" stroke="#fff" stroke-width="4"/>`;
      let label: string;
      if (square.cell === 'rock') {
        g += `<g transform="translate(${cx},${cy + 26}) scale(.55)">${rock()}</g>`;
        label = say('mapSqRock', { r: r + 1, c: c + 1 });
      } else if (square.cell === 'fish') {
        g += `<g transform="translate(${cx - 30},${cy + 2}) scale(.8)">${FISH_BLUE}</g><text x="${cx + 24}" y="${cy + 13}" text-anchor="middle" font-size="34" fill="${INK}">100</text>`;
        label = say('mapSq', { r: r + 1, c: c + 1, v: '100' });
      } else if (square.cell === 'water') {
        g += `<path d="M${cx - 30},${cy - 14}q10,-6 20,0t20,0 20,0" stroke="#7FC3E6" stroke-width="3" fill="none" stroke-linecap="round"/><text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="28" fill="#fff">−100</text>`;
        label = say('mapSq', { r: r + 1, c: c + 1, v: '−100' });
      } else {
        g += `<text class="val" x="${cx}" y="${cy + 13}" text-anchor="middle" font-size="38" fill="${square.value <= 0 ? '#8D87A8' : INK}">${signed(square.value)}</text>`;
        if (square.arrow) {
          const v = STEP[square.arrow];
          const big = square.longWay;
          g += glyph(square.arrow, cx + v[0] * MW * 0.37, cy + v[1] * MH * 0.36, big ? 30 : 24, big ? '#FF8F3F' : INK, ` stroke="#fff" stroke-width="${big ? 1.6 : 1.2}"${big ? '' : ' opacity=".75"'}`);
        }
        // The child's signpost, in a circle at the bottom left: orange when it is a best one, coral when not, "?" where there is none.
        if (square.mine?.kind === 'best' || square.mine?.kind === 'not') {
          g += `<g transform="translate(${x + 28},${y + MH - 26})"><circle r="15" fill="${square.mine.kind === 'best' ? '#FF8F3F' : '#EC5A43'}" stroke="#fff" stroke-width="3"/>${glyph(square.mine.dir, 0, 0, 18, '#fff')}</g>`;
        } else if (square.mine?.kind === 'missing') {
          g += `<g transform="translate(${x + 28},${y + MH - 26})"><circle r="15" fill="#B3B0C9" stroke="#fff" stroke-width="3"/><text y="6" text-anchor="middle" font-size="17" fill="#fff">?</text></g>`;
        }
        label = say('mapSq', { r: r + 1, c: c + 1, v: signed(square.value) });
      }
      if (square.start) {
        const tag = say('mapStart');
        const w = textWidth(tag, 13) + 22;
        g += `<g transform="translate(${q(x + MW - 16 - w / 2)},${y + MH - 14})"><rect x="${q(-w / 2)}" y="-12" width="${q(w)}" height="24" rx="12" fill="${INK}"/><text y="5" text-anchor="middle" font-size="13" fill="#fff">${escapeText(tag)}</text></g>`;
      }
      g += `<rect class="mtsel" x="${x + 2}" y="${y + 2}" width="${MW - 4}" height="${MH - 4}" rx="19" fill="none" stroke="${INK}" stroke-width="4.5" stroke-dasharray="${sel ? 'none' : '8 7'}" opacity="${sel ? 1 : 0}"/>`;
      s += `<g class="mt" data-c="${c}" data-r="${r}" tabindex="0" role="button" aria-pressed="${sel}" aria-label="${escapeText(label)}">${g}</g>`;
    }
    const cols = level.pond.cols;
    const rows = level.pond.rows;
    const bx = MX + cols * MW + 20;
    s += this.sumBox(bx, MY + 5, BOX, rows * MH - 10, zh);
    this.svg.setAttribute('viewBox', `0 0 ${bx + BOX + 16} ${MY + rows * MH + 24}`);
    setSvg(this.svg, s);
    this.roundLabel.textContent = say(map.done ? 'roundDone' : 'roundLbl', { k });
    setText(this.note, k === 0 ? 'round0' : map.done ? (startGoesLong(level) ? 'roundEnd' : 'roundEndShort') : 'roundN');
    this.prev.disabled = k === 0;
    this.next.disabled = map.done;
  }

  private sumBox(x: number, y: number, w: number, h: number, zh: boolean): string {
    const level = this.level as Level;
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="#fff" stroke="#E3CF9F" stroke-width="3"/>`;
    const cx = x + 18;
    const inner = w - 36;
    const sum = sumFor(level, this.picked, this.round);
    if (sum.kind === 'note') {
      const key: StringKey = sum.note === 'rock' ? 'calcRock' : sum.note === 'fish' ? 'calcFishNote' : sum.note === 'water' ? 'calcWaterNote' : 'calcNote0';
      return s + textBlock(cx, y + 42, wrap(key, undefined, 19, inner), 19, '#5E5A82', 26);
    }
    let yy = y + 40;
    const title = wrap('calcTitle', { v: signed(sum.total) }, 20, inner);
    s += textBlock(cx, yy, title, 20, INK, 25);
    yy += title.length * 25 + 8;
    s += `<g transform="translate(${cx + 12},${yy - 6})">${glyph(sum.dir, 0, 0, 22, '#FF8F3F')}</g><text x="${cx + 30}" y="${yy}" font-size="15" fill="#5E5A82">${escapeText(say('calcBest'))}</text>`;
    yy += 34;
    for (const row of sum.rows) {
      const col = TONE[toneOf(row.outcome)];
      const chance = say(row.outcome.aimed ? 'calcAim' : 'calcSide', { a: row.outcome.tenths, s: row.outcome.tenths });
      const label = row.label === 'fish' ? say('calcFish') : row.label === 'water' ? say('calcWater') : row.label === 'stays' ? say('calcStay') : '';
      const box = row.outcome.kind === 'water' ? '#3B78A8' : row.outcome.kind === 'fish' ? '#FFD978' : heat(row.value / 100);
      s += `<g transform="translate(${cx + 46},${yy - 6})"><rect x="-46" y="-15" width="92" height="30" rx="15" fill="${col}"/><text y="5.5" text-anchor="middle" font-size="${zh ? 13 : 14}" fill="#fff">${escapeText(chance)}</text></g>`;
      s += glyph(row.outcome.dir, cx + 108, yy - 6, 18, col);
      s += `<g transform="translate(${cx + 152},${yy - 6})"><rect x="-31" y="-16" width="62" height="32" rx="10" fill="${box}" stroke="#E3CF9F" stroke-width="2"/><text y="7" text-anchor="middle" font-size="19" fill="${row.outcome.kind === 'water' ? '#fff' : INK}">${signed(row.value)}</text></g>`;
      if (label) s += `<text x="${cx + 188}" y="${yy}" font-size="14" fill="#5E5A82">${escapeText(label)}</text>`;
      yy += 40;
    }
    s += `<text x="${cx + 4}" y="${yy}" font-size="16" fill="#5E5A82">${escapeText(say('calcStep'))}</text><text x="${cx + 152}" y="${yy}" text-anchor="middle" font-size="19" fill="#EC5A43">${signed(-sum.step)}</text>`;
    yy += 16;
    s += `<path d="M${cx},${yy}H${x + w - 18}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    yy += 36;
    s += `<text x="${cx + 152}" y="${yy}" text-anchor="middle" font-size="32" fill="${INK}">= ${signed(sum.total)}</text>`;
    return s;
  }

  private drawLegend(): void {
    const chips: [StringKey, string][] = [
      [
        'legGood',
        '<defs><linearGradient id="lgHeat" x1="0" x2="1"><stop offset="0" stop-color="rgb(214,233,247)"/><stop offset=".5" stop-color="rgb(255,241,200)"/><stop offset="1" stop-color="rgb(255,190,92)"/></linearGradient></defs><rect x="3" y="6" width="46" height="22" rx="8" fill="url(#lgHeat)" stroke="#fff" stroke-width="2.5"/>',
      ],
      ['legBest', glyph('right', 26, 17, 24, INK)],
      ['legMine', `<circle cx="26" cy="17" r="13" fill="#FF8F3F" stroke="#fff" stroke-width="3"/>${glyph('right', 26, 17, 16, '#fff')}`],
      ['legNot', `<circle cx="26" cy="17" r="13" fill="#EC5A43" stroke="#fff" stroke-width="3"/>${glyph('right', 26, 17, 16, '#fff')}`],
    ];
    this.legend.replaceChildren(
      ...chips.map(([key, art]) => {
        const chip = el('span', 'chip');
        const pic = svgEl('svg', { viewBox: '0 0 52 34', 'aria-hidden': 'true', focusable: 'false' });
        setSvg(pic, art);
        const words = el('span');
        words.textContent = say(key);
        chip.append(pic, words);
        return chip;
      }),
    );
  }
}
