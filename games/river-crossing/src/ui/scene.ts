/**
 * The picture of the river: backdrop, boat, farmer, passengers, the Go
 * button, and the marks drawn over them (hint, warning ring).
 *
 * The scene knows where things are and how they move. It does not know the
 * rules; the game tells it what to show and it reports taps back.
 */
import { characterSvg, setMood, type Mood } from '../art/characters';
import { arrowIcon } from '../art/icons';
import { hullSvg, landScenery, portScenery, wakeSvg } from '../art/scenery';
import { itemName, say } from '../i18n';
import type { HintStep } from '../logic/hints';
import { otherBank, type Bank, type ItemId, type Level, type Trouble } from '../logic/puzzle';
import { button, el, place, round, setArt, size } from '@shared/dom';
import type { Fit, SceneLayout, Spot } from './layouts';
import { animate, done, motion, ms } from '@shared/motion';
import type { Look, Skin } from './skin';

export interface SceneView {
  /** The bank the boat is moored at. */
  boat: Bank;
  /** The bank each passenger is on (or was on, for the one sitting in the boat). */
  where: Record<ItemId, Bank>;
  /** The passenger sitting in the boat, if any. */
  aboard: ItemId | null;
}

export interface SceneHandlers {
  onPassenger(item: ItemId): void;
  onGo(): void;
  /** A passenger was dragged and let go over the boat or away from it. */
  onDrop(item: ItemId, target: 'boat' | 'bank'): void;
}

interface Actor {
  readonly item: ItemId;
  readonly look: Look;
  readonly root: HTMLButtonElement;
  readonly bob: HTMLElement;
  readonly turn: HTMLElement;
  readonly pose: HTMLElement;
  x: number;
  y: number;
  mirrored: boolean;
  bobbing: Animation | null;
}

const translate = (x: number, y: number) => `translate(${round(x)}px, ${round(y)}px)`;

/**
 * Places a mark (ring, badge, arrow) with left/top. Pieces that travel are
 * placed with `transform` instead; marks stay put, which leaves `transform`
 * free for their pulsing and bouncing.
 */
function pin(node: HTMLElement, x: number, y: number): void {
  node.style.left = `${round(x)}px`;
  node.style.top = `${round(y)}px`;
}

export class Scene {
  readonly root = el('div', 'world live', { role: 'group' });

  private layout!: SceneLayout;
  private scale = 1;
  private view: SceneView;
  private interactive = true;

  private readonly pilot: ItemId;
  private readonly passengers: ItemId[];
  private readonly actors = new Map<ItemId, Actor>();
  private readonly ghosts = new Map<ItemId, HTMLElement>();

  private readonly scenery = el('div', 'scenery-host');
  private readonly boatBack = el('div', 'boat-back');
  private readonly boatBackBob = el('div', 'bob');
  private readonly rim = el('div', 'boat-rim');
  private readonly pilotHost = el('div', 'pilot', { role: 'img' });
  private readonly wake = el('div', 'wake');
  private readonly boatFront = button('boat-front', 'boat', { tabindex: -1 });
  private readonly boatFrontBob = el('span', 'bob');
  private readonly go = button('go', 'go');
  private readonly goHalo = el('span', 'go-halo', { 'aria-hidden': 'true' });
  private readonly goFace = el('span', 'go-face');
  private readonly goArrow = el('span', 'go-arrow');
  private readonly goLabel = el('span', 'go-label');

  private readonly troubleRing = el('div', 'trouble-ring', { 'aria-hidden': 'true' });
  private readonly troubleBadge = el('div', 'trouble-badge', { 'aria-hidden': 'true' }, ['!']);
  private readonly hintRing = el('div', 'hint-ring', { 'aria-hidden': 'true' });
  private readonly hintSeat = el('div', 'hint-seat', { 'aria-hidden': 'true' });
  private readonly hintArrow = el('div', 'hint-arrow', { 'aria-hidden': 'true' });
  private readonly hintPath = el('div', 'hint-path', { 'aria-hidden': 'true' });

  private trouble: Trouble | null = null;
  private hint: HintStep | null = null;
  private celebrating = false;
  private goShown = true;
  private suppressClick = false;
  /** Marks are kept below this line (scene coordinates) so the top bar never hides them. */
  private safeTop = -Infinity;

