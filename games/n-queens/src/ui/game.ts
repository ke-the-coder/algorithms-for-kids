/**
 * The game: what the child has done, what each tap means, and keeping the
 * cliff, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the search, the hints and the map's tree are in logic/; the
 * drawing and movement are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { headPic, headSymbols } from '../art/dragon';
import { icons } from '../art/icons';
import { logoSymbol } from '../art/scenery';
import { capital, caveList, dragonName, ordinal, say, setText, type StringKey } from '../i18n';
import { levelById, nextLevel, type Level } from '../logic/levels';
import { foundOn, loadProgress, recordWay, saveProgress, type Progress } from '../logic/progress';
import {
  crosses,
  freeCaves,
  goBack,
  isTried,
  isWon,
  moveIn,
  seers,
  startCliff,
  stuckState,
  usableCaves,
  type Cliff,
  type Placement,
} from '../logic/rules';
import { hintFor, type Hint } from '../logic/search';
import { Sound } from './audio';
import { caption, hintCard, oopsCard, stuckCard, winCard, type CaptionKey } from './cards';
import { MapView } from './mapView';
import { Scene, type SceneView } from './scene';

interface Oops {
  readonly ledge: number;
  readonly cave: number;
  readonly seenBy: readonly number[];
}

interface Won {
  readonly way: Placement;
  readonly isNew: boolean;
  readonly backs: number;
  readonly log: readonly Placement[];
}

type Mode = 'wide' | 'portrait' | 'short';

/** How the scene is cropped in each layout: in portrait and short landscape, to the cliff, so the caves stay big. */
const VIEWBOX: Record<Mode, string> = {
  wide: '0 0 1200 590',
  portrait: '120 0 640 590',
  short: '0 -40 780 630',
};

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private cliff: Cliff = startCliff(this.level.size);
  /** The cliffs made in this round, one after every move in: the child's path on the map. */
  private log: Placement[] = [];
  private backs = 0;
  private oops: Oops | null = null;
  private hint: 0 | 1 | 2 = 0;
  private won: Won | null = null;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';
  /** Set for one draw only: the dragon that just moved in, and footprints that just appeared. */
  private landed: number | null = null;
  private newPrint: { ledge: number; cave: number } | null = null;

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'img' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly pips = el('span', 'pips');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly restartButton = button('toy sq', 'restart');
  private readonly backButton = button('toy goback', 'goBack');
  private readonly backLabel = el('span', 'lbl');
  private readonly backWho = el('span', 'who');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly mapBackButton = button('toy pill primary', 'mapBack');
  // The message slot, and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly live = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene((ledge, cave) => void this.tapCave(ledge, cave));
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(
        el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']),
        el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']),
      );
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
    this.applyLang();
    this.layout();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    // The dragon heads and the logo, drawn once and reused by every small picture.
    const defs = fragment(
      `<svg class="defs" aria-hidden="true" focusable="false"><defs>${logoSymbol()}${headSymbols()}</defs></svg>`,
    );

    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    setArt(logo, '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#nq-logo"/></svg>');
    brand.append(logo, this.heading);
    this.counter.append(this.counterLabel, this.pips);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    this.stage.append(sceneBox, this.mapView.element, this.slot);

    const dock = el('footer', 'dock');
    const play = el('div', 'dock-game');
    const left = el('div', 'grp');
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    left.append(this.restartButton);
    this.backButton.append(fragment(icons.goBack), this.backLabel, this.backWho);
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const right = el('div', 'grp right');
    right.append(this.hintButton);
    play.append(left, this.backButton, right);
    const mapDock = el('div', 'dock-map');
    this.mapBackButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.mapBackButton);
    dock.append(play, mapDock);

    this.root.append(defs, hud, this.stage, dock, this.live);
    host.prepend(this.root);
  }

  private wire(): void {
    this.restartButton.addEventListener('click', () => void this.restart());
    this.backButton.addEventListener('click', () => void this.goBack());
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
    // With the wrong-move card showing, a tap anywhere else puts the dragon back.
    this.root.addEventListener('click', (event) => {
      if (!this.oops || this.busy) return;
      const target = event.target as Element;
      if (target.closest('.slot .msg, .scene .cave, button')) return;
      void this.putBack();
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
    const cave = ['1', '2', '3', '4', '5', '6'].indexOf(event.key);
    if (cave >= 0) {
      event.preventDefault();
      if (cave < this.level.size && !this.won) void this.tapCave(this.cliff.placed.length, cave);
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      void this.goBack();
    }
  }

  // ------------------------------------------------------------------ what a tap on a cave means

  private async tapCave(ledge: number, cave: number): Promise<void> {
    if (this.busy || this.screen !== 'play') return;
    this.sound.unlock();
    const { placed } = this.cliff;
    if (placed[ledge] === cave) {
      this.lookAgain(ledge);
      return;
    }
    if (this.won) return;
    if (this.oops) {
      await this.putBack();
      return;
    }
    const glowing = placed.length;
    if (ledge !== glowing) {
      // The only feedback: that ledge's pennant waves, or its footprints wiggle.
      if (isTried(this.cliff, ledge, cave)) this.scene.wiggleFootprints(ledge, cave);
      else this.scene.wavePennant(ledge);
      this.sound.play('boing');
      this.announce(ledge > glowing ? say('sayNotYet', { d: dragonName(ledge) }) : this.caveLabel(ledge, cave));
      return;
    }
    const result = moveIn(this.cliff, ledge, cave);
    if (result.ok) {
      await this.land(ledge, cave, result.cliff);
    } else if (result.reason === 'tried') {
      this.scene.wiggleFootprints(ledge, cave);
      this.sound.play('boing');
      this.announce(say('sayTried', { k: cave + 1, d: dragonName(ledge) }));
    } else if (result.reason === 'seen') {
      await this.wrongMove(ledge, cave, result.seenBy);
    }
  }

  /** Runs an animation with input paused, so taps can't pile up mid-move. */
  private async during(work: () => Promise<void>): Promise<void> {
    this.busy = true;
    try {
      await work();
    } finally {
      this.busy = false;
    }
  }

  /** The dragon flies across, ducks into the cave, pops up, and looks around. Then the next one flies to its ledge. */
  private async land(ledge: number, cave: number, next: Cliff): Promise<void> {
    const size = this.level.size;
    const waitingBefore = this.waitingList(this.cliff);
    await this.during(async () => {
      this.hint = 0;
      await this.scene.flyInto(ledge, cave);
      this.cliff = next;
      this.log.push(next.placed.slice());
      this.sound.land(size, cave);
      this.landed = ledge;
      this.render();
      this.landed = null;
      this.scene.flashBeams(ledge, cave);
      const marks = crosses(next);
      const delays: number[] = [];
      for (let row = ledge + 1; row < size; row += 1) {
        for (const by of marks[row]) if (by === ledge) delays.push(this.scene.popDelay(ledge, row));
      }
      if (!motion.calm) this.sound.ticks(delays);
      if (isWon(next)) {
        this.announce(say('sayMoved', { d: dragonName(ledge), k: cave + 1 }));
        await wait(motion.calm ? 100 : 650);
        return;
      }
      const stuck = stuckState(next);
      this.announce(`${say('sayMoved', { d: dragonName(ledge), k: cave + 1 })} ${this.whatNext(next)}`);
      const from = this.scene.nestSpot(ledge + 1, waitingBefore);
      await this.scene.flyerFrom(from, 560, 420);
      if (stuck.kind !== 'none') this.sound.play('uhoh');
    });
    if (isWon(this.cliff)) await this.win();
    else this.focusGlowing(cave);
  }

  /** What the next dragon can do, in words: its caves, or why it is stuck. */
  private whatNext(cliff: Cliff): string {
    const stuck = stuckState(cliff);
    if (stuck.kind === 'nowhere') return say('sayStuckNowhere', { d: dragonName(stuck.ledge) });
    if (stuck.kind === 'tried') return say('sayStuckTried', { d: dragonName(stuck.ledge) });
    if (stuck.kind === 'ahead') return say('sayAhead', { d: dragonName(stuck.ledge) });
    const ledge = cliff.placed.length;
    const usable = usableCaves(cliff);
    if (!usable.length) return say('sayCantUse', { d: dragonName(ledge) });
    return say('sayCanUse', { d: dragonName(ledge), caves: caveList(usable) });
  }

  /** The wrong move: the dragon flies in anyway, and everyone who can see it covers their eyes. */
  private async wrongMove(ledge: number, cave: number, seenBy: readonly number[]): Promise<void> {
    await this.during(async () => {
      this.hint = 0;
      await this.scene.flyInto(ledge, cave);
      this.oops = { ledge, cave, seenBy };
      this.render();
      this.sound.play('eep');
    });
    const who = seenBy.map((index) => dragonName(index));
    this.announce(say('sayOops', { who: who.join(say('listJoin')), k: cave + 1 }));
  }

  /** "Put it back": the dragon flies back out beside its ledge, as if nothing happened. Nothing is counted. */
  private async putBack(): Promise<void> {
    const oops = this.oops;
    if (!oops) return;
    this.oops = null;
    this.sound.play('putBack');
    await this.during(async () => {
      this.render();
      await this.scene.flyerFrom(this.scene.caveSpot(oops.ledge, oops.cave), 420);
    });
    this.announce(say('sayPutBack', { d: dragonName(oops.ledge) }));
    this.focusGlowing(oops.cave);
  }

  /** Tapping a dragon that has moved in: its sight lines flash again, with a small wiggle. It never moves. */
  private lookAgain(ledge: number): void {
    const cave = this.cliff.placed[ledge];
    this.scene.flashBeams(ledge, cave);
    this.scene.wiggleDragon(ledge);
    this.sound.play('look');
    this.announce(say('sayLook', { d: dragonName(ledge) }));
  }

  // ------------------------------------------------------------------ go back, restart, hint

  private async goBack(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.won) return;
    if (this.oops) {
      await this.putBack();
      return;
    }
    const went = goBack(this.cliff);
    if (!went) {
      this.sound.play('boing');
      return;
    }
    const size = this.level.size;
    const before = crosses(this.cliff);
    const after = crosses(went.cliff);
    const fading: [number, number][] = [];
    for (let ledge = 0; ledge < size; ledge += 1) {
      for (let cave = 0; cave < size; cave += 1) if (before[ledge][cave] !== null && after[ledge][cave] === null) fading.push([ledge, cave]);
    }
    const flying = went.dragon + 1 < size ? went.dragon + 1 : -1;
    const hover = flying >= 0 ? this.scene.hoverSpot(flying) : null;
    await this.during(async () => {
      this.sound.play('back');
      await this.scene.fadeMarks(fading);
      this.cliff = went.cliff;
      this.backs += 1;
      this.hint = 0;
      this.newPrint = went.footprints ? { ledge: went.dragon, cave: went.cave } : null;
      this.render();
      this.newPrint = null;
      if (hover) this.scene.nestFrom(flying, hover);
      if (went.footprints) window.setTimeout(() => this.sound.play('pff'), motion.calm ? 0 : 300);
      await this.scene.flyerFrom(this.scene.caveSpot(went.dragon, went.cave), 480);
    });
    const name = dragonName(went.dragon);
    const words = went.footprints ? say('sayBackPrints', { d: name, k: went.cave + 1 }) : say('sayBack', { d: name });
    this.announce(`${words} ${this.whatNext(this.cliff)}`);
    this.focusGlowing(went.cave);
  }

  /** Empties the cliff and starts the level again. The ways found are kept. */
  private async restart(sound = true): Promise<void> {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    this.cliff = startCliff(this.level.size);
    this.log = [];
    this.backs = 0;
    this.oops = null;
    this.hint = 0;
    this.leaveWin();
    if (sound) this.sound.play('restart');
    this.announce(say('sayRestart'));
    this.render();
    this.focusGlowing(0);
  }

  private askHint(): void {
    if (this.busy || this.screen !== 'play' || this.won || this.oops) return;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) this.sound.play('hint');
    if (this.hint === 2) this.sound.play('reveal');
    this.render();
  }

  private currentHint(): Hint | null {
    return hintFor(this.cliff, foundOn(this.progress, this.level));
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.oops) await this.putBack();
    else if (this.hint) {
      this.hint = 0;
      this.render();
    }
  }

  // ------------------------------------------------------------------ winning, levels, the map

  private async win(): Promise<void> {
    const way = this.cliff.placed.slice();
    const result = recordWay(this.progress, this.level, way);
    this.progress = result.progress;
    saveProgress(this.progress);
    this.won = { way, isNew: result.isNew, backs: this.backs, log: this.log.slice() };
    this.hint = 0;
    await this.during(async () => {
      this.render();
      this.sound.winTune(this.level.size, way);
      await this.scene.celebrate();
    });
    const found = foundOn(this.progress, this.level).length;
    this.announce(say('sayWin', { f: found, t: this.level.ways }));
    if (this.usingKeys) (this.slot.querySelector<HTMLElement>('[data-act="next"]') ?? this.slot.querySelector<HTMLElement>('[data-act="again"]'))?.focus();
  }

  private leaveWin(): void {
    if (!this.won) return;
    this.won = null;
    this.scene.calmDown();
  }

  private async cardAction(act: string): Promise<void> {
    this.sound.unlock();
    if (act === 'putBack') await this.putBack();
    else if (act === 'goBack') await this.goBack();
    else if (act === 'again') await this.restart();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') await this.goTo(nextLevel(this.level));
  }

  private async goTo(level: Level | null): Promise<void> {
    if (!level || this.busy) return;
    this.level = level;
    this.cliff = startCliff(level.size);
    this.log = [];
    this.backs = 0;
    this.oops = null;
    this.hint = 0;
    this.leaveWin();
    this.scene.setLevel(level.size);
    this.scene.setTitle(say('sceneAlt', { n: level.size }));
    this.sound.play('open');
    this.announce(say('level', { l: level.id, n: level.size }));
    this.slotKey = '';
    this.render();
    this.layout();
    this.focusGlowing(0);
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.mapView.show(this.level.size, this.won.log, foundOn(this.progress, this.level), this.won.way);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.mapBackButton.focus();
  }

  private closeMap(sound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    if (sound) this.sound.play('close');
    this.slotKey = '';
    this.render();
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

  private applyLang(): void {
    const lang = getLang();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = say('docTitle');
    this.root.dataset.lang = lang;
    setText(this.heading, 'title');
    setText(this.counterLabel, 'dragons');
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const label = (node: HTMLButtonElement, key: StringKey) => {
      node.setAttribute('aria-label', say(key));
      const words = node.querySelector('span');
      if (words) words.textContent = say(key);
    };
    label(this.restartButton, 'restart');
    label(this.hintButton, 'hint');
    label(this.mapBackButton, 'back');
    this.mapBackButton.removeAttribute('aria-label');
    setText(this.backLabel, 'goBack');
    this.scene.setTitle(say('sceneAlt', { n: this.level.size }));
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
   * Crops the scene for the layout, and on tablets and laptops starts the
   * message slot just past the cliff's right edge, so a card never covers
   * the top ledges.
   */
  private layout(): void {
    const mode = this.mode();
    this.root.dataset.mode = mode;
    this.scene.svg.setAttribute('viewBox', VIEWBOX[mode]);
    if (mode !== 'wide') {
      this.root.style.removeProperty('--slotL');
      return;
    }
    const ctm = this.scene.svg.getScreenCTM();
    const box = this.stage.getBoundingClientRect();
    if (!ctm || !box.width) return;
    this.root.style.setProperty('--slotL', `${Math.round(ctm.a * this.scene.boardRight + ctm.e - box.left)}px`);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private waitingList(cliff: Cliff): number[] {
    const out: number[] = [];
    for (let index = cliff.placed.length + 1; index < cliff.size; index += 1) out.push(index);
    return out;
  }

  private render(): void {
    const playing = this.screen === 'play';
    const { placed, size } = this.cliff;
    this.root.dataset.screen = playing ? 'play' : 'map';
    const stuck = this.won ? ({ kind: 'none' } as const) : stuckState(this.cliff);
    const hint = playing && !this.won && !this.oops && this.hint ? this.currentHint() : null;

    // Top bar: one head per dragon.
    const inCount = this.won ? size : placed.length;
    let pips = '';
    for (let index = 0; index < size; index += 1) {
      const state = index < inCount ? 'in' : index === inCount ? 'now' : 'wait';
      pips += headPic(index, '', `pip ${state}`);
    }
    setArt(this.pips, pips);
    this.counter.setAttribute('aria-label', say('pipsLbl', { a: inCount, b: size }));

    // Dock: Go back shows who would fly out, and glows when the child is stuck.
    const last = placed.length - 1;
    const canBack = !this.won && (last >= 0 || this.oops !== null);
    const urge = !this.won && !this.oops && (stuck.kind !== 'none' || (this.hint === 2 && hint?.move.kind === 'back'));
    this.backButton.classList.toggle('dim', !canBack);
    this.backButton.classList.toggle('urge', urge);
    this.backButton.disabled = Boolean(this.won);
    setArt(this.backWho, !this.won && !this.oops && last >= 0 ? headPic(last) : '');
    this.backButton.setAttribute(
      'aria-label',
      !this.won && !this.oops && last >= 0 ? say('goBackWho', { d: dragonName(last) }) : say('goBack'),
    );
    this.hintButton.disabled = Boolean(this.won);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.restartButton.disabled = placed.length === 0 && !this.oops && !this.won && this.backs === 0;

    const view: SceneView = {
      size,
      placed,
      tried: this.cliff.tried,
      marks: crosses(this.cliff),
      stuck,
      oops: this.oops,
      won: Boolean(this.won),
      hint: this.hint === 2 && hint?.move.kind === 'move' ? { ledge: hint.move.dragon, cave: hint.move.cave } : null,
      landed: this.landed,
      newPrint: this.newPrint,
      label: (ledge, cave) => this.caveLabel(ledge, cave),
    };
    this.scene.draw(view);
    this.renderSlot(stuck, hint);
  }

  private caveLabel(ledge: number, cave: number): string {
    const { placed } = this.cliff;
    let state: string;
    if (placed[ledge] === cave) state = say('stHas', { d: dragonName(ledge) });
    else if (ledge >= placed.length && seers(placed, ledge, cave).length) state = say('stSeen');
    else if (isTried(this.cliff, ledge, cave)) state = say('stTried');
    else state = say('stOpen');
    return capital(say('caveLbl', { d: dragonName(ledge), k: cave + 1, s: state }));
  }

  private renderSlot(stuck: ReturnType<typeof stuckState>, hint: Hint | null): void {
    let key = '';
    let build: (() => HTMLElement) | null = null;
    const { placed, size } = this.cliff;
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.oops) {
      const { ledge, seenBy } = this.oops;
      key = `oops-${seenBy[0]}-${ledge}`;
      build = () => oopsCard(seenBy[0], ledge);
    } else if (this.won) {
      const won = this.won;
      key = `win-${won.way.join('')}-${won.isNew}`;
      build = () =>
        winCard({
          size,
          way: won.way,
          found: foundOn(this.progress, this.level),
          total: this.level.ways,
          isNew: won.isNew,
          backs: won.backs,
          hasNext: nextLevel(this.level) !== null,
        });
    } else if (this.hint && hint) {
      if (this.hint === 1) {
        const which = hint.ask === 'stuck' ? 'hint1Stuck' : 'hint1';
        key = which;
        build = () => hintCard(which);
      } else {
        const move = hint.move;
        if (move.kind === 'move') {
          key = `move-${move.dragon}-${move.cave}`;
          build = () => hintCard('hintMove', { d: dragonName(move.dragon), k: ordinal(move.cave) });
        } else {
          const which = hint.stuck ? 'hintBackStuck' : 'hintBack';
          key = `${which}-${move.dragon}`;
          build = () => hintCard(which, { d: dragonName(move.dragon) });
        }
      }
    } else if (stuck.kind !== 'none') {
      key = `stuck-${stuck.kind}-${stuck.ledge}-${placed.join('')}-${(this.cliff.tried[stuck.ledge] ?? []).join('')}`;
      build = () =>
        stuckCard({
          kind: stuck.kind,
          ledge: stuck.ledge,
          name: dragonName(stuck.ledge),
          size,
          placed,
          tried: this.cliff.tried[stuck.ledge] ?? [],
        });
    } else if (this.level.id === 1 && placed.length < size) {
      // Level 1 teaches the control; from level 2 the slot stays quiet.
      const glowing = placed.length;
      const which: CaptionKey = (this.cliff.tried[glowing] ?? []).length ? 'captionTried' : glowing === 0 ? 'caption' : 'captionX';
      key = which;
      build = () => caption(which);
    }
    key = `${getLang()}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? (card.className.split(' ').pop() ?? '') : '';
    if (card && this.usingKeys && card.querySelector('button') && !card.classList.contains('stuck')) {
      card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    }
  }

  /** With the keyboard, keeps focus on the glowing ledge: the same column if it can be used, or the first cave that can. */
  private focusGlowing(column: number): void {
    if (!this.usingKeys || this.won) return;
    const ledge = this.cliff.placed.length;
    if (ledge >= this.level.size) return;
    const usable = usableCaves(this.cliff);
    const free = freeCaves(this.cliff.placed, this.level.size, ledge);
    const cave = usable.includes(column) ? column : (usable[0] ?? free[0] ?? column);
    (this.scene.caveElement(ledge, cave) as unknown as HTMLElement | null)?.focus?.();
  }

  private announce(text: string): void {
    this.live.textContent = '';
    window.setTimeout(() => (this.live.textContent = text), 30);
  }
}
