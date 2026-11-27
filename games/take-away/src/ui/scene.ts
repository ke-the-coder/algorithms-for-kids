/**
 * The picture: backdrop, the squirrel and Beep, their baskets, the log with
 * its row of acorns, the counter, the Take button, and the hint marks.
 *
 * The scene knows where things are and how they move. It does not know the
 * rules; the game tells it what to show and it reports taps back.
 */
import {
  beepSvg,
  headSvg,
  setHeld,
  setLights,
  setMood,
  squirrelSvg,
  type BeepMood,
  type Held,
  type SquirrelMood,
} from '../art/characters';
import { icons } from '../art/icons';
import { basketSvg, logParts, nutSvg, lightsMeter, type Nut } from '../art/items';
import { landScenery, portScenery } from '../art/scenery';
import { acornCount, say } from '../i18n';
import { button, el, fragment, round, setArt } from '@shared/dom';
import { animate, done, motion, ms, wait } from '@shared/motion';
import type { Arrangement, BasketSpot, Fit, SceneLayout } from './layouts';

export interface SceneHandlers {
  /** The acorn `index` places from the front of what is left was tapped. */
  onAcorn(index: number): void;
  onTake(): void;
}

/** What the row looks like right now. */
export interface RowView {
  /** Spots on the log: the pile the game started with. */
  readonly total: number;
  /** Acorns still on the log. */
  readonly pile: number;
  /** How many from the front are picked up. */
  readonly picked: number;
  /** Which acorns (counted from the front of what is left) can be tapped. */
  readonly tappable: (index: number) => boolean;
  /** The last one: the golden acorn or the prickly chestnut. */
  readonly end: Nut;
}

export type TakeState = 'hidden' | 'off' | 'ready';

/** Where each basket's acorns sit, as fractions of its width (from the mock). */
const HEAP: readonly [number, number][] = [
  [0.14, 0.02],
  [0.36, -0.04],
  [0.58, 0.0],
  [0.25, 0.1],
  [0.47, 0.08],
  [0.68, 0.1],
  [0.05, 0.12],
];

function pin(node: HTMLElement, x: number, y: number): void {
  node.style.left = `${round(x)}px`;
  node.style.top = `${round(y)}px`;
}

function box(node: HTMLElement, w: number, h = w): void {
  node.style.width = `${round(w)}px`;
  node.style.height = `${round(h)}px`;
}

interface Basket {
  readonly root: HTMLElement;
  readonly heap: HTMLElement;
  count: number;
  special: boolean;
}

export class Scene {
  readonly root = el('div', 'world', { role: 'group' });

  private layout!: SceneLayout;
  private place!: Arrangement;
  private fit!: Fit;

  private readonly scenery = el('div', 'scenery-host');
  private readonly squirrel = el('div', 'actor squirrel-actor', { role: 'img' });
  private readonly beep = el('div', 'actor beep-actor', { role: 'img' });
  private readonly squirrelArt: SVGElement;
  private readonly beepArt: SVGElement;
  private readonly chip = el('div', 'chip');
  private readonly chipMeter = el('span', 'chip-meter');
  private readonly chipText = el('span');
  private readonly baskets: Record<'you' | 'beep', Basket>;
  private readonly rowArt = el('div', 'row-art');
  private readonly acorns: HTMLButtonElement[] = [];
  private readonly counter = el('div', 'counter');
  private readonly counterPic = el('span', 'counter-pic');
  private readonly counterText = el('span', 'counter-text');
  private readonly take = button('take', 'take');
  private readonly takeLabel = el('span', 'take-label');
  private readonly hintMarks = el('div', 'hint-marks', { 'aria-hidden': 'true' });

  private row: RowView = { total: 7, pile: 7, picked: 0, tappable: () => false, end: 'gold' };
  private lights = 1;
  private counterMode: 'count' | 'leave' | 'none' = 'count';
  private hintCount: number | null = null;

