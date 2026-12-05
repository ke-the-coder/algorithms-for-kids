/**
 * The lagoon: the sea and sky, the islands with their landmarks, flags and
 * bunnies, the ropes and bridges with their price tags, the name labels,
 * Captain Otter's raft, and the little moments (a bridge unrolling, flags
 * flipping, a rope floating away, Hoppy's visit, confetti). Drawn in a
 * 1200 × 590 space; on phones the viewBox crops it to the level's islands.
 *
 * The scene only draws. It is told what the game looks like now (a SceneView)
 * and what just happened (a Change), and works out the rest. Taps on islands
 * are passed to the game, which only ever shows that island's name.
 */
import { animate, motion } from '@shared/motion';
import { HOPPY_SCARF, bunny, raftArt, shellShape, type Face, type Pose } from '../art/characters';
import { cloth, flagPole, islandBase, landmark } from '../art/islands';
import { bridge, bridgeMask, dotted, pill, tag, xMark, type TagKind } from '../art/ropes';
import { backdrop, confetti, sceneDefs } from '../art/scenery';
import { ISLAND_NAMES, islandName, zhNow } from '../i18n';
import { along, bunnySpot, cropBox, flagSpot, isRock, labelSpot, labelWidth, q, ropeCurves, type Box, type Point } from '../logic/layout';
import { islandOf, type Flag, type IslandId, type Level } from '../logic/levels';
import type { Mistake, Position } from '../logic/play';
import { visitWalk, type Way } from '../logic/solver';
import { setSvg, svgEl } from './svg';

export type ViewMode = 'wide' | 'portrait' | 'short';

export interface SceneView {
  readonly position: Position;
  /** The mistake the game is stopped on, if any. */
  readonly mistake: Mistake | null;
  /** The Cheaper ropes lens (on by itself, or with the first hint on levels 2 to 4). */
  readonly glow: boolean;
  /** The second hint's way round. */
  readonly way: Way | null;
  /** Level 1's first hint: the offer's two flags glow. */
  readonly flagHint: boolean;
  /** Stars once everyone is joined, for the confetti. */
  readonly stars: number | null;
}

/** What just happened, so the scene can play it. */
export type Change =
  | { readonly kind: 'build'; readonly rope: number; readonly flips: readonly IslandId[] }
  | { readonly kind: 'pass'; readonly rope: number }
  | { readonly kind: 'unbuild'; readonly rope: number; readonly flips: readonly IslandId[] }
  | { readonly kind: 'unpass'; readonly rope: number }
  /** A fresh start: everything jumps to its place. */
  | { readonly kind: 'snap' };

/** Moments the game gives a sound to. */
export type SceneCue = 'paddle' | 'flutter' | 'boing' | 'hop' | 'clink';

export interface SceneHandlers {
  tapIsland(id: IslandId): void;
  cue(name: SceneCue): void;
}

type RopeKind = 'built' | 'offer' | 'fut' | 'lo' | 'dim' | 'ghost' | 'gone';

interface RopeNodes {
  readonly halo: SVGGElement;
  readonly body: SVGGElement;
  readonly tag: SVGGElement;
  readonly tagIn: SVGGElement;
  haloLook: string;
  bodyLook: string;
  tagLook: string;
}

interface IslandNodes {
  readonly top: SVGGElement;
  readonly ring: SVGGElement;
  readonly flagGlow: SVGGElement;
  readonly cloth: SVGGElement;
  readonly bun: SVGGElement;
  readonly jolt: SVGGElement;
  readonly pose: SVGGElement;
  flag: Flag;
  look: string;
  ringOn: boolean;
  glowOn: boolean;
}

interface Mood {
  readonly face: Face;
  readonly pose: Pose;
  readonly act: '' | 'hop' | 'sway';
  readonly hidden?: boolean;
}

/** How long a bridge takes to unroll, and when the flags start to flip after a build. */
const UNROLL_MS = 820;
const FLIP_AFTER_BUILD = 0.78;
const FLIP_AFTER_UNBUILD = 0.32;
const FLIP_STEP = 0.16;
const CHEER_MS = 1600;
/** The raft waits for the bridge before rowing on. */
const ROW_AFTER_BUILD = 1.05;
const ROW_AFTER_PASS = 0.35;
const HOP_MS = 520;

const BUNNY_SCALE = 0.44;

function restart(node: Element, className: string): void {
  node.classList.remove(className);
  void (node as SVGGraphicsElement).getBoundingClientRect();
  node.classList.add(className);
}

