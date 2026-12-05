/**
 * The scene: the room above the floor and the wiring board under it, in a
 * 1200 × 590 space. Layers, bottom to top: the room behind Mimi, Mimi, the
 * room in front of her, the darkness, the lamps' light, the lamps, the board
 * and its wires, the switches, Mimi's bubble, the spots and pieces, the tap
 * targets, and effects.
 *
 * Everything is drawn once per level and then changed in place (classes on
 * the scene and on each wire, switch and spot), so the stylesheet can move
 * things: a knob sliding, power spreading up the board, a door swinging.
 */
import { animate, done, motion, wait } from '@shared/motion';
import { mimiArt, peanutArt, teddyArt, type Face, type Pose } from '../art/characters';
import { badgeArt, bubbleArt, confetti, liveCable, pieceArt, switchArt } from '../art/parts';
import { darkness, mimiSpot, roomArt } from '../art/rooms';
import { getLang } from '@shared/i18n';
import { cap, pieceLabel, pieceName, say, spotName, stateWord, switchName } from '../i18n';
import { runsOf } from '../logic/geometry';
import { fits } from '../logic/rules';
import type { Power } from '../logic/rules';
import type { Board, Level, Piece, Spot, Way } from '../logic/types';
import { setSvg, svgEl } from './svg';

export type ViewMode = 'wide' | 'portrait' | 'short';

export interface MimiView {
  readonly place: string;
  readonly face: Face;
  readonly pose: Pose;
  readonly held: 'peanut' | 'teddy' | null;
  readonly bubble: { readonly kind: 'bright' | 'dark' | 'num'; readonly text?: string } | null;
  readonly sleep: boolean;
}

export interface SceneView {
  readonly board: Board;
  readonly switches: Way;
  readonly power: Power;
  readonly pick: Piece | null;
  /** The spot the second hint points at. */
  readonly fix: string | null;
  readonly mimi: MimiView;
  readonly end: boolean;
  readonly yawn: boolean;
  readonly inBed: boolean;
}

/** How long power takes to climb one step of the board. */
export const POWER_STEP = 150;

interface SpotNode {
  readonly spot: Spot;
  readonly g: SVGGElement;
  readonly pc: SVGGElement;
  readonly hit: SVGGElement;
  shown: string;
}

const UNDER =
  (() => {
    let u = '<rect x="-1400" y="254" width="4000" height="1600" fill="#6E4A30"/>';
    for (let x = -40; x < 1300; x += 150) u += `<rect x="${x}" y="254" width="26" height="1000" fill="#5E3E27"/>`;
    u += '<rect x="22" y="262" width="770" height="322" rx="18" fill="url(#pBoard)" stroke="#C9A57A" stroke-width="4"/>';
    u += '<rect x="22" y="262" width="770" height="322" rx="18" fill="none" stroke="#fff" stroke-width="2" opacity=".55" transform="translate(0,3)"/>';
    for (const [x, y] of [
      [38, 278],
      [776, 278],
      [38, 568],
      [776, 568],
    ])
      u += `<circle cx="${x}" cy="${y}" r="5" fill="#D9C39A" stroke="#B0956A" stroke-width="1.6"/>`;
    return u;
  })();

function heldArt(held: MimiView['held']): string {
  if (held === 'peanut') return `<g transform="translate(4,-42) scale(.62)">${peanutArt('awake')}</g>`;
  if (held === 'teddy') return `<g transform="translate(0,-44) scale(.95)">${teddyArt()}</g>`;
  return '';
}

export class Scene {
  readonly svg = svgEl('svg', { class: 'scene', viewBox: '0 0 1200 590', preserveAspectRatio: 'xMidYMax meet', role: 'group' });
  private readonly defs = svgEl('defs');
  private readonly back = svgEl('g', { class: 'room-back' });
  private readonly mimiClip = svgEl('g', { class: 'mimi-clip' });
  private readonly mimiPos = svgEl('g', { class: 'mimi-pos' });
  private readonly mimiHop = svgEl('g', { class: 'mimi-hop' });
  private readonly mimiArt = svgEl('g');
  private readonly front = svgEl('g', { class: 'room-front' });
  private readonly dark = svgEl('rect', { class: 'dark', x: -1400, y: -1800, width: 4000, height: 2054, fill: '#141838' });
  private readonly glow = svgEl('g', { class: 'glow-layer' });
  private readonly lamps = svgEl('g');
  private readonly under = svgEl('g');
  private readonly wires = svgEl('g', { class: 'wires' });
  private readonly switches = svgEl('g');
  private readonly talk = svgEl('g', { class: 'talk' });
  private readonly spotsLayer = svgEl('g');
  private readonly hits = svgEl('g', { class: 'hits' });
  private readonly fx = svgEl('g', { class: 'fx' });

