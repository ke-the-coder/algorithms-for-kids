/**
 * The game: what the child has done, what each tap means, and keeping the
 * scene, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the search, the hints and the map are in logic/; the drawing is
 * in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { COLOURS, symbols, type Look, type Mood, type OwlBodyMood } from '../art/characters';
import { iconSymbols, icons } from '../art/icons';
import { backdrop, logoSymbol } from '../art/scenery';
import { dirWord, footprintsWord, friendName, levelName, say, setText, slidesWord, stepsWord, type StringKey } from '../i18n';
import { firstAsk, rewindCount, secondAsk, type SecondAskInfo } from '../logic/hints';
import { LEVELS, levelAt, levelNumber, nextLevel, squares, type Level } from '../logic/levels';
import { loadProgress, recordComplete, saveProgress, type Progress } from '../logic/progress';
import {
  arrow,
  awaySlides,
  backTo,
  boardOf,
  footprints,
  footprintsEach,
  isDone,
  isStuck,
  newRound,
  slidesFrom,
  starsFor,
  tap,
  undoRound,
  type Dir,
  type Round,
  type Slide,
  type TapResult,
} from '../logic/rules';
import { quickest, usesTable } from '../logic/solver';
import { isTableBuilt, tableFor } from '../logic/table';
import { AlbumView } from './albumView';
import { Sound } from './audio';
import {
  betterCard,
  captionCard,
  firstAskText,
  friendVar,
  hint1Card,
  hint2Card,
  oopsCard,
  richHtml,
  richText,
  secondAskParts,
  winCard,
  type CaptionIcon,
  type CaptionTone,
  type RichVars,
} from './cards';
import type { Mode } from './layout';
import { MapView } from './mapView';
import { Scene } from './scene';

type Screen = 'play' | 'map' | 'album';
/** The photo, in order: the last slide has landed; Owl has hopped in; the camera has flashed. */
type PhotoStep = 0 | 1 | 2;

