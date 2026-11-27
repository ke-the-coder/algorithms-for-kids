/**
 * The cliff, drawn in SVG: the ledges and caves, the ✗ marks and footprints,
 * the dragons in their caves, the one flying beside its ledge, the nest, and
 * the effects on top (sight lines, the wrong-move line, the stuck ring, the
 * hint pointer, the win).
 *
 * The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to
 * the bottom. It knows where things go and how they move; it never decides
 * what is allowed. That is the game's job, with the rules in logic/.
 */
import { animate, done, motion, ms, wait } from '@shared/motion';
import { DRAGONS, dragon, type Face } from '../art/dragon';
import { POINTER, SPARKLE_PATH, archPath, bang, prints, q, xMark } from '../art/marks';
import { BOARD, NEST, backdropBack, confetti, nestBack, nestFront, sceneDefs } from '../art/scenery';
import type { Placement, Stuck, Tried } from '../logic/rules';
import { setSvg, svgEl } from './svg';

export interface Spot {
  readonly x: number;
  readonly y: number;
  /** Scale of the dragon drawn there. */
  readonly s: number;
}

export interface SceneView {
  readonly size: number;
  readonly placed: Placement;
  readonly tried: Tried;
  /** The ✗ marks: for each cave, the dragon whose colour its ✗ takes, or null. */
  readonly marks: readonly (readonly (number | null)[])[];
  readonly stuck: Stuck;
  /** The wrong move showing: the flying dragon went into a cave the others in `seenBy` can see. */
  readonly oops: { readonly ledge: number; readonly cave: number; readonly seenBy: readonly number[] } | null;
  readonly won: boolean;
  /** The cave the hint points at. */
  readonly hint: { readonly ledge: number; readonly cave: number } | null;
  /** The dragon that has just moved in: it bounces and its new ✗ marks pop in. */
  readonly landed: number | null;
  /** Footprints that have just appeared. */
  readonly newPrint: { readonly ledge: number; readonly cave: number } | null;
  /** A label for each cave, for screen readers. */
  readonly label: (ledge: number, cave: number) => string;
}

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