  private level: Level | null = null;
  private mode: ViewMode = 'wide';
  private top = 0;
  private switchNodes: SVGGElement[] = [];
  private switchHits: SVGGElement[] = [];
  private wireNodes: { el: SVGGElement; from: string }[] = [];
  private spotNodes: SpotNode[] = [];
  private mimiKey = '';
  private placeKey = '';
  private clipKey = '';
  private talkKey = '';
  private lang = '';

  constructor(private readonly onHit: (id: string) => void) {
    this.mimiHop.append(this.mimiArt);
    this.mimiPos.append(this.mimiHop);
    this.mimiClip.append(this.mimiPos);
    this.svg.append(this.defs, this.back, this.mimiClip, this.front, this.dark, this.glow, this.lamps, this.under, this.wires, this.switches, this.talk, this.spotsLayer, this.hits, this.fx);
    setSvg(this.under, UNDER);
    this.svg.addEventListener('click', (event) => {
      const hit = (event.target as Element).closest('[data-hit]');
      if (hit) this.onHit(hit.getAttribute('data-hit') ?? '');
    });
    this.svg.addEventListener('keydown', (event) => {
      const hit = (event.target as Element).closest?.('[data-hit]');
      if (hit && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        event.stopPropagation();
        this.onHit(hit.getAttribute('data-hit') ?? '');
      }
    });
  }

  // ------------------------------------------------------------------ building a level