const ARROWS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private readonly album: AlbumView;
  private progress: Progress = loadProgress();
  private level: Level = levelAt(this.progress.reached);
  private round: Round = newRound(this.level);
  /** Levels where "Can't jump!" has already opened. */
  private readonly oopsLevels = new Set<Level['id']>();
  private photo: PhotoStep | null = null;
  private evenBetter = false;
  /** Everyone is in the photo and the level is complete: a win, or Keep this photo after "Even better?". */
  private won: { readonly stars: number } | null = null;
  /** "Can't jump!" is open for this friend. */
  private oops: number | null = null;
  /** The friend who just shook. */
  private worried: number | null = null;
  private notice: 'far' | null = null;
  private hint: 0 | 1 | 2 = 0;
  private last: { readonly slide: Slide; readonly home: boolean; fresh: boolean } | null = null;
  private screen: Screen = 'play';
  private token = 0;
  private usingKeys = false;
  private slotKey = '';
  private mode: Mode = 'wide';

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'img' });
  private readonly fpLabel = el('span', 'lbl');
  private readonly pips = el('span', 'pips', { 'aria-hidden': 'true' });
  private readonly fpCount = el('b', '', { 'aria-hidden': 'true' });
  private readonly slLabel = el('span', 'lbl');
  private readonly slCount = el('b', '', { 'aria-hidden': 'true' });
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly albumButton = button('toy roundbtn', 'album');
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly mapBack = button('toy pill primary', 'mapBack');
  private readonly albumBack = button('toy pill primary', 'albumBack');
  // The message slot, and the words read out by screen readers.
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene((friend) => this.onFriend(friend));
    this.album = new AlbumView(
      (level) => {
        this.sound.play('open');
        this.goTo(level);
      },
      (index) => {
        this.sound.play('nope');
        this.announce(say('sayLocked', { n: index }));
      },
    );
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']), el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']));
      node.addEventListener('click', () => this.chooseLang(lang));
      return node;
    });
    this.build(host);
    this.wire();

    watchMotionPreference(() => this.render(true));
    onLangChange(() => this.applyLang());
    if (canFullscreen()) {
      this.showFullscreen();
      onFullscreenChange(() => this.showFullscreen());
    }
    this.layout(true);
    this.goTo(this.level, true);
    this.applyLang();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const defs = fragment(
      `<svg class="defs" aria-hidden="true" focusable="false"><defs>${symbols()}${iconSymbols()}${logoSymbol()}${LEVELS.map(backdrop).join('')}</defs></svg>`,
    );

    const hud = el('header', 'hud');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(fragment('<svg viewBox="0 0 48 48"><use href="#m-logo" width="48" height="48"/></svg>'));
    const brand = el('div', 'brand', {}, [logo, this.heading]);
    const foot = el('span', 'cico foot', { 'aria-hidden': 'true' });
    foot.append(fragment(icons.foot));
    const slideIcon = el('span', 'cico sl', { 'aria-hidden': 'true' });
    slideIcon.append(fragment(icons.slide));
    this.counter.append(foot, this.fpLabel, this.pips, this.fpCount, el('span', 'sep', { 'aria-hidden': 'true' }), slideIcon, this.slLabel, this.slCount);
    this.langGroup.append(...this.langButtons);
    this.albumButton.append(fragment(icons.grid));
    const tools = el('div', 'tools', {}, [this.langGroup, this.albumButton, this.muteButton, this.fullButton]);
    hud.append(brand, this.counter, tools);

    const stage = el('section', 'stagewrap');
    const sceneBox = el('div', 'scenebox', {}, [this.scene.svg]);
    stage.append(sceneBox, this.mapView.element, this.album.element, this.slot);

    const dock = el('footer', 'dock');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const play = el('div', 'dock-game', {}, [el('div', 'grp', {}, [this.undoButton, this.restartButton]), el('div', 'grp', {}, [this.hintButton])]);
    this.mapBack.append(fragment(icons.back), el('span'));
    this.albumBack.append(fragment(icons.back), el('span'));
    const mapDock = el('div', 'dock-map', {}, [this.mapView.legend, this.mapBack]);
    const albumDock = el('div', 'dock-lv', {}, [this.albumBack]);
    dock.append(play, mapDock, albumDock);

    this.root.append(defs, hud, stage, dock, this.liveRegion);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => this.undo());
    this.restartButton.addEventListener('click', () => this.restart());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.albumButton.addEventListener('click', () => this.toggleAlbum());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.mapBack.addEventListener('click', () => this.closeMap());
    this.albumBack.addEventListener('click', () => this.closeAlbum());
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) this.cardAction(target.dataset.act ?? '');
    });
    // Any tap or key wakes the sound up (browsers only allow it after one).
    this.root.addEventListener('pointerdown', () => {
      this.usingKeys = false;
      this.sound.unlock();
    });
    document.addEventListener('keydown', (event) => this.onKey(event));
    window.addEventListener('resize', () => this.layout());
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ' || event.key in ARROWS) this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.escape();
      return;
    }
    const dir = ARROWS[event.key];
    if (dir && this.screen === 'play') {
      // ← slides the friend to the right of the empty spot leftwards; an arrow with no friend on that side does nothing.
      if (!this.live) return;
      const moved = arrow(this.round, dir);
      if (!moved) return;
      event.preventDefault();
      this.afterTap(moved.round, moved.result, true);
    }
  }

  // ------------------------------------------------------------------ where things stand

  private get board() {
    return boardOf(this.round);
  }

  private get done(): boolean {
    return isDone(this.level, this.board);
  }

  /** Taps on friends do something. */
  private get live(): boolean {
    return this.screen === 'play' && this.photo === null && !this.evenBetter && !this.won && !this.done;
  }

  // ------------------------------------------------------------------ what a tap means

  private onFriend(friend: number): void {
    this.sound.unlock();
    if (this.screen !== 'play') return;
    if (!this.live) {
      // During the photo and on a finished level: a small shake, nothing else.
      this.scene.nope(friend);
      return;
    }
    const { round, result } = tap({ ...this.round, oopsShown: this.oopsLevels.has(this.level.id) }, friend);
    this.afterTap(round, result, false);
  }

  private afterTap(round: Round, result: TapResult, byArrow: boolean): void {
    this.round = round;
    if (result.kind === 'ignored') return;
    if (result.kind === 'cantJump') {
      this.oopsLevels.add(this.level.id);
      this.scene.nope(result.friend);
      this.sound.play('nope');
      this.hint = 0;
      this.worried = result.friend;
      if (result.firstTime) {
        this.oops = result.friend;
        this.notice = null;
        this.announce(`${say('oopsT')} ${say('oopsP')}`);
      } else {
        this.oops = null;
        this.notice = 'far';
        this.announce(say('capFar'));
      }
      this.render();
      return;
    }
    const { slide, home, done } = result;
    const wasStuck = isStuck(this.level, boardOf({ ...round, boards: round.boards.slice(0, -1) }));
    this.oops = null;
    this.worried = null;
    this.notice = null;
    this.hint = 0;
    this.last = { slide, home, fresh: true };
    this.sound.play(slide.change < 0 ? 'closer' : 'away');
    if (home) this.sound.home(slide.friend);
    this.render();
    this.scene.floatPill(slide.to, slide.change, home);
    const left = footprints(this.level, this.board);
    const words: string[] = [
      richText(slide.change < 0 ? 'sayCloser' : 'sayAway', { a: friendVar(this.level, slide.friend), dir: dirWord(slide.dir), f: footprintsWord(left) }),
    ];
    if (home) words.push(richText('capHome', { a: friendVar(this.level, slide.friend) }));
    if (done) {
      words.push(richText('capDone'));
      this.announce(words.join(' '));
      void this.takePhoto();
      return;
    }
    if (isStuck(this.level, this.board)) {
      words.push(richText('capStuck'));
      // The questioning "hmm?" only on arriving at a stuck position, not on every slide while stuck.
      if (!wasStuck) window.setTimeout(() => this.sound.play('hmm'), motion.calm ? 0 : 260);
    }
    this.announce(words.join(' '));
    if (byArrow || this.usingKeys) this.focusFriend(slide.friend);
  }

  /** The photo: Owl hops into the corner, the camera flashes, then the win card or "Even better?". */
  private async takePhoto(): Promise<void> {
    const token = ++this.token;
    this.photo = 0;
    this.render();
    await wait(motion.calm ? 0 : 500);
    if (token !== this.token) return;
    this.photo = 1;
    this.sound.play('boing');
    this.render();
    await wait(motion.calm ? 0 : 1000);
    if (token !== this.token) return;
    this.photo = 2;
    this.sound.play('shutter');
    this.scene.flash();
    this.render();
    await wait(motion.calm ? 0 : 1200);
    if (token !== this.token) return;
    this.photo = null;
    const used = this.round.slides.length;
    const best = quickest(this.level);
    if (used === best) {
      this.complete(3);
      this.sound.win(squares(this.level) - 1);
      this.render();
      this.announce(say('sayWin', { n: used }));
    } else {
      this.evenBetter = true;
      this.sound.play('hmm');
      this.render();
      this.announce(`${say('sayBetter', { n: used, m: used - best })} ${say('betterT')}`);
    }
    this.focusCard();
  }

  private complete(stars: number): void {
    this.won = { stars };
    this.progress = recordComplete(this.progress, this.level, stars).progress;
    saveProgress(this.progress);
  }

  // ------------------------------------------------------------------ undo, restart, hint

  private undo(): void {
    if (this.screen !== 'play' || this.photo !== null || this.won) return;
    this.oops = null;
    this.worried = null;
    this.notice = null;
    this.hint = 0;
    if (!this.round.slides.length) {
      this.render();
      return;
    }
    const back = this.round.slides[this.round.slides.length - 1];
    this.round = undoRound(this.round);
    this.evenBetter = false;
    this.last = null;
    this.sound.play('undo');
    this.render();
    this.announce(say('sayUndo', { f: footprintsWord(footprints(this.level, this.board)) }));
    if (this.usingKeys) this.focusFriend(back.friend);
  }

  private restart(): void {
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'album') this.closeAlbum(false);
    this.reset();
    this.sound.play('restart');
    this.render();
    this.announce(say('sayRestart', { f: footprintsWord(footprints(this.level, this.board)) }));
  }

  private reset(): void {
    this.token += 1;
    this.round = newRound(this.level, this.oopsLevels.has(this.level.id));
    this.photo = null;
    this.evenBetter = false;
    this.won = null;
    this.oops = null;
    this.worried = null;
    this.notice = null;
    this.hint = 0;
    this.last = null;
    this.slotKey = '';
  }

  private askHint(): void {
    if (this.screen !== 'play' || this.photo !== null || this.won) return;
    if (this.evenBetter) {
      // Step back to the last position that was still on a quickest way, and ask the question there.
      this.round = backTo(this.round, rewindCount(this.round));
      this.evenBetter = false;
      this.last = null;
      this.oops = null;
      this.worried = null;
      this.notice = null;
      this.hint = 1;
      this.sound.play('undo');
      this.render();
      this.announce(`${say('sayRewind', { f: footprintsWord(footprints(this.level, this.board)) })} ${firstAskText(firstAsk(this.level, this.board))}`);
      return;
    }
    this.oops = null;
    this.worried = null;
    this.notice = null;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) {
      this.sound.play('hint');
      this.announce(firstAskText(firstAsk(this.level, this.board)));
    } else if (this.hint === 2) {
      this.sound.play('reveal');
      const ask = secondAsk(this.level, this.board);
      if (ask) {
        const { key, vars } = secondAskParts(this.level, ask);
        this.announce(richText(key, vars));
      }
    }
    this.render();
  }

  // ------------------------------------------------------------------ cards, the album, the map

  private cardAction(act: string): void {
    this.sound.unlock();
    if (act === 'oopsOk') {
      this.oops = null;
      this.worried = null;
      this.sound.play('blip');
      this.render();
      if (this.usingKeys) this.focusFriend(this.firstMovable());
    } else if (act === 'keep') {
      if (!this.evenBetter) return;
      const used = this.round.slides.length;
      const best = quickest(this.level);
      this.evenBetter = false;
      this.complete(starsFor(used, best));
      this.sound.win(squares(this.level) - 1);
      this.render();
      this.announce(say('sayKept', { n: used, b: best }));
      this.focusCard();
    } else if (act === 'again') this.restart();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) {
        this.sound.play('open');
        this.goTo(next);
      }
    }
  }

  private goTo(level: Level, first = false): void {
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'album') this.closeAlbum(false);
    this.level = level;
    this.reset();
    this.scene.setLevel(level, levelName(level));
    this.scene.setTitle(this.sceneLabel());
    this.prepareTable();
    this.render(true);
    if (!first) {
      this.announce(`${say('sayLevel', { n: levelNumber(level), name: levelName(level) })} ${this.sceneLabel()}`);
      if (this.usingKeys) this.focusFriend(this.firstMovable());
    }
  }

  /** The 3×3 table is built the first time the bonus level needs it: in idle time while level 4 is played, or now. */
  private prepareTable(): void {
    const big = LEVELS.find((level) => usesTable(level));
    if (!big || isTableBuilt(big)) return;
    const build = () => {
      const { ms } = tableFor(big);
      this.root.dataset.tableMs = String(Math.round(ms));
    };
    if (usesTable(this.level)) build();
    else if (levelNumber(this.level) >= LEVELS.length - 1) {
      const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
      if (idle) idle(build);
      else window.setTimeout(build, 1500);
    }
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.mapView.show(this.level, this.round.slides);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.mapBack.focus();
  }

  private closeMap(withSound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    this.mapView.hide();
    if (withSound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (withSound && this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus();
  }

  private toggleAlbum(): void {
    if (this.photo !== null) return;
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'album') {
      this.closeAlbum();
      return;
    }
    this.screen = 'album';
    this.album.open(this.progress, this.level);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.album.focusCurrent();
  }

  private closeAlbum(withSound = true): void {
    if (this.screen !== 'album') return;
    this.screen = 'play';
    this.album.close();
    if (withSound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (withSound && this.usingKeys) this.albumButton.focus();
  }

  private escape(): void {
    if (this.screen === 'map') this.closeMap();
    else if (this.screen === 'album') this.closeAlbum();
    else if (this.oops !== null) this.cardAction('oopsOk');
    else if (this.hint && this.live) {
      this.hint = 0;
      this.render();
    }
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
    setText(this.fpLabel, 'fpLbl');
    setText(this.slLabel, 'slLbl');
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const label = (node: HTMLButtonElement, key: StringKey) => {
      node.setAttribute('aria-label', say(key));
      const words = node.querySelector('span');
      if (words) words.textContent = say(key);
    };
    label(this.undoButton, 'undo');
    label(this.restartButton, 'restart');
    label(this.hintButton, 'hint');
    this.albumButton.setAttribute('aria-label', say('album'));
    this.albumButton.title = say('album');
    label(this.mapBack, 'back');
    this.mapBack.removeAttribute('aria-label');
    label(this.albumBack, 'backGame');
    this.albumBack.removeAttribute('aria-label');
    this.scene.setTitle(this.sceneLabel());
    this.scene.setEaselName(levelName(this.level));
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    if (this.screen === 'album') this.album.draw(this.progress, this.level);
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ layout

  private currentMode(): Mode {
    if (matchMedia('(max-aspect-ratio: 4/5)').matches) return 'portrait';
    if (matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)').matches) return 'short';
    return 'wide';
  }

  private layout(force = false): void {
    const mode = this.currentMode();
    if (mode === this.mode && !force) return;
    this.mode = mode;
    this.root.dataset.mode = mode;
    this.scene.setMode(mode);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private sceneLabel(): string {
    return say('sceneAlt', { r: this.level.rows, c: this.level.cols, n: squares(this.level) - 1 });
  }

  private friendLabel(friend: number, steps: number, at: number, dir: Dir | undefined): string {
    const name = friendName(this.level.friends[friend - 1]);
    const r = Math.floor(at / this.level.cols) + 1;
    const c = (at % this.level.cols) + 1;
    const base = steps ? say('tileLbl', { name, r, c, k: stepsWord(steps) }) : say('tileHome', { name, r, c });
    return base + (dir ? say('tileCan', { dir: dirWord(dir) }) : '');
  }

  private currentSecondAsk(): SecondAskInfo | null {
    if (this.hint !== 2 || !this.live) return null;
    return secondAsk(this.level, this.board);
  }

  private render(instant = false): void {
    const level = this.level;
    const board = this.board;
    const n = squares(level);
    this.root.dataset.screen = this.screen;
    const second = this.currentSecondAsk();
    const steps = footprintsEach(level, board);
    const live = this.live;
    const owlIn = (this.photo !== null && this.photo >= 1) || this.evenBetter || Boolean(this.won);
    const movable = new Map<number, Dir>();
    if (live) for (const slide of slidesFrom(level, board)) movable.set(slide.friend, slide.dir);
    const moods: Mood[] = [];
    const looks: Look[] = [];
    const labels: string[] = [];
    for (let k = 1; k < n; k += 1) {
      const at = board.indexOf(k);
      moods[k] = owlIn ? 'cheese' : this.worried === k ? 'worried' : steps[k] ? 'idle' : 'home';
      const spot = k - 1;
      const lx = (spot % level.cols) - (at % level.cols);
      const ly = Math.floor(spot / level.cols) - Math.floor(at / level.cols);
      const len = Math.hypot(lx, ly) || 1;
      looks[k] = steps[k] ? [lx / len, ly / len] : null;
      labels[k] = live ? this.friendLabel(k, steps[k], at, movable.get(k)) : '';
    }
    let owlMood: OwlBodyMood = 'idle';
    if (this.won || this.photo !== null) owlMood = 'happy';
    else if (this.oops !== null) owlMood = 'worried';
    else if ((this.hint > 0 && live) || isStuck(level, board) || this.evenBetter) owlMood = 'think';
    const gap = board.indexOf(0);
    this.scene.update(
      {
        board,
        moods,
        looks,
        steps,
        badges: !owlIn,
        movable,
        labels,
        gapLabel: say('gapLbl', { r: Math.floor(gap / level.cols) + 1, c: (gap % level.cols) + 1 }),
        owlIn,
        owlMood,
        flash: this.photo === 2,
        hint: second ? { friend: second.friend, dir: second.dir } : null,
        confetti: Boolean(this.won) && this.screen === 'play',
      },
      instant,
    );

    this.renderCounter(steps);

    // Dock.
    this.undoButton.disabled = Boolean(this.won) || this.photo !== null || this.round.slides.length === 0;
    this.hintButton.disabled = Boolean(this.won) || this.photo !== null;
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.root.dataset.size = `${level.rows}x${level.cols}`;

    this.renderSlot(second);
  }

  private renderCounter(steps: readonly number[]): void {
    const level = this.level;
    const n = squares(level);
    const last = this.last?.fresh ? this.last : null;
    let markup = '';
    let total = 0;
    for (let k = 1; k < n; k += 1) {
      const d = steps[k];
      const colour = COLOURS[level.friends[k - 1]];
      const gained = last && last.slide.friend === k && last.slide.change > 0;
      const lost = last && last.slide.friend === k && last.slide.change < 0 && !motion.calm;
      if (!d && !lost) continue;
      total += d;
      markup += '<span class="grp">';
      for (let j = 0; j < d; j += 1) markup += `<i style="background:${colour}"${gained && j === d - 1 ? ' class="new"' : ''}></i>`;
      if (lost) markup += `<i class="out" style="background:${colour}"></i>`;
      markup += '</span>';
    }
    if (!total) markup = '<span class="none"></span>';
    if (this.last) this.last.fresh = false;
    this.pips.innerHTML = markup;
    this.pips.classList.toggle('many', total > 14);
    this.fpCount.textContent = String(total);
    this.fpCount.classList.toggle('zero', total === 0);
    const used = this.round.slides.length;
    this.slCount.textContent = String(used);
    this.counter.setAttribute('aria-label', say('counterAria', { f: footprintsWord(total), s: slidesWord(used) }));
  }

  /** The caption: always up when no card or hint is. It leads with the footprints. */
  private captionParts(): { key: StringKey; vars: RichVars; icon: CaptionIcon; tone: CaptionTone } {
    const level = this.level;
    if (this.photo !== null) return { key: this.photo === 2 ? 'capCheese' : 'capDone', vars: {}, icon: 'camera', tone: 'good' };
    if (this.notice === 'far') return { key: 'capFar', vars: {}, icon: 'tap', tone: 'warn' };
    if (isStuck(level, this.board)) return { key: 'capStuck', vars: {}, icon: 'foot', tone: 'dark' };
    const last = this.last;
    if (last) {
      const vars = { a: friendVar(level, last.slide.friend) };
      if (last.home) return { key: 'capHome', vars, icon: 'check', tone: 'good' };
      return last.slide.change < 0 ? { key: 'capCloser', vars, icon: 'foot', tone: 'good' } : { key: 'capAway', vars, icon: 'foot', tone: 'dark' };
    }
    return { key: 'capStart', vars: {}, icon: 'tap', tone: '' };
  }

  private renderSlot(second: SecondAskInfo | null): void {
    const level = this.level;
    let key = '';
    let build: (() => HTMLElement) | null = null;
    if (this.screen !== 'play') {
      key = this.screen;
    } else if (this.won) {
      const slides = this.round.slides;
      const stars = this.won.stars;
      key = `won-${stars}-${slides.length}`;
      build = () => winCard(level, slides, stars, quickest(level), nextLevel(level) !== null);
    } else if (this.oops !== null) {
      const friend = this.oops;
      key = `oops-${friend}`;
      build = () => oopsCard(level, friend);
    } else if (this.evenBetter) {
      const slides = this.round.slides;
      const best = quickest(level);
      key = `better-${slides.length}`;
      build = () => betterCard(slides, awaySlides(slides), slides.length - best, best);
    } else if (this.hint === 1 && this.live) {
      const ask = firstAsk(level, this.board);
      key = `hint1-${ask.question}-${this.round.slides.length}-${this.board.join('')}`;
      build = () => hint1Card(level, ask);
    } else if (second) {
      key = `hint2-${JSON.stringify(second)}`;
      build = () => hint2Card(level, second);
    } else {
      const parts = this.captionParts();
      const html = richHtml(parts.key, parts.vars);
      key = `cap-${parts.key}-${parts.tone}-${html}`;
      build = () => captionCard(parts.icon, html, parts.tone);
    }
    key = `${getLang()}:${level.id}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? card.className : '';
  }

  // ------------------------------------------------------------------ focus and words

  private firstMovable(): number {
    return slidesFrom(this.level, this.board)[0]?.friend ?? 1;
  }

  /** After an ending, focus goes to the card's primary button. */
  private focusCard(): void {
    window.setTimeout(() => this.slot.querySelector<HTMLElement>('.toy.primary')?.focus({ preventScroll: true }), 0);
  }

  /** After a slide, focus stays on the friend who slid. */
  private focusFriend(friend: number): void {
    const node = this.scene.friendElement(friend);
    if (node && node.getAttribute('tabindex') === '0') node.focus({ preventScroll: true });
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}
