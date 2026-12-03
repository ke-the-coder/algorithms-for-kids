/**
 * The hill and the cave, drawn in SVG: the scenery, the tunnels and ladders,
 * the rooms (dark, lit, the treasure glinting), Pip with his lamp, and the
 * effects on top (the fall, Rumbles' "Shh!", the hint pointer, the win).
 *
 * The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the
 * bottom. It knows where things go and how they move; it never decides what
 * is allowed. That is the game's job, with the rules in logic/.
 */
import { animate, done, motion, wait } from '@shared/motion';
import { BLOCK, cellOf, ladderX, pipScale, roomBox, roomPath, type RoomBox } from '../art/cave';
import { PIP_LAMP, pip, rumbles, type PipFace, type PipPose } from '../art/characters';
import { POINTER, SPARKLE_PATH, bang, candle, chest, chestLid, confetti, pit, q, shhBubble, sparkles, zzz } from '../art/props';
import { backdrop, caveWorks, sceneDefs } from '../art/scenery';
import { WAY_IN, distance, hasRoom, sameRoom, treasureRoom, type Room } from '../logic/grid';
import type { Cave } from '../logic/levels';
import type { Clue, Kind } from '../logic/notebook';
import { setSvg, svgEl } from './svg';

export interface SceneView {
  readonly size: number;
  /** The real cave: shown in rooms found the hard way, and everywhere on a win. */
  readonly cave: Cave;
  /** Rooms Pip has been in, and their clues. */
  readonly clueOf: (room: Room) => Clue | null;
  /** Rooms found the hard way. */
  readonly found: (room: Room) => Kind | null;
  /** Dark rooms Pip can walk into next. */
  readonly frontier: (room: Room) => boolean;
  /** The room Pip stands in. */
  readonly at: Room;
  /** A fall or a wake-up showing. */
  readonly oops: { readonly room: Room; readonly kind: Kind } | null;
  /** The dark room being looked at. */
  readonly picked: Room | null;
  readonly won: boolean;
  /** The room the hint points at. */
  readonly hint: Room | null;
  /** Rooms a tap can do something with: they join the Tab order. */
  readonly canTap: (room: Room) => boolean;
  readonly label: (room: Room) => string;
  /** The room just entered: its clue shows a beat after it lights up. */
  readonly fresh: Room | null;
  /** How long ago it was entered, in milliseconds. */
  readonly freshAge: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

type PipLook = { face: PipFace; pose: PipPose; motion: string; at: Point; box: RoomBox };

const key = (room: Room) => `${room[0]}-${room[1]}`;

export class Scene {
  readonly svg: SVGSVGElement;
  private readonly title = svgEl('title');
  private readonly worksLayer = svgEl('g', { class: 'no-hit' });
  private readonly roomsLayer = svgEl('g', { class: 'no-hit' });
  /** Rooms lighting up: drawn over the rooms, and left alone by redraws. */
  private readonly coverLayer = svgEl('g', { class: 'no-hit' });
  private readonly beamLayer = svgEl('g', { class: 'no-hit' });
  private readonly pipLayer = svgEl('g', { class: 'no-hit' });
  private readonly frontLayer = svgEl('g', { class: 'no-hit' });
  private readonly fxLayer = svgEl('g', { class: 'no-hit' });
  private readonly pointer = svgEl('g', { class: 'no-hit pointer', display: 'none' });
  private readonly partyLayer = svgEl('g', { class: 'no-hit' });
  private readonly tapLayer = svgEl('g', { class: 'taps' });
  private readonly pipOuter = svgEl('g', { class: 'pip-at' });
  private readonly pipHop = svgEl('g', { class: 'pip-hop' });
  private readonly pipFace = svgEl('g', { class: 'pip-face' });
  private readonly pipBody = svgEl('g');
  private pipKey = '';
  private taps = new Map<string, SVGGElement>();
  private size = 3;
  private walking = false;
  /** Numbers the clip paths of rooms lighting up. */
  private covers = 0;
  private last: SceneView | null = null;