const transformOf = (spot: Spot) => `translate(${q(spot.x)}px, ${q(spot.y)}px) scale(${Math.round(spot.s * 1000) / 1000})`;

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly title = svgEl('title');
  private readonly boardLayer = svgEl('g', { class: 'no-hit' });
  private readonly nestLayer = svgEl('g', { class: 'no-hit' });
  private readonly flyerLayer = svgEl('g', { class: 'no-hit' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly beamLayer = svgEl('g', { class: 'no-hit' });
  private readonly pointer = svgEl('g', { class: 'no-hit pointer', display: 'none' });
  private readonly partyLayer = svgEl('g', { class: 'no-hit' });
  private readonly tapLayer = svgEl('g', { class: 'taps' });
  private readonly rainbow: SVGGElement | null;
  private caves: SVGGElement[][] = [];
  private size = 4;
  private flyer: SVGGElement | null = null;
  private flyerKey = '';
  private beamTimer = 0;

  constructor(onCave: (ledge: number, cave: number) => void) {
    this.svg = svgEl('svg', {
      class: 'scene',
      viewBox: '0 0 1200 590',
      preserveAspectRatio: 'xMidYMax meet',
      role: 'group',
    });
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const world = svgEl('g', { transform: 'translate(0,-60)' });
    const scenery = svgEl('g', { class: 'no-hit' });
    setSvg(scenery, backdropBack);
    this.rainbow = scenery.querySelector('.rainbow');
    setSvg(this.pointer, POINTER);
    world.append(
      scenery,
      this.boardLayer,
      this.nestLayer,
      this.flyerLayer,
      this.fxLayer,
      this.beamLayer,
      this.pointer,
      this.partyLayer,
      this.tapLayer,
    );
    this.svg.append(this.title, defs, world);

    this.tapLayer.addEventListener('click', (event) => {
      const cave = (event.target as Element).closest<SVGGElement>('.cave');
      if (cave) onCave(Number(cave.dataset.r), Number(cave.dataset.k));
    });
    this.tapLayer.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const cave = (event.target as Element).closest<SVGGElement>('.cave.tap');
      if (!cave) return;
      event.preventDefault();
      onCave(Number(cave.dataset.r), Number(cave.dataset.k));
    });
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  // ------------------------------------------------------------------ geometry

  /** One cave's width (and a ledge's height). */
  get cell(): number {
    return BOARD.size / this.size;
  }

  caveX(cave: number): number {
    return BOARD.x + this.cell * (cave + 0.5);
  }

  rowTop(ledge: number): number {
    return BOARD.y + this.cell * ledge;
  }

  /** Where the ledge's lip is: the caves stand on it. */
  lipY(ledge: number): number {
    return this.rowTop(ledge) + this.cell * 0.8;
  }

  mouthY(ledge: number): number {
    return this.lipY(ledge) - this.cell * 0.36;
  }

  headY(ledge: number): number {
    return this.lipY(ledge) - this.cell * 0.32;
  }

  /** Dragons scale with their caves. */
  get dragonScale(): number {
    return this.cell / 132;
  }

  /** Flying beside its ledge, to the left of the cliff. */
  hoverSpot(ledge: number): Spot {
    const s = this.dragonScale * 1.02;
    return { x: BOARD.x - 12 - 67 * s, y: this.rowTop(ledge) + this.cell * 0.4, s };
  }

  /** In the mouth of a cave, ready to duck in. */
  caveSpot(ledge: number, cave: number): Spot {
    return { x: this.caveX(cave), y: this.headY(ledge) - this.cell * 0.1, s: this.dragonScale };
  }

  /** Where `dragon` sits in the nest while `waiting` (top first) wait there. */
  nestSpot(dragonIndex: number, waiting: readonly number[]): Spot {
    const j = Math.max(0, waiting.indexOf(dragonIndex));
    const k = waiting.length;
    const s = k > 3 ? 0.42 : 0.48;
    const x = NEST.x + (k <= 1 ? 0 : -52 + (104 * j) / (k - 1));
    const y = NEST.y - 22 - (j % 2 ? 9 : 0);
    return { x, y, s };
  }

  /** The right edge of the cliff in scene units, plus a margin: the message slot starts past it. */
  get boardRight(): number {
    return BOARD.x + BOARD.size + 46;
  }

  // ------------------------------------------------------------------ building a level

  /** Builds the tap targets for a cliff of `size`: every cave answers a tap, the whole cell is the target. */
  setLevel(size: number): void {
    this.size = size;
    this.caves = [];
    this.tapLayer.replaceChildren();
    const c = this.cell;
    for (let ledge = 0; ledge < size; ledge += 1) {
      const row: SVGGElement[] = [];
      for (let cave = 0; cave < size; cave += 1) {
        const group = svgEl('g', { class: 'cave', 'data-r': ledge, 'data-k': cave, tabindex: -1 });
        group.append(
          svgEl('rect', { class: 'hit', x: q(this.caveX(cave) - c / 2), y: q(this.rowTop(ledge)), width: q(c), height: q(c) }),
          svgEl('path', { class: 'ring', d: archPath(this.caveX(cave), this.lipY(ledge), c, c * 0.05) }),
        );
        row.push(group);
        this.tapLayer.append(group);
      }
      this.caves.push(row);
    }
    this.flyerKey = '';
    this.flyerLayer.replaceChildren();
    this.flyer = null;
    this.clearBeams();
    this.calmDown();
  }

  caveElement(ledge: number, cave: number): SVGGElement | null {
    return this.caves[ledge]?.[cave] ?? null;
  }

  // ------------------------------------------------------------------ drawing a state

  draw(view: SceneView): void {
    this.drawBoard(view);
    this.drawNest(view);
    this.drawFlyer(view);
    this.drawFx(view);
    this.drawTaps(view);
    this.drawHint(view);
    this.rainbow?.classList.toggle('show', view.won);
  }

  private drawBoard(view: SceneView): void {
    const { size, placed, stuck, oops, won } = view;
    const c = this.cell;
    const glowing = placed.length;
    const seenByOops = new Set(oops ? oops.seenBy : []);
    let s = '';
    let clips = '';

    // The ledge to choose on glows; a stuck ledge gets the dashed coral ring.
    const band = (ledge: number, bad: boolean) => {
      const y = this.rowTop(ledge) + c * 0.03;
      const h = c * 0.97;
      if (bad) {
        return `<rect class="dangerring" x="${BOARD.x - 16}" y="${q(y)}" width="${BOARD.size + 32}" height="${q(h)}" rx="${q(c * 0.22)}" fill="rgba(236,90,67,.16)" stroke="#EC5A43" stroke-width="6" stroke-linecap="round" stroke-dasharray="4 14"/>`;
      }
      return `<rect class="band" x="${BOARD.x - 16}" y="${q(y)}" width="${BOARD.size + 32}" height="${q(h)}" rx="${q(c * 0.22)}" fill="rgba(255,226,122,.5)" stroke="#FFD24A" stroke-width="5"/>`;
    };
    if (!won && glowing < size) s += band(glowing, stuck.kind === 'nowhere' || stuck.kind === 'tried');
    if (stuck.kind === 'ahead') s += band(stuck.ledge, true);

    for (let ledge = 0; ledge < size; ledge += 1) {
      const lip = this.lipY(ledge);
      const mouth = this.mouthY(ledge);
      for (let cave = 0; cave < size; cave += 1) {
        const cx = this.caveX(cave);
        const has = placed[ledge] === cave;
        const isOops = oops !== null && oops.ledge === ledge && oops.cave === cave;
        s += `<path d="${archPath(cx, lip, c)}" fill="url(#nq-cave)"/>`;
        if (has || isOops || won) continue;
        const by = view.marks[ledge]?.[cave] ?? null;
        if (by !== null) {
          let pop = '';
          if (view.landed !== null && by === view.landed) {
            pop = ` class="pop" style="animation-delay:${this.popDelay(view.landed, ledge).toFixed(2)}s"`;
          }
          s += `<g class="mk" data-r="${ledge}" data-k="${cave}" transform="translate(${q(cx)},${q(mouth)})"><g${pop}>${xMark(DRAGONS[by].c, q(c * 0.15), q(c * 0.065))}</g></g>`;
        } else if (view.tried[ledge]?.includes(cave)) {
          const fresh = view.newPrint && view.newPrint.ledge === ledge && view.newPrint.cave === cave;
          s += `<g class="fp" data-r="${ledge}" data-k="${cave}" transform="translate(${q(cx)},${q(lip - c * 0.24)}) scale(${q(c / 110)})"><g class="${fresh ? 'pop' : ''}">${prints(DRAGONS[ledge].c, 0.8)}</g></g>`;
        }
      }

      // The dragon on this ledge (or the one trying a cave it can't have), clipped to its cave.
      const at = placed[ledge] ?? (oops && oops.ledge === ledge ? oops.cave : null);
      const shy = oops !== null && (oops.ledge === ledge || seenByOops.has(ledge));
      if (at !== null && at !== undefined) {
        const face: Face = won ? 'happy' : shy ? 'shy' : '';
        const cls = won ? 'cheer' : view.landed === ledge ? 'landing' : shy ? 'shiver' : 'peek';
        clips += `<clipPath id="nq-cp${ledge}"><path d="${archPath(this.caveX(at), lip + c * 0.12, c, won ? c * 0.2 : 0)}"/></clipPath>`;
        const delay = won ? (ledge * 0.14).toFixed(2) : `-${(ledge * 0.6).toFixed(1)}`;
        s +=
          `<g clip-path="url(#nq-cp${ledge})"><g transform="translate(${q(this.caveX(at))},${q(this.headY(ledge))}) scale(${Math.round(this.dragonScale * 1000) / 1000})">` +
          `<g class="dr" data-r="${ledge}"><g class="${cls}" style="animation-delay:${delay}s">${dragon(ledge, face, 'peek')}</g></g></g></g>`;
      }

      // The ledge itself, then paws resting on it.
      s +=
        `<rect x="${BOARD.x - 8}" y="${q(lip - 2)}" width="${BOARD.size + 16}" height="${q(c * 0.16)}" rx="${q(c * 0.06)}" fill="#9A90C0" stroke="#7F76A8" stroke-width="2"/>` +
        `<rect x="${BOARD.x - 4}" y="${q(lip - 1)}" width="${BOARD.size + 8}" height="${q(c * 0.035)}" rx="2" fill="#E2DCF3"/>`;
      if (at !== null && at !== undefined && !shy) {
        const { c: body, d: edge } = DRAGONS[ledge];
        for (const m of [-1, 1]) {
          const px = this.caveX(at) + m * c * 0.16;
          s +=
            `<g class="paw${view.landed === ledge ? ' landing' : ''}"><ellipse cx="${q(px)}" cy="${q(lip + 1)}" rx="${q(c * 0.075)}" ry="${q(c * 0.05)}" fill="${body}" stroke="${edge}" stroke-width="2"/>` +
            `<path d="M${q(px - c * 0.03)},${q(lip + c * 0.03)}v${q(-c * 0.025)}M${q(px + c * 0.03)},${q(lip + c * 0.03)}v${q(-c * 0.025)}" stroke="${edge}" stroke-width="1.6" stroke-linecap="round"/></g>`;
        }
      }

      // Each ledge flies its dragon's colour at its right end.
      const px = BOARD.x + BOARD.size + 12;
      const top = lip - c * 0.42;
      const { c: flag, d: flagEdge } = DRAGONS[ledge];
      s +=
        `<g class="pen" data-r="${ledge}"><path d="M${px},${q(lip)}V${q(top)}" stroke="#6E6597" stroke-width="3.5" stroke-linecap="round"/>` +
        `<g transform="translate(${px},${q(top)})"><g class="wave" style="animation-delay:-${(ledge * 0.4).toFixed(1)}s">` +
        `<path d="M0,0L${q(c * 0.24)},${q(c * 0.075)}L0,${q(c * 0.16)}Z" fill="${flag}" stroke="${flagEdge}" stroke-width="2" stroke-linejoin="round"/></g></g></g>`;
    }
    setSvg(this.boardLayer, `<defs>${clips}</defs>${s}`);
  }

  /** When a ✗ on `ledge` pops in after `dragon` moves in: one ledge further down, a little later. */
  popDelay(dragonIndex: number, ledge: number): number {
    return 0.3 + 0.16 * (ledge - dragonIndex - 1);
  }

  private waiting(view: SceneView): number[] {
    if (view.won) return [];
    const out: number[] = [];
    for (let index = view.placed.length + 1; index < view.size; index += 1) out.push(index);
    return out;
  }

  private drawNest(view: SceneView): void {
    const waiting = this.waiting(view);
    const worried = view.stuck.kind === 'ahead' ? view.stuck.ledge : -1;
    // The raised back row first, so the front row overlaps it.
    const order = waiting.map((_, j) => j).sort((a, b) => (b % 2) - (a % 2) || a - b);
    let s = nestBack();
    for (const j of order) {
      const index = waiting[j];
      const spot = this.nestSpot(index, waiting);
      s +=
        `<g class="nd" data-d="${index}" style="transform:${transformOf(spot)}"><g class="fidget" style="animation-delay:-${(j * 0.7).toFixed(1)}s">` +
        `${dragon(index, index === worried ? 'worried' : '', 'sit')}</g></g>`;
    }
    s += nestFront();
    setSvg(this.nestLayer, s);
  }

  /** The next dragon flies beside its ledge, wings flapping. */
  private drawFlyer(view: SceneView): void {
    const ledge = view.placed.length;
    if (view.won || ledge >= view.size || view.oops) {
      this.flyerLayer.replaceChildren();
      this.flyer = null;
      this.flyerKey = '';
      return;
    }
    const face: Face = view.stuck.kind === 'nowhere' || view.stuck.kind === 'tried' ? 'worried' : '';
    const key = `${ledge}:${face}:${this.size}`;
    if (key !== this.flyerKey || !this.flyer) {
      this.flyerKey = key;
      const group = svgEl('g', { class: 'flyer' });
      setSvg(group, `<g class="bob"><g class="flying">${dragon(ledge, face, 'fly')}</g></g>`);
      this.flyerLayer.replaceChildren(group);
      this.flyer = group;
    }
    this.flyer.getAnimations?.().forEach((animation) => animation.cancel());
    this.flyer.style.transform = transformOf(this.hoverSpot(ledge));
  }

  private drawFx(view: SceneView): void {
    const c = this.cell;
    let s = '';
    const { oops, stuck, placed } = view;
    if (oops) {
      // The line along which they see each other, with a "!" on it, and a dashed ring on the cave.
      const ox = this.caveX(oops.cave);
      const oy = this.mouthY(oops.ledge);
      for (const other of oops.seenBy) {
        const jx = this.caveX(placed[other]);
        const jy = this.mouthY(other);
        const mx = (ox + jx) / 2;
        const my = (oy + jy) / 2;
        s +=
          `<path d="M${q(jx)} ${q(jy)}L${q(ox)} ${q(oy)}" stroke="#fff" stroke-width="${q(c * 0.13)}" stroke-linecap="round"/>` +
          `<path d="M${q(jx)} ${q(jy)}L${q(ox)} ${q(oy)}" stroke="#EC5A43" stroke-width="${q(c * 0.07)}" stroke-linecap="round"/>` +
          `<g transform="translate(${q(mx)},${q(my)})"><g class="bangmark">${bang(c * 0.2)}</g></g>`;
      }
      s += `<path class="dangerring" d="${archPath(ox, this.lipY(oops.ledge) + c * 0.08, c, c * 0.1)}" fill="none" stroke="#EC5A43" stroke-width="6" stroke-linecap="round" stroke-dasharray="4 14"/>`;
    } else if (stuck.kind !== 'none') {
      // A "!" on the ledge with no cave, and a pulsing ring on the last choice.
      s += `<g transform="translate(${BOARD.x + BOARD.size + 2},${q(this.rowTop(stuck.ledge) + c * 0.2)})"><g class="bangmark">${bang(c * 0.17)}</g></g>`;
      const last = placed.length - 1;
      if (last >= 0) {
        s += `<path class="lastring" d="${archPath(this.caveX(placed[last]), this.lipY(last) + c * 0.06, c, c * 0.08)}" fill="none" stroke="#FFD24A" stroke-width="6"/>`;
      }
    }
    if (view.won) {
      placed.forEach((cave, ledge) => {
        const x = this.caveX(cave);
        const y = this.mouthY(ledge);
        for (const [dx, dy, delay] of [
          [-0.42, -0.36, 0],
          [0.44, -0.2, 0.4],
          [-0.3, 0.1, 0.8],
        ]) {
          s += `<path class="twinkle" style="animation-delay:${(delay + ledge * 0.2).toFixed(1)}s" transform="translate(${q(x + dx * c)},${q(y + dy * c)}) scale(${q(c / 110)})" d="${SPARKLE_PATH}" fill="#FFE27A" stroke="#fff" stroke-width="1.5"/>`;
        }
      });
    }
    setSvg(this.fxLayer, s);
  }

  private drawTaps(view: SceneView): void {
    const glowing = view.placed.length;
    const live = !view.won;
    for (let ledge = 0; ledge < this.caves.length; ledge += 1) {
      for (let cave = 0; cave < this.caves[ledge].length; cave += 1) {
        const node = this.caves[ledge][cave];
        const tap = live && ledge === glowing;
        node.classList.toggle('tap', tap);
        node.classList.toggle('dragon', view.placed[ledge] === cave);
        node.setAttribute('tabindex', tap ? '0' : '-1');
        if (tap) node.setAttribute('role', 'button');
        else node.removeAttribute('role');
        node.setAttribute('aria-label', view.label(ledge, cave));
      }
    }
  }

  private drawHint(view: SceneView): void {
    for (const row of this.caves) for (const node of row) node.classList.remove('hintme');
    if (!view.hint) {
      this.pointer.setAttribute('display', 'none');
      return;
    }
    const { ledge, cave } = view.hint;
    this.caves[ledge]?.[cave]?.classList.add('hintme');
    const scale = q(Math.min(1, this.cell / 100));
    this.pointer.setAttribute(
      'transform',
      `translate(${q(this.caveX(cave))},${q(this.lipY(ledge) - this.cell * 0.72 - 14)}) scale(${scale})`,
    );
    this.pointer.removeAttribute('display');
  }

  // ------------------------------------------------------------------ movement

  /** The flying dragon flies across to a cave's mouth. */
  async flyInto(ledge: number, cave: number): Promise<void> {
    const flyer = this.flyer;
    if (!flyer) return;
    const from = flyer.style.transform;
    const to = transformOf(this.caveSpot(ledge, cave));
    const animation = animate(flyer, [{ transform: from }, { transform: to }], {
      duration: ms(400),
      easing: 'cubic-bezier(.45,.05,.4,1)',
      fill: 'forwards',
    });
    await done(animation);
    flyer.style.transform = to;
  }

  /** The flying dragon arrives at its place beside the ledge from `from` (after `delay` ms, sitting at `from` till then). */
  async flyerFrom(from: Spot, duration: number, delay = 0): Promise<void> {
    const flyer = this.flyer;
    if (!flyer) return;
    const to = flyer.style.transform;
    if (motion.calm) return;
    const lift = { ...from, y: from.y - 40 };
    const animation = animate(
      flyer,
      [{ transform: transformOf(from) }, { transform: transformOf(lift), offset: 0.3 }, { transform: to }],
      { duration, delay, easing: 'ease-in-out', fill: 'backwards' },
    );
    await done(animation);
  }

  /** A dragon in the nest arrives there from `from` (going back: the flying dragon returns to the nest). */
  nestFrom(dragonIndex: number, from: Spot, duration = 520): void {
    if (motion.calm) return;
    const node = this.nestLayer.querySelector<SVGGElement>(`.nd[data-d="${dragonIndex}"]`);
    if (!node) return;
    const to = node.style.transform;
    animate(node, [{ transform: transformOf(from) }, { transform: to }], { duration, easing: 'ease-in-out', fill: 'backwards' });
  }

  /** The ✗ marks in `cells` fade away (a dragon has flown out). */
  async fadeMarks(cells: readonly (readonly [number, number])[]): Promise<void> {
    if (motion.calm || !cells.length) return;
    const fading: Promise<void>[] = [];
    for (const [ledge, cave] of cells) {
      const node = this.boardLayer.querySelector(`.mk[data-r="${ledge}"][data-k="${cave}"] > g`);
      if (node) fading.push(done(animate(node, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' })));
    }
    await Promise.all(fading);
  }

  /** Sight lines flash out in all eight directions from a dragon's cave and fade. */
  flashBeams(ledge: number, cave: number): void {
    this.clearBeams();
    const c = this.cell;
    const x0 = this.caveX(cave);
    const y0 = this.mouthY(ledge);
    const { c: colour } = DRAGONS[ledge];
    let s = '';
    for (const [dr, dk] of DIRECTIONS) {
      let steps = 0;
      while (
        ledge + dr * (steps + 1) >= 0 &&
        ledge + dr * (steps + 1) < this.size &&
        cave + dk * (steps + 1) >= 0 &&
        cave + dk * (steps + 1) < this.size
      ) {
        steps += 1;
      }
      if (!steps) continue;
      // Drawn from the dragon's cave as the origin, so the lines can grow out from it.
      const length = Math.hypot(dr, dk);
      const sx = (dk * c * 0.42) / length;
      const sy = (dr * c * 0.42) / length;
      const ex = dk * c * (steps + 0.32);
      const ey = dr * c * (steps + 0.32);
      const d = `M${q(sx)} ${q(sy)}L${q(ex)} ${q(ey)}`;
      s +=
        `<path d="${d}" stroke="#fff" stroke-width="${q(c * 0.1)}" stroke-linecap="round" opacity=".75"/>` +
        `<path class="dash" d="${d}" stroke="${colour}" stroke-width="${q(c * 0.055)}" stroke-linecap="round" stroke-dasharray="${q(c * 0.13)} ${q(c * 0.11)}"/>` +
        `<circle cx="${q(ex)}" cy="${q(ey)}" r="${q(c * 0.05)}" fill="${colour}" stroke="#fff" stroke-width="2"/>`;
    }
    const group = svgEl('g', { class: 'beams', transform: `translate(${q(x0)},${q(y0)})` });
    const grow = svgEl('g', { class: 'grow' });
    setSvg(grow, s);
    group.append(grow);
    this.beamLayer.append(group);
    if (!motion.calm) {
      // The lines shoot out from the dragon, hold, then fade together: about two and a half seconds.
      animate(grow, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
      animate(group, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], {
        duration: 2500,
        easing: 'ease-in',
        fill: 'forwards',
      });
    }
    this.beamTimer = window.setTimeout(() => group.remove(), motion.calm ? 1100 : 2550);
  }

  private clearBeams(): void {
    window.clearTimeout(this.beamTimer);
    this.beamLayer.replaceChildren();
  }

  /** A friendly wiggle: a dragon that was tapped looks around. */
  wiggleDragon(ledge: number): void {
    const node = this.boardLayer.querySelector(`.dr[data-r="${ledge}"]`);
    if (node) this.nope(node);
  }

  /** A tap on another ledge: its pennant waves. */
  wavePennant(ledge: number): void {
    const flag = this.boardLayer.querySelector(`.pen[data-r="${ledge}"] .wave`);
    if (!flag || motion.calm) return;
    animate(
      flag,
      [
        { transform: 'skewY(0) scaleX(1)' },
        { transform: 'skewY(-18deg) scaleX(1.15)' },
        { transform: 'skewY(14deg) scaleX(.9)' },
        { transform: 'skewY(-10deg) scaleX(1.1)' },
        { transform: 'skewY(0) scaleX(1)' },
      ],
      { duration: 620, easing: 'ease-in-out' },
    );
  }

  /** A tap on footprints: they wiggle. */
  wiggleFootprints(ledge: number, cave: number): void {
    const node = this.boardLayer.querySelector(`.fp[data-r="${ledge}"][data-k="${cave}"] > g`);
    if (node) this.nope(node);
  }

  private nope(node: Element): void {
    if (motion.calm) return;
    animate(
      node,
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-7px) rotate(-4deg)' },
        { transform: 'translateX(7px) rotate(4deg)' },
        { transform: 'translateX(-4px) rotate(-2deg)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 460, easing: 'ease-in-out' },
    );
  }

  /** Confetti falls, the dragons have already popped up cheering (drawn by `draw` with `won`). */
  async celebrate(): Promise<void> {
    // The last dragon's sight lines make way for the party.
    window.clearTimeout(this.beamTimer);
    for (const beams of Array.from(this.beamLayer.children)) {
      const fading = animate(beams, [{ opacity: getComputedStyle(beams).opacity }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      void done(fading).then(() => beams.remove());
    }
    const layer = svgEl('g', { class: 'confetti' });
    setSvg(layer, confetti());
    this.partyLayer.replaceChildren(layer);
    if (!motion.calm) {
      this.boardLayer.querySelectorAll('.dr').forEach((node, index) => {
        animate(
          node,
          [
            { transform: `translateY(${q(this.cell * 0.35)}px)` },
            { transform: `translateY(${q(-this.cell * 0.14)}px)`, offset: 0.6 },
            { transform: 'translateY(0)' },
          ],
          { duration: 520, delay: index * 140, easing: 'ease-out', fill: 'backwards' },
        );
      });
      await wait(140 * this.size + 300);
    }
  }

  /** Back to calm: no confetti. */
  calmDown(): void {
    this.partyLayer.replaceChildren();
    this.rainbow?.classList.remove('show');
  }
}
