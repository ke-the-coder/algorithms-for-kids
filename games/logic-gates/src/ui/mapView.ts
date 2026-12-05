/**
 * The map, after a level: every way to fill the spots, grouped by what the
 * lamp does, with the child's tries numbered (level 5: a grid of what the
 * lamps say), and on levels 4 and 5 "It can add!", the two lamps counting
 * cheese step by step. Everything comes from logic/map.ts.
 */
import { button, el, fragment } from '@shared/dom';
import { getLang } from '@shared/i18n';
import { motion } from '@shared/motion';
import { icons } from '../art/icons';
import { INK, badgeArt, bulbArt, cable, cheese, pieceArt, pieceIcon, plug, switchStill } from '../art/parts';
import { key, pieceLabel, pieceName, raw, say, setText, waysWord, type StringKey } from '../i18n';
import { allCircuits, bands, rightCircuit } from '../logic/circuits';
import { addSteps, canAdd, mapBands, mapGrid, tryNote } from '../logic/map';
import { ways } from '../logic/rules';
import type { Board, Level } from '../logic/types';
import { setSvg, svgEl } from './svg';

type MapMode = 'a' | 'b';

const LIGHT = '#B3B0C9';

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A little drawing of a level's board with its pieces, as wide as `w` and as tall as `h`. */
export function miniBoard(level: Level, board: Board, w = 84, h = 40): string {
  const xs = level.spots.flatMap((s) => [s.x - (s.shape === 'round' ? 27 : 46), s.x + (s.shape === 'round' ? 27 : 46)]);
  const ys = level.spots.flatMap((s) => [s.y - (s.shape === 'round' ? 27 : 38), s.y + (s.shape === 'round' ? 27 : 36)]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(w / (x1 - x0), h / (y1 - y0), 0.3);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const spotIds = new Set(level.spots.map((s) => s.id));
  let s = `<g transform="scale(${k.toFixed(4)}) translate(${-cx},${-cy})">`;
  for (const wire of level.wires.filter((wr) => spotIds.has(wr.from) && spotIds.has(wr.to)))
    s += `<path d="${wire.path}" fill="none" stroke="#B0A4C8" stroke-width="${(2.4 / k).toFixed(1)}" stroke-linejoin="round"/>`;
  for (const spot of level.spots) {
    const piece = board[spot.id] ?? null;
    if (piece) s += `<g transform="translate(${spot.x},${spot.y})">${pieceArt(piece, '', false, false)}</g>`;
    else if (spot.shape === 'round') s += `<circle cx="${spot.x}" cy="${spot.y}" r="${(3 / k).toFixed(1)}" fill="#B0A4C8"/>`;
    else s += `<rect x="${spot.x - 46}" y="${spot.y - 36}" width="92" height="72" rx="16" fill="#fff" stroke="#B0A4C8" stroke-width="${(1.5 / k).toFixed(1)}" stroke-dasharray="8 6"/>`;
  }
  return `${s}</g>`;
}

const dot = (on: boolean, x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r="8" fill="${on ? '#FFD24A' : '#E8E4F0'}" stroke="${on ? '#C98A0E' : '#9C97BC'}" stroke-width="2.2"/>`;

const tryBadge = (n: number, x: number, y: number, now: boolean, cls = '') =>
  `<g class="trybadge ${cls}" transform="translate(${x},${y})"><circle r="12" fill="${now ? INK : LIGHT}" stroke="#fff" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="14" fill="#fff">${n}</text></g>`;

/** Two plates, with cheese on the ones that have it: one way on level 5. */
function platePair(way: readonly boolean[], x: number, y: number): string {
  let s = `<g transform="translate(${x},${y})">`;
  way.forEach((on, i) => {
    const px = i === 0 ? -11 : 11;
    s += `<ellipse cx="${px}" cy="6" rx="10" ry="4" fill="#fff" stroke="#9C97BC" stroke-width="1.6"/>`;
    if (on) s += `<g transform="translate(${px},0) scale(.42)">${cheese()}</g>`;
  });
  return `${s}</g>`;
}

export class MapView {
  readonly element = el('div', 'mapview');
  readonly legend = el('div', 'legend');
  private readonly title = el('h2');
  private readonly seg = el('div', 'seg', { role: 'group' });
  private readonly segA = button('', 'mapA', { 'aria-pressed': 'true' });
  private readonly segB = button('', 'mapB', { 'aria-pressed': 'false' });
  private readonly sub = el('p');
  private readonly svg = svgEl('svg', { class: 'mapsvg', viewBox: '0 0 1000 436', preserveAspectRatio: 'xMidYMin meet', role: 'img' });
  private readonly drawing = svgEl('g');
  private readonly prev = button('toy rnd', 'prev');
  private readonly next = button('toy rnd', 'nextStep');
  private readonly stepLabel = el('span', 'rlbl', { 'aria-live': 'polite' });
  private readonly playButton = button('toy pill', 'play');
  private readonly note = el('p', 'rnote', { 'aria-live': 'polite' });
  private level: Level | null = null;
  private tries: readonly string[] = [];
  private mode: MapMode = 'a';
  private step = 0;
  private timer: number | null = null;
  private lastPopped = -1;
  open = false;

  constructor(private readonly onStep: () => void) {
    this.seg.append(this.segA, this.segB);
    const head = el('div', 'maphead');
    head.append(this.title, this.seg, this.sub);
    const scroll = el('div', 'mapscroll');
    this.svg.append(this.drawing);
    scroll.append(this.svg);
    this.prev.append(fragment(icons.prev1));
    this.next.append(fragment(icons.next1));
    this.playButton.append(fragment(icons.play), el('span'));
    const rounds = el('div', 'rounds');
    rounds.append(this.prev, this.stepLabel, this.next, this.playButton);
    const foot = el('div', 'mapfoot');
    foot.append(rounds, this.note);
    this.element.append(head, scroll, foot);
    this.segA.addEventListener('click', () => this.setMode('a'));
    this.segB.addEventListener('click', () => this.setMode('b'));
    this.prev.addEventListener('click', () => this.go(this.step - 1));
    this.next.addEventListener('click', () => this.go(this.step + 1));
    this.playButton.addEventListener('click', () => this.play());
  }

  show(level: Level, tries: readonly string[]): void {
    this.level = level;
    this.tries = tries;
    this.mode = 'a';
    this.open = true;
    this.seg.hidden = !canAdd(level);
    this.step = this.lastStep();
    this.lastPopped = -1;
    this.draw();
  }

  hide(): void {
    this.stop();
    this.open = false;
  }

  focusFirst(): void {
    (this.seg.hidden ? this.prev : this.segA).focus({ preventScroll: true });
  }

  private lastStep(): number {
    return this.mode === 'a' ? this.tries.length : 4;
  }

  private setMode(mode: MapMode): void {
    this.stop();
    this.mode = mode;
    this.step = this.lastStep();
    this.lastPopped = -1;
    this.onStep();
    this.draw();
  }

  /** Steps by `delta`, or jumps to the start or the end. */
  go(step: number): void {
    this.stop();
    this.set(step);
  }

  home(): void {
    this.go(0);
  }

  end(): void {
    this.go(this.lastStep());
  }

  get stepNow(): number {
    return this.step;
  }

  private set(step: number): void {
    const next = Math.max(0, Math.min(this.lastStep(), step));
    if (next === this.step) return;
    this.step = next;
    this.onStep();
    this.draw();
  }

  private play(): void {
    this.stop();
    if (motion.calm) {
      this.set(this.lastStep());
      return;
    }
    if (this.step >= this.lastStep()) {
      this.step = 0;
      this.onStep();
      this.draw();
    }
    this.timer = window.setInterval(() => {
      if (this.step >= this.lastStep()) {
        this.stop();
        return;
      }
      this.set(this.step + 1);
    }, 1300);
    this.drawControls();
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.drawControls();
  }

  // ------------------------------------------------------------------ drawing

  draw(): void {
    const level = this.level;
    if (!level || !this.open) return;
    const grid = level.lamps.length === 2;
    const circuits = allCircuits(level).length;
    const groups = bands(level).length;
    this.segA.textContent = say('modeA', { n: circuits });
    this.segB.textContent = say('modeB');
    this.segA.setAttribute('aria-pressed', String(this.mode === 'a'));
    this.segB.setAttribute('aria-pressed', String(this.mode === 'b'));
    setText(this.title, this.mode === 'a' ? 'mapTitleA' : 'mapTitleB');
    let sub: StringKey;
    if (this.mode === 'b') sub = level.id === 4 ? 'mapSubB4' : 'mapSubB5';
    else if (grid) sub = 'mapSubGrid';
    else if (circuits === groups) sub = circuits === 2 ? 'mapSubA1' : 'mapSubAEach';
    else sub = 'mapSubA4';
    setText(this.sub, sub, { n: circuits });
    if (this.mode === 'b') this.drawAdd(level);
    else if (grid) this.drawGrid(level);
    else this.drawBands(level);
    this.svg.setAttribute(
      'aria-label',
      this.mode === 'b' ? say('mapAltB') : grid ? say('mapAltGrid') : say('mapAltA', { n: circuits, m: groups }),
    );
    this.drawControls();
    this.drawLegend(level);
  }

  private drawControls(): void {
    const last = this.lastStep();
    this.prev.disabled = this.step === 0;
    this.next.disabled = this.step === last;
    this.prev.setAttribute('aria-label', say('prevStep'));
    this.next.setAttribute('aria-label', say('nextStep'));
    const words = this.playButton.querySelector('span');
    if (words) words.textContent = say('play');
    this.playButton.classList.toggle('on', this.timer !== null);
    this.stepLabel.textContent = this.step === 0 ? say('step0') : say(this.mode === 'a' ? 'stepTry' : 'stepLbl', { k: this.step });
  }

  private noteForTry(level: Level): void {
    const k = this.step;
    if (k === 0) {
      if (level.lamps.length === 2) setText(this.note, 'a0Grid');
      else setText(this.note, 'a0', { n: allCircuits(level).length, m: bands(level).length });
      return;
    }
    const info = tryNote(level, this.tries, k);
    if (!info) return;
    const all = info.ways;
    if (info.wish) setText(this.note, 'aWin', { k, all });
    else if (info.name) setText(this.note, info.right === 1 ? 'aTry1' : 'aTry', { k, name: raw(this.bandKey(level, info.name)), n: info.right, all });
    else setText(this.note, info.right === 1 ? 'aTryNo1' : 'aTryNo', { k, n: info.right, all });
  }

  private bandKey(level: Level, name: string): StringKey {
    if (level.inputs.length === 3 && (name === 'or' || name === 'and')) return key(`g_${name}3`);
    return key(`g_${name}`);
  }

  /** Every circuit, in bands by what the lamp does. */
  private drawBands(level: Level): void {
    const zh = getLang() === 'zh';
    const all = ways(level);
    const n = level.inputs.length;
    const lx = all.map((_, i) => 66 + i * 54);
    const top = 14;
    const rowH = 25;
    const y0 = top + n * rowH + 6;
    const bandH = 60;
    const stepH = 63;
    const textX = lx[lx.length - 1] + 38;
    const chipX = Math.max(548, textX + 282);
    const list = mapBands(level, this.tries);
    const current = this.step > 0 ? this.tries[this.step - 1] : null;
    let s = '';
    level.inputs.forEach((input, r) => {
      s += `<g transform="translate(26,${top + 4 + r * rowH}) scale(.72)">${badgeArt(input.badge)}</g>`;
      all.forEach((way, i) => (s += dot(way[r], lx[i], top + 4 + r * rowH)));
    });
    list.forEach((band, gi) => {
      const y = y0 + gi * stepH;
      const cy = y + bandH / 2;
      const wish = band.name === 'wish';
      s += `<rect x="8" y="${y}" width="984" height="${bandH}" rx="16" fill="${wish ? '#FFF5CF' : '#fff'}" stroke="${wish ? '#D9A514' : '#E3CF9F'}" stroke-width="${wish ? 3.5 : 2}"/>`;
      band.pattern.forEach((lamps, i) => {
        if (band.wrong[i]) s += `<circle cx="${lx[i]}" cy="${cy}" r="22" fill="#FFE0DA" stroke="#EC5A43" stroke-width="2.5" stroke-dasharray="4 4"/>`;
        s += `<g transform="translate(${lx[i] - 16},${cy - 17})">${bulbArt(!!lamps[0])}</g>`;
      });
      if (band.name) {
        s += `<text x="${textX}" y="${cy - 2}" font-size="${zh ? 18 : 15.5}" fill="${INK}">${esc(say(this.bandKey(level, band.name)))}</text>`;
        s += `<text x="${textX}" y="${cy + 19}" font-size="13" fill="#5E5A82">${esc(waysWord(band.chips.length))}</text>`;
      } else s += `<text x="${textX}" y="${cy + 6}" font-size="14" fill="#5E5A82">${esc(waysWord(band.chips.length))}</text>`;
      band.chips.forEach((chip, j) => {
        const x = chipX + j * 112;
        const isNow = chip.key === current;
        const tried = chip.tryNo !== null && chip.tryNo <= Math.max(this.step, 0);
        const fill = isNow ? '#FFF3C4' : tried ? '#F4F0FF' : '#F5EEDD';
        const stroke = isNow ? INK : tried ? '#9C97BC' : '#E3CF9F';
        s += `<g transform="translate(${x + 52},${cy})"><rect x="-52" y="-25" width="104" height="50" rx="13" fill="${fill}" stroke="${stroke}" stroke-width="${isNow ? 3 : 2}"/>`;
        s += `<g transform="translate(-4,2)">${miniBoard(level, chip.board, 80, 38)}</g>`;
        if (chip.tryNo !== null) s += tryBadge(chip.tryNo, 40, -15, chip.tryNo <= this.step, isNow && this.lastPopped !== this.step ? 'popin' : '');
        s += '</g>';
      });
    });
    const height = y0 + list.length * stepH + 6;
    this.svg.setAttribute('viewBox', `0 0 1000 ${height}`);
    this.svg.style.setProperty('--h', `${height}px`);
    setSvg(this.drawing, s);
    this.lastPopped = this.step;
    this.noteForTry(level);
  }

  /** Level 5: the piece under the "2" lamp down the side, the one under the "1" lamp across the top. */
  private drawGrid(level: Level): void {
    const zh = getLang() === 'zh';
    const cells = mapGrid(level, this.tries);
    const all = ways(level);
    const current = this.step > 0 ? this.tries[this.step - 1] : null;
    const x0 = 176;
    const cw = 262;
    const gap = 8;
    const y0 = 134;
    const ch = 86;
    const numX = (j: number) => 40 + j * 62;
    let s = '';
    s += `<text x="${x0}" y="26" font-size="${zh ? 18 : 16}" fill="${INK}">${esc(say('lampOnes'))} →</text>`;
    s += `<text x="92" y="${y0 - 14}" text-anchor="middle" font-size="${zh ? 18 : 16}" fill="${INK}">${esc(say('lampTwos'))} ↓</text>`;
    cells[0]?.forEach((cell, c) => {
      const x = x0 + c * (cw + gap);
      s += `<g transform="translate(${x + cw / 2},56) scale(.48)">${pieceArt(cell.ones, pieceLabel(cell.ones), zh, false)}</g>`;
      all.forEach((way, j) => (s += platePair(way, x + numX(j), 98)));
    });
    cells.forEach((row, r) => {
      const y = y0 + r * (ch + gap);
      s += `<g transform="translate(92,${y + ch / 2}) scale(.55)">${pieceArt(row[0].twos, pieceLabel(row[0].twos), zh, false)}</g>`;
      row.forEach((cell, c) => {
        const x = x0 + c * (cw + gap);
        const isNow = cell.key === current;
        const tried = cell.tryNo !== null && cell.tryNo <= this.step;
        const fill = cell.wish ? '#FFF5CF' : isNow ? '#FFF3C4' : tried ? '#F4F0FF' : '#fff';
        const stroke = isNow ? INK : cell.wish ? '#D9A514' : tried ? '#9C97BC' : '#E3CF9F';
        s += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="${isNow || cell.wish ? 3.5 : 2}"/>`;
        cell.counts.forEach((count, j) => {
          const cx = x + numX(j);
          const cy = y + ch / 2;
          if (cell.wrong[j]) s += `<circle cx="${cx}" cy="${cy}" r="22" fill="#FFE0DA" stroke="#EC5A43" stroke-width="2.5" stroke-dasharray="4 4"/>`;
          s += `<text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="31" fill="${cell.wrong[j] ? '#C2452E' : INK}">${count}</text>`;
        });
        if (cell.tryNo !== null) s += tryBadge(cell.tryNo, x + cw - 14, y + 12, cell.tryNo <= this.step, isNow && this.lastPopped !== this.step ? 'popin' : '');
      });
    });
    const height = y0 + cells.length * (ch + gap) + 4;
    this.svg.setAttribute('viewBox', `0 0 1000 ${height}`);
    this.svg.style.setProperty('--h', `${height}px`);
    setSvg(this.drawing, s);
    this.lastPopped = this.step;
    this.noteForTry(level);
  }

  /** "It can add!": the bedtime circuit (or XOR) lights the "1" lamp, AND lights the "2" lamp. */
  private drawAdd(level: Level): void {
    const zh = getLang() === 'zh';
    const steps = addSteps(level);
    const k = this.step;
    const now = k > 0 ? steps[k - 1] : { way: [false, false], ones: false, twos: false, sum: 0 };
    const [a, b] = now.way;
    const [badgeA, badgeB] = level.inputs.map((i) => i.badge);
    let s = '';
    s += `<g transform="translate(110,150) scale(.85)">${switchStill(a, badgeA)}</g><g transform="translate(110,300) scale(.85)">${switchStill(b, badgeB)}</g>`;
    if (a) s += `<g class="popin" transform="translate(52,150) scale(1.2)">${cheese()}</g>`;
    if (b) s += `<g class="popin" transform="translate(52,300) scale(1.2)">${cheese()}</g>`;
    s += cable('M132,150H240V120H300', a) + cable('M240,150V291A9,9 0 0 0 240,309H394', a);
    s += cable('M132,300H270V180H300', b) + cable('M270,300V351H394', b);
    s += `<g transform="translate(240,150)">${plug(a)}</g><g transform="translate(270,300)">${plug(b)}</g>`;
    s += cable('M560,150H770', now.ones) + cable('M468,330H770', now.twos);
    if (level.id === 4) {
      s += `<rect x="300" y="72" width="260" height="156" rx="22" fill="#EEF0FF" stroke="#9C97BC" stroke-width="3"/><text x="430" y="104" text-anchor="middle" font-size="${zh ? 18 : 16}" fill="${INK}">${esc(say('yourCircuit'))}</text>`;
      s += `<g transform="translate(430,170) scale(1.9)">${miniBoard(level, rightCircuit(level), 84, 40)}</g>`;
      if (now.ones) s += '<rect x="300" y="72" width="260" height="156" rx="22" fill="none" stroke="#FFD24A" stroke-width="5" opacity=".9"/>';
    } else {
      s += `<rect x="300" y="72" width="260" height="156" rx="22" fill="#FFF8DC" stroke="#D9A514" stroke-width="3"/><text x="430" y="104" text-anchor="middle" font-size="${zh ? 18 : 15}" fill="${INK}">${esc(say('xorCircuit'))}</text>`;
      if (now.ones) s += '<circle cx="430" cy="165" r="62" fill="url(#gGlow)"/>';
      s += `<g transform="translate(430,165) rotate(90)">${pieceArt('XOR', '', zh, false)}</g><text x="424" y="${zh ? 173 : 171}" text-anchor="middle" font-size="${zh ? 22 : 19}" fill="${INK}">${esc(pieceLabel('XOR'))}</text>`;
      if (now.ones) s += '<rect x="300" y="72" width="260" height="156" rx="22" fill="none" stroke="#FFD24A" stroke-width="5" opacity=".9"/>';
    }
    if (now.twos) s += '<circle cx="430" cy="330" r="58" fill="url(#gGlow)"/>';
    s += `<g transform="translate(430,330) rotate(90)">${pieceArt('AND', '', zh, false)}</g><text x="434" y="${zh ? 341 : 337}" text-anchor="middle" font-size="${zh ? 28 : 19}" fill="#fff">${esc(pieceLabel('AND'))}</text>`;
    if (level.id === 4) s += `<text x="430" y="392" text-anchor="middle" font-size="14" fill="#5E5A82">${esc(say('newAnd'))}</text>`;
    (
      [
        [150, now.ones, 'lampOnes'],
        [330, now.twos, 'lampTwos'],
      ] as const
    ).forEach(([y, on, label]) => {
      s += `<circle cx="800" cy="${y}" r="44" fill="#fff" stroke="#E3CF9F" stroke-width="3"/><g transform="translate(770,${y - 32}) scale(1.9)">${bulbArt(on)}</g>`;
      s += `<text x="856" y="${y + 7}" font-size="${zh ? 20 : 18}" fill="${INK}">${esc(say(label))}</text>`;
    });
    s += `<g transform="translate(800,240)"><rect x="-86" y="-30" width="172" height="60" rx="30" fill="#fff" stroke="#E3CF9F" stroke-width="3"/>`;
    s += `<text y="13" text-anchor="middle" font-size="34" fill="${INK}">${a ? 1 : 0} + ${b ? 1 : 0} = <tspan fill="#D9651C">${now.sum}</tspan></text></g>`;
    this.svg.setAttribute('viewBox', '0 0 1000 420');
    this.svg.style.setProperty('--h', '420px');
    setSvg(this.drawing, s);
    if (k === 0) setText(this.note, level.id === 4 ? 'b0_4' : 'b0_5');
    else setText(this.note, key(`b${k}`));
  }

  private drawLegend(level: Level): void {
    const chips: [string, string][] = [];
    if (this.mode === 'a') {
      chips.push([say('legTry'), `<g transform="translate(26,17)"><circle r="12" fill="${INK}" stroke="#fff" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="14" font-weight="900" fill="#fff" font-family="system-ui,sans-serif">1</text></g>`]);
      chips.push([say('legWish'), '<rect x="3" y="5" width="46" height="24" rx="10" fill="#FFF5CF" stroke="#D9A514" stroke-width="2.5"/>']);
      for (const piece of level.pieces) chips.push([pieceName(piece), `<g transform="translate(26,17) scale(${piece === 'NOT' ? 0.42 : 0.3})">${pieceIcon(piece)}</g>`]);
    } else {
      chips.push([say('legLit'), cable('M6,17H46', true)], [say('legOff'), cable('M6,17H46', false)]);
    }
    this.legend.replaceChildren(
      ...chips.map(([label, art]) => {
        const chip = el('span', 'chip');
        const pic = svgEl('svg', { viewBox: '0 0 52 34', 'aria-hidden': 'true', focusable: 'false' });
        setSvg(pic, art);
        chip.append(pic, el('span', '', {}, [label]));
        return chip;
      }),
    );
  }
}

