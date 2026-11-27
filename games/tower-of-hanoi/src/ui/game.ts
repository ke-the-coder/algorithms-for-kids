/**
 * The game: what the child has done, what each tap means, and keeping the
 * pond, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the solver, Frog's plan and the hints are in logic/; the
 * drawing and movement are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { frog, stackArt, stackViewBox } from '../art/characters';
import { icons } from '../art/icons';
import { capital, rockName, say, setText, turtleName, type StringKey } from '../i18n';
import { frogPlan, frogTowerSize, towerRock } from '../logic/frog';
import { heldHint, hintFor } from '../logic/hint';
import { LEVELS, levelById, nextLevel, type Level } from '../logic/levels';
import { loadProgress, recordWin, saveProgress, type Progress } from '../logic/progress';
import { ROCKS, applyMove, isWon, stackOn, startState, tryMove, type Move, type Rock, type State } from '../logic/rules';
import { Sound } from './audio';
import { caption, frogCard, hintAsk, hintSay, oops, turtlePic, winCard, type FrogSays } from './cards';
import { MapView } from './mapView';
import { Scene, type RockMarks } from './scene';
import { setSvg } from './svg';

/** How long each of Frog's moves takes, in milliseconds. */
const FROG_STEP = 240;
/** How long Frog's "I can't" and "teach me" cards stay before they go by themselves. */
const FROG_SAYS_FOR = 4200;

interface Played {
  readonly move: Move;
  /** Moves made by one Frog trick share a group, so Undo takes the whole trick back. */
  readonly group: number;
}

interface Won {
  readonly moves: number;
  readonly stars: number;
  readonly frogLearned: number;
  readonly history: readonly Move[];
}