  constructor(private readonly handlers: SceneHandlers) {
    this.root.append(this.scenery);

    this.baskets = { you: this.makeBasket(), beep: this.makeBasket() };
    this.root.append(this.baskets.you.root, this.baskets.beep.root);

    setArt(this.squirrel, squirrelSvg());
    setArt(this.beep, beepSvg());
    this.squirrelArt = this.squirrel.querySelector('svg')!;
    this.beepArt = this.beep.querySelector('svg')!;
    this.root.append(this.squirrel, this.beep);

    this.chip.append(this.chipMeter, this.chipText);
    this.root.append(this.chip, this.rowArt);

    for (let index = 0; index < 16; index += 1) {
      const acorn = button('acorn', 'acorn', { 'data-index': index });
      acorn.append(el('span', 'acorn-spot'), el('span', 'acorn-glow'), el('span', 'acorn-body'));
      acorn.addEventListener('click', () => {
        const at = this.acorns.indexOf(acorn) - (this.row.total - this.row.pile);
        if (at >= 0) this.handlers.onAcorn(at);
      });
      this.acorns.push(acorn);
      this.root.append(acorn);
    }

    this.counter.append(this.counterPic, this.counterText);
    this.root.append(this.counter);

    const takeIcon = el('span', 'take-icon', { 'aria-hidden': 'true' });
    takeIcon.append(fragment(icons.take));
    this.take.append(el('span', 'take-halo', { 'aria-hidden': 'true' }), takeIcon, this.takeLabel);
    this.take.addEventListener('click', () => this.handlers.onTake());
    this.root.append(this.take, this.hintMarks);
  }

  private makeBasket(): Basket {
    const root = el('div', 'basket', { 'aria-hidden': 'true' });
    const heap = el('div', 'basket-heap');
    const front = el('div', 'basket-front');
    setArt(front, basketSvg());
    root.append(heap, front);
    return { root, heap, count: 0, special: false };
  }

  // -------------------------------------------------------------- layout --

  setFit(fit: Fit): void {
    this.fit = fit;
    this.root.style.transform = `translate(${round(fit.offsetX)}px, ${round(fit.offsetY)}px) scale(${fit.scale})`;
    this.root.dataset.hud = fit.hud;
    if (this.layout !== fit.layout) {
      this.layout = fit.layout;
      this.root.dataset.layout = fit.layout.id;
      box(this.root, fit.layout.width, fit.layout.height);
      setArt(this.scenery, fit.layout.id === 'land' ? landScenery() : portScenery());
    }
    this.arrange();
  }

  /** Puts everything in its place for the current layout and row length. */
  private arrange(): void {
    if (!this.layout) return;
    const place = this.layout.arrange(this.row.total);
    this.place = place;

    for (const [node, spot] of [
      [this.squirrel, place.squirrel],
      [this.beep, place.beep],
    ] as const) {
      pin(node, spot.x, spot.y);
      box(node, spot.size);
    }
    this.placeBasket(this.baskets.you, place.basketYou);
    this.placeBasket(this.baskets.beep, place.basketBeep);
    pin(this.chip, place.chip.x, place.chip.y);
    pin(this.counter, place.counter.x, place.counter.y);
    pin(this.take, place.take.x, place.take.y);
    box(this.take, place.take.size);
    this.take.style.setProperty('--size', `${place.take.size}px`);
    this.drawRow();
  }

  private placeBasket(basket: Basket, spot: BasketSpot): void {
    pin(basket.root, spot.x, spot.y);
    box(basket.root, spot.w, (spot.w * 2) / 3);
    this.fillBasket(basket);
  }

  // ------------------------------------------------------------- the row --

  setRow(view: RowView): void {
    const resized = view.total !== this.row.total;
    this.row = view;
    if (resized) this.arrange();
    else this.drawRow();
  }

