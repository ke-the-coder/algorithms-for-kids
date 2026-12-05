/**
 * The building site, drawn in SVG: the spots, the picture board and its ✓
 * circles, the crane, the blocks, the beaver, and the effects on top (the
 * stuck ring, the hint pointer, confetti).
 *
 * The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the
 * bottom; the ground the blocks stand on is y = 500. It knows where things go
 * and how they move; it never decides what is allowed. That is the game's
 * job, with the rules in logic/.
 *
 * One animation loop draws the crane: the trolley on the jib, the cables, the
 * grabber and the block it carries, which hang together from the trolley and
 * swing a little when it starts and stops.
 */
import { animate, motion, wait } from '@shared/motion';
import { beaverArt, type Mood } from '../art/beaver';
import { INK, blockArt, q } from '../art/blocks';
import { PARK_X, TROLLEY_Y, cableArt, clawArt, craneBack, trolleyArt } from '../art/crane';
import { GROUND, backdrop, boardArt, boardTickArt, confetti, sceneDefs } from '../art/scenery';
import type { Level } from '../logic/levels';
import { spotOf, type Block, type Spots } from '../logic/rules';
import { setSvg, svgEl } from './svg';

/** A carried block is held with its top here: clear of every stack it could pass over. */
export const CARRY = 200;

export type Mode = 'wide' | 'portrait' | 'short';

/** What the scene shows in each layout: all of it, or cropped to the board, the spots and the mast. */
export const VIEWBOXES: Readonly<Record<Mode, string>> = {
  wide: '0 0 1200 590',
  portrait: '330 -196 736 786',
  short: '30 30 1020 560',
};

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Sounds that belong to a moment in the motion, so the scene says when. */
export type SceneCue = { readonly kind: 'hum'; readonly seconds: number } | { readonly kind: 'clack' } | { readonly kind: 'release' } | { readonly kind: 'land'; readonly block: Block };

export interface SceneHandlers {
  onBlock(block: Block): void;
  onSpot(spot: number): void;
  cue(cue: SceneCue): void;
}

