/**
 * The game: what the child has done, what each tap means, and keeping the
 * yard, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the solver, the hints, the claim and the map are in logic/; the
 * drawing and rolling are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import type { HogMood, Mood } from '../art/characters';
import { icons } from '../art/icons';
import { symbols } from '../art/mini';
import { carVars, colourName, say, setText, type StringKey } from '../i18n';
import { claim, type ClaimResult } from '../logic/claim';
import { hintFor } from '../logic/hint';
import { levelById, nextLevel, type Level } from '../logic/levels';
import { loadProgress, markIntroSeen, recordComplete, saveProgress, type Progress } from '../logic/progress';
import {
  isMade,
  nearestWayOut,
  startYard,
  stuck,
  tap,
  whereIs,
  yardsAlong,
  type Car,
  type Move,
  type Stuck,
  type Yard,
} from '../logic/rules';
import { canBeMade } from '../logic/solver';
import { Sound } from './audio';
import {
  blockedCard,
  canDoCard,
  caption,
  carPic,
  claimPic,
  enginePic,
  hintAsk,
  hintSay,
  introCard,
  notYetCard,
  rightCard,
  stuckCard,
  winCard,
  type StuckExtra,
} from './cards';
import { MapView } from './mapView';
import { Scene } from './scene';

type Live =
  /** A refused out: the carriage stopped partway up the curve. */
  | { readonly kind: 'notYet'; readonly car: Car; readonly next: Car }
  | { readonly kind: 'blocked'; readonly car: Car; readonly inFront: Car; readonly inSiding: boolean }
  | { readonly kind: 'stuck'; readonly need: Car; readonly front: Car }
  /** "Can't be done?" on a train that can be made. */
  | { readonly kind: 'canDo' }
  /** Level 4's one-time card about "Can't be done?". */
  | { readonly kind: 'intro' };

type End =
  | { readonly kind: 'won'; readonly moves: readonly Move[] }
  | { readonly kind: 'right'; readonly moves: readonly Move[]; readonly result: Extract<ClaimResult, { right: true }> };

type Mode = 'wide' | 'portrait' | 'short';

/** How the scene is cropped in each layout: upright phones lose the sky, so the yard stays as big as it can. */
const VIEWBOX: Record<Mode, string> = {
  wide: '0 0 1200 590',
  portrait: '0 110 1200 480',
  short: '0 0 1200 590',
};