  /** The log, its carved numbers and the dimples where acorns were, then the acorns themselves. */
  private drawRow(): void {
    if (!this.place) return;
    const { total, pile, picked } = this.row;
    const { slots, logs, logH, acorn } = this.place.row;
    const first = total - pile;
    const { width, height } = this.layout;

    let art = '';
    for (const log of logs) art += logParts(log.x, log.y, log.w, logH);
    slots.forEach((slot, index) => {
      const y = slot.logY + logH * 0.72;
      const size = logH * 0.36;
      const number = total - index;
      art += `<text x="${slot.cx}" y="${y + 1.5}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#C69259">${number}</text>`;
      art += `<text x="${slot.cx}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#6E4522">${number}</text>`;
      if (index < first) {
        art += `<ellipse cx="${slot.cx}" cy="${slot.logY + logH * 0.12}" rx="${acorn * 0.24}" ry="${logH * 0.07}" fill="#7A5230" opacity="0.55"/>`;
      }
    });
    this.rowArt.replaceChildren(
      fragment(
        `<svg class="row-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" overflow="visible" aria-hidden="true" focusable="false">${art}</svg>`,
      ),
    );

    const slotW = slots.length > 1 ? slots[1].cx - slots[0].cx : acorn + 4;
    const lift = acorn * 0.45;
    this.acorns.forEach((node, index) => {
      const slot = slots[index];
      const onLog = slot !== undefined && index >= first;
      node.hidden = !onLog;
      node.getAnimations().forEach((animation) => animation.cancel());
      if (!onLog) return;
      const kind: Nut = index === total - 1 ? this.row.end : 'acorn';
      const body = node.querySelector('.acorn-body') as HTMLElement;
      if (body.dataset.kind !== kind) {
        setArt(body, nutSvg(kind));
        body.dataset.kind = kind;
      }
      const at = index - first;
      const isPicked = at < picked;
      const w = Math.min(slotW, acorn * 1.3);
      // The button reaches from above a lifted acorn down to the log, so it is easy to hit.
      pin(node, slot.cx - w / 2, slot.logY - acorn - lift);
      box(node, w, acorn + lift + logH * 0.4);
      node.style.setProperty('--acorn', `${round(acorn)}px`);
      node.style.setProperty('--lift', `${round(lift)}px`);
      node.classList.toggle('is-picked', isPicked);
      node.classList.toggle('is-end', kind !== 'acorn');
      const tappable = this.row.tappable(at);
      node.tabIndex = tappable || isPicked ? 0 : -1;
      node.setAttribute('aria-pressed', String(isPicked));
      const name = kind === 'gold' ? say('goldName') : kind === 'chestnut' ? say('pricklyName') : '';
      const label = isPicked
        ? say('acornPicked', { n: total - index })
        : tappable
          ? say('acornPick', { n: total - index, k: at + 1 })
          : say('acornWait', { n: total - index });
      node.setAttribute('aria-label', name ? `${name}. ${label}` : label);
    });
    this.drawHint();
  }

  /** A small friendly shake: that acorn can't be picked yet. */
  shake(index: number): void {
    const node = this.acorns[this.row.total - this.row.pile + index];
    if (!node || motion.calm) return;
    animate(
      node.querySelector('.acorn-body')!,
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px) rotate(-6deg)' },
        { transform: 'translateX(6px) rotate(6deg)' },
        { transform: 'translateX(-4px) rotate(-3deg)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 380, easing: 'ease-out' },
    );
  }