type FrogMode = 'off' | 'on' | 'playing' | FrogSays;

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private state: State = startState(this.level.turtles);
  private history: Played[] = [];
  private nextGroup = 1;
  /** The rock whose top turtle is lifted. */
  private held: Rock | null = null;
  /** A too-heavy move is showing: the lifted turtle from `from` is hovering over `to`. */
  private oops: { readonly from: Rock; readonly to: Rock } | null = null;
  private frog: FrogMode = 'off';
  private towerFrom: Rock | null = null;
  private frogTimer = 0;
  private hint: 0 | 1 | 2 = 0;
  private won: Won | null = null;
  private revealed = false;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';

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
  private readonly frogButton = button('toy frogbtn', 'frog', { 'aria-pressed': 'false' });
  private readonly frogLabel = el('span', 'lbl');
  private readonly frogBadge = el('span', 'knows');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The message slot, and the words read out by screen readers.
  private readonly slot = el('div', 'slot');
  private readonly live = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene((rock) => void this.tapRock(rock));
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
    this.scene.setLevel(this.level.turtles, this.state);
    this.applyLang();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    setArt(this.logo, `<svg viewBox="${stackViewBox(3)}" aria-hidden="true" focusable="false">${stackArt(3)}</svg>`);
    brand.append(this.logo, this.heading);
    const counterPic = el('span', 'pic', { 'aria-hidden': 'true' });
    counterPic.append(turtlePic(150, 1));
    this.counter.append(counterPic, this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const stage = el('section', 'stagewrap');
    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    stage.append(sceneBox, this.mapView.element, this.slot);

    const dock = el('footer', 'dock');
    const play = el('div', 'dock-game');
    const left = el('div', 'grp');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    left.append(this.undoButton, this.restartButton);
    const frogFace = el('span', 'face', { 'aria-hidden': 'true' });
    frogFace.append(fragment(`<svg viewBox="-62 -100 124 106" aria-hidden="true" focusable="false"></svg>`));
    this.frogButton.append(frogFace, this.frogLabel, this.frogBadge);
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    const right = el('div', 'grp right');
    right.append(this.hintButton);
    play.append(left, this.frogButton, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(play, mapDock);

    this.root.append(hud, stage, dock, this.live);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => void this.undo());
    this.restartButton.addEventListener('click', () => void this.restart());
    this.frogButton.addEventListener('click', () => void this.toggleFrog());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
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
    const rock = ['1', '2', '3'].indexOf(event.key);
    if (rock >= 0) {
      event.preventDefault();
      void this.tapRock(rock as Rock);
    } else if (event.key === 'f' || event.key === 'F') {
      event.preventDefault();
      void this.toggleFrog();
    }
  }

  // ------------------------------------------------------------------ what a tap on a rock means

  private async tapRock(rock: Rock): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.won) return;
    if (this.frog === 'cant' || this.frog === 'learn' || this.frog === 'later') this.closeFrogCard();
    if (this.oops) {
      await this.putBack();
      return;
    }
    if (this.frog === 'on') {
      if (rock === this.towerFrom) await this.cancelFrog();
      else await this.playFrog(rock);
      return;
    }
    if (this.held === null) {
      const turtle = this.state.indexOf(rock);
      if (turtle < 0) {
        this.scene.shakeRock(rock);
        this.sound.play('boing');
        this.announce(say('sayEmpty', { r: rockName(rock) }));
        return;
      }
      this.held = rock;
      this.sound.pick(turtle);
      this.announce(say('sayPicked', { T: capital(turtleName(turtle, this.level.turtles)), t: turtleName(turtle, this.level.turtles) }));
      this.render();
      await this.during(() => this.scene.lift(this.state, rock));
      return;
    }
    const from = this.held;
    const turtle = this.state.indexOf(from);
    if (rock === from) {
      // Putting it back where it was costs nothing.
      this.held = null;
      this.sound.land(turtle);
      this.announce(say('sayPutBack', { T: capital(turtleName(turtle, this.level.turtles)), t: turtleName(turtle, this.level.turtles) }));
      this.render();
      await this.during(() => this.scene.lower(this.state, from));
      return;
    }
    const outcome = tryMove(this.state, from, rock);
    if (!outcome.ok) {
      this.oops = { from, to: rock };
      this.render();
      await this.during(() => this.scene.tooHeavy(this.state, from, rock));
      this.sound.play('uhoh');
      const small = this.state.indexOf(rock);
      this.announce(say('sayHeavy', { t: turtleName(turtle, this.level.turtles), s: turtleName(small, this.level.turtles) }));
      this.render();
      return;
    }
    const before = this.state;
    this.state = outcome.state;
    this.history.push({ move: outcome.move, group: this.nextGroup++ });
    this.held = null;
    this.hint = 0;
    this.render();
    await this.during(() => this.scene.glide(before, this.state, outcome.move));
    this.sound.land(turtle);
    this.announceMove(outcome.move);
    await this.afterMove();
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

  private async afterMove(): Promise<void> {
    if (isWon(this.state)) await this.win();
    else this.render();
  }

  private announceMove(move: Move): void {
    const name = turtleName(move.turtle, this.level.turtles);
    const moves = this.history.length;
    this.announce(say(moves === 1 ? 'sayMovedOne' : 'sayMoved', { T: capital(name), t: name, r: rockName(move.to), m: moves }));
  }

  /** "Put it back": the turtle goes back over its own rock, lifted and ready, as if nothing happened. */
  private async putBack(): Promise<void> {
    if (!this.oops) return;
    const { from } = this.oops;
    this.oops = null;
    this.scene.clearTooHeavy();
    this.sound.play('putBack');
    this.render();
    await this.during(() => this.scene.reLift(this.state, from));
    this.render();
    this.focusRock(from);
  }

  // ------------------------------------------------------------------ Frog's trick

  private frogSize(): number {
    return frogTowerSize(this.progress.frog, this.level.turtles);
  }

  private async toggleFrog(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.won) return;
    if (this.frog === 'on') {
      await this.cancelFrog();
      return;
    }
    if (this.frog === 'cant' || this.frog === 'learn' || this.frog === 'later') {
      this.closeFrogCard();
      return;
    }
    const size = this.frogSize();
    if (size === 0) {
      // Frog hasn't learned a tower it can use here: it says what it would like.
      this.frogSays(this.progress.frog < 2 ? 'learn' : 'later');
      return;
    }
    if (this.oops) {
      this.oops = null;
      this.scene.clearTooHeavy();
    }
    if (this.held !== null) {
      const rock = this.held;
      this.held = null;
      this.render();
      await this.during(() => this.scene.lower(this.state, rock));
    }
    const from = towerRock(this.state, size);
    if (from === null) {
      this.frogSays('cant');
      this.scene.frogHop();
      return;
    }
    this.frog = 'on';
    this.towerFrom = from;
    this.sound.play('frogOn');
    this.scene.frogHop();
    this.announce(say('frogOn'));
    this.render();
    await this.during(() => this.scene.liftTower(this.state, from, size));
    this.render();
  }

  private frogSays(says: FrogSays): void {
    this.frog = says;
    this.sound.play('ribbit');
    this.scene.frogHop();
    window.clearTimeout(this.frogTimer);
    this.frogTimer = window.setTimeout(() => {
      if (this.frog === says) this.closeFrogCard();
    }, FROG_SAYS_FOR);
    this.render();
  }

  private closeFrogCard(): void {
    window.clearTimeout(this.frogTimer);
    this.frog = 'off';
    this.render();
  }

  private async cancelFrog(): Promise<void> {
    const size = this.frogSize();
    this.frog = 'off';
    this.towerFrom = null;
    this.sound.play('frogOff');
    this.render();
    await this.during(() => this.scene.lowerTower(this.state, size));
    this.render();
  }

  /** Frog carries its tower to `to`, one turtle at a time, quickly: real moves, counted like any other. */
  private async playFrog(to: Rock): Promise<void> {
    const size = this.frogSize();
    const from = this.towerFrom;
    if (from === null) return;
    this.frog = 'playing';
    this.towerFrom = null;
    this.hint = 0;
    this.render();
    const group = this.nextGroup++;
    await this.during(async () => {
      await this.scene.lowerTower(this.state, size);
      for (const move of frogPlan(size, from, to)) {
        const before = this.state;
        this.state = applyMove(before, move);
        this.history.push({ move, group });
        this.count.textContent = String(this.history.length);
        this.sound.hop(move.turtle);
        await this.scene.hop(before, this.state, move, FROG_STEP);
        if (!motion.calm) await wait(30);
      }
    });
    this.frog = 'off';
    this.announce(say('sayFrog', { k: size, r: rockName(to), m: this.history.length }));
    await this.afterMove();
  }

  // ------------------------------------------------------------------ undo, restart, hint

  private async undo(): Promise<void> {
    if (this.busy || this.screen !== 'play') return;
    if (this.oops) {
      const { from } = this.oops;
      this.oops = null;
      this.held = null;
      this.scene.clearTooHeavy();
      this.render();
      await this.during(() => this.scene.lower(this.state, from));
      return;
    }
    if (this.frog === 'on') {
      await this.cancelFrog();
      return;
    }
    if (this.frog !== 'off') this.closeFrogCard();
    if (this.held !== null) {
      // With a turtle lifted, Undo just puts it back.
      const rock = this.held;
      this.held = null;
      this.render();
      await this.during(() => this.scene.lower(this.state, rock));
      return;
    }
    const last = this.history[this.history.length - 1];
    if (!last) return;
    // The last move, or the whole of Frog's last trick.
    while (this.history.length && this.history[this.history.length - 1].group === last.group) this.history.pop();
    const before = this.state;
    this.state = this.history.reduce((state, played) => applyMove(state, played.move), startState(this.level.turtles));
    this.leaveWin();
    this.hint = 0;
    this.sound.play('rewind');
    this.render();
    await this.during(() => this.scene.flyTo(before, this.state));
    this.announce(say('sayUndo', { m: this.history.length }));
    this.render();
  }

  private async restart(sound = true): Promise<void> {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    window.clearTimeout(this.frogTimer);
    const before = this.state;
    const wasHeld = this.held !== null || this.oops !== null || this.frog === 'on';
    this.state = startState(this.level.turtles);
    this.history = [];
    this.held = null;
    this.oops = null;
    this.frog = 'off';
    this.towerFrom = null;
    this.hint = 0;
    this.leaveWin();
    this.scene.clearTooHeavy();
    this.scene.clearTower();
    if (sound) this.sound.play('restart');
    this.announce(say('sayRestart'));
    this.render();
    if (wasHeld) this.scene.placeAll(before, null);
    await this.during(() => this.scene.flyTo(before, this.state, 520));
    this.render();
  }

  private askHint(): void {
    if (this.busy || this.screen !== 'play' || this.won) return;
    if (this.oops) return;
    // Any tap closes Frog's "I can't" or "teach me" card.
    if (this.frog === 'cant' || this.frog === 'learn' || this.frog === 'later') {
      window.clearTimeout(this.frogTimer);
      this.frog = 'off';
    }
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) this.sound.play('hint');
    if (this.hint === 2) this.sound.play('reveal');
    this.render();
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.oops) await this.putBack();
    else if (this.frog === 'on') await this.cancelFrog();
    else if (this.frog === 'cant' || this.frog === 'learn' || this.frog === 'later') this.closeFrogCard();
    else if (this.held !== null) await this.tapRock(this.held);
    else if (this.hint) {
      this.hint = 0;
      this.render();
    }
  }

  // ------------------------------------------------------------------ winning, levels, the map

  private async win(): Promise<void> {
    const moves = this.history.length;
    const result = recordWin(this.progress, this.level, moves);
    this.progress = result.progress;
    saveProgress(this.progress);
    this.won = {
      moves,
      stars: result.stars,
      frogLearned: result.frogLearned ? this.progress.frog : 0,
      history: this.history.map((played) => played.move),
    };
    this.revealed = false;
    this.render();
    await this.during(async () => {
      this.sound.play('win');
      await this.scene.celebrate();
      await wait(motion.calm ? 0 : 260);
    });
    this.render();
    window.setTimeout(() => this.sound.stars(result.stars), 300);
    this.announce(say('sayWin', { m: moves, s: result.stars }));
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
    else if (act === 'again') await this.restart();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') await this.goTo(nextLevel(this.level));
    else if (act === 'reveal') {
      this.revealed = true;
      this.sound.play('sparkle');
      this.slotKey = '';
      this.render();
      this.slot.querySelector<HTMLElement>('.rung.ask')?.classList.add('pop');
    }
  }

  private async goTo(level: Level | null): Promise<void> {
    if (!level || this.busy) return;
    this.level = level;
    this.state = startState(level.turtles);
    this.history = [];
    this.held = null;
    this.oops = null;
    this.frog = 'off';
    this.hint = 0;
    this.leaveWin();
    this.scene.setLevel(level.turtles, this.state);
    this.sound.play('open');
    this.announce(say('level', { l: level.id, n: level.turtles }));
    this.render();
    this.focusRock(0);
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.mapView.show(this.level.turtles, this.won.history);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.backButton.focus();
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
    setText(this.frogLabel, 'trick');
    this.scene.setTitle(say('sceneAlt'));
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private render(): void {
    const playing = this.screen === 'play';
    this.root.dataset.screen = playing ? 'play' : 'map';
    this.count.textContent = String(this.history.length);
    this.counter.setAttribute('aria-label', `${say('moves')}: ${this.history.length}`);

    // Dock.
    const size = this.frogSize();
    const frogOn = this.frog === 'on' || this.frog === 'playing';
    this.undoButton.disabled = this.history.length === 0 && this.held === null && !this.oops && this.frog !== 'on';
    this.hintButton.disabled = Boolean(this.won);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.frogButton.classList.toggle('dim', size === 0);
    this.frogButton.classList.toggle('on', frogOn);
    this.frogButton.setAttribute('aria-pressed', String(frogOn));
    this.frogButton.disabled = Boolean(this.won);
    // Frog jumps the whole time its trick is on (and cheers on a win, which the scene handles).
    if (!this.won) this.scene.setFrog(frogOn);
    const knows = size || (this.progress.frog >= 2 ? this.progress.frog : 0);
    setArt(
      this.frogBadge,
      knows
        ? `<svg viewBox="${stackViewBox(knows)}" aria-hidden="true" focusable="false">${stackArt(knows)}</svg><b>${knows}</b>`
        : '<b>?</b>',
    );
    this.frogButton.setAttribute('aria-label', knows ? say('frogKnows', { k: knows }) : say('frogKnowsNothing'));
    const frogFace = this.frogButton.querySelector('.face svg');
    if (frogFace) setSvg(frogFace, frogMarkup(frogOn));

    // Rocks: labels, rings, hint.
    for (const rock of ROCKS) this.scene.setRockLabel(rock, this.rockLabel(rock));
    this.scene.setTappable(playing && !this.won);
    const marks: { rings: Rock[]; hint: Rock | null } = { rings: [], hint: null };
    if (this.held !== null && !this.oops) marks.rings = ROCKS.filter((rock) => rock !== this.held);
    if (this.frog === 'on' && this.towerFrom !== null) marks.rings = ROCKS.filter((rock) => rock !== this.towerFrom);
    const guide = this.hint === 2 && !this.oops && !this.won && this.frog !== 'playing' ? this.secondHint() : null;
    marks.hint = guide?.ring ?? null;
    this.scene.setMarks(marks as RockMarks);
    this.scene.setPointer(guide?.pointer ?? null);
    this.frogButton.classList.toggle('hinted', Boolean(guide?.frog));

    this.renderSlot(guide?.card ?? null);
  }

  private rockLabel(rock: Rock): string {
    const stack = stackOn(this.state, rock).reverse();
    const list = stack.length
      ? stack.map((turtle) => turtleName(turtle, this.level.turtles)).join(say('listJoin'))
      : say('empty');
    return say('rockLabel', { r: capital(rockName(rock)), list });
  }

  /** The second ask: the next move of a shortest solution, from wherever the child is. */
  private secondHint(): { ring: Rock; pointer: { x: number; y: number }; card: { key: string; build: () => HTMLElement }; frog?: boolean } | null {
    const n = this.level.turtles;
    if (this.held !== null) {
      const guide = heldHint(this.state, this.held);
      if (!guide) return null;
      const turtle = this.state.indexOf(this.held);
      const name = turtleName(turtle, n);
      if (guide.right) {
        return {
          ring: guide.to,
          pointer: this.scene.pointAt(this.state, guide.to, null),
          card: { key: `move-${turtle}-${guide.to}`, build: () => hintSay('hintMove', { t: name, r: rockName(guide.to) }, guide.to) },
        };
      }
      return {
        ring: this.held,
        pointer: this.scene.pointAt(this.state, this.held, turtle),
        card: { key: `back-${turtle}`, build: () => hintSay('hintBack', { t: name }, null) },
      };
    }
    const hint = hintFor(this.state, this.progress.frog);
    if (!hint) return null;
    if (hint.frog && (this.frog !== 'on' || this.towerFrom === hint.frog.from)) {
      const { size, from, to } = hint.frog;
      return {
        ring: to,
        pointer: this.scene.pointAt(this.state, this.frog === 'on' ? to : from, null),
        card: { key: `frog-${size}-${to}`, build: () => hintSay('hintFrog', { k: size, r: rockName(to) }, to) },
        frog: this.frog !== 'on',
      };
    }
    const { move } = hint;
    const name = turtleName(move.turtle, n);
    return {
      ring: move.to,
      pointer: this.scene.pointAt(this.state, move.from, null),
      card: { key: `move-${move.turtle}-${move.to}`, build: () => hintSay('hintMove', { t: name, r: rockName(move.to) }, move.to) },
    };
  }

  private renderSlot(guide: { key: string; build: () => HTMLElement } | null): void {
    const n = this.level.turtles;
    let key = '';
    let build: (() => HTMLElement) | null = null;
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.oops) {
      const big = this.state.indexOf(this.oops.from);
      const small = this.state.indexOf(this.oops.to);
      key = `oops-${big}-${small}`;
      build = () =>
        oops({ width: this.scene.width(big), size: big }, { width: this.scene.width(small), size: small });
    } else if (this.frog === 'on' || this.frog === 'cant' || this.frog === 'learn' || this.frog === 'later') {
      const size = this.frog === 'later' ? this.progress.frog : this.frogSize();
      const says: FrogSays = this.frog === 'on' ? 'ask' : this.frog;
      key = `frog-${says}-${size}`;
      build = () => frogCard(says, size);
      if (guide && this.frog === 'on') {
        key = `hint2-${guide.key}`;
        build = guide.build;
      }
    } else if (this.won) {
      const won = this.won;
      key = `win-${won.moves}-${this.revealed}`;
      build = () =>
        winCard({
          moves: won.moves,
          turtles: n,
          stars: won.stars,
          frogLearned: won.frogLearned,
          hasNext: nextLevel(this.level) !== null,
          last: this.level.id === LEVELS[LEVELS.length - 1].id,
          revealed: this.revealed,
        });
    } else if (this.hint === 1) {
      const hint = hintFor(this.state, this.progress.frog);
      if (hint) {
        const ask = hint.ask;
        key = `hint1-${ask}`;
        build = () => hintAsk(turtleName(ask, n), this.scene.width(ask), ask);
      }
    } else if (this.hint === 2 && guide) {
      key = `hint2-${guide.key}`;
      build = guide.build;
    } else if (this.level.id === 1 && this.frog === 'off') {
      // Level 1 teaches the control; from level 2 the slot stays quiet.
      const which = this.held === null ? 'caption' : 'captionHold';
      key = which;
      build = () => caption(which);
    }
    key = `${getLang()}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? card.className.split(' ').pop() ?? '' : '';
    if (card && this.usingKeys) card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  private focusRock(rock: Rock): void {
    if (this.usingKeys) (this.scene.rockElement(rock) as unknown as HTMLElement).focus?.();
  }

  private announce(text: string): void {
    this.live.textContent = '';
    window.setTimeout(() => (this.live.textContent = text), 30);
  }
}

/** Frog's face for the button: grinning while its trick is on. */
function frogMarkup(happy: boolean): string {
  return frog(happy);
}
