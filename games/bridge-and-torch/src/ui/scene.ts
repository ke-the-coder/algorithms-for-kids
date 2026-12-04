/**
 * The night scene: the background, the friends, the lantern and its glow,
 * the Moon behind its cloud, the dark veil, the minutes tag over the bridge
 * and the confetti. It draws whatever the game tells it (`SceneView`) and
 * plays the walk across the bridge; it decides nothing about the rules.
 *
 * Each friend is one persistent group, so a change of place animates with a
 * CSS transition on its transform.
 */
import { motion } from '@shared/motion';
import { CHARACTERS, INK, badge, friendArt, lanternArt, moonArt, nightCloud, type Mood, type MoonMood } from '../art/characters';
import { background, confetti } from '../art/scenery';
import type { Level } from '../logic/levels';
import { sideOf, type Crossing, type Position, type Side } from '../logic/rules';
import { GEOMETRY, arrivePos, restPos, slotPos, waitPos, type Geometry, type Mode, type Point } from './layout';
import { setSvg, svgEl } from './svg';

/** Milliseconds of walking per minute of crossing. 300–450 feels right on a tablet. */
export const MS_PER_MINUTE = 380;
/** The quicker friend lifts the lantern from its stone before they set off. */
const LIFT_MS = 220;
/** How far above the log the minutes tag floats: clear of the tallest friend and its bubble. */
const TAG_RISE = 262;

/**
 * Each friend's tap area, facing right: left edge and width, generous so a
 * small finger on a phone finds its whole place on the bank, not just its body.
 */
const HIT: Record<Level['friends'][number], readonly [number, number]> = {
  bunny: [-66, 132],
  fox: [-74, 142],
  bear: [-66, 132],
  snail: [-76, 170],
  sloth: [-66, 132],
};

export interface Walk {
  readonly crossing: Crossing;
  /** Minutes walked so far. */
  readonly ticks: number;
}

export interface SceneView {
  readonly position: Position;
  readonly picked: readonly number[];
  readonly walk: Walk | null;
  /** The game is over for now: friends no longer take taps. */
  readonly ended: boolean;
  readonly moods: readonly Mood[];
  readonly labels: readonly (string | null)[];
  readonly sleepy: readonly boolean[];
  readonly jump: boolean;
  readonly worried: number | null;
  readonly hintTarget: number | null;
  /** Light left, in minutes (may be 0 or less). */
  readonly lightLeft: number;
  readonly light: number;
  readonly moon: MoonMood;
  readonly moonOut: boolean;
  readonly dark: number;
  readonly confetti: boolean;
  /** The minutes tag over the bridge while picking. */
  readonly tag: number | null;
  readonly bridgeLive: boolean;
  readonly bridgeLabel: string;
}

interface Actor {
  readonly node: SVGGElement;
  readonly idle: SVGGElement;
  readonly flip: SVGGElement;
  readonly badge: SVGGElement;
  readonly bubble: SVGGElement;
  readonly hit: SVGRectElement;
  mood: string;
  face: number;
  bubbleKind: string;
  x: number;
  y: number;
}

const q = (v: number) => Math.round(v * 10) / 10;

export class Scene {
  readonly svg = svgEl('svg', { class: 'scene', viewBox: GEOMETRY.wide.viewBox, preserveAspectRatio: 'xMidYMax meet', role: 'img' });
  private readonly title = svgEl('title');
  private readonly bg = svgEl('g', { class: 'bg' });
  private readonly moonG = svgEl('g', { class: 'moon' });
  private readonly glowPos = svgEl('g', { class: 'gpos' });
  private readonly glow = svgEl('circle', { class: 'gcirc', r: 250, fill: 'url(#gGlow)' });
  private readonly actorsG = svgEl('g', { class: 'actors' });
  private readonly lanternPos = svgEl('g', { class: 'lpos' });
  private readonly lantern = svgEl('g', { class: 'lart' });
  private readonly bridgeHit = svgEl('rect', { class: 'bridgehit', rx: 20 });
  private readonly veil = svgEl('rect', { class: 'veil', x: -1400, y: -2000, width: 4000, height: 4000, fill: '#0B0D2A', opacity: 0 });
  private readonly tagG = svgEl('g', { class: 'tag' });
  private readonly tagInner = svgEl('g');
  private readonly confettiG = svgEl('g', { class: 'confetti' });

