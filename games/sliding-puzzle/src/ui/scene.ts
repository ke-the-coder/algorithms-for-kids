/**
 * The meadow, drawn in SVG: the frame on its easel feet, the friends in
 * their squares, Owl and the camera on the left, the photo to take on the
 * right, and the effects on top (the ±1 pills, sparkles, the flash and
 * confetti).
 *
 * The scene is drawn in a 1200 × 590 space (narrower in portrait), scaled to
 * fit and anchored to the bottom. Each friend is one persistent group moved
 * with a CSS transform transition, so slides animate. The scene knows where
 * things go; it never decides what is allowed. That is the game's job, with
 * the rules in logic/.
 */
import { motion } from '@shared/motion';
import { COLOURS, cameraArt, owlBody, portrait, q, type Look, type Mood, type OwlBodyMood } from '../art/characters';
import { badgeArt, backdrop, chevronArt, confetti, easelArt, frameArt, hintArrowArt, meadow, pillArt, sceneDefs, sparklesArt } from '../art/scenery';
import { squares, type Level } from '../logic/levels';
import type { Board, Dir } from '../logic/rules';
import { LAYOUTS, allCells, cellXY, frameFor, type Frame, type Mode } from './layout';
import { setSvg, svgEl } from './svg';

export interface SceneState {
  readonly board: Board;
  /** By friend number (index 0 unused). */
  readonly moods: readonly Mood[];
  readonly looks: readonly Look[];
  readonly steps: readonly number[];
  /** Badges and arrows show (they go when Owl hops in). */
  readonly badges: boolean;
  /** The friends who can slide now, and which way. */
  readonly movable: ReadonlyMap<number, Dir>;
  /** Each friend's label, by friend number. */
  readonly labels: readonly string[];
  readonly gapLabel: string;
  readonly owlIn: boolean;
  readonly owlMood: OwlBodyMood;
  readonly flash: boolean;
  /** The second ask: the friend's ring pulses yellow and an arrow shows the slide in the empty spot. */
  readonly hint: { readonly friend: number; readonly dir: Dir } | null;
  readonly confetti: boolean;
}

interface TileView {
  readonly group: SVGGElement;
  readonly idle: SVGGElement;
  readonly face: SVGGElement;
  readonly badge: SVGGElement;
  readonly chevron: SVGGElement;
  faceKey: string;
  badgeKey: string;
  chevronKey: string;
}

export class Scene {
  readonly svg = svgEl('svg', { class: 'scene', viewBox: LAYOUTS.wide.viewBox, preserveAspectRatio: 'xMidYMax meet', role: 'img' });
  private readonly title = svgEl('title');
  private readonly defs = svgEl('defs');
  private readonly bg = svgEl('g', { class: 'bg' });
  private readonly easelG = svgEl('g', { class: 'easel' });
  private readonly camG = svgEl('g', { class: 'cam' });
  private readonly owlG = svgEl('g', { class: 'owlbody' });
  private readonly frameG = svgEl('g', { class: 'framewood' });
  private readonly gapG = svgEl('g', { class: 'gap' });
  private readonly tilesG = svgEl('g', { class: 'tiles' });
  private readonly fx = svgEl('g', { class: 'fx' });
  private readonly confettiG = svgEl('g', { class: 'confetti' });
  private level: Level | null = null;
  private mode: Mode = 'wide';
  private frame: Frame | null = null;
  private tiles = new Map<number, TileView>();
  private owlKey = '';
  private easelName = '';
  private state: SceneState | null = null;
  private reorderTimer = 0;

