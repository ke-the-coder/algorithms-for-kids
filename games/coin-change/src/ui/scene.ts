/**
 * The shop, drawn in SVG: the backdrop, the shelf (goods, or the coin
 * jars), the elephant, the item for sale, the mat, the purse, the coins in
 * flight and the effects on top (the overpay ring, the hint's pointer,
 * confetti).
 *
 * The scene is drawn in a 1200 × 590 space, anchored to the bottom; the
 * counter's back edge is at y = 296 and the mat lies on it. Each layout has
 * its own position table, as in the mock: upright phones re-arrange the shop
 * (the jars go up on a high shelf, the elephant stands in the middle, the
 * purse coins are bigger), and phones on their side crop it.
 *
 * The scene knows where things go and how they move; it never decides what
 * is allowed. That is the game's job, with the rules in logic/.
 */
import { animate, done, motion, ms, wait } from '@shared/motion';
import { coin, coinColours, INK, PURSE_R, q } from '../art/coins';
import { elephant, type Mood } from '../art/elephant';
import { goods, priceTag, shelfGoods } from '../art/goods';
import {
  backdrop,
  bangArt,
  confetti,
  JAR_H,
  jarArt,
  jarCoinSpots,
  jarLid,
  jarTag,
  pencilArt,
  pointerArt,
  purseBack,
  purseFront,
  shelfPlank,
} from '../art/scenery';
import type { Item } from '../logic/levels';
import { groupStart, groupValue, matValue, type Mat } from '../logic/rules';
import type { Jar, JarLook } from '../logic/shop';
import { setSvg, svgEl } from './svg';

export type Mode = 'wide' | 'portrait' | 'short';

interface Pos {
  readonly viewBox: string;
  /** The awning's top edge. */
  readonly awning: number;
  /** The elephant: x, y, scale. */
  readonly elephant: readonly [number, number, number];
  /** The shelf: left, right, the y it stands on. */
  readonly shelf: readonly [number, number, number];
  /** The purse: x, y, scale. */
  readonly purse: readonly [number, number, number];
  /** The counter's painted sign. */
  readonly sign: readonly [number, number] | null;
}

const POS: Record<Mode, Pos> = {
  wide: { viewBox: '0 0 1200 590', awning: 0, elephant: [1025, 296, 1], shelf: [64, 830, 270], purse: [400, 470, 1], sign: [935, 492] },
  portrait: { viewBox: '230 -200 740 810', awning: -130, elephant: [600, 296, 0.92], shelf: [236, 964, 62], purse: [600, 474, 1.28], sign: null },
  short: { viewBox: '40 40 1160 552', awning: 0, elephant: [1036, 296, 0.8], shelf: [64, 830, 270], purse: [400, 470, 1.08], sign: [935, 492] },
};

/** The y of the dots' centres on the mat. */
const MAT_Y = 330;
/** How far apart the purse coins sit, before the purse's scale. */
const PURSE_GAP = 140;
const PURSE_W = 210;

export interface MatGeometry {
  readonly x0: number;
  /** The width of one dot's cell. */
  readonly cw: number;
  /** A coin's radius on the mat. */
  readonly r: number;
  /** Where the item stands. */
  readonly itemX: number;
}

export interface SceneHandlers {
  readonly coin: (value: number) => void;
  readonly group: (index: number) => void;
  readonly jar: (n: number) => void;
}

export type PointerTarget =
  | { readonly kind: 'coin'; readonly value: number }
  | { readonly kind: 'jar'; readonly n: number }
  | { readonly kind: 'group'; readonly index: number };