  private mode: Mode = 'wide';
  private level: Level | null = null;
  private actors: Actor[] = [];
  private view: SceneView | null = null;
  private moonKey = '';
  private lanternKey = '';
  private tagKey = '';
  private walking = false;
  private walkToken = 0;
  private finishWalk: (() => void) | null = null;

  constructor(
    private readonly onFriend: (friend: number) => void,
    private readonly onBridge: () => void,
  ) {
    this.svg.setAttribute('aria-labelledby', 'sceneTitle');
    this.title.id = 'sceneTitle';
    const glowG = svgEl('g', { class: 'glow' });
    this.glowPos.append(this.glow);
    glowG.append(this.glowPos);
    const lanternG = svgEl('g', { class: 'lanternG' });
    this.lanternPos.append(this.lantern);
    lanternG.append(this.lanternPos);
    const front = svgEl('g', { class: 'front' });
    front.append(this.bridgeHit);
    this.tagG.append(this.tagInner);
    const fx = svgEl('g', { class: 'fx' });
    fx.append(this.tagG, this.confettiG);
    this.svg.append(this.title, this.bg, this.moonG, glowG, this.actorsG, lanternG, front, this.veil, fx);

    this.svg.addEventListener('click', (event) => this.act(event.target as Element));
    this.svg.addEventListener('keydown', (event) => {
      if ((event.key === 'Enter' || event.key === ' ') && this.act(event.target as Element)) event.preventDefault();
    });
  }

  private get g(): Geometry {
    return GEOMETRY[this.mode];
  }

