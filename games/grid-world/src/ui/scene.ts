/**
 * The pond scene: the snowy day, the pond, its props, the chicks, the
 * signposts, the fan that shows where a chick could slide, and the tap targets
 * over every square. Drawn in a 1200 × 590 space; the viewBox crops it to the
 * pond on phones.
 *
 * The scene only draws and reports taps. What a tap means is the game's.
 */
import { motion } from '@shared/motion';
import { chickArt, type Face, type Pose } from '../art/chick';
import { BANK_Y, GULL_POST, centre, corner, geometry, gullPostArt, pondArt, propsArt, type Geometry } from '../art/pond';
import { INK, burst, confetti, dizzyStars, dropBadge, glyph, gull, q, seal, signpost } from '../art/props';
import { backdrop, sceneDefs, snowfall } from '../art/scenery';
import type { Level } from '../logic/levels';
import { STEP, key, outcomes, same, type Dir, type Square } from '../logic/rules';
import { TONE, toneOf } from './outcome';
import { setSvg, svgEl } from './svg';

export type ViewMode = 'wide' | 'portrait' | 'short';

const VIEWBOX: Readonly<Record<ViewMode, string>> = {
  wide: '0 0 1200 590',
  // Cropped tight round the pond, so its squares stay big enough to tap on a phone.
  portrait: '98 150 644 450',
  short: '36 44 768 556',
};

export type ChickPlace = 'ice' | 'splash' | 'wet' | 'home' | 'tired';

export interface ChickView {
  readonly id: number;
  readonly at: Square;
  readonly place: ChickPlace;
  /** What it did just now: walked where it aimed, slid, bumped, or hopped home. */
  readonly act?: 'walk' | 'slide' | 'bump' | 'hop' | null;
  /** The way it went (or tried to go, for a bump). */
  readonly dir?: Dir;
  /** Stand here instead (in scene units): level 1's climb out by the igloo. */
  readonly spot?: readonly [number, number];
  /** Jump there without moving. */
  readonly snap?: boolean;
}

export interface TileView {
  readonly sq: Square;
  /** It takes taps now (a dashed ring, a pointer cursor, a place in the Tab order). */
  readonly tap: boolean;
  readonly sel: boolean;
  readonly hint: boolean;
  readonly lost: boolean;
  readonly label: string;
  /** Level 1: a small arrow showing the way to this square from Bobo. */
  readonly cue: Dir | null;
}

export interface PetalView {
  readonly dir: Dir;
  readonly on: boolean;
  readonly hint: boolean;
  readonly label: string;
}

export interface TrailStep {
  readonly from: Square;
  readonly to: Square;
  readonly dir: Dir;
  readonly slid: boolean;
}

export interface SceneHandlers {
  /** A square pressed (pointer down, or Enter / Space on it). */
  press(sq: Square, by: 'pointer' | 'key'): void;
  /** While dragging from `from`, the pointer reached the square next to it. */
  drag(from: Square, to: Square): void;
  petal(dir: Dir): void;
}

const ANGLE: Readonly<Record<Dir, number>> = { up: 0, right: 90, down: 180, left: -90 };

/** The middle of the bank under the pond, where wet chicks stand in a row. */
const wetSpot = (k: number): [number, number] => [150 + k * 56, BANK_Y];

function restart(node: Element, className: string): void {
  node.classList.remove(className);
  void (node as SVGGraphicsElement).getBoundingClientRect();
  node.classList.add(className);
}

