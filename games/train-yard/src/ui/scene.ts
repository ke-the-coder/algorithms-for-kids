/**
 * The yard, drawn in SVG: the tracks, the dotted picture behind the engine,
 * the carriages, the hedgehog by the points lever, and the effects on top
 * (the stuck ring, "!" badges, the hint's pointer, confetti).
 *
 * The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to
 * the bottom. It knows where things go and how they roll along the rails; it
 * never decides what is allowed. That is the game's job, with the rules in
 * logic/.
 */
import { animate, motion } from '@shared/motion';
import { carriage, chimney, engine, ghostCar, hedgehog, INK, passenger, q, type HogMood, type Mood } from '../art/characters';
import {
  LEVER_AT,
  backdrop,
  bangMark,
  bufferStop,
  confetti,
  flowers,
  leverArm,
  leverBase,
  pointerArt,
  sceneDefs,
  tracks,
  tunnelHill,
} from '../art/scenery';
import type { Level } from '../logic/levels';
import type { Car, Yard } from '../logic/rules';
import { setSvg, svgEl } from './svg';
import {
  A,
  D,
  ENGINE_U,
  ENGINE_X,
  Geometry,
  S,
  TUNNEL_X,
  along,
  ease,
  inRoute,
  notYetStop,
  outRoute,
  part,
  reverse,
  route,
  undoInRoute,
  undoOutRoute,
  type Pose,
  type Route,
} from './track';

interface CarView {
  readonly group: SVGGElement;
  readonly body: SVGGElement;
  readonly jolt: SVGGElement;
  readonly face: SVGGElement;
  readonly spins: SVGGElement[];
}

interface Roll {
  readonly car: Car;
  readonly route: Route;
}