  /** The newly picked acorn hops up. */
  hop(index: number): void {
    const node = this.acorns[this.row.total - this.row.pile + index];
    if (!node || motion.calm) return;
    animate(
      node.querySelector('.acorn-body')!,
      [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }],
      { duration: 280, easing: 'ease-out', composite: 'add' },
    );
  }

  focusAcorn(index: number): void {
    this.acorns[this.row.total - this.row.pile + index]?.focus({ preventScroll: true });
  }

  /**
   * The front `count` acorns arc into a basket, one after another. Resolves
   * when the last one has landed. `onLand` hears each landing.
   */
  async takeAway(count: number, who: 'you' | 'beep', onLand: () => void): Promise<void> {
    const { total, pile } = this.row;
    const first = total - pile;
    const basket = this.baskets[who];
    const spot = who === 'you' ? this.place.basketYou : this.place.basketBeep;
    const flights: Promise<void>[] = [];
    for (let step = 0; step < count; step += 1) {
      const node = this.acorns[first + step];
      const isEnd = first + step === total - 1;
      const slot = this.place.row.slots[first + step];
      const heapIndex = Math.min(HEAP.length - 1, basket.count + step);
      const [fx, fy] = HEAP[heapIndex];
      const a = spot.w * 0.36;
      const tx = spot.x + fx * spot.w + a / 2;
      const ty = spot.y + (fy - 0.18) * spot.w + a / 2;
      const acorn = this.place.row.acorn;
      const lifted = node.classList.contains('is-picked') ? acorn * 0.45 : 0;
      const sx = slot.cx;
      const sy = slot.logY - acorn / 2 - lifted;
      const dx = tx - sx;
      const dy = ty - sy;
      const shrink = a / acorn;
      const delay = motion.calm ? 0 : step * 140;
      const flight = (async () => {
        await wait(delay);
        const keyframes: Keyframe[] = motion.calm
          ? [{ transform: 'translate(0, 0)' }, { transform: `translate(${dx}px, ${dy + lifted}px) scale(${shrink})` }]
          : [
              { transform: 'translate(0, 0)', offset: 0 },
              {
                transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 150 + lifted}px) scale(${(1 + shrink) / 2})`,
                offset: 0.5,
                easing: 'ease-in',
              },
              { transform: `translate(${dx}px, ${dy + lifted}px) scale(${shrink})`, offset: 1 },
            ];
        node.classList.add('is-flying');
        await done(animate(node, keyframes, { duration: ms(560), easing: 'ease-out', fill: 'forwards' }));
        node.hidden = true;
        node.classList.remove('is-flying');
        basket.count += 1;
        if (isEnd) basket.special = true;
        this.fillBasket(basket);
        onLand();
      })();
      flights.push(flight);
    }
    await Promise.all(flights);
  }

  /** The baskets as they should be, with no animation (after undo or a new game). */
  setBaskets(you: number, beep: number, special: 'you' | 'beep' | null): void {
    this.baskets.you.count = you;
    this.baskets.beep.count = beep;
    this.baskets.you.special = special === 'you';
    this.baskets.beep.special = special === 'beep';
    this.fillBasket(this.baskets.you);
    this.fillBasket(this.baskets.beep);
  }

  private fillBasket(basket: Basket): void {
    const spot = basket === this.baskets.you ? this.place?.basketYou : this.place?.basketBeep;
    if (!spot) return;
    const shown = Math.min(basket.count, HEAP.length);
    const a = spot.w * 0.36;
    const nodes: HTMLElement[] = [];
    for (let index = 0; index < shown; index += 1) {
      const [fx, fy] = HEAP[index];
      const node = el('span', 'heap-nut');
      const special = basket.special && index === shown - 1;
      setArt(node, nutSvg(special ? this.row.end : 'acorn', false));
      pin(node, fx * spot.w, (fy - 0.18) * spot.w);
      box(node, a);
      nodes.push(node);
    }
    basket.heap.replaceChildren(...nodes);
  }

  // ------------------------------------------------------ counter, chip --

  /** "10 acorns", or while acorns are picked, "8 left for Beep" with Beep's face. Or nothing. */
  setCounter(mode: 'count' | 'leave' | 'none'): void {
    this.counterMode = mode;
    this.refreshCounter();
  }

  private refreshCounter(): void {
    const mode = this.counterMode;
    this.counter.hidden = mode === 'none';
    this.counter.classList.toggle('is-leave', mode === 'leave');
    if (mode === 'leave') {
      setArt(this.counterPic, headSvg('beep', this.lights));
      this.counterPic.className = 'counter-pic head';
      this.counterText.textContent = say('leftFor', { n: this.row.pile - this.row.picked });
    } else {
      setArt(this.counterPic, nutSvg('acorn', false));
      this.counterPic.className = 'counter-pic';
      this.counterText.textContent = acornCount(this.row.pile);
    }
  }

  /** Beep's look-ahead: the lights on its antenna and the chip under it. */
  setLookAhead(lights: number, lookAhead: number | 'end'): void {
    this.lights = lights;
    setLights(this.beepArt, lights);
    setArt(this.chipMeter, lightsMeter(lights));
    this.chipText.textContent = say(lookAhead === 1 ? 'looks.1' : lookAhead === 2 ? 'looks.2' : 'looks.end');
  }

  // ---------------------------------------------------------- Take button --

  setTake(state: TakeState, picked: number, hinted = false): void {
    this.take.hidden = state === 'hidden';
    this.take.disabled = state !== 'ready';
    this.take.classList.toggle('is-off', state === 'off');
    this.take.classList.toggle('is-ready', state === 'ready');
    this.take.classList.toggle('is-hinted', hinted && state === 'ready');
    this.takeLabel.textContent = say('take');
    this.take.setAttribute('aria-label', state === 'ready' ? say('takeLabel', { n: picked }) : say('takeNone'));
  }

  focusTake(): void {
    this.take.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------- characters --

  setSquirrel(mood: SquirrelMood, held: Held = 'gold'): void {
    setMood(this.squirrelArt, mood);
    setHeld(this.squirrelArt, held);
  }

  setBeep(mood: BeepMood, held: Held = 'gold'): void {
    setMood(this.beepArt, mood);
    setHeld(this.beepArt, held);
  }

  /** While Beep thinks, its antenna lights chase along the bar. */
  setThinking(on: boolean): void {
    this.beep.classList.toggle('is-thinking', on);
  }

  setCelebrating(on: boolean): void {
    this.root.classList.toggle('is-celebrating', on);
  }

  /** Beep's head, in window pixels: where its thought bubble points. */
  beepHead(): { left: number; right: number; top: number; bottom: number } {
    const spot = this.place.beep;
    const s = this.fit.scale;
    const x = (v: number) => this.fit.offsetX + v * s;
    const y = (v: number) => this.fit.offsetY + v * s;
    return {
      left: x(spot.x + spot.size * 0.2),
      right: x(spot.x + spot.size * 0.8),
      top: y(spot.y + spot.size * 0.02),
      bottom: y(spot.y + spot.size * 0.57),
    };
  }

  /** The top of the squirrel's head, in window pixels: cards in an upright phone stop above it. */
  squirrelTop(): number {
    const spot = this.place.squirrel;
    return this.fit.offsetY + (spot.y - spot.size * 0.02) * this.fit.scale;
  }

  /** The row of acorns, in window pixels. */
  rowBox(): { top: number; bottom: number } {
    const s = this.fit.scale;
    const ys = this.place.row.slots.map((slot) => slot.logY);
    return {
      top: this.fit.offsetY + (Math.min(...ys) - this.place.row.acorn * 1.6) * s,
      bottom: this.fit.offsetY + (Math.max(...ys) + this.place.row.logH) * s,
    };
  }

  // ------------------------------------------------------------- labels --

  refreshLabels(): void {
    this.root.setAttribute('aria-label', say('scene'));
    this.squirrel.setAttribute('aria-label', say('you'));
    this.beep.setAttribute('aria-label', say('beep'));
    this.drawRow();
    this.refreshCounter();
    this.takeLabel.textContent = say('take');
  }

  // --------------------------------------------------------------- hints --

  /** Rings the acorns to take, with a bouncing arrow over them; null clears it. */
  setHint(count: number | null): void {
    this.hintCount = count;
    this.drawHint();
  }

  private drawHint(): void {
    const count = this.hintCount;
    if (count === null || !this.place) {
      this.hintMarks.replaceChildren();
      return;
    }
    const { total, pile } = this.row;
    const first = total - pile;
    const { slots, acorn } = this.place.row;
    // One ring per log the acorns sit on (in portrait, the front acorns can wrap to the next row).
    const groups: { a: number; b: number }[] = [];
    for (let index = first; index < first + count; index += 1) {
      const last = groups[groups.length - 1];
      if (last && slots[index].logY === slots[last.b].logY) last.b = index;
      else groups.push({ a: index, b: index });
    }
    const marks: HTMLElement[] = [];
    groups.forEach((group, number) => {
      const a = slots[group.a];
      const b = slots[group.b];
      const cx = (a.cx + b.cx) / 2;
      const cy = a.logY - acorn * 0.5;
      const rw = b.cx - a.cx + acorn * 1.45;
      const rh = acorn * 1.6;
      const ring = el('div', 'hint-ring');
      pin(ring, cx - rw / 2, cy - rh / 2);
      box(ring, rw, rh);
      marks.push(ring);
      if (number === 0) {
        const arrow = el('div', 'hint-arrow');
        arrow.append(fragment(icons.down));
        pin(arrow, cx - 26, cy - rh / 2 - 66);
        marks.push(arrow);
      }
    });
    this.hintMarks.replaceChildren(...marks);
  }

  /** Hides the hint marks while acorns are picked: the highlight moves to Take. */
  setHintVisible(visible: boolean): void {
    this.hintMarks.hidden = !visible;
  }

  setInteractive(on: boolean): void {
    this.root.classList.toggle('is-locked', !on);
    this.root.inert = !on;
  }
}