/** What the scene is showing: everything it needs to draw the mat, the jars and the purse. */
export interface SceneState {
  readonly coins: readonly number[];
  readonly price: number;
  readonly item: Item;
  readonly mat: Mat;
  /** One id per group on the mat, so a group keeps its place when others come and go. */
  readonly ids: readonly number[];
  readonly jars: readonly { readonly jar: Jar; readonly look: JarLook }[];
  /** What can be tapped right now. */
  readonly live: { readonly purse: boolean; readonly mat: boolean; readonly jars: boolean };
  readonly labels: {
    readonly coin: (value: number) => string;
    readonly group: (index: number) => string;
    readonly jar: (jar: Jar, look: JarLook) => string;
    readonly mat: string;
  };
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly title = svgEl('title');
  private readonly bgLayer = svgEl('g', { class: 'no-hit' });
  private readonly shelfLayer = svgEl('g', { class: 'no-hit' });
  /**
   * The jars stand on the shelf but are drawn after the mat: they never
   * overlap it, and this way Tab goes purse, mat, jars.
   */
  private readonly jarLayer = svgEl('g');
  private readonly elephantLayer = svgEl('g', { class: 'no-hit' });
  private readonly itemLayer = svgEl('g', { class: 'no-hit' });
  private readonly matLayer = svgEl('g', { class: 'mat', role: 'group' });
  private readonly purseLayer = svgEl('g');
  private readonly flyLayer = svgEl('g', { class: 'no-hit' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly pointerLayer = svgEl('g', { class: 'no-hit' });
  private mode: Mode = 'wide';
  private state: SceneState | null = null;
  private mood: Mood = 'idle';
  private jumping = false;
  private over = false;
  private party = false;
  private pointer: PointerTarget | null = null;
  /** Item drawn handed to the child (after a win), not on its stand. */
  private itemGiven = false;

  constructor(private readonly handlers: SceneHandlers) {
    this.svg = svgEl('svg', { class: 'scene', viewBox: POS.wide.viewBox, preserveAspectRatio: 'xMidYMax meet', role: 'img' });
    this.svg.append(
      this.title,
      this.bgLayer,
      this.shelfLayer,
      this.elephantLayer,
      this.itemLayer,
      this.purseLayer,
      this.matLayer,
      this.jarLayer,
      this.flyLayer,
      this.fxLayer,
      this.pointerLayer,
    );
    this.svg.addEventListener('click', (event) => this.act(event.target as Element));
    this.svg.addEventListener('keydown', (event) => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element && this.act(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
  }

  private act(target: Element): boolean {
    const purse = target.closest<SVGGElement>('.coinbtn');
    if (purse) {
      this.handlers.coin(Number(purse.dataset.c));
      return true;
    }
    const jar = target.closest<SVGGElement>('.jar');
    if (jar?.classList.contains('tap')) {
      this.handlers.jar(Number(jar.dataset.j));
      return true;
    }
    const group = target.closest<SVGGElement>('.matg');
    if (group?.classList.contains('tap')) {
      this.handlers.group(Number(group.dataset.g));
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ layout

  get layout(): Mode {
    return this.mode;
  }

  setMode(mode: Mode): void {
    this.mode = mode;
    this.svg.setAttribute('viewBox', POS[mode].viewBox);
    const pos = POS[mode];
    setSvg(this.bgLayer, backdrop(pos.awning, pos.sign));
    if (this.state) this.drawAll();
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  geometry(price = this.state?.price ?? 6): MatGeometry {
    if (this.mode === 'portrait') {
      // Upright phones: the mat starts at the left edge, and leaves room for the item and its tag on the right.
      const cw = Math.min(80, 530 / price);
      return { x0: 255, cw, r: Math.min(26, cw * 0.36), itemX: Math.max(760, 255 + price * cw + 70) };
    }
    const cw = Math.min(80, 660 / price);
    return { x0: 772 - price * cw, cw, r: Math.min(26, cw * 0.36), itemX: 842 };
  }

  private pursePos(value: number): [number, number, number] {
    const [px, py, k] = POS[this.mode].purse;
    const coins = this.state?.coins ?? [value];
    const i = coins.indexOf(value);
    const dx = (i - (coins.length - 1) / 2) * PURSE_GAP;
    return [px + dx * k, py - 24 * k, k];
  }

  jarPos(n: number): [number, number] {
    const count = this.state?.jars.length ?? 10;
    const [x0, , y] = POS[this.mode].shelf;
    if (this.mode === 'portrait') return [600 + (n - (count + 1) / 2) * 72, y];
    return [x0 + 56 + (n - 1) * 72, y];
  }

  private groupX(mat: Mat, index: number): { x: number; w: number } {
    const g = this.geometry();
    return { x: g.x0 + groupStart(mat, index) * g.cw, w: groupValue(mat[index]) * g.cw };
  }

  // ------------------------------------------------------------------ drawing

  /** Shows a new state. Groups that stay on the mat slide to their new places. */
  show(state: SceneState, options: { slide?: boolean; full?: boolean } = {}): void {
    const before = options.slide ? this.groupPlaces() : null;
    const fresh = !this.state || options.full || this.state.price !== state.price || this.state.item !== state.item || this.state.coins !== state.coins;
    const jarsChanged = !this.state || this.state.jars.length !== state.jars.length || this.state.jars.some((j, i) => j.jar !== state.jars[i]?.jar);
    this.state = state;
    if (fresh) this.drawAll();
    else {
      if (jarsChanged) this.drawShelf();
      else this.markShelf();
      this.drawMat();
      this.markPurse();
    }
    if (before) this.slideFrom(before);
    this.drawFx();
  }

  private drawAll(): void {
    this.drawShelf();
    this.drawElephant();
    this.drawItem();
    this.drawPurse();
    this.drawMat();
    this.drawFx();
  }

  private drawShelf(): void {
    const s = this.state;
    if (!s) return;
    const [x0, x1, y] = POS[this.mode].shelf;
    let markup = shelfPlank(x0, x1, y);
    let jars = '';
    if (s.jars.length) {
      for (const { jar, look } of s.jars) {
        const [x, jy] = this.jarPos(jar.n);
        const art = jarArt(jar.n, jar.coins ?? [], { target: look === 'target', later: look === 'later' });
        jars +=
          `<g class="tapk jar" data-j="${jar.n}" transform="translate(${q(x)},${jy})">` +
          '<rect class="hit" x="-36" y="-108" width="72" height="116" rx="14"/><rect class="ring" x="-38" y="-108" width="76" height="114" rx="18"/>' +
          `<g class="jb">${art}</g></g>`;
      }
    } else {
      const kinds = ['pops', 'sweets', 'gifts', 'duck'] as const;
      const span = x1 - x0;
      kinds.forEach((kind, i) => {
        markup += `<g transform="translate(${q(x0 + (span * (i + 0.5)) / kinds.length)},${y})">${shelfGoods(kind)}</g>`;
      });
    }
    setSvg(this.shelfLayer, markup);
    setSvg(this.jarLayer, jars);
    this.markShelf();
  }

  /** Jars glow and bob when they fit exactly what is left, and fade when they are too big. */
  private markShelf(): void {
    const s = this.state;
    if (!s) return;
    for (const { jar, look } of s.jars) {
      const node = this.jarLayer.querySelector<SVGGElement>(`.jar[data-j="${jar.n}"]`);
      if (!node) continue;
      const can = s.live.jars && (look === 'fits' || look === 'pour');
      node.classList.toggle('dim', look === 'tooBig' || look === 'later');
      node.classList.toggle('fit', s.live.jars && look === 'fits');
      node.classList.toggle('target', look === 'target');
      node.classList.toggle('tap', can);
      this.tabbable(node, can);
      node.setAttribute('aria-label', s.labels.jar(jar, look));
      node.setAttribute('role', can ? 'button' : 'img');
    }
  }

  private tabbable(node: Element, on: boolean): void {
    if (on) node.setAttribute('tabindex', '0');
    else node.removeAttribute('tabindex');
  }

  setMood(mood: Mood, jump = false): void {
    if (mood === this.mood && jump === this.jumping) return;
    this.mood = mood;
    this.jumping = jump;
    this.drawElephant();
  }

  private drawElephant(): void {
    const [x, y, k] = POS[this.mode].elephant;
    setSvg(
      this.elephantLayer,
      `<g transform="translate(${x},${y}) scale(${k})"><g class="hopper${this.jumping ? ' jump' : ''}"><g class="elephant">${elephant(this.mood)}</g></g></g>`,
    );
  }

  /** The elephant glances at the mat when a coin lands. */
  glance(): void {
    const eyes = this.elephantLayer.querySelector('.eyes');
    if (!eyes || motion.calm) return;
    animate(eyes, [{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,5px)', offset: 0.2 }, { transform: 'translate(-5px,5px)', offset: 0.75 }, { transform: 'translate(0,0)' }], {
      duration: 900,
      easing: 'ease-in-out',
    });
  }

  private drawItem(): void {
    const s = this.state;
    if (!s) return;
    const g = this.geometry();
    const it = goods(s.item);
    const [tx, ty] = it.tie;
    const tag = `<path d="M${tx},${ty}C${tx + 10},${ty + 4} ${tx + 14},${ty + 6} ${tx + 16},${ty + 12}" stroke="#8A5A3A" stroke-width="2.4" fill="none"/><g transform="translate(${tx + 16},${ty + 12})">${priceTag(s.price)}</g>`;
    const given = this.itemGiven ? this.givenTransform() : '';
    setSvg(this.itemLayer, `<g class="item" transform="translate(${q(g.itemX)},300)"><g class="itemhop"${given ? ` style="transform:${given}"` : ''}>${it.art}${tag}</g></g>`);
  }

  /**
   * Where the item goes when it is handed to the child: forward, off the
   * counter and down beside the purse, clear of the mat and the shelf.
   */
  private givenOffset(): [number, number] {
    const [x, y] = this.mode === 'portrait' ? [870, 490] : [700, 560];
    return [q(x - this.geometry().itemX), y - 300];
  }

  private givenTransform(): string {
    const [dx, dy] = this.givenOffset();
    // Tall things (the balloon) shrink a little, so they stay below the counter's edge.
    const k = this.state ? Math.min(1, 200 / goods(this.state.item).height) : 1;
    return `translate(${dx}px,${dy}px) scale(${q(k * 100) / 100})`;
  }

  private drawPurse(): void {
    const s = this.state;
    if (!s) return;
    const [px, py, k] = POS[this.mode].purse;
    let markup = `<g transform="translate(${px},${py}) scale(${k})">${purseBack(PURSE_W)}${purseFront(PURSE_W)}`;
    s.coins.forEach((v, i) => {
      const dx = (i - (s.coins.length - 1) / 2) * PURSE_GAP;
      const r = PURSE_R[v] ?? 44;
      markup +=
        `<g class="tapk coinbtn" data-c="${v}" transform="translate(${dx},-24)">` +
        `<circle class="hit" r="66"/><ellipse cx="3" cy="${r - 3}" rx="${q(r * 0.92)}" ry="9" fill="${INK}" opacity=".18"/><circle class="ring" r="${r + 10}"/><g class="cb">${coin(v, r)}</g></g>`;
    });
    setSvg(this.purseLayer, `${markup}</g>`);
    this.markPurse();
  }

  private markPurse(): void {
    const s = this.state;
    if (!s) return;
    for (const node of this.purseLayer.querySelectorAll<SVGGElement>('.coinbtn')) {
      const v = Number(node.dataset.c);
      // Purse coins stay in the tab order while a card is up, so a tap can wobble them.
      node.classList.toggle('tap', true);
      node.classList.toggle('quiet', !s.live.purse);
      this.tabbable(node, true);
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', s.labels.coin(v));
      node.setAttribute('aria-disabled', String(!s.live.purse));
    }
  }

  private drawMat(): void {
    const s = this.state;
    if (!s) return;
    const focusedId = this.focusedGroupId();
    const g = this.geometry();
    const n = s.price;
    const total = matValue(s.mat);
    const cells = Math.max(n, total);
    const width = n * g.cw;
    let markup =
      `<rect x="${q(g.x0 - 16)}" y="302" width="${q(width + 32)}" height="78" rx="20" fill="${INK}" opacity=".12"/>` +
      `<rect class="felt" x="${q(g.x0 - 16)}" y="298" width="${q(width + 32)}" height="78" rx="20" fill="#3DB37A"/>` +
      `<rect x="${q(g.x0 - 8)}" y="305" width="${q(width + 16)}" height="64" rx="14" fill="none" stroke="#A6E4C1" stroke-width="2.5" stroke-dasharray="7 6"/>`;
    const dotR = Math.min(19, g.cw * 0.27);
    for (let i = 0; i < cells; i += 1) {
      const cx = q(g.x0 + (i + 0.5) * g.cw);
      const over = i >= n;
      markup += `<circle class="dot" data-i="${i}" cx="${cx}" cy="${MAT_Y}" r="${q(dotR)}" fill="${over ? 'rgba(236,90,67,.12)' : 'rgba(255,255,255,.12)'}" stroke="${over ? '#EC5A43' : '#E9F7EE'}" stroke-width="3" stroke-dasharray="5 4"/>`;
      if (!over) markup += `<text x="${cx}" y="371" text-anchor="middle" font-size="${i === n - 1 ? 16 : 13}" fill="${i === n - 1 ? '#FFF8E6' : '#C6EBD5'}">${i + 1}</text>`;
    }
    s.mat.forEach((group, gi) => {
      const { x: gx, w: gw } = this.groupX(s.mat, gi);
      let x = gx;
      let inner = '';
      for (const v of group.coins) {
        inner += this.matCoin(v, x, n);
        x += v * g.cw;
      }
      const label = s.labels.group(gi);
      markup +=
        `<g class="tapk matg${s.live.mat ? ' tap' : ''}" data-g="${gi}" data-id="${s.ids[gi]}"${s.live.mat ? ' tabindex="0" role="button"' : ''} aria-label="${escapeAttr(label)}">` +
        `<g class="slide"><rect class="hit" x="${q(gx)}" y="296" width="${q(gw)}" height="72" rx="20"/><rect class="ring" x="${q(gx - 2)}" y="300" width="${q(gw + 4)}" height="60" rx="30"/>${inner}`;
      if (group.jar !== undefined) markup += `<g class="jtag" transform="translate(${q(gx + gw / 2)},299)">${jarTag(group.jar, gw)}</g>`;
      markup += '</g></g>';
    });
    setSvg(this.matLayer, markup);
    this.matLayer.setAttribute('aria-label', s.labels.mat);
    if (focusedId !== null) {
      const again = this.matLayer.querySelector<SVGGElement>(`.matg[data-id="${focusedId}"]`);
      if (again?.classList.contains('tap')) again.focus();
    }
  }

  /** One coin on the mat: its bar across the dots it covers, notches at each dot it passes, and the coin. */
  private matCoin(v: number, x: number, price: number): string {
    const g = this.geometry();
    const k = coinColours(v);
    const over = (x - g.x0) / g.cw + v > price + 0.01;
    let s = `<g class="mcoin" data-v="${v}"><rect class="bar" x="${q(x + 4)}" y="306" width="${q(v * g.cw - 8)}" height="48" rx="24" fill="${k.bar}" stroke="${over ? '#EC5A43' : k.d}" stroke-width="3"${over ? ' stroke-dasharray="7 5"' : ''}/>`;
    for (let j = 1; j < v; j += 1) {
      const nx = q(x + j * g.cw);
      s += `<path d="M${nx} 309v8M${nx} 343v8" stroke="${k.d}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>`;
    }
    s += `<g transform="translate(${q(x + (v * g.cw) / 2)},${MAT_Y})"><g class="face">${coin(v, q(g.r))}</g></g></g>`;
    return s;
  }

  private focusedGroupId(): number | null {
    const active = document.activeElement;
    if (!(active instanceof Element) || !this.matLayer.contains(active)) return null;
    const id = active.closest<SVGGElement>('.matg')?.dataset.id;
    return id === undefined ? null : Number(id);
  }

  /** The mat group with an id, for focusing. */
  groupElement(index: number): SVGGElement | null {
    return this.matLayer.querySelector<SVGGElement>(`.matg[data-g="${index}"]`);
  }

  coinElement(value: number): SVGGElement | null {
    return this.purseLayer.querySelector<SVGGElement>(`.coinbtn[data-c="${value}"]`);
  }

  jarElement(n: number): SVGGElement | null {
    return this.jarLayer.querySelector<SVGGElement>(`.jar[data-j="${n}"]`);
  }

  private groupPlaces(): Map<string, number> {
    const places = new Map<string, number>();
    const s = this.state;
    if (!s) return places;
    s.mat.forEach((_, i) => places.set(String(s.ids[i]), this.groupX(s.mat, i).x));
    return places;
  }

  /** The groups after a taken-back one slide left into the gap. */
  private slideFrom(before: Map<string, number>): void {
    const s = this.state;
    if (!s || motion.calm) return;
    s.mat.forEach((_, i) => {
      const old = before.get(String(s.ids[i]));
      if (old === undefined) return;
      const dx = old - this.groupX(s.mat, i).x;
      if (Math.abs(dx) < 0.5) return;
      const node = this.matLayer.querySelector(`.matg[data-id="${s.ids[i]}"] .slide`);
      if (node) animate(node, [{ transform: `translate(${q(dx)}px,0)` }, { transform: 'translate(0,0)' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    });
  }

  // ------------------------------------------------------------------ effects

  setOver(over: boolean): void {
    this.over = over;
    this.drawFx();
  }

  setParty(on: boolean): void {
    this.party = on;
    this.drawFx();
  }

  private drawFx(): void {
    const s = this.state;
    let markup = '';
    if (s && this.over) {
      const g = this.geometry();
      const x1 = g.x0 + s.price * g.cw;
      const x2 = g.x0 + matValue(s.mat) * g.cw;
      markup += `<rect class="dangerring" x="${q(x1 - 34)}" y="288" width="${q(x2 - x1 + 68)}" height="96" rx="40" fill="rgba(236,90,67,.10)" stroke="#EC5A43" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 16"/>`;
      // The "!" stays on screen even when a big overpay runs off the edge of an upright phone.
      const bangX = this.mode === 'portrait' ? Math.min(x2 + 10, 940) : x2 + 10;
      markup += `<g transform="translate(${q(bangX)},392)">${bangArt}</g>`;
    }
    if (this.party) markup += confetti();
    setSvg(this.fxLayer, markup);
    this.drawPointer();
  }

  setPointer(target: PointerTarget | null): void {
    this.pointer = target;
    this.drawPointer();
  }

  private drawPointer(): void {
    for (const node of this.svg.querySelectorAll('.hintme')) node.classList.remove('hintme');
    const t = this.pointer;
    const s = this.state;
    if (!t || !s) {
      this.pointerLayer.replaceChildren();
      return;
    }
    let x = 0;
    let y = 0;
    let node: Element | null = null;
    if (t.kind === 'coin') {
      const [cx, cy, k] = this.pursePos(t.value);
      x = cx;
      y = cy - ((PURSE_R[t.value] ?? 44) + 20) * k;
      node = this.coinElement(t.value);
    } else if (t.kind === 'jar') {
      [x, y] = this.jarPos(t.n);
      y -= JAR_H + 30;
      node = this.jarElement(t.n);
    } else if (s.mat[t.index]) {
      const { x: gx, w } = this.groupX(s.mat, t.index);
      x = gx + w / 2;
      y = 292;
      node = this.groupElement(t.index);
    }
    node?.classList.add('hintme');
    setSvg(this.pointerLayer, `<g transform="translate(${q(x)},${q(y)})">${pointerArt}</g>`);
  }

  /** The mat shakes: Pay pressed too early, or a tap while an overpay is waiting. */
  shakeMat(): void {
    if (motion.calm) return;
    animate(this.matLayer, [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(0)' }], {
      duration: 400,
      easing: 'ease-in-out',
    });
  }

  /** A purse coin wobbles (a tap while a card is waiting). */
  wobbleCoin(value: number): void {
    const face = this.coinElement(value)?.querySelector('.cb');
    if (!face || motion.calm) return;
    animate(face, [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }], {
      duration: 420,
      easing: 'ease-in-out',
    });
  }

  // ------------------------------------------------------------------ movement

  /** Where a coin of the mat's next group would sit, by its first dot. */
  private coinSpot(firstDot: number, v: number): [number, number] {
    const g = this.geometry();
    return [g.x0 + (firstDot + v / 2) * g.cw, MAT_Y];
  }

  private flyCoin(v: number, from: [number, number, number], to: [number, number, number], duration: number, delay = 0, lift = 90): Promise<void> {
    const node = svgEl('g', { class: 'flycoin' });
    setSvg(node, coin(v, PURSE_R[v] ?? 44));
    this.flyLayer.append(node);
    const at = (x: number, y: number, k: number) => `translate(${q(x)}px,${q(y)}px) scale(${q(k * 1000) / 1000})`;
    const mx = (from[0] + to[0]) / 2;
    const my = Math.min(from[1], to[1]) - lift;
    const mk = (from[2] + to[2]) / 2 + 0.06;
    node.style.transform = at(...from);
    const anim = animate(
      node,
      [
        { transform: at(...from), easing: 'cubic-bezier(.3,.6,.6,1)' },
        { transform: at(mx, my, mk), offset: 0.5, easing: 'cubic-bezier(.4,0,.7,.4)' },
        { transform: at(...to) },
      ],
      { duration, delay, fill: 'both' },
    );
    return done(anim).then(() => node.remove());
  }

  /** A coin from the purse lifts with a squash, arcs over and lands at the next free dot. */
  async putFromPurse(v: number, firstDot: number): Promise<void> {
    const face = this.coinElement(v)?.querySelector('.cb');
    if (face && !motion.calm) animate(face, [{ transform: 'scale(1)' }, { transform: 'scale(.9,.84)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
    if (motion.calm) return;
    const g = this.geometry();
    const [x, y] = this.coinSpot(firstDot, v);
    const from = this.pursePos(v);
    await this.flyCoin(v, from, [x, y, g.r / (PURSE_R[v] ?? 44)], 420);
  }

  /** A jar tips, and its coins tumble out together and spread to their places. */
  async pour(n: number, coins: readonly number[], firstDot: number): Promise<void> {
    const jar = this.jarElement(n)?.querySelector('.jb');
    if (motion.calm) return;
    if (jar) animate(jar, [{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg)', offset: 0.4 }, { transform: 'rotate(-28deg)', offset: 0.7 }, { transform: 'rotate(0)' }], { duration: 700, easing: 'ease-in-out' });
    const [jx, jy] = this.jarPos(n);
    const g = this.geometry();
    let dot = firstDot;
    const flights: Promise<void>[] = [];
    const spots = jarCoinSpots(coins.length);
    coins.forEach((v, i) => {
      const [sx, sy] = spots[i] ?? [0, -16];
      const [x, y] = this.coinSpot(dot, v);
      const r = PURSE_R[v] ?? 44;
      flights.push(this.flyCoin(v, [jx + sx - 20, jy + sy - 40, 10 / r], [x, y, g.r / r], 480, 180 + i * 70, 50));
      dot += v;
    });
    if (jar) this.jarElement(n)?.classList.add('poured');
    await Promise.all(flights);
    this.jarElement(n)?.classList.remove('poured');
  }

  /** The bar of a group that just landed grows across its dots; the coin pops in. */
  growGroup(index: number): void {
    if (motion.calm) return;
    const node = this.groupElement(index);
    if (!node) return;
    let delay = 0;
    for (const c of node.querySelectorAll<SVGGElement>('.mcoin')) {
      const v = Number(c.dataset.v);
      const bar = c.querySelector('.bar');
      const face = c.querySelector('.face');
      if (bar) animate(bar, [{ transform: 'scaleX(.15)' }, { transform: 'scaleX(1)' }], { duration: 90 * v, delay, easing: 'cubic-bezier(.3,1.2,.6,1)', fill: 'backwards' });
      if (face) animate(face, [{ transform: 'scale(1.25)' }, { transform: 'scale(.92)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 300, delay, easing: 'ease-out', fill: 'backwards' });
      delay += 90 * v;
    }
  }

  /** A group goes back to the purse (one coin) or its jar (a poured group). Call before the mat redraws. */
  async takeBack(index: number, toJar: number | null): Promise<void> {
    const s = this.state;
    const node = this.groupElement(index);
    if (!s || !node || motion.calm) return;
    node.style.visibility = 'hidden';
    const g = this.geometry();
    let dot = groupStart(s.mat, index);
    const flights: Promise<void>[] = [];
    s.mat[index].coins.forEach((v, i) => {
      const [x, y] = this.coinSpot(dot, v);
      const r = PURSE_R[v] ?? 44;
      let to: [number, number, number];
      if (toJar !== null) {
        const [jx, jy] = this.jarPos(toJar);
        to = [jx, jy - 30, 10 / r];
      } else to = this.pursePos(v);
      flights.push(this.flyCoin(v, [x, y, g.r / r], to, 360, i * 50, 70));
      dot += v;
    });
    await Promise.all(flights);
  }

  /** The win on a level without jars: the coins on the mat hop one after another. Resolves after the last. */
  async hopCoins(step: (index: number) => void): Promise<void> {
    const coins = [...this.matLayer.querySelectorAll<SVGGElement>('.mcoin .face')];
    for (let i = 0; i < coins.length; i += 1) {
      step(i);
      if (!motion.calm) animate(coins[i], [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px) scale(1.12)', offset: 0.4 }, { transform: 'translateY(0)' }], { duration: 380, easing: 'ease-in-out' });
      await wait(ms(260));
    }
  }

  /** The item hops across the counter towards the child. */
  async giveItem(): Promise<void> {
    this.itemGiven = true;
    const hop = this.itemLayer.querySelector<SVGGElement>('.itemhop');
    if (!hop) return;
    const end = this.givenTransform();
    if (motion.calm) {
      hop.style.transform = end;
      return;
    }
    const mid = `translate(${q(this.givenOffset()[0] / 2)}px,-70px) scale(1.04)`;
    await done(animate(hop, [{ transform: 'translate(0,0)' }, { transform: mid, offset: 0.45 }, { transform: end }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }));
    hop.style.transform = end;
  }

  /** The item that was given away goes off, and the next one drops onto its stand (level 5). */
  async nextItem(): Promise<void> {
    const hop = this.itemLayer.querySelector<SVGGElement>('.itemhop');
    if (hop && !motion.calm) await done(animate(hop, [{ opacity: 1 }, { opacity: 0, transform: `${this.givenTransform()} translateY(80px)` }], { duration: 350, easing: 'ease-in', fill: 'forwards' }));
    this.itemGiven = false;
  }

  /** After the next item is drawn: it drops onto the counter. */
  dropItemIn(): void {
    const hop = this.itemLayer.querySelector<SVGGElement>('.itemhop');
    if (!hop || motion.calm) return;
    animate(hop, [{ transform: 'translateY(-260px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-14px)', offset: 0.85 }, { transform: 'translateY(0)' }], {
      duration: 650,
      easing: 'ease-in',
    });
  }

  /** Puts the item back on its stand (Restart, Play again). */
  resetItem(): void {
    if (!this.itemGiven) return;
    this.itemGiven = false;
    this.drawItem();
  }

  /**
   * A jar-level win: the elephant writes the label, the coins pour from the
   * mat into the "?" jar, and the lid drops on with a pop. The scene state
   * should already hold the filled jar when `fillDrawn` is called.
   */
  async fillJar(n: number, coins: readonly number[], hooks: { onLabel: () => void; onCoin: (i: number) => void; fillDrawn: () => void; onLid: () => void }): Promise<void> {
    const s = this.state;
    if (!s) return;
    const [jx, jy] = this.jarPos(n);
    // The pencil writes the label.
    hooks.onLabel();
    const label = this.jarElement(n)?.querySelector('.jlabel');
    if (!motion.calm) {
      const pencil = svgEl('g', { class: 'pencil' });
      pencil.setAttribute('transform', `translate(${jx + 6},${jy - JAR_H + 18})`);
      setSvg(pencil, `<g class="write">${pencilArt}</g>`);
      this.flyLayer.append(pencil);
      const q1 = this.jarElement(n)?.querySelector('.jq');
      if (q1) animate(q1, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
      if (label) animate(label, [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' });
      await wait(750);
      pencil.remove();
    }
    // The coins pour from the mat into the jar.
    const g = this.geometry();
    const spots = jarCoinSpots(coins.length);
    const nodes = [...this.matLayer.querySelectorAll<SVGGElement>('.mcoin')];
    for (const tag of this.matLayer.querySelectorAll<SVGGElement>('.jtag')) tag.style.visibility = 'hidden';
    const flights: Promise<void>[] = [];
    let dot = 0;
    coins.forEach((v, i) => {
      const [x, y] = this.coinSpot(dot, v);
      dot += v;
      const [sx, sy] = spots[i] ?? [0, -16];
      const r = PURSE_R[v] ?? 44;
      if (motion.calm) return;
      flights.push(
        wait(i * 140).then(() => {
          const node = nodes[i];
          if (node) node.style.visibility = 'hidden';
          hooks.onCoin(i);
          return this.flyCoin(v, [x, y, g.r / r], [jx + sx, jy + sy, 10 / r], 520, 0, 120);
        }),
      );
    });
    await Promise.all(flights);
    if (motion.calm) coins.forEach((_, i) => hooks.onCoin(i));
    hooks.fillDrawn();
    // The lid drops on with a pop.
    const jarNode = this.jarElement(n)?.querySelector('.jb');
    if (jarNode) {
      const lid = svgEl('g', { class: 'newlid' });
      setSvg(lid, jarLid());
      jarNode.append(lid);
      hooks.onLid();
      if (!motion.calm) {
        await done(animate(lid, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.6 }, { transform: 'translateY(-8px)', offset: 0.8 }, { transform: 'translateY(0)' }], { duration: 500, easing: 'ease-in' }));
        animate(jarNode, [{ transform: 'scale(1)' }, { transform: 'scale(1.08,.94)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      }
    }
  }

  /** Clears any coins still in flight (a level change mid-animation). */
  clearFlights(): void {
    this.flyLayer.replaceChildren();
  }

  /** Waits a frame, so freshly drawn nodes exist before they animate. */
  frame(): Promise<void> {
    return nextFrame();
  }
}

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