/** A carriage's tap area narrower than this, in CSS pixels, is too small for a 6-year-old's finger. */
const SMALLEST_TAP = 44;

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private yard: Yard = startYard(this.level.cars);
  private history: Move[] = [];
  private live: Live | null = null;
  private end: End | null = null;
  private hint: 0 | 1 | 2 = 0;
  /** How many times the child has got stuck on this level. */
  private stuckCount = 0;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';
  private marksKey = '';
  private chipClosed = false;
  private mode: Mode = 'wide';

  // The top bar.
  private readonly logo = el('span', 'logo', { 'aria-hidden': 'true' });
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'status' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly claimButton = button('toy claim', 'claim', { 'aria-pressed': 'false' });
  private readonly claimLabel = el('span', 'lbl');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The message slot, the phone chip, and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly chip = el('div', 'turnchip', { hidden: true });
  private readonly chipText = el('span');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene(
      (car) => this.onCar(car),
      () => this.onYard(),
    );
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
    this.layout();
    void this.goTo(this.level, false);
    this.applyLang();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    // The symbols the cards and buttons point into.
    const defs = fragment(`<svg class="defs" aria-hidden="true" focusable="false"><defs>${symbols()}</defs></svg>`);

    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    this.logo.append(enginePic('logoart'));
    brand.append(this.logo, this.heading);
    const counterPic = el('span', 'pic', { 'aria-hidden': 'true' });
    counterPic.append(carPic('Y'));
    this.counter.append(counterPic, this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    const close = button('chipclose', 'chipClose');
    close.append(fragment(icons.close));
    this.chip.append(fragment(icons.phone), this.chipText, close);
    this.stage.append(this.chip, sceneBox, this.mapView.element, this.slot);

    const dock = el('footer', 'dock');
    const play = el('div', 'dock-game');
    const left = el('div', 'grp');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    left.append(this.undoButton, this.restartButton);
    this.claimButton.append(claimPic('sign'), this.claimLabel);
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const right = el('div', 'grp right');
    right.append(this.hintButton);
    const centre = el('div', 'centre');
    centre.append(this.claimButton);
    play.append(left, centre, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(play, mapDock);

    this.root.append(defs, hud, this.stage, dock, this.liveRegion);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => void this.undo());
    this.restartButton.addEventListener('click', () => void this.restart());
    this.claimButton.addEventListener('click', () => this.makeClaim());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
    this.chip.addEventListener('click', () => {
      this.chipClosed = true;
      this.render();
    });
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
  }

  private onKey(event: KeyboardEvent): void {
    this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      void this.escape();
      return;
    }
    if (this.screen !== 'play') return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const front = this.yard.waiting[0];
      if (front) this.onCar(front);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      const out = nearestWayOut(this.yard);
      if (out) this.onCar(out);
    } else if ((event.key === 'c' || event.key === 'C') && this.level.claimButton) {
      event.preventDefault();
      this.makeClaim();
    }
  }

  // ------------------------------------------------------------------ what a tap means

  private onCar(car: Car): void {
    this.sound.unlock();
    if (this.busy || this.screen !== 'play') return;
    if (this.end) {
      if (this.yard.train.includes(car)) this.scene.bounce(car);
      return;
    }
    const live = this.live;
    if (live) {
      if (live.kind === 'stuck') {
        // Nothing moves while stuck: the card's Undo glows instead.
        const undo = this.slot.querySelector<HTMLElement>('[data-act="undo"]');
        if (undo) {
          undo.classList.remove('hinted', 'glow');
          void undo.offsetWidth;
          undo.classList.add('glow');
        }
        this.sound.play('blocked');
        return;
      }
      if (live.kind === 'notYet') void this.rollBack();
      else this.dismiss();
      return;
    }
    const result = tap(this.yard, car, this.level.picture);
    if (result.kind === 'move') void this.doMove(result.move, result.yard);
    else if (result.kind === 'notYet') void this.notYet(result.car, result.next);
    else if (result.kind === 'blocked') this.blocked(result.car, result.inFront);
    else {
      this.scene.bounce(car);
      this.sound.play('boop');
    }
  }

  /** A tap in the yard that isn't on a carriage closes "Not yet!" (rolling it back) and the other small cards. */
  private onYard(): void {
    if (this.busy || this.screen !== 'play' || this.end || !this.live) return;
    if (this.live.kind === 'notYet') void this.rollBack();
    else if (this.live.kind !== 'stuck') this.dismiss();
  }

  private async doMove(move: Move, after: Yard): Promise<void> {
    const before = this.yard;
    this.busy = true;
    const length = move.kind === 'in' ? this.scene.inLength(before) : this.scene.outLength(before);
    this.sound.start(move.car, this.scene.seconds(length));
    this.sound.play('lever');
    this.render();
    if (move.kind === 'in') await this.scene.rollIn(before);
    else await this.scene.rollOut(before);
    this.yard = after;
    this.history.push(move);
    if (move.kind === 'out') {
      this.sound.couple(move.car);
      this.scene.jolt(after.train);
    } else {
      this.sound.thud();
    }
    this.busy = false;
    if (isMade(this.yard, this.level.picture)) {
      await this.win();
      return;
    }
    let words = this.moveWords(move);
    const st = stuck(this.yard, this.level.picture);
    if (st) {
      this.live = { kind: 'stuck', need: st.need, front: st.front };
      this.stuckCount += 1;
      window.setTimeout(() => this.sound.play('uhoh'), motion.calm ? 0 : 180);
      words += ` ${say('sayStuck', { c: colourName(st.need), d: colourName(st.front) })}`;
    }
    this.announce(words);
    this.render();
    this.refocus();
  }

  private moveWords(move: Move): string {
    const m = this.history.length;
    const vars = carVars(move.car);
    if (move.kind === 'in') return m === 1 ? say('sayInOne', vars) : say('sayIn', { ...vars, m });
    const next = this.level.picture[this.yard.train.length];
    return say('sayOut', { ...vars, m, n: next ? colourName(next) : '' });
  }

  /** "Not yet!": the carriage rolls out partway up the curve, stops and shakes, and the card says why. */
  private async notYet(car: Car, next: Car): Promise<void> {
    this.busy = true;
    this.sound.start(car, this.scene.seconds(this.scene.outLength(this.yard) * 0.6));
    this.sound.play('lever');
    this.render();
    await this.scene.notYet(this.yard, car);
    this.live = { kind: 'notYet', car, next };
    this.busy = false;
    this.sound.play('notYet');
    this.announce(say('sayNotYet', { c: colourName(next) }));
    this.render();
  }

  /** Roll it back: the refused carriage rolls back into the siding. Nothing was counted. */
  private async rollBack(): Promise<void> {
    const live = this.live;
    if (!live || live.kind !== 'notYet' || this.busy) return;
    this.live = null;
    this.busy = true;
    this.sound.play('rollBack');
    this.render();
    await this.scene.rollBack(this.yard, live.car);
    this.busy = false;
    this.render();
    this.focusCar(live.car);
  }

  private blocked(car: Car, inFront: Car): void {
    this.scene.nope(car);
    this.live = { kind: 'blocked', car, inFront, inSiding: whereIs(this.yard, car).track === 'siding' };
    this.sound.play('blocked');
    this.announce(say('sayBlocked', { d: colourName(inFront) }));
    this.render();
  }

  /** Closes "It's blocked!", "It can be done!" or the level 4 card. If the yard is stuck, its card comes back. */
  private dismiss(): void {
    if (!this.live || this.live.kind === 'notYet' || this.live.kind === 'stuck') return;
    this.live = null;
    const st = stuck(this.yard, this.level.picture);
    if (st) this.live = { kind: 'stuck', need: st.need, front: st.front };
    this.sound.play('blip');
    this.render();
    if (!this.live) this.refocus();
  }

  // ------------------------------------------------------------------ undo, restart, hint, claim

  private async undo(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.end) return;
    if (this.live?.kind === 'notYet') {
      await this.rollBack();
      return;
    }
    if (this.live && this.live.kind !== 'stuck') {
      this.dismiss();
      return;
    }
    const move = this.history.pop();
    if (!move) return;
    this.live = null;
    const after = yardsAlong(startYard(this.level.cars), this.history).pop()!;
    this.busy = true;
    this.sound.play('rewind');
    this.render();
    if (move.kind === 'in') await this.scene.undoIn(after);
    else await this.scene.undoOut(after);
    this.yard = after;
    this.busy = false;
    this.announce(say('sayUndo', { m: this.history.length }));
    this.render();
    this.refocus();
  }

  private async restart(): Promise<void> {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    this.yard = startYard(this.level.cars);
    this.history = [];
    this.live = null;
    this.end = null;
    this.hint = 0;
    this.scene.calmDown();
    this.sound.play('restart');
    this.announce(say('sayRestart'));
    this.busy = true;
    this.render();
    await this.scene.restart(this.yard);
    this.busy = false;
    this.render();
    this.refocus();
  }

  private askHint(): void {
    if (this.busy || this.screen !== 'play' || this.end) return;
    if (this.live?.kind === 'notYet') return;
    if (this.live && this.live.kind !== 'stuck') {
      this.live = null;
      const st = stuck(this.yard, this.level.picture);
      if (st) this.live = { kind: 'stuck', need: st.need, front: st.front };
    }
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) this.sound.play('hint');
    if (this.hint === 2) this.sound.play('reveal');
    this.render();
  }

  /** "Can't be done?": right on a train that can't be made, and a kind "It can be done!" on one that can. */
  private makeClaim(): void {
    if (this.busy || this.screen !== 'play' || this.end || !this.level.claimButton) return;
    if (this.live?.kind === 'notYet') {
      this.scene.putBack(this.yard, this.live.car);
      this.live = null;
    }
    const result = claim(this.level);
    if (!result.right) {
      this.live = { kind: 'canDo' };
      this.sound.play('hmm');
      this.announce(say('sayCanDo'));
      this.render();
      return;
    }
    this.live = null;
    this.end = { kind: 'right', moves: this.history.slice(), result };
    this.complete();
    this.sound.play('right');
    this.announce(say('sayRight'));
    this.render();
    this.focusEndButton();
  }

  // ------------------------------------------------------------------ endings, levels, the map

  private complete(): void {
    this.progress = recordComplete(this.progress, this.level).progress;
    saveProgress(this.progress);
  }

  private async win(): Promise<void> {
    this.end = { kind: 'won', moves: this.history.slice() };
    this.live = null;
    this.complete();
    this.busy = true;
    this.render();
    this.scene.celebrate(this.yard.train);
    this.sound.play('win');
    await wait(motion.calm ? 0 : 900);
    this.busy = false;
    this.render();
    this.announce(say('sayWin', { m: this.history.length }));
    this.focusEndButton();
  }

  private async cardAction(act: string): Promise<void> {
    this.sound.unlock();
    if (act === 'rollBack') await this.rollBack();
    else if (act === 'dismiss') this.dismiss();
    else if (act === 'undo') await this.undo();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) await this.goTo(next, true);
    }
  }

  private async goTo(level: Level, withSound: boolean): Promise<void> {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    this.level = level;
    this.yard = startYard(level.cars);
    this.history = [];
    this.live = null;
    this.end = null;
    this.hint = 0;
    this.stuckCount = 0;
    this.slotKey = '';
    this.marksKey = '';
    this.scene.setLevel(level, this.yard);
    if (level.introCard && !this.progress.introSeen) {
      this.live = { kind: 'intro' };
      this.progress = markIntroSeen(this.progress);
      saveProgress(this.progress);
    }
    if (withSound) this.sound.play('open');
    this.announce(say('level', { l: level.id, name: say(`level${level.id}` as StringKey), n: level.cars.length }));
    this.busy = true;
    this.render();
    this.layout();
    await this.scene.arrive(this.yard);
    this.busy = false;
    this.render();
    this.refocus();
  }

  private openMap(): void {
    if (!this.end) return;
    this.screen = 'map';
    this.mapView.show(this.level, this.end.moves);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.backButton.focus();
  }

  private closeMap(withSound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    if (withSound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus();
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.live?.kind === 'notYet') await this.rollBack();
    else if (this.live && this.live.kind !== 'stuck') this.dismiss();
    else if (this.hint) {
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
    setText(this.counterLabel, 'moves');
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
    label(this.backButton, 'back');
    this.backButton.removeAttribute('aria-label');
    setText(this.claimLabel, 'claim');
    this.claimButton.setAttribute('aria-label', say('claim'));
    setText(this.chipText, 'chip');
    this.chip.querySelector('button')?.setAttribute('aria-label', say('chipClose'));
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ layout

  private currentMode(): Mode {
    if (matchMedia('(max-aspect-ratio: 4/5)').matches) return 'portrait';
    if (matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)').matches) return 'short';
    return 'wide';
  }

  /** Crops the scene for the layout, and decides whether upright phones need the "turn sideways" chip. */
  private layout(): void {
    this.mode = this.currentMode();
    this.root.dataset.mode = this.mode;
    this.scene.setViewBox(VIEWBOX[this.mode]);
    this.showChip();
  }

  private showChip(): void {
    const want =
      !this.chipClosed &&
      this.screen === 'play' &&
      this.mode === 'portrait' &&
      this.level.cars.length >= 4 &&
      this.scene.tapWidth() < SMALLEST_TAP;
    this.chip.hidden = !want;
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private currentStuck(): Stuck | null {
    return stuck(this.yard, this.level.picture);
  }

  private render(): void {
    const playing = this.screen === 'play';
    const makeable = canBeMade(this.level);
    const st = this.currentStuck();
    this.root.dataset.screen = playing ? 'play' : 'map';
    this.root.dataset.cars = String(this.level.cars.length);
    this.count.textContent = String(this.history.length);
    this.counter.setAttribute('aria-label', `${say('moves')}: ${this.history.length}`);

    // Dock.
    this.undoButton.disabled = Boolean(this.end) || (this.history.length === 0 && this.live?.kind !== 'notYet');
    this.hintButton.disabled = Boolean(this.end);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.claimButton.hidden = !this.level.claimButton;
    const claimed = this.end?.kind === 'right';
    this.claimButton.classList.toggle('on', claimed);
    this.claimButton.setAttribute('aria-pressed', String(claimed));
    this.claimButton.disabled = this.end?.kind === 'won';
    this.claimButton.classList.toggle('nudge', !this.end && !makeable && this.stuckCount >= 2);
    this.claimButton.classList.toggle('hinted', !this.end && !makeable && this.hint === 2 && st !== null);

    // The yard.
    const tappable = playing && !this.end;
    for (const car of this.level.cars) this.scene.setCar(car, this.carLabel(car), tappable && !this.yard.train.includes(car));
    this.scene.setTitle(this.sceneLabel());
    const live = this.live;
    const moods: Partial<Record<Car, Mood>> = {};
    if (live?.kind === 'notYet' || live?.kind === 'blocked') moods[live.car] = 'oof';
    const showStuck = st !== null && (live?.kind === 'stuck' || this.end?.kind === 'right' || live?.kind === 'canDo');
    if (showStuck && st) {
      moods[st.need] = 'worried';
      moods[st.front] = 'oof';
    }
    this.scene.setFaces(this.yard, moods);
    const next = this.yard.train.length < this.level.picture.length ? this.yard.train.length : null;
    this.scene.setGhosts(next, live?.kind === 'notYet');
    const bangs: Car[] = live?.kind === 'notYet' ? [live.car] : live?.kind === 'blocked' ? [live.inFront] : [];
    const marksKey = `${this.level.id}:${this.yard.siding.join('')}:${showStuck ? st?.need : ''}:${bangs.join('')}:${live?.kind === 'notYet' ? 'n' : ''}`;
    if (marksKey !== this.marksKey) {
      this.marksKey = marksKey;
      this.scene.setMarks({ ring: showStuck && st ? { yard: this.yard, need: st.need } : null, bangs });
    }
    const pointer = this.hint === 2 && playing && !this.busy && !live && !this.end ? this.hintCar() : null;
    this.scene.setPointer(pointer);
    let mood: HogMood = '';
    if (live?.kind === 'notYet' || live?.kind === 'stuck') mood = 'worried';
    else if (live?.kind === 'canDo') mood = 'think';
    if (this.end) mood = 'happy';
    this.scene.setHog(mood, Boolean(this.end));

    this.showChip();
    this.renderSlot(makeable, st);
  }

  /** The carriage the second hint points at, if it is a move. */
  private hintCar(): Car | null {
    const hint = hintFor(this.level, this.yard);
    if (!hint || hint.second.kind !== 'move') return null;
    return hint.second.move.kind === 'in' ? this.yard.waiting[0] ?? null : nearestWayOut(this.yard);
  }

  private carLabel(car: Car): string {
    const vars = carVars(car);
    const { track, index } = whereIs(this.yard, car);
    if (track === 'waiting') return say(index === 0 ? 'carFront' : 'carWait', vars);
    if (track === 'siding') return say(index === this.yard.siding.length - 1 ? 'carMouth' : 'carIn', vars);
    return say('carOn', vars);
  }

  private sceneLabel(): string {
    const list = this.level.picture.map(colourName).join(say('listJoin'));
    const next = this.level.picture[this.yard.train.length];
    return [say('sceneAlt'), say('scenePicture', { list }), next ? say('sceneNext', { c: colourName(next) }) : say('sceneDone')].join(' ');
  }

  private renderSlot(makeable: boolean, st: Stuck | null): void {
    let key = '';
    let build: (() => HTMLElement) | null = null;
    const live = this.live;
    const hasNext = nextLevel(this.level) !== null;
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.end?.kind === 'won') {
      if (!this.busy) {
        const moves = this.end.moves;
        key = `won-${moves.length}`;
        build = () => winCard(moves, hasNext);
      }
    } else if (this.end?.kind === 'right') {
      const result = this.end.result;
      key = `right-${this.level.id}`;
      build = () => rightCard(result, hasNext);
    } else if (live?.kind === 'notYet') {
      key = `notyet-${live.car}-${live.next}`;
      build = () => notYetCard(live.car, live.next);
    } else if (live?.kind === 'blocked') {
      key = `blocked-${live.car}-${live.inFront}`;
      build = () => blockedCard(live.car, live.inFront, live.inSiding);
    } else if (live?.kind === 'stuck') {
      let extra: StuckExtra = null;
      if (this.hint > 0) extra = makeable ? 'hintUndo' : 'hintNoWay';
      else if (!makeable && this.stuckCount >= 2) extra = 'ask';
      const glow = this.hint === 2 && makeable;
      key = `stuck-${live.need}-${live.front}-${extra}-${glow}`;
      build = () => stuckCard(live.need, live.front, extra, glow);
    } else if (live?.kind === 'canDo') {
      key = 'cando';
      build = canDoCard;
    } else if (live?.kind === 'intro') {
      key = 'intro';
      build = introCard;
    } else if (this.hint === 1 && st === null) {
      const hint = hintFor(this.level, this.yard);
      if (hint) {
        key = `hint1-${hint.next}`;
        build = () => hintAsk(hint.next);
      }
    } else if (this.hint === 2 && !this.busy) {
      const hint = hintFor(this.level, this.yard);
      if (hint?.second.kind === 'move') {
        const move = hint.second.move;
        key = `hint2-${move.kind}-${move.car}`;
        build = () => hintSay(move);
      }
    } else if (this.level.id === 1 && this.hint === 0) {
      // Level 1 teaches the control; from level 2 the slot stays quiet.
      key = 'caption';
      build = caption;
    }
    key = `${getLang()}:${key}`;
    this.slot.classList.toggle('leftside', this.end?.kind === 'won');
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? (card.className.split(' ')[1] ?? card.className) : '';
    if (card && this.usingKeys) card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  private focusEndButton(): void {
    if (!this.usingKeys) return;
    (this.slot.querySelector<HTMLElement>('[data-act="next"]') ?? this.slot.querySelector<HTMLElement>('[data-act="seeMap"]'))?.focus();
  }

  private focusCar(car: Car): void {
    if (!this.usingKeys) return;
    const node = this.scene.carElement(car);
    if (node?.classList.contains('tap')) (node as unknown as HTMLElement).focus?.();
  }

  /**
   * When the focused carriage leaves the tab order (it joined the train), or
   * focus was lost (its card or button went away), hand it to the siding's
   * carriage nearest the way out, or else the front waiting carriage.
   * A focused button keeps its focus, so Undo can be pressed again and again.
   */
  private refocus(): void {
    if (!this.usingKeys) return;
    const active = document.activeElement;
    const car = active instanceof Element ? active.closest('.car') : null;
    const lost = !active || active === document.body || !this.root.contains(active);
    if (car ? car.classList.contains('tap') : !lost) return;
    const next = nearestWayOut(this.yard) ?? this.yard.waiting[0];
    if (next) (this.scene.carElement(next) as unknown as HTMLElement | null)?.focus?.();
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}