  constructor(
    private readonly level: Level,
    private readonly skin: Skin,
    private readonly handlers: SceneHandlers,
    view: SceneView,
  ) {
    this.pilot = level.pilots[0];
    this.passengers = level.items.filter((item) => !level.pilots.includes(item));
    this.view = { ...view, where: { ...view.where } };

    this.root.append(this.scenery);

    for (const item of this.passengers) {
      const ghost = el('div', 'ghost', { 'aria-hidden': 'true' });
      setArt(ghost, characterSvg(skin[item].drawing));
      this.ghosts.set(item, ghost);
      this.root.append(ghost);
    }

    this.root.append(this.hintRing, this.hintSeat, this.troubleRing);

    setArt(this.pilotHost, characterSvg(skin[this.pilot].drawing));
    this.boatBackBob.append(this.rim, this.pilotHost);
    this.boatBack.append(this.boatBackBob);
    setArt(this.wake, wakeSvg());
    this.root.append(this.wake, this.boatBack);

    for (const item of this.passengers) this.root.append(this.makeActor(item).root);

    setArt(this.boatFrontBob, hullSvg());
    this.boatFront.append(this.boatFrontBob);
    this.boatFront.addEventListener('click', () => this.handlers.onGo());
    this.root.append(this.boatFront);

    this.goFace.append(this.goArrow, this.goLabel);
    this.go.append(this.goHalo, this.goFace);
    this.go.addEventListener('click', () => this.handlers.onGo());
    setArt(this.hintArrow, arrowIcon('down'));
    this.root.append(this.go, this.hintPath, this.troubleBadge, this.hintArrow);
  }

  // ------------------------------------------------------------ building --

  private makeActor(item: ItemId): Actor {
    const look = this.skin[item];
    const root = button('actor', `item-${item}`, { 'data-item': item });
    const bob = el('span', 'actor-bob');
    const turn = el('span', 'actor-turn');
    const pose = el('span', 'actor-pose');
    setArt(pose, characterSvg(look.drawing));
    turn.append(pose);
    bob.append(turn);
    root.append(bob);
    root.style.setProperty('--i', String(this.actors.size));

    const actor: Actor = { item, look, root, bob, turn, pose, x: 0, y: 0, mirrored: false, bobbing: null };
    this.actors.set(item, actor);

    root.addEventListener('click', () => {
      if (this.suppressClick) {
        this.suppressClick = false;
        return;
      }
      this.handlers.onPassenger(item);
    });
    this.enableDragging(actor);
    return actor;
  }

  /** Dragging a passenger onto the boat (or off it) does the same as tapping. */
  private enableDragging(actor: Actor): void {
    let start: { x: number; y: number; homeX: number; homeY: number; pointer: number } | null = null;
    let dragging = false;

    actor.root.addEventListener('pointerdown', (event) => {
      if (!this.interactive || event.button > 0) return;
      this.suppressClick = false;
      start = { x: event.clientX, y: event.clientY, homeX: actor.x, homeY: actor.y, pointer: event.pointerId };
      dragging = false;
      // Keep hearing about this pointer even when it slides over the hull or the Go button.
      try {
        actor.root.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; dragging still works while the pointer stays over the piece.
      }
    });

    actor.root.addEventListener('pointermove', (event) => {
      if (!start || event.pointerId !== start.pointer) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!dragging) {
        if (Math.hypot(dx, dy) < 14) return;
        dragging = true;
        actor.root.classList.add('is-dragging');
      }
      this.moveActor(actor, start.homeX + dx / this.scale, start.homeY + dy / this.scale);
    });