  setLevel(level: Level): void {
    this.level = level;
    const room = roomArt(level);
    setSvg(this.defs, room.defs);
    setSvg(this.back, room.back);
    setSvg(this.front, room.front);
    setSvg(this.glow, room.glow);
    setSvg(this.lamps, room.lamps);
    this.svg.setAttribute('class', `scene room-${level.room}`);
    this.top = Math.min(room.top, ...level.inputs.map((i) => i.y - 71)) - 30;
    this.mimiKey = '';
    this.placeKey = '';
    this.clipKey = '';
    this.talkKey = '';
    this.talk.replaceChildren();
    this.fx.replaceChildren();

    // How far up the board each wire, piece and lamp is, so power can climb it step by step.
    const depth = new Map<string, number>();
    level.inputs.forEach((input) => depth.set(input.id, 0));
    level.spots.forEach((spot) => depth.set(spot.id, 1 + Math.max(...spot.from.map((f) => depth.get(f) ?? 0))));
    const delay = (id: string) => `${(depth.get(id) ?? 0) * POWER_STEP}ms`;
    level.lamps.forEach((lamp, k) => this.svg.style.setProperty(`--lit${k}`, `${((depth.get(lamp.from) ?? 0) + 0.6) * POWER_STEP}ms`));
    this.lamps.querySelectorAll<SVGGElement>('.lamp').forEach((g) => {
      const lamp = level.lamps[Number(g.dataset.lamp ?? 0)];
      if (lamp) g.style.setProperty('--dl', `${((depth.get(lamp.from) ?? 0) + 0.6) * POWER_STEP}ms`);
    });

    // The wires: a round spot shows its wire passing through it; hops are drawn last, over what they cross.
    this.wireNodes = [];
    const wireGroup = (from: string, path: string) => {
      const g = svgEl('g', { class: 'wire' });
      g.style.setProperty('--dl', delay(from));
      setSvg(g, liveCable(path));
      this.wireNodes.push({ el: g, from });
      return g;
    };
    const plain = level.wires.filter((w) => !w.hop);
    const hops = level.wires.filter((w) => w.hop);
    const nodes: SVGElement[] = [];
    for (const spot of level.spots.filter((s) => s.shape === 'round')) nodes.push(wireGroup(spot.from[0], `M${spot.x},${spot.y + 25}V${spot.y - 25}`));
    for (const wire of [...plain, ...hops]) nodes.push(wireGroup(wire.from, wire.path));
    let extra = '';
    // Where a wire goes through the floor, a little grommet.
    for (const wire of level.wires) {
      for (const run of runsOf(wire.path)) {
        const [x1, y1] = run.from;
        const [x2, y2] = run.to;
        if (x1 === x2 && Math.min(y1, y2) < 254 && Math.max(y1, y2) > 254)
          extra += `<rect x="${x1 - 10}" y="249" width="20" height="10" rx="4" fill="#8E5E38" stroke="#5E3E27" stroke-width="2"/>`;
      }
    }
    // The badges where each input's wire comes in.
    for (const input of level.inputs) extra += `<g transform="translate(${input.x},300)">${badgeArt(input.badge)}</g>`;
    const extras = svgEl('g');
    setSvg(extras, extra);
    const joins = level.joins.map((join) => {
      const c = svgEl('circle', { class: 'join', cx: join.x, cy: join.y, r: 7 });
      c.style.setProperty('--dl', delay(join.from));
      this.wireNodes.push({ el: c as unknown as SVGGElement, from: join.from });
      return c;
    });
    this.wires.replaceChildren(...nodes, ...joins, extras);

    // The switches, each with its badge; the knob slides when the switch has `.on`.
    this.switchNodes = level.inputs.map((input) => {
      const g = svgEl('g', { class: 'switch', transform: `translate(${input.x},${input.y})` });
      setSvg(g, switchArt(input.badge));
      return g;
    });
    this.switches.replaceChildren(...this.switchNodes);

    // The spots.
    this.spotNodes = level.spots.map((spot) => {
      const g = svgEl('g', { class: `spot ${spot.shape}`, transform: `translate(${spot.x},${spot.y})` });
      const round = spot.shape === 'round';
      setSvg(
        g,
        (round
          ? '<circle class="fitring" r="40" fill="none" stroke="#FFD24A" stroke-width="10"/><circle class="fixglow" r="44" fill="#FFE27A"/>' +
            '<circle class="frame" r="27" fill="#fff" fill-opacity=".35" stroke="#A79BC2" stroke-width="3" stroke-dasharray="7 6"/>'
          : '<rect class="fitring" x="-60" y="-48" width="120" height="96" rx="26" fill="none" stroke="#FFD24A" stroke-width="10"/><rect class="fixglow" x="-62" y="-50" width="124" height="100" rx="28" fill="#FFE27A"/>' +
            '<g class="frame"><rect x="-46" y="-36" width="92" height="72" rx="16" fill="#fff" fill-opacity=".8" stroke="#A79BC2" stroke-width="3" stroke-dasharray="9 7"/><text y="13" text-anchor="middle" font-size="36" fill="#A79BC2">?</text></g>') +
          '<g class="shaker"><g class="pc"></g></g>',
      );
      const pc = g.querySelector<SVGGElement>('.pc') as SVGGElement;
      pc.style.setProperty('--dl', delay(spot.id));
      const hit = svgEl('g', { class: 'hit', tabindex: 0, role: 'button', 'data-hit': spot.id });
      setSvg(
        hit,
        round
          ? `<circle cx="${spot.x}" cy="${spot.y}" r="38" fill="transparent"/><circle class="fr" cx="${spot.x}" cy="${spot.y}" r="35"/>`
          : `<rect x="${spot.x - 60}" y="${spot.y - 46}" width="120" height="92" rx="20" fill="transparent"/><rect class="fr" x="${spot.x - 57}" y="${spot.y - 45}" width="114" height="90" rx="22"/>`,
      );
      return { spot, g, pc, hit, shown: '' };
    });
    this.spotsLayer.replaceChildren(...this.spotNodes.map((n) => n.g));

    this.switchHits = level.inputs.map((input, i) => {
      const hit = svgEl('g', { class: 'hit', tabindex: 0, role: 'button', 'data-hit': `sw${i}` });
      setSvg(
        hit,
        `<rect x="${input.x - 50}" y="${input.y - 84}" width="100" height="128" rx="18" fill="transparent"/><rect class="fr" x="${input.x - 36}" y="${input.y - 46}" width="72" height="92" rx="16"/>`,
      );
      return hit;
    });
    this.hits.replaceChildren(...this.switchHits, ...this.spotNodes.map((n) => n.hit));
    this.setMode(this.mode);
  }

  setMode(mode: ViewMode): void {
    this.mode = mode;
    if (mode === 'wide') this.svg.setAttribute('viewBox', '0 0 1200 590');
    else this.svg.setAttribute('viewBox', `14 ${this.top} 786 ${592 - this.top}`);
  }

  setTitle(text: string): void {
    this.svg.setAttribute('aria-label', text);
  }

