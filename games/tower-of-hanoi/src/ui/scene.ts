/**
 * The pond, drawn in SVG: three rocks, the goal outline on the sunny rock,
 * Frog on its lily pad, the turtles, and the effects on top (the too-heavy
 * ring, the hint pointer, Frog's bracket, confetti).
 *
 * The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to
 * the bottom. It knows where things go and how they move; it never decides
 * what is allowed. That is the game's job, with the rules in logic/.
 */
import { animate, done, motion, ms, wait } from '@shared/motion';
import { setSvg } from './svg';
import { FROG_AT, ROCK_TOP, ROCK_X, backdrop, confetti, rockArt, sceneDefs } from '../art/scenery';
import { H_STEP, H_TOP, INK, SHELLS, WIDTHS, frog, ghostTurtle, turtle, type Face } from '../art/characters';
import { ROCKS, stackOn, type Move, type Rock, type State } from '../logic/rules';

const SVG = 'http://www.w3.org/2000/svg';
/** A lifted turtle floats at least this high (its feet, in scene units): well clear of the rocks. */
const LIFT_Y = 300;
/** Kept clear between a lifted turtle and the tallest stack under its path. */
const LIFT_CLEAR = 24;

interface Point {
  readonly x: number;
  readonly y: number;
}

const q = (value: number): number => Math.round(value * 10) / 10;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

const translate = (p: Point) => `translate(${q(p.x)}px, ${q(p.y)}px)`;