  private act(target: Element): boolean {
    const actor = target.closest?.('.actor');
    if (actor) {
      if (actor.classList.contains('tap')) this.onFriend(Number(actor.getAttribute('data-i')));
      return true;
    }
    if (target.closest?.('.bridgehit.on')) {
      this.onBridge();
      return true;
    }
    return false;
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  setMode(mode: Mode): void {
    if (this.walking) this.finishWalk?.();
    this.mode = mode;
    this.svg.setAttribute('viewBox', this.g.viewBox);
    this.drawBackground();
    this.moonKey = '';
    this.tagKey = '';
    for (const actor of this.actors) actor.face = 0;
    if (this.view) this.update(this.view, true);
  }

  private drawBackground(): void {
    setSvg(this.bg, background(this.g));
    const { bx0, bx1, by } = this.g;
    // Short of the bridge heads, where friends wait: tapping the middle of the bridge is Go.
    const inset = Math.min(92, (bx1 - bx0) / 2 - 30);
    for (const [name, value] of Object.entries({ x: bx0 + inset, y: by - 60, width: bx1 - bx0 - 2 * inset, height: 96 })) this.bridgeHit.setAttribute(name, String(value));
  }

  setLevel(level: Level): void {
    if (this.walking) this.cancelWalk();
    this.level = level;
    this.actorsG.replaceChildren();
    this.actors = level.friends.map((id, i) => {
      const info = CHARACTERS[id];
      const node = svgEl('g', { class: 'actor', 'data-i': i });
      const hit = svgEl('rect', { class: 'hit', y: -info.tall - 14, width: HIT[id][1], height: info.tall + 46, rx: 30 });
      const ring = svgEl('ellipse', { class: 'ring', cx: 0, cy: 0, rx: 56, ry: 14 });
      const hopper = svgEl('g', { class: 'hopper' });
      const flip = svgEl('g', { class: 'flip' });
      const idle = svgEl('g', { class: 'idle' });
      const badgeG = svgEl('g', { class: 'bdg' });
      flip.append(idle);
      hopper.append(flip, badgeG);
      const bubble = svgEl('g', { class: 'bub', transform: `translate(0,${-info.tall - 18})` });
      const pointer = svgEl('g', { class: 'pointer', transform: `translate(0,${-info.tall - 26})` });
      setSvg(
        pointer,
        `<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`,
      );
      node.append(hit, ring, hopper, bubble, pointer);
      this.actorsG.append(node);
      return { node, idle, flip, badge: badgeG, bubble, hit, mood: '', face: 0, bubbleKind: '', x: 0, y: 0 };
    });
    this.moonKey = '';
    this.lanternKey = '';
    this.tagKey = '';
    this.drawBackground();
  }

  friendElement(friend: number): SVGGElement | null {
    return this.actors[friend]?.node ?? null;
  }

  /** How wide a friend's tap area is on screen, in CSS pixels. */
  tapWidth(): number {
    const box = this.actors[0]?.hit.getBoundingClientRect();
    return box ? box.width : Infinity;
  }

  // ------------------------------------------------------------------ drawing a moment

  update(view: SceneView, instant = false): void {
    this.view = view;
    const level = this.level;
    if (!level) return;
    if (!this.walking) this.placeActors(view, instant);
    view.moods.forEach((mood, i) => this.setMood(i, mood));
    this.decorate(view);
    if (!this.walking) this.placeLantern(view.position.light, instant);
    this.drawLantern(view.lightLeft, view.light);
    this.drawMoon(view.moon, view.moonOut);
    this.veil.style.opacity = String(view.dark);
    if (!this.walking) this.drawTag(view);
    const hasConfetti = this.confettiG.childNodes.length > 0;
    if (view.confetti && !hasConfetti) setSvg(this.confettiG, confetti());
    else if (!view.confetti && hasConfetti) this.confettiG.replaceChildren();
    this.bridgeHit.classList.toggle('on', view.bridgeLive);
    if (view.bridgeLive) {
      this.bridgeHit.setAttribute('tabindex', '0');
      this.bridgeHit.setAttribute('role', 'button');
      this.bridgeHit.setAttribute('aria-label', view.bridgeLabel);
    } else {
      this.bridgeHit.removeAttribute('tabindex');
      this.bridgeHit.removeAttribute('role');
      this.bridgeHit.removeAttribute('aria-label');
    }
  }

  /** Where each friend stands when nobody is walking: picked friends wait at the bridge head, slower in front. */
  private targets(view: SceneView): { x: number; y: number; face: number }[] {
    const level = this.level!;
    const count = level.minutes.length;
    const order = [...view.picked].sort((a, b) => level.minutes[b] - level.minutes[a]);
    return level.friends.map((_, i) => {
      const k = order.indexOf(i);
      if (k >= 0) {
        const p = waitPos(this.g, view.position.light, k);
        return { x: p[0], y: p[1], face: view.position.light === 'far' ? -1 : 1 };
      }
      const side = sideOf(view.position, i);
      const p = slotPos(this.g, count, i, side);
      return { x: p[0], y: p[1], face: side === 'far' ? -1 : 1 };
    });
  }

  private placeActors(view: SceneView, instant: boolean): void {
    const targets = this.targets(view);
    this.sortByDepth(targets);
    targets.forEach((t, i) => {
      this.setFace(i, t.face);
      this.placeAt(this.actors[i], t.x, t.y, instant ? 'none' : '');
    });
    if (instant) {
      void this.actorsG.getBoundingClientRect();
      for (const actor of this.actors) actor.node.style.transition = '';
    }
  }

  /**
   * Friends further down the bank are nearer, so they are drawn on top. Rows
   * go back to front and each row left to right, which is also the order Tab
   * visits them in: reading order.
   */
  private sortByDepth(targets: readonly { x: number; y: number }[]): void {
    // Friends within 40 units of the first one in a row stand in that row.
    const rows = new Map<number, number>();
    let rowStart = -Infinity;
    let rowIndex = -1;
    for (const i of targets.map((_, k) => k).sort((a, b) => targets[a].y - targets[b].y)) {
      if (targets[i].y - rowStart > 40) {
        rowStart = targets[i].y;
        rowIndex += 1;
      }
      rows.set(i, rowIndex);
    }
    const order = targets.map((_, i) => i).sort((a, b) => rows.get(a)! - rows.get(b)! || targets[a].x - targets[b].x);
    const current = Array.from(this.actorsG.children).map((node) => Number(node.getAttribute('data-i')));
    if (current.join() === order.join()) return;
    const active = document.activeElement;
    for (const i of order) this.actorsG.append(this.actors[i].node);
    if (active instanceof SVGElement && active.classList.contains('actor')) active.focus({ preventScroll: true });
  }

  private placeAt(actor: Actor, x: number, y: number, transition: string): void {
    actor.x = x;
    actor.y = y;
    actor.node.style.transition = transition;
    actor.node.style.transform = `translate(${q(x)}px, ${q(y)}px)`;
  }

  private setMood(i: number, mood: Mood): void {
    const actor = this.actors[i];
    const level = this.level!;
    if (actor.mood === mood) return;
    actor.mood = mood;
    const id = level.friends[i];
    setSvg(actor.idle, friendArt(id, mood, Boolean(level.basket) && id === 'bear'));
  }

  private setFace(i: number, face: number): void {
    const actor = this.actors[i];
    if (actor.face === face) return;
    actor.face = face;
    const level = this.level!;
    const id = level.friends[i];
    const info = CHARACTERS[id];
    actor.flip.setAttribute('transform', `scale(${face},1)`);
    setSvg(actor.badge, badge(id, level.minutes[i], info.badge[0] * face, info.badge[1], info.badge[2]));
    const [left, width] = HIT[id];
    actor.hit.setAttribute('x', String(face > 0 ? left : -left - width));
  }

  private setBubble(i: number, kind: '' | 'dots' | 'z'): void {
    const actor = this.actors[i];
    if (actor.bubbleKind === kind) return;
    actor.bubbleKind = kind;
    if (kind === 'dots')
      setSvg(
        actor.bubble,
        `<g transform="translate(34,-6)"><circle r="17" fill="#FFF8E6"/><circle cx="-15" cy="15" r="5" fill="#FFF8E6"/><g fill="${INK}"><circle class="tdot" cx="-7" r="3"/><circle class="tdot" style="animation-delay:.2s" r="3"/><circle class="tdot" style="animation-delay:.4s" cx="7" r="3"/></g></g>`,
      );
    else if (kind === 'z')
      setSvg(
        actor.bubble,
        '<g fill="#E4E1FA" font-size="26"><text class="zz" x="20" y="0">z</text><text class="zz" style="animation-delay:-1.3s" x="32" y="-12" font-size="19">z</text></g>',
      );
    else actor.bubble.replaceChildren();
  }

  private decorate(view: SceneView): void {
    const walk = view.walk;
    this.actors.forEach((actor, i) => {
      const walkingHere = Boolean(walk && walk.crossing.group.includes(i));
      // The quicker friend of a pair walks behind and fidgets: it has to wait for the slower one.
      const impatient = Boolean(walk && walk.crossing.group.length === 2 && walk.crossing.group[0] === i);
      const picked = view.picked.includes(i);
      const level = this.level!;
      const node = actor.node;
      node.classList.toggle('sel', picked && !walk);
      node.classList.toggle(
        'shade',
        !walkingHere && !view.ended && (Boolean(walk) || sideOf(view.position, i) !== view.position.light),
      );
      const label = view.labels[i];
      node.classList.toggle('tap', label !== null);
      node.classList.toggle('jump', view.jump);
      node.classList.toggle('walking', walkingHere);
      node.classList.toggle('impatient', walkingHere && impatient);
      node.classList.toggle('sleep', view.sleepy[i]);
      node.classList.toggle('hintme', view.hintTarget === i);
      node.classList.toggle('slow', walkingHere && level.minutes[i] >= 5);
      this.setBubble(i, view.sleepy[i] ? 'z' : walkingHere && impatient ? 'dots' : '');
      if (label !== null) {
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'button');
        node.setAttribute('aria-label', label);
      } else {
        node.removeAttribute('tabindex');
        node.removeAttribute('role');
        node.removeAttribute('aria-label');
      }
    });
  }