export class Scene {
  readonly svg = svgEl('svg', { class: 'scene', viewBox: '0 0 1200 590', preserveAspectRatio: 'xMidYMax meet', role: 'img' });
  private readonly bases = svgEl('g', { 'aria-hidden': 'true' });
  private readonly halos = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly ropes = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly tops = svgEl('g', { 'aria-hidden': 'true' });
  private readonly visitLayer = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly tags = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly labels = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly raft = svgEl('g', { class: 'no-hit raft', 'aria-hidden': 'true' });
  private readonly raftNod = svgEl('g');
  private readonly raftArtHost = svgEl('g', { transform: 'scale(.85)' });
  private readonly tagTop = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly fx = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
  private readonly confettiLayer = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });

  private level: Level | null = null;
  private crop: Box = { x: 0, y: 0, w: 1200, h: 590 };
  private mode: ViewMode = 'wide';
  private ropeNodes: RopeNodes[] = [];
  private islandNodes = new Map<IslandId, IslandNodes>();
  private labelNodes = new Map<IslandId, { node: SVGGElement; look: string }>();
  private view: SceneView | null = null;
  private uid = 0;

  private raftAt: Point | null = null;
  private raftWave: boolean | null = null;
  private raftTimer: number | null = null;
  /** The two ends of a bridge just built, cheering for a moment. */
  private cheer = new Set<IslandId>();
  private cheerTimer: number | null = null;
  /** A tapped island's label, shown for two seconds. */
  private tapped: IslandId | null = null;
  private tapTimer: number | null = null;
  /** Hoppy's visit: where Hoppy has been so far, or null when there is no visit. */
  private visited: Set<IslandId> | null = null;
  private visitGen = 0;
  private confettiOn = false;
  private timers = new Set<number>();

  constructor(private readonly on: SceneHandlers) {
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const back = svgEl('g', { class: 'no-hit', 'aria-hidden': 'true' });
    setSvg(back, backdrop());
    this.raftNod.append(this.raftArtHost);
    this.raft.append(this.raftNod);
    this.svg.append(
      defs,
      back,
      this.bases,
      this.halos,
      this.ropes,
      this.tops,
      this.visitLayer,
      this.tags,
      this.labels,
      this.raft,
      this.tagTop,
      this.fx,
      this.confettiLayer,
    );
    const tap = (event: Event) => {
      const hit = (event.target as Element).closest?.('[data-island]');
      const id = hit?.getAttribute('data-island');
      if (id) this.on.tapIsland(id);
    };
    this.bases.addEventListener('click', tap);
    this.tops.addEventListener('click', tap);
  }

  // ------------------------------------------------------------------ the level

  setLevel(level: Level): void {
    this.cancelAll();
    this.level = level;
    this.view = null;
    this.raftAt = null;
    this.raftWave = null;
    this.visited = null;
    this.cheer.clear();
    this.tapped = null;
    this.visitLayer.replaceChildren();
    this.fx.replaceChildren();
    this.setConfetti(false);
    const widest = (id: IslandId) => Math.max(labelWidth(ISLAND_NAMES.en[id], false), labelWidth(ISLAND_NAMES.zh[id], true));
    this.crop = cropBox(level, widest);
    this.setMode(this.mode);

    // Island bases, under the ropes.
    this.bases.replaceChildren();
    for (const island of level.islands) {
      const g = svgEl('g', { transform: `translate(${island.x},${island.y})`, 'data-island': island.id, class: 'isle' });
      setSvg(g, islandBase(island));
      this.bases.append(g);
    }

    // Ropes: a halo, a body (dotted or a bridge) and a tag each.
    this.halos.replaceChildren();
    this.ropes.replaceChildren();
    this.tags.replaceChildren();
    this.tagTop.replaceChildren();
    const curves = ropeCurves(level);
    this.ropeNodes = level.ropes.map((_, i) => {
      const halo = svgEl('g');
      const body = svgEl('g');
      const m = curves[i].mid;
      const tagNode = svgEl('g', { transform: `translate(${m[0]},${m[1]})` });
      const tagIn = svgEl('g', { class: 'tg' });
      tagNode.append(tagIn);
      this.halos.append(halo);
      this.ropes.append(body);
      this.tags.append(tagNode);
      return { halo, body, tag: tagNode, tagIn, haloLook: '', bodyLook: '', tagLook: '' };
    });

    // Island tops: landmark, flag and bunny, front ones drawn last.
    this.tops.replaceChildren();
    this.islandNodes.clear();
    const order = [...level.islands].sort((a, b) => a.y - b.y);
    order.forEach((island, k) => {
      const top = svgEl('g', { transform: `translate(${island.x},${island.y})`, 'data-island': island.id, class: 'isle' });
      const ring = svgEl('g');
      const lm = svgEl('g');
      setSvg(lm, landmark(island.kind));
      const [fx, fy] = flagSpot(island);
      const flagGlow = svgEl('g', { transform: `translate(${q(fx - island.x)},${q(fy - island.y)})` });
      const flag = svgEl('g', { transform: `translate(${q(fx - island.x)},${q(fy - island.y)})`, class: 'flag' });
      const pole = svgEl('g');
      setSvg(pole, flagPole());
      const clothHost = svgEl('g', { class: 'wave', style: `animation-delay:${(-k * 0.37).toFixed(2)}s` });
      flag.append(clothHost, pole);
      const [bx, by] = bunnySpot(island);
      const bun = svgEl('g', {
        transform: `translate(${q(bx - island.x)},${q(by - island.y)}) scale(${BUNNY_SCALE})`,
        class: 'bun',
        style: `--blink:${(-k * 1.13).toFixed(2)}s;--breathe:${(-k * 0.71).toFixed(2)}s`,
      });
      const jolt = svgEl('g');
      const pose = svgEl('g');
      jolt.append(pose);
      bun.append(jolt);
      top.append(ring, lm, flagGlow, flag, bun);
      this.tops.append(top);
      this.islandNodes.set(island.id, {
        top,
        ring,
        flagGlow,
        cloth: clothHost,
        bun,
        jolt,
        pose,
        flag: island.flag,
        look: '',
        ringOn: false,
        glowOn: false,
      });
      setSvg(clothHost, cloth(island.flag));
    });

    this.labels.replaceChildren();
    this.labelNodes.clear();
  }

  setMode(mode: ViewMode): void {
    this.mode = mode;
    const c = this.crop;
    this.svg.setAttribute('viewBox', mode === 'wide' ? '0 0 1200 590' : `${c.x} ${c.y} ${c.w} ${c.h}`);
  }

  setTitle(text: string): void {
    this.svg.setAttribute('aria-label', text);
  }

  /** Where scene x lands on screen. */
  screenX(x: number): number | null {
    const ctm = this.svg.getScreenCTM();
    return ctm ? ctm.a * x + ctm.e : null;
  }

  // ------------------------------------------------------------------ drawing

  /** Brings every part of the lagoon in step with the view, playing `change` if one is given. */
  draw(view: SceneView, change: Change | null = null): void {
    const level = this.level;
    if (!level) return;
    const before = this.view;
    this.view = view;
    const calm = motion.calm;
    const snap = !before || change?.kind === 'snap';
    const p = view.position;

    if (change && change.kind !== 'snap') {
      this.cancelVisit();
      if (change.kind !== 'build') this.clearCheer();
    }
    if (!p.joined && this.visited) this.cancelVisit();
    if (change?.kind === 'build' && !view.mistake && !p.joined) this.startCheer(change.rope);

    this.drawRopes(view, change, calm || snap);
    this.drawIslands(view, change, calm || snap);
    this.drawLabels(view, calm || snap);
    this.drawRaft(view, change, calm || snap);

    if (change && !calm && !snap) {
      if (change.kind === 'build') this.shellsHop(change.rope, true);
      else if (change.kind === 'unbuild') this.shellsHop(change.rope, false);
      if (change.kind === 'pass') this.letGo(change.rope);
      if (change.kind === 'unbuild') this.rollUp(change.rope, p);
    }
    if (change?.kind === 'build' && view.mistake?.kind === 'loop' && !calm) this.jumpBack(view.mistake);

    // The finish: Captain Otter rows home, then Hoppy goes visiting.
    if (p.joined && change?.kind === 'build') {
      if (!calm) this.startVisit(UNROLL_MS + 250, p);
      if (view.stars === 3 && !calm) this.later(() => this.setConfetti(true), 700);
    }
    if (p.joined && snap && view.stars === 3 && !calm) this.setConfetti(true);
    if (!p.joined) this.setConfetti(false);
  }

  private ropeKind(view: SceneView, i: number): RopeKind {
    const p = view.position;
    const m = view.mistake;
    const cur = m ? null : p.offer;
    if (p.built.includes(i)) return 'built';
    if (i === cur) return 'offer';
    if (m?.kind === 'strand' && m.rope === i) return 'ghost';
    if (p.coming.includes(i)) {
      if (!view.glow || cur === null) return 'fut';
      return this.level && this.level.ropes[i].price < this.level.ropes[cur].price ? 'lo' : 'dim';
    }
    return 'gone';
  }

  private drawRopes(view: SceneView, change: Change | null, quiet: boolean): void {
    const level = this.level as Level;
    const curves = ropeCurves(level);
    const p = view.position;
    const way = new Set(view.way && view.way.kind !== 'none' ? view.way.path.ropes : []);
    const loopOn = new Set<number>();
    if (view.mistake?.kind === 'loop') {
      loopOn.add(view.mistake.rope);
      for (const r of view.mistake.path.ropes) loopOn.add(r);
    }
    level.ropes.forEach((rope, i) => {
      const nodes = this.ropeNodes[i];
      const g = curves[i];
      const kind = this.ropeKind(view, i);

      // The glow under the rope.
      const halos: string[] = [];
      if (kind === 'offer') halos.push('offer');
      if (view.glow && kind === 'built') halos.push('built');
      if (kind === 'lo') halos.push('lo');
      if (way.has(i)) halos.push('way');
      if (loopOn.has(i)) halos.push('loop');
      const haloLook = halos.join(',');
      if (haloLook !== nodes.haloLook) {
        nodes.haloLook = haloLook;
        let s = '';
        if (halos.includes('built')) s += `<path d="${g.d}" fill="none" stroke="#8FE6FF" stroke-width="36" stroke-linecap="round" opacity=".8"/>`;
        if (halos.includes('lo')) s += `<path d="${g.d}" fill="none" stroke="#8FE6FF" stroke-width="22" stroke-linecap="round" opacity=".9"/>`;
        if (halos.includes('offer')) s += `<path class="pulse" d="${g.d}" fill="none" stroke="#FFE27A" stroke-width="24" stroke-linecap="round"/>`;
        if (halos.includes('way')) s += `<path d="${g.d}" fill="none" stroke="#FFD24A" stroke-width="32" stroke-linecap="round" opacity=".9"/>`;
        if (halos.includes('loop')) s += `<path d="${g.d}" fill="none" stroke="#FF9C8A" stroke-width="32" stroke-linecap="round" opacity=".75"/>`;
        setSvg(nodes.halo, s);
        nodes.halo.setAttribute('class', quiet ? '' : 'halo-in');
      }

      // The rope itself.
      const loop = p.loops.includes(i);
      const bodyLook = `${kind}:${loop}:${loopOn.has(i)}`;
      if (bodyLook !== nodes.bodyLook) {
        const was = nodes.bodyLook.split(':')[0];
        nodes.bodyLook = bodyLook;
        let s = '';
        if (kind === 'built') {
          s = bridge(g, loop);
          if (loopOn.has(i)) s += `<path class="march" d="${g.d}" fill="none" stroke="#EC5A43" stroke-width="5" stroke-dasharray="10 9" stroke-linecap="round"/>`;
          if (change?.kind === 'build' && change.rope === i && !quiet) {
            const id = `unroll${(this.uid += 1)}`;
            s = `${bridgeMask(g, id, this.fromStart(i), 'unroll')}<g mask="url(#${id})">${s}</g>`;
          }
        } else if (kind === 'ghost') {
          s = `<g opacity=".85">${dotted(g, '#EC5A43')}</g><g transform="translate(${g.mid[0]},${g.mid[1]})">${xMark()}</g>`;
        } else if (kind === 'dim') s = `<g opacity=".28"${quiet || was === 'dim' ? '' : ' class="dimfade"'}>${dotted(g)}</g>`;
        else if (kind !== 'gone') s = dotted(g);
        const neverCame = kind === 'gone' && !quiet && change?.kind === 'build' && change.rope !== i && was !== 'gone' && was !== '';
        if (neverCame) {
          // Everyone is joined: the ropes still on the raft never came, and fade away.
          nodes.body.setAttribute('class', 'fadeaway');
          this.later(() => {
            if (nodes.bodyLook.startsWith('gone')) nodes.body.replaceChildren();
          }, 700);
        } else {
          setSvg(nodes.body, s);
          let cls = '';
          if (!quiet && change?.kind === 'unpass' && change.rope === i) cls = 'fadein';
          nodes.body.setAttribute('class', cls);
        }
      }

      // Its price tag: the offer's sits above the raft.
      const tagKind: TagKind | null = kind === 'offer' ? 'offer' : kind === 'built' ? 'built' : kind === 'lo' ? 'lo' : kind === 'dim' ? 'dim' : kind === 'fut' ? 'fut' : null;
      const tagLook = tagKind ?? '';
      if (tagLook !== nodes.tagLook) {
        const was = nodes.tagLook;
        nodes.tagLook = tagLook;
        const neverCame = !tagKind && !quiet && change?.kind === 'build' && change.rope !== i && was !== '' && view.position.joined;
        if (tagKind) setSvg(nodes.tagIn, tag(rope.price, tagKind));
        else if (neverCame) {
          this.later(() => {
            if (nodes.tagLook === '') nodes.tagIn.replaceChildren();
          }, 700);
        } else nodes.tagIn.replaceChildren();
        const host = tagKind === 'offer' ? this.tagTop : this.tags;
        if (nodes.tag.parentNode !== host) host.append(nodes.tag);
        let cls = 'tg';
        if (neverCame) cls += ' fadeaway';
        else if (!quiet) {
          if (tagKind === 'offer') cls += ' grow';
          else if (tagKind === 'built' && was === 'offer') cls += ' shrink';
          else if (change?.kind === 'unpass' && change.rope === i) cls += ' fadein';
        }
        nodes.tagIn.setAttribute('class', cls);
      }
    });
  }

  /** Whether a bridge unrolls from its first end: the one nearer the raft's spot for it. */
  private fromStart(i: number): boolean {
    const level = this.level as Level;
    const g = ropeCurves(level)[i];
    const r = level.raft[i];
    return Math.hypot(r[0] - g.p0[0], r[1] - g.p0[1]) <= Math.hypot(r[0] - g.p2[0], r[1] - g.p2[1]);
  }

  private drawIslands(view: SceneView, change: Change | null, quiet: boolean): void {
    const level = this.level as Level;
    const p = view.position;
    const m = view.mistake;
    const flips = change && (change.kind === 'build' || change.kind === 'unbuild') ? change.flips : [];
    const base = change?.kind === 'build' ? FLIP_AFTER_BUILD : FLIP_AFTER_UNBUILD;
    let fluttered = false;
    const offer = !m && p.offer !== null ? level.ropes[p.offer] : null;
    for (const island of level.islands) {
      const nodes = this.islandNodes.get(island.id);
      if (!nodes) continue;

      // The flag: the smaller group's flags flip to the bigger group's colour, outwards from the new bridge.
      const flag = p.groups.flag(island.id);
      if (flag !== nodes.flag) {
        const k = flips.indexOf(island.id);
        if (quiet) setSvg(nodes.cloth, cloth(flag));
        else {
          const delay = base + FLIP_STEP * Math.max(0, k);
          const old = svgEl('g', { class: 'clothout', style: `animation-delay:${delay.toFixed(2)}s` });
          setSvg(old, cloth(nodes.flag));
          const fresh = svgEl('g', { class: 'clothin', style: `animation-delay:${delay.toFixed(2)}s` });
          setSvg(fresh, cloth(flag));
          nodes.cloth.replaceChildren(old, fresh);
          this.later(() => old.remove(), (delay + 0.4) * 1000);
          if (!fluttered) {
            fluttered = true;
            this.later(() => this.on.cue('flutter'), delay * 1000);
          }
        }
        nodes.flag = flag;
      }

      // Level 1's first hint: the two flags to compare glow.
      const glowOn = view.flagHint && !!offer && (offer.a === island.id || offer.b === island.id);
      if (glowOn !== nodes.glowOn) {
        nodes.glowOn = glowOn;
        setSvg(nodes.flagGlow, glowOn ? '<circle class="pulse" cx="17" cy="-40" r="30" fill="#FFE27A" opacity=".7"/><circle cx="17" cy="-40" r="30" fill="none" stroke="#FFD24A" stroke-width="4" stroke-dasharray="6 7"/>' : '');
      }

      // A cut-off island sits in a marching coral ring.
      const ringOn = m?.kind === 'strand' && m.islands.includes(island.id);
      if (ringOn !== nodes.ringOn) {
        nodes.ringOn = ringOn;
        setSvg(
          nodes.ring,
          ringOn
            ? `<ellipse cy="-6" rx="${q(island.rx * 1.5)}" ry="${q(island.ry * 1.8)}" fill="none" stroke="#EC5A43" stroke-width="5" stroke-dasharray="7 10" stroke-linecap="round" class="march"/>`
            : '',
        );
      }

      this.drawBunny(island.id, view);
    }
  }

  private moodOf(id: IslandId, view: SceneView): Mood {
    const level = this.level as Level;
    const p = view.position;
    const m = view.mistake;
    if (p.joined) {
      if (this.visited) {
        if (id === level.home) return { face: 'happy', pose: 'cheer', act: '', hidden: true };
        return this.visited.has(id) ? { face: 'happy', pose: 'cheer', act: 'hop' } : { face: 'happy', pose: 'stand', act: '' };
      }
      return { face: 'happy', pose: 'cheer', act: 'hop' };
    }
    if (m?.kind === 'strand' && m.islands.includes(id)) return { face: 'sad', pose: 'sad', act: 'sway' };
    if (m?.kind === 'loop') {
      const r = level.ropes[m.rope];
      if (r.a === id || r.b === id) return { face: 'oops', pose: 'stand', act: '' };
    }
    if (this.cheer.has(id)) return { face: 'happy', pose: 'cheer', act: 'hop' };
    return { face: '', pose: 'stand', act: '' };
  }

  private drawBunny(id: IslandId, view: SceneView): void {
    const level = this.level as Level;
    const nodes = this.islandNodes.get(id);
    if (!nodes) return;
    const mood = this.moodOf(id, view);
    const look = `${mood.face}:${mood.pose}:${mood.act}:${mood.hidden ?? false}`;
    if (look === nodes.look) return;
    nodes.look = look;
    const island = islandOf(level, id);
    nodes.pose.setAttribute('class', mood.act);
    nodes.bun.style.visibility = mood.hidden ? 'hidden' : '';
    setSvg(nodes.pose, bunny(island.fur, mood.face, mood.pose, id === level.home ? HOPPY_SCARF : null));
  }

  private redrawBunnies(): void {
    const view = this.view;
    const level = this.level;
    if (!view || !level) return;
    for (const island of level.islands) this.drawBunny(island.id, view);
  }

  private startCheer(rope: number): void {
    const level = this.level as Level;
    this.clearCheer();
    this.cheer = new Set([level.ropes[rope].a, level.ropes[rope].b]);
    this.later(() => this.on.cue('boing'), UNROLL_MS * 0.6);
    this.cheerTimer = window.setTimeout(() => {
      this.cheerTimer = null;
      this.cheer.clear();
      this.redrawBunnies();
    }, CHEER_MS + UNROLL_MS * 0.4);
  }

  private clearCheer(): void {
    if (this.cheerTimer !== null) window.clearTimeout(this.cheerTimer);
    this.cheerTimer = null;
    this.cheer.clear();
  }

  /** At either end of a loop, the bunnies jump back in surprise. */
  private jumpBack(m: Extract<Mistake, { kind: 'loop' }>): void {
    const level = this.level as Level;
    const r = level.ropes[m.rope];
    const g = ropeCurves(level)[m.rope];
    for (const [id, sign] of [
      [r.a, -1],
      [r.b, 1],
    ] as const) {
      const nodes = this.islandNodes.get(id);
      if (!nodes) continue;
      const dx = q(g.u[0] * sign * 24);
      this.later(() => {
        animate(
          nodes.jolt,
          [
            { transform: 'translate(0px,0px)' },
            { transform: `translate(${dx}px,-34px)`, offset: 0.35 },
            { transform: `translate(${q(dx * 1.4)}px,0px)`, offset: 0.7 },
            { transform: 'translate(0px,0px)' },
          ],
          { duration: 620, easing: 'ease-out' },
        );
      }, UNROLL_MS);
    }
  }

  // ------------------------------------------------------------------ name labels

  /** Shows an island's name for two seconds. */
  flashLabel(id: IslandId): void {
    this.tapped = id;
    if (this.tapTimer !== null) window.clearTimeout(this.tapTimer);
    this.tapTimer = window.setTimeout(() => {
      this.tapTimer = null;
      this.tapped = null;
      if (this.view) this.drawLabels(this.view, false);
    }, 2000);
    if (this.view) this.drawLabels(this.view, false);
  }

  /** The islands that matter now: the offer's ends and the hint's way round, or the islands a mistake is about. */
  labelled(view: SceneView): IslandId[] {
    const level = this.level as Level;
    const ids: IslandId[] = [];
    const add = (id: IslandId) => {
      if (!ids.includes(id)) ids.push(id);
    };
    const m = view.mistake;
    const p = view.position;
    if (m?.kind === 'loop') {
      add(level.ropes[m.rope].a);
      add(level.ropes[m.rope].b);
    } else if (m?.kind === 'strand') m.islands.forEach(add);
    else if (p.offer !== null) {
      add(level.ropes[p.offer].a);
      add(level.ropes[p.offer].b);
      if (view.way && view.way.kind !== 'none') view.way.path.islands.forEach(add);
    }
    if (this.tapped) add(this.tapped);
    return ids;
  }

  private drawLabels(view: SceneView, quiet: boolean): void {
    const level = this.level as Level;
    const zh = zhNow();
    const want = this.labelled(view);
    for (const [id, entry] of this.labelNodes) {
      if (!want.includes(id)) {
        entry.node.remove();
        this.labelNodes.delete(id);
      }
    }
    for (const id of want) {
      const island = islandOf(level, id);
      const name = islandName(id);
      const flag = view.position.groups.flag(id);
      const look = `${name}:${flag}`;
      let entry = this.labelNodes.get(id);
      if (!entry) {
        const [x, y] = labelSpot(island);
        const node = svgEl('g', { transform: `translate(${x},${y})` });
        entry = { node, look: '' };
        this.labelNodes.set(id, entry);
        this.labels.append(node);
        if (!quiet) node.setAttribute('class', 'lblin');
      }
      if (entry.look !== look) {
        entry.look = look;
        setSvg(entry.node, pill(name, flag, labelWidth(name, zh)));
      }
    }
  }

  // ------------------------------------------------------------------ Captain Otter

  private drawRaft(view: SceneView, change: Change | null, quiet: boolean): void {
    const level = this.level as Level;
    const p = view.position;
    const m = view.mistake;
    const to: Point = p.joined ? level.raftHome : m ? level.raft[m.rope] : p.offer !== null ? level.raft[p.offer] : level.raftHome;
    const wave = p.joined;
    if (wave !== this.raftWave) {
      this.raftWave = wave;
      setSvg(this.raftArtHost, `<g class="bob">${raftArt(wave)}</g>`);
    }
    if (this.raftAt && this.raftAt[0] === to[0] && this.raftAt[1] === to[1]) return;
    this.raftAt = to;
    if (this.raftTimer !== null) window.clearTimeout(this.raftTimer);
    this.raftTimer = null;
    const place = `translate(${to[0]}px,${to[1]}px)`;
    if (quiet) {
      this.raft.classList.add('still');
      this.raft.style.transitionDelay = '0s';
      this.raft.style.transform = place;
      void this.raft.getBoundingClientRect();
      this.raft.classList.remove('still');
      return;
    }
    const delay = change?.kind === 'build' ? ROW_AFTER_BUILD : change?.kind === 'pass' ? ROW_AFTER_PASS : 0.05;
    if (change?.kind === 'pass') restart(this.raftNod, 'nod');
    this.raft.style.transitionDelay = `${delay}s`;
    this.raft.style.transform = place;
    this.raftTimer = window.setTimeout(() => {
      this.raftTimer = null;
      this.on.cue('paddle');
      this.raft.classList.add('rowing');
      this.later(() => this.raft.classList.remove('rowing'), 1000);
    }, delay * 1000);
  }

  // ------------------------------------------------------------------ little moments

  private shellsHop(rope: number, toRaft: boolean): void {
    const level = this.level as Level;
    const mid = ropeCurves(level)[rope].mid;
    const r = level.raft[rope];
    const coil: Point = [q(r[0] + 26 * 0.85), q(r[1] - 30 * 0.85)];
    const [from, to] = toRaft ? [mid, coil] : [coil, mid];
    const count = Math.min(4, Math.max(2, Math.round(level.ropes[rope].price / 3)));
    this.on.cue('clink');
    for (let k = 0; k < count; k += 1) {
      const node = svgEl('g');
      const inner = svgEl('g', { transform: 'scale(.5)' });
      setSvg(inner, shellShape());
      node.append(inner);
      this.fx.append(node);
      const lift = Math.min(from[1], to[1]) - 50 - k * 6;
      const jx = (k - (count - 1) / 2) * 10;
      const a = animate(
        node,
        [
          { transform: `translate(${from[0] + jx}px,${from[1]}px)`, opacity: 0 },
          { transform: `translate(${from[0] + jx}px,${from[1] - 8}px)`, opacity: 1, offset: 0.12 },
          { transform: `translate(${q((from[0] + to[0]) / 2 + jx)}px,${lift}px)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${to[0]}px,${to[1]}px)`, opacity: 0.2 },
        ],
        { duration: 620, delay: k * 90, easing: 'ease-in-out', fill: 'both' },
      );
      if (a) void a.finished.then(() => node.remove(), () => node.remove());
      else node.remove();
    }
  }

  /** No thanks: the dotted rope fades and its tag floats up and away. */
  private letGo(rope: number): void {
    const level = this.level as Level;
    const g = ropeCurves(level)[rope];
    const line = svgEl('g');
    setSvg(line, dotted(g));
    const tagOuter = svgEl('g', { transform: `translate(${g.mid[0]},${g.mid[1]})` });
    const tagNode = svgEl('g');
    setSvg(tagNode, tag(level.ropes[rope].price, 'offer'));
    tagOuter.append(tagNode);
    this.fx.append(line, tagOuter);
    const a = animate(line, [{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
    const b = animate(
      tagNode,
      [
        { transform: 'translate(0px,0px) rotate(0deg)', opacity: 1 },
        { transform: 'translate(10px,-40px) rotate(-8deg)', opacity: 0.9, offset: 0.5 },
        { transform: 'translate(-6px,-86px) rotate(6deg)', opacity: 0 },
      ],
      { duration: 950, easing: 'ease-out', fill: 'forwards' },
    );
    this.later(() => {
      line.remove();
      tagOuter.remove();
    }, 1000);
    if (!a || !b) {
      line.remove();
      tagOuter.remove();
    }
  }

  /** Take it back: the bridge rolls back up to the island it unrolled from. */
  private rollUp(rope: number, p: Position): void {
    const level = this.level as Level;
    const g = ropeCurves(level)[rope];
    const id = `rollup${(this.uid += 1)}`;
    const node = svgEl('g');
    // Taken back, the rope is on offer again: it was a loop if its islands are joined without it.
    const wasLoop = p.groups.same(level.ropes[rope].a, level.ropes[rope].b);
    setSvg(node, `${bridgeMask(g, id, this.fromStart(rope), 'rollup')}<g mask="url(#${id})">${bridge(g, wasLoop)}</g>`);
    this.fx.prepend(node);
    this.later(() => node.remove(), UNROLL_MS + 120);
  }

  // ------------------------------------------------------------------ the visit

  /** Where Hoppy stands on a visit: Hoppy's own spot at Harbour, at the front of every other island. */
  private visitSpot(id: IslandId): Point {
    const level = this.level as Level;
    const island = islandOf(level, id);
    if (id === level.home) return bunnySpot(island);
    return isRock(island) ? [island.x + 2, q(island.y + island.ry * 0.62)] : [q(island.x - 4 * (island.rx / 72)), q(island.y + island.ry * 0.58)];
  }

  private startVisit(delay: number, position: Position): void {
    const level = this.level as Level;
    const walk = visitWalk(position);
    this.cancelVisit();
    const gen = (this.visitGen += 1);
    this.visited = new Set([level.home]);
    this.redrawBunnies();
    const node = svgEl('g', { class: 'visitor' });
    const inner = svgEl('g', { transform: `scale(${BUNNY_SCALE})` });
    const body = svgEl('g');
    setSvg(body, bunny(islandOf(level, level.home).fur, 'happy', 'stand', HOPPY_SCARF));
    inner.append(body);
    node.append(inner);
    const start = this.visitSpot(level.home);
    node.style.transform = `translate(${start[0]}px,${start[1]}px)`;
    this.visitLayer.replaceChildren(node);
    const curves = ropeCurves(level);
    const run = async () => {
      await new Promise((resolve) => window.setTimeout(resolve, delay));
      for (const hop of walk.hops) {
        if (gen !== this.visitGen) return;
        const g = curves[hop.rope];
        const forward = level.ropes[hop.rope].a === hop.from;
        const a = this.visitSpot(hop.from);
        const b = this.visitSpot(hop.to);
        const pts: Point[] = [a];
        for (const t of [0, 0.25, 0.5, 0.75, 1]) pts.push(along(g, forward ? t : 1 - t));
        pts.push(b);
        const frames = pts.map((pt, k) => ({
          transform: `translate(${pt[0]}px,${q(pt[1] - (k % 2 ? 16 : 0))}px)`,
          offset: k / (pts.length - 1),
        }));
        this.on.cue('hop');
        const anim = animate(node, frames, { duration: HOP_MS, easing: 'linear', fill: 'forwards' });
        if (anim) await anim.finished.catch(() => undefined);
        if (gen !== this.visitGen) return;
        node.style.transform = `translate(${b[0]}px,${b[1]}px)`;
        anim?.cancel();
        if (this.visited && !this.visited.has(hop.to)) {
          this.visited.add(hop.to);
          this.on.cue('boing');
          this.redrawBunnies();
        }
      }
      if (gen === this.visitGen) body.setAttribute('class', 'hop');
    };
    void run();
  }

  private cancelVisit(): void {
    this.visitGen += 1;
    if (this.visited) {
      this.visited = null;
      this.visitLayer.replaceChildren();
      this.redrawBunnies();
    }
  }

  // ------------------------------------------------------------------ confetti and timers

  private setConfetti(on: boolean): void {
    if (on === this.confettiOn) return;
    this.confettiOn = on;
    if (on && !motion.calm) setSvg(this.confettiLayer, confetti());
    else this.confettiLayer.replaceChildren();
  }

  private later(work: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      work();
    }, ms);
    this.timers.add(id);
  }

  private cancelAll(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
    this.clearCheer();
    if (this.raftTimer !== null) window.clearTimeout(this.raftTimer);
    this.raftTimer = null;
    if (this.tapTimer !== null) window.clearTimeout(this.tapTimer);
    this.tapTimer = null;
    this.visitGen += 1;
  }

  /** Stops whatever is under way and draws the view again from scratch, with nothing moving (Try again, a new level). */
  reset(): void {
    this.cancelAll();
    this.fx.replaceChildren();
    this.visitLayer.replaceChildren();
    this.visited = null;
    this.tapped = null;
    this.setConfetti(false);
  }
}