export interface RockMarks {
  /** Rocks with a dashed "tap here" ring. */
  readonly rings?: readonly Rock[];
  /** A rock whose ring pulses yellow for the hint. */
  readonly hint?: Rock | null;
}

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly world: SVGGElement;
  private readonly rocksLayer = svgEl('g');
  private readonly ghostLayer = svgEl('g', { class: 'no-hit' });
  private readonly frogLayer = svgEl('g', { class: 'actor no-hit' });
  private readonly turtleLayer = svgEl('g', { class: 'no-hit' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly title = svgEl('title');
  private readonly rocks: SVGGElement[] = [];
  private readonly shadow = svgEl('ellipse', { rx: 40, ry: 9, fill: INK, opacity: 0, class: 'held-shadow' });
  private readonly pointer: SVGGElement;
  private turtles: SVGGElement[] = [];
  private faces: Face[] = [];
  private widths: readonly number[] = WIDTHS[3];
  private turtleCount = 3;
  private frogArt: SVGGElement | null = null;
  private frogHappy = false;

  constructor(onRock: (rock: Rock) => void) {
    this.svg = svgEl('svg', {
      class: 'scene',
      viewBox: '0 0 1200 590',
      preserveAspectRatio: 'xMidYMax meet',
      role: 'group',
    });
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    this.world = svgEl('g', { transform: 'translate(0,-60)' });
    const scenery = svgEl('g', { class: 'no-hit' });
    setSvg(scenery, backdrop);
    this.world.append(scenery, this.rocksLayer, this.ghostLayer, this.frogLayer, this.turtleLayer, this.fxLayer);
    this.svg.append(this.title, defs, this.world);

    for (const rock of ROCKS) {
      const group = svgEl('g', { class: 'rock', 'data-rock': rock, tabindex: 0, role: 'button' });
      const x = ROCK_X[rock];
      group.append(
        // The whole column is the tap target, so it stays big even on a phone.
        svgEl('rect', { class: 'hit', x: x - 175, y: -240, width: 350, height: 890, rx: 40 }),
      );
      const art = svgEl('g', { class: 'rockart' });
      setSvg(art, rockArt(rock));
      group.append(art, svgEl('ellipse', { class: 'ring', cx: x, cy: ROCK_TOP + 6, rx: 136, ry: 24 }));
      group.addEventListener('click', () => onRock(rock));
      group.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onRock(rock);
      });
      this.rocks.push(group);
      this.rocksLayer.append(group);
    }

    const frogAt = svgEl('g', { transform: `translate(${FROG_AT.x},${FROG_AT.y})` });
    setSvg(frogAt, '<use href="#tt-pad" transform="translate(0,4) scale(1.15)"/>');
    const hopper = svgEl('g', { class: 'hopper' });
    const scale = svgEl('g', { transform: 'scale(.62)' });
    this.frogArt = svgEl('g', { class: 'idle', style: 'animation-delay:-1.1s' });
    setSvg(this.frogArt, frog(false));
    hopper.append(this.frogArt);
    scale.append(hopper);
    frogAt.append(scale);
    this.frogLayer.append(frogAt);

    this.pointer = svgEl('g', { class: 'pointer', display: 'none' });
    setSvg(
      this.pointer,
      `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`,
    );
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  setRockLabel(rock: Rock, label: string): void {
    this.rocks[rock].setAttribute('aria-label', label);
  }

  rockElement(rock: Rock): SVGGElement {
    return this.rocks[rock];
  }

  /** Builds the turtles for a level and puts them where `state` says, at once. */
  setLevel(turtles: number, state: State): void {
    this.turtleCount = turtles;
    this.widths = WIDTHS[turtles] ?? WIDTHS[5];
    this.turtles = [];
    this.faces = [];
    this.turtleLayer.replaceChildren(this.shadow);
    // Biggest first, so a smaller turtle is always drawn over a bigger one.
    for (let size = turtles - 1; size >= 0; size -= 1) {
      const w = this.widths[size];
      const group = svgEl('g', { class: 'turtle', 'data-turtle': size });
      group.append(
        svgEl('ellipse', { class: 'tglow', cx: q(w * 0.06), cy: q(-w * 0.3), rx: q(w * 0.78), ry: q(w * 0.46), fill: '#FFE27A' }),
      );
      const body = svgEl('g', { class: 'tbody' });
      const squash = svgEl('g', { class: 'tsquash' });
      const idle = svgEl('g', { class: 'idle', style: `animation-delay:-${(size * 0.7).toFixed(1)}s` });
      const art = svgEl('g', { class: 't-art' });
      setSvg(art, turtle(w, SHELLS[size]));
      idle.append(art);
      squash.append(idle);
      body.append(squash);
      group.append(body);
      this.turtles[size] = group;
      this.faces[size] = '';
      this.turtleLayer.append(group);
    }
    // The goal: the finished tower, drawn as a dashed outline on the sunny rock, all game.
    let ghost = '';
    let y = ROCK_TOP;
    for (let size = turtles - 1; size >= 0; size -= 1) {
      ghost += `<g transform="translate(${ROCK_X[2]},${q(y)})">${ghostTurtle(this.widths[size])}</g>`;
      y -= H_STEP * this.widths[size];
    }
    this.ghostLayer.replaceChildren();
    const goal = svgEl('g', { class: 'goal' });
    setSvg(goal, ghost);
    this.ghostLayer.append(goal);
    this.fxLayer.replaceChildren(this.pointer);
    this.placeAll(state, null);
  }

  // ------------------------------------------------------------------ where things go

  width(turtle: number): number {
    return this.widths[turtle];
  }

  /** Where a turtle stands when it is resting on its rock. */
  restPos(state: State, turtle: number): Point {
    const rock = state[turtle];
    const stack = stackOn(state, rock);
    let y = ROCK_TOP;
    for (const below of stack) {
      if (below === turtle) break;
      y -= H_STEP * this.widths[below];
    }
    return { x: ROCK_X[rock], y };
  }

  /** The top of the stack on `rock` (its top shell, or the rock itself), leaving out `skip`. */
  stackTop(state: State, rock: Rock, skip = -1): number {
    const stack = stackOn(state, rock).filter((turtle) => turtle !== skip);
    if (stack.length === 0) return ROCK_TOP;
    let y = ROCK_TOP;
    for (let k = 0; k < stack.length - 1; k += 1) y -= H_STEP * this.widths[stack[k]];
    return y - H_TOP * this.widths[stack[stack.length - 1]];
  }

  /** How high a lifted turtle floats: clear of every stack, so it can glide straight across. */
  liftY(state: State, turtle: number): number {
    const lowest = Math.min(...ROCKS.map((rock) => this.stackTop(state, rock, turtle)));
    return Math.min(LIFT_Y, lowest - LIFT_CLEAR);
  }

  /** Where a lifted turtle floats over a rock. */
  liftPos(state: State, turtle: number, over: Rock): Point {
    return { x: ROCK_X[over], y: this.liftY(state, turtle) };
  }

  /** Where the hint's pointer goes: over a turtle to pick up, or over a rock. */
  pointAt(state: State, rock: Rock, lifted: number | null): Point {
    if (lifted !== null) return { x: ROCK_X[rock], y: this.liftY(state, lifted) - H_TOP * this.widths[lifted] - 30 };
    return { x: ROCK_X[rock], y: Math.min(this.stackTop(state, rock), ROCK_TOP) - 30 };
  }

  // ------------------------------------------------------------------ placing and moving

  private set(turtle: number, p: Point): void {
    this.turtles[turtle].style.transform = translate(p);
  }

  private current(turtle: number): Point {
    const match = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(this.turtles[turtle].style.transform);
    return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
  }

  /** Puts every turtle in its place at once. `held`: the rock whose top turtle is lifted. */
  placeAll(state: State, held: Rock | null): void {
    const lifted = held === null ? -1 : state.indexOf(held);
    for (let turtle = 0; turtle < this.turtleCount; turtle += 1) {
      this.turtles[turtle].getAnimations?.().forEach((animation) => animation.cancel());
      this.set(turtle, turtle === lifted ? this.liftPos(state, turtle, state[turtle]) : this.restPos(state, turtle));
      this.turtles[turtle].classList.toggle('held', turtle === lifted);
    }
    this.showShadow(state, lifted);
  }

  private showShadow(state: State, lifted: number): void {
    if (lifted < 0) {
      this.shadow.setAttribute('opacity', '0');
      return;
    }
    const rock = state[lifted];
    this.shadow.setAttribute('cx', String(ROCK_X[rock]));
    this.shadow.setAttribute('cy', String(q(this.stackTop(state, rock, lifted) + 4)));
    this.shadow.setAttribute('rx', String(q(this.widths[lifted] * 0.36)));
    this.shadow.setAttribute('opacity', '.16');
  }

  /** Moves a turtle through `points` (its current place first), then leaves it at the last. */
  private async travel(turtle: number, points: readonly Point[], duration: number, offsets?: readonly number[]): Promise<void> {
    const node = this.turtles[turtle];
    const path = motion.calm ? [points[0], points[points.length - 1]] : points;
    const frames: Keyframe[] = path.map((p, index) => ({
      transform: translate(p),
      ...(offsets && !motion.calm ? { offset: offsets[index] } : {}),
    }));
    const end = points[points.length - 1];
    const animation = animate(node, frames, { duration: ms(duration), easing: motion.calm ? 'linear' : 'ease-in-out', fill: 'forwards' });
    await done(animation);
    this.set(turtle, end);
    animation?.cancel();
  }

  private squash(turtle: number, kind: 'land' | 'stretch'): void {
    if (motion.calm) return;
    const node = this.turtles[turtle].querySelector('.tsquash');
    if (!node) return;
    const middle = kind === 'land' ? 'scale(1.14, 0.84)' : 'scale(0.92, 1.1)';
    animate(node, [{ transform: 'scale(1, 1)' }, { transform: middle, offset: 0.4 }, { transform: 'scale(1, 1)' }], {
      duration: kind === 'land' ? 260 : 300,
      easing: 'ease-out',
    });
  }

  /** Picks up the top turtle of `rock`: it lifts with a little stretch and a glow. */
  async lift(state: State, rock: Rock): Promise<void> {
    const turtle = state.indexOf(rock);
    if (turtle < 0) return;
    this.turtles[turtle].classList.add('held');
    this.showShadow(state, turtle);
    this.squash(turtle, 'stretch');
    await this.travel(turtle, [this.current(turtle), this.liftPos(state, turtle, rock)], 240);
  }

  /** Puts a lifted turtle back down on its own rock. */
  async lower(state: State, rock: Rock): Promise<void> {
    const turtle = state.indexOf(rock);
    if (turtle < 0) return;
    this.turtles[turtle].classList.remove('held');
    this.showShadow(state, -1);
    await this.travel(turtle, [this.current(turtle), this.restPos(state, turtle)], 200);
    this.squash(turtle, 'land');
  }

  /** Floats a lifted turtle back over its own rock (after "Put it back"). */
  async reLift(state: State, rock: Rock): Promise<void> {
    const turtle = state.indexOf(rock);
    this.turtles[turtle].classList.add('held');
    this.showShadow(state, turtle);
    await this.travel(turtle, [this.current(turtle), this.liftPos(state, turtle, rock)], 320);
  }

  /** A lifted turtle glides across at its lifted height and drops onto its new rock. */
  async glide(before: State, after: State, move: Move): Promise<void> {
    const { turtle } = move;
    this.turtles[turtle].classList.remove('held');
    this.showShadow(before, -1);
    const height = Math.min(this.liftY(before, turtle), this.liftY(after, turtle));
    const start = this.current(turtle);
    const over = { x: ROCK_X[move.to], y: height };
    const land = this.restPos(after, turtle);
    const across = Math.abs(over.x - start.x);
    const fall = Math.max(0, land.y - height);
    // Split the time between gliding and dropping by distance, so speed feels even.
    const glideTime = 120 + across * 0.45;
    const dropTime = 110 + fall * 0.35;
    const total = glideTime + dropTime;
    await this.travel(turtle, [start, { x: start.x, y: height }, over, land], total, [0, 0.05, glideTime / total, 1]);
    this.squash(turtle, 'land');
  }

  /** One of Frog's quick moves: the turtle hops in an arc from rock to rock. */
  async hop(before: State, after: State, move: Move, duration: number): Promise<void> {
    const { turtle } = move;
    const from = this.restPos(before, turtle);
    const to = this.restPos(after, turtle);
    const peak = Math.min(this.liftY(before, turtle), this.liftY(after, turtle)) + 30;
    await this.travel(
      turtle,
      [from, { x: from.x + (to.x - from.x) * 0.15, y: peak }, { x: to.x - (to.x - from.x) * 0.15, y: peak }, to],
      duration,
      [0, 0.32, 0.68, 1],
    );
    this.squash(turtle, 'land');
  }

  /** Every turtle that changed rock flies to its new place at once: for undo and restart. */
  async flyTo(before: State, after: State, duration = 420): Promise<void> {
    this.showShadow(after, -1);
    const moving: Promise<void>[] = [];
    for (let turtle = 0; turtle < this.turtleCount; turtle += 1) {
      this.turtles[turtle].classList.remove('held');
      const start = this.current(turtle);
      const end = this.restPos(after, turtle);
      if (Math.abs(start.x - end.x) < 0.5 && Math.abs(start.y - end.y) < 0.5) continue;
      const peak = Math.min(start.y, end.y, this.liftY(before, turtle), this.liftY(after, turtle)) - 10;
      moving.push(
        this.travel(turtle, [start, { x: start.x, y: peak }, { x: end.x, y: peak }, end], duration, [0, 0.25, 0.75, 1]).then(() =>
          this.squash(turtle, 'land'),
        ),
      );
    }
    await Promise.all(moving);
  }

  // ------------------------------------------------------------------ faces and reactions

  setFace(size: number, face: Face): void {
    if (this.faces[size] === face || !this.turtles[size]) return;
    this.faces[size] = face;
    const art = this.turtles[size].querySelector('.t-art');
    if (art) setSvg(art, turtle(this.widths[size], SHELLS[size], face));
  }

  private body(turtle: number): Element | null {
    return this.turtles[turtle]?.querySelector('.tbody') ?? null;
  }

  private react(turtle: number, kind: '' | 'wobble' | 'shiver' | 'cheer' | 'nope'): void {
    const body = this.body(turtle);
    if (!body) return;
    body.classList.remove('wobble', 'shiver', 'cheer', 'nope');
    if (kind) {
      // Restart the animation even when the same class goes straight back on.
      void (body as SVGGElement).getBBox?.();
      body.classList.add(kind);
    }
  }

  /** A friendly shake: the rock had nothing on it to pick up. */
  shakeRock(rock: Rock): void {
    const art = this.rocks[rock].querySelector('.rockart');
    if (!art) return;
    animate(
      art,
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-10px)' },
        { transform: 'translateX(9px)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: motion.calm ? 1 : 420, easing: 'ease-in-out' },
    );
  }

  /**
   * The wrong move: the lifted turtle goes over `to` and stops just above
   * the smaller turtle, wobbling, while that one squashes down with an "oof".
   */
  async tooHeavy(state: State, from: Rock, to: Rock): Promise<void> {
    const big = state.indexOf(from);
    const small = state.indexOf(to);
    this.turtles[big].classList.remove('held');
    this.showShadow(state, -1);
    const start = this.current(big);
    const height = Math.min(start.y, this.stackTop(state, to) - 50);
    const above = { x: ROCK_X[to], y: this.stackTop(state, to) + 12 };
    await this.travel(big, [start, { x: start.x, y: height }, { x: above.x, y: height }, above], 460, [0, 0.05, 0.75, 1]);
    this.setFace(big, 'worried');
    this.setFace(small, 'oof');
    this.react(big, 'wobble');
    this.react(small, 'shiver');
    this.turtles[small].classList.add('squashed');
    // The dashed ring and the "!" badge, so the warning doesn't rely on colour.
    const top = this.stackTop(state, to);
    const x = ROCK_X[to];
    const mark = svgEl('g', { class: 'danger' });
    setSvg(
      mark,
      `<rect class="dangerring" x="${x - 172}" y="${q(top - 160)}" width="344" height="${q(ROCK_TOP - top + 200)}" rx="60" fill="rgba(236,90,67,.10)" stroke="#EC5A43" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 16"/>` +
        `<g transform="translate(${x + 150},${q(top - 132)})"><g class="bangmark"><circle r="26" fill="#EC5A43" stroke="#fff" stroke-width="5"/><rect x="-4.5" y="-15" width="9" height="18" rx="4.5" fill="#fff"/><circle cy="11" r="5" fill="#fff"/></g></g>`,
    );
    this.fxLayer.prepend(mark);
  }

  /** Clears the too-heavy marks and faces. */
  clearTooHeavy(): void {
    this.fxLayer.querySelectorAll('.danger').forEach((node) => node.remove());
    for (let turtle = 0; turtle < this.turtleCount; turtle += 1) {
      this.turtles[turtle].classList.remove('squashed');
      if (this.faces[turtle] === 'oof' || this.faces[turtle] === 'worried') this.setFace(turtle, '');
      this.react(turtle, '');
    }
  }

  // ------------------------------------------------------------------ Frog's tower

  /** Frog lifts the `size` smallest turtles from `rock` as one tower, in a bracket with its face and the number. */
  async liftTower(state: State, rock: Rock, size: number): Promise<void> {
    this.clearTower();
    const top = this.stackTop(state, rock);
    const raise = Math.max(34, Math.min(70, top - 160));
    const lifting: Promise<void>[] = [];
    for (let turtle = 0; turtle < size; turtle += 1) {
      const rest = this.restPos(state, turtle);
      lifting.push(this.travel(turtle, [this.current(turtle), { x: rest.x, y: rest.y - raise }], 260 + turtle * 30));
    }
    const bottom = this.restPos(state, size - 1).y - raise;
    const topY = top - raise;
    const w = this.widths[size - 1];
    const x = ROCK_X[rock];
    const left = q(x - (0.62 * w + 22));
    const right = q(x + 0.64 * w + 34);
    const y1 = q(topY - 26);
    const height = q(bottom - topY + 46);
    const back = svgEl('g', { class: 'tower-mark' });
    setSvg(back, `<rect x="${left}" y="${y1}" width="${q(right - left)}" height="${height}" rx="38" fill="#E6F6DC" fill-opacity=".6"/>`);
    this.ghostLayer.append(back);
    const front = svgEl('g', { class: 'tower-mark' });
    setSvg(
      front,
      `<rect x="${left}" y="${y1}" width="${q(right - left)}" height="${height}" rx="38" fill="none" stroke="#3B8A2B" stroke-width="5"/>` +
        `<rect class="ants" x="${left}" y="${y1}" width="${q(right - left)}" height="${height}" rx="38" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 22" stroke-linecap="round"/>` +
        `<g transform="translate(${left},${q(y1 + 6)})"><circle r="34" fill="#fff" stroke="#3B8A2B" stroke-width="5"/><g transform="translate(0,22) scale(.42)">${frog(true)}</g></g>` +
        `<g transform="translate(${right},${q(bottom + 6)})"><circle r="26" fill="#3B8A2B" stroke="#fff" stroke-width="5"/><text y="11" text-anchor="middle" font-size="30" font-weight="900" fill="#fff">${size}</text></g>`,
    );
    this.fxLayer.prepend(front);
    await Promise.all(lifting);
  }

  /** Lowers Frog's tower back onto its rock (cancelled, or about to be carried). */
  async lowerTower(state: State, size: number): Promise<void> {
    this.clearTower();
    const lowering: Promise<void>[] = [];
    for (let turtle = 0; turtle < size; turtle += 1) {
      lowering.push(this.travel(turtle, [this.current(turtle), this.restPos(state, turtle)], 180));
    }
    await Promise.all(lowering);
  }

  clearTower(): void {
    this.svg.querySelectorAll('.tower-mark').forEach((node) => node.remove());
  }

  // ------------------------------------------------------------------ rings, pointer, Frog, win

  setMarks(marks: RockMarks): void {
    for (const rock of ROCKS) {
      this.rocks[rock].classList.toggle('droppable', Boolean(marks.rings?.includes(rock)));
      this.rocks[rock].classList.toggle('hintme', marks.hint === rock);
    }
  }

  setTappable(on: boolean): void {
    for (const group of this.rocks) {
      group.classList.toggle('tap', on);
      if (on) group.setAttribute('tabindex', '0');
      else group.setAttribute('tabindex', '-1');
      group.setAttribute('aria-disabled', String(!on));
    }
  }

  setPointer(at: Point | null): void {
    if (!at) {
      this.pointer.setAttribute('display', 'none');
      return;
    }
    this.pointer.setAttribute('transform', `translate(${q(at.x)},${q(at.y)})`);
    this.pointer.removeAttribute('display');
    if (!this.pointer.isConnected || this.pointer.parentNode !== this.fxLayer) this.fxLayer.append(this.pointer);
  }

  setFrog(jumping: boolean, happy = false): void {
    this.frogLayer.classList.toggle('jump', jumping);
    if (happy !== this.frogHappy && this.frogArt) {
      this.frogHappy = happy;
      setSvg(this.frogArt, frog(happy));
    }
  }

  /** One hop of Frog's, for when its trick switches on. */
  frogHop(): void {
    if (motion.calm) return;
    const hopper = this.frogLayer.querySelector('.hopper');
    if (!hopper) return;
    animate(
      hopper,
      [
        { transform: 'translateY(0) scale(1.08, .9)' },
        { transform: 'translateY(-46px) scale(.95, 1.08)', offset: 0.45 },
        { transform: 'translateY(0) scale(1.1, .88)', offset: 0.85 },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: 620, easing: 'ease-in-out' },
    );
  }

  /** Everyone cheers, one after another; Frog jumps; confetti falls. */
  async celebrate(): Promise<void> {
    this.setFrog(true, true);
    const confettiLayer = svgEl('g', { class: 'confetti' });
    setSvg(confettiLayer, confetti());
    this.fxLayer.append(confettiLayer);
    for (let turtle = this.turtleCount - 1; turtle >= 0; turtle -= 1) {
      this.setFace(turtle, 'happy');
      this.react(turtle, 'cheer');
      if (!motion.calm) await wait(140);
    }
  }

  /** Back to calm: faces, Frog and confetti as they are during play. */
  calmDown(): void {
    this.setFrog(false, false);
    this.fxLayer.querySelectorAll('.confetti').forEach((node) => node.remove());
    for (let turtle = 0; turtle < this.turtleCount; turtle += 1) {
      this.setFace(turtle, '');
      this.react(turtle, '');
      this.turtles[turtle].classList.remove('squashed');
    }
  }
}