  // ------------------------------------------------------------------ the light

  private moveLantern(p: Point, duration: number | null, ease = 'linear'): void {
    const transition = duration === null ? '' : duration === 0 ? 'none' : `transform ${duration}ms ${ease}`;
    this.lanternPos.style.transition = transition;
    this.glowPos.style.transition = transition;
    this.lanternPos.style.transform = `translate(${q(p[0])}px, ${q(p[1])}px)`;
    this.glowPos.style.transform = `translate(${q(p[0])}px, ${q(p[1] + 34)}px)`;
    if (duration === 0) {
      void this.lanternPos.getBoundingClientRect();
      this.lanternPos.style.transition = '';
      this.glowPos.style.transition = '';
    }
  }

  private placeLantern(side: Side, instant: boolean): void {
    this.moveLantern(restPos(this.g, side), instant ? 0 : null);
  }

  private drawLantern(left: number, light: number): void {
    const out = left <= 0;
    const frac = Math.max(0, left) / light;
    const key = `${left}:${light}`;
    if (key === this.lanternKey) return;
    this.lanternKey = key;
    setSvg(this.lantern, lanternArt(frac, out));
    this.glow.style.opacity = out ? '0' : String(q(0.45 + 0.55 * frac));
    this.glow.setAttribute('r', String(Math.round(170 + 90 * frac)));
  }