  constructor(onRoom: (room: Room) => void) {
    this.svg = svgEl('svg', {
      class: 'scene',
      viewBox: '0 0 1200 590',
      preserveAspectRatio: 'xMidYMax meet',
      role: 'group',
    });
    const defs = svgEl('defs');
    setSvg(defs, sceneDefs);
    const scenery = svgEl('g', { class: 'no-hit' });
    setSvg(scenery, backdrop);
    setSvg(this.pointer, POINTER);
    this.pipFace.append(this.pipBody);
    this.pipHop.append(this.pipFace);
    this.pipOuter.append(this.pipHop);
    this.pipLayer.append(this.pipOuter);
    this.svg.append(
      this.title,
      defs,
      scenery,
      this.worksLayer,
      this.roomsLayer,
      this.coverLayer,
      this.beamLayer,
      this.pipLayer,
      this.frontLayer,
      this.fxLayer,
      this.pointer,
      this.partyLayer,
      this.tapLayer,
    );

    const roomOf = (target: EventTarget | null): Room | null => {
      const node = (target as Element | null)?.closest?.<SVGGElement>('.room');
      return node ? [Number(node.dataset.r), Number(node.dataset.c)] : null;
    };
    this.tapLayer.addEventListener('click', (event) => {
      const room = roomOf(event.target);
      if (room) onRoom(room);
    });
    this.tapLayer.addEventListener('keydown', (event) => {
      const room = roomOf(event.target);
      if (!room) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onRoom(room);
        return;
      }
      const moves: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      const next: Room = [room[0] + move[0], room[1] + move[1]];
      if (next[0] < 0 || next[1] < 0 || next[0] >= this.size || next[1] >= this.size) return;
      this.focusRoom(next);
    });
  }

  setTitle(text: string): void {
    this.title.textContent = text;
  }