export interface Marks {
  /** Spots with a dashed "it would land here" outline. */
  readonly droppable?: readonly number[];
  /** A spot whose outline pulses yellow for the hint. */
  readonly hintSpot?: number | null;
  /** A block whose ring pulses yellow for the hint. */
  readonly hintBlock?: Block | null;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeIn = (t: number) => t * t;

/** Runs `frame(0…1)` over `duration` milliseconds; instantly when motion is reduced. */
function tween(duration: number, frame: (t: number) => void, ease: (t: number) => number = easeInOut): Promise<void> {
  if (duration <= 0 || motion.calm) {
    frame(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      frame(ease(t));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Swing: how stiff the pendulum is, how much the trolley's pull moves it, how fast it settles, and its limit. */
const SWING_G = 2600;
const SWING_PULL = 0.012;
const SWING_DAMP = 3.2;
const SWING_MAX = 0.07;

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly title = svgEl('title');
  private readonly frame = svgEl('g', { class: 'thinkframe no-hit' });
  private readonly spotsLayer = svgEl('g', { class: 'no-hit' });
  private readonly shadowLayer = svgEl('g', { class: 'no-hit' });
  private readonly boardLayer = svgEl('g', { class: 'board no-hit' });
  private readonly boardTicks = svgEl('g', { class: 'no-hit' });
  private readonly cable = svgEl('g', { class: 'no-hit' });
  private readonly trolley = svgEl('g', { class: 'no-hit' });
  private readonly colsLayer = svgEl('g');
  private readonly blocksLayer = svgEl('g');
  private readonly claw = svgEl('g', { class: 'claw open no-hit' });
  private readonly beaverLayer = svgEl('g', { class: 'beaver no-hit' });
  private readonly beaverArt = svgEl('g', { class: 'bv-idle' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly pointer = svgEl('g', { class: 'pointer', display: 'none' });

  private blockCount = 3;
  private h = 94;
  private xs: number[] = [430, 600, 770];
  private picture: Level['picture'] = [];
  private blockEls = new Map<Block, SVGGElement>();
  private colEls: SVGGElement[] = [];
  private spotEls: SVGRectElement[] = [];
  private tickEls = new Map<Block, SVGGElement>();
  private ticked = new Map<Block, boolean>();
  private pos = new Map<Block, Point>();
  private crane = { x: PARK_X, grip: CARRY, open: true };
  private carried: Block | null = null;
  private swing = { angle: 0, vel: 0, lastX: PARK_X, lastV: 0, running: false, last: 0, t: 0 };
  private mode: Mode = 'wide';
  private mood: Mood | null = null;

  constructor(private readonly handlers: SceneHandlers) {
    this.svg = svgEl('svg', { class: 'scene', viewBox: VIEWBOXES.wide, preserveAspectRatio: 'xMidYMax meet', role: 'group' });
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const scenery = svgEl('g', { class: 'no-hit' });
    setSvg(scenery, backdrop);
    const back = svgEl('g', { class: 'no-hit' });
    setSvg(back, craneBack());
    setSvg(this.cable, cableArt());
    setSvg(this.trolley, trolleyArt());
    const beaverAt = svgEl('g', { transform: 'translate(905,552) scale(.82)' });
    setSvg(beaverAt, `<ellipse cx="0" cy="1" rx="46" ry="9" fill="${INK}" opacity=".16"/>`);
    const hopper = svgEl('g', { class: 'hopper' });
    hopper.append(this.beaverArt);
    beaverAt.append(hopper);
    this.beaverLayer.append(beaverAt);
    setSvg(
      this.pointer,
      `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`,
    );
    this.svg.append(
      this.title,
      defs,
      scenery,
      this.frame,
      this.spotsLayer,
      this.shadowLayer,
      back,
      this.boardLayer,
      this.boardTicks,
      this.cable,
      this.trolley,
      this.colsLayer,
      this.blocksLayer,
      this.claw,
      this.beaverLayer,
      this.fxLayer,
    );

    this.svg.addEventListener('click', (event) => {
      const target = event.target as Element;
      const block = target.closest<SVGGElement>('.blk.tap');
      if (block) {
        this.handlers.onBlock(block.dataset.b as Block);
        return;
      }
      const col = target.closest<SVGGElement>('.col.tap');
      if (col) this.handlers.onSpot(Number(col.dataset.col));
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target as Element;
      const block = target.closest<SVGGElement>('.blk.tap');
      const col = target.closest<SVGGElement>('.col.tap');
      if (!block && !col) return;
      event.preventDefault();
      if (block) this.handlers.onBlock(block.dataset.b as Block);
      else if (col) this.handlers.onSpot(Number(col.dataset.col));
    });
    this.setMood('idle');
    this.drawCrane();
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  // ------------------------------------------------------------------ the level

  /** Builds everything that depends on the level, and puts the blocks where `spots` says, at once. */
  setLevel(level: Level, spots: Spots): void {
    const n = level.blocks.length;
    this.blockCount = n;
    this.picture = level.picture;
    this.h = n >= 4 ? 70 : 94;
    const spacing = n >= 4 ? 130 : 170;
    this.xs = Array.from({ length: n }, (_, k) => 600 + (k - (n - 1) / 2) * spacing);
    const h = this.h;

    this.spotEls = this.xs.map((x) => {
      const spot = svgEl('rect', {
        class: 'spotmark',
        x: q(x - h / 2 - 16),
        y: 494,
        width: h + 32,
        height: 18,
        rx: 9,
      });
      return spot;
    });
    this.spotsLayer.replaceChildren(...this.spotEls);

    this.blockEls = new Map();
    const blocks: SVGGElement[] = [];
    for (const id of level.blocks) {
      const group = svgEl('g', { class: 'blk', 'data-b': id });
      const body = svgEl('g', { class: 'bb' });
      setSvg(body, blockArt(id, h));
      group.append(
        body,
        svgEl('rect', { class: 'gl', x: q(-h / 2 - 5), y: q(-h - 5), width: h + 10, height: h + 10, rx: q(h * 0.22) }),
        svgEl('rect', { class: 'hit', x: q(-h / 2 - 10), y: q(-h - 10), width: h + 20, height: h + 20, rx: 18 }),
        svgEl('rect', { class: 'ring', x: q(-h / 2 - 7), y: q(-h - 7), width: h + 14, height: h + 14, rx: q(h * 0.24) }),
      );
      this.blockEls.set(id, group);
      blocks.push(group);
    }
    this.blocksLayer.replaceChildren(...blocks);

    const span = this.xs.length > 1 ? this.xs[1] - this.xs[0] : 170;
    this.colEls = this.xs.map((x, c) => {
      const group = svgEl('g', { class: 'col', 'data-col': c });
      group.append(
        // The whole column is the tap target, so it stays big even on a phone.
        svgEl('rect', { class: 'hit', x: q(x - span / 2 + 4), y: 150, width: span - 8, height: 390, rx: 26 }),
        svgEl('rect', { class: 'ring', x: q(-h / 2 - 6), y: -6, width: h + 12, height: h + 12, rx: q(h * 0.24) }),
      );
      return group;
    });
    this.colsLayer.replaceChildren(...this.colEls);

    setSvg(this.claw, clawArt(h));
    // The imagine frame: round the spots and the tallest stack they could hold.
    const left = this.xs[0] - h / 2 - 42;
    const right = this.xs[this.xs.length - 1] + h / 2 + 42;
    const top = Math.min(250, GROUND - n * h - 12);
    setSvg(
      this.frame,
      `<rect x="${q(left)}" y="${q(top)}" width="${q(right - left)}" height="${q(532 - top)}" rx="64" fill="#F4F0FF" fill-opacity=".55" stroke="#7C67D0" stroke-width="6" stroke-dasharray="3 14" stroke-linecap="round"/>`,
    );
    this.ticked = new Map();
    this.drawBoard();
    this.clearStuck();
    this.fxLayer.replaceChildren(this.pointer);
    this.setPointer(null);
    this.carried = null;
    this.crane = { x: PARK_X, grip: CARRY, open: true };
    this.claw.classList.add('open');
    this.place(spots, null);
  }

  setMode(mode: Mode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.svg.setAttribute('viewBox', VIEWBOXES[mode]);
    this.drawBoard();
  }

  private drawBoard(): void {
    const onJib = this.mode === 'portrait';
    const { markup, ticks } = boardArt(this.picture, this.blockCount, onJib);
    setSvg(this.boardLayer, markup);
    this.boardLayer.setAttribute('transform', onJib ? 'translate(300,-352)' : '');
    this.tickEls = new Map();
    const groups = ticks.map((tick) => {
      const group = svgEl('g', { transform: `translate(${tick.x},${tick.y})` });
      const inner = svgEl('g', { class: `tk${this.ticked.get(tick.block) ? ' on' : ''}` });
      setSvg(inner, boardTickArt());
      group.append(inner);
      this.tickEls.set(tick.block, inner);
      return group;
    });
    this.boardTicks.replaceChildren(...groups);
  }

  // ------------------------------------------------------------------ where things go

  blockSize(): number {
    return this.h;
  }

  spotX(spot: number): number {
    return this.xs[spot];
  }

  /** Where a block stands, resting in its stack. */
  restPos(spots: Spots, block: Block): Point {
    const spot = spotOf(spots, block);
    const k = spots[spot].indexOf(block);
    return { x: this.xs[spot], y: GROUND - k * this.h };
  }

  /** Where a lifted block hangs over a spot (its bottom). */
  liftPos(spot: number): Point {
    return { x: this.xs[spot], y: CARRY + this.h };
  }

  /** The top of a block landing on `spot` (or, for its own spot, of the block back in its place). */
  private landingTop(spots: Spots, block: Block, spot: number): number {
    const own = spotOf(spots, block);
    const height = spot === own ? spots[spot].indexOf(block) + 1 : spots[spot].length + 1;
    return GROUND - height * this.h;
  }

  /** Where the hint's pointer goes over a block to lift: above the top of its stack. */
  pointAtBlock(spots: Spots, block: Block): Point {
    const spot = spotOf(spots, block);
    return { x: this.xs[spot], y: GROUND - spots[spot].length * this.h - 22 };
  }

  /** Where the hint's pointer goes over a spot for the held block: above where it would land, or above the block itself on its own spot. */
  pointAtSpot(spots: Spots, held: Block, spot: number): Point {
    if (spot === spotOf(spots, held)) return { x: this.xs[spot], y: CARRY - 46 };
    return { x: this.xs[spot], y: this.landingTop(spots, held, spot) - 22 };
  }

  /** A point in the scene, in CSS pixels across the page. */
  screenX(sceneX: number): number | null {
    const ctm = this.svg.getScreenCTM();
    return ctm ? ctm.a * sceneX + ctm.e : null;
  }

  /** The right edge of the last spot, with a little room: where the win card may start. */
  spotsRight(): number {
    return this.xs[this.xs.length - 1] + this.h / 2 + 34;
  }

  // ------------------------------------------------------------------ placing

  /**
   * Puts every block in its place at once. `held` hangs from the crane
   * (`how: 'crane'`) or floats by itself (`how: 'float'`, while imagining).
   */
  place(spots: Spots, held: Block | null, how: 'crane' | 'float' = 'crane'): void {
    for (const el of this.blockEls.values()) el.getAnimations?.().forEach((animation) => animation.cancel());
    this.carried = null;
    for (const block of this.blockEls.keys()) {
      const spot = spotOf(spots, block);
      if (spot < 0) continue;
      if (block === held) {
        this.pos.set(block, this.liftPos(spot));
        if (how === 'crane') {
          this.carried = block;
          this.crane = { x: this.xs[spot], grip: CARRY, open: false };
        }
      } else {
        this.pos.set(block, this.restPos(spots, block));
      }
      this.drawBlock(block);
    }
    this.claw.classList.toggle('open', this.crane.open);
    this.drawShadows(spots, held);
    this.orderBlocks(spots);
    this.drawCrane();
    if (this.carried) this.ensureSwing();
  }

  /** Keeps the blocks in the page in spot order, bottom up, so Tab goes left to right. */
  private orderBlocks(spots: Spots): void {
    const wanted = spots.flat().map((block) => this.blockEls.get(block)!);
    const current = Array.from(this.blocksLayer.children);
    if (wanted.every((el, k) => current[k] === el)) return;
    const focused = document.activeElement;
    this.blocksLayer.append(...wanted);
    if (focused instanceof SVGElement && wanted.includes(focused as SVGGElement)) (focused as SVGGElement).focus({ preventScroll: true });
  }

  private drawShadows(spots: Spots, held: Block | null): void {
    let s = '';
    spots.forEach((stack, c) => {
      if (stack.length === 0 || (stack.length === 1 && stack[0] === held)) return;
      s += `<ellipse cx="${this.xs[c]}" cy="${GROUND + 2}" rx="${q(this.h * 0.56)}" ry="7" fill="${INK}" opacity=".16"/>`;
    });
    setSvg(this.shadowLayer, s);
  }

  private drawBlock(block: Block): void {
    if (block === this.carried) {
      this.drawCrane();
      return;
    }
    const p = this.pos.get(block);
    if (p) this.blockEls.get(block)?.setAttribute('transform', `translate(${q(p.x)},${q(p.y)})`);
  }

  // ------------------------------------------------------------------ the crane

  private drawCrane(): void {
    const { x, grip } = this.crane;
    const sway = this.carried && !motion.calm ? 0.011 * Math.sin(this.swing.t * 2.1) : 0;
    const angle = motion.calm ? 0 : this.swing.angle + sway;
    const deg = (angle * 180) / Math.PI;
    const rot = Math.abs(deg) > 0.01 ? `rotate(${deg.toFixed(2)} ${q(x)} ${TROLLEY_Y}) ` : '';
    this.trolley.setAttribute('transform', `translate(${q(x)},0)`);
    const wheelTurn = `rotate(${q((x / 5) * (180 / Math.PI)) % 360})`;
    this.trolley.querySelectorAll('.wheel').forEach((wheel) => wheel.setAttribute('transform', wheelTurn));
    this.cable.setAttribute('transform', `${rot}translate(${q(x)},${TROLLEY_Y}) scale(1,${q(Math.max(1, grip - 30 - TROLLEY_Y))})`);
    this.claw.setAttribute('transform', `${rot}translate(${q(x)},${q(grip)})`);
    if (this.carried) {
      this.pos.set(this.carried, { x, y: grip + this.h });
      this.blockEls.get(this.carried)?.setAttribute('transform', `${rot}translate(${q(x)},${q(grip + this.h)})`);
    }
  }

  private ensureSwing(): void {
    if (this.swing.running) return;
    this.swing.running = true;
    this.swing.last = performance.now();
    this.swing.lastX = this.crane.x;
    this.swing.lastV = 0;
    requestAnimationFrame(this.swingFrame);
  }

  private readonly swingFrame = (now: number): void => {
    const s = this.swing;
    const dt = Math.min(0.05, Math.max(0, (now - s.last) / 1000));
    s.last = now;
    if (dt > 0) {
      s.t += dt;
      const v = (this.crane.x - s.lastX) / dt;
      const a = (v - s.lastV) / dt;
      s.lastX = this.crane.x;
      s.lastV = v;
      const length = Math.max(60, this.crane.grip - TROLLEY_Y + (this.carried ? this.h / 2 : 0));
      const accel = -(SWING_G / length) * s.angle + (SWING_PULL * a) / length - SWING_DAMP * s.vel;
      s.vel += accel * dt;
      s.angle = Math.max(-SWING_MAX, Math.min(SWING_MAX, s.angle + s.vel * dt));
    }
    if (motion.calm) {
      s.angle = 0;
      s.vel = 0;
    }
    this.drawCrane();
    const moving = Math.abs(s.lastV) > 1;
    if (this.carried || moving || Math.abs(s.angle) > 0.0005 || Math.abs(s.vel) > 0.0005) requestAnimationFrame(this.swingFrame);
    else {
      s.running = false;
      s.angle = 0;
      s.vel = 0;
      this.drawCrane();
    }
  };

  private async moveCrane(x: number, grip: number, duration: number, ease = easeInOut): Promise<void> {
    const from = { ...this.crane };
    if (Math.abs(from.x - x) < 0.5 && Math.abs(from.grip - grip) < 0.5) return;
    if (Math.abs(from.x - x) > 2) this.handlers.cue({ kind: 'hum', seconds: motion.calm ? 0 : duration / 1000 });
    this.ensureSwing();
    await tween(
      duration,
      (t) => {
        this.crane.x = from.x + (x - from.x) * t;
        this.crane.grip = from.grip + (grip - from.grip) * t;
        this.drawCrane();
      },
      ease,
    );
  }

  private setClaw(open: boolean): void {
    this.crane.open = open;
    this.claw.classList.toggle('open', open);
  }

  private travelTime(x: number, speed: number): number {
    return (150 + Math.abs(x - this.crane.x) * 0.8) * speed;
  }

  private dropTime(grip: number, speed: number): number {
    return (200 + Math.abs(grip - this.crane.grip) * 0.5) * speed;
  }

  /** The crane fetches `block`: glides over, lowers, closes its fingers with a clack, and lifts it to carry height. */
  async craneLift(spots: Spots, block: Block, speed = 1): Promise<void> {
    const spot = spotOf(spots, block);
    const x = this.xs[spot];
    const top = GROUND - (spots[spot].indexOf(block) + 1) * this.h;
    if (this.crane.grip !== CARRY) await this.moveCrane(this.crane.x, CARRY, this.dropTime(CARRY, speed));
    await this.moveCrane(x, CARRY, this.travelTime(x, speed));
    await this.moveCrane(x, top, this.dropTime(top, speed), easeOut);
    this.setClaw(false);
    this.handlers.cue({ kind: 'clack' });
    if (!motion.calm) await wait(130 * speed);
    this.carried = block;
    this.squash(block, 'stretch');
    this.drawShadows(spots, block);
    await this.moveCrane(x, CARRY, this.dropTime(CARRY, speed));
  }

  /**
   * The crane carries the held block across at carry height, lowers it onto
   * spot `to` (or back into its own place) and lets go; the grabber rises.
   * `spots` are from before the move, with the block still on its own spot.
   */
  async craneDrop(spots: Spots, block: Block, to: number, after: Spots, speed = 1): Promise<void> {
    const x = this.xs[to];
    const top = this.landingTop(spots, block, to);
    if (this.carried !== block) this.place(spots, block, 'crane');
    await this.moveCrane(x, CARRY, this.travelTime(x, speed));
    await this.moveCrane(x, top, this.dropTime(top, speed), easeIn);
    this.carried = null;
    this.pos.set(block, { x, y: top + this.h });
    this.drawBlock(block);
    this.setClaw(true);
    this.handlers.cue({ kind: 'release' });
    this.handlers.cue({ kind: 'land', block });
    this.squash(block, 'land');
    this.drawShadows(after, null);
    this.orderBlocks(after);
    if (!motion.calm) await wait(110 * speed);
    await this.moveCrane(x, CARRY, this.dropTime(CARRY, speed));
  }

  /** The crane goes for a covered block, and the grabber stops on top of the stack, where it can't reach. */
  async craneStuck(spots: Spots, block: Block): Promise<void> {
    const spot = spotOf(spots, block);
    const x = this.xs[spot];
    const stackTop = GROUND - spots[spot].length * this.h;
    if (this.crane.grip !== CARRY) await this.moveCrane(this.crane.x, CARRY, this.dropTime(CARRY, 1));
    await this.moveCrane(x, CARRY, this.travelTime(x, 1));
    await this.moveCrane(x, stackTop - 12, this.dropTime(stackTop - 12, 1), easeIn);
  }

  /** The grabber rises again, empty. */
  async craneRise(): Promise<void> {
    this.setClaw(true);
    await this.moveCrane(this.crane.x, CARRY, this.dropTime(CARRY, 1));
  }

  /** The crane goes back to wait by its mast. */
  async park(instant = false): Promise<void> {
    this.setClaw(true);
    if (instant) {
      this.crane = { x: PARK_X, grip: CARRY, open: true };
      this.drawCrane();
      return;
    }
    await this.moveCrane(this.crane.x, CARRY, this.dropTime(CARRY, 1));
    await this.moveCrane(PARK_X, CARRY, this.travelTime(PARK_X, 1));
  }

  // ------------------------------------------------------------------ blocks moving by themselves (imagining, undo, restart)

  private current(block: Block): Point {
    return this.pos.get(block) ?? { x: 0, y: GROUND };
  }

  /** Moves a block along `points` (its current place first), evenly by distance. */
  private async travel(block: Block, points: readonly Point[], duration: number): Promise<void> {
    if (block === this.carried) this.carried = null;
    const lengths = points.slice(1).map((p, k) => Math.hypot(p.x - points[k].x, p.y - points[k].y));
    const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
    await tween(duration, (t) => {
      let along = t * total;
      let k = 0;
      while (k < lengths.length - 1 && along > lengths[k]) {
        along -= lengths[k];
        k += 1;
      }
      const a = points[k];
      const b = points[k + 1] ?? a;
      const f = lengths[k] ? Math.min(1, along / lengths[k]) : 1;
      this.pos.set(block, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      this.drawBlock(block);
    });
  }

  /** While imagining: the block floats up to carry height by itself, no crane. */
  async floatUp(spots: Spots, block: Block): Promise<void> {
    this.squash(block, 'stretch');
    this.drawShadows(spots, block);
    await this.travel(block, [this.current(block), this.liftPos(spotOf(spots, block))], 260);
  }

  /** While imagining: the floating block glides over to spot `to` and settles there. */
  async floatDrop(spots: Spots, block: Block, to: number, after: Spots): Promise<void> {
    const start = this.current(block);
    const over = this.liftPos(to);
    const land = { x: this.xs[to], y: this.landingTop(spots, block, to) + this.h };
    const across = Math.abs(over.x - start.x);
    await this.travel(block, [start, over, land], 240 + across * 0.7 + (land.y - over.y) * 0.5);
    this.squash(block, 'land');
    this.handlers.cue({ kind: 'land', block });
    this.drawShadows(after, null);
    this.orderBlocks(after);
  }

  /** Every block that isn't where `spots` says flies there at once: for undo, restart and going back to planning. */
  async flyTo(spots: Spots, duration = 460): Promise<void> {
    if (this.carried) {
      this.carried = null;
      this.setClaw(true);
    }
    const moving: Promise<void>[] = [];
    for (const block of this.blockEls.keys()) {
      const start = this.current(block);
      const end = this.restPos(spots, block);
      if (Math.abs(start.x - end.x) < 0.5 && Math.abs(start.y - end.y) < 0.5) continue;
      const peak = Math.min(start.y, end.y, CARRY + this.h) - (Math.abs(start.x - end.x) > 1 ? 10 : 0);
      const points = Math.abs(start.x - end.x) < 1 ? [start, end] : [start, { x: start.x, y: peak }, { x: end.x, y: peak }, end];
      moving.push(this.travel(block, points, duration).then(() => this.squash(block, 'land')));
    }
    this.drawShadows(spots, null);
    await Promise.all(moving);
    this.orderBlocks(spots);
  }

  private squash(block: Block, kind: 'land' | 'stretch'): void {
    if (motion.calm) return;
    const body = this.blockEls.get(block)?.querySelector('.bb');
    if (!body) return;
    const middle = kind === 'land' ? 'scale(1.1, 0.88)' : 'scale(0.94, 1.08)';
    animate(body, [{ transform: 'scale(1, 1)' }, { transform: middle, offset: 0.4 }, { transform: 'scale(1, 1)' }], {
      duration: kind === 'land' ? 260 : 300,
      easing: 'ease-out',
    });
  }

  // ------------------------------------------------------------------ what can be tapped, labels, marks

  /**
   * Blocks can be tapped (and Tabbed to) when nothing is held. Spots can be
   * tapped whenever the game is live, and Tabbed to only when a block is held.
   */
  setTappable(blocks: boolean, spots: boolean, focusSpots: boolean): void {
    for (const el of this.blockEls.values()) {
      el.classList.toggle('tap', blocks);
      if (blocks) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
      } else {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
      }
    }
    this.colEls.forEach((el) => {
      el.classList.toggle('tap', spots);
      if (spots && focusSpots) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
      } else {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
      }
    });
  }

  setLabels(blocks: ReadonlyMap<Block, string>, spots: readonly string[]): void {
    for (const [block, label] of blocks) this.blockEls.get(block)?.setAttribute('aria-label', label);
    this.colEls.forEach((el, c) => el.setAttribute('aria-label', spots[c] ?? ''));
  }

  /** The dashed landing outlines and the hint's pulsing rings. `held` is still standing on its own spot in `spots`. */
  setMarks(spots: Spots, held: Block | null, marks: Marks): void {
    this.colEls.forEach((el, c) => {
      const ring = el.querySelector('.ring');
      const top = held ? this.landingTop(spots, held, c) : GROUND - (spots[c].length + 1) * this.h;
      ring?.setAttribute('transform', `translate(${this.xs[c]},${q(top)})`);
      el.classList.toggle('droppable', Boolean(marks.droppable?.includes(c)));
      el.classList.toggle('hintme', marks.hintSpot === c);
    });
    for (const [block, el] of this.blockEls) el.classList.toggle('hintme', marks.hintBlock === block);
  }

  setPointer(at: Point | null): void {
    if (!at) {
      this.pointer.setAttribute('display', 'none');
      return;
    }
    this.pointer.setAttribute('transform', `translate(${q(at.x)},${q(at.y)})`);
    this.pointer.removeAttribute('display');
    if (this.pointer.parentNode !== this.fxLayer || this.fxLayer.lastChild !== this.pointer) this.fxLayer.append(this.pointer);
  }

  blockElement(block: Block): SVGGElement | null {
    return this.blockEls.get(block) ?? null;
  }

  spotElement(spot: number): SVGGElement | null {
    return this.colEls[spot] ?? null;
  }

  /** The only answer to tapping an empty spot with nothing held: its outline wiggles. */
  wiggleSpot(spot: number): void {
    const mark = this.spotEls[spot];
    if (!mark) return;
    animate(
      mark,
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-9px)' },
        { transform: 'translateX(8px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: motion.calm ? 1 : 420, easing: 'ease-in-out' },
    );
  }

  // ------------------------------------------------------------------ the stuck crane

  /** The tapped block shivers, the blocks on it wobble, and a dashed coral ring with a "!" marks the stack. */
  showStuck(spots: Spots, block: Block): void {
    this.clearStuck();
    const spot = spotOf(spots, block);
    const stack = spots[spot];
    const at = stack.indexOf(block);
    stack.forEach((id, k) => {
      const body = this.blockEls.get(id)?.querySelector('.bb');
      if (!body) return;
      if (!motion.calm) animate(body, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px) rotate(-3deg)' }, { transform: 'translateX(7px) rotate(3deg)' }, { transform: 'translateX(0)' }], { duration: 380 });
      if (k === at) body.classList.add('shiver');
      else if (k > at) body.classList.add('wobble');
    });
    const h = this.h;
    const x = this.xs[spot];
    const top = GROUND - stack.length * h;
    const mark = svgEl('g', { class: 'danger' });
    setSvg(
      mark,
      `<rect class="dangerring" x="${q(x - h / 2 - 28)}" y="${q(top - 24)}" width="${h + 56}" height="${q(GROUND - top + 40)}" rx="34" fill="rgba(236,90,67,.10)" stroke="#EC5A43" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 16"/>` +
        `<g transform="translate(${q(x + h / 2 + 26)},${q(top - 20)})"><g class="bangmark"><circle r="24" fill="#EC5A43" stroke="#fff" stroke-width="5"/><rect x="-4.5" y="-14" width="9" height="17" rx="4.5" fill="#fff"/><circle cy="10.5" r="4.8" fill="#fff"/></g></g>`,
    );
    this.fxLayer.prepend(mark);
  }

  clearStuck(): void {
    this.fxLayer.querySelectorAll('.danger').forEach((node) => node.remove());
    for (const el of this.blockEls.values()) el.querySelector('.bb')?.classList.remove('shiver', 'wobble');
  }

  // ------------------------------------------------------------------ the board's ✓ circles

  /**
   * Shows each block's ✓. With `animate`, a newly earned ✓ pops in with a
   * bounce and a lost one fades back to the dashed circle. Says which changed.
   */
  setTicks(ticks: ReadonlyMap<Block, boolean>, withMotion = true): { earned: Block[]; lost: Block[] } {
    const earned: Block[] = [];
    const lost: Block[] = [];
    for (const [block, on] of ticks) {
      const was = this.ticked.get(block);
      this.ticked.set(block, on);
      const el = this.tickEls.get(block);
      if (!el) continue;
      el.classList.toggle('on', on);
      if (was === undefined || was === on) continue;
      (on ? earned : lost).push(block);
      if (withMotion) this.pulseTick(block, on);
    }
    return { earned, lost };
  }

  private pulseTick(block: Block, on: boolean): void {
    if (motion.calm) return;
    const el = this.tickEls.get(block);
    const part = el?.querySelector(on ? '.tk-ok' : '.tk-no');
    if (!part) return;
    if (on) {
      animate(part, [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'scale(1)' }], {
        duration: 420,
        easing: 'cubic-bezier(.3,1.5,.5,1)',
      });
    } else {
      animate(part, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });
    }
  }

  /** The win: every ✓ pops again, one after another, from the bottom of the picture up. */
  async popTicks(): Promise<void> {
    for (const stack of this.picture) {
      for (const block of stack) {
        this.pulseTick(block, true);
        if (!motion.calm) await wait(170);
      }
    }
  }

  // ------------------------------------------------------------------ the beaver, imagining, winning

  setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    setSvg(this.beaverArt, beaverArt(mood));
    this.beaverLayer.classList.toggle('jump', mood === 'happy');
    this.beaverLayer.dataset.mood = mood;
  }

  setImagine(on: boolean): void {
    this.svg.classList.toggle('imagine', on);
  }

  celebrate(): void {
    this.fxLayer.querySelectorAll('.confetti').forEach((node) => node.remove());
    const layer = svgEl('g', { class: 'confetti' });
    setSvg(layer, confetti());
    this.fxLayer.prepend(layer);
  }

  calmDown(): void {
    this.fxLayer.querySelectorAll('.confetti').forEach((node) => node.remove());
  }
}
