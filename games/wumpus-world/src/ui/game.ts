/**
 * The game: what the child has done, what each tap means, and keeping the
 * cave, the notebook, the top bar, the dock and the message slot in step.
 *
 * The rules, the notebook's reasoning, the hints and the map's table are in
 * logic/; the drawing and movement are in scene.ts and notebook.ts; the
 * cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, writePhrases, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { icons } from '../art/icons';
import { CAVE_RIGHT, pageSymbols, symbolPic } from '../art/scenery';
import { plural, raw, roomName, say, type StringKey } from '../i18n';
import { sameRoom, treasureRoom, type Room } from '../logic/grid';
import {
  canLook,
  clueAt,
  climbBack,
  crossOut,
  enter,
  fitting,
  foundIn,
  frontier,
  hintFor,
  isFrontier,
  isVisited,
  pending,
  sortingRound,
  startHunt,
  verdictOf,
  walkBack,
  type Hunt,
} from '../logic/hunt';
import { caveAt, levelById, nextLevel, type Cave, type Level } from '../logic/levels';
import { holdsIn, type Clue, type Kind, type Verdict } from '../logic/notebook';
import { loadProgress, nextCaveIndex, recordWin, saveProgress, type Progress } from '../logic/progress';
import { Sound } from './audio';
import { caption, hintCard, oopsCard, winCard, type CaptionIcon } from './cards';
import { MapView } from './mapView';
import { Notebook, verdictTone, verdictWords, type NotebookView } from './notebook';
import { Scene, type SceneView } from './scene';

interface Oops {
  readonly room: Room;
  readonly kind: Kind;
  readonly verdict: Verdict;
}

interface Won {
  readonly gems: number;
  readonly steps: number;
  readonly maybe: number;
}

type Mode = 'wide' | 'portrait' | 'short';

/** How the scene is cropped in each layout: in portrait and short landscape, to the hill, so the rooms stay big. */
const VIEWBOX: Record<Mode, string> = {
  wide: '0 0 1200 590',
  portrait: '96 88 588 494',
  short: '84 36 612 548',
};

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly notebook: Notebook;
  private readonly mapView = new MapView();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private caveIndex = nextCaveIndex(this.progress, this.level);
  private cave: Cave = caveAt(this.level, this.caveIndex);
  private hunt: Hunt = startHunt(this.level, this.cave);
  /** The hunts before each step, for Undo. */
  private history: Hunt[] = [];
  private picked: Room | null = null;
  private hint: 0 | 1 | 2 = 0;
  private oops: Oops | null = null;
  private won: Won | null = null;
  /** One of the notebook's short notes, or a level's introduction, until the next thing happens. */
  private note: { key: StringKey; icon: CaptionIcon } | null = null;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';
  /** While the notebook crosses pictures out by itself: what it showed before. */
  private shownCrossed: readonly boolean[] | null = null;
  /** The room just entered, and when: its clue shows a beat after it lights up. */
  private fresh: { room: Room; at: number } | null = null;
  /** Where Pip stands while he climbs back out of a room found the hard way. */
  private pipAt: Room | null = null;
  /** Set while Pip walks into a new room: level 1's captions wait for him. */
  private stepping = false;
  /** The hunt as it started, so Restart knows when there is nothing to restart. */
  private pristine: Hunt = this.hunt;

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'img' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly hiddenItems = el('span', 'items');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly goButton = button('toy go dim', 'go');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly mapBackButton = button('toy pill primary', 'mapBack');
  // The stage: the scene, the map, and the side column with the message slot and the notebook.
  private readonly stage = el('section', 'stagewrap');
  private readonly side = el('div', 'side');
  private readonly slot = el('div', 'slot');
  private readonly live = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene((room) => void this.tapRoom(room));
    this.notebook = new Notebook((id) => this.tapPicture(id));
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']), el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']));
      node.addEventListener('click', () => this.chooseLang(lang));
      return node;
    });
    this.build(host);
    this.wire();

    watchMotionPreference(() => this.render());
    onLangChange(() => this.applyLang());
    if (canFullscreen()) {
      this.showFullscreen();
      onFullscreenChange(() => this.showFullscreen());
    }
    this.scene.setLevel(this.level.size);
    this.startNote();
    this.applyLang();
    this.layout();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const defs = fragment(`<svg class="defs" aria-hidden="true" focusable="false"><defs>${pageSymbols()}</defs></svg>`);

    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    setArt(logo, symbolPic('tc-logo'));
    brand.append(logo, this.heading);
    this.counter.append(this.counterLabel, this.hiddenItems);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    this.side.append(this.slot, this.notebook.element);
    this.stage.append(sceneBox, this.mapView.element, this.side);

    const dock = el('footer', 'dock');
    const play = el('div', 'dock-game');
    const left = el('div', 'grp');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    left.append(this.undoButton, this.restartButton);
    this.goButton.append(fragment(icons.steps), el('span', 'lbl'));
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const right = el('div', 'grp right');
    right.append(this.hintButton);
    play.append(left, this.goButton, right);
    const mapDock = el('div', 'dock-map');
    this.mapBackButton.append(fragment(icons.back), el('span', 'lbl'));
    mapDock.append(this.mapView.legend, this.mapBackButton);
    dock.append(play, mapDock);

    this.root.append(defs, hud, this.stage, dock, this.live);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => this.undo());
    this.restartButton.addEventListener('click', () => this.restart());
    this.goButton.addEventListener('click', () => void this.go());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.mapBackButton.addEventListener('click', () => this.closeMap());
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) void this.cardAction(target.dataset.act ?? '');
    });
    // Any tap or key wakes the sound up (browsers only allow it after one).
    this.root.addEventListener('pointerdown', () => {
      this.usingKeys = false;
      this.sound.unlock();
    });
    document.addEventListener('keydown', (event) => this.onKey(event));
    window.addEventListener('resize', () => this.layout());
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => this.layout()).observe(this.stage);
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key !== 'Shift') this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      void this.escape();
      return;
    }
    if (this.screen !== 'play') return;
    if (event.key === 'g' || event.key === 'G') {
      event.preventDefault();
      void this.go();
    }
  }

  // ------------------------------------------------------------------ taps on the cave

  private async tapRoom(room: Room): Promise<void> {
    if (this.busy || this.screen !== 'play') return;
    this.sound.unlock();
    if (this.won) return;
    if (this.oops) {
      this.refuse(room);
      return;
    }
    if (sameRoom(room, this.hunt.at)) {
      this.scene.hopPip();
      this.announce(this.roomLabel(room));
      return;
    }
    const check = canLook(this.hunt, room);
    if (check === 'visited') {
      await this.walkBackTo(room);
      return;
    }
    if (check === 'sorting') {
      this.refuse(room);
      this.notebook.shakePrompt();
      this.announce(say('saySortFirst'));
      return;
    }
    if (check !== 'ok') {
      this.refuse(room);
      this.announce(say(check === 'found' ? 'sayFound' : 'sayFar'));
      return;
    }
    if (sameRoom(this.picked, room)) {
      await this.go();
      return;
    }
    this.pick(room);
  }

  /** A tap that can't do anything: a small friendly shake, and that's all. */
  private refuse(room: Room): void {
    this.scene.shakeRoom(room);
    this.sound.play('boing');
  }

  /** Look at a dark room: the lamp shines on it, and the notebook checks it in every picture. */
  private pick(room: Room): void {
    this.picked = room;
    this.hint = 0;
    this.note = null;
    this.sound.play('look');
    const verdict = verdictOf(this.hunt, room);
    const tone = verdictTone(verdict);
    window.setTimeout(() => {
      if (sameRoom(this.picked, room)) this.sound.play(tone === 'safe' ? 'sure' : tone === 'maybe' ? 'maybe' : 'danger');
    }, motion.calm ? 0 : 260);
    this.render();
    const { key, vars } = verdictWords(verdict, this.level.rumbles);
    this.announce(say('sayPicked', { room: roomName(room, true), verdict: say(key, vars) }));
  }

  private async walkBackTo(room: Room): Promise<void> {
    const walked = walkBack(this.hunt, room);
    if (!walked) return;
    this.picked = null;
    this.hint = 0;
    this.note = null;
    await this.during(async () => {
      this.render();
      await this.scene.walk(walked.route, 'middle', undefined, () => this.sound.play('step'));
      this.hunt = walked.hunt;
      this.render();
    });
    this.announce(say('sayWalk', { room: roomName(room) }));
    if (this.usingKeys) this.scene.focusRoom(room);
  }

  /** Runs an animation with input paused, so taps can't pile up mid-move. */
  private async during(work: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.root.dataset.busy = 'true';
    try {
      await work();
    } finally {
      this.busy = false;
      delete this.root.dataset.busy;
      this.render();
    }
  }

  // ------------------------------------------------------------------ stepping in

  private async go(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.won || this.oops) return;
    const room = this.picked;
    if (!room || canLook(this.hunt, room) !== 'ok') {
      this.sound.play('boing');
      return;
    }
    const step = enter(this.hunt, room);
    if (!step) return;
    const before = this.hunt;
    this.history.push(before);
    this.picked = null;
    this.hint = 0;
    this.note = null;
    const from = step.route[step.route.length - 2];
    const end = step.outcome === 'fell' ? 'pit' : step.outcome === 'woke' ? 'edge' : step.outcome === 'treasure' ? 'chest' : 'middle';
    this.stepping = true;
    await this.during(async () => {
      this.render();
      await this.scene.walk(
        step.route,
        end,
        () => {
          // Pip steps through the doorway: the room lights up.
          if (step.outcome === 'fell' || step.outcome === 'woke') {
            this.oops = { room, kind: step.outcome === 'fell' ? 'hole' : 'rumbles', verdict: step.verdict };
            this.hunt = step.hunt;
            this.pipAt = room;
          } else {
            this.hunt = step.hunt;
            this.shownCrossed = before.crossed;
            this.fresh = { room, at: performance.now() };
          }
          this.render();
          this.scene.revealRoom(room, from);
        },
        () => this.sound.play('step'),
      );
      this.stepping = false;
      if (step.outcome === 'fell' || step.outcome === 'woke') {
        this.pipAt = null;
        this.render();
        if (step.outcome === 'fell') {
          this.sound.play('fall');
          await this.scene.dropIn();
        } else {
          this.sound.play('grumble');
        }
        this.announce(this.slotText(true));
        return;
      }
      this.render();
      if (step.outcome === 'treasure') return;
      const clue = clueAt(this.hunt, room)!;
      await wait(motion.calm ? 0 : 520);
      if (clue.breeze) this.sound.play('breeze');
      if (clue.snore) window.setTimeout(() => this.sound.play('snore'), clue.breeze ? 500 : 0);
      // Level 2 says once, at its first clue, that the notebook now crosses out by itself.
      const clues = this.hunt.facts.filter((fact) => fact.kind === 'visit').length;
      if (this.level.id === 2 && clues === 2) this.note = { key: 'capSelf', icon: 'book' };
      if (step.crossed.length) {
        await wait(motion.calm ? 0 : 500);
        this.render();
        await this.notebook.cascade(step.crossed, true, (delays) => {
          if (!motion.calm) this.sound.puffs(delays);
        });
      }
      this.shownCrossed = null;
      this.render();
      this.announce(`${this.clueWords(clue)} ${this.leftWords()}`);
    });
    if (step.outcome === 'treasure') await this.win();
    else if (this.usingKeys) this.focusNext();
  }

  /** Climb back, Tiptoe back: Pip returns to the room he came from, and the notebook crosses out what disagrees. */
  private async climbBack(): Promise<void> {
    const oops = this.oops;
    if (!oops || this.busy) return;
    const result = climbBack(this.hunt);
    await this.during(async () => {
      this.oops = null;
      this.pipAt = oops.room;
      this.sound.play('climb');
      this.shownCrossed = this.hunt.crossed;
      this.render();
      this.pipAt = null;
      await this.scene.walk([oops.room, this.hunt.at], 'middle');
      this.hunt = result.hunt;
      this.note = { key: oops.kind === 'hole' ? 'knownHole' : 'knownMon', icon: 'book' };
      this.render();
      await this.notebook.cascade(result.ids, !this.level.crossOutByHand, (delays) => {
        if (!motion.calm) this.sound.puffs(delays);
      });
      this.shownCrossed = null;
      this.render();
    });
    this.announce(`${say(oops.kind === 'hole' ? 'knownHole' : 'knownMon')} ${this.leftWords()}`);
    if (this.usingKeys) this.focusNext();
  }

  // ------------------------------------------------------------------ the notebook

  private tapPicture(id: number): void {
    if (this.busy || this.screen !== 'play' || this.oops || this.won) return;
    if (!this.sorting()) return;
    const result = crossOut(this.hunt, id);
    if (result.result === 'already') return;
    this.hint = 0;
    if (result.result === 'fits') {
      this.note = { key: 'fitsNote', icon: 'book' };
      this.sound.play('keep');
      this.render();
      this.notebook.wiggle(id);
      this.announce(say('sayFits'));
      return;
    }
    this.hunt = result.hunt;
    this.note = null;
    this.sound.play('puff');
    this.render();
    this.notebook.puff(id);
    const left = pending(this.hunt).length;
    this.announce(left ? say('sayCrossed', { k: left }) : say('sayCrossedDone', { m: this.holeCount() }));
    if (this.usingKeys) {
      const next = this.notebook.element.querySelector<HTMLElement>('.cv.tap');
      if (next) next.focus();
      else this.focusNext();
    }
  }

  /** Level 1, pictures waiting to be crossed out, nothing else going on. */
  private sorting(): boolean {
    return this.level.crossOutByHand && !this.oops && !this.won && !this.hunt.won && pending(this.hunt).length > 0;
  }

  private holeCount(): number {
    return fitting(this.hunt).filter((picture) => picture.kind === 'hole').length;
  }

  // ------------------------------------------------------------------ undo, restart, hint

  private undo(): void {
    if (this.busy || this.screen !== 'play' || this.won) return;
    const before = this.history.pop();
    if (!before) {
      this.sound.play('boing');
      this.announce(say('sayNothing'));
      return;
    }
    this.hunt = before;
    this.oops = null;
    this.picked = null;
    this.hint = 0;
    this.note = null;
    this.sound.play('undo');
    this.render();
    this.announce(say('sayUndo'));
  }

  private restart(sound = true): void {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    this.begin();
    if (sound) this.sound.play('restart');
    this.announce(`${say('sayRestart')} ${this.startWords()}`);
  }

  /** Starts the current cave from the way in. */
  private begin(): void {
    this.hunt = startHunt(this.level, this.cave);
    this.pristine = this.hunt;
    this.history = [];
    this.picked = null;
    this.hint = 0;
    this.oops = null;
    this.shownCrossed = null;
    this.fresh = null;
    this.stepping = false;
    this.leaveWin();
    this.startNote();
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.focusNext();
  }

  /** Level 2 starts by introducing Rumbles. */
  private startNote(): void {
    this.note = this.level.id === 2 ? { key: 'capRumbles', icon: 'book' } : null;
  }

  private askHint(): void {
    if (this.busy || this.screen !== 'play' || this.won || this.oops) return;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    this.note = null;
    if (this.hint === 1) this.sound.play('hint');
    if (this.hint === 2) this.sound.play('reveal');
    this.render();
    if (this.hint) this.announce(this.slotText());
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.oops) await this.climbBack();
    else if (this.hint || this.picked || this.note) {
      this.hint = 0;
      this.picked = null;
      this.note = null;
      this.render();
    }
  }

  // ------------------------------------------------------------------ winning, levels, the map

  private async win(): Promise<void> {
    const result = recordWin(this.progress, this.level, this.caveIndex, this.hunt.maybe);
    this.progress = result.progress;
    saveProgress(this.progress);
    const wasLit = (room: Room) => isVisited(this.hunt, room) || foundIn(this.hunt, room) !== null;
    this.won = { gems: result.gems, steps: this.hunt.steps, maybe: this.hunt.maybe };
    this.hint = 0;
    this.note = null;
    await this.during(async () => {
      this.render();
      this.sound.win(result.gems);
      const view = this.scene.view;
      if (view) await this.scene.celebrate(view, wasLit);
    });
    this.announce(say('sayWin', { s: this.hunt.steps - this.hunt.maybe, m: this.hunt.maybe }));
    if (this.usingKeys) (this.slot.querySelector<HTMLElement>('[data-act="next"]') ?? this.slot.querySelector<HTMLElement>('[data-act="again"]'))?.focus();
  }

  private leaveWin(): void {
    if (!this.won) return;
    this.won = null;
    this.scene.calmDown();
  }

  private async cardAction(act: string): Promise<void> {
    this.sound.unlock();
    if (act === 'climbBack') await this.climbBack();
    else if (act === 'again') this.goTo(this.level, nextCaveIndex(this.progress, this.level));
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) this.goTo(next, nextCaveIndex(this.progress, next));
    }
  }

  private goTo(level: Level, caveIndex: number): void {
    if (this.busy) return;
    const newLevel = level.id !== this.level.id;
    this.level = level;
    this.caveIndex = caveIndex;
    this.cave = caveAt(level, caveIndex);
    if (this.screen === 'map') this.closeMap(false);
    this.scene.setLevel(level.size);
    this.scene.setTitle(this.sceneTitle());
    this.sound.play(newLevel ? 'open' : 'restart');
    this.begin();
    this.layout();
    this.announce(`${say('level', { l: level.id, n: level.size })} ${this.startWords()}`);
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.sound.play('open');
    this.render();
    this.mapView.show(this.level, this.cave, this.hunt.facts);
    if (this.usingKeys) this.mapBackButton.focus();
  }

  private closeMap(sound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    if (sound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    this.layout();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus();
  }

  // ------------------------------------------------------------------ settings

  private chooseLang(lang: Lang): void {
    this.sound.play('blip');
    setLang(lang);
  }

  private toggleMute(): void {
    this.sound.setMuted(!this.sound.muted);
    this.sound.play('blip');
    this.showMute();
  }

  private showMute(): void {
    const muted = this.sound.muted;
    setArt(this.muteButton, muted ? icons.soundOff : icons.soundOn);
    this.muteButton.setAttribute('aria-pressed', String(muted));
    this.muteButton.setAttribute('aria-label', say(muted ? 'soundOff' : 'soundOn'));
    this.muteButton.classList.toggle('is-off', muted);
  }

  private showFullscreen(): void {
    const on = isFullscreen();
    this.fullButton.hidden = false;
    setArt(this.fullButton, on ? icons.fullscreenExit : icons.fullscreenEnter);
    this.fullButton.setAttribute('aria-label', say(on ? 'fullscreenExit' : 'fullscreenEnter'));
    this.fullButton.setAttribute('aria-pressed', String(on));
  }

  private sceneTitle(): string {
    return say('sceneAlt', { n: this.level.size, mon: this.level.rumbles ? say('sceneMon') : '' });
  }

  private applyLang(): void {
    const lang = getLang();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = say('docTitle');
    this.root.dataset.lang = lang;
    writePhrases(this.heading, raw('title'));
    writePhrases(this.counterLabel, raw('hidden'));
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const label = (node: HTMLButtonElement, key: StringKey) => {
      node.setAttribute('aria-label', say(key));
      const words = node.querySelector('.lbl');
      if (words) words.textContent = say(key);
    };
    label(this.undoButton, 'undo');
    label(this.restartButton, 'restart');
    label(this.hintButton, 'hint');
    label(this.goButton, 'go');
    label(this.mapBackButton, 'back');
    this.mapBackButton.removeAttribute('aria-label');
    this.scene.shh = say('shh');
    this.scene.setTitle(this.sceneTitle());
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
    this.layout();
  }

  // ------------------------------------------------------------------ layout

  private mode(): Mode {
    if (matchMedia('(max-aspect-ratio: 4/5)').matches) return 'portrait';
    if (matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)').matches) return 'short';
    return 'wide';
  }

  /**
   * Crops the scene for the layout, and on tablets and laptops starts the side
   * column (the message slot and the notebook) just past the cave.
   */
  private layout(): void {
    const mode = this.mode();
    this.root.dataset.mode = mode;
    this.scene.svg.setAttribute('viewBox', VIEWBOX[mode]);
    if (mode === 'wide') {
      const ctm = this.scene.svg.getScreenCTM();
      const box = this.stage.getBoundingClientRect();
      if (ctm && box.width) this.root.style.setProperty('--sideL', `${Math.round(ctm.a * CAVE_RIGHT + ctm.e - box.left)}px`);
    } else {
      this.root.style.removeProperty('--sideL');
    }
    this.notebook.measure();
    if (this.screen === 'map') this.mapView.fit();
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private render(): void {
    const playing = this.screen === 'play';
    this.root.dataset.screen = playing ? 'play' : 'map';
    this.root.dataset.level = String(this.level.id);
    const hint = playing && !this.won && !this.oops && this.hint ? hintFor(this.hunt) : null;
    const sorting = this.sorting();

    // Top bar: what is hidden in this cave.
    let items = `<span class="it">${symbolPic('tc-hole')}<i>×</i><b>${this.level.holes}</b></span>`;
    if (this.level.rumbles) items += `<span class="it">${symbolPic('tc-rum')}<i>×</i><b>1</b></span>`;
    setArt(this.hiddenItems, items);
    this.counter.setAttribute(
      'aria-label',
      say('hiddenLbl', {
        h: this.level.holes === 1 ? say('hiddenHole') : say('hiddenHoles', { h: this.level.holes }),
        m: this.level.rumbles ? say('hiddenMon') : '',
      }),
    );

    // Dock: Go is dim until a room is picked, then orange and bouncing.
    const ready = playing && !this.won && !this.oops && this.picked !== null && canLook(this.hunt, this.picked) === 'ok';
    this.goButton.classList.toggle('dim', !ready);
    this.goButton.classList.toggle('ready', ready && !this.busy);
    this.goButton.setAttribute('aria-label', ready ? say('goRoom', { room: roomName(this.picked!) }) : say('go'));
    this.goButton.setAttribute('aria-disabled', String(!ready));
    this.undoButton.disabled = Boolean(this.won) || this.history.length === 0;
    this.restartButton.disabled = this.hunt === this.pristine && !this.oops && !this.won;
    this.hintButton.disabled = Boolean(this.won) || Boolean(this.oops);
    this.hintButton.classList.toggle('is-active', this.hint > 0);

    const freshAge = this.fresh ? performance.now() - this.fresh.at : Infinity;
    const view: SceneView = {
      size: this.level.size,
      cave: this.cave,
      clueOf: (room) => clueAt(this.hunt, room),
      found: (room) => foundIn(this.hunt, room),
      frontier: (room) => !this.won && isFrontier(this.hunt, room),
      at: this.pipAt ?? this.hunt.at,
      oops: this.oops ? { room: this.oops.room, kind: this.oops.kind } : null,
      picked: this.picked,
      won: Boolean(this.won),
      hint: hint && hint.phase === 'room' && this.hint === 2 ? hint.room : null,
      canTap: (room) => this.canTap(room),
      label: (room) => this.roomLabel(room),
      fresh: this.fresh && freshAge < 1400 ? this.fresh.room : null,
      freshAge,
    };
    this.scene.draw(view);

    // The notebook.
    const showNotebook = playing && !this.won;
    this.notebook.element.hidden = !showNotebook;
    if (showNotebook) {
      const notebookView: NotebookView = {
        level: this.level,
        facts: this.hunt.facts,
        crossed: this.shownCrossed ?? this.hunt.crossed,
        sorting,
        prompt: sorting ? this.prompt() : null,
        check: !sorting && !this.oops && this.picked ? this.picked : null,
        verdict: !sorting && !this.oops && this.picked ? verdictOf(this.hunt, this.picked) : null,
        glow: hint && hint.phase === 'sort' && this.hint === 2 ? hint.picture : null,
      };
      this.notebook.render(notebookView);
    }
    this.renderSlot(hint);
  }

  private canTap(room: Room): boolean {
    if (this.won || this.oops || this.screen !== 'play') return false;
    if (sameRoom(room, this.hunt.at)) return false;
    return isVisited(this.hunt, room) || isFrontier(this.hunt, room);
  }

  /** The prompt under the lists while crossing out by hand. */
  private prompt(): { key: StringKey; vars?: Record<string, number> } {
    const { total, left } = sortingRound(this.hunt);
    const last = this.hunt.facts[this.hunt.facts.length - 1];
    if (left === total && last.kind === 'visit') {
      const base: StringKey = last.clue.breeze ? 'promptBreeze' : 'promptCalm';
      return { key: plural(base, left), vars: { k: left } };
    }
    return { key: plural('promptLeft', left), vars: { k: left } };
  }

  /** "Row 1, room 2: visited, a breeze": where the room is and what is known about it. */
  private roomLabel(room: Room): string {
    const parts: string[] = [];
    const clue = clueAt(this.hunt, room);
    const shown = this.won ? holdsIn(this.cave, room) : foundIn(this.hunt, room);
    if (sameRoom(room, this.hunt.at) && !this.oops) parts.push(say('stPip'));
    if (sameRoom(room, treasureRoom(this.level.size))) parts.push(say('stGold'));
    if (shown === 'hole') parts.push(say('stHole'));
    else if (shown === 'rumbles') parts.push(say('stMon'));
    else if (clue) parts.push(this.clueState(clue));
    else if (!this.won) parts.push(say(sameRoom(this.picked, room) ? 'stPicked' : isFrontier(this.hunt, room) ? 'stLook' : 'stDark'));
    return say('roomLbl', { r: room[0] + 1, c: room[1] + 1, s: parts.join(getLang() === 'zh' ? '，' : ', ') });
  }

  private clueState(clue: Clue): string {
    if (clue.breeze && clue.snore) return say('stBoth');
    if (clue.breeze) return say('stBreeze');
    if (clue.snore) return say('stSnore');
    return say(this.level.rumbles ? 'stCalmMon' : 'stCalm');
  }

  private clueWords(clue: Clue): string {
    if (clue.breeze && clue.snore) return say('sayClueBoth');
    if (clue.breeze) return say('sayClueBreeze');
    if (clue.snore) return say('sayClueSnore');
    return say(this.level.rumbles ? 'sayClueQuiet' : 'sayClueCalm');
  }

  private leftWords(): string {
    const standing = fitting(this.hunt);
    const holes = standing.filter((picture) => picture.kind === 'hole').length;
    if (!this.level.rumbles) return say(holes === 1 ? 'sayLeft1' : 'sayLeft', { m: holes });
    return say('sayLeftBoth', { h: holes, r: standing.length - holes });
  }

  private startWords(): string {
    return say('sayStart', { clue: this.clueWords(clueAt(this.hunt, this.hunt.at)!) });
  }

  private renderSlot(hint: ReturnType<typeof hintFor> | null): void {
    let key = '';
    let build: (() => HTMLElement) | null = null;
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.oops) {
      const oops = this.oops;
      key = `oops-${oops.kind}-${oops.room}`;
      build = () => oopsCard(oops.kind, oops.verdict);
    } else if (this.won) {
      const won = this.won;
      key = `win-${won.gems}-${won.steps}-${won.maybe}`;
      build = () => winCard({ gems: won.gems, steps: won.steps, maybe: won.maybe, hasNext: nextLevel(this.level) !== null });
    } else if (this.hint && hint) {
      const which = this.hintKey(hint);
      key = `hint-${which}`;
      build = () => hintCard(which);
    } else if (this.note) {
      const note = this.note;
      key = `note-${note.key}`;
      build = () => caption(note.key, undefined, note.icon);
    } else if (this.level.crossOutByHand && !this.stepping) {
      const sorting = this.sorting();
      if (this.hunt.facts.length === 1 && sorting) {
        key = 'capStart';
        build = () => caption('capStart');
      } else if (!sorting && !this.picked) {
        const holes = this.holeCount();
        key = `sorted-${holes}`;
        build = () => caption(holes === 1 ? 'sorted1' : 'sortedN', { m: holes }, 'book');
      }
    }
    key = `${getLang()}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? (card.className.split(' ').pop() ?? '') : '';
    if (card && this.usingKeys && card.querySelector('button')) card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    this.layoutSoon();
  }

  private hintKey(hint: ReturnType<typeof hintFor>): StringKey {
    if (hint.phase === 'sort') {
      if (this.hint === 1) return hint.breeze ? 'hint1Sort' : 'hint1SortCalm';
      return hint.why === 'missing' ? 'hint2SortBreeze' : hint.why === 'extra' ? 'hint2SortCalm' : 'hint2SortHere';
    }
    return this.hint === 1 ? 'hint1' : 'hint2';
  }

  /** The words in the slot, for the live region (without the buttons' words, which are read when focused). */
  private slotText(withoutButtons = false): string {
    const parts = Array.from(this.slot.querySelectorAll<HTMLElement>(withoutButtons ? 'h2, p' : 'h2, p, .caption > span'));
    const text = parts.length ? parts.map((part) => part.textContent ?? '').join(' ') : (this.slot.textContent ?? '');
    return text.replace(/\s+/g, ' ').trim();
  }

  private layoutFrame = 0;

  /** The slot changed size: the notebook may now fit a different number of pictures. */
  private layoutSoon(): void {
    cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame = requestAnimationFrame(() => this.notebook.measure());
  }

  /** With the keyboard, keeps focus in the cave: the hint's room, or a room Pip can go to. */
  private focusNext(): void {
    if (!this.usingKeys || this.won) return;
    const sortable = this.notebook.element.querySelector<HTMLElement>('.cv.tap');
    if (sortable) {
      sortable.focus();
      return;
    }
    const target = frontier(this.hunt)[0];
    if (target) this.scene.focusRoom(target);
  }

  private announce(text: string): void {
    this.live.textContent = '';
    window.setTimeout(() => (this.live.textContent = text), 30);
  }
}