  /** Where scene x lands on screen. */
  screenX(x: number): number | null {
    const ctm = this.svg.getScreenCTM();
    return ctm ? ctm.a * x + ctm.e : null;
  }

  private toScene(clientX: number, clientY: number): { x: number; y: number } | null {
    const ctm = this.svg.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  focusHit(id: string): void {
    this.hits.querySelector<SVGGElement>(`[data-hit="${id}"]`)?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ keeping it in step

  update(view: SceneView): void {
    const level = this.level;
    if (!level) return;
    const cls = this.svg.classList;
    level.inputs.forEach((_, i) => cls.toggle(`i${i}`, !!view.switches[i]));
    level.lamps.forEach((_, k) => cls.toggle(`lit${k}`, view.power.lamps[k] === true));
    cls.toggle('end', view.end);
    cls.toggle('yawn', view.yawn);
    cls.toggle('inbed', view.inBed);
    this.dark.style.opacity = String(darkness(level, view.switches, view.power.lamps));

    this.switchNodes.forEach((g, i) => g.classList.toggle('on', !!view.switches[i]));
    for (const node of this.wireNodes) node.el.classList.toggle('on', view.power.at[node.from] === true);

    const lang = getLang();
    const langChanged = lang !== this.lang;
    this.lang = lang;
    for (const node of this.spotNodes) {
      const piece = view.board[node.spot.id] ?? null;
      const shown = `${piece ?? ''}|${lang}`;
      if (shown !== node.shown) {
        node.shown = shown;
        setSvg(node.pc, piece ? pieceArt(piece, pieceLabel(piece), lang === 'zh') : '');
      }
      node.g.classList.toggle('filled', !!piece);
      node.pc.classList.toggle('on', !!piece && view.power.at[node.spot.id] === true);
      node.g.classList.toggle('fits', !!view.pick && fits(node.spot, view.pick));
      node.g.classList.toggle('fix', view.fix === node.spot.id);
      const name = cap(spotName(level, node.spot.id));
      node.hit.setAttribute('aria-label', piece ? say('spotHas', { Spot: name, piece: pieceName(piece) }) : say('spotEmpty', { Spot: name }));
    }
    level.inputs.forEach((input, i) =>
      this.switchHits[i]?.setAttribute('aria-label', say('swState', { sw: switchName(input.id), state: stateWord(input.id, !!view.switches[i]).replace(/\|/g, '') })),
    );
    this.drawMimi(view.mimi, langChanged);
  }

  private drawMimi(mimi: MimiView, langChanged: boolean): void {
    const level = this.level;
    if (!level) return;
    const spot = mimiSpot(level, mimi.place);
    const clip = spot.clip ?? '';
    if (clip !== this.clipKey) {
      // Into or out of a window: no walking, she just appears.
      this.clipKey = clip;
      if (clip) this.mimiClip.setAttribute('clip-path', `url(#${clip})`);
      else this.mimiClip.removeAttribute('clip-path');
      this.mimiPos.classList.add('jump');
      this.placeKey = '';
    }
    const placeKey = `${spot.x},${spot.y},${spot.s}`;
    const moved = placeKey !== this.placeKey && this.placeKey !== '';
    if (placeKey !== this.placeKey) {
      this.placeKey = placeKey;
      this.mimiPos.style.transform = `translate(${spot.x}px, ${spot.y}px) scale(${spot.s})`;
    }
    if (this.mimiPos.classList.contains('jump')) window.requestAnimationFrame(() => window.requestAnimationFrame(() => this.mimiPos.classList.remove('jump')));
    const key = `${mimi.face}|${mimi.pose}|${mimi.held ?? ''}`;
    if (key !== this.mimiKey) {
      this.mimiKey = key;
      setSvg(this.mimiArt, mimiArt(mimi.face, mimi.pose, heldArt(mimi.held)));
    }
    this.mimiHop.classList.toggle('cheer', mimi.pose === 'cheer');

    // Her bubble and her Zs ride above the darkness.
    const bubble = mimi.bubble;
    const talkKey = `${placeKey}|${bubble ? `${bubble.kind}${bubble.text ?? ''}` : ''}|${mimi.sleep}`;
    if (talkKey !== this.talkKey || langChanged) {
      this.talkKey = talkKey;
      let s = '';
      if (bubble) {
        const [dx, dy] = spot.bubble;
        s += `<g transform="translate(${spot.x + dx},${spot.y + dy})"><g class="pop${moved ? ' late' : ''}"><g class="bob">${bubbleArt(bubble.kind, bubble.text)}</g></g></g>`;
      }
      if (mimi.sleep)
        s += `<g transform="translate(${spot.x - 30},${spot.y - 90})"><text class="zzz" font-size="20" fill="#fff">z</text><text class="zzz" style="animation-delay:-1.2s" x="10" y="-8" font-size="26" fill="#fff">Z</text></g>`;
      setSvg(this.talk, s);
    }
  }

  // ------------------------------------------------------------------ effects

  /** Mimi's reaction: a happy hop, or an "oops" jump. */
  hop(kind: 'happy' | 'oops'): void {
    if (motion.calm) return;
    const frames =
      kind === 'happy'
        ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-16px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }]
        : [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px) rotate(-4deg)' }, { transform: 'translateY(0) rotate(3deg)' }, { transform: 'translateY(0)' }];
    animate(this.mimiHop, frames, { duration: kind === 'happy' ? 560 : 420, easing: 'ease-out' });
  }