  /** Builds the tap targets for a cave of `size`: the whole cell of each room answers a tap. */
  setLevel(size: number): void {
    this.size = size;
    this.taps.clear();
    this.tapLayer.replaceChildren();
    const cell = cellOf(size);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const group = svgEl('g', { class: 'room', 'data-r': r, 'data-c': c, tabindex: -1 });
        group.append(
          svgEl('rect', { class: 'hit', x: q(BLOCK.x + c * cell.w), y: q(BLOCK.y + r * cell.h), width: q(cell.w), height: q(cell.h) }),
          svgEl('path', { class: 'ring', d: roomPath(roomBox(size, [r, c]), 6) }),
        );
        this.taps.set(key([r, c]), group);
        this.tapLayer.append(group);
      }
    }
    this.pipKey = '';
    this.calmDown();
  }

  focusRoom(room: Room): void {
    (this.taps.get(key(room)) as unknown as HTMLElement | undefined)?.focus?.();
  }

  roomElement(room: Room): SVGGElement | null {
    return this.taps.get(key(room)) ?? null;
  }

  // ------------------------------------------------------------------ drawing a state

  draw(view: SceneView): void {
    this.last = view;
    const lit = (room: Room) => view.won || view.clueOf(room) !== null || view.found(room) !== null || sameRoom(view.oops?.room, room);
    setSvg(this.worksLayer, caveWorks(view.size, lit));
    this.drawRooms(view, lit);
    if (!this.walking) this.placePip(view);
    this.drawBeam(view);
    this.drawFront(view);
    this.drawFx(view);
    this.drawTaps(view);
    this.drawHint(view);
  }

  private drawRooms(view: SceneView, lit: (room: Room) => boolean): void {
    const { size } = view;
    const treasure = treasureRoom(size);
    let s = '';
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const room: Room = [r, c];
        const R = roomBox(size, room);
        const gold = sameRoom(room, treasure);
        const picked = sameRoom(view.picked, room);
        let g = '';
        if (!lit(room)) {
          g += `<path d="${roomPath(R)}" fill="url(#tc-dark)" stroke="#5E3F2A" stroke-width="4"/>`;
          g += `<g fill="#45344C"><ellipse cx="${q(R.x + R.w * 0.24)}" cy="${q(R.fy + 2)}" rx="${q(R.w * 0.13)}" ry="${q(R.h * 0.06)}"/><ellipse cx="${q(R.x + R.w * 0.8)}" cy="${q(R.fy + 4)}" rx="${q(R.w * 0.09)}" ry="${q(R.h * 0.05)}"/></g>`;
          if (gold) {
            // The treasure glints through the dark from the start: the child always knows where they are heading.
            g += `<ellipse cx="${q(R.cx)}" cy="${q(R.fy - R.h * 0.22)}" rx="${q(R.w * 0.34)}" ry="${q(R.h * 0.34)}" fill="#FFE27A" opacity=".22" class="glow"/>`;
            g += `<g transform="translate(${q(R.cx)},${q(R.fy)}) scale(${q(R.s * 0.9)})" opacity=".9">${chest(false)}</g>${sparkles(R.cx, R.fy - R.h * 0.2, R.s, r + c)}`;
            if (picked) g += this.question(R, true, true);
          } else {
            g += this.question(R, picked, view.frontier(room));
          }
        } else {
          g += this.litRoom(view, room, R);
        }
        const fresh = sameRoom(view.fresh, room) ? ' fresh' : '';
        s += `<g class="rm${fresh}" data-k="${key(room)}"><g class="rm-in">${g}</g></g>`;
      }
    }
    setSvg(this.roomsLayer, s);
  }

  private question(R: RoomBox, picked: boolean, near: boolean): string {
    const fill = picked ? '#FFD24A' : near ? '#9A86B4' : '#4E3D57';
    return `<text x="${q(R.cx)}" y="${q(R.y + R.h * (picked ? 0.68 : 0.64))}" text-anchor="middle" font-size="${q(R.h * (picked ? 0.56 : 0.4))}" font-weight="900" fill="${fill}"${picked ? ' class="q-picked"' : ''}>?</text>`;
  }

  private litRoom(view: SceneView, room: Room, R: RoomBox): string {
    const { size, cave } = view;
    const treasure = treasureRoom(size);
    const gold = sameRoom(room, treasure);
    const lx = ladderX(R);
    let g = `<path d="${roomPath(R)}" fill="url(#tc-room)" stroke="#7A4E2E" stroke-width="4"/>`;
    g += `<path d="M${q(R.x + 3)},${q(R.fy)}H${q(R.x + R.w - 3)}V${q(R.y + R.h - R.h * 0.08)}Q${q(R.x + R.w - 3)},${q(R.y + R.h - 2)} ${q(R.x + R.w - R.h * 0.1)},${q(R.y + R.h - 2)}H${q(R.x + R.h * 0.1)}Q${q(R.x + 3)},${q(R.y + R.h - 2)} ${q(R.x + 3)},${q(R.y + R.h - R.h * 0.08)}Z" fill="#DDA86C"/>`;
    g += `<path d="M${q(R.x + 3)},${q(R.fy)}H${q(R.x + R.w - 3)}" stroke="#C08550" stroke-width="3"/>`;
    g += `<g fill="#F7E1B6"><ellipse cx="${q(R.x + R.w * 0.5)}" cy="${q(R.y + R.h * 0.24)}" rx="${q(R.w * 0.07)}" ry="${q(R.h * 0.035)}"/><ellipse cx="${q(R.x + R.w * 0.36)}" cy="${q(R.y + R.h * 0.5)}" rx="${q(R.w * 0.05)}" ry="${q(R.h * 0.03)}"/><ellipse cx="${q(R.x + R.w * 0.7)}" cy="${q(R.y + R.h * 0.62)}" rx="${q(R.w * 0.06)}" ry="${q(R.h * 0.03)}"/></g>`;
    if (room[0] < size - 1) {
      g += `<rect x="${q(lx - 15 * R.s)}" y="${q(R.fy)}" width="${q(30 * R.s)}" height="${q(R.y + R.h - R.fy - 1)}" fill="#5A3B28"/>${ladderSvg(lx, R.fy - 12 * R.s, R.y + R.h, R.s)}`;
    }
    if (room[0] > 0 || sameRoom(room, WAY_IN)) g += ladderSvg(lx, R.y + 3, R.fy + 2 * R.s, R.s);
    const clue = view.clueOf(room);
    if (clue && !gold) {
      g += `<g transform="translate(${q(R.x + R.w * 0.84)},${q(R.fy)}) scale(${q(R.s * 0.9)})">${candle(clue.breeze)}</g>`;
      let fx = '';
      if (clue.breeze) {
        fx +=
          '<g fill="none" stroke="#7DC2E6" stroke-linecap="round" opacity=".95">' +
          `<path class="gust" d="M${q(R.x + R.w * 0.08)},${q(R.y + R.h * 0.4)}C${q(R.x + R.w * 0.3)},${q(R.y + R.h * 0.26)} ${q(R.x + R.w * 0.42)},${q(R.y + R.h * 0.52)} ${q(R.x + R.w * 0.62)},${q(R.y + R.h * 0.36)}S${q(R.x + R.w * 0.86)},${q(R.y + R.h * 0.3)} ${q(R.x + R.w * 0.94)},${q(R.y + R.h * 0.42)}" stroke-width="${q(4.5 * R.s)}" stroke-dasharray="${q(34 * R.s)} ${q(16 * R.s)}"/>` +
          `<path class="gust" style="animation-delay:-1.1s" d="M${q(R.x + R.w * 0.16)},${q(R.y + R.h * 0.6)}C${q(R.x + R.w * 0.36)},${q(R.y + R.h * 0.5)} ${q(R.x + R.w * 0.5)},${q(R.y + R.h * 0.68)} ${q(R.x + R.w * 0.74)},${q(R.y + R.h * 0.56)}" stroke-width="${q(3.5 * R.s)}" stroke-dasharray="${q(26 * R.s)} ${q(14 * R.s)}"/></g>` +
          `<g transform="translate(${q(R.x + R.w * 0.3)},${q(R.y + R.h * 0.3)}) scale(${q(R.s)})"><g class="leaf"><path d="M0,0C6-8 16-8 20-2 14,4 6,4 0,0Z" fill="#7CC66A" stroke="#4E9A48" stroke-width="1.6"/></g></g>`;
      }
      if (clue.snore) fx += zzz(R.x + R.w * 0.6, R.y + R.h * 0.62, R.s * 0.9, room[0] * 0.3);
      let bx = R.x + R.w - R.h * 0.22;
      if (clue.breeze) {
        fx += badge(bx, R.y + R.h * 0.2, R.s * 0.95, 'tc-wind', '#3E8DBA', '#E2F3FB');
        bx -= R.h * 0.3;
      }
      if (clue.snore) fx += badge(bx, R.y + R.h * 0.2, R.s * 0.95, 'tc-zzz', '#7B5FD0', '#EEE8FF');
      const fresh = sameRoom(view.fresh, room);
      g += `<g class="clue-fx"${fresh ? ` style="animation-delay:${Math.round(520 - view.freshAge)}ms"` : ''}>${fx}</g>`;
    }
    // What is in a room found the hard way, or every room on a win.
    const what = view.found(room) ?? (view.won || sameRoom(view.oops?.room, room) ? holds(cave, room) : null);
    if (what === 'hole') {
      g += `<g transform="translate(${q(R.cx + R.w * 0.06)},${q(R.fy + R.h * 0.04)})">${pit(q(R.w * 0.27))}</g>`;
      if (!(view.oops && view.oops.kind === 'hole' && sameRoom(view.oops.room, room))) {
        g += `<path class="gust" d="M${q(R.cx - R.w * 0.04)},${q(R.fy - R.h * 0.04)}q${q(R.w * 0.04)},${q(-R.h * 0.12)} 0,${q(-R.h * 0.24)}M${q(R.cx + R.w * 0.1)},${q(R.fy - R.h * 0.06)}q${q(R.w * 0.04)},${q(-R.h * 0.12)} 0,${q(-R.h * 0.24)}" fill="none" stroke="#7DC2E6" stroke-width="${q(3.4 * R.s)}" stroke-linecap="round" stroke-dasharray="${q(10 * R.s)} ${q(8 * R.s)}"/>`;
      }
    }
    if (what === 'rumbles') {
      const awake = view.oops !== null && view.oops.kind === 'rumbles' && sameRoom(view.oops.room, room);
      const scale = Math.min((R.w * 0.74) / 150, (R.h * 0.76) / 118);
      // Woken, he sits a little further in, so Pip can stop at the edge of the room.
      g += `<g transform="translate(${q(R.cx + R.w * (awake ? 0.14 : 0.08))},${q(R.fy)}) scale(${q(scale * 100) / 100})"><g class="${awake ? 'grumpy' : 'snooze'}">${rumbles(awake ? 'awake' : 'sleep')}</g></g>`;
      if (!awake) g += zzz(R.cx + R.w * 0.3, R.y + R.h * 0.3, R.s * 0.8, 0.4);
    }
    if (gold) {
      g += `<g transform="translate(${q(R.cx + R.w * 0.2)},${q(R.fy)}) scale(${q(R.s * 0.9)})">${chest(view.won)}</g>`;
      if (!view.won) g += sparkles(R.cx + R.w * 0.2, R.fy - R.h * 0.2, R.s, 1);
    }
    return g;
  }

  /** Where Pip stands and how he looks, from the state. */
  private pipLook(view: SceneView): PipLook {
    if (view.oops) {
      const box = roomBox(view.size, view.oops.room);
      if (view.oops.kind === 'hole') return { face: 'oops', pose: 'fall', motion: '', at: { x: box.cx + box.w * 0.06, y: box.fy }, box };
      return { face: 'worried', pose: 'stand', motion: 'shiver', at: { x: box.x + box.w * 0.2, y: box.fy }, box };
    }
    const box = roomBox(view.size, view.at);
    if (view.won) return { face: 'happy', pose: 'cheer', motion: 'cheer', at: { x: box.cx - box.w * 0.12, y: box.fy }, box };
    return { face: '', pose: 'stand', motion: 'breathe', at: { x: box.cx, y: box.fy }, box };
  }

  private placePip(view: SceneView): void {
    const look = this.pipLook(view);
    const s = pipScale(look.box);
    const lookKey = `${look.face}|${look.pose}|${look.motion}|${q(look.box.h)}`;
    if (lookKey !== this.pipKey) {
      this.pipKey = lookKey;
      let body = pip(look.face, look.pose);
      if (look.pose === 'fall') {
        // Sunk to his chest in the hole, clipped at the floor.
        const floor = q((look.box.h * 0.04) / s);
        body = `<defs><clipPath id="tc-cpsink"><rect x="-90" y="-220" width="180" height="${q(220 + floor)}"/></clipPath></defs><g clip-path="url(#tc-cpsink)"><g class="sink" transform="translate(0,46)"><g class="sink-in">${body}</g></g></g>`;
      }
      this.pipBody.setAttribute('class', look.motion);
      setSvg(this.pipBody, body);
    }
    this.pipFace.removeAttribute('transform');
    this.pipOuter.getAnimations?.().forEach((animation) => animation.cancel());
    this.pipOuter.style.transform = pipTransform(look.at, s);
  }

  private drawBeam(view: SceneView): void {
    if (!view.picked || view.oops || view.won || this.walking) {
      this.beamLayer.replaceChildren();
      return;
    }
    const box = roomBox(view.size, view.at);
    const s = pipScale(box);
    const from = { x: box.cx + PIP_LAMP.x * s, y: box.fy + PIP_LAMP.y * s };
    const T = roomBox(view.size, view.picked);
    const to = { x: T.cx, y: T.y + T.h * 0.5 };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    const wd = T.h * 0.36;
    const existing = this.beamLayer.querySelector('path');
    const path = `M${q(from.x)},${q(from.y)}L${q(to.x + nx * wd)},${q(to.y + ny * wd)}L${q(to.x - nx * wd)},${q(to.y - ny * wd)}Z`;
    if (existing && existing.getAttribute('d') === path) return;
    setSvg(this.beamLayer, `<g class="beam-in"><path class="beam" d="${path}" fill="#FFF3B0" opacity=".45"/><ellipse cx="${q(to.x)}" cy="${q(to.y)}" rx="${q(T.w * 0.36)}" ry="${q(T.h * 0.36)}" fill="#FFF3B0" opacity=".25" class="glow"/></g>`);
  }

  /** In front of Pip: the near rim of the hole he fell into, and his dizzy stars. */
  private drawFront(view: SceneView): void {
    if (!view.oops || view.oops.kind !== 'hole') {
      this.frontLayer.replaceChildren();
      return;
    }
    const R = roomBox(view.size, view.oops.room);
    const s = pipScale(R);
    const x = R.cx + R.w * 0.06;
    let out = `<g transform="translate(${q(x)},${q(R.fy + R.h * 0.04)})">${pit(q(R.w * 0.27), true)}</g>`;
    // Dizzy stars circling over his head: a flattened ring, so they pass in front and behind.
    out += `<g transform="translate(${q(x)},${q(R.fy - 64 * s)}) scale(1,.4)"><g class="dizzy">`;
    for (let index = 0; index < 3; index += 1) {
      const angle = (index * 2 * Math.PI) / 3;
      out += `<g transform="translate(${q(Math.cos(angle) * 30 * s)},${q(Math.sin(angle) * 30 * s)}) scale(1,2.5)"><path class="twinkle" style="animation-delay:${index * 0.3}s" transform="scale(${q(s * 0.9)})" d="${SPARKLE_PATH}" fill="#FFD24A" stroke="#fff" stroke-width="1.6"/></g>`;
    }
    out += '</g></g>';
    setSvg(this.frontLayer, out);
  }

  private drawFx(view: SceneView): void {
    let s = '';
    const { oops } = view;
    if (oops) {
      const R = roomBox(view.size, oops.room);
      s += `<path class="dangerring" d="${roomPath(R, 9)}" fill="none" stroke="#EC5A43" stroke-width="6" stroke-linecap="round" stroke-dasharray="4 14"/>`;
      s += `<g transform="translate(${q(R.x + R.w - 4)},${q(R.y + 4)})"><g class="bangmark">${bang(R.h * 0.15)}</g></g>`;
      if (oops.kind === 'rumbles') {
        s += `<g transform="translate(${q(R.cx + R.w * 0.2)},${q(R.y + R.h * 0.18)}) scale(${q(R.s)})">${shhBubble(escapeText(this.shh))}</g>`;
      }
    }
    if (view.won) {
      const G = roomBox(view.size, treasureRoom(view.size));
      const gx = G.cx + G.w * 0.2;
      const gy = G.fy - G.h * 0.4;
      for (const [dx, delay] of [
        [-14, 0],
        [0, 0.45],
        [14, 0.9],
      ]) {
        s += `<g transform="translate(${q(gx + dx * G.s)},${q(gy)})"><circle class="coin" style="animation-delay:${delay}s" r="${q(8 * G.s)}" fill="#FFD24A" stroke="#D9A514" stroke-width="2"/></g>`;
      }
      s += sparkles(gx, G.fy - G.h * 0.3, G.s * 1.2, 0);
    }
    setSvg(this.fxLayer, s);
  }

  /** The word in Rumbles' bubble, in the language showing. */
  shh = 'Shh!';

  private drawTaps(view: SceneView): void {
    for (const [name, node] of this.taps) {
      const [r, c] = name.split('-').map(Number);
      const room: Room = [r, c];
      const tap = view.canTap(room);
      node.classList.toggle('tap', tap);
      node.classList.toggle('sel', sameRoom(view.picked, room));
      node.setAttribute('tabindex', tap ? '0' : '-1');
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', view.label(room));
      if (sameRoom(view.picked, room)) node.setAttribute('aria-pressed', 'true');
      else node.removeAttribute('aria-pressed');
    }
  }

  private drawHint(view: SceneView): void {
    for (const node of this.taps.values()) node.classList.remove('hintme');
    if (!view.hint) {
      this.pointer.setAttribute('display', 'none');
      return;
    }
    this.taps.get(key(view.hint))?.classList.add('hintme');
    const R = roomBox(view.size, view.hint);
    this.pointer.setAttribute('transform', `translate(${q(R.cx)},${q(R.y - 6)}) scale(${q(Math.min(1, R.h / 100))})`);
    this.pointer.removeAttribute('display');
  }

  // ------------------------------------------------------------------ movement

  /**
   * Pip walks along `route` (rooms, starting with the one he is in): he hops
   * along tunnels and climbs ladders. `end` is where he stops in the last
   * room: its middle, its edge (Rumbles), or over the hole. `onDoor` runs as
   * he steps into the last room.
   */
  async walk(route: readonly Room[], end: StopAt = 'middle', onDoor?: () => void, onStep?: () => void): Promise<void> {
    if (route.length < 2) {
      onDoor?.();
      return;
    }
    const size = this.size;
    const s = pipScale(roomBox(size, route[0]));
    // Legs of the walk. `door`: stepping through into the last room. `first`: the first leg of a move to the next room.
    const legs: { to: Point; climb: boolean; door: boolean; first: boolean }[] = [];
    let here: Point = currentPoint(this.pipOuter.style.transform) ?? { x: roomBox(size, route[0]).cx, y: roomBox(size, route[0]).fy };
    for (let index = 1; index < route.length; index += 1) {
      const from = route[index - 1];
      const to = route[index];
      const A = roomBox(size, from);
      const B = roomBox(size, to);
      const last = index === route.length - 1;
      const nextVertical = !last && route[index + 1][1] === to[1];
      const start = legs.length;
      if (from[0] === to[0]) {
        // Along the tunnel to the doorway, then through it.
        const doorX = to[1] > from[1] ? A.x + A.w + (B.x - A.x - A.w) / 2 : B.x + B.w + (A.x - B.x - B.w) / 2;
        legs.push({ to: { x: doorX, y: A.fy }, climb: false, door: false, first: false });
        legs.push({ to: { x: last ? stopX(B, end) : B.cx, y: B.fy }, climb: false, door: last, first: false });
      } else {
        const lx = ladderX(A);
        if (Math.abs(here.x - lx) > 1) legs.push({ to: { x: lx, y: A.fy }, climb: false, door: false, first: false });
        legs.push({ to: { x: lx, y: B.fy }, climb: true, door: last, first: false });
        if (!nextVertical) legs.push({ to: { x: last ? stopX(B, end) : B.cx, y: B.fy }, climb: false, door: false, first: false });
      }
      legs[start].first = true;
      here = legs[legs.length - 1].to;
    }
    // About half a second a room, but never more than about three seconds in all.
    const cell = cellOf(size);
    const lengths = legs.map((leg, index) => {
      const from = index === 0 ? (currentPoint(this.pipOuter.style.transform) ?? leg.to) : legs[index - 1].to;
      return Math.hypot(leg.to.x - from.x, leg.to.y - from.y);
    });
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const speed = Math.max(cell.w * 2.1, total / 3);

    this.walking = true;
    this.beamLayer.replaceChildren();
    try {
      let from = currentPoint(this.pipOuter.style.transform) ?? legs[0].to;
      for (const [index, leg] of legs.entries()) {
        if (leg.door) onDoor?.();
        const duration = motion.calm ? 0 : Math.max(120, (lengths[index] / speed) * 1000);
        if (!leg.climb && Math.abs(leg.to.x - from.x) > 1) {
          if (leg.to.x < from.x) this.pipFace.setAttribute('transform', 'scale(-1,1)');
          else this.pipFace.removeAttribute('transform');
        }
        if (leg.first) onStep?.();
        if (duration > 0) {
          const bob = leg.climb
            ? animate(this.pipHop, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], { duration: 220, iterations: Math.ceil(duration / 220), direction: 'alternate' })
            : animate(this.pipHop, [{ transform: 'translateY(0)' }, { transform: 'translateY(-16px)', easing: 'ease-in' }, { transform: 'translateY(0)' }], {
                duration: 240,
                iterations: Math.max(1, Math.round(duration / 240)),
                easing: 'ease-out',
              });
          const travel = animate(this.pipOuter, [{ transform: pipTransform(from, s) }, { transform: pipTransform(leg.to, s) }], {
            duration,
            easing: 'linear',
            fill: 'forwards',
          });
          await done(travel);
          bob?.cancel();
        }
        this.pipOuter.style.transform = pipTransform(leg.to, s);
        this.pipOuter.getAnimations?.().forEach((animation) => animation.cancel());
        from = leg.to;
      }
    } finally {
      this.walking = false;
    }
  }

  /** The room lights up from the doorway as Pip comes in. */
  revealRoom(room: Room, from: Room | null, delay = 0): void {
    if (motion.calm) return;
    const R = roomBox(this.size, room);
    let door: Point = { x: R.cx, y: R.fy };
    if (from) {
      if (from[0] === room[0]) door = { x: from[1] < room[1] ? R.x : R.x + R.w, y: R.fy - R.h * 0.2 };
      else door = { x: ladderX(R), y: from[0] < room[0] ? R.y : R.y + R.h };
    }
    const cover = svgEl('g', { class: 'cover' });
    // The glow spreads from the doorway but stays inside the room.
    const clip = `tc-cover-${(this.covers += 1)}`;
    setSvg(
      cover,
      `<path d="${roomPath(R, 1)}" fill="url(#tc-dark)"/>` +
        `<clipPath id="${clip}"><path d="${roomPath(R, 2)}"/></clipPath>` +
        `<g clip-path="url(#${clip})"><g transform="translate(${q(door.x)},${q(door.y)})"><circle class="door" r="${q(Math.max(R.w, R.h) * 1.1)}" fill="url(#tc-door)"/></g></g>`,
    );
    this.coverLayer.append(cover);
    const shade = cover.firstElementChild;
    const glow = cover.querySelector('.door');
    if (shade) animate(shade, [{ opacity: 1 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 700, delay, easing: 'ease-out', fill: 'both' });
    if (glow) {
      animate(glow, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1.2)', opacity: 0 }], {
        duration: 800,
        delay,
        easing: 'ease-out',
        fill: 'both',
      });
    }
    window.setTimeout(() => cover.remove(), 820 + delay);
  }

  /** Pip drops into the hole: down past the floor with a small bounce. */
  async dropIn(): Promise<void> {
    const sink = this.pipBody.querySelector('.sink-in');
    if (!sink || motion.calm) return;
    await done(
      animate(
        sink,
        [
          { transform: 'translateY(-52px)', easing: 'ease-in' },
          { transform: 'translateY(10px)', offset: 0.6, easing: 'ease-out' },
          { transform: 'translateY(-6px)', offset: 0.8, easing: 'ease-in' },
          { transform: 'translateY(0)' },
        ],
        { duration: 620 },
      ),
    );
  }

  /** A tap that can't do anything: the room gives a small friendly shake. */
  shakeRoom(room: Room): void {
    const node = this.roomsLayer.querySelector(`.rm[data-k="${key(room)}"] > .rm-in`);
    if (node) nope(node, 7);
  }

  /** Pip gives a little hop where he stands. */
  hopPip(): void {
    if (motion.calm || this.walking) return;
    animate(this.pipHop, [{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)', easing: 'ease-in' }, { transform: 'translateY(0)' }], {
      duration: 360,
      easing: 'ease-out',
    });
  }

  /** The treasure: the lid flies off, coins pop out, every room lights up from the way in, confetti falls. */
  async celebrate(view: SceneView, wasLit: (room: Room) => boolean): Promise<void> {
    const layer = svgEl('g', { class: 'confetti' });
    setSvg(layer, confetti());
    this.partyLayer.replaceChildren(layer);
    if (motion.calm) return;
    const size = view.size;
    const G = roomBox(size, treasureRoom(size));
    const lid = svgEl('g', { transform: `translate(${q(G.cx + G.w * 0.2)},${q(G.fy)}) scale(${q(G.s * 0.9)})` });
    const spin = svgEl('g', { class: 'lid-fly' });
    setSvg(spin, chestLid());
    lid.append(spin);
    this.fxLayer.append(lid);
    animate(
      spin,
      [
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: 'translate(10px,-60px) rotate(-30deg)', opacity: 1, offset: 0.5 },
        { transform: 'translate(30px,-20px) rotate(-70deg)', opacity: 0 },
      ],
      { duration: 900, easing: 'ease-out', fill: 'forwards' },
    );
    const chestOpen = this.roomsLayer.querySelector(`.rm[data-k="${key(treasureRoom(size))}"] .c-open`);
    if (chestOpen) animate(chestOpen, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: 500 });
    window.setTimeout(() => lid.remove(), 950);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const room: Room = [r, c];
        if (!wasLit(room)) this.revealRoom(room, null, 300 + distance(WAY_IN, room) * 120);
      }
    }
    await wait(300 + 2 * (size - 1) * 120 + 400);
  }

  /** Back to calm: no confetti. */
  calmDown(): void {
    this.partyLayer.replaceChildren();
    this.coverLayer.replaceChildren();
  }

  /** The current view, for redrawing after a language change. */
  get view(): SceneView | null {
    return this.last;
  }
}

