/**
 * The map, behind "See the map" on a result card: every rope in price order
 * on the left, a small lagoon on the right, and steps through either way of
 * finding the cheapest bridges. Cheapest first looks at the ropes one at a
 * time and builds each that doesn't close a loop; Grow from Harbour keeps
 * adding the cheapest rope that reaches a new island. Each row also shows what
 * the child chose, green where it matched the cheapest way and coral where it
 * didn't.
 *
 * Everything drawn comes from logic/map.ts; nothing here is typed in.
 */
import { button, el, fragment } from '@shared/dom';
import { getLang, writePhrases } from '@shared/i18n';
import { INK, shellShape } from '../art/characters';
import { icons } from '../art/icons';
import { FLAG_COLOUR, emblem } from '../art/islands';
import { letterOf, raw, ropeTitle, say, setText, shells, shortName, type StringKey } from '../i18n';
import { q } from '../logic/layout';
import { byPrice, type Choice, type Level } from '../logic/levels';
import { choiceMarks, lastStep, mapFrame, mapSummary, primSteps, type MapFrame, type MapMode, type RopeStatus } from '../logic/map';
import { setSvg, svgEl } from './svg';

const W = 1000;
const MLX = 16;
const MLY = 14;
const MLW = 448;
const BOX_X = 478;
const BOX_W = 508;
/** Between the two halves of the list, on a short landscape screen. */
const COL_GAP = 16;
/** The lagoon box is never shorter than this when the list is in two columns. */
const MIN_BOX_H = 250;
/** On a narrow phone the lagoon sits above the list, this tall. */
const STACK_BOX_H = 300;

/**
 * Where the list and the small lagoon go: side by side (tablets and laptops), the list in two columns beside
 * the lagoon (short landscape screens), or the lagoon above the list (narrow portrait phones, which scroll).
 */