  /** A piece flies from the toolbox to a spot and pops in. */
  flyIn(spotId: string, piece: Piece, from: DOMRect | null): void {
    const node = this.spotNodes.find((n) => n.spot.id === spotId);
    if (!node) return;
    if (motion.calm) return;
    const start = from ? this.toScene(from.left + from.width / 2, from.top + from.height / 2) : null;
    const flight = 260;
    if (start) {
      const ghost = svgEl('g');
      setSvg(ghost, pieceArt(piece, '', false, false));
      this.fx.append(ghost);
      const a = animate(
        ghost,
        [
          { transform: `translate(${start.x}px, ${start.y}px) scale(.55)`, opacity: 0.6 },
          { transform: `translate(${(start.x + node.spot.x) / 2}px, ${Math.min(start.y, node.spot.y) - 60}px) scale(.8)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${node.spot.x}px, ${node.spot.y}px) scale(1)`, opacity: 1 },
        ],
        { duration: flight, easing: 'ease-in-out' },
      );
      void done(a).then(() => ghost.remove());
    }
    animate(
      node.pc,
      [
        { transform: 'scale(.4)', opacity: 0 },
        { transform: 'scale(1.12)', opacity: 1, offset: 0.6 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 380, delay: start ? flight - 30 : 0, easing: 'ease-out', fill: 'backwards' },
    );
  }

  /** A piece taken out hops back towards the toolbox. */
  flyOut(spotId: string, piece: Piece, to: DOMRect | null): void {
    const node = this.spotNodes.find((n) => n.spot.id === spotId);
    if (!node || motion.calm) return;
    const end = to ? this.toScene(to.left + to.width / 2, to.top + to.height / 2) : null;
    const ghost = svgEl('g');
    setSvg(ghost, pieceArt(piece, '', false, false));
    this.fx.append(ghost);
    const { x, y } = node.spot;
    const frames = end
      ? [
          { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
          { transform: `translate(${(x + end.x) / 2}px, ${Math.min(y, end.y) - 70}px) scale(.8)`, opacity: 0.9, offset: 0.45 },
          { transform: `translate(${end.x}px, ${end.y}px) scale(.5)`, opacity: 0 },
        ]
      : [
          { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
          { transform: `translate(${x}px, ${y - 60}px) scale(.8)`, opacity: 0 },
        ];
    void done(animate(ghost, frames, { duration: 380, easing: 'ease-in-out' })).then(() => ghost.remove());
  }

  /** A friendly shake for a spot a piece doesn't fit. */
  shake(spotId: string): void {
    const node = this.spotNodes.find((n) => n.spot.id === spotId);
    if (!node || motion.calm) return;
    const shaker = node.g.querySelector('.shaker') ?? node.g;
    animate(
      node.g.querySelector('.frame') ?? shaker,
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }],
      { duration: 360, easing: 'ease-in-out' },
    );
    animate(shaker, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], {
      duration: 360,
      easing: 'ease-in-out',
    });
  }

  setConfetti(on: boolean): void {
    const old = this.fx.querySelector('.confetti');
    if (!on) {
      old?.remove();
      return;
    }
    if (old || motion.calm) return;
    const g = svgEl('g', { class: 'confetti' });
    setSvg(g, confetti());
    this.fx.append(g);
  }