  private drawMoon(mood: MoonMood, out: boolean): void {
    const key = `${mood}:${this.mode}`;
    if (key !== this.moonKey) {
      this.moonKey = key;
      const [x, y] = this.g.moon;
      setSvg(
        this.moonG,
        `<g transform="translate(${x},${y})"><circle class="mshine" r="190" fill="url(#gMoon)"/><circle r="64" fill="#FFF1B8" opacity=".14"/><g class="mbob">${moonArt(mood)}</g><g class="mcloud">${nightCloud()}</g></g>`,
      );
    }
    this.moonG.classList.toggle('clear', out);
  }

  private tagMarkup(minutes: number, unit: string): string {
    const wide = minutes > 9 ? 18 : 0;
    const w = (unit.length > 3 ? 122 : 108) + wide;
    return (
      `<rect x="${-w / 2}" y="-24" width="${w}" height="48" rx="24" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="3"/>` +
      `<g color="#D9651C"><use href="#i-clock" x="${-w / 2 + 8}" y="-14" width="28" height="28"/></g>` +
      `<text x="${-w / 2 + 58 + wide / 2}" y="11" text-anchor="middle" font-size="30" fill="${INK}">${minutes}</text>` +
      `<text x="${w / 2 - 12}" y="9" text-anchor="end" font-size="14" fill="#5E5A82">${unit}</text>`
    );
  }

  private tagUnit = 'min';

  setTagUnit(unit: string): void {
    this.tagUnit = unit;
    this.tagKey = '';
    if (this.view && !this.walking) this.drawTag(this.view);
  }

  private drawTag(view: SceneView): void {
    const show = view.tag !== null;
    this.tagG.classList.toggle('show', show);
    if (!show) return;
    const key = `${view.tag}:${this.tagUnit}`;
    if (key !== this.tagKey) {
      this.tagKey = key;
      setSvg(this.tagInner, this.tagMarkup(view.tag!, this.tagUnit));
    }
    const x = view.position.light === 'far' ? this.g.bx1 : this.g.bx0;
    this.tagG.style.transition = '';
    this.tagG.style.transform = `translate(${q(x)}px, ${this.g.by - TAG_RISE}px)`;
  }

  // ------------------------------------------------------------------ the walk

