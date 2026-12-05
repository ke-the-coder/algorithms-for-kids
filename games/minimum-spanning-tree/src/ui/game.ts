/**
 * The game: what the child has chosen, what each tap means, and keeping the
 * lagoon, the top bar, the dock, the side column and the map in step with it.
 *
 * The state is just the list of choices, one per rope Captain Otter brought:
 * build it, or no thanks. Everything else is worked out by replaying that
 * list, so Undo drops the last choice. A loop or a cut-off island stops the
 * game until the child takes it back (or, for a loop, keeps it).
 *
 * The rules, the solver, the hints and the map's numbers are in logic/; the
 * drawing is in scene.ts, panel.ts, cards.ts and mapView.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, plain, setLang, type Lang } from '@shared/i18n';
import { motion, watchMotionPreference } from '@shared/motion';
import { icons, type IconName } from '../art/icons';
import { logo } from '../art/scenery';
import { islandName, levelName, listOf, pathWords, raw, say, setText, shells, zhNow, type StringKey } from '../i18n';
import { levelById, nextLevel, type Choice, type Flag, type IslandId, type Level } from '../logic/levels';
import { decide, flagChanges, replay, type Mistake, type Position } from '../logic/play';
import { loadProgress, recordStars, saveProgress, type Progress } from '../logic/progress';
import { resultOf, wayRound, type Result, type Way } from '../logic/solver';
import { Sound } from './audio';
import { caption, hintCard, openCard, resultCard, type CaptionTone } from './cards';
import { MapView } from './mapView';
import { RaftPanel, shellPic } from './panel';
import { Scene, type Change, type SceneView, type ViewMode } from './scene';
import { svgPicture } from './svg';

type Mode = 'offer' | 'lost' | 'done';
type Last = 'build' | 'pass' | 'undo' | 'keep' | null;

const portraitQuery = matchMedia('(max-aspect-ratio: 4/5)');
const shortQuery = matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)');
/** A portrait phone, too narrow for the map's list and lagoon side by side. */
const narrowQuery = matchMedia('(max-aspect-ratio: 4/5) and (max-width: 620px)');

/** The lagoon ends here, in scene units; the side column starts just past it. */
const LAGOON_RIGHT = 812;
/** The result card pops in after a short beat, without waiting for Hoppy's visit. */
const CARD_BEAT_MS = 1500;