export class Scene {
  readonly svg = svgEl('svg', { class: 'scene', viewBox: VIEWBOX.wide, preserveAspectRatio: 'xMidYMax meet', role: 'group' });
  private readonly pond = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly props = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly gullHost = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly gullBird = svgEl('g');
  private readonly trail = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly fan = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly chickLayer = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly signLayer = svgEl('g', { class: 'no-hit layer-signs', 'aria-hidden': 'true' });
  private readonly fx = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly feedback = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly taps = svgEl('g', { class: 'taps' });
  private readonly petals = svgEl('g', { class: 'petals' });
  private readonly pointer = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly confettiLayer = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });

  private level: Level | null = null;
  private g: Geometry | null = null;
  private tiles = new Map<string, SVGGElement>();
  private chickNodes = new Map<number, { outer: SVGGElement; nudge: SVGGElement; act: SVGGElement; look: string }>();
  private signKeys = '';
  private petalKey = '';
  private dragFrom: Square | null = null;
  /** How big a petal must be, in scene units, to be a comfortable tap target on screen. */
  private petalR = 18;

  constructor(private readonly on: SceneHandlers) {
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const back = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
    setSvg(back, backdrop);
    const flakes = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
    setSvg(flakes, snowfall());
    this.gullHost.append(this.gullBird);
    this.svg.append(
      defs,
      back,
      this.pond,
      this.trail,
      this.props,
      this.gullHost,
      this.fan,
      this.chickLayer,
      this.signLayer,
      this.fx,
      this.feedback,
      this.taps,
      this.petals,
      this.pointer,
      this.confettiLayer,
      flakes,
    );
    this.wire();
  }

  // ------------------------------------------------------------------ the level

  setLevel(level: Level): void {
    this.level = level;
    const g = geometry(level);
    this.g = g;
    setSvg(this.pond, pondArt(level));
    setSvg(this.props, propsArt(level));
    this.chickLayer.replaceChildren();
    this.chickNodes.clear();
    this.signLayer.replaceChildren();
    this.signKeys = '';
    for (const layer of [this.trail, this.fan, this.fx, this.feedback, this.petals, this.pointer, this.confettiLayer]) layer.replaceChildren();
    this.petalKey = '';
    // The tap targets: one per square, made once, so focus survives every redraw.
    this.taps.replaceChildren();
    this.tiles.clear();
    for (let r = 0; r < level.pond.rows; r += 1) {
      for (let c = 0; c < level.pond.cols; c += 1) {
        const [x, y] = corner(g, [c, r]);
        const node = svgEl('g', { class: 'tt', 'data-c': c, 'data-r': r });
        node.append(
          svgEl('rect', { class: 'hit', x: q(x), y: q(y), width: q(g.tw), height: q(g.th) }),
          svgEl('rect', { class: 'ring', x: q(x + 6), y: q(y + 6), width: q(g.tw - 12), height: q(g.th - 12), rx: 12 }),
          svgEl('g', { class: 'cue' }),
        );
        this.taps.append(node);
        this.tiles.set(key([c, r]), node);
      }
    }
    // The seagull only watches the signpost levels.
    if (level.kind === 'signposts') {
      this.gullHost.setAttribute('transform', `translate(${GULL_POST[0]},${GULL_POST[1]})`);
      setSvg(this.gullHost, gullPostArt());
      this.gullHost.append(this.gullBird);
      setSvg(this.gullBird, gull(false));
    } else {
      this.gullHost.replaceChildren();
    }
  }

  setMode(mode: ViewMode): void {
    this.svg.setAttribute('viewBox', VIEWBOX[mode]);
  }

  setTitle(text: string): void {
    this.svg.setAttribute('aria-label', text);
  }

  /** Screen pixels per scene unit, once laid out. */
  scale(): number | null {
    const ctm = this.svg.getScreenCTM();
    return ctm ? ctm.a : null;
  }

  /** Where scene x lands on screen. */
  screenX(x: number): number | null {
    const ctm = this.svg.getScreenCTM();
    return ctm ? ctm.a * x + ctm.e : null;
  }

  /** Makes the arrow buttons at least 22 px in radius on screen. */
  fitPetals(): void {
    const s = this.scale();
    if (!s || !this.g) return;
    const want = Math.max(18 * Math.min(1.2, this.g.scale), 22 / s);
    this.petalR = Math.min(want, this.g.th * 0.48);
    this.petalKey = '';
  }

  // ------------------------------------------------------------------ the tap targets

  updateTiles(views: readonly TileView[]): void {
    const g = this.g;
    if (!g) return;
    for (const view of views) {
      const node = this.tiles.get(key(view.sq));
      if (!node) continue;
      node.classList.toggle('tap', view.tap);
      node.classList.toggle('sel', view.sel);
      node.classList.toggle('hintme', view.hint);
      node.classList.toggle('lostme', view.lost);
      node.setAttribute('aria-label', view.label);
      if (view.tap) {
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'button');
      } else {
        node.removeAttribute('tabindex');
        node.removeAttribute('role');
      }
      if (view.sel) node.setAttribute('aria-pressed', 'true');
      else node.removeAttribute('aria-pressed');
      const cue = node.querySelector('.cue');
      if (cue) {
        const want = view.cue ?? '';
        if (cue.getAttribute('data-dir') !== want) {
          cue.setAttribute('data-dir', want);
          if (view.cue) {
            const [cx, cy] = centre(g, view.sq);
            setSvg(cue, glyph(view.cue, cx, cy - g.th * 0.26, 22, '#fff', ` stroke="${INK}" stroke-width=".9" opacity=".85"`));
          } else cue.replaceChildren();
        }
      }
    }
  }

  tileElement(sq: Square): SVGGElement | null {
    return this.tiles.get(key(sq)) ?? null;
  }

  focusTile(sq: Square): void {
    (this.tileElement(sq) as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  /** The arrow buttons around a picked square: one for each way a signpost can point. */
  drawPetals(sq: Square | null, views: readonly PetalView[]): void {
    const g = this.g;
    const stamp = sq ? `${key(sq)}|${this.petalR}|${views.map((v) => `${v.dir}${v.on ? 1 : 0}${v.hint ? 1 : 0}${v.label}`).join(',')}` : '';
    if (stamp === this.petalKey) return;
    this.petalKey = stamp;
    const focused = (document.activeElement as Element | null)?.closest?.('.petal')?.getAttribute('data-dir') ?? null;
    this.petals.replaceChildren();
    if (!g || !sq) return;
    const [cx, cy] = centre(g, sq);
    const r = this.petalR;
    for (const view of views) {
      const v = STEP[view.dir];
      // At the square's edge; pushed just outside it when the buttons are big next to the square.
      const half = v[0] ? g.tw / 2 : g.th / 2;
      const out = Math.max(0, r - (v[0] ? g.tw : g.th) * 0.22);
      const x = cx + v[0] * (half + out * 0.6);
      const y = cy + v[1] * (half + out * 0.6);
      const node = svgEl('g', {
        class: `petal${view.hint ? ' hintme' : ''}`,
        'data-dir': view.dir,
        tabindex: 0,
        role: 'button',
        'aria-pressed': String(view.on),
        'aria-label': view.label,
        transform: `translate(${q(x)},${q(y)})`,
      });
      setSvg(
        node,
        `<g class="pin"><circle class="disc" r="${q(r)}" fill="${view.on ? '#FF8F3F' : '#fff'}" stroke="${view.hint ? '#FFD24A' : view.on ? '#fff' : '#D9651C'}" stroke-width="3"/>${glyph(view.dir, 0, 0, r * 1.05, view.on ? '#fff' : '#FF8F3F')}</g>`,
      );
      this.petals.append(node);
    }
    if (focused) (this.petals.querySelector(`.petal[data-dir="${focused}"]`) as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  focusPetal(dir?: Dir): void {
    const node = dir ? this.petals.querySelector(`.petal[data-dir="${dir}"]`) : this.petals.querySelector('.petal');
    (node as unknown as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  /** Level 1's hint: a bouncing pointer over a square. */
  drawPointer(sq: Square | null): void {
    const g = this.g;
    if (!g || !sq) {
      this.pointer.replaceChildren();
      return;
    }
    const [cx, cy] = centre(g, sq);
    setSvg(
      this.pointer,
      `<g transform="translate(${q(cx)},${q(cy - g.th / 2 - 6)})"><g class="pbounce">${glyph('down', 0, -14, 34, '#FFD24A', ` stroke="${INK}" stroke-width="1.4"`)}</g></g>`,
    );
  }

  // ------------------------------------------------------------------ signposts and the fan

  /** Draws every signpost; `pop` is the key of one just put up, `duck` one just taken down. */
  drawSigns(signs: ReadonlyMap<string, Dir>, picked: Square | null, pop: string | null = null, duck: { sq: Square; dir: Dir } | null = null): void {
    const g = this.g;
    if (!g) return;
    const stamp = `${[...signs].map(([k, d]) => `${k}${d}`).join(';')}|${picked ? key(picked) : ''}|${pop ?? ''}|${duck ? key(duck.sq) : ''}`;
    if (stamp === this.signKeys) return;
    this.signKeys = stamp;
    let s = '';
    const one = (sq: Square, dir: Dir, cls: string) => {
      const [cx, cy] = centre(g, sq);
      const v = STEP[dir];
      const k = g.scale;
      // A faint chevron across the square shows the route at a glance.
      const a = [cx + v[0] * g.tw * 0.1, cy + v[1] * g.th * 0.1];
      const b = [cx + v[0] * g.tw * 0.46, cy + v[1] * g.th * 0.46];
      if (!cls.includes('signduck')) s += `<path d="M${q(a[0])},${q(a[1])}L${q(b[0])},${q(b[1])}" stroke="#FF8F3F" stroke-width="${q(10 * k)}" stroke-linecap="round" opacity=".28"/>`;
      s += `<g transform="translate(${q(cx - 32 * k)},${q(cy + 12 * k)}) scale(${q(0.82 * k * 100) / 100})"><g class="${cls}">${signpost(dir, same(sq, picked))}</g></g>`;
    };
    for (const [k, dir] of signs) {
      const [c, r] = k.split(',').map(Number);
      one([c, r], dir, k === pop ? 'signpop' : '');
    }
    if (duck && !signs.has(key(duck.sq))) one(duck.sq, duck.dir, 'signduck');
    setSvg(this.signLayer, s);
  }

  /** The fan: where a chick on `sq` going `dir` could end up, with each outcome's chance. */
  drawFan(sq: Square | null, dir: Dir | null): void {
    const g = this.g;
    const level = this.level;
    if (!g || !level || !sq || !dir) {
      this.fan.replaceChildren();
      return;
    }
    const vec = (d: Dir, k: number): [number, number] => [STEP[d][0] * g.tw * k, STEP[d][1] * g.th * k];
    const add = (...ps: (readonly [number, number])[]): [number, number] => [q(ps.reduce((s, p) => s + p[0], 0)), q(ps.reduce((s, p) => s + p[1], 0))];
    const pt = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
    const chip = (x: number, y: number, text: string, col: string) =>
      `<g transform="translate(${q(x)},${q(y)})"><g class="fanchip"><rect x="-27" y="-14" width="54" height="28" rx="14" fill="${col}" stroke="#fff" stroke-width="2.5"/><text y="6" text-anchor="middle" font-size="16" fill="#fff">${text}</text></g></g>`;
    const S = add(centre(g, sq), [0, 4]);
    let glow = '';
    let lines = '';
    let top = '';
    for (const o of outcomes(level.pond, level.ice, sq, dir)) {
      const tone = toneOf(o);
      const col = TONE[tone];
      const text = `${o.tenths}/10`;
      if (o.kind !== 'bump') {
        const [x, y] = corner(g, o.to);
        const E = add(centre(g, o.to), [0, 4]);
        glow += `<rect x="${q(x + 6)}" y="${q(y + 6)}" width="${q(g.tw - 12)}" height="${q(g.th - 12)}" rx="11" fill="${col}" opacity=".22"/>`;
        if (o.kind === 'water') {
          const [wx, wy] = centre(g, o.to);
          glow += `<ellipse class="dangerring" cx="${q(wx)}" cy="${q(wy + 4)}" rx="${q(g.tw * 0.46)}" ry="${q(g.th * 0.4)}" fill="none" stroke="#EC5A43" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 12"/>`;
        }
        const C = o.aimed ? add(E, vec(dir, 0.2)) : add(E, vec(o.dir, 0.18));
        let d: string;
        if (o.aimed) d = `M${pt(add(S, vec(dir, 0.22)))}L${pt(add(E, vec(dir, -0.12)))}`;
        else {
          const P0 = add(S, vec(o.dir, 0.1), vec(dir, 0.08));
          const P1 = add(S, vec(dir, 0.42), vec(o.dir, 0.1));
          const P2 = add(S, vec(o.dir, 0.5), vec(dir, 0.24));
          const P3 = add(S, vec(o.dir, 0.78), vec(dir, 0.08));
          d = `M${pt(P0)}C${pt(P1)} ${pt(P2)} ${pt(P3)}`;
        }
        const marker = tone === 'water' ? 'ah-r' : tone === 'fish' ? 'ah-y' : tone === 'side' ? 'ah-b' : 'ah-o';
        lines += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${o.aimed ? 19 : 14}" stroke-linecap="round" opacity=".9"/>`;
        lines += `<path class="fanpath" d="${d}" fill="none" stroke="${col}" stroke-width="${o.aimed ? 11 : 7}" stroke-linecap="round" marker-end="url(#${marker})"/>`;
        top += chip(C[0], C[1], text, col);
        if (o.kind === 'water') top += dropBadge(C[0] + 34, C[1] - 12);
      } else {
        const B0 = add(S, vec(o.dir, 0.1), vec(dir, 0.08));
        const B1 = add(S, vec(dir, 0.3), vec(o.dir, 0.12));
        const B2 = add(S, vec(o.dir, 0.3), vec(dir, 0.16));
        const B3 = add(S, vec(o.dir, 0.4), vec(dir, 0.08));
        const bp = add(S, vec(o.dir, 0.48), vec(dir, 0.08));
        const cp = add(bp, [STEP[o.dir][0] * 34, STEP[o.dir][1] * 26]);
        const d = `M${pt(B0)}C${pt(B1)} ${pt(B2)} ${pt(B3)}`;
        lines += `<path d="${d}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/><path d="${d}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 8"/>`;
        top += burst(bp[0], bp[1], 1.1) + chip(cp[0], cp[1], text, col);
      }
    }
    setSvg(this.fan, glow + lines + top);
  }

  // ------------------------------------------------------------------ level 1's trail

  drawTrail(steps: readonly TrailStep[]): void {
    const g = this.g;
    if (!g) return;
    let s = '';
    for (const m of steps) {
      const A = centre(g, m.from);
      const B = centre(g, m.to);
      const v = STEP[m.dir];
      const perp = [-v[1], v[0]];
      const foot = g.th * 0.3;
      if (!m.slid) {
        // Footprints: three toes each, left and right.
        for (let i = 1; i <= 3; i += 1) {
          const f = i / 4;
          const side = (i % 2 ? 1 : -1) * 7;
          const x = A[0] + (B[0] - A[0]) * f + perp[0] * side;
          const y = A[1] + foot + (B[1] - A[1]) * f + perp[1] * side;
          s += `<g transform="translate(${q(x)},${q(y)}) rotate(${ANGLE[m.dir]})"><path d="M0,5V-1M0,-1-3.6,-5.6M0,-1V-6.8M0,-1 3.6,-5.6" stroke="#8DBCD6" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
        }
      } else {
        // Skid marks, and a puff of snow where the slide stopped.
        for (const o of [-6, 6]) {
          const a = [A[0] + perp[0] * o + v[0] * g.tw * 0.18, A[1] + foot + perp[1] * o + v[1] * g.th * 0.18];
          const b = [B[0] + perp[0] * o - v[0] * g.tw * 0.18, B[1] + foot + perp[1] * o - v[1] * g.th * 0.18];
          s += `<path d="M${q(a[0])},${q(a[1])}L${q(b[0])},${q(b[1])}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
        }
        const e = [B[0] - v[0] * g.tw * 0.12, B[1] + foot - v[1] * g.th * 0.12];
        s += `<circle cx="${q(e[0])}" cy="${q(e[1])}" r="7" fill="#fff"/><circle cx="${q(e[0] + perp[0] * 12)}" cy="${q(e[1] + perp[1] * 12)}" r="4.5" fill="#fff"/>`;
      }
    }
    setSvg(this.trail, s);
  }

  // ------------------------------------------------------------------ the chicks

  /** Where each chick stands: up to ten share a square, in rows of five. */
  private spotOf(view: ChickView, all: readonly ChickView[], solo: boolean): [number, number] {
    const g = this.g as Geometry;
    if (view.spot) return [view.spot[0], view.spot[1]];
    if (view.place === 'wet') {
      const k = all.filter((c) => c.place === 'wet' && c.id < view.id).length;
      return wetSpot(k);
    }
    const [cx, cy] = centre(g, view.at);
    if (solo) {
      if (view.place === 'splash') return [cx, cy + g.th * 0.12];
      if (view.place === 'home') return [cx - g.tw * 0.16, cy + g.th * 0.3];
      return [cx, cy + g.th * 0.3];
    }
    const here = all.filter((c) => c.place === view.place && same(c.at, view.at));
    const j = here.indexOf(view);
    const k = g.scale;
    if (view.place === 'splash') return [cx + ((j % 3) - 1) * 30 * k, cy + 14 * k];
    if (view.place === 'home') return [cx - 22 * k + ((j % 4) - 1.5) * 15 * k, cy - 2 * k + Math.floor(j / 4) * 18 * k];
    const rows = Math.ceil(here.length / 5);
    const inRow = Math.min(5, here.length - Math.floor(j / 5) * 5);
    return [cx + ((j % 5) - (inRow - 1) / 2) * 19 * k, cy + 10 * k + Math.floor(j / 5) * 24 * k - (rows - 1) * 10 * k];
  }

  /** Puts the chicks where the views say, moving them there, and replays what each just did. */
  drawChicks(views: readonly ChickView[], opts: { solo?: boolean; tick?: number } = {}): void {
    const g = this.g;
    if (!g) return;
    const solo = Boolean(opts.solo);
    const spots = new Map<number, [number, number]>();
    for (const view of views) spots.set(view.id, this.spotOf(view, views, solo));
    for (const view of views) {
      let node = this.chickNodes.get(view.id);
      if (!node) {
        const outer = svgEl('g', { class: 'chick snap', style: `--blink:${-(view.id * 0.47).toFixed(2)}s` });
        const nudge = svgEl('g');
        const act = svgEl('g');
        nudge.append(act);
        outer.append(nudge);
        this.chickLayer.append(outer);
        node = { outer, nudge, act, look: '' };
        this.chickNodes.set(view.id, node);
      }
      let pose: Pose = 'stand';
      let face: Face = '';
      if (view.place === 'home') {
        pose = 'cheer';
        face = 'happy';
      } else if (view.place === 'splash') {
        pose = 'swim';
        face = 'oops';
      } else if (view.place === 'wet') face = 'oops';
      else if (view.act === 'slide') pose = 'slide';
      else if (view.act === 'bump') face = 'dizzy';
      const scale = solo ? (view.place === 'home' ? 0.56 : 0.62) : (view.place === 'home' ? 0.3 : 0.34) * g.scale;
      const mirror = pose === 'slide' && view.dir === 'right';
      const look = `${pose}|${face}|${scale}|${mirror}|${view.place}|${view.act === 'bump'}`;
      if (look !== node.look) {
        node.look = look;
        let art = chickArt(face, pose, view.id);
        if (pose === 'swim') art = `<g clip-path="url(#cpSwim)">${art}</g>`;
        if (view.place === 'wet')
          art =
            `<g class="shiver">${art}</g>` +
            `<circle class="drip" style="--dx:-8px" cx="-20" cy="-60" r="4" fill="#9BD3EE"/><circle class="drip" style="--dx:8px;animation-delay:-.5s" cx="20" cy="-56" r="4" fill="#9BD3EE"/>`;
        if (view.act === 'bump') art += dizzyStars();
        setSvg(node.act, `<g transform="scale(${mirror ? -scale : scale},${scale})">${art}</g>`);
      }
      const [x, y] = spots.get(view.id) as [number, number];
      const outer = node.outer;
      outer.classList.toggle('slid', view.act === 'slide');
      outer.classList.toggle('gone', view.place === 'tired');
      const snap = Boolean(view.snap) || motion.calm;
      if (snap) outer.classList.add('snap');
      outer.style.transitionDelay = !snap && opts.tick && view.act ? `${Math.round(Math.random() * Math.min(90, opts.tick * 0.15))}ms` : '';
      outer.style.transform = `translate(${q(x)}px,${q(y)}px)`;
      if (snap) {
        void outer.getBoundingClientRect();
        outer.classList.remove('snap');
      }
      if (!motion.calm) {
        if (view.act === 'walk') restart(node.act, 'waddle');
        else if (view.act === 'hop') restart(node.act, 'hop');
        else node.act.classList.remove('waddle', 'hop');
        if (view.act === 'bump' && view.dir) {
          node.nudge.style.setProperty('--nx', `${STEP[view.dir][0] * 16 * (solo ? 1.6 : g.scale)}px`);
          node.nudge.style.setProperty('--ny', `${STEP[view.dir][1] * 12 * (solo ? 1.6 : g.scale)}px`);
          restart(node.nudge, 'nudge');
        } else node.nudge.classList.remove('nudge');
      }
    }
    for (const [id, node] of this.chickNodes) {
      if (!views.some((v) => v.id === id)) {
        node.outer.remove();
        this.chickNodes.delete(id);
      }
    }
    // SVG has no z-index: chicks lower on the screen are drawn last, over the ones behind them.
    [...views]
      .sort((a, b) => (spots.get(a.id) as [number, number])[1] - (spots.get(b.id) as [number, number])[1])
      .forEach((view) => this.chickLayer.append((this.chickNodes.get(view.id) as { outer: SVGGElement }).outer));
  }

  // ------------------------------------------------------------------ effects

  /** Splashes this tick: rings in the water and the seal popping up with its fish. */
  splashes(squares: readonly Square[]): void {
    const g = this.g;
    if (!g) return;
    let s = '';
    const seen = new Set<string>();
    for (const sq of squares) {
      if (seen.has(key(sq))) continue;
      seen.add(key(sq));
      const [cx, cy] = centre(g, sq);
      s += `<g transform="translate(${q(cx)},${q(cy + 18)})"><path class="jump" d="M-16,0C-14,-26 -6,-34 0,-40C6,-34 14,-26 16,0Z" fill="#BFE3F5" opacity=".9"/><ellipse class="ring2" rx="40" ry="12" fill="none" stroke="#fff" stroke-width="3"/><ellipse class="ring2" style="animation-delay:-.8s" rx="40" ry="12" fill="none" stroke="#fff" stroke-width="3"/></g>`;
      if (this.level?.kind === 'signposts') s += `<g transform="translate(${q(cx + 38)},${q(cy + 30)})"><g class="sealpop">${seal(true)}</g></g>`;
    }
    setSvg(this.fx, s);
  }

  /** Level 1's splash: a dashed coral ring round the water and a "!". */
  splashMark(sq: Square | null): void {
    const g = this.g;
    if (!g || !sq) {
      this.fx.replaceChildren();
      return;
    }
    const [cx, cy] = centre(g, sq);
    setSvg(
      this.fx,
      `<g transform="translate(${q(cx)},${q(cy + 6)})"><ellipse class="ring2" rx="44" ry="14" fill="none" stroke="#fff" stroke-width="3"/>` +
        `<ellipse class="dangerring" rx="${q(g.tw * 0.44)}" ry="${q(g.th * 0.42)}" fill="none" stroke="#EC5A43" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 9"/>` +
        `<g transform="translate(${q(g.tw * 0.34)},${q(-g.th * 0.42)})"><circle r="15" fill="#EC5A43" stroke="#fff" stroke-width="3"/><text y="7" text-anchor="middle" font-size="22" fill="#fff">!</text></g></g>`,
    );
  }

  clearFx(): void {
    this.fx.replaceChildren();
  }

  /** The seagull flaps up and back with a fish. */
  gullGrab(): void {
    if (this.level?.kind !== 'signposts') return;
    setSvg(this.gullBird, gull(true));
    if (!motion.calm) restart(this.gullBird, 'gullfly');
    window.setTimeout(() => {
      this.gullBird.classList.remove('gullfly');
      setSvg(this.gullBird, gull(false));
    }, 900);
  }

  setConfetti(on: boolean): void {
    if (on && !motion.calm) setSvg(this.confettiLayer, confetti());
    else this.confettiLayer.replaceChildren();
  }

  /** A small shake (a rock, the water, the fish) or a wiggle (too far) on a square. */
  flash(sq: Square, kind: 'shake' | 'wiggle'): void {
    const g = this.g;
    if (!g) return;
    const [x, y] = corner(g, sq);
    const node = svgEl('g');
    node.append(svgEl('rect', { x: q(x + 6), y: q(y + 6), width: q(g.tw - 12), height: q(g.th - 12), rx: 12, fill: '#fff', opacity: 0.35, stroke: '#fff', 'stroke-width': 4 }));
    this.feedback.append(node);
    if (!motion.calm) node.classList.add(kind);
    window.setTimeout(() => node.remove(), 420);
  }

  /** The scene x where the side column may start (just past the snowy bank). */
  static readonly BANK_RIGHT = 790;

  /** Where Bobo climbs out, by the igloo. */
  iglooSpot(): [number, number] {
    const g = this.g as Geometry;
    const [, sy] = centre(g, (this.level as Level).pond.start);
    return [72, sy + g.th * 0.36];
  }

  // ------------------------------------------------------------------ input

  private tileAt(x: number, y: number): Square | null {
    const hit = document.elementFromPoint(x, y);
    const node = hit?.closest?.('.taps .tt');
    if (!node || !this.svg.contains(node)) return null;
    return [Number(node.getAttribute('data-c')), Number(node.getAttribute('data-r'))];
  }

  private wire(): void {
    this.svg.addEventListener('pointerdown', (event) => {
      if ((event.target as Element).closest('.petal')) return;
      const sq = this.tileAt(event.clientX, event.clientY);
      if (!sq) return;
      this.dragFrom = sq;
      this.on.press(sq, 'pointer');
    });
    this.svg.addEventListener('pointermove', (event) => {
      if (!this.dragFrom) return;
      const sq = this.tileAt(event.clientX, event.clientY);
      if (!sq || same(sq, this.dragFrom)) return;
      const from = this.dragFrom;
      const next = Math.abs(sq[0] - from[0]) + Math.abs(sq[1] - from[1]) === 1;
      if (!next) {
        this.dragFrom = null;
        return;
      }
      this.dragFrom = sq;
      this.on.drag(from, sq);
    });
    const stop = () => (this.dragFrom = null);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    this.petals.addEventListener('click', (event) => {
      const node = (event.target as Element).closest('.petal');
      if (node) this.on.petal(node.getAttribute('data-dir') as Dir);
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target as Element;
      const petal = target.closest?.('.petal');
      if (petal) {
        event.preventDefault();
        event.stopPropagation();
        this.on.petal(petal.getAttribute('data-dir') as Dir);
        return;
      }
      const tile = target.closest?.('.taps .tt');
      if (tile) {
        event.preventDefault();
        event.stopPropagation();
        this.on.press([Number(tile.getAttribute('data-c')), Number(tile.getAttribute('data-r'))], 'key');
      }
    });
  }

  /** Stops a drag (when the game changes mode under the finger). */
  endDrag(): void {
    this.dragFrom = null;
  }

  /** Whether a drag is under way. */
  get dragging(): boolean {
    return this.dragFrom !== null;
  }
}