  /**
   * Walks a crossing: the quicker friend lifts the lantern, then the pair
   * walks across at the slower one's pace. `onMinute` is called as each
   * minute passes; the promise resolves when they step off the bridge.
   */
  walk(crossing: Crossing, from: Side, onMinute: (minute: number) => void): Promise<void> {
    const level = this.level!;
    const token = ++this.walkToken;
    this.walking = true;
    const calm = motion.calm;
    const to: Side = from === 'near' ? 'far' : 'near';
    const face = from === 'near' ? 1 : -1;
    // The slower one walks in front (k = 0); the quicker one, behind, carries the lantern.
    const order = [...crossing.group].sort((a, b) => level.minutes[b] - level.minutes[a]);
    const carrier = order[order.length - 1];
    const hold = (friend: number, p: Point): Point => {
      const h = CHARACTERS[level.friends[friend]].hold;
      return [p[0] + h[0] * face, p[1] + h[1]];
    };
    const duration = calm ? 0 : crossing.minutes * MS_PER_MINUTE;
    const timers: number[] = [];
    let ticked = 0;

    return new Promise<void>((resolve) => {
      const finish = () => {
        if (token !== this.walkToken || !this.walking) return;
        for (const timer of timers) window.clearTimeout(timer);
        while (ticked < crossing.minutes) onMinute((ticked += 1));
        order.forEach((friend, k) => {
          const p = arrivePos(this.g, to, k);
          this.placeAt(this.actors[friend], p[0], p[1], 'none');
        });
        this.walking = false;
        this.finishWalk = null;
        resolve();
      };
      this.finishWalk = finish;

      order.forEach((friend, k) => {
        this.setFace(friend, face);
        const p = waitPos(this.g, from, k);
        this.placeAt(this.actors[friend], p[0], p[1], calm ? 'none' : '');
      });
      this.moveLantern(hold(carrier, waitPos(this.g, from, order.length - 1)), calm ? 0 : LIFT_MS, 'ease-out');

      timers.push(
        window.setTimeout(
          () => {
            if (token !== this.walkToken) return;
            const transition = duration ? `transform ${duration}ms linear` : 'none';
            order.forEach((friend, k) => {
              const p = arrivePos(this.g, to, k);
              this.placeAt(this.actors[friend], p[0], p[1], transition);
            });
            this.moveLantern(hold(carrier, arrivePos(this.g, to, order.length - 1)), duration);
            this.tagG.style.transition = transition;
            this.tagG.style.transform = `translate(${to === 'far' ? this.g.bx1 : this.g.bx0}px, ${this.g.by - TAG_RISE}px)`;
            for (let minute = 1; minute <= crossing.minutes; minute += 1) {
              timers.push(
                window.setTimeout(() => {
                  if (token !== this.walkToken || minute <= ticked) return;
                  ticked = minute;
                  onMinute(minute);
                }, calm ? 0 : minute * MS_PER_MINUTE),
              );
            }
            timers.push(window.setTimeout(finish, duration + (calm ? 0 : 90)));
          },
          calm ? 0 : LIFT_MS,
        ),
      );
    });
  }

  /** Stops a walk without finishing it (a restart or a new level). The promise is left unresolved. */
  cancelWalk(): void {
    this.walkToken += 1;
    this.walking = false;
    this.finishWalk = null;
    this.tagG.style.transition = 'none';
  }

  get isWalking(): boolean {
    return this.walking;
  }

  /** The tag and transitions settle after a walk. */
  afterWalk(): void {
    this.tagG.style.transition = 'none';
    this.tagG.classList.remove('show');
    this.tagKey = '';
    for (const actor of this.actors) actor.node.style.transition = '';
  }

  /** A friend shakes: a tap that can't do anything. */
  nope(friend: number): void {
    const node = this.actors[friend]?.node;
    if (!node || motion.calm) return;
    node.classList.remove('nope');
    void node.getBoundingClientRect();
    node.classList.add('nope');
    window.setTimeout(() => node.classList.remove('nope'), 450);
  }
}