function restartClass(node: Element, className: string): void {
  node.classList.remove(className);
  void (node as HTMLElement).offsetWidth;
  node.classList.add(className);
}

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play', 'data-mode': 'offer' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly panel = new RaftPanel();
  private readonly mapView: MapView;
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private choices: Choice[] = [];
  private position: Position = replay(this.level, []);
  /** The mistake the game is stopped on. */
  private stopped: Mistake | null = null;
  private hint: 0 | 1 | 2 = 0;
  private lens = false;
  /** Captain Otter's card, when a level starts fresh. */
  private opening = false;
  private last: Last = null;
  private result: Result | null = null;
  private showCard = false;
  private screen: 'play' | 'map' = 'play';
  private viewMode: ViewMode = 'wide';
  private usingKeys = false;
  private slotKey = '';
  /** Bumped whenever what is under way should stop. */
  private gen = 0;

  // The top bar.
  private readonly heading = el('h1');
  private readonly levelLabel = el('span', 'lvl');
  private readonly counter = el('div', 'counter', { role: 'status' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly noButton = button('toy no', 'no');
  private readonly goButton = button('toy go', 'go');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The side column and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(private readonly host: HTMLElement) {
    this.scene = new Scene({
      tapIsland: (id) => this.tapIsland(id),
      cue: (name) => this.sound.play(name),
    });
    this.mapView = new MapView({ stepped: (took) => this.sound.play(took ? 'knot' : 'tap') });
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']), el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']));
      node.addEventListener('click', () => {
        this.sound.play('blip');
        setLang(lang);
      });
      return node;
    });
    this.build();
    this.wire();
    watchMotionPreference(() => this.render());
    onLangChange(() => this.applyLang());
    if (canFullscreen()) {
      this.showFullscreen();
      onFullscreenChange(() => this.showFullscreen());
    }
    this.enterLevel(this.level, true);
    this.applyLang();
    this.layout();
  }

  // ------------------------------------------------------------------ building the page

  private build(): void {
    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const badge = el('span', 'logo', { 'aria-hidden': 'true' });
    badge.append(svgPicture('', '0 0 48 48', logo()));
    brand.append(badge, this.heading, this.levelLabel);
    const pic = el('span', 'pic', { 'aria-hidden': 'true' });
    pic.append(shellPic());
    this.counter.append(pic, this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    const side = el('div', 'side');
    side.append(this.slot, this.panel.element);
    this.slot.setAttribute('aria-live', 'off');
    this.stage.append(sceneBox, this.mapView.element, side);

    const dock = el('footer', 'dock');
    const dockGame = el('div', 'dock-game');
    const left = el('div', 'grp');
    const mid = el('div', 'mid');
    const right = el('div', 'grp right');
    for (const node of [this.undoButton, this.noButton, this.goButton, this.hintButton]) node.append(el('span', 'ic'), el('span', 'lbl'));
    left.append(this.undoButton);
    mid.append(this.noButton, this.goButton);
    right.append(this.hintButton);
    dockGame.append(left, mid, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(dockGame, mapDock);

    this.root.append(hud, this.stage, dock, this.liveRegion);
    this.host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => this.undo());
    this.goButton.addEventListener('click', () => this.goAct());
    this.noButton.addEventListener('click', () => this.noAct());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.panel.lens.addEventListener('click', () => this.toggleLens());
    this.muteButton.addEventListener('click', () => {
      this.sound.setMuted(!this.sound.muted);
      this.sound.play('blip');
      this.showMute();
    });
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) this.cardAction(target.dataset.act ?? '');
    });
    this.root.addEventListener('pointerdown', () => {
      this.usingKeys = false;
      this.sound.unlock();
    });
    document.addEventListener('keydown', (event) => this.onKey(event));
    const relayout = () => this.layout();
    window.addEventListener('resize', relayout);
    portraitQuery.addEventListener?.('change', relayout);
    shortQuery.addEventListener?.('change', relayout);
    narrowQuery.addEventListener?.('change', relayout);
  }

  // ------------------------------------------------------------------ levels

  private enterLevel(level: Level, fresh: boolean): void {
    this.gen += 1;
    this.level = level;
    this.screen = 'play';
    this.mapView.hide();
    this.scene.setLevel(level);
    this.opening = fresh;
    this.lens = false;
    this.startOver();
    if (fresh) this.later(400, () => this.announce(`${levelName(level.id)}. ${say(`open${level.id}` as StringKey)}`));
  }

  /** Back to the first rope, everything in its place at once. */
  private startOver(): void {
    this.gen += 1;
    this.choices = [];
    this.position = replay(this.level, []);
    this.stopped = null;
    this.hint = 0;
    this.last = null;
    this.result = null;
    this.showCard = false;
    this.slotKey = '';
    this.scene.reset();
    this.render({ kind: 'snap' });
  }

  private tryAgain(): void {
    this.sound.play('open');
    this.lens = false;
    this.startOver();
    this.announce(this.offerWords());
    this.focusDock();
  }

  // ------------------------------------------------------------------ choices

  private mode(): Mode {
    if (this.stopped) return 'lost';
    return this.position.joined ? 'done' : 'offer';
  }

  private goAct(): void {
    const mode = this.mode();
    if (mode === 'offer') this.choose('build');
    else if (mode === 'lost') this.undo();
  }

  private noAct(): void {
    const mode = this.mode();
    if (mode === 'offer') this.choose('pass');
    else if (mode === 'lost' && this.stopped?.kind === 'loop') this.keep();
  }

  private choose(choice: Choice): void {
    if (this.mode() !== 'offer' || this.screen !== 'play') return;
    const rope = this.position.offer;
    if (rope === null) return;
    this.sound.unlock();
    const before = this.position;
    const decision = decide(this.level, this.choices, choice);
    this.gen += 1;
    this.choices = [...decision.position.choices];
    this.position = decision.position;
    this.stopped = decision.mistake;
    this.hint = 0;
    this.opening = false;
    this.last = choice;
    this.slotKey = '';
    const change: Change = choice === 'build' ? { kind: 'build', rope, flips: decision.flips } : { kind: 'pass', rope };
    if (choice === 'build') this.sound.play('rattle');
    if (this.stopped?.kind === 'loop') this.later(motion.calm ? 0 : 820, () => this.sound.play('uhoh'));
    else if (this.stopped?.kind === 'strand') this.sound.play('sad');
    else if (choice === 'pass') this.sound.play('whoosh');
    if (this.position.joined) this.finish();
    this.render(change);
    this.bumpCounter(before.spent);

    if (this.stopped) this.announce(plain(this.mistakeText(this.stopped)));
    else if (this.position.joined) this.announce(this.resultWords());
    else {
      const first = choice === 'build' ? say('sayBuilt', this.joinedWords(before, rope)) : say('sayPassed');
      this.announce(this.sentences(first, this.offerWords()));
    }
  }

  /** "Pine is now joined to Harbour": the island that wasn't with Harbour, when Harbour's group grew. */
  private joinedWords(before: Position, rope: number): { a: string; b: string } {
    const r = this.level.ropes[rope];
    const home = this.level.home;
    const after = this.position.groups;
    if (after.same(r.a, home) && after.same(r.b, home)) {
      const newcomer = before.groups.same(r.a, home) ? r.b : r.a;
      if (newcomer !== home) return { a: islandName(newcomer), b: islandName(home) };
    }
    return { a: islandName(r.a), b: islandName(r.b) };
  }

  private undo(): void {
    if (this.choices.length === 0 || this.screen !== 'play') return;
    this.sound.unlock();
    const before = this.position;
    const lastChoice = this.choices[this.choices.length - 1];
    this.gen += 1;
    this.choices = this.choices.slice(0, -1);
    this.position = replay(this.level, this.choices);
    this.stopped = null;
    this.hint = 0;
    this.last = 'undo';
    this.result = null;
    this.showCard = false;
    this.slotKey = '';
    const rope = this.position.offer as number;
    const change: Change =
      lastChoice === 'build' ? { kind: 'unbuild', rope, flips: flagChanges(before, this.position, rope) } : { kind: 'unpass', rope };
    if (lastChoice === 'build') this.sound.play('unrattle');
    this.render(change);
    this.bumpCounter(before.spent);
    this.announce(this.sentences(say('sayBack'), this.offerWords()));
    if (this.usingKeys && !this.root.contains(document.activeElement)) this.focusDock();
  }

  private keep(): void {
    if (this.stopped?.kind !== 'loop') return;
    this.stopped = null;
    this.last = 'keep';
    this.slotKey = '';
    this.sound.play('blip');
    this.render();
    this.announce(this.sentences(say('sayKept'), this.offerWords()));
  }

  // ------------------------------------------------------------------ hints and the lens

  private askHint(): void {
    if (this.mode() !== 'offer' || this.screen !== 'play') return;
    this.sound.unlock();
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    this.opening = false;
    this.slotKey = '';
    if (this.hint > 0) this.sound.play('hint');
    if (this.hint > 0 && this.level.id > 1 && !this.lens) this.sound.play('shimmer');
    this.render();
    this.announce(this.hint === 0 ? say('sayHintOff') : plain(this.hintText()));
  }

  private toggleLens(): void {
    if (this.mode() !== 'offer' || this.level.id === 1 || this.screen !== 'play') return;
    this.sound.unlock();
    // With a hint up, the button turns both off.
    if (this.hint > 0) {
      this.hint = 0;
      this.lens = false;
    } else this.lens = !this.lens;
    this.opening = false;
    this.slotKey = '';
    this.sound.play(this.lens ? 'shimmer' : 'unshimmer');
    this.render();
    this.announce(this.lens ? plain(this.offerRaw('capGlow')) : say('sayLensOff'));
  }

  private glowOn(): boolean {
    return this.mode() === 'offer' && this.level.id > 1 && (this.lens || this.hint > 0);
  }

  private wayNow(): Way | null {
    return this.hint === 2 && this.mode() === 'offer' ? wayRound(this.position) : null;
  }

  private hintText(): string {
    const level = this.level;
    if (this.hint === 1) return this.offerRaw(level.id === 1 ? 'hint1L1' : 'hint1');
    const way = this.wayNow();
    if (!way) return '';
    if (way.kind === 'built') return this.offerRaw('hint2Built', { path: pathWords(way.path.islands) });
    if (way.kind === 'way') return this.offerRaw('hint2Way', { path: pathWords(way.path.islands) });
    return this.offerRaw(level.id === 1 ? 'hint2NoneL1' : 'hint2None');
  }

  /** A string about the rope on offer, wrap marks kept. */
  private offerRaw(key: StringKey, extra: Record<string, string> = {}): string {
    const i = this.position.offer;
    if (i === null) return '';
    const r = this.level.ropes[i];
    return raw(key, { a: islandName(r.a), b: islandName(r.b), ...extra });
  }

  // ------------------------------------------------------------------ the finish

  private finish(): void {
    const result = resultOf(this.position);
    this.result = result;
    const { progress, unlockedNext } = recordStars(this.progress, this.level, result.stars);
    this.progress = progress;
    saveProgress(progress);
    this.showCard = false;
    const gen = this.gen;
    this.later(motion.calm ? 200 : CARD_BEAT_MS, () => {
      if (gen !== this.gen) return;
      this.showCard = true;
      this.slotKey = '';
      this.render();
      this.sound.play('win');
      this.later(900, () => this.sound.stars(result.stars));
      if (this.usingKeys) (this.slot.querySelector<HTMLElement>('button.primary') ?? this.slot.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
    });
    this.unlocked = unlockedNext;
  }

  private unlocked = false;

  private resultWords(): string {
    const r = this.result;
    if (!r) return '';
    return this.sentences(
      say('sayResult', { shells: shells(r.spent), best: shells(r.best) }),
      say('sayStars', { n: r.stars }),
      this.unlocked ? say('sayUnlocked') : '',
    );
  }

  private cardAction(act: string): void {
    this.sound.unlock();
    if (act === 'letsGo') {
      this.opening = false;
      this.slotKey = '';
      this.sound.play('blip');
      this.render();
      this.announce(this.offerWords());
      this.focusDock();
    } else if (act === 'again') this.tryAgain();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (!next) return;
      this.sound.play('open');
      this.enterLevel(next, true);
      this.layout();
      if (this.usingKeys) window.requestAnimationFrame(() => this.slot.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }));
    }
  }

  /** With keys in use: the Build button, ready for the next choice. */
  private focusDock(): void {
    if (!this.usingKeys) return;
    window.requestAnimationFrame(() => {
      const target = !this.goButton.hidden ? this.goButton : this.undoButton;
      target.focus({ preventScroll: true });
    });
  }

  // ------------------------------------------------------------------ the map

  private openMap(): void {
    if (this.mode() !== 'done') return;
    this.screen = 'map';
    this.mapView.show(this.level, this.choices);
    this.sound.play('open');
    this.announce(say('sayMap'));
    this.render();
    if (this.usingKeys) this.mapView.focusFirst();
  }

  private closeMap(): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    this.mapView.hide();
    this.sound.play('close');
    this.slotKey = '';
    this.render();
    this.layout();
    if (this.usingKeys) window.requestAnimationFrame(() => this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus({ preventScroll: true }));
  }

  // ------------------------------------------------------------------ taps on islands

  private tapIsland(id: IslandId): void {
    if (this.screen !== 'play') return;
    this.scene.flashLabel(id);
    const flag: Flag = this.position.groups.flag(id);
    this.announce(say('sayIsland', { name: islandName(id), flag: say(`f_${flag}` as StringKey) }));
  }

  // ------------------------------------------------------------------ keys

  private onKey(event: KeyboardEvent): void {
    this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.escape();
      return;
    }
    if (this.screen === 'map') {
      const moves: Record<string, () => void> = {
        ArrowLeft: () => this.mapView.stepBy(-1),
        ArrowRight: () => this.mapView.stepBy(1),
        Home: () => this.mapView.jump('start'),
        End: () => this.mapView.jump('end'),
      };
      const move = moves[event.key];
      if (move) {
        event.preventDefault();
        move();
      }
      return;
    }
    const target = event.target as HTMLElement | null;
    const onButton = !!target && (target.tagName === 'BUTTON' || target.getAttribute?.('role') === 'button');
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const mode = this.mode();
    if (key === 'b') {
      event.preventDefault();
      this.goAct();
    } else if (key === 'n') {
      event.preventDefault();
      this.noAct();
    } else if (key === 'u' || key === 'Backspace') {
      event.preventDefault();
      this.undo();
    } else if (key === 'h') {
      event.preventDefault();
      this.askHint();
    } else if (key === 'c') {
      event.preventDefault();
      this.toggleLens();
    } else if (key === 'Enter' && !onButton && mode === 'lost') {
      event.preventDefault();
      this.undo();
    }
  }

  private escape(): void {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.hint) {
      this.hint = 0;
      this.lens = false;
      this.announce(say('sayHintOff'));
    } else if (this.lens) {
      this.lens = false;
      this.sound.play('unshimmer');
      this.announce(say('sayLensOff'));
    } else if (this.opening) this.opening = false;
    else return;
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ settings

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
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const words = this.backButton.querySelector('span');
    if (words) words.textContent = say('back');
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
    window.requestAnimationFrame(() => this.placeSide());
  }

  // ------------------------------------------------------------------ layout

  private layout(): void {
    const mode: ViewMode = portraitQuery.matches ? 'portrait' : shortQuery.matches ? 'short' : 'wide';
    this.viewMode = mode;
    this.scene.setMode(mode);
    this.mapView.setShape(mode === 'short' ? 'two' : narrowQuery.matches ? 'stack' : 'side');
    this.host.dataset.hud = mode === 'portrait' ? 'port' : '';
    this.root.dataset.layout = mode;
    this.placeSide();
    window.requestAnimationFrame(() => this.placeSide());
  }

  /** On tablets and laptops the side column starts just past the lagoon. */
  private placeSide(): void {
    if (this.viewMode !== 'wide') {
      this.root.style.removeProperty('--sideL');
      return;
    }
    const x = this.scene.screenX(LAGOON_RIGHT);
    if (x === null) return;
    const left = Math.round(x - this.stage.getBoundingClientRect().left);
    this.root.style.setProperty('--sideL', `${left}px`);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private sceneView(): SceneView {
    return {
      position: this.position,
      mistake: this.stopped,
      glow: this.glowOn(),
      way: this.wayNow(),
      flagHint: this.level.id === 1 && this.hint > 0 && this.mode() === 'offer',
      stars: this.result?.stars ?? null,
    };
  }

  private render(change: Change | null = null): void {
    const mode = this.mode();
    this.root.dataset.mode = mode;
    this.root.dataset.screen = this.screen;
    this.scene.draw(this.sceneView(), change);
    this.scene.setTitle(
      say('sceneAlt', { n: this.level.islands.length, list: listOf(this.level.islands.map((i) => islandName(i.id))) }),
    );
    setText(this.levelLabel, `level${this.level.id}` as StringKey);
    // Captain Otter's opening card has the side to itself: on a short screen the raft panel would cover Let's go.
    const raft = this.screen === 'play' && mode === 'offer' && !this.opening;
    this.panel.draw(raft ? { level: this.level, position: this.position, glow: this.glowOn() } : null, getLang());
    this.renderSlot();
    this.renderDock();
    this.renderCounter();
  }

  private renderCounter(): void {
    setText(this.counterLabel, 'spent');
    this.count.textContent = String(this.position.spent);
    this.counter.setAttribute('aria-label', `${say('spent')}: ${this.position.spent}`);
  }

  private bumpCounter(was: number): void {
    if (was !== this.position.spent && !motion.calm) restartClass(this.count, 'bump');
  }

  private renderDock(): void {
    const mode = this.mode();
    const setButton = (node: HTMLButtonElement, iconName: IconName, label: StringKey) => {
      const ic = node.querySelector('.ic');
      if (ic && ic.getAttribute('data-icon') !== iconName) {
        ic.setAttribute('data-icon', iconName);
        setArt(ic, icons[iconName]);
      }
      const words = node.querySelector('.lbl');
      if (words) words.textContent = say(label);
      node.setAttribute('aria-label', say(label));
    };
    setButton(this.undoButton, 'undo', 'undo');
    this.undoButton.disabled = this.choices.length === 0 || this.screen === 'map';
    setButton(this.hintButton, 'bulb', 'hint');
    this.hintButton.disabled = mode !== 'offer';
    this.hintButton.classList.toggle('is-active', this.hint > 0 && mode === 'offer');
    this.hintButton.setAttribute('aria-pressed', String(this.hint > 0 && mode === 'offer'));

    const go = this.goButton;
    const no = this.noButton;
    go.classList.remove('ready');
    no.classList.remove('ready', 'keep');
    go.hidden = false;
    no.hidden = false;
    if (mode === 'offer') {
      setButton(no, 'x', 'pass');
      setButton(go, 'bridge', 'build');
      const way = this.wayNow();
      if (way) (way.kind === 'none' ? go : no).classList.add('ready');
    } else if (mode === 'lost') {
      setButton(go, 'undo', 'takeBack');
      go.classList.add('ready');
      if (this.stopped?.kind === 'loop') {
        setButton(no, 'check', 'keep');
        no.classList.add('keep');
      } else no.hidden = true;
    } else {
      // At the end the card holds the buttons, so the middle is empty.
      go.hidden = true;
      no.hidden = true;
    }
  }

  private mistakeText(m: Mistake): string {
    if (m.kind === 'loop') {
      const r = this.level.ropes[m.rope];
      return raw('capLoop', { a: islandName(r.a), b: islandName(r.b), shells: shells(r.price) });
    }
    return raw('capStrand', { x: listOf(m.islands.map(islandName)) });
  }

  private renderSlot(): void {
    let stamp = '';
    let build: (() => HTMLElement) | null = null;
    const cap = (text: string, icon: IconName, tone: CaptionTone = '') => {
      stamp = `cap:${text}:${tone}`;
      build = () => caption(text, icon, tone);
    };
    const mode = this.mode();
    if (this.screen === 'map') stamp = 'map';
    else if (mode === 'done') {
      const result = this.result;
      if (this.showCard && result) {
        const hasNext = nextLevel(this.level) !== null;
        stamp = `result:${JSON.stringify(result)}`;
        build = () => resultCard(this.level, result, hasNext);
      } else stamp = 'wait';
    } else if (mode === 'lost' && this.stopped) cap(this.mistakeText(this.stopped), 'q', 'lost');
    else if (this.opening) {
      stamp = 'open';
      build = () => openCard(this.level);
    } else if (this.hint > 0) {
      const text = this.hintText();
      stamp = `hint:${text}`;
      build = () => hintCard(text);
    } else if (this.lens && this.level.id > 1) cap(this.offerRaw('capGlow'), 'glass', 'glow');
    else if (this.last === null) cap(this.offerRaw('capStart'), 'tap');
    else {
      const pre = this.last === 'build' ? 'pBuilt' : this.last === 'pass' ? 'pPass' : this.last === 'undo' ? 'pBack' : null;
      const next = this.offerRaw('capNext');
      cap(pre ? `${raw(pre)}${zhNow() ? '' : ' '}${next}` : next, 'bridge');
    }
    stamp = `${getLang()}:${this.level.id}:${stamp}`;
    if (stamp === this.slotKey) return;
    this.slotKey = stamp;
    const made = build as (() => HTMLElement) | null;
    this.slot.replaceChildren(...(made ? [made()] : []));
  }

  // ------------------------------------------------------------------ words for screen readers

  /** "Next rope: Pine to Flower, 7 shells. Pine and Flower are not joined yet." */
  private offerWords(): string {
    const i = this.position.offer;
    if (i === null) return '';
    const r = this.level.ropes[i];
    const vars = { a: islandName(r.a), b: islandName(r.b) };
    const joined = say(this.position.groups.same(r.a, r.b) ? 'sayJoinedYes' : 'sayJoinedNo', vars);
    return say('sayOffer', { ...vars, shells: shells(r.price), joined });
  }

  private sentences(...parts: string[]): string {
    return parts.filter(Boolean).join(zhNow() ? '' : ' ');
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }

  private later(ms: number, work: () => void): void {
    const gen = this.gen;
    window.setTimeout(() => {
      if (gen === this.gen) work();
    }, ms);
  }
}