function holds(cave: Cave, room: Room): Kind | null {
  if (hasRoom(cave.holes, room)) return 'hole';
  if (sameRoom(cave.rumbles, room)) return 'rumbles';
  return null;
}

/** Where Pip stops in the last room of a walk: its middle, its edge (Rumbles), over the hole, or by the chest. */
export type StopAt = 'middle' | 'edge' | 'pit' | 'chest';

function stopX(box: RoomBox, end: StopAt): number {
  if (end === 'edge') return box.x + box.w * 0.2;
  if (end === 'pit') return box.cx + box.w * 0.06;
  if (end === 'chest') return box.cx - box.w * 0.12;
  return box.cx;
}

function pipTransform(at: Point, s: number): string {
  return `translate(${q(at.x)}px, ${q(at.y)}px) scale(${Math.round(s * 1000) / 1000})`;
}

function currentPoint(transform: string): Point | null {
  const match = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(transform);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : null;
}

function ladderSvg(x: number, y1: number, y2: number, s: number): string {
  const w = 9 * s;
  let out = `<g><path d="M${q(x - w)},${q(y1)}V${q(y2)}M${q(x + w)},${q(y1)}V${q(y2)}" stroke="#8A5A3A" stroke-width="${q(4.2 * s)}" stroke-linecap="round"/>`;
  for (let y = y2 - 9 * s; y > y1 + 5 * s; y -= 14 * s) out += `<path d="M${q(x - w)},${q(y)}H${q(x + w)}" stroke="#B07A44" stroke-width="${q(3.6 * s)}" stroke-linecap="round"/>`;
  return `${out}</g>`;
}

function badge(x: number, y: number, s: number, icon: string, colour: string, background: string): string {
  return `<g transform="translate(${q(x)},${q(y)}) scale(${q(s)})"><circle r="15" fill="${background}" stroke="${colour}" stroke-width="2.6"/><use href="#${icon}" x="-10" y="-10" width="20" height="20" style="color:${colour}"/></g>`;
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function nope(node: Element, size: number): void {
  if (motion.calm) return;
  animate(
    node,
    [
      { transform: 'translateX(0)' },
      { transform: `translateX(${-size}px) rotate(-2deg)` },
      { transform: `translateX(${size}px) rotate(2deg)` },
      { transform: `translateX(${-size / 2}px) rotate(-1deg)` },
      { transform: 'translateX(0)' },
    ],
    { duration: 460, easing: 'ease-in-out' },
  );
}