  constructor(private readonly onTap: (friend: number) => void) {
    this.title.id = 'sceneTitle';
    this.svg.setAttribute('aria-labelledby', 'sceneTitle');
    this.svg.append(this.title, this.defs, this.bg, this.easelG, this.camG, this.owlG, this.frameG, this.gapG, this.tilesG, this.fx, this.confettiG);
    this.svg.addEventListener('click', (event) => {
      const tile = (event.target as Element).closest('.tile');
      if (tile && tile.getAttribute('data-k') !== '0') this.onTap(Number(tile.getAttribute('data-k')));
    });
    this.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const tile = (event.target as Element).closest('.tile');
      if (!tile || tile.getAttribute('data-k') === '0') return;
      event.preventDefault();
      this.onTap(Number(tile.getAttribute('data-k')));
    });
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  setLevel(level: Level, easelName: string): void {
    this.level = level;
    this.easelName = easelName;
    // The last state belongs to the old level; the game draws the new one straight after.
    this.state = null;
    window.clearTimeout(this.reorderTimer);
    this.rebuild();
  }

  setMode(mode: Mode): void {
    if (mode === this.mode && this.frame) return;
    this.mode = mode;
    if (this.level) this.rebuild();
  }

  setEaselName(name: string): void {
    this.easelName = name;
    this.drawEasel();
  }

  /** The group for a friend, to focus. */
  friendElement(friend: number): SVGGElement | null {
    return this.tiles.get(friend)?.group ?? null;
  }

  private get layout() {
    return LAYOUTS[this.mode];
  }

  private rebuild(): void {
    const level = this.level;
    if (!level) return;
    const layout = this.layout;
    this.svg.setAttribute('viewBox', layout.viewBox);
    const frame = frameFor(layout, level);
    this.frame = frame;
    setSvg(this.defs, sceneDefs(layout.ground, frame.tile) + backdrop(level));
    setSvg(this.bg, meadow(layout.ground, layout.sun));
    setSvg(this.frameG, frameArt(frame, allCells(frame, level)));
    const c = layout.cam;
    setSvg(this.camG, `<g transform="translate(${c[0]},${c[1]}) scale(${c[2]})">${cameraArt()}</g>`);
    this.owlKey = '';
    this.drawEasel();
    this.buildTiles();
    this.fx.replaceChildren();
    this.confettiG.replaceChildren();
    this.confettiG.dataset.on = '';
    if (this.state) this.update(this.state, true);
  }

  private drawEasel(): void {
    if (!this.level) return;
    const layout = this.layout;
    setSvg(this.easelG, easelArt(this.level, layout.easel, layout.ground, this.easelName));
  }

  private buildTiles(): void {
    const level = this.level!;
    const T = this.frame!.tile;
    const sc = Math.round((T / 120) * 1000) / 1000;
    const n = squares(level);
    this.tiles.clear();
    let markup = '';
    const tile = (k: number) => {
      const spot = k ? k - 1 : n - 1;
      const hc = spot % level.cols;
      const hr = Math.floor(spot / level.cols);
      return (
        `<g class="tile${k ? '' : ' owl'}" data-k="${k}"><g class="tb"><g class="pop">` +
        `<rect x="2" y="5" width="${T}" height="${T}" rx="${q(T * 0.1)}" fill="#1E120C" opacity=".35"/>` +
        `<g clip-path="url(#tclip)"><g transform="scale(${sc}) translate(${-hc * 120},${-hr * 120})"><use href="#bd-${level.id}"/></g>` +
        `<g transform="translate(${q(T / 2)},${q(T / 2 + T * 0.03)}) scale(${sc})"><g class="idle"><g class="pt"></g></g></g></g>` +
        `<rect width="${T}" height="${T}" rx="${q(T * 0.1)}" fill="none" stroke="#fff" stroke-width="3" opacity=".75"/>` +
        '<g class="fp"></g><g class="chev"></g>' +
        `<rect class="ring" x="-6" y="-6" width="${T + 12}" height="${T + 12}" rx="${q(T * 0.13)}"/>` +
        (k ? `<rect class="hit" width="${T}" height="${T}" rx="${q(T * 0.1)}"/>` : '') +
        '</g></g></g>'
      );
    };
    for (let k = 1; k < n; k += 1) markup += tile(k);
    markup += tile(0);
    setSvg(this.tilesG, markup);
    for (const group of Array.from(this.tilesG.children) as SVGGElement[]) {
      const k = Number(group.getAttribute('data-k'));
      this.tiles.set(k, {
        group,
        idle: group.querySelector('.idle') as SVGGElement,
        face: group.querySelector('.pt') as SVGGElement,
        badge: group.querySelector('.fp') as SVGGElement,
        chevron: group.querySelector('.chev') as SVGGElement,
        faceKey: '',
        badgeKey: '',
        chevronKey: '',
      });
    }
    const owlTile = this.tiles.get(0)!;
    setSvg(owlTile.face, portrait('owl', 'cheese'));
    this.place(owlTile.group, n - 1, true);
  }

  private place(group: SVGGElement, square: number, instant: boolean): void {
    const [x, y] = cellXY(this.frame!, this.level!, square);
    group.style.transition = instant || motion.calm ? 'none' : '';
    group.style.transform = `translate(${q(x)}px, ${q(y)}px)`;
  }

  update(state: SceneState, instant = false): void {
    this.state = state;
    const level = this.level;
    const frame = this.frame;
    if (!level || !frame) return;
    const T = frame.tile;
    const n = squares(level);
    let moved = false;
    for (let k = 1; k < n; k += 1) {
      const view = this.tiles.get(k)!;
      const at = state.board.indexOf(k);
      const before = view.group.style.transform;
      this.place(view.group, at, instant);
      if (before !== view.group.style.transform) moved = true;
      const mood = state.moods[k];
      const look = state.looks[k];
      const faceKey = `${mood}:${look ? `${q(look[0])},${q(look[1])}` : ''}`;
      if (view.faceKey !== faceKey) {
        view.faceKey = faceKey;
        setSvg(view.face, portrait(level.friends[k - 1], mood, look));
        view.idle.classList.toggle('cheer', mood === 'cheese');
      }
      const badgeKey = state.badges ? String(state.steps[k]) : '';
      if (view.badgeKey !== badgeKey) {
        view.badgeKey = badgeKey;
        setSvg(view.badge, badgeKey ? badgeArt(T, state.steps[k], COLOURS[level.friends[k - 1]]) : '');
      }
      const dir = state.movable.get(k);
      const chevronKey = state.badges && dir ? dir : '';
      if (view.chevronKey !== chevronKey) {
        view.chevronKey = chevronKey;
        setSvg(view.chevron, chevronKey ? chevronArt(T, chevronKey as Dir) : '');
      }
      const group = view.group;
      group.classList.toggle('mv', Boolean(dir));
      group.classList.toggle('hintme', state.hint?.friend === k);
      group.setAttribute('tabindex', state.labels[k] ? '0' : '-1');
      group.setAttribute('role', 'button');
      group.setAttribute('aria-label', state.labels[k] || '');
      if (!state.labels[k]) group.removeAttribute('tabindex');
    }
    const owlTile = this.tiles.get(0)!;
    owlTile.group.classList.toggle('in', state.owlIn);

    // Owl by the camera; gone (hopped into the photo) once in.
    const ow = this.layout.owl;
    const owlKey = `${state.owlMood}:${this.mode}`;
    if (owlKey !== this.owlKey) {
      this.owlKey = owlKey;
      setSvg(this.owlG, `<g transform="translate(${ow[0]},${ow[1]}) scale(${ow[2]})"><g class="mbob">${owlBody(state.owlMood)}</g></g>`);
    }
    this.owlG.classList.toggle('gone', state.owlIn);
    this.camG.querySelector('.bulb')?.classList.toggle('on', state.flash);

    // The empty spot: a dashed outline, and the hint's arrow.
    const gap = state.board.indexOf(0);
    if (gap >= 0 && !state.owlIn) {
      const [x, y] = cellXY(frame, level, gap);
      let s = `<rect x="${q(x + 7)}" y="${q(y + 7)}" width="${T - 14}" height="${T - 14}" rx="${q(T * 0.08)}" fill="none" stroke="#9C7A63" stroke-width="3.5" stroke-dasharray="10 9"/>`;
      if (state.hint) s += hintArrowArt(x + T / 2, y + T / 2, T, state.hint.dir);
      setSvg(this.gapG, s);
      this.gapG.setAttribute('role', 'img');
      this.gapG.setAttribute('aria-label', state.gapLabel);
    } else {
      this.gapG.replaceChildren();
      this.gapG.removeAttribute('role');
      this.gapG.removeAttribute('aria-label');
    }

    // Confetti, drawn once per win.
    const on = state.confetti ? 'on' : '';
    if (this.confettiG.dataset.on !== on) {
      this.confettiG.dataset.on = on;
      setSvg(this.confettiG, on ? confetti() : '');
    }

    // Tab follows reading order: put the friends' groups in square order once they have stopped moving.
    window.clearTimeout(this.reorderTimer);
    if (moved && !instant && !motion.calm) this.reorderTimer = window.setTimeout(() => this.reorder(), 260);
    else this.reorder();
  }

  private reorder(): void {
    const state = this.state;
    if (!state || !this.level || state.board.length !== squares(this.level)) return;
    const order = state.board.filter((k) => k > 0).map((k) => this.tiles.get(k)?.group);
    if (order.some((g) => !g)) return;
    const current = Array.from(this.tilesG.children).filter((g) => g.getAttribute('data-k') !== '0');
    if (order.every((g, i) => current[i] === g)) return;
    const focused = document.activeElement;
    const owlGroup = this.tiles.get(0)!.group;
    for (const group of order) this.tilesG.insertBefore(group!, owlGroup);
    if (focused instanceof SVGElement && this.tilesG.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
  }

  /** The ±1 pill floats up from the friend who slid; sparkles if they got home. */
  floatPill(square: number, change: 1 | -1, home: boolean): void {
    if (motion.calm || !this.frame || !this.level) return;
    const [x, y] = cellXY(this.frame, this.level, square);
    const T = this.frame.tile;
    const g = svgEl('g', { transform: `translate(${q(x + T / 2)},${q(y + T * 0.18)})` });
    setSvg(g, pillArt(change) + (home ? sparklesArt(T) : ''));
    this.fx.append(g);
    window.setTimeout(() => g.remove(), 1300);
  }

  /** The camera's flash over the whole scene. */
  flash(): void {
    if (motion.calm) return;
    const g = svgEl('g');
    setSvg(g, '<rect class="flash" x="-1500" y="-2000" width="4200" height="4200" fill="#FFFDF2"/>');
    this.fx.append(g);
    window.setTimeout(() => g.remove(), 1000);
  }

  /** A friend shakes: a tap that can't slide. */
  nope(friend: number): void {
    const group = this.tiles.get(friend)?.group;
    if (!group || motion.calm) return;
    group.classList.remove('nope');
    void group.getBoundingClientRect();
    group.classList.add('nope');
    window.setTimeout(() => group.classList.remove('nope'), 450);
  }
}