    const finish = (event: PointerEvent, cancelled: boolean) => {
      if (!start || event.pointerId !== start.pointer) return;
      const wasDragging = dragging;
      start = null;
      dragging = false;
      if (!wasDragging) return;
      actor.root.classList.remove('is-dragging');
      this.suppressClick = true;
      // The click that follows a drag arrives right away; forget the flag if it never does.
      window.setTimeout(() => (this.suppressClick = false), 80);
      const overBoat = !cancelled && this.isOverBoat(actor);
      this.handlers.onDrop(actor.item, overBoat ? 'boat' : 'bank');
    };
    actor.root.addEventListener('pointerup', (event) => finish(event, false));
    actor.root.addEventListener('pointercancel', (event) => finish(event, true));
  }

  private isOverBoat(actor: Actor): boolean {
    const spotSize = this.sizeOf(actor.item);
    const cx = actor.x + spotSize / 2;
    const cy = actor.y + spotSize / 2;
    const boat = this.layout.boat[this.view.boat];
    const reach = spotSize * 0.45;
    return (
      cx > boat.x - reach &&
      cx < boat.x + this.layout.hull.w + reach &&
      cy > boat.y + this.layout.pilot.dy - reach &&
      cy < boat.y + this.layout.hull.h + reach
    );
  }

  // -------------------------------------------------------------- layout --

  /** Fits the scene to the window, switching between the wide and tall designs as needed. */
  setFit(fit: Fit): void {
    this.scale = fit.scale;
    this.root.style.transform = `translate(${round(fit.offsetX)}px, ${round(fit.offsetY)}px) scale(${fit.scale})`;
    if (this.layout === fit.layout) return;

    this.layout = fit.layout;
    const layout = fit.layout;
    this.root.dataset.layout = layout.id;
    size(this.root, layout.width, layout.height);
    this.root.style.setProperty('--k', String(layout.goSize / 100));
    setArt(this.scenery, layout.id === 'land' ? landScenery(layout) : portScenery(layout));

    size(this.boatBack, layout.hull.w, layout.hull.h);
    size(this.boatFront, layout.hull.w, layout.hull.h);
    this.rim.style.left = `${layout.rim.dx}px`;
    this.rim.style.top = `${layout.rim.dy}px`;
    size(this.rim, layout.rim.w, layout.rim.h);
    this.rim.style.borderRadius = `${layout.rim.h / 2}px`;
    this.pilotHost.style.left = `${layout.pilot.dx}px`;
    this.pilotHost.style.top = `${layout.pilot.dy}px`;
    size(this.pilotHost, layout.pilot.size);
    size(this.go, layout.goSize);

    for (const item of this.passengers) {
      const spotSize = this.sizeOf(item);
      size(this.actors.get(item)!.root, spotSize);
      const ghost = this.ghosts.get(item)!;
      const spot = layout.spots[this.level.goalBank][item];
      size(ghost, spot.size);
      place(ghost, spot.x, spot.y);
      ghost.classList.toggle('is-mirrored', layout.mirrored[this.level.goalBank]);
    }
    this.snap();
  }

  private sizeOf(item: ItemId): number {
    return this.layout.spots.left[item].size;
  }

  private bankSpot(item: ItemId, bank: Bank): Spot {
    return this.layout.spots[bank][item];
  }

  private seatSpot(item: ItemId, boatBank: Bank): Spot {
    const spotSize = this.sizeOf(item);
    const boat = this.layout.boat[boatBank];
    const feet = boat.y + this.layout.seat.bottom - this.skin[item].seatLift * spotSize;
    return { x: boat.x + this.layout.seat.cx - spotSize / 2, y: feet - spotSize, size: spotSize };
  }

  private homeOf(item: ItemId): Spot {
    return this.view.aboard === item
      ? this.seatSpot(item, this.view.boat)
      : this.bankSpot(item, this.view.where[item]);
  }

  private moveActor(actor: Actor, x: number, y: number): void {
    actor.x = x;
    actor.y = y;
    place(actor.root, x, y);
  }

  private faceActor(actor: Actor, mirrored: boolean): void {
    actor.mirrored = mirrored;
    actor.turn.classList.toggle('is-mirrored', mirrored);
  }

  /** The way a passenger faces when nothing special is going on: toward the river. */
  private restingFace(item: ItemId): boolean {
    // A passenger in the boat keeps facing the way it boarded, which is the way the boat will go.
    return this.layout.mirrored[this.view.where[item]];
  }

  private placeBoat(bank: Bank): void {
    const boat = this.layout.boat[bank];
    place(this.boatBack, boat.x, boat.y);
    place(this.boatFront, boat.x, boat.y);
    this.placeGo(bank);
  }

  private placeGo(bank: Bank): void {
    const boat = this.layout.boat[bank];
    const offset = this.layout.go[bank];
    place(this.go, boat.x + offset.dx, boat.y + offset.dy);
    setArt(this.goArrow, arrowIcon(this.layout.goArrow[bank]));
  }

  /** Puts everything where the current view says it is, with no animation. */
  snap(view?: SceneView): void {
    if (view) this.view = { ...view, where: { ...view.where } };
    if (!this.layout) return;
    this.placeBoat(this.view.boat);
    for (const actor of this.actors.values()) {
      const home = this.homeOf(actor.item);
      this.moveActor(actor, home.x, home.y);
      this.syncActor(actor);
    }
    this.applyFacing();
    this.startBoatBob();
    this.refreshMarks();
    this.refreshLabels();
  }

  private syncActor(actor: Actor): void {
    const aboard = this.view.aboard === actor.item;
    actor.root.classList.toggle('is-aboard', aboard);
    this.setBob(actor, aboard);
  }

  // ---------------------------------------------------------------- bob --

  /**
   * All bobbing shares one clock (`startTime = 0`), so the hull, the farmer
   * and a passenger rise and fall together however late each one started.
   */
  private bob(node: Element): Animation | null {
    if (motion.calm) return null;
    const animation = animate(node, [{ transform: 'translateY(-1.5px)' }, { transform: 'translateY(2.5px)' }], {
      duration: 1500,
      iterations: Infinity,
      direction: 'alternate',
      easing: 'ease-in-out',
    });
    if (animation) animation.startTime = 0;
    return animation;
  }

  private boatBobs: Animation[] = [];

  private startBoatBob(): void {
    for (const animation of this.boatBobs) animation.cancel();
    this.boatBobs = [this.bob(this.boatBackBob), this.bob(this.boatFrontBob)].filter(
      (animation): animation is Animation => animation !== null,
    );
  }

  private setBob(actor: Actor, on: boolean): void {
    if (on && !actor.bobbing) actor.bobbing = this.bob(actor.bob);
    if (!on && actor.bobbing) {
      actor.bobbing.cancel();
      actor.bobbing = null;
    }
  }

  /** Call when the reduced-motion preference changes. */
  refreshMotion(): void {
    this.startBoatBob();
    for (const actor of this.actors.values()) {
      this.setBob(actor, false);
      this.syncActor(actor);
    }
  }

  // ------------------------------------------------------------- moving --

  private async hop(actor: Actor, to: Spot, mirrored: boolean): Promise<void> {
    const from = { x: actor.x, y: actor.y };
    this.moveActor(actor, to.x, to.y);
    this.faceActor(actor, mirrored);
    if (motion.calm) {
      await done(
        animate(actor.root, [{ transform: translate(from.x, from.y) }, { transform: translate(to.x, to.y) }], {
          duration: 140,
          easing: 'linear',
        }),
      );
      return;
    }
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const duration = Math.min(640, 400 + distance * 0.35);
    const height = this.layout.hop * Math.min(1, 0.45 + distance / 500);
    const travel = animate(
      actor.root,
      [
        { transform: translate(from.x, from.y), offset: 0 },
        { transform: translate(from.x, from.y), offset: 0.1, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        { transform: translate(to.x, to.y), offset: 0.88 },
        { transform: translate(to.x, to.y), offset: 1 },
      ],
      { duration },
    );
    animate(
      actor.pose,
      [
        { transform: 'translateY(0) scale(1, 1)', offset: 0 },
        { transform: 'translateY(0) scale(1.1, 0.88)', offset: 0.1, easing: 'ease-out' },
        { transform: `translateY(${-round(height)}px) scale(0.94, 1.08)`, offset: 0.5, easing: 'ease-in' },
        { transform: 'translateY(0) scale(1.14, 0.84)', offset: 0.88, easing: 'ease-out' },
        { transform: 'translateY(0) scale(1, 1)', offset: 1 },
      ],
      { duration },
    );
    await done(travel);
  }

  /** A passenger on the boat's bank hops into the boat. */
  async board(item: ItemId): Promise<void> {
    const actor = this.actors.get(item)!;
    this.view.aboard = item;
    actor.root.classList.add('is-aboard');
    this.refreshMarks();
    this.refreshLabels();
    await this.hop(actor, this.seatSpot(item, this.view.boat), this.restingFace(item));
    this.syncActor(actor);
  }

  /** The passenger in the boat hops out onto the bank the boat is at. */
  async unboard(item: ItemId): Promise<void> {
    const actor = this.actors.get(item)!;
    if (this.view.aboard === item) this.view.aboard = null;
    this.view.where[item] = this.view.boat;
    this.setBob(actor, false);
    this.refreshMarks();
    this.refreshLabels();
    await this.hop(actor, this.bankSpot(item, this.view.boat), this.restingFace(item));
    this.syncActor(actor);
  }

  /** One passenger hops out while another hops in. */
  async swap(leaving: ItemId, boarding: ItemId): Promise<void> {
    const out = this.unboard(leaving);
    const into = this.board(boarding);
    await Promise.all([out, into]);
  }

  /** The boat rows to the other bank, carrying whoever is aboard. */
  async cross(): Promise<void> {
    const from = this.view.boat;
    const to = otherBank(from);
    const start = this.layout.boat[from];
    const end = this.layout.boat[to];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const rider = this.view.aboard ? this.actors.get(this.view.aboard)! : null;

    this.view.boat = to;
    this.setGoVisible(false);
    this.refreshMarks();
    this.placeBoat(to);
    const riderFrom = rider ? { x: rider.x, y: rider.y } : null;
    if (rider) this.moveActor(rider, rider.x + dx, rider.y + dy);

    const duration = ms(this.layout.id === 'land' ? 1700 : 1400);
    const timing: KeyframeAnimationOptions = { duration, easing: 'cubic-bezier(0.45, 0.05, 0.35, 1)' };
    const slide = (node: Element, x: number, y: number) =>
      animate(node, [{ transform: translate(x, y) }, { transform: translate(x + dx, y + dy) }], timing);

    const animations = [slide(this.boatBack, start.x, start.y), slide(this.boatFront, start.x, start.y)];
    if (rider && riderFrom) animations.push(slide(rider.root, riderFrom.x, riderFrom.y));
    const now = document.timeline?.currentTime ?? null;
    for (const animation of animations) if (animation && now !== null) animation.startTime = now;

    this.showWake(from, start, dx, dy, duration);
    this.pilotHost.classList.add('is-rowing');
    await Promise.all(animations.map(done));
    this.pilotHost.classList.remove('is-rowing');
    this.refreshLabels();
  }

  private showWake(from: Bank, start: { x: number; y: number }, dx: number, dy: number, duration: number): void {
    if (motion.calm) return;
    const { hull } = this.layout;
    const wakeWidth = hull.w * 0.42;
    const wakeHeight = wakeWidth / 2;
    size(this.wake, wakeWidth, wakeHeight);
    const direction = this.layout.goArrow[from];
    this.wake.dataset.heading = direction;
    // The foam trails from the end of the hull that is leaving the bank.
    let x = start.x - wakeWidth * 0.8;
    let y = start.y + hull.h * 0.62;
    if (direction === 'left') x = start.x + hull.w - wakeWidth * 0.2;
    if (direction === 'up') {
      x = start.x + hull.w / 2 - wakeWidth / 2;
      y = start.y + hull.h * 0.95;
    }
    if (direction === 'down') {
      x = start.x + hull.w / 2 - wakeWidth / 2;
      y = start.y - wakeHeight * 0.2;
    }
    animate(
      this.wake,
      [
        { transform: translate(x, y), opacity: 0, offset: 0 },
        { transform: translate(x + dx * 0.2, y + dy * 0.2), opacity: 0.9, offset: 0.2 },
        { transform: translate(x + dx * 0.8, y + dy * 0.8), opacity: 0.9, offset: 0.8 },
        { transform: translate(x + dx, y + dy), opacity: 0, offset: 1 },
      ],
      { duration, easing: 'cubic-bezier(0.45, 0.05, 0.35, 1)' },
    );
  }

  /** Moves everything to a new view in one quick glide: used for undo, rewind and restart. */
  async glideTo(view: SceneView): Promise<void> {
    const before = {
      boat: this.layout.boat[this.view.boat],
      actors: new Map([...this.actors.values()].map((actor) => [actor.item, { x: actor.x, y: actor.y }])),
    };
    this.view = { ...view, where: { ...view.where } };
    const after = this.layout.boat[this.view.boat];
    this.placeBoat(this.view.boat);

    const timing: KeyframeAnimationOptions = { duration: ms(460), easing: 'cubic-bezier(0.3, 0, 0.2, 1)' };
    const animations: (Animation | null)[] = [];
    if (before.boat !== after) {
      for (const node of [this.boatBack, this.boatFront]) {
        animations.push(
          animate(
            node,
            [{ transform: translate(before.boat.x, before.boat.y) }, { transform: translate(after.x, after.y) }],
            timing,
          ),
        );
      }
    }
    for (const actor of this.actors.values()) {
      const from = before.actors.get(actor.item)!;
      const home = this.homeOf(actor.item);
      this.moveActor(actor, home.x, home.y);
      this.faceActor(actor, this.restingFace(actor.item));
      this.syncActor(actor);
      if (from.x !== home.x || from.y !== home.y) {
        animations.push(
          animate(actor.root, [{ transform: translate(from.x, from.y) }, { transform: translate(home.x, home.y) }], timing),
        );
      }
    }
    this.refreshMarks();
    this.refreshLabels();
    await Promise.all(animations.map(done));
  }

  /** Slides a dragged passenger back to where it belongs. */
  async settle(item: ItemId): Promise<void> {
    const actor = this.actors.get(item)!;
    const from = { x: actor.x, y: actor.y };
    const home = this.homeOf(item);
    if (from.x === home.x && from.y === home.y) return;
    this.moveActor(actor, home.x, home.y);
    await done(
      animate(actor.root, [{ transform: translate(from.x, from.y) }, { transform: translate(home.x, home.y) }], {
        duration: ms(260),
        easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
      }),
    );
  }

  /** A small friendly shake: "that one can't go right now". */
  shake(item: ItemId): void {
    const actor = this.actors.get(item)!;
    if (motion.calm) {
      animate(actor.pose, [{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }], { duration: 260 });
      return;
    }
    animate(
      actor.pose,
      [
        { transform: 'translateX(0) rotate(0)' },
        { transform: 'translateX(-7px) rotate(-4deg)' },
        { transform: 'translateX(7px) rotate(4deg)' },
        { transform: 'translateX(-5px) rotate(-3deg)' },
        { transform: 'translateX(4px) rotate(2deg)' },
        { transform: 'translateX(0) rotate(0)' },
      ],
      { duration: 420, easing: 'ease-in-out' },
    );
  }

  /** The Go button wobbles when it is tapped at a moment it can't be used. */
  nudgeGo(): void {
    if (motion.calm) return;
    animate(this.goFace, [{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }, { transform: 'scale(1)' }], {
      duration: 200,
    });
  }

  // -------------------------------------------------------------- moods --

  /** Shows (or clears) the pair that has been left alone together. */
  setTrouble(trouble: Trouble | null): void {
    this.trouble = trouble;
    for (const actor of this.actors.values()) {
      const role = trouble?.threat === actor.item ? 'threat' : trouble?.victim === actor.item ? 'victim' : null;
      actor.root.classList.toggle('is-threat', role === 'threat');
      actor.root.classList.toggle('is-victim', role === 'victim');
      if (!this.celebrating) setMood(actor.pose, this.troubleMood(actor));
    }
    if (!this.celebrating) setMood(this.pilotHost, trouble ? this.skin[this.pilot].asVictim : 'neutral');
    this.applyFacing();
    this.refreshMarks();
    this.refreshLabels();
  }

  private troubleMood(actor: Actor): Mood {
    if (this.trouble?.threat === actor.item) return actor.look.asThreat;
    if (this.trouble?.victim === actor.item) return actor.look.asVictim;
    return 'neutral';
  }

  /** Turns everyone the right way: toward the river, or toward the other half of a bad pair. */
  private applyFacing(): void {
    const trouble = this.celebrating ? null : this.trouble;
    for (const actor of this.actors.values()) {
      if (actor.root.classList.contains('is-dragging')) continue;
      const other =
        trouble?.threat === actor.item ? trouble.victim : trouble?.victim === actor.item ? trouble.threat : null;
      this.faceActor(
        actor,
        other ? this.facingToward(actor, this.troubleMood(actor), other) : this.restingFace(actor.item),
      );
    }
  }

  /** Whether to mirror a drawing so the look on its face lands on `other`. */
  private facingToward(actor: Actor, mood: Mood, other: ItemId): boolean {
    const gaze = actor.look.gaze[mood];
    if (!gaze) return this.restingFace(actor.item);
    const self = this.homeOf(actor.item);
    const target = this.homeOf(other);
    const toward = target.x + target.size / 2 - (self.x + self.size / 2);
    if (Math.abs(toward) < 1) return this.restingFace(actor.item);
    return gaze * toward < 0;
  }

  setCelebrating(on: boolean): void {
    this.celebrating = on;
    this.root.classList.toggle('is-celebrating', on);
    for (const actor of this.actors.values()) {
      setMood(actor.pose, on ? actor.look.celebrating : 'neutral');
      actor.root.classList.toggle('is-happy', on);
    }
    setMood(this.pilotHost, on ? this.skin[this.pilot].celebrating : 'neutral');
    this.pilotHost.classList.toggle('is-happy', on);
    this.refreshLabels();
  }

  // -------------------------------------------------------------- marks --

  /** Tells the scene how far down the window the top bar reaches, in screen pixels. */
  setTopBar(bottom: number, offsetY: number): void {
    this.safeTop = (bottom + 8 - offsetY) / this.scale;
    this.refreshMarks();
  }

  setGhosts(shown: boolean): void {
    for (const ghost of this.ghosts.values()) ghost.classList.toggle('is-shown', shown);
  }

  setGoVisible(shown: boolean): void {
    this.goShown = shown;
    this.go.classList.toggle('is-hidden', !shown);
    this.go.disabled = !shown;
    if (shown) this.refreshMarks();
  }

  setHint(step: HintStep | null): void {
    this.hint = step;
    this.refreshMarks();
    this.refreshLabels();
  }

  /** Taps and focus are switched off while a card is asking for attention. */
  setInteractive(on: boolean): void {
    this.interactive = on;
    this.root.inert = !on;
  }

  focusGo(): void {
    if (this.goShown) this.go.focus({ preventScroll: true });
  }

  /** Redraws the ring, badge and hint marks for the current view. */
  private refreshMarks(): void {
    if (!this.layout) return;
    const k = this.layout.goSize / 100;

    // The pair that can't be left together.
    const trouble = this.trouble;
    this.troubleRing.classList.toggle('is-shown', trouble !== null);
    this.troubleBadge.classList.toggle('is-shown', trouble !== null);
    if (trouble) {
      const a = this.homeOf(trouble.threat);
      const b = this.homeOf(trouble.victim);
      const pad = 16 * k;
      const left = Math.min(a.x, b.x) - pad;
      const top = Math.min(a.y, b.y) - pad;
      const right = Math.max(a.x + a.size, b.x + b.size) + pad;
      const bottom = Math.max(a.y + a.size, b.y + b.size) + pad;
      pin(this.troubleRing, left, top);
      size(this.troubleRing, right - left, bottom - top);
      this.troubleRing.style.borderRadius = `${Math.min(right - left, bottom - top) / 2}px`;
      const badge = 52 * k;
      size(this.troubleBadge, badge);
      pin(this.troubleBadge, right - 12 * k - badge / 2, top + 4 * k - badge / 2);
    }

    // The Go button glows once someone is sitting in the boat.
    this.go.classList.toggle('is-ready', this.view.aboard !== null && this.hint === null);
    this.go.classList.toggle('is-hinted', this.hint?.kind === 'go');

    // The hint marks.
    const hint = this.hint;
    const target = hint && hint.kind !== 'go' ? hint.item : null;
    this.hintRing.classList.toggle('is-shown', target !== null);
    this.hintSeat.classList.toggle('is-shown', target !== null);
    this.hintPath.classList.toggle('is-shown', target !== null);
    this.hintArrow.classList.toggle('is-shown', hint !== null);
    for (const actor of this.actors.values()) actor.root.classList.toggle('is-hinted', actor.item === target);
    if (!hint) return;

    const badge = 56 * k;
    size(this.hintArrow, badge);
    if (hint.kind === 'go') {
      const boat = this.layout.boat[this.view.boat];
      const offset = this.layout.go[this.view.boat];
      const goSize = this.layout.goSize;
      pin(this.hintArrow, boat.x + offset.dx + goSize / 2 - badge / 2, boat.y + offset.dy - badge - 22 * k);
      return;
    }

    const from = this.homeOf(hint.item);
    const to =
      hint.kind === 'board' ? this.seatSpot(hint.item, this.view.boat) : this.bankSpot(hint.item, this.view.boat);
    const ring = from.size * 1.5;
    const cx = from.x + from.size / 2;
    const cy = from.y + from.size / 2;
    size(this.hintRing, ring);
    pin(this.hintRing, cx - ring / 2, cy - ring / 2);
    pin(this.hintArrow, cx - badge / 2, Math.max(this.safeTop, cy - ring / 2 - badge - 12 * k));

    const seatW = to.size * 0.84;
    const seatH = to.size * 0.67;
    const seatCx = to.x + to.size / 2;
    const seatCy = to.y + to.size * 0.48;
    size(this.hintSeat, seatW, seatH);
    pin(this.hintSeat, seatCx - seatW / 2, seatCy - seatH / 2);
    this.drawHintPath({ cx, cy, half: from.size / 2 }, { cx: seatCx, cy: seatCy, rx: seatW / 2, ry: seatH / 2 }, k);
  }

  /** A dotted path from the piece to tap to the place it should end up. */
  private drawHintPath(
    from: { cx: number; cy: number; half: number },
    to: { cx: number; cy: number; rx: number; ry: number },
    k: number,
  ): void {
    const below = to.cy > from.cy;
    const side = to.cx > from.cx ? 1 : -1;
    const startX = from.cx - side * from.half * 0.15;
    const startY = from.cy + (below ? 1 : -1) * (from.half + 8 * k);
    // Arrive at the side of the target if there is room to come in sideways, otherwise from above or below.
    const sideways = Math.abs(to.cx - startX) > to.rx + 30 * k;
    const endX = sideways ? to.cx - side * (to.rx + 10 * k) : to.cx;
    const endY = sideways ? to.cy - (below ? 1 : -1) * to.ry * 0.2 : to.cy - (below ? 1 : -1) * (to.ry + 10 * k);
    const controlX = sideways ? startX : (startX + endX) / 2;
    const controlY = sideways ? endY : (startY + endY) / 2;

    const angle = Math.atan2(endY - controlY, endX - controlX);
    const barb = 20 * k;
    const wing = (offset: number) =>
      `${round(endX - barb * Math.cos(angle + offset))} ${round(endY - barb * Math.sin(angle + offset))}`;

    const { width, height } = this.layout;
    setArt(
      this.hintPath,
      `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" overflow="visible" focusable="false">
<g fill="none" stroke="#FFFFFF" stroke-width="${round(6 * k)}" stroke-linecap="round" stroke-linejoin="round">
<path class="hint-dots" d="M${round(startX)} ${round(startY)} Q${round(controlX)} ${round(controlY)} ${round(endX)} ${round(endY)}" stroke-dasharray="1 ${round(14 * k)}"/>
<path d="M${wing(0.55)} L${round(endX)} ${round(endY)} L${wing(-0.55)}"/>
</g></svg>`,
    );
  }

  // ------------------------------------------------------------- labels --

  /** Screen-reader names for everything tappable, in the current language. */
  refreshLabels(): void {
    this.root.setAttribute('aria-label', say('scene'));
    this.pilotHost.setAttribute('aria-label', itemName(this.pilot, true));
    this.boatFront.setAttribute('aria-label', say('boat'));
    const back = this.view.boat === this.level.goalBank;
    this.go.setAttribute('aria-label', say(back ? 'goBack' : 'goAcross'));
    this.goLabel.textContent = say('go');

    for (const actor of this.actors.values()) {
      const item = actor.item;
      const names = { Item: itemName(item, true), item: itemName(item) };
      let label: string;
      if (this.trouble?.threat === item) {
        label = say('eyeing', { ...names, other: itemName(this.trouble.victim) });
      } else if (this.trouble?.victim === item) {
        label = say('worried', names);
      } else if (this.hint && this.hint.kind !== 'go' && this.hint.item === item) {
        label = say(this.hint.kind === 'board' ? 'hintBoard' : 'hintUnboard', names);
      } else if (this.view.aboard === item) {
        label = say('inBoat', names);
      } else if (this.view.where[item] === this.view.boat) {
        label = say('onBoatBank', names);
      } else {
        label = say('onFarBank', names);
      }
      actor.root.setAttribute('aria-label', label);
    }
  }

  // ------------------------------------------------------------ queries --

  /** Where the warning ring is on screen, so the card can point at it. */
  troubleRect(): DOMRect | null {
    return this.trouble ? this.troubleRing.getBoundingClientRect() : null;
  }
}