/** Where a car rests on its track. */
function restPose(g: Geometry, yard: Yard, car: Car): Pose {
  let k = yard.waiting.indexOf(car);
  if (k >= 0) return [g.waitingX(k), A, 0];
  k = yard.siding.indexOf(car);
  if (k >= 0) return [g.sidingX(k), S, 0];
  k = yard.train.indexOf(car);
  return [g.trainX(Math.max(0, k)), D, 0];
}

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly title = svgEl('title');
  private readonly ghostLayer = svgEl('g', { class: 'no-hit' });
  private readonly engineLayer = svgEl('g', { class: 'no-hit' });
  private readonly carLayer = svgEl('g');
  private readonly hogLayer = svgEl('g', { class: 'no-hit hog' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly marks = svgEl('g');
  private readonly pointer = svgEl('g', { class: 'pointer', display: 'none' });
  private readonly confettiLayer = svgEl('g', { class: 'confetti' });
  private readonly leverArm = svgEl('g', { class: 'lever-arm' });
  private readonly engineJolt = svgEl('g');
  private readonly smoke = svgEl('g');
  private cars = new Map<Car, CarView>();
  private poses = new Map<Car, Pose>();
  private faces = new Map<Car, Mood>();
  private geo = new Geometry(3);
  private hogMood: HogMood | null = null;
  private hogJump = false;
  /** Bumped to stop an animation that is no longer wanted. */
  private token = 0;

  constructor(onCar: (car: Car) => void, onYard: () => void) {
    this.svg = svgEl('svg', {
      class: 'scene',
      viewBox: '0 0 1200 590',
      preserveAspectRatio: 'xMidYMax meet',
      role: 'group',
    });
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const world = svgEl('g', { transform: 'translate(0,-60)' });
    const back = svgEl('g', { class: 'no-hit' });
    setSvg(back, backdrop + tracks() + bufferStop);
    const lever = svgEl('g', { class: 'no-hit', transform: `translate(${LEVER_AT.x},${LEVER_AT.y})` });
    setSvg(lever, leverBase);
    setSvg(this.leverArm, leverArm);
    this.leverArm.style.transform = 'rotate(-20deg)';
    lever.append(this.leverArm);
    const grass = svgEl('g', { class: 'no-hit' });
    setSvg(grass, flowers);
    const front = svgEl('g', { class: 'no-hit' });
    setSvg(front, tunnelHill);
    this.fxLayer.append(this.marks, this.confettiLayer, this.pointer);
    setSvg(this.pointer, pointerArt);
    world.append(back, lever, grass, this.ghostLayer, this.engineLayer, this.carLayer, front, this.hogLayer, this.fxLayer);
    this.svg.append(this.title, defs, world);

    this.svg.addEventListener('click', (event) => {
      const group = (event.target as Element).closest<SVGGElement>('.car');
      if (group?.dataset.car) onCar(group.dataset.car as Car);
      else onYard();
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const group = (event.target as Element).closest<SVGGElement>('.car.tap');
      if (!group?.dataset.car) return;
      event.preventDefault();
      onCar(group.dataset.car as Car);
    });
    this.drawEngine();
    this.setHog('', false);
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  setViewBox(viewBox: string): void {
    this.svg.setAttribute('viewBox', viewBox);
  }

  get geometry(): Geometry {
    return this.geo;
  }

  carElement(car: Car): SVGGElement | null {
    return this.cars.get(car)?.group ?? null;
  }

  /** How wide one carriage's tap area is on screen, in CSS pixels. */
  tapWidth(): number {
    const ctm = this.svg.getScreenCTM();
    return ctm ? this.geo.pitch * ctm.a : Infinity;
  }

  // ------------------------------------------------------------------ building a level

  /** Builds the carriages and the dotted picture for a level, and puts the carriages where `yard` says, at once. */
  setLevel(level: Level, yard: Yard): void {
    this.token += 1;
    this.geo = new Geometry(level.cars.length);
    const g = this.geo;
    const u = g.u;
    this.cars = new Map();
    this.faces = new Map();
    this.carLayer.replaceChildren();
    for (const car of level.cars) {
      const group = svgEl('g', { class: 'car', 'data-car': car });
      group.append(
        // The whole slot along the track and the band up to the next track: big enough for small fingers.
        svgEl('rect', { class: 'hit', x: q(-g.pitch / 2), y: -94, width: q(g.pitch), height: 106, rx: 16 }),
        svgEl('rect', { class: 'ring', x: q(-0.56 * u), y: q(-0.82 * u), width: q(1.12 * u), height: q(0.88 * u), rx: q(0.12 * u) }),
      );
      const body = svgEl('g', { class: 'cbody' });
      const jolt = svgEl('g', { class: 'cjolt' });
      setSvg(jolt, carriage(car, u, ''));
      body.append(jolt);
      group.append(body);
      const face = jolt.querySelector<SVGGElement>('.face')!;
      const spins = Array.from(jolt.querySelectorAll<SVGGElement>('.spin'));
      this.cars.set(car, { group, body, jolt, face, spins });
      this.faces.set(car, '');
      this.carLayer.append(group);
    }
    let ghosts = '';
    level.picture.forEach((car, k) => {
      ghosts += `<g class="ghost" data-k="${k}" transform="translate(${q(g.trainX(k))},${D})">${ghostCar(car, u)}</g>`;
    });
    setSvg(this.ghostLayer, ghosts);
    this.marks.replaceChildren();
    this.calmDown();
    this.placeAll(yard);
  }

  /** Puts every carriage where `yard` says, at once. */
  placeAll(yard: Yard): void {
    this.token += 1;
    for (const car of this.cars.keys()) this.place(car, restPose(this.geo, yard, car));
  }

  private place(car: Car, pose: Pose, spin = 0): void {
    this.poses.set(car, pose);
    const view = this.cars.get(car);
    if (!view) return;
    const [x, y, angle] = pose;
    view.group.setAttribute('transform', `translate(${q(x)},${q(y)})${Math.abs(angle) > 0.05 ? ` rotate(${q(angle)})` : ''}`);
    if (spin) for (const wheel of view.spins) wheel.setAttribute('transform', `rotate(${q(spin)})`);
  }

  pose(car: Car): Pose {
    return this.poses.get(car) ?? [0, 0, 0];
  }

  // ------------------------------------------------------------------ rolling

  /**
   * Rolls carriages along their routes together, easing away and to a stop,
   * wheels turning. About half a second to a second, longer for longer
   * trips. With reduced motion they are simply put where they end.
   */
  private roll(rolls: readonly Roll[], minimum = 420): Promise<void> {
    const token = ++this.token;
    const longest = Math.max(0, ...rolls.map((r) => r.route.len));
    if (motion.calm || longest === 0 || typeof requestAnimationFrame !== 'function') {
      for (const r of rolls) this.place(r.car, r.route.at(r.route.len));
      return Promise.resolve();
    }
    const duration = Math.max(minimum, Math.min(1150, longest * 1.5));
    const starts = rolls.map((r) => r.route.at(0)[0]);
    return new Promise((resolve) => {
      let t0: number | null = null;
      const step = (now: number) => {
        if (token !== this.token) {
          resolve();
          return;
        }
        if (t0 === null) t0 = now;
        const k = Math.min(1, (now - t0) / duration);
        const e = ease(k);
        rolls.forEach((r, at) => {
          const pose = r.route.at(r.route.len * e);
          const radius = 0.09 * this.geo.u;
          this.place(r.car, pose, (((pose[0] - starts[at]) / radius) * 180) / Math.PI);
        });
        if (k < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  /** How long a roll along `route` takes, in seconds, for the clickety-clack. */
  seconds(length: number): number {
    return motion.calm ? 0.2 : Math.max(420, Math.min(1150, length * 1.5)) / 1000;
  }

  inLength(before: Yard): number {
    return inRoute(this.geo, before.siding.length).len;
  }

  outLength(before: Yard): number {
    return outRoute(this.geo, before.siding.length, before.train.length).len;
  }

  /** "In": the front waiting carriage rolls into the siding, and the rest of the line rolls up by one. */
  async rollIn(before: Yard): Promise<void> {
    const g = this.geo;
    const car = before.waiting[0];
    const rolls: Roll[] = [{ car, route: inRoute(g, before.siding.length) }];
    before.waiting.slice(1).forEach((other, k) => rolls.push({ car: other, route: along(A, g.waitingX(k + 1), g.waitingX(k)) }));
    this.flipLever('in');
    await this.roll(rolls);
  }

  /** "Out": the siding's carriage nearest the way out rolls up the curve and couples onto the train. */
  async rollOut(before: Yard): Promise<void> {
    const car = before.siding[before.siding.length - 1];
    this.flipLever('out');
    await this.roll([{ car, route: outRoute(this.geo, before.siding.length, before.train.length) }]);
  }

  /** "Not yet!": the carriage rolls out partway up the curve, stops and shakes. */
  async notYet(yard: Yard, car: Car): Promise<void> {
    const whole = outRoute(this.geo, yard.siding.length, yard.train.length);
    this.flipLever('out');
    await this.roll([{ car, route: part(whole, 0, notYetStop(whole)) }], 360);
    this.nope(car);
  }

  /** Rolls a "Not yet!" carriage back into its place in the siding. */
  async rollBack(yard: Yard, car: Car): Promise<void> {
    const whole = outRoute(this.geo, yard.siding.length, yard.train.length);
    await this.roll([{ car, route: route([reverse(part(whole, 0, notYetStop(whole)))]) }], 360);
  }

  /** Puts a "Not yet!" carriage straight back, without rolling. */
  putBack(yard: Yard, car: Car): void {
    this.place(car, restPose(this.geo, yard, car));
  }

  /** Undoing an "in" (`after` is the yard once it is undone): back to the front of the waiting line, which rolls back to make room. */
  async undoIn(after: Yard): Promise<void> {
    const g = this.geo;
    const car = after.waiting[0];
    const rolls: Roll[] = [{ car, route: undoInRoute(g, after.siding.length + 1) }];
    after.waiting.slice(1).forEach((other, k) => rolls.push({ car: other, route: along(A, g.waitingX(k), g.waitingX(k + 1)) }));
    this.flipLever('in');
    await this.roll(rolls);
  }

  /** Undoing an "out": off the back of the train and back into the siding. */
  async undoOut(after: Yard): Promise<void> {
    const car = after.siding[after.siding.length - 1];
    this.flipLever('out');
    await this.roll([{ car, route: undoOutRoute(this.geo, after.siding.length - 1, after.train.length + 1) }]);
  }

  /** A new train arrives: the carriages roll out of the tunnel to their places on the waiting track. */
  async arrive(yard: Yard): Promise<void> {
    const g = this.geo;
    if (motion.calm) {
      this.placeAll(yard);
      return;
    }
    yard.waiting.forEach((car, k) => this.place(car, [TUNNEL_X + k * g.pitch, A, 0]));
    for (const view of this.cars.values()) view.group.style.opacity = '';
    await this.roll(
      yard.waiting.map((car, k) => ({ car, route: along(A, TUNNEL_X + k * g.pitch, g.waitingX(k)) })),
      900,
    );
  }

  /** Restart: the carriages fade away where they are, and a fresh train rolls out of the tunnel. */
  async restart(yard: Yard): Promise<void> {
    this.token += 1;
    if (motion.calm) {
      this.placeAll(yard);
      return;
    }
    const fades = [...this.cars.values()].map((view) =>
      animate(view.group, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }),
    );
    await Promise.all(fades.map((fade) => fade?.finished.catch(() => undefined)));
    for (const fade of fades) fade?.cancel();
    await this.arrive(yard);
  }

  /** The points lever flips toward where the carriage is going: down to the waiting track, or up to the train. */
  flipLever(toward: 'in' | 'out'): void {
    this.leverArm.style.transform = toward === 'in' ? 'rotate(-24deg)' : 'rotate(24deg)';
  }

  /** Coupling: a small bump that jolts the whole train. */
  jolt(train: readonly Car[]): void {
    if (motion.calm) return;
    const frames: Keyframe[] = [
      { transform: 'translateX(0)' },
      { transform: 'translateX(5px)' },
      { transform: 'translateX(-2px)' },
      { transform: 'translateX(0)' },
    ];
    train.forEach((car, k) => {
      const view = this.cars.get(car);
      if (view) animate(view.jolt, frames, { duration: 300, delay: k * 25, easing: 'ease-out' });
    });
    animate(this.engineJolt, frames, { duration: 300, easing: 'ease-out' });
  }

  // ------------------------------------------------------------------ faces and reactions

  /** Passengers' faces: anything not listed looks as it does at rest (happy once on the train). */
  setFaces(yard: Yard, moods: Partial<Record<Car, Mood>>): void {
    for (const [car, view] of this.cars) {
      const mood = moods[car] ?? (yard.train.includes(car) ? 'happy' : '');
      if (this.faces.get(car) === mood) continue;
      this.faces.set(car, mood);
      setSvg(view.face, passenger(car, q(0.12 * this.geo.u), mood));
    }
  }

  private react(car: Car, kind: 'nope' | 'cheer' | 'bounce' | ''): void {
    const body = this.cars.get(car)?.body;
    if (!body) return;
    body.classList.remove('nope', 'cheer', 'bounce');
    if (!kind) return;
    // Restart the animation even when the same class goes straight back on.
    void body.getBBox?.();
    body.classList.add(kind);
  }

  /** A shake: this carriage can't go. */
  nope(car: Car): void {
    this.react(car, 'nope');
  }

  /** A small happy bounce, for a tap on a carriage already on the train. */
  bounce(car: Car): void {
    this.react(car, 'bounce');
  }

  /** The dotted picture: the next slot to fill has marching dashes; on "Not yet!" it turns yellow. */
  setGhosts(next: number | null, want: boolean): void {
    for (const ghost of this.ghostLayer.querySelectorAll<SVGGElement>('.ghost')) {
      const k = Number(ghost.dataset.k);
      ghost.classList.toggle('next', k === next);
      ghost.classList.toggle('want', want && k === next);
    }
  }

  /**
   * The warning marks: a dashed coral ring round the siding from the buried
   * carriage to the way out, with a "!", and "!" badges over carriages.
   */
  setMarks(marks: { readonly ring?: { readonly yard: Yard; readonly need: Car } | null; readonly bangs?: readonly Car[] }): void {
    const g = this.geo;
    const u = g.u;
    let s = '';
    if (marks.ring) {
      const { yard, need } = marks.ring;
      const at = yard.siding.indexOf(need);
      const top = yard.siding.length - 1;
      if (at >= 0 && at < top) {
        const x0 = g.sidingX(at) - g.half - 14;
        const x1 = g.sidingX(top) + g.half + 14;
        const y0 = S - 0.74 * u - 34;
        const h = 0.74 * u + 34 + 18;
        s += `<rect class="dangerring" x="${q(x0)}" y="${q(y0)}" width="${q(x1 - x0)}" height="${q(h)}" rx="40" fill="rgba(236,90,67,.10)" stroke="#EC5A43" stroke-width="6" stroke-linecap="round" stroke-dasharray="4 16"/>`;
        s += `<g transform="translate(${q(x1 - 6)},${q(y0 + 4)})">${bangMark}</g>`;
      }
    }
    for (const car of marks.bangs ?? []) {
      const [x, y] = this.pose(car);
      s += `<g transform="translate(${q(x + g.half * 0.5)},${q(y - 0.8 * u - 20)})">${bangMark}</g>`;
    }
    setSvg(this.marks, s);
  }

  /** The hint: a bouncing pointer over a carriage, and its ring pulsing yellow. */
  setPointer(car: Car | null): void {
    for (const [other, view] of this.cars) view.group.classList.toggle('hintme', other === car);
    if (!car) {
      this.pointer.setAttribute('display', 'none');
      return;
    }
    const [x, y] = this.pose(car);
    this.pointer.setAttribute('transform', `translate(${q(x)},${q(y - 0.8 * this.geo.u - 30)})`);
    this.pointer.removeAttribute('display');
  }

  /** Which carriages can be tapped, and what each one is called. */
  setCar(car: Car, label: string, tappable: boolean): void {
    const group = this.cars.get(car)?.group;
    if (!group) return;
    group.classList.toggle('tap', tappable);
    if (tappable) {
      group.setAttribute('tabindex', '0');
      group.setAttribute('role', 'button');
    } else {
      group.removeAttribute('tabindex');
      group.removeAttribute('role');
    }
    group.setAttribute('aria-label', label);
  }

  // ------------------------------------------------------------------ the engine and the hedgehog

  private drawEngine(): void {
    const at = svgEl('g', { transform: `translate(${q(ENGINE_X + 0.56 * ENGINE_U)},${D})` });
    const shadow = svgEl('ellipse', { cx: 0, cy: 4, rx: q(0.55 * ENGINE_U), ry: 6, fill: INK, opacity: 0.1 });
    setSvg(this.engineJolt, engine(ENGINE_U));
    const top = chimney(ENGINE_U);
    let puffs = '';
    for (let i = 0; i < 3; i += 1) {
      puffs += `<circle class="puff" cx="${top.x}" cy="${top.y}" r="${10 + i * 2}" fill="#fff" style="animation-delay:-${(i * 0.8).toFixed(1)}s"/>`;
    }
    setSvg(this.smoke, puffs);
    at.append(shadow, this.engineJolt, this.smoke);
    this.engineLayer.replaceChildren(at);
  }

  /** The engine toots: a big puff of smoke. */
  toot(): void {
    if (motion.calm) return;
    const top = chimney(ENGINE_U);
    for (let i = 0; i < 4; i += 1) {
      const puff = svgEl('circle', { cx: top.x, cy: top.y, r: 16 + i * 4, fill: '#fff', class: 'bigpuff' });
      this.smoke.append(puff);
      const animation = animate(
        puff,
        [
          { transform: 'translate(0,0) scale(.4)', opacity: 0 },
          { transform: `translate(${-8 - i * 6}px,-${20 + i * 6}px) scale(1)`, opacity: 0.95, offset: 0.2 },
          { transform: `translate(${-40 - i * 18}px,-${90 + i * 22}px) scale(2.2)`, opacity: 0 },
        ],
        { duration: 1500, delay: i * 120, easing: 'ease-out', fill: 'both' },
      );
      void animation?.finished.then(
        () => puff.remove(),
        () => puff.remove(),
      );
      if (!animation) puff.remove();
    }
  }

  /** The hedgehog: idle (breathing, blinking), happy (jumping, waving its flag), worried or thinking. */
  setHog(mood: HogMood, jump: boolean): void {
    if (mood === this.hogMood && jump === this.hogJump) return;
    this.hogLayer.classList.toggle('jump', jump);
    this.hogJump = jump;
    if (mood === this.hogMood) return;
    this.hogMood = mood;
    setSvg(
      this.hogLayer,
      `<g transform="translate(300,646) scale(.92)"><ellipse cx="0" cy="0" rx="46" ry="8" fill="${INK}" opacity=".12"/><g class="hopper"><g class="breathe">${hedgehog(mood)}</g></g></g>`,
    );
  }

  // ------------------------------------------------------------------ winning

  /** The train is made: the passengers cheer, the engine toots, confetti falls. */
  celebrate(train: readonly Car[]): void {
    train.forEach((car, k) => {
      this.react(car, 'cheer');
      const body = this.cars.get(car)?.body;
      if (body) body.style.animationDelay = `-${(k * 0.25).toFixed(2)}s`;
    });
    this.toot();
    setSvg(this.confettiLayer, confetti());
  }

  /** Back to calm: no confetti, no cheering. */
  calmDown(): void {
    this.confettiLayer.replaceChildren();
    for (const car of this.cars.keys()) {
      this.react(car, '');
      const body = this.cars.get(car)?.body;
      if (body) body.style.animationDelay = '';
    }
  }
}