export type MapShape = 'side' | 'two' | 'stack';

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The status circle: a green ✓ (or the step number), or a grey loop arrow. */
export function statusIcon(status: RopeStatus, n?: number): string {
  if (status === 'take')
    return (
      '<circle r="13" fill="#3DB37A" stroke="#fff" stroke-width="2.5"/>' +
      (n
        ? `<text y="5.5" text-anchor="middle" font-size="15" fill="#fff">${n}</text>`
        : '<path d="M-6,0 -1.5,4.5 6.5,-4.5" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    );
  return (
    '<circle r="13" fill="#B3B0C9" stroke="#fff" stroke-width="2.5"/><path d="M5.5,-2.5A6.4,6.4 0 1 0 6.2,3" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M6.6,-7.6v5.4h-5.4" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  );
}

export interface MapHandlers {
  /** A step went forward: a knot for a rope built, a tap for one skipped. */
  stepped(took: boolean): void;
}

export class MapView {
  readonly element = el('div', 'mapview', { role: 'region', 'aria-labelledby': 'map-title' });
  readonly legend = el('div', 'legend');
  private readonly title = el('h2', '', { id: 'map-title' });
  private readonly seg = el('div', 'seg', { role: 'group' });
  private readonly segButtons: Record<MapMode, HTMLButtonElement> = {
    cheapest: button('', 'mapCheapest'),
    grow: button('', 'mapGrow'),
  };
  private readonly sub = el('p');
  private readonly scroller = el('div', 'mapscroll');
  private readonly svg = svgEl('svg', { class: 'mapsvg', viewBox: `0 0 ${W} 436`, preserveAspectRatio: 'xMidYMid meet', role: 'group' });
  private readonly prev = button('toy rnd', 'stepPrev');
  private readonly next = button('toy rnd', 'stepNext');
  private readonly play = button('toy pill', 'stepPlay');
  private readonly stepLabel = el('span', 'rlbl');
  private readonly note = el('p', 'rnote', { 'aria-live': 'polite' });
  private level: Level | null = null;
  private choices: readonly Choice[] = [];
  private mode: MapMode = 'cheapest';
  private step = 0;
  private shape: MapShape = 'side';
  private timer: number | null = null;

  constructor(private readonly on: MapHandlers) {
    const head = el('div', 'maphead');
    this.seg.append(this.segButtons.cheapest, this.segButtons.grow);
    head.append(this.title, this.seg, this.sub);
    this.scroller.append(this.svg);
    const rounds = el('div', 'rounds');
    this.prev.append(fragment(icons.prev1));
    this.next.append(fragment(icons.next1));
    this.play.append(fragment(icons.play), el('span'));
    rounds.append(this.prev, this.stepLabel, this.next, this.play);
    const foot = el('div', 'mapfoot');
    foot.append(rounds, this.note);
    this.element.append(head, this.scroller, foot);

    for (const mode of ['cheapest', 'grow'] as const)
      this.segButtons[mode].addEventListener('click', () => {
        this.stop();
        if (this.mode === mode) return;
        this.mode = mode;
        this.step = this.last();
        this.draw();
      });
    this.prev.addEventListener('click', () => this.stepBy(-1));
    this.next.addEventListener('click', () => this.stepBy(1));
    this.play.addEventListener('click', () => this.playAll());
    this.svg.addEventListener('click', (event) => {
      const row = (event.target as Element).closest('.mt');
      if (row) this.showRope(Number(row.getAttribute('data-rope')));
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const row = (event.target as Element).closest?.('.mt');
      if (!row) return;
      event.preventDefault();
      this.showRope(Number(row.getAttribute('data-rope')));
    });
  }

  get open(): boolean {
    return this.level !== null;
  }

  show(level: Level, choices: readonly Choice[]): void {
    this.level = level;
    this.choices = choices;
    this.mode = 'cheapest';
    this.step = this.last();
    this.draw();
  }

  hide(): void {
    this.stop();
    this.level = null;
  }

  setShape(shape: MapShape): void {
    if (shape === this.shape) return;
    this.shape = shape;
    this.element.dataset.shape = shape;
    if (this.level) this.draw();
  }

  focusFirst(): void {
    (this.svg.querySelector('.mt') as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  private last(): number {
    return this.level ? lastStep(this.level, this.mode) : 0;
  }

  /** ← and →: one step back or forward. */
  stepBy(delta: number): void {
    this.stop();
    this.setStep(this.step + delta);
  }

  /** Home and End. */
  jump(to: 'start' | 'end'): void {
    this.stop();
    this.setStep(to === 'start' ? 0 : this.last());
  }

  private setStep(k: number): void {
    const level = this.level;
    if (!level) return;
    const next = Math.max(0, Math.min(this.last(), k));
    if (next === this.step) return;
    const forward = next > this.step;
    this.step = next;
    this.draw();
    if (forward) {
      const frame = mapFrame(level, this.mode, this.step);
      if (frame.current !== null) this.on.stepped(frame.took === true);
    }
  }

  /** A tap on a row jumps to the step that looked at its rope. */
  private showRope(rope: number): void {
    const level = this.level;
    if (!level) return;
    this.stop();
    let k: number;
    if (this.mode === 'cheapest') k = byPrice(level).indexOf(rope) + 1;
    else {
      const at = primSteps(level).findIndex((s) => s.rope === rope);
      k = at >= 0 ? at + 1 : this.last();
    }
    this.setStep(k);
  }

  private playAll(): void {
    this.stop();
    if (!this.level) return;
    if (document.documentElement.classList.contains('calm')) {
      this.setStep(this.last());
      return;
    }
    if (this.step >= this.last()) {
      this.step = 0;
      this.draw();
    }
    this.timer = window.setInterval(() => {
      if (this.step >= this.last()) {
        this.stop();
        return;
      }
      this.setStep(this.step + 1);
    }, 1100);
    this.draw();
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
      this.drawControls();
    }
  }

  // ------------------------------------------------------------------ drawing

  draw(): void {
    const level = this.level;
    if (!level) return;
    const frame = mapFrame(level, this.mode, this.step);
    const zh = getLang() === 'zh';
    setText(this.title, 'mapTitle');
    this.seg.setAttribute('aria-label', say('mapTitle'));
    for (const mode of ['cheapest', 'grow'] as const) {
      this.segButtons[mode].textContent = say(mode === 'cheapest' ? 'modeK' : 'modeP');
      this.segButtons[mode].setAttribute('aria-pressed', String(this.mode === mode));
    }
    if (this.mode === 'grow') setText(this.sub, 'mapSubP');
    else if (level.id === 1) setText(this.sub, 'mapSubK1');
    else if (level.id === 3) writePhrases(this.sub, `${raw('mapSubK')}${zh ? '' : ' '}${raw('mapSubK3')}`);
    else setText(this.sub, 'mapSubK');

    const summary = mapSummary(level);
    this.svg.setAttribute('aria-label', say('mapAlt', { n: level.ropes.length, c: summary.ropes }));
    // Redrawing replaces the rows: a row that had focus gets it back, so ← and → don't lose your place.
    const active = document.activeElement;
    const focused = active && this.svg.contains(active) ? active.closest('.mt')?.getAttribute('data-rope') : null;
    setSvg(this.svg, this.markup(level, frame, zh));
    if (focused) (this.svg.querySelector(`.mt[data-rope="${focused}"]`) as SVGGElement | null)?.focus({ preventScroll: true });
    this.drawNote(level, frame, zh);
    this.drawControls();
    this.drawLegend();
  }

  private markup(level: Level, frame: MapFrame, zh: boolean): string {
    const order = byPrice(level);
    const n = order.length;
    const shape: MapShape = this.shape === 'two' && n <= 6 ? 'side' : this.shape;
    const perCol = shape === 'two' ? Math.ceil(n / 2) : n;
    const rowH = perCol > 9 ? 40 : 46;
    let boxX = BOX_X;
    let boxY = MLY;
    let boxW = BOX_W;
    let boxH = n * rowH - 6;
    let listY = MLY;
    let width = W;
    let height = Math.max(436, MLY + n * rowH + 8);
    if (shape === 'two') {
      boxX += MLW + COL_GAP;
      width += MLW + COL_GAP;
      boxH = Math.max(perCol * rowH - 6, MIN_BOX_H);
      height = MLY + boxH + 8;
    } else if (shape === 'stack') {
      boxX = MLX;
      boxW = MLW;
      boxH = STACK_BOX_H;
      listY = MLY + boxH + 16;
      width = MLX * 2 + MLW;
      height = listY + n * rowH + 8;
    }
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.svg.style.setProperty('--rows', String(n));
    const marks = choiceMarks(level, this.choices);
    const cy0 = (rowH - 6) / 2;
    const font = perCol > 9 ? 16 : 17;
    let s = '';

    // The list: every rope, cheapest first.
    order.forEach((i, j) => {
      const rope = level.ropes[i];
      const x = MLX + Math.floor(j / perCol) * (MLW + COL_GAP);
      const y = listY + (j % perCol) * rowH;
      const cy = y + cy0;
      const status = frame.status[i];
      const isCur = frame.current === i;
      const mark = marks[i];
      let g = `<rect class="mtsel" x="${x - 5}" y="${y - 5}" width="${MLW + 10}" height="${rowH + 4}" rx="18" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
      g += `<rect x="${x}" y="${y}" width="${MLW}" height="${rowH - 6}" rx="14" fill="${isCur ? '#FFF3C4' : '#fff'}" stroke="${isCur ? INK : '#E3CF9F'}" stroke-width="${isCur ? 3 : 2}"/>`;
      g += `<g transform="translate(${x + 34},${cy})"><rect x="-25" y="-13" width="50" height="26" rx="13" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="2"/><g transform="translate(-11,0) scale(.42)">${shellShape()}</g><text x="10" y="6" text-anchor="middle" font-size="17" fill="${INK}">${rope.price}</text></g>`;
      g += `<text x="${x + 72}" y="${cy + 6}" font-size="${font}" fill="${INK}">${escapeText(`${shortName(rope.a)} – ${shortName(rope.b)}`)}</text>`;
      if (status) g += `<g transform="translate(${x + 300},${cy})">${statusIcon(status, frame.stepOf[i])}</g>`;
      const pillColours =
        mark.choice === null ? ['#EEEAF6', '#8D87A8'] : mark.matched ? ['#DDF3E6', '#2A8A5B'] : ['#FFE0DA', '#C2452E'];
      const pillWords = say(mark.choice === null ? 'yourNone' : mark.choice === 'build' ? 'yourBuilt' : 'yourPassed');
      g += `<g transform="translate(${x + 388},${cy})"><rect x="-52" y="-13" width="104" height="26" rx="13" fill="${pillColours[0]}"/><text y="5.5" text-anchor="middle" font-size="${zh ? 14 : 13.5}" fill="${pillColours[1]}">${escapeText(pillWords)}</text></g>`;
      const statusWords = say(status === 'take' ? 'stTake' : status === 'loop' ? 'stLoop' : 'stWait');
      const choiceWords =
        mark.choice === null ? pillWords : `${pillWords}${say('comma')}${say(mark.matched ? 'chMatch' : 'chMiss')}`;
      const label = say('rowLbl', { rope: ropeTitle(rope.a, rope.b, rope.price), status: statusWords, choice: choiceWords });
      s += `<g class="mt" data-rope="${i}" tabindex="0" role="button" aria-label="${escapeText(label)}"${isCur ? ' aria-current="step"' : ''} opacity="${status || isCur ? 1 : 0.6}">${g}</g>`;
    });

    // The small lagoon, fitted to its box from the islands' positions.
    s += `<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="22" fill="#D3F0F8" stroke="#fff" stroke-width="4"/>`;
    const xs = level.islands.map((i) => i.x);
    const ys = level.islands.map((i) => i.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const padX = 62;
    const padTop = 40;
    const padBottom = 62;
    const scale = Math.min((boxW - 2 * padX) / Math.max(1, x1 - x0), (boxH - padTop - padBottom) / Math.max(1, y1 - y0));
    const ox = boxX + boxW / 2 - ((x0 + x1) / 2) * scale;
    const oy = boxY + padTop + (boxH - padTop - padBottom) / 2 - ((y0 + y1) / 2) * scale;
    const at = (id: string): [number, number] => {
      const island = level.islands.find((i) => i.id === id);
      return island ? [q(ox + island.x * scale), q(oy + island.y * scale)] : [0, 0];
    };
    level.ropes.forEach((rope, i) => {
      const A = at(rope.a);
      const B = at(rope.b);
      const d = `M${A[0]},${A[1]}L${B[0]},${B[1]}`;
      const status = frame.status[i];
      const mid = [q((A[0] + B[0]) / 2), q((A[1] + B[1]) / 2)];
      if (frame.current === i) s += `<path d="${d}" stroke="#FFE27A" stroke-width="22" stroke-linecap="round" opacity=".95"/>`;
      if (frame.frontier.includes(i)) s += `<path d="${d}" stroke="#8FE6FF" stroke-width="15" stroke-linecap="round" opacity=".85"/>`;
      const fresh = frame.current === i && this.timer !== null ? ' class="mapfresh"' : '';
      if (status === 'take') s += `<g${fresh}><path d="${d}" stroke="#7E5434" stroke-width="11"/><path d="${d}" stroke="#D9A06A" stroke-width="8.5" stroke-dasharray="5 3"/></g>`;
      else if (status === 'loop') s += `<path${fresh} d="${d}" stroke="#A9A5C2" stroke-width="3.5" stroke-dasharray="4 7" stroke-linecap="round"/>`;
      else s += `<path d="${d}" stroke="#fff" stroke-width="4.5" stroke-dasharray=".1 9" stroke-linecap="round"/>`;
      const loop = status === 'loop';
      s += `<g transform="translate(${mid[0]},${mid[1]})"><circle r="12.5" fill="${loop ? '#EEEAF6' : '#FFF8E6'}" stroke="${loop ? '#C9C5DA' : '#E3CF9F'}" stroke-width="2"/><text y="5" text-anchor="middle" font-size="13.5" fill="${loop ? '#8D87A8' : INK}">${rope.price}</text></g>`;
    });
    for (const island of level.islands) {
      const [x, y] = at(island.id);
      const flag = frame.colours[island.id];
      const fill = flag ? FLAG_COLOUR[flag] : '#CFCBDF';
      s += `<g transform="translate(${x},${y})"><circle r="24" fill="${fill}" stroke="#fff" stroke-width="4"/>`;
      s += `<text y="7" text-anchor="middle" font-size="${zh ? 19 : 20}" fill="#fff">${escapeText(letterOf(island.id))}</text>`;
      if (flag) s += `<g transform="translate(18,-18)"><circle r="8.5" fill="${fill}" stroke="#fff" stroke-width="2"/>${emblem(flag, '#fff', 0.58)}</g>`;
      s += `<text y="45" text-anchor="middle" font-size="14" fill="${INK}" stroke="#D3F0F8" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${escapeText(shortName(island.id))}</text></g>`;
    }
    return s;
  }

  private drawNote(level: Level, frame: MapFrame, zh: boolean): void {
    const join = zh ? '' : ' ';
    const summary = mapSummary(level);
    const k = frame.step;
    const r = frame.current !== null ? level.ropes[frame.current] : null;
    const vars = r ? { shells: shells(r.price), a: shortName(r.a), b: shortName(r.b) } : undefined;
    let text: string;
    let end: StringKey;
    if (this.mode === 'cheapest') {
      text = k === 0 || !r ? raw('k0') : raw(frame.took ? 'kTake' : 'kSkip', vars);
      end = 'kEnd';
    } else {
      text = k === 0 || !r ? raw('p0') : raw('pTake', vars);
      end = 'pEnd';
    }
    if (k === frame.last) text += join + raw(end, { c: summary.ropes, s: shells(summary.shells) });
    writePhrases(this.note, text);
    this.stepLabel.textContent = k === 0 ? say('step0') : say(k === frame.last ? 'stepDone' : 'stepLbl', { k });
  }

  private drawControls(): void {
    this.prev.disabled = this.step === 0;
    this.next.disabled = this.step === this.last();
    this.prev.setAttribute('aria-label', say('prevStep'));
    this.next.setAttribute('aria-label', say('nextStep'));
    const words = this.play.querySelector('span');
    if (words) words.textContent = say('play');
    this.play.classList.toggle('is-active', this.timer !== null);
  }

  private drawLegend(): void {
    const chip = (label: StringKey, markup: string) => {
      const node = el('span', 'chip');
      const pic = svgEl('svg', { viewBox: '0 0 52 34', 'aria-hidden': 'true', focusable: 'false' });
      setSvg(pic, markup);
      const words = el('span');
      words.textContent = say(label);
      node.append(pic, words);
      return node;
    };
    const tick = '<path d="M20,17 24,21 32,12" stroke="#2A8A5B" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    const cross = '<path d="M21,12 31,22M31,12 21,22" stroke="#C2452E" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    this.legend.replaceChildren(
      chip('legTake', `<g transform="translate(26,17)">${statusIcon('take')}</g>`),
      chip('legLoop', `<g transform="translate(26,17)">${statusIcon('loop')}</g>`),
      chip('legMatch', `<rect x="2" y="6" width="48" height="22" rx="11" fill="#DDF3E6"/>${tick}`),
      chip('legMiss', `<rect x="2" y="6" width="48" height="22" rx="11" fill="#FFE0DA"/>${cross}`),
    );
  }
}
