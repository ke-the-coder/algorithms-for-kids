/**
 * The game: what the child has done, what each tap means, and keeping the
 * scene, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the search, the hints and the map are in logic/; the drawing
 * and walking are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { symbols, type Mood, type MoonMood } from '../art/characters';
import { iconSymbols, icons } from '../art/icons';
import { friendName, levelName, minutes, say, setText, type StringKey } from '../i18n';
import { firstAsk, rewind, secondAsk, type SecondAsk } from '../logic/hints';
import { levelAt, levelNumber, nextLevel, type Level } from '../logic/levels';
import { loadProgress, recordComplete, saveProgress, type Progress } from '../logic/progress';
import {
  crossingFor,
  ending,
  friendsOn,
  minutesOf,
  overLight,
  positionsAlong,
  sideOf,
  stars,
  tapFriend,
  type Crossing,
  type Ending,
  type Position,
} from '../logic/rules';
import { quickestRoute, quickestTime } from '../logic/solver';
import { Sound } from './audio';
import {
  captionCard,
  darkCard,
  fasterCard,
  firstAskText,
  friendVar,
  friendsVar,
  hint1Card,
  hint2Card,
  oopsCard,
  richHtml,
  richText,
  secondAskParts,
  winCard,
  type RichVars,
} from './cards';
import type { Mode } from './layout';
import { LevelsView } from './levelsView';
import { MapView } from './mapView';
import { MS_PER_MINUTE, Scene, type Walk } from './scene';

type Oops = { readonly kind: 'tooMany' | 'noLight'; readonly friend: number };
type Screen = 'play' | 'map' | 'levels';

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private readonly levelsView: LevelsView;
  private progress: Progress = loadProgress();
  private level: Level = levelAt(this.progress.reached);
  private history: Crossing[] = [];
  private picked: number[] = [];
  private walk: Walk | null = null;
  private end: Ending = null;
  /** Everyone is home and the level is complete: a win, or Keep it after "Even faster?". */
  private won: { readonly stars: number } | null = null;
  private oops: Oops | null = null;
  private notice: 'pick' | null = null;
  private hint: 0 | 1 | 2 = 0;
  private screen: Screen = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';
  private mode: Mode = 'wide';

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'img' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly pips = el('span', 'pips', { 'aria-hidden': 'true' });
  private readonly count = el('b', '', { 'aria-hidden': 'true' });
  private readonly unit = el('span', 'unit', { 'aria-hidden': 'true' });
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly levelsButton = button('toy roundbtn', 'levels');
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly goButton = button('toy go dim', 'go');
  private readonly goLabel = el('span');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly mapBack = button('toy pill primary', 'mapBack');
  private readonly levelsBack = button('toy pill primary', 'levelsBack');
  // The message slot, and the words read out by screen readers.
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene(
      (friend) => this.onFriend(friend),
      () => void this.go(),
    );
    this.levelsView = new LevelsView((level) => {
      this.sound.play('open');
      void this.goTo(level);
    });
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
    void this.goTo(this.level, true);
    this.applyLang();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const defs = fragment(`<svg class="defs" aria-hidden="true" focusable="false"><defs>${symbols()}${iconSymbols()}</defs></svg>`);

    const hud = el('header', 'hud');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(fragment('<svg viewBox="0 0 48 48"><use href="#m-logo" width="48" height="48"/></svg>'));
    const brand = el('div', 'brand', {}, [logo, this.heading]);
    const lamp = el('span', 'lamp', { 'aria-hidden': 'true' });
    lamp.append(fragment(icons.lantern));
    this.counter.append(lamp, this.counterLabel, this.pips, this.count, this.unit);
    this.langGroup.append(...this.langButtons);
    this.levelsButton.append(fragment(icons.grid));
    const tools = el('div', 'tools', {}, [this.langGroup, this.levelsButton, this.muteButton, this.fullButton]);
    hud.append(brand, this.counter, tools);

    const stage = el('section', 'stagewrap');
    const sceneBox = el('div', 'scenebox', {}, [this.scene.svg]);
    stage.append(sceneBox, this.mapView.element, this.levelsView.element, this.slot);

    const dock = el('footer', 'dock');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    this.goButton.append(this.goLabel, fragment(icons.arrow));
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const play = el('div', 'dock-game', {}, [
      el('div', 'grp', {}, [this.undoButton, this.restartButton]),
      el('div', 'centre', {}, [this.goButton]),
      el('div', 'grp right', {}, [this.hintButton]),
    ]);
    this.mapBack.append(fragment(icons.back), el('span'));
    this.levelsBack.append(fragment(icons.back), el('span'));
    const mapDock = el('div', 'dock-map', {}, [this.mapView.legend, this.mapBack]);
    const levelsDock = el('div', 'dock-lv', {}, [this.levelsBack]);
    dock.append(play, mapDock, levelsDock);

    this.root.append(defs, hud, stage, dock, this.liveRegion);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => this.undo());
    this.restartButton.addEventListener('click', () => this.restart());
    this.goButton.addEventListener('click', () => void this.go());
    this.goButton.addEventListener('animationend', (event) => {
      if (event.animationName === 'nope') this.goButton.classList.remove('nope');
    });
    this.hintButton.addEventListener('click', () => this.askHint());
    this.levelsButton.addEventListener('click', () => this.openLevels());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.mapBack.addEventListener('click', () => this.closeMap());
    this.levelsBack.addEventListener('click', () => this.closeLevels());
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
    if (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ') this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.escape();
      return;
    }
    if ((event.key === 'g' || event.key === 'G') && this.screen === 'play') {
      this.usingKeys = true;
      event.preventDefault();
      void this.go();
    }
  }

  // ------------------------------------------------------------------ where things stand

  private get position(): Position {
    const along = positionsAlong(this.history);
    return along[along.length - 1];
  }

  private get used(): number {
    return minutesOf(this.history);
  }

  /** Minutes shown in the light: the walk so far counts minute by minute. */
  private get shownUsed(): number {
    return this.used + (this.walk ? this.walk.ticks : 0);
  }

  private get playing(): boolean {
    return this.screen === 'play';
  }

  /** Taps on friends and Go do something. */
  private get live(): boolean {
    return this.playing && !this.busy && !this.end;
  }

  // ------------------------------------------------------------------ what a tap means

  private onFriend(friend: number): void {
    this.sound.unlock();
    if (!this.live) return;
    this.notice = null;
    this.oops = null;
    const result = tapFriend(this.position, this.picked, friend, Boolean(this.end));
    const id = this.level.friends[friend];
    if (result.kind === 'tooMany' || result.kind === 'noLight') {
      this.oops = { kind: result.kind, friend };
      this.scene.nope(friend);
      this.sound.play('oops');
      this.announce(richText(result.kind === 'tooMany' ? 'oopsThreeT' : 'oopsDarkT') + ' ' + richText(result.kind === 'tooMany' ? 'oopsThreeP' : 'oopsDarkP'));
      this.render();
      return;
    }
    if (result.kind === 'ignored') return;
    this.picked = [...result.picked];
    if (result.kind === 'picked') this.sound.pick(id);
    else this.sound.unpick(id);
    this.render();
    this.announce(this.hint === 2 ? this.secondAskWords() : this.captionParts().text);
  }

  private async go(): Promise<void> {
    this.sound.unlock();
    if (!this.playing || this.busy) return;
    if (this.end || this.picked.length === 0) {
      this.shakeGo();
      this.sound.play('nope');
      if (!this.end) {
        this.oops = null;
        this.notice = 'pick';
        this.hint = 0;
        this.render();
        this.announce(say('capPick'));
      }
      return;
    }
    const from = this.position;
    const crossing = crossingFor(this.level, from, this.picked);
    const light = this.level.light;
    this.oops = null;
    this.notice = null;
    this.hint = 0;
    this.busy = true;
    this.walk = { crossing, ticks: 0 };
    this.sound.footsteps(crossing.minutes, motion.calm ? 0 : (crossing.minutes * MS_PER_MINUTE + 220) / 1000);
    this.render();
    this.announce(this.captionParts().text);
    const usedBefore = this.used;
    await this.scene.walk(crossing, from.light, (minute) => {
      if (!this.walk) return;
      this.walk = { crossing, ticks: minute };
      const shown = usedBefore + minute;
      if (shown <= light) this.sound.play('tick');
      if (shown === light && minute < crossing.minutes) {
        this.sound.play('lightOut');
        this.announce(say('sayLightOut'));
      }
      this.render();
    });
    if (this.walk?.crossing !== crossing) return;
    this.scene.afterWalk();
    this.history.push(crossing);
    this.picked = [];
    this.walk = null;
    this.busy = false;
    this.end = ending(this.level, this.position, this.used);
    this.afterCrossing(crossing);
  }

  private afterCrossing(crossing: Crossing): void {
    const left = this.level.light - this.used;
    const who = friendsVar(this.level, crossing.group).text;
    const crossed = left > 0 ? say('sayCrossed', { who, mm: minutes(crossing.minutes), ll: minutes(left) }) : say('sayCrossedOut', { who, mm: minutes(crossing.minutes) });
    if (this.end === 'win') {
      void this.celebrate(crossed);
      return;
    }
    if (this.end === 'evenFaster') {
      this.sound.play('hmm');
      this.render();
      this.announce(`${crossed} ${say('sayFaster', { u: this.used, oo: minutes(overLight(this.level, this.used)) })} ${say('fasterT')}`);
      this.focusCard();
      return;
    }
    if (this.end === 'outOfLight') {
      window.setTimeout(() => this.sound.play('outOfLight'), motion.calm ? 0 : 200);
      const waiting = friendsOn(this.level, this.position, 'near');
      const words =
        waiting.length === this.level.minutes.length ? say('sayDarkAll') : say('sayDark', { who: friendsVar(this.level, waiting).text });
      this.render();
      this.announce(`${crossed} ${words}`);
      this.focusCard();
      return;
    }
    this.render();
    this.announce(crossed);
    this.focusFirstFriend();
  }

  /** Everyone home within the light: the friends jump, the Moon comes out, confetti; then the win card. */
  private async celebrate(crossed: string): Promise<void> {
    this.complete(stars(this.level, this.used));
    this.busy = true;
    this.render();
    this.sound.win(this.level.friends, true);
    const token = this.level;
    await wait(motion.calm ? 0 : 1000);
    if (this.level !== token || !this.won) return;
    this.busy = false;
    this.render();
    this.announce(`${crossed} ${say('sayWin', { u: this.used })}`);
    this.focusCard();
  }

  private complete(starCount: number): void {
    this.won = { stars: starCount };
    this.progress = recordComplete(this.progress, this.level, starCount).progress;
    saveProgress(this.progress);
  }

  private shakeGo(): void {
    if (motion.calm) return;
    this.goButton.classList.remove('nope');
    void this.goButton.offsetWidth;
    this.goButton.classList.add('nope');
  }

  // ------------------------------------------------------------------ undo, restart, hint

  private undo(): void {
    if (!this.playing || this.busy || this.won) return;
    this.oops = null;
    this.notice = null;
    this.hint = 0;
    if (this.picked.length && !this.end) {
      this.picked = [];
      this.sound.play('rewind');
      this.render();
      return;
    }
    if (!this.history.length) {
      this.render();
      return;
    }
    this.history = this.history.slice(0, -1);
    this.picked = [];
    this.end = null;
    this.sound.play('rewind');
    this.render();
    this.announce(say('sayUndo', { ll: minutes(this.level.light - this.used) }));
    this.focusFirstFriend(true);
  }

  private restart(): void {
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'levels') this.closeLevels(false);
    if (this.walk) this.scene.cancelWalk();
    this.reset();
    this.sound.play('restart');
    this.render();
    this.announce(say('sayRestart', { L: this.level.light }));
    this.focusFirstFriend(true);
  }

  private reset(): void {
    this.history = [];
    this.picked = [];
    this.walk = null;
    this.end = null;
    this.won = null;
    this.oops = null;
    this.notice = null;
    this.hint = 0;
    this.busy = false;
    this.slotKey = '';
  }

  private askHint(): void {
    if (!this.playing || this.busy || this.won) return;
    if (this.end === 'evenFaster' || this.end === 'outOfLight') {
      // Step back to the last moment the plan could still be the quickest, and ask the question there.
      this.history = this.history.slice(0, rewind(this.level, this.history));
      this.picked = [];
      this.end = null;
      this.oops = null;
      this.hint = 1;
      this.sound.play('rewind');
      this.render();
      this.announce(`${say('sayRewind', { ll: minutes(this.level.light - this.used) })} ${firstAskText(firstAsk(this.level, this.history))}`);
      return;
    }
    this.oops = null;
    this.notice = null;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) {
      this.sound.play('hint');
      this.announce(firstAskText(firstAsk(this.level, this.history)));
    } else if (this.hint === 2) {
      this.sound.play('reveal');
      this.announce(this.secondAskWords());
    }
    this.render();
  }

  private secondAskWords(): string {
    const { key, vars } = secondAskParts(this.level, secondAsk(this.level, this.history, this.picked));
    return richText(key, vars);
  }

  // ------------------------------------------------------------------ cards, levels, the map

  private cardAction(act: string): void {
    this.sound.unlock();
    if (act === 'oopsOk') {
      this.oops = null;
      this.sound.play('blip');
      this.render();
      this.focusFirstFriend(true);
    } else if (act === 'keep') {
      if (this.end !== 'evenFaster') return;
      this.complete(stars(this.level, this.used));
      this.sound.win(this.level.friends, false);
      this.render();
      this.announce(`${say('winTHome')} ${say('sayHome', { u: this.used })} ${say('winMore', { b: quickestTime(this.level) })}`);
      this.focusCard();
    } else if (act === 'again') this.restart();
    else if (act === 'undo') this.undo();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) {
        this.sound.play('open');
        void this.goTo(next);
      }
    }
  }

  private async goTo(level: Level, first = false): Promise<void> {
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'levels') this.closeLevels(false);
    if (this.walk) this.scene.cancelWalk();
    this.level = level;
    this.reset();
    this.scene.setLevel(level);
    this.scene.setTitle(this.sceneLabel());
    this.render(true);
    if (!first) {
      this.announce(`${say('sayLevel', { n: levelNumber(level), name: levelName(level) })} ${this.sceneLabel()}`);
      this.focusFirstFriend(true);
    }
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.mapView.show(this.level, this.history);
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

  private openLevels(): void {
    if (this.busy && this.walk) return;
    if (this.screen === 'map') this.closeMap(false);
    if (this.screen === 'levels') {
      this.closeLevels();
      return;
    }
    this.screen = 'levels';
    this.levelsView.open(this.progress, this.level);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.levelsView.focusCurrent();
  }

  private closeLevels(withSound = true): void {
    if (this.screen !== 'levels') return;
    this.screen = 'play';
    this.levelsView.close();
    if (withSound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (withSound && this.usingKeys) this.levelsButton.focus();
  }

  private escape(): void {
    if (this.screen === 'map') this.closeMap();
    else if (this.screen === 'levels') this.closeLevels();
    else if (this.oops) this.cardAction('oopsOk');
    else if (this.hint && !this.busy) {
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
    setText(this.counterLabel, 'lightLbl');
    this.unit.textContent = say('minUnit');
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
    this.goLabel.textContent = say('go');
    this.goButton.setAttribute('aria-label', say('go'));
    this.levelsButton.setAttribute('aria-label', say('levels'));
    this.levelsButton.title = say('levels');
    label(this.mapBack, 'back');
    this.mapBack.removeAttribute('aria-label');
    label(this.levelsBack, 'backGame');
    this.levelsBack.removeAttribute('aria-label');
    this.scene.setTagUnit(say('minUnit'));
    this.scene.setTitle(this.sceneLabel());
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    if (this.screen === 'levels') this.levelsView.draw(this.progress, this.level);
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ layout

  private currentMode(): Mode {
    if (matchMedia('(max-aspect-ratio: 4/5)').matches) return window.innerWidth <= 560 ? 'narrow' : 'portrait';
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
    return say('sceneAlt', { n: this.level.minutes.length, L: this.level.light });
  }

  private friendLabel(friend: number): string {
    const position = this.position;
    const far = sideOf(position, friend) === 'far';
    const withLight = sideOf(position, friend) === position.light;
    const key: StringKey = far ? (withLight ? 'friendFarLight' : 'friendFar') : withLight ? 'friendNearLight' : 'friendNear';
    const name = friendName(this.level.friends[friend]);
    return say(key, { name, mm: minutes(this.level.minutes[friend]) }) + (this.picked.includes(friend) ? say('friendSel') : '');
  }

  private currentSecondAsk(): SecondAsk | null {
    if (this.hint !== 2 || !this.live) return null;
    return secondAsk(this.level, this.history, this.picked);
  }

  private render(instant = false): void {
    const level = this.level;
    const position = this.position;
    const n = level.minutes.length;
    this.root.dataset.screen = this.screen;
    const second = this.currentSecondAsk();
    const shown = this.shownUsed;
    const sleepyAt = (friend: number) => this.end === 'outOfLight' && sideOf(position, friend) === 'near';

    const moods: Mood[] = level.friends.map((_, friend) => {
      if (this.won || this.end === 'evenFaster' || this.end === 'win') return 'happy';
      if (sleepyAt(friend)) return 'sleepy';
      if (this.oops?.friend === friend) return 'worried';
      if (this.walk?.crossing.group.includes(friend)) return 'idle';
      if (this.picked.includes(friend)) return 'happy';
      return 'idle';
    });
    let moon: MoonMood = 'idle';
    if (this.won) moon = 'happy';
    else if (this.end === 'evenFaster' || (this.hint > 0 && this.playing)) moon = 'think';
    else if (this.end === 'outOfLight' || this.oops) moon = 'worried';
    let dark = 0;
    if (this.won) dark = 0;
    else if (this.end === 'outOfLight') dark = 0.5;
    else if (this.end === 'evenFaster') dark = 0.3;
    else if (shown >= level.light) dark = 0.45;

    const tappable = this.live;
    this.scene.update(
      {
        position,
        picked: this.picked,
        walk: this.walk,
        ended: Boolean(this.end),
        moods,
        labels: level.friends.map((_, friend) => (tappable ? this.friendLabel(friend) : null)),
        sleepy: level.friends.map((_, friend) => sleepyAt(friend)),
        jump: Boolean(this.won),
        worried: this.oops?.friend ?? null,
        hintTarget: second?.kind === 'tap' ? second.target : second?.kind === 'stepBack' ? second.friend : null,
        lightLeft: level.light - shown,
        light: level.light,
        moon,
        moonOut: Boolean(this.won),
        dark,
        confetti: Boolean(this.won) && this.playing,
        tag: this.walk ? this.walk.crossing.minutes : this.live && this.picked.length ? crossingFor(level, position, this.picked).minutes : null,
        bridgeLive: this.live && this.picked.length > 0,
        bridgeLabel: say('bridgeLbl'),
      },
      instant,
    );

    // The light in the top bar: one pip per minute, spent ones on the left.
    this.renderPips(shown);
    this.counter.classList.toggle('out', shown >= level.light);
    this.counter.setAttribute('aria-label', say('lightAria', { ll: minutes(Math.max(0, level.light - shown)) }));

    // Dock.
    const ready = this.live && this.picked.length > 0;
    this.goButton.classList.toggle('dim', !ready);
    // The arrow points the way the next crossing walks: back to the left when the lantern is over by the house.
    this.goButton.classList.toggle('back', position.light === 'far');
    this.goButton.classList.toggle('ready', ready && this.hint !== 2);
    this.goButton.classList.toggle('hinted', second?.kind === 'go');
    this.undoButton.classList.toggle('hinted', second?.kind === 'undo');
    this.undoButton.disabled = Boolean(this.won) || (this.history.length === 0 && this.picked.length === 0);
    this.hintButton.disabled = Boolean(this.won);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.root.dataset.friends = String(n);

    this.renderSlot(second);
  }

  private renderPips(shown: number): void {
    const light = this.level.light;
    let preview = 0;
    if (this.walk) preview = this.walk.crossing.minutes - this.walk.ticks;
    else if (this.live && this.picked.length) preview = crossingFor(this.level, this.position, this.picked).minutes;
    const total = Math.max(light, shown + preview);
    let markup = '';
    for (let k = 0; k < total; k += 1) {
      let cls = k < shown ? (k < light ? '' : 'gone') : k < light ? 'on' : 'over';
      if (k >= shown && k < shown + preview) cls += ' use';
      markup += `<i class="${cls.trim()}"></i>`;
      if (k % 5 === 4 && k < total - 1) markup += '<em></em>';
    }
    this.pips.innerHTML = markup;
    this.pips.classList.toggle('many', total > 18);
    this.count.textContent = String(Math.max(0, light - shown));
  }

  /** The caption: always up when no card or hint is. It leads with the minutes. */
  private captionParts(): { key: StringKey; vars: RichVars; icon: 'tap' | 'clock' | 'lantern'; tone: '' | 'warn' | 'dark'; text: string } {
    const level = this.level;
    const left = level.light - this.shownUsed;
    const make = (key: StringKey, vars: RichVars, icon: 'tap' | 'clock' | 'lantern', tone: '' | 'warn' | 'dark' = '') => ({
      key,
      vars,
      icon,
      tone,
      text: richText(key, vars),
    });
    const walk = this.walk;
    if (walk) {
      if (left <= 0 && walk.ticks < walk.crossing.minutes) return make('capOut', {}, 'lantern', 'dark');
      const group = walk.crossing.group;
      if (group.length === 2) return make('capWalkPair', { a: friendVar(level, group[0]), b: friendVar(level, group[1]) }, 'clock');
      return make('capWalkOne', { a: friendVar(level, group[0]), mm: minutes(walk.crossing.minutes) }, 'clock');
    }
    if (this.notice === 'pick') return make('capPick', {}, 'tap');
    if (!this.picked.length) {
      const key: StringKey = this.history.length === 0 ? 'capStart' : this.position.light === 'far' ? 'capBack' : 'capNext';
      return make(key, {}, 'tap');
    }
    const crossing = crossingFor(level, this.position, this.picked);
    if (crossing.minutes > left) return make('capShort', { ll: minutes(left), mm: minutes(crossing.minutes) }, 'lantern', 'warn');
    if (this.picked.length === 1)
      return make(this.position.light === 'far' ? 'capOneBack' : 'capOne', { a: friendVar(level, this.picked[0]), mm: minutes(crossing.minutes) }, 'clock');
    return make('capTwo', { mm: minutes(crossing.minutes) }, 'clock');
  }

  private renderSlot(second: SecondAsk | null): void {
    const level = this.level;
    let key = '';
    let build: (() => HTMLElement) | null = null;
    if (this.screen !== 'play') {
      key = this.screen;
    } else if (this.won) {
      if (!this.busy) {
        const history = this.history;
        const starCount = this.won.stars;
        key = `won-${starCount}-${history.length}`;
        build = () => winCard(level, history, starCount, quickestTime(level), nextLevel(level) !== null);
      }
    } else if (this.oops) {
      const oops = this.oops;
      const picked = this.picked;
      key = `oops-${oops.kind}-${oops.friend}-${picked.join()}`;
      build = () => oopsCard(level, oops.kind, picked, oops.friend);
    } else if (this.end === 'evenFaster') {
      key = `faster-${this.history.length}`;
      const history = this.history;
      build = () => fasterCard(level, history, quickestRoute(level).length, quickestTime(level));
    } else if (this.end === 'outOfLight') {
      const waiting = friendsOn(level, this.position, 'near');
      key = `dark-${waiting.join()}`;
      build = () => darkCard(level, waiting);
    } else if (this.hint === 1 && !this.busy) {
      const ask = firstAsk(level, this.history);
      key = `hint1-${ask.question}-${this.history.length}`;
      build = () => hint1Card(level, ask);
    } else if (second) {
      key = `hint2-${JSON.stringify(second)}`;
      build = () => hint2Card(level, second);
    } else {
      const parts = this.captionParts();
      key = `cap-${parts.key}-${parts.tone}-${parts.text}`;
      build = () => captionCard(parts.icon, richHtml(parts.key, parts.vars), parts.tone);
    }
    key = `${getLang()}:${level.id}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? card.className.replace(/^(card|caption)\s*/, '') || card.className : '';
  }

  // ------------------------------------------------------------------ focus and words

  /** After an ending, focus goes to the card's primary button. */
  private focusCard(): void {
    if (!this.usingKeys) return;
    window.setTimeout(() => this.slot.querySelector<HTMLElement>('.toy.primary')?.focus({ preventScroll: true }), 0);
  }

  /** After a crossing, focus goes to the first friend on the lantern's side. */
  private focusFirstFriend(always = false): void {
    if (!this.usingKeys) return;
    const active = document.activeElement;
    if (!always && active instanceof Element && active.closest('.dock')) return;
    const first = friendsOn(this.level, this.position, this.position.light)[0];
    const node = first !== undefined ? this.scene.friendElement(first) : null;
    if (node?.classList.contains('tap')) node.focus({ preventScroll: true });
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}