  /**
   * Before level 5: the bedtime circuit's four pieces appear, slide together
   * into a box, and the box shrinks into the gold XOR piece, which flies to
   * the toolbox. Resolves when it has landed.
   */
  async reveal(target: DOMRect | null, zh: boolean): Promise<void> {
    if (motion.calm) return;
    const cx = 505;
    const cy = 404;
    const parts: [Piece, number, number][] = [
      ['OR', 395, 486],
      ['AND', 615, 486],
      ['NOT', 615, 408],
      ['AND', 505, 318],
    ];
    const all = svgEl('g', { class: 'reveal' });
    const box = svgEl('rect', { x: -170, y: -140, width: 340, height: 280, rx: 34, fill: '#EEF0FF', stroke: '#9C97BC', 'stroke-width': 5 });
    box.style.opacity = '0';
    const boxG = svgEl('g');
    boxG.style.transform = `translate(${cx}px, ${cy}px)`;
    boxG.append(box);
    const inner = svgEl('g');
    all.append(boxG, inner);
    this.fx.append(all);
    const pieces = parts.map(([piece, x, y]) => {
      const g = svgEl('g');
      setSvg(g, pieceArt(piece, pieceLabel(piece), zh, false));
      g.style.transform = `translate(${x}px, ${y}px)`;
      inner.append(g);
      animate(g, [{ transform: `translate(${x}px, ${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 }], {
        duration: 380,
        easing: 'cubic-bezier(.3,1.6,.5,1)',
        fill: 'backwards',
        delay: parts.findIndex((p) => p[1] === x && p[2] === y) * 160,
      });
      return { g, x, y };
    });
    await wait(1100);
    // Slide together.
    const slides = pieces.map(({ g, x, y }) => {
      const tx = cx + (x - cx) * 0.42;
      const ty = cy + (y - cy) * 0.42;
      return animate(g, [{ transform: `translate(${x}px, ${y}px) scale(1)` }, { transform: `translate(${tx}px, ${ty}px) scale(.62)` }], {
        duration: 650,
        easing: 'ease-in-out',
        fill: 'forwards',
      });
    });
    animate(box, [{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 1, transform: 'scale(.62)' }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
    await Promise.all(slides.map(done));
    await wait(350);
    // The box shrinks into the gold piece.
    animate(all, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
    animate(inner, [{ transform: 'none' }, { transform: `translate(${cx * 0.7}px, ${cy * 0.7}px) scale(.3)` }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    animate(boxG, [{ transform: `translate(${cx}px, ${cy}px) scale(1)` }, { transform: `translate(${cx}px, ${cy}px) scale(.3)` }], {
      duration: 420,
      easing: 'ease-in',
      fill: 'forwards',
    });
    const xor = svgEl('g');
    setSvg(
      xor,
      `<circle r="70" fill="url(#gGlow)"/>${pieceArt('XOR', pieceLabel('XOR'), zh, false)}` +
        [0, 1, 2, 3, 4, 5].map((i) => `<path class="sparkle" style="animation-delay:${i * 0.08}s" transform="rotate(${i * 60}) translate(0,-62)" d="M0,-9l2.4,6.6 6.6,2.4 -6.6,2.4 -2.4,6.6 -2.4,-6.6 -6.6,-2.4 6.6,-2.4Z" fill="#FFD24A" stroke="#D9A514" stroke-width="1.5"/>`).join(''),
    );
    this.fx.append(xor);
    await done(
      animate(
        xor,
        [
          { transform: `translate(${cx}px, ${cy}px) scale(.2)`, opacity: 0 },
          { transform: `translate(${cx}px, ${cy}px) scale(1.5)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${cx}px, ${cy}px) scale(1.25)`, opacity: 1 },
        ],
        { duration: 650, delay: 250, easing: 'ease-out', fill: 'both' },
      ),
    );
    all.remove();
    await wait(700);
    const end = target ? this.toScene(target.left + target.width / 2, target.top + target.height / 2) : null;
    if (end)
      await done(
        animate(
          xor,
          [
            { transform: `translate(${cx}px, ${cy}px) scale(1.25)` },
            { transform: `translate(${(cx + end.x) / 2}px, ${Math.min(cy, end.y) - 80}px) scale(.9)`, offset: 0.5 },
            { transform: `translate(${end.x}px, ${end.y}px) scale(.45)` },
          ],
          { duration: 700, easing: 'ease-in-out', fill: 'forwards' },
        ),
      );
    xor.remove();
  }

  clearFx(): void {
    this.fx.replaceChildren();
  }
}
